// Offline helper for a fresh temporary directory populated via GitHub tools.
// No network, no credentials, no changes to production state.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, writeFileSync, rmSync} from 'node:fs';
import {dirname,basename} from 'node:path';
import {check,json} from './checks.mjs';

const blob=data=>createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
const git=(args,input)=>execFileSync('git',args,{input,encoding:'utf8'}).trim();
const valid=x=>/^[a-f0-9]{40}$/.test(x);

export function verifySnapshot(tree,market,full=false) {
  check(!tree.truncated && valid(tree.sha),'Incomplete tree');
  check(/^[a-z]{2}$/.test(market),'Unknown market');
  const w=json('markets/'+market+'/workflow.json');
  const entries=tree.tree.filter(e=>e.type==='blob');
  const required=entries.filter(({path:p})=>full || p==='workflow.json' || p.startsWith('scripts/') ||
    p.startsWith('commands/') || p.startsWith('markets/'+market+'/') ||
    (w.active_content && p.startsWith(w.active_content+'/')));
  check(required.some(e=>e.path==='workflow.json') && required.some(e=>e.path==='markets/'+market+'/workflow.json'),'Missing workflow');
  for(const {path,sha} of required) {
    check(!path.startsWith('/') && !path.includes('..') && !path.includes('\\'),'Unsafe path');
    check(existsSync(path) && blob(readFileSync(path))===sha,'Missing or changed: '+path);
  }
}

// Import only the tree objects. Unrelated article bodies stay on GitHub.
function trees(data,root) {
  check(!data.truncated && data.sha===root && valid(root),'Tree mismatch');
  const dirs=new Map([['.',root]]);
  for(const e of data.tree) if(e.type==='tree') dirs.set(e.path,e.sha);
  for(const [dir,sha] of dirs) {
    const input=data.tree.filter(e=>dirname(e.path)===dir).map(e=>{
      check(valid(e.sha) && !/[\0\t\n]/.test(e.path),'Bad tree entry');
      return e.mode+' '+e.type+' '+e.sha+'\t'+basename(e.path)+'\0';
    }).join('');
    check(git(['mktree','-z','--missing'],input)===sha,'Tree hash mismatch: '+dir);
  }
}
function commit(c) {
  const author=p=>p.name+' <'+p.email+'> '+Math.floor(Date.parse(p.date)/1000)+' +0000';
  const payload=['tree '+c.tree.sha,...c.parents.map(p=>'parent '+p.sha),
    'author '+author(c.author),'committer '+author(c.committer),'',c.message].join('\n');
  const v=c.verification;
  const candidates=[payload,payload.replaceAll(' +0000\n',' +0900\n')].flatMap(s=>[s,s+'\n']);
  if(v?.signature && v.payload) candidates.push(v.payload.replace('\n\n','\ngpgsig '+v.signature.replaceAll('\n','\n ')+'\n\n'));
  for(const raw of candidates) {
    if(git(['hash-object','-t','commit','--stdin'],raw)===c.sha) {
      git(['hash-object','-w','-t','commit','--stdin'],raw);
      return;
    }
  }
  throw Error('Cannot reproduce Git commit '+c.sha+' exactly. Use a full checkout.');
}
export function history(head,release,{chain,current,deployed}) {
  check(!existsSync('.git') && valid(head) && valid(release),'Use a fresh directory and full SHAs');
  check(chain[0]?.sha===head && chain.at(-1)?.sha===release,'Wrong history endpoints');
  for(const [i,c] of chain.entries()) {
    check(valid(c.sha) && (i===0 || chain[i-1].parents.some(p=>p.sha===c.sha)),'Broken commit chain');
  }
  git(['init','-q']);
  trees(current,chain[0].tree.sha);
  if(release!==head) trees(deployed,chain.at(-1).tree.sha);
  const files=current.tree.filter(e=>e.type==='blob' && /^(contents|markets)\/[a-z]{2}\/[a-zA-Z0-9._/-]+$/.test(e.path)
    && !e.path.includes('..') && existsSync(e.path));
  if(files.length) {
    const hashes=git(['hash-object','-w','--stdin-paths'],files.map(e=>e.path).join('\n')+'\n').split('\n');
    check(files.every((e,i)=>e.sha===hashes[i]),'Changed snapshot');
  }
  chain.forEach(commit);
  writeFileSync('.git/shallow',release+'\n');
  git(['update-ref','HEAD',head]);
  git(['read-tree',head]);
  git(['merge-base','--is-ancestor',release,head]);
}

if(process.argv[1]?.endsWith('connector.mjs')) {
  const [action,a,b]=process.argv.slice(2);
  const input=JSON.parse(readFileSync(0,'utf8'));
  if(action==='history') history(a,b,input);
  else {
    check(['check','full'].includes(action) && /^[a-z]{2}$/.test(a),'Expected check/full MARKET or history HEAD RELEASE');
    verifySnapshot(input,a,action==='full');
    if(action==='full') rmSync('.connector-partial',{force:true});
    else writeFileSync('.connector-partial',input.sha);
  }
  console.log('OK');
}
