// Synthetic articles only. Never write a review to a real article or contact Vercel.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,mkdirSync,writeFileSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const path = 'contents/2026-12-26-demo';
const svg = '<svg viewBox="0 0 1600 900"><rect width="1600" height="900" fill="#FFFFFF"/></svg>';
const image = id => ({id,relative_path:'images/'+id+'.svg',alt:id,fact_ids:['F1'],reference_ids:[],fallback:'diagram'});
const review = id => ({id,relative_path:image(id).relative_path,changes:['test'],references:[],blockers:[],
  before_scores:[15,15,15,10,5,5],after_scores:[24,24,20,14,9,5],
  render_checks:{before:true,after:true,passed:true},sha256:createHash('sha256').update(svg).digest('hex')});

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(),'blog-flow-'));
  t.after(() => rmSync(cwd,{recursive:true,force:true}));
  for (const dir of ['scripts','commands']) cpSync(dir,join(cwd,dir),{recursive:true});
  const put = (name,data) => writeFileSync(join(cwd,name),typeof data === 'string' ? data : JSON.stringify(data));
  const get = name => JSON.parse(readFileSync(join(cwd,name),'utf8'));
  const git = (...args) => execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
  function run(...args) {
    const file = args[0] === 'build' ? 'scripts/build.mjs' : 'scripts/flow.mjs';
    const r = spawnSync(process.execPath,[file,...args],{cwd,encoding:'utf8'});
    if (r.status !== 0) throw Error(r.stderr);
    return r.stdout;
  }
  const next = () => JSON.parse(run('next'));
  const w = JSON.parse(readFileSync('workflow.json','utf8'));
  w.active_content = null;
  delete w.editorial_blobs;
  for (const s of w.stages) s.checked = false;
  put('workflow.json',w);
  put('index.html','archive');
  const write = (file,data) => put(path+'/'+file,data);
  const gate = stage => ({stage,status:'PASS',blockers:[],checked_at:'2026-12-26'});
  function research(dir = path) {
    mkdirSync(join(cwd,dir,'images'),{recursive:true});
    put(dir+'/research.json',{title:'Example',date:'2026-12-26'});
    put(dir+'/evidence.json',{schema_version:1,gate:gate(1),visuals:[],recovery:[],
      facts:[{id:'F1',critical:true,claim:'test',status:'VERIFIED',sources:[{url:'https://example.org',
        publisher:'example',checked_at:'2026-12-26',access:'body',method:'test',evidence:'fixture'}]}]});
  }
  function prepare(ids=['a','b']) {
    research();
    run('finish','1',path);
    assert.equal(next().stage,2);
    write('evidence.json',{...get(path+'/evidence.json'),gate:gate(2)});
    write('image-prompts.json',{theme:'white',images:ids.map(image),empty_reason:ids.length ? undefined : 'text only'});
    write('metadata.json',{date:'2026-12-26',title:'Example',test:false});
    const links = ids.map(id=>image(id).relative_path);
    for (const f of ['content.md','final.md']) write(f,'article'+links.map(p=>'![demo]('+p+')').join(''));
    write('index.html','article'+links.map(p=>'<a href="'+p+'"><img src="'+p+'" alt="demo"></a>').join(''));
    run('finish','2');
  }
  function inspect(ids=['a','b']) {
    for (const id of ids) write(image(id).relative_path,svg);
    write('image-review.json',{schema_version:1,status:'PASS',images:ids.map(review),gate:gate(3),empty_reason:'text only'});
  }
  return {cwd,put,get,write,run,next,prepare,inspect,research,git};
}

test('three calls, deployment-only resume, previous SHA required for new cycle', t => {
  const {next,prepare,inspect,run,get,research,git} = fixture(t);
  assert.equal(next().stage,1);
  prepare();
  assert.equal(next().resume,'create');
  run('build');
  assert.equal(get('dist/archive.json').entries.length,0);
  inspect();
  run('finish','3');
  assert.equal(next().resume,'check_production');
  assert.deepEqual(get('workflow.json'),get(path+'/workflow.json'));
  run('build');
  assert.equal(get('dist/archive.json').entries.length,1);
  git('init','-q');
  git('add','workflow.json',path);
  git('-c','user.name=Test','-c','user.email=test@example.org','commit','-qm','Release '+path);
  const other = path+'-2';
  research(other);
  assert.throws(()=>run('finish','1',other),/READY/);
  assert.throws(()=>run('finish','1',other,'bad'),/SHA mismatch/);
  run('finish','1',other,git('rev-parse','HEAD'));
  assert.equal(next().stage,2);
  assert.ok(get(path+'/workflow.json').stages.every(s=>s.checked));
});
test('partial review skips passed SVG, changed bytes resume that SVG', t => {
  const {prepare,inspect,write,next,run} = fixture(t);
  prepare();
  inspect(['a']);
  assert.equal(next().image,'b');
  assert.throws(()=>run('finish','3'),/Visual gate/);
  write('images/a.svg',svg+' ');
  assert.equal(next().image,'a');
  assert.equal(next().resume,'refine');
});
test('reject out-of-order finish, snapshot drift and altered text', t => {
  const {prepare,write,run,get,next} = fixture(t);
  assert.throws(()=>run('finish','2'),/first incomplete/);
  prepare();
  write('final.md','changed');
  assert.throws(next,/final.md/);
  write('workflow.json',{...get('workflow.json'),topic:'changed'});
  assert.throws(next,/snapshots/);
});
test('blocked source gate cannot advance', t => {
  const {research,write,get,run,next} = fixture(t);
  research();
  write('evidence.json',{...get(path+'/evidence.json'),gate:{stage:1,status:'BLOCKED'}});
  assert.throws(()=>run('finish','1',path),/Evidence gate/);
  assert.equal(next().stage,1);
});
test('unchecked render, low score, stale hash and blockers block publication', t => {
  const {prepare,inspect,get,write,run} = fixture(t);
  prepare();
  inspect();
  const r = get(path+'/image-review.json');
  for (const bad of [{render_checks:{}},{after_scores:[10,10,10,10,10,5]},{sha256:'wrong'},{blockers:['error']}]) {
    write('image-review.json',{...r,images:[{...r.images[0],...bad},r.images[1]]});
    assert.throws(()=>run('finish','3'),/Visual review failed/);
  }
  write('image-review.json',r);
  run('finish','3');
  write('images/b.svg','changed');
  assert.throws(()=>run('build'),/Visual review failed/);
});
test('empty plan requires a reason and publishes no unrelated images', t => {
  const {prepare,inspect,get,write,run,cwd} = fixture(t);
  prepare([]);
  inspect([]);
  const r = get(path+'/image-review.json');
  write('image-review.json',{...r,empty_reason:''});
  assert.throws(()=>run('finish','3'),/empty reason/);
  write('image-review.json',r);
  write('images/extra.svg','excluded');
  run('finish','3');
  run('build');
  assert.equal(existsSync(join(cwd,'dist',path,'images/extra.svg')),false);
});
test('legacy packaging is preserved while v2 still requires visual review', t => {
  const {cwd,write,run,get} = fixture(t);
  mkdirSync(join(cwd,path,'images'),{recursive:true});
  write('index.html','article');
  write('metadata.json',{date:'2026-12-26',title:'Old'});
  const stages = [1,2,3,4].map(id=>({id,checked:true,task:id===4?'quality_control_and_packaging':'legacy'}));
  write('workflow.json',{stages});
  run('build');
  assert.equal(get('dist/archive.json').entries.length,1);
  write('workflow.json',{schema_version:2,stages});
  assert.throws(()=>run('build'),/image-prompts|image-review/);
});
test('build failure restores both pending snapshots', t => {
  const {prepare,inspect,get,run,cwd} = fixture(t);
  prepare();
  inspect();
  rmSync(join(cwd,'index.html'));
  assert.throws(()=>run('finish','3'),/index.html/);
  assert.equal(get('workflow.json').stages[2].checked,false);
  assert.deepEqual(get('workflow.json'),get(path+'/workflow.json'));
});
