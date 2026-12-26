import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync,existsSync,readFileSync,writeFileSync,mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync,execFileSync} from 'node:child_process';

const market='markets/kr/', state=market+'workflow.json';
const lead={title:'테스트 원문',published_at:new Date().toISOString(),url:'https://www.mk.co.kr/news/stock/1000000'};
const source={publisher:'매체',origin:'original-report',published:'2026-01-01',method:'fixture',access:'RETURNED_BODY',evidence:'test only'};
const verification={sources:{S1:{...source,role:'primary',url:lead.url},S2:{...source,publisher:'기관',role:'official',url:'https://example.org/report?a=1&b=2'}},
  facts:[{id:'F1',claim:'가상 사례',critical:true,refs:['S1','S2']}],secondary_unavailable:'test'};
const linked={fact_ids:['F1']};
const section={heading:'사례',paragraphs:['첫 문단','다음 단락'],...linked};

function fixture(t) {
  const cwd=mkdtempSync(join(tmpdir(),'terminal-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  for(const f of ['workflow.json','commands','scripts','index.html','markets']) cpSync(f,join(cwd,f),{recursive:true});
  const get=f=>JSON.parse(readFileSync(join(cwd,f),'utf8'));
  const put=(f,x)=>writeFileSync(join(cwd,f),typeof x==='string'?x:JSON.stringify(x));
  const w=get(state);
  w.active_content=null;
  w.stages.forEach(s=>s.checked=false);
  w.research={step:'discovery'};
  w.stages[0].command='commands/01-research/01-discovery.md';
  delete w.editorial_blobs;
  put(state,w);
  for(const f of ['terminal-state.json','last-release.json']) rmSync(join(cwd,market+f),{force:true});
  put(market+'events.json',[]);put(market+'deferred.json',[]);put(market+'score-cache.json',[]);
  // Production style changes must not alter this fixture's expected output.
  const profile=get(market+'writing.json');
  profile.version=1;
  Object.assign(profile.structure,{section_range:[2,5],summary_items:3,paragraphs_per_section:[1,3],
    watch_items:[2,4],section_summary:false,max_companies:3});
  put(market+'writing.json',profile);
  function call(args=[],answer='') {
    const r=spawnSync(process.execPath,['scripts/terminal.mjs',...args],{cwd,encoding:'utf8',
      input:typeof answer==='string'?answer:JSON.stringify(answer)});
    assert.ok(r.stdout,r.stderr);
    return JSON.parse(r.stdout);
  }
  const submit=(step,data)=>{
    const next=call();
    assert.equal(next.step,step,JSON.stringify(next));
    const res=call(['apply',next.id],data);
    assert.equal(res.status,'SAVED',JSON.stringify(res));
    return res;
  };
  function research(companies=[]) {
    submit('discovery',[lead]);
    submit('scoring',[{event_id:'terminal-demo',reason:'test',question:'왜?',ratings:[5,5,5,5,5,5]}]);
    submit('verification',verification);
    submit('related',{nodes:[],facts:[],sources:{},counter_search:{query:'위험',result:'없음'},empty_reason:'없음'});
    return submit('insight',{...linked,thesis:'테스트',risk:'반론',watch:'조건',node_ids:[],outline:['첫째','둘째'],companies}).article;
  }
  return {cwd,get,put,call,submit,research};
}
test('stale and duplicate answers cannot complete the next task. Busy and hold never consume input',t=>{
  const {cwd,call}=fixture(t);
  const ticket=call();
  assert.deepEqual(call(),ticket);
  assert.equal(call(['apply','obsolete'],[lead]).status,'STALE');
  assert.equal(call(['apply',ticket.id],[]).status,'HOLD');
  assert.equal(call(['apply',ticket.id],[]).status,'DUPLICATE');
  const hold=call();
  assert.equal(hold.status,'HOLD');
  assert.equal(call(['resume',hold.id]).status,'SAVED');
  assert.equal(call(['next','--market','zz']).status,'ERROR');
  mkdirSync(join(cwd,'.terminal-kr.lock'));
  assert.equal(call().status,'BUSY');
});
test('failed validation rolls back data. Alternating IDs do not reset retry counts',t=>{
  const {call,submit,get,cwd}=fixture(t);
  submit('discovery',[lead]);
  const job=call();
  assert.equal(call(['apply',job.id],[{ratings:[]}]).status,'ERROR');
  assert.deepEqual(call(),job);
  submit('scoring',[{event_id:'other',reason:'test',question:'what',ratings:[5,5,5,5,5,5]}]);
  const v=call();
  assert.equal(call(['apply',v.id],{...verification,facts:[{...verification.facts[0],critical:false}]}).status,'ERROR');
  assert.ok(!existsSync(join(cwd,v.article,'evidence.json')));
  assert.equal(get(state).research.step,'verification');
  for (const id of ['F1','F2','F1','F1']) call(['block',call().id,id,'missing']);
  assert.equal(call().status,'BLOCKED');
  assert.equal(call(['apply',v.id],verification).status,'STALE');
  const previous=call();
  assert.equal(call(['defer',previous.id]).status,'DEFERRED');
  assert.equal(call().step,'discovery');
  assert.ok(existsSync(join(cwd,previous.article,'candidates.json')));
  assert.equal(get(market+'deferred.json')[0].path,previous.article);
});
test('single-source writing, style snapshot, safe HTML, original SVG workflow and exact release-tree resume',t=>{
  const {cwd,get,put,call,submit,research}=fixture(t);
  const b=research(['기업']);
  const profile=get(market+'writing.json');
  profile.direction.opening='새 문체';profile.structure.summary_items=5;profile.version=2;put(market+'writing.json',profile);
  assert.equal(call().context.summary_items,3);
  submit('opening',{title:'기사 & 전망',intro:['<예시>'],summary:['요약1','요약2','요약3'],...linked});
  const part=call();
  submit('section',section);
  assert.equal(call(['apply',part.id],section).status,'DUPLICATE');
  submit('section',{...section,heading:'한계'});
  const bad={market:'KOSPI',code:'000001',claim:'사업',paragraph:'설명',
    official:{...source,url:lead.url},stock:{...source,url:'https://stock.naver.com/domestic/stock/000001/price'}};
  assert.equal(call(['apply',call().id],bad).status,'ERROR');
  assert.equal(call().step,'company');
  submit('company',{market:'KOSPI',code:'000001',claim:'사업',paragraph:'설명',
    official:{...source,url:'https://example.org/ir'},stock:{...source,url:'https://stock.naver.com/domestic/stock/000001/price'}});
  submit('ending',{watch:['하나','둘'],conclusion:'결론',tags:['예시'],...linked});
  submit('images',{images:[{id:'one',section:1,alt:'도표',visual_type:'기존',composition:'구성',fallback:'독자',...linked}]});
  submit('package');
  const file=f=>readFileSync(join(cwd,b,f),'utf8');
  assert.equal(get(b+'/metadata.json').style_version,1);
  assert.equal(file('index.html').split('투자를 권유하지 않습니다.').length,2);
  assert.match(file('index.html'),/&lt;예시&gt;/);
  assert.match(file('index.html'),/a=1&amp;b=2/);
  assert.ok(!file('content.md').includes('market-disclaimer'));
  assert.match(file('final.md'),/market-disclaimer/);
  assert.equal(call().context.image.id,'one');
  assert.equal(call(['apply',call().id],'<svg></svg>').status,'ERROR');
  assert.ok(!existsSync(join(cwd,b,'images/one.svg')));
  submit('svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><rect width="1600" height="900" fill="#FFFFFF"/></svg>');
  submit('release');
  assert.equal(get('dist/archive.json').entries.length,1);
  assert.equal(call().status,'DEPLOY');
  assert.equal(call(['apply',call().id],{}).status,'ERROR');
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
  git('init','-q');
  const commit=message=>git('-c','user.name=Test','-c','user.email=test@example.org','commit','-qm',message);
  git('add','contents','markets');commit('Release');
  put('repair.txt','fix');git('add','repair.txt');commit('repaired build');
  const ready=git('rev-parse','HEAD');
  assert.equal(call(['ready',call().id,ready,'dpl_abc']).status,'READY');
  assert.equal(get(market+'last-release.json').sha,ready);
  assert.equal(call().step,'discovery');
  assert.equal(get(b+'/workflow.json').stages[2].checked,true);
});
test('an unchanged candidate reuses ratings and a new title requires a fresh score',t=>{
  const {call,submit}=fixture(t);
  submit('discovery',[lead]);
  const result=call(['apply',call().id],[{event_id:'skip',reason:'not useful',question:'why',ratings:[0,0,0,0,0,0]}]);
  assert.equal(result.status,'HOLD');
  call(['resume',call().id]);
  submit('discovery',[lead]);
  assert.equal(call().status,'AUTO');
  assert.equal(call(['apply',call().id]).status,'HOLD');
  call(['resume',call().id]);
  submit('discovery',[{...lead,title:'another title'}]);
  assert.equal(call().status,'INPUT');
});
test('late invalid data cannot publish a partial package or empty a previous draft',t=>{
  const {research,submit,call,get,cwd}=fixture(t);
  const b=research();
  submit('opening',{title:'테스트',intro:['시작'],summary:['1','2','3'],...linked});
  submit('section',section);submit('section',section);
  submit('ending',{watch:['1','2'],conclusion:'결론',tags:['태그'],...linked});
  const draft=get(b+'/draft.json');
  assert.equal(call(['apply',call().id],{images:[]}).status,'ERROR');
  assert.deepEqual(get(b+'/draft.json'),draft);
  submit('images',{images:[],empty_reason:'text only'});
  submit('package');
  assert.equal(call().step,'release');
  submit('release');
  assert.ok(existsSync(join(cwd,'dist',b,'index.html')));
});
test('VM run content delegates one task at a time and does not accept an old answer twice',t=>{
  const {cwd,put,call}=fixture(t);
  const vm=(...args)=>JSON.parse(execFileSync('python3',['scripts/vm.py','run','content',...args],{cwd,encoding:'utf8'}));
  const job=vm();
  assert.deepEqual(job,call(['next']));
  assert.equal(spawnSync('python3',['scripts/vm.py','run','other'],{cwd}).status,2);
  assert.equal(job.step,'discovery');
  put('worker.py','import sys,json\nassert json.load(sys.stdin)["step"]=="discovery"\nprint('+JSON.stringify(JSON.stringify([lead]))+')');
  assert.equal(vm('--worker','python3','worker.py').status,'SAVED');
  assert.equal(vm('--answer',job.id).status,'DUPLICATE');
  assert.equal(call().step,'scoring');
  put('bad.py','print("not JSON")');
  assert.equal(vm('--worker','python3','bad.py').status,'RETRY');
  assert.equal(call().step,'scoring');
});

test('style validation, updated writing directions and the optional section summary are enforced',t=>{
  const {put,get,research,call,submit}=fixture(t);
  const file=market+'writing.json',profile=get(file);
  profile.version=2;
  profile.structure.section_summary=true;
  profile.structure.paragraphs_per_section=[2,2];
  profile.direction.opening='질문으로 시작';
  profile.structure.summary_items=0;
  put(file,profile);
  assert.equal(call(['style']).status,'ERROR');
  profile.structure.summary_items=2;
  put(file,profile);
  assert.equal(call(['style']).status,'STYLE');
  research();
  assert.equal(call().context.direction,profile.direction.opening);
  submit('opening',{title:'제목',intro:['도입'],summary:['1','2'],...linked});
  const id=call().id;
  assert.equal(call(['apply',id],section).status,'ERROR');
  assert.equal(call(['apply',id],{...section,summary:['요약','요약2']}).status,'SAVED');
});
