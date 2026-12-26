import {existsSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {read,json,check,validateWorkflow,editorial,checkLock,fingerprints,imagePassed,visualGate} from './checks.mjs';
import {packageNotice} from './disclaimer.mjs';
import {marketState,config,instruction,discover,selection,verify,graph,verifyInsight} from './research.mjs';

export function persist(ctx,extra={},build=false) {
  const {file,w} = ctx;
  validateWorkflow(w);
  const files = {...extra,[file]:w};
  if (w.active_content) files[w.active_content+'/workflow.json'] = w;
  const backup = new Map();
  try {
    for (const [name,data] of Object.entries(files)) {
      if(ctx.write){ctx.write(name,data); continue;}
      mkdirSync(dirname(name),{recursive:true});
      backup.set(name,existsSync(name) ? read(name) : null);
      writeFileSync(name,typeof data === 'string' ? data : JSON.stringify(data,null,2)+'\n');
    }
    if (build) execFileSync(process.execPath,['scripts/build.mjs'],{stdio:ctx.silent?'pipe':'inherit'});
  } catch (error) {
    for (const [name,data] of backup) {
      if (data === null) rmSync(name,{force:true});
      else writeFileSync(name,data);
    }
    throw error;
  }
}

export function route(ctx) {
  const {w,id} = ctx;
  const base = w.active_content;
  const pending = w.stages.find(s => !s.checked);
  const result = {market:id,stage:pending?.id ?? 3,command:pending?.command ?? w.release.command,active_content:base};
  if (!pending) result.resume = 'check_production';
  if (pending?.id === 1) {
    result.step = w.research.step;
    if (w.research.failure) {
      result.failure = w.research.failure;
      if (result.failure.exhausted) result.command = 'commands/01-research/blocked.md';
    }
  }
  if (pending?.id === 3) {
    checkLock(w);
    verifyInsight(base,config(ctx.dir),2);
    editorial(base);
    const plan = json(base+'/image-prompts.json');
    const file = base+'/image-review.json';
    const done = existsSync(file) ? json(file).images : [];
    const next = plan.images.find(p => !imagePassed(base,p,done.find(v => v.id === p.id)));
    result.resume = next ? (existsSync(base+'/'+next.relative_path) ? 'refine' : 'create') : 'finalize_review';
    result.image = next?.id ?? null;
  }
  check(existsSync(result.command), 'Command missing: '+result.command);
  return result;
}

function stepTo(w,step) {
  w.research = {step};
  w.stages[0].command = instruction(step);
}

export function advance(ctx,step) {
  const {w,dir} = ctx;
  const c = config(dir);
  const inbox = dir+'/inbox.json';
  const extra = {};
  if (step === 'discovery') {
    const items = discover(json(inbox),c);
    if (!items.length) return 'HOLD: no recent candidates';
    extra[inbox] = items;
    stepTo(w,'scoring');
  } else if (step === 'scoring') {
    const selected = selection(dir,c,json(inbox));
    if (!selected) {
      stepTo(w,'discovery');
      persist(ctx);
      return 'HOLD: no new event above threshold';
    }
    w.active_content = selected.base;
    extra[selected.base+'/candidates.json'] = selected.batch;
    stepTo(w,'verification');
  } else if (step === 'verification') {
    verify(w.active_content,c);
    stepTo(w,'related');
  } else if (step === 'related') {
    graph(w.active_content,c,verify(w.active_content,c));
    stepTo(w,'insight');
  } else throw Error('Use finish 1 after insight');
  persist(ctx,extra);
  return route(ctx);
}

export function start(ctx,sha) {
  const {w} = ctx;
  check(w.cycle.enabled && sha,'Confirm previous production READY SHA first');
  // A build-only repair may be newer than the last change to workflow.json.
  const git = (...args) => execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  check(/^[0-9a-f]{40}$/.test(sha),'Release SHA mismatch');
  try {
    git('merge-base','--is-ancestor',sha,'HEAD');
    git('diff','--exit-code','--quiet',sha,'--',w.active_content);
    check(git('status','--porcelain','--',w.active_content)==='', 'Dirty release');
    const released=JSON.parse(git('show',sha+':'+w.active_content+'/workflow.json'));
    check(isDeepStrictEqual(released,w),'Wrong snapshot');
  } catch {
    throw Error('Release SHA mismatch: verify production commit and article tree');
  }
  visualGate(w.active_content,w);
  json(w.active_content+'/research.json');
  w.active_content = null;
  w.stages.forEach(s=>s.checked=false);
  delete w.editorial_blobs;
  stepTo(w,'discovery');
  persist(ctx);
  return route(ctx);
}

export function finish(ctx,number) {
  const {w,dir} = ctx;
  const base = w.active_content;
  const extra = {};
  if (number === 1) {
    check(w.research.step === 'insight','Research incomplete');
    verifyInsight(base,config(dir),1);
    delete w.research;
    w.stages[0].command = instruction('discovery');
  } else if (number === 2) {
    verifyInsight(base,config(dir),2);
    Object.assign(extra,packageNotice(dir,base,ctx.profile));
    editorial(base,extra);
    w.editorial_blobs = fingerprints(base,extra);
  } else {
    verifyInsight(base,config(dir),2);
    visualGate(base,w);
    const events = json(dir+'/events.json');
    const lead = json(base+'/candidates.json').selected;
    check(!events.some(e=>e.event_id === lead.event_id),'Duplicate release');
    const {event_id,title,url,follow_up_of,update} = lead;
    events.push({event_id,title,url,follow_up_of,update,path:base});
    extra[dir+'/events.json'] = events;
  }
  w.stages[number-1].checked = true;
  persist(ctx,extra,number===3);
  if (!ctx.silent) console.log('Prepared stage',number,'for',base,'(local only)');
}

export function defer(ctx,reason) {
  const {w,dir}=ctx;
  check(!w.stages[0].checked && w.active_content && reason,'Only an active investigation can be deferred');
  const path = w.active_content;
  const {event_id,title,url} = json(path+'/candidates.json').selected;
  const file = dir+'/deferred.json';
  const list = existsSync(file) ? json(file) : [];
  list.push({event_id,title,url,path,reason});
  // Preserve the incomplete article and its blocked snapshot, excluding it from the build.
  w.active_content = null;
  stepTo(w,'discovery');
  persist(ctx,{[file]:list});
  return path;
}

function main(args) {
  const index = args.indexOf('--market');
  const market = index < 0 ? undefined : args.splice(index,2)[1];
  check(index < 0 || market,'Missing market');
  const [action='next',arg,...rest] = args;
  const ctx = marketState(json('workflow.json'),market);
  const {w,dir} = ctx;
  validateWorkflow(w);
  if (w.active_content) check(isDeepStrictEqual(w,json(w.active_content+'/workflow.json')), 'Workflow snapshots differ');
  const pending = w.stages.find(s=>!s.checked);
  if (action === 'next') return route(ctx);
  if (action === 'start' && !pending) return start(ctx,arg);
  if (pending?.id === 1) {
    if (action === 'defer') {
      check(w.active_content && w.research.failure?.exhausted,'Only an exhausted article can be deferred');
      const path = defer(ctx,w.research.failure.reason);
      return console.log('HOLD: deferred '+path);
    }
    if (action === 'block') {
      check(arg && rest.length,'block <id> <reason>');
      check(/^[a-zA-Z0-9_-]{1,64}$/.test(arg),'Invalid failure ID');
      const old = w.research.failure;
      const attempts = w.research.attempts ??= {};
      const key = 'id:'+arg;
      const count = (attempts[key] ?? (old?.id === arg ? old.count : 0))+1;
      check(count<=config(dir).max_retries+1,'Retries exhausted. Resolve blocker before resuming.');
      attempts[key]=count;
      const exhausted = count > config(dir).max_retries;
      check(!(old?.exhausted && old.id === arg),'Retries exhausted. Resolve blocker before resuming.');
      w.research.failure = {id:arg,reason:rest.join(' '),count,exhausted};
      persist(ctx);
      return route(ctx);
    }
    if (action === 'advance' && arg === w.research.step) return advance(ctx,arg);
  }
  check(action === 'finish' && pending && arg === String(pending.id) && !rest.length,'Specify the first incomplete stage or step');
  finish(ctx,pending.id);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  try {
    const result=main(process.argv.slice(2));
    if (result) console.log(typeof result==='string'?result:JSON.stringify(result));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
