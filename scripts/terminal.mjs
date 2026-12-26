// One guarded transition. No network, commit, publish or chat side effects.
import {createHash} from 'node:crypto';
import {dirname} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {existsSync,mkdirSync,readFileSync,writeFileSync,unlinkSync,rmdirSync,readdirSync} from 'node:fs';
import {check,json,validateWorkflow} from './checks.mjs';
import {marketState,config} from './research.mjs';
import {start,defer} from './flow.mjs';
import {task,maybe} from './tasks.mjs';
import {apply} from './answers.mjs';
import {style,line} from './writer.mjs';

function transaction(run) {
  const files=new Map(),dirs=[];
  function write(path,data) {
    check(/^(markets|contents)\/[a-z]{2}\/[a-zA-Z0-9_.\/-]+$/.test(path)&&!path.includes('..'),'Unexpected output path');
    if(!files.has(path)) files.set(path,existsSync(path)?readFileSync(path):null);
    for(let d=dirname(path);!existsSync(d);d=dirname(d)) dirs.push(d);
    mkdirSync(dirname(path),{recursive:true});
    writeFileSync(path,typeof data==='string'?data:JSON.stringify(data,null,2)+'\n');
  }
  try { return {...run(write),files:[...files.keys()]}; }
  catch(error) {
    for(const [path,before] of files) {
      if(before) writeFileSync(path,before);
      else if(existsSync(path)) unlinkSync(path);
    }
    for(const d of dirs) if(existsSync(d)&&!readdirSync(d).length) rmdirSync(d);
    throw error;
  }
}

function key(ctx,cursor,job) {
  const b=ctx.w.active_content;
  const hash=createHash('sha256').update(JSON.stringify([ctx.w,cursor,job]));
  // Changes in the source material or an older reply must invalidate this ticket.
  for(const d of [ctx.dir,b,b&&b+'/images'].filter(Boolean)) {
    if(!existsSync(d)) continue;
    for(const f of readdirSync(d).sort().filter(x=>/\.(json|svg|md|html)$/.test(x))) {
      if(f==='writing.json' && b && existsSync(b+'/writing-profile.json')) continue;
      hash.update(d+'/'+f+'\0').update(readFileSync(d+'/'+f));
    }
  }
  return hash.digest('hex').slice(0,24);
}

function execute(ctx,action,id,extra) {
  const {dir,w}=ctx;
  validateWorkflow(w);
  if(w.active_content) check(isDeepStrictEqual(w,json(w.active_content+'/workflow.json')),'Workflow snapshots differ');
  if(action==='style') return {status:'STYLE',market:ctx.id,profile:style(dir)};
  const file=dir+'/terminal-state.json';
  const state=maybe(file,{seq:0});
  if(id && id===state.last?.id) return {status:'DUPLICATE',...state.last};
  const job=task(ctx);
  const step=job.step;
  const ticket=key(ctx,state,job);
  const header={market:ctx.id,id:ticket,step,article:w.active_content};
  const waiting=state.hold && (!state.hold.until || Date.parse(state.hold.until)>Date.now());
  if(action==='next') {
    check(!id,'Unexpected parameter');
    if(waiting) return {...header,...state.hold};
    return {...header,...job,...(state.failures?.length?{failures:state.failures}:{})};
  }
  check(id===ticket,'STALE: read next again');
  return transaction(write=>{
    ctx.write=write;ctx.silent=true;
    const last={id,step};
    const next={seq:state.seq+1,last};
    let status='SAVED';
    if(action==='defer') {
      check(state.hold?.status==='BLOCKED','Defer only after retries are exhausted');
      defer(ctx,state.hold.reason);
      status='DEFERRED';
    } else if(action==='resume') {
      check(waiting,'No paused job');
    } else {
      check(!waiting,'HOLD: resolve before resuming');
      if(action==='block') {
        const [field,...why]=extra;
        check(/^[a-zA-Z0-9_-]{1,64}$/.test(field??''),'block requires a field/ID');
        const reason=line(why.join(' '),'reason');
        next.failures=[...(state.failures??[]),{field,reason}];
        const n=next.failures.filter(v=>v.field===field).length;
        if(n>config(dir).max_retries || next.failures.length>=6) {
          status='BLOCKED';next.hold={status,field,reason};
        } else status='RETRY';
      } else if(action==='ready') {
        check(step==='production' && extra.length===2 && /^dpl_[a-zA-Z0-9]+$/.test(extra[1]),'Must confirm production SHA and deployment ID');
        const [sha,deployment_id]=extra;
        start(ctx,sha);
        write(dir+'/last-release.json',{article:header.article,sha,deployment_id,confirmed_at:new Date().toISOString()});
        status='READY';
      } else {
        check(action==='apply' && !extra.length && job.status!=='DEPLOY','Expected apply or trusted production confirmation');
        const raw=job.status==='AUTO'?'{}':readFileSync(0,'utf8').trim();
        check(raw.length>0 && raw.length<=128000,'Empty or oversized answer');
        const result=apply(ctx,job,step==='svg'?raw:JSON.parse(raw));
        if(typeof result==='string' && result.startsWith('HOLD')) {
          status='HOLD';
          next.hold={status,reason:result,until:new Date(Date.now()+30*60*1000).toISOString()};
        }
      }
    }
    write(file,next);
    return {status,step,id,article:w.active_content??header.article,seq:next.seq,...next.hold};
  });
}

function main(args) {
  const i=args.indexOf('--market');
  const market=i<0?undefined:args.splice(i,2)[1];
  check(i<0||market,'Missing market');
  const [action='next',id,...extra]=args;
  const router=json('workflow.json');
  const code=market??router.default_market;
  check(/^[a-z]{2}$/.test(code) && Object.hasOwn(router.markets,code),'Unknown market: '+code);
  const lock='.terminal-'+code+'.lock';
  try {mkdirSync(lock);} catch(e) {
    if(e.code==='EEXIST') return {status:'BUSY',market:code};
    throw e;
  }
  try {return execute(marketState(router,code),action,id,extra);}
  finally {rmdirSync(lock);}
}
try {console.log(JSON.stringify(main(process.argv.slice(2))));}
catch(e) {
  console.log(JSON.stringify({status:e.message.startsWith('STALE:')?'STALE':'ERROR',reason:e.message.slice(0,750)}));
  process.exitCode=1;
}
