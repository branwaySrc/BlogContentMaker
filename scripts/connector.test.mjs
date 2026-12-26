import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,mkdirSync,writeFileSync,cpSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';

test('connector verifies pinned bytes, rejects partial builds and restores exact Git history offline',t=>{
  const dir=mkdtempSync(join(tmpdir(),'connector-'));
  t.after(()=>rmSync(dir,{force:true,recursive:true}));
  const src=join(dir,'src'),cwd=join(dir,'offline');
  mkdirSync(join(src,'markets/kr'),{recursive:true});
  for(const f of ['workflow.json','markets/kr/workflow.json']) writeFileSync(join(src,f),'{}');
  cpSync(src,cwd,{recursive:true});
  const git=(...args)=>execFileSync('git',args,{cwd:src,encoding:'utf8'}).trim();
  git('init','-q');
  const chain=[];
  function save() {
    git('add','.');
    const tree={sha:git('write-tree')},parents=chain.map(c=>({sha:c.sha}));
    const message='Example';
    const author={name:'Tester',email:'test@example.org',date:'2026-12-26T00:00:00Z'};
    const env={...process.env,GIT_AUTHOR_DATE:author.date,GIT_COMMITTER_DATE:author.date};
    const sha=execFileSync('git',['-c','user.name=Tester','-c','user.email=test@example.org','commit-tree',tree.sha,
      ...parents.flatMap(p=>['-p',p.sha]),'-m',message],{cwd:src,env,encoding:'utf8'}).trim();
    chain.unshift({sha,tree,parents,author,committer:author,message});
    return {sha:tree.sha,truncated:false,tree:git('ls-tree','-rt',tree.sha).split('\n').map(row=>{
      const [mode,type,sha,path]=row.split(/\s+/);
      return {mode,type,sha,path};
    })};
  }
  const deployed=save();
  writeFileSync(join(src,'other.txt'),'not downloaded');
  const current=save();
  const run=(data,...args)=>spawnSync(process.execPath,[resolve('scripts/connector.mjs'),...args],
    {cwd,input:JSON.stringify(data),encoding:'utf8'});
  assert.equal(run({...current,truncated:true},'check','kr').status,1);
  assert.equal(run(current,'check','kr').status,0);
  assert.match(spawnSync(process.execPath,[resolve('scripts/build.mjs')],{cwd,encoding:'utf8'}).stderr,/Fetch all files/);
  assert.equal(run(current,'full','kr').status,1);
  const history={chain,current,deployed};
  const [head,release]=chain.map(c=>c.sha);
  assert.equal(run(history,'history',release,head).status,1);
  const result=run(history,'history',head,release);
  assert.equal(result.status,0,result.stderr);
  assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8'}).trim(),head);
  assert.equal(execFileSync('git',['show',release+':markets/kr/workflow.json'],{cwd,encoding:'utf8'}),'{}');
  writeFileSync(join(cwd,'other.txt'),'not downloaded');
  assert.equal(run(current,'full','kr').status,0);
  writeFileSync(join(cwd,'workflow.json'),'tampered');
  assert.equal(run(current,'check','kr').status,1);
});
