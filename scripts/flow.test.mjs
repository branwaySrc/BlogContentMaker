// Synthetic articles only. Never write a review to a real article or contact Vercel.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,mkdirSync,writeFileSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';

import {formatNotice} from './disclaimer.mjs';
import {checkSourceLinks} from './checks.mjs';
import {rank,discover,config} from './research.mjs';
const date = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
const path = 'contents/kr/'+date+'-demo';
const state = 'markets/kr/workflow.json';
const inbox = 'markets/kr/inbox.json';
const lead = {url:'https://www.mk.co.kr/news/stock/111',title:'Example',published_at:new Date().toISOString()};
const rated = {...lead,event_id:'demo',reason:'test',ratings:{impact:5,scale:5,connections:5,credibility:5,novelty:5,continuity:5}};

const svg = '<svg viewBox="0 0 1600 900"><rect width="1600" height="900" fill="#FFFFFF"/></svg>';
const image = id => ({id,relative_path:'images/'+id+'.svg',alt:id,fact_ids:['F1'],reference_ids:[],fallback:'diagram'});
const review = id => ({id,relative_path:image(id).relative_path,changes:['test'],references:[],blockers:[],
  before_scores:[15,15,15,10,5,5],after_scores:[24,24,20,14,9,5],
  render_checks:{before:true,after:true,passed:true},sha256:createHash('sha256').update(svg).digest('hex')});

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(),'blog-flow-'));
  t.after(() => rmSync(cwd,{recursive:true,force:true}));
  for (const dir of ['scripts','commands','markets']) cpSync(dir,join(cwd,dir),{recursive:true});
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
  cpSync('workflow.json',join(cwd,'workflow.json'));
  const w = get(state);
  w.research = {step:'discovery'};
  w.stages[0].command = 'commands/01-research/01-discovery.md';
  w.active_content = null;
  delete w.editorial_blobs;
  for (const s of w.stages) s.checked = false;
  put(state,w);
  put('index.html','archive');
  const write = (file,data) => put(path+'/'+file,data);
  const gate = stage => ({stage,status:'PASS',blockers:[],checked_at:'2026-12-26'});
  function research() {
    put(inbox,[lead]);
    run('advance','discovery');
    put(inbox,[rated]);
    run('advance','scoring');
    mkdirSync(join(cwd,path,'images'),{recursive:true});
    write('research.json',{title:'Example',date});
    const source = {publisher:'example',checked_at:lead.published_at,access:'FULL_TEXT',method:'test',evidence:'fixture'};
    write('evidence.json',{schema_version:1,gate:gate(1),visuals:[],recovery:[],
      facts:[{id:'F1',critical:true,claim:'test',status:'VERIFIED',sources:[
        {...source,url:lead.url,role:'primary',origin:'report'},
        {...source,url:'https://example.org/filing',role:'official',origin:'report'},
        {...source,url:'https://example.net/story',role:'secondary',origin:'report'}]}]});
    write('news-graph.json',{root:'demo',nodes:[],empty_reason:'no related items',counter_search:{query:'test',result:'none'}});
    write('insight.json',{thesis:'fixture',risk:'test',watch:'next',fact_ids:['F1'],node_ids:[]});
  }
  function prepare(ids=['a','b']) {
    research();
    run('advance','verification');
    run('advance','related');
    run('finish','1');
    assert.equal(next().stage,2);
    write('evidence.json',{...get(path+'/evidence.json'),gate:gate(2)});
    write('image-prompts.json',{theme:'white',images:ids.map(image),empty_reason:ids.length ? undefined : 'text only'});
    write('metadata.json',{date,title:'Example',test:false});
    const links = ids.map(id=>image(id).relative_path);
    for (const f of ['content.md','final.md']) write(f,'# Example\n\narticle'+links.map(p=>'![demo]('+p+')').join('')+'\n## 출처\n\n[매체]('+lead.url+')');
    write('index.html','<h1>Example</h1>article'+links.map(p=>'<a href="'+p+'"><img src="'+p+'" alt="demo"></a>').join('')+'<h2>출처</h2><p><a href="'+lead.url+'">매체</a></p>');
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
  assert.deepEqual(get(state),get(path+'/workflow.json'));
  run('build');
  assert.equal(get('dist/archive.json').entries.length,1);
  assert.equal(get('dist/archive.json').entries[0].path,path+'/index.html');
  git('init','-q');
  git('add','workflow.json',path);
  git('-c','user.name=Test','-c','user.email=test@example.org','commit','-qm','Release '+path);
  assert.throws(()=>run('start'),/READY/);
  assert.throws(()=>run('start','bad'),/SHA mismatch/);
  run('start',git('rev-parse','HEAD'));
  assert.equal(next().step,'discovery');
  assert.ok(get('markets/kr/events.json').some(e=>e.event_id === 'demo'));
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
  write('workflow.json',{...get(state),topic:'changed'});
  assert.throws(next,/snapshots/);
});
test('blocked source gate cannot advance', t => {
  const {research,write,get,run,next} = fixture(t);
  research();
  write('evidence.json',{...get(path+'/evidence.json'),gate:{stage:1,status:'BLOCKED'}});
  assert.throws(()=>run('advance','verification'),/Evidence gate/);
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
  const {cwd,put,run,get} = fixture(t);
  const path = 'contents/2026-12-25-legacy';
  const write = (name,data)=>put(path+'/'+name,data);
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
  assert.equal(get(state).stages[2].checked,false);
  assert.ok(!get('markets/kr/events.json').some(e=>e.event_id === 'demo'));
  assert.deepEqual(get(state),get(path+'/workflow.json'));
});
test('primary host, URL tracking, 24-hour window, score and event deduplication', () => {
  const c = config('markets/kr');
  const now = Date.parse(lead.published_at);
  const stale = {...lead,published_at:new Date(now-25*3600000).toISOString()};
  const future = {...lead,published_at:new Date(now+5000).toISOString()};
  assert.deepEqual(discover([lead,stale,future,{...lead,url:lead.url+'?utm_campaign=abc'}],c,now),[lead]);
  assert.throws(()=>discover([{...lead,url:'https://mk.co.kr.invalid/1'}],c,now),/primary/);
  assert.throws(()=>discover(Array(6).fill(lead),c,now),/limit/);
  const second = {...rated,url:lead.url+'2',title:'Other',event_id:'test',ratings:{...rated.ratings,impact:0}};
  assert.deepEqual(rank([second,rated],c,[],now).map(x=>x.score),[100,75]);
  assert.equal(rank([rated,second],c,[{event_id:'demo',title:'Event'}],now)[0].event_id,'test');
  assert.throws(()=>rank([{...rated,ratings:{...rated.ratings,scale:6}}],c,[],now),/Rating/);
  const change = {...second,follow_up_of:'demo',update:'New facts'};
  assert.equal(rank([change],c,[rated],now).length,1);
  assert.equal(rank([{...change,event_id:'update-two'}],c,[rated,change],now).length,0);
});
test('repeated origin is not cross verification, retries persist, graph depth is bounded', t => {
  const {research,write,get,run,next} = fixture(t);
  research();
  const e = get(path+'/evidence.json');
  e.facts[0].status = 'CROSS_VERIFIED';
  write('evidence.json',e);
  assert.throws(()=>run('advance','verification'),/Same origin/);
  for (let n=0;n<3;n++) run('block','F1','missing evidence');
  assert.equal(next().failure.exhausted,true);
  assert.throws(()=>run('block','F1','again'),/exhausted/);
  e.facts[0].sources[2].origin = 'interview';
  write('evidence.json',e);
  run('advance','verification');
  assert.equal(next().step,'related');
  const g = get(path+'/news-graph.json');
  const node = {relation:'RISKS',url:'https://example.net/story',summary:'Test',fact_id:'F1'};
  g.nodes = [{...node,id:'a',parent:'demo'},{...node,id:'b',parent:'a'},{...node,id:'c',parent:'b'}];
  write('news-graph.json',g);
  assert.throws(()=>run('advance','related'),/branch/);
  g.nodes.pop();
  g.counter_search.node = 'a';
  write('news-graph.json',g);
  run('advance','related');
  assert.throws(()=>run('finish','1'),/Unlinked/);
  write('insight.json',{...get(path+'/insight.json'),node_ids:['a']});
  run('finish','1');
  assert.equal(next().stage,2);
});
test('default KR route is isolated from a second market, unregistered markets fail closed', t => {
  const {cwd,run,get,put,next} = fixture(t);
  assert.throws(()=>run('next','--market','us'),/Unknown market/);
  const router = get('workflow.json');
  router.markets.zz = 'markets/zz/workflow.json';
  put('workflow.json',router);
  cpSync(join(cwd,'markets/kr'),join(cwd,'markets/zz'),{recursive:true});
  put(router.markets.zz,{...get(state),market:'zz'});
  put('markets/zz/market.json',{...get('markets/kr/market.json'),market:'zz'});
  put('markets/zz/inbox.json',[lead]);
  run('advance','discovery','--market','zz');
  assert.equal(next().step,'discovery');
  assert.equal(JSON.parse(run('next','--market','zz')).step,'scoring');
});
test('no qualifying topic stays in discovery without creating an article',t=>{
  const {cwd,run,put,next}=fixture(t);
  put(inbox,[lead]);
  run('advance','discovery');
  put(inbox,[{...rated,ratings:{...rated.ratings,impact:0,scale:0}}]);
  assert.match(run('advance','scoring'),/HOLD/);
  assert.equal(next().step,'discovery');
  assert.equal(existsSync(join(cwd,'contents')),false);
});
test('exhausted item is retained but cannot stall discovery or enter the archive',t=>{
  const {research,run,get,put,next}=fixture(t);
  research();
  assert.throws(()=>run('defer'),/exhausted/);
  for (let n=0;n<3;n++) run('block','F1','missing body');
  assert.match(next().command,/blocked.md/);
  run('defer');
  assert.equal(next().step,'discovery');
  assert.ok(get(path+'/workflow.json').research.failure.exhausted);
  put(inbox,[lead]);
  run('advance','discovery');
  put(inbox,[rated]);
  assert.match(run('advance','scoring'),/HOLD/);
  run('build');
  assert.equal(get('dist/archive.json').entries.length,0);
});
test('GitHub-only release must have valid evidence and a matching event record',t=>{
  const {prepare,inspect,run,get,put,write}=fixture(t);
  prepare();
  inspect();
  run('finish','3');
  const file = 'markets/kr/events.json';
  const events = get(file);
  put(file,[]);
  assert.throws(()=>run('build'),/release event/);
  put(file,events);
  write('news-graph.json',{...get(path+'/news-graph.json'),counter_search:null});
  assert.throws(()=>run('build'),/counter-evidence/);
});
test('reader copy keeps real F1 names and matching source links, never internal markers',()=>{
  const md = 'F1 그랑프리\n\n## 출처\n\n[매체](https://example.org/?a=1&b=2)';
  const html = '<h2>출처</h2><p><a href="https://example.org/?a=1&amp;b=2">매체</a></p>';
  checkSourceLinks(md,md,html);
  for (const marker of ['(F1)','(F4, F5)','[F01~F03]','(F7, 공시 기준)']) {
    assert.throws(()=>checkSourceLinks(md,md,marker+html),/internal fact/);
  }
  assert.throws(()=>checkSourceLinks(md,md,html.replace('매체','다른 매체')),/differ/);
  assert.throws(()=>checkSourceLinks(md,md+' · [매체](https://example.org/?a=1&b=2)',html),/Duplicate/);
  assert.throws(()=>checkSourceLinks(md,md,html.replace('<p>','<ul>')),/publisher links/);
});

test('packaging inserts one notice below the title using the selected article local date',()=>{
  const settings = JSON.parse(readFileSync('markets/kr/writing.json')).disclaimer;
  const md = '# Example\n\nBody';
  const html = '<h1 class="title">Example</h1><p>Body</p>';
  const stamp = '2026-12-31T15:01:00Z';
  const apply = (m,h) => formatNotice(settings,stamp,'Asia/Seoul',m,h);
  const first = apply(md,html);
  assert.match(first.markdown,/^# Example\n\n<!-- market-disclaimer -->\n\n> \*\*2027\.01\.01 기준/);
  assert.match(first.html,/<\/h1><!-- market-disclaimer --><aside[^>]*><strong[^>]*>2027\.01\.01 기준/);
  assert.ok(first.html.includes(settings.body));
  assert.deepEqual(apply(first.markdown,first.html),first);
  const changed = formatNotice({...settings,body:'Updated'},stamp,'Asia/Seoul',first.markdown,first.html);
  assert.ok(!changed.markdown.includes(settings.body) && !changed.html.includes(settings.body));
  assert.deepEqual(formatNotice({enabled:false},null,null,first.markdown,first.html),{markdown:md,html});
  for (const bad of [undefined,'2026-12-26','2026-02-30T10:00:00Z']) {
    assert.throws(()=>formatNotice(settings,bad,'Asia/Seoul',md,html),/published_at/);
  }
});

test('stage 2 locks formatted files, keeps the draft clean and publishes one copy',t=>{
  const {cwd,prepare,inspect,run}=fixture(t);
  prepare();
  const read = name=>readFileSync(join(cwd,name),'utf8');
  assert.ok(!read(path+'/content.md').includes('market-disclaimer'));
  assert.ok(read(path+'/final.md').includes('경제 뉴스 및 공개 자료 기반 인사이트'));
  inspect();
  run('finish','3');
  const html = read('dist/'+path+'/index.html');
  assert.equal(html,read(path+'/index.html'));
  assert.equal(html.split('투자를 권유하지 않습니다.').length,2);
});

test('KR company examples have a separate bounded budget only for optional stage 2 facts',t=>{
  const {cwd,prepare,get,put,write,run,inspect}=fixture(t);
  prepare();
  const e=get(path+'/evidence.json');
  const source=e.facts[0].sources[1];
  const extra=code=>({id:'company-'+code,company_code:code,critical:false,status:'VERIFIED',
    claim:'Product of '+code,sources:[
      {...source,role:'official',url:'https://example.org/product/'+code},
      {...source,role:'related',url:'https://stock.naver.com/domestic/stock/'+code+'/price'}]});
  const update=()=>{
    write('evidence.json',e);
    const w=get(state);
    const bytes=readFileSync(join(cwd,path,'evidence.json'));
    w.editorial_blobs['evidence.json']=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    write('workflow.json',w);
    put(state,w);
  };
  e.facts.push(...['000001','000002','000003'].map(extra));
  update();
  assert.equal(JSON.parse(run('next')).stage,3);
  e.facts.push(extra('000004'));update();
  assert.throws(()=>run('next'),/Company example limit/);
  e.facts.pop();
  e.facts[1].critical=true;update();
  assert.throws(()=>run('next'),/Invalid company example/);
  e.facts[1].critical=false;e.facts[1].company_code='000009';update();
  assert.throws(()=>run('next'),/Invalid company example/);
  e.facts[1].company_code='000001';
  for(const f of e.facts) delete f.company_code;
  update();
  assert.throws(()=>run('next'),/Source limits/);
  e.facts.splice(1,3,...['000001','000002','000003'].map(extra));update();
  inspect();
  run('finish','3');
  assert.equal(get('dist/archive.json').entries.length,1);
});

test('stage 3 preflight rejects malformed insight and preserves locked text',t=>{
  const {prepare,write,get,next}=fixture(t);
  prepare();
  const i=get(path+'/insight.json');
  write('insight.json',{...i,risk:['wrong type']});
  assert.throws(next,/Unlinked insight/);
  write('insight.json',i);
  assert.equal(next().resume,'create');
});

test('a changed headline and an unverified URL fail before images, even when copies agree',t=>{
  const {cwd,write,prepare}=fixture(t);
  prepare([]);
  const run=()=>spawnSync(process.execPath,['--input-type=module','-e',
    "import {editorial} from './scripts/checks.mjs'; editorial('"+path+"')"],{cwd,encoding:'utf8'});
  const names=['content.md','final.md','index.html'];
  const files=names.map(f=>readFileSync(join(cwd,path,f),'utf8'));
  write('index.html',files[2].replace('Example','Example 90000'));
  assert.match(run().stderr,/Article titles differ/);
  names.forEach((f,i)=>write(f,files[i].replace(lead.url,'https://example.org/fake')));
  assert.match(run().stderr,/Unverified article source/);
});

test('packaging an unmarked notice keeps final-only edits without duplicating the notice',t=>{
  const {cwd,write,prepare}=fixture(t);
  prepare([]);
  const {body}=JSON.parse(readFileSync('markets/kr/writing.json','utf8')).disclaimer;
  write('final.md','# Example\n\n**2026.12.26 기준 · 안내**\n\n'+body+'\n\nFinal edit');
  write('index.html','<h1>Example</h1><aside><strong>안내</strong><p>'+body+'</p></aside><p>Final edit</p>');
  const result=JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',
    "import {packageNotice} from './scripts/disclaimer.mjs';console.log(JSON.stringify(packageNotice('markets/kr','"+path+"')))"],{cwd,encoding:'utf8'}));
  for(const text of Object.values(result)) {
    assert.equal(text.split(body).length,2);
    assert.ok(text.includes('Final edit'));
  }
});
