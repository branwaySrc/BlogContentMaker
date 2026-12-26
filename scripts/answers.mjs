import {check,json,imagePassed} from './checks.mjs';
import {advance,finish} from './flow.mjs';
import {config,verify} from './research.mjs';
import {refs,validatePart,style,line,assemble} from './writer.mjs';
import {maybe,scoreCache,catalog as readCatalog} from './tasks.mjs';

const stamp=()=>new Date().toISOString();
const gate=stage=>({stage,status:'PASS',checked_at:stamp(),blockers:[]});
function source(s) {
  const {publisher,role,origin,url,published,method,access,evidence,result_id=null}=s;
  check(!/[\s<>"]/.test(url)&&!/[\[\]]/.test(line(publisher,'publisher')),'Invalid source URL or publisher');
  return {publisher,role,origin,url,published:line(published,'published'),method,access,
    evidence,checked_at:s.checked_at??stamp(),result_id};
}
function addFacts(ctx,answer,related) {
  const b=ctx.w.active_content;
  const e=related?json(b+'/evidence.json'):{schema_version:1,facts:[],visuals:[],recovery:[],gate:gate(1)};
  const catalog=related?readCatalog(b,e):{};
  for(const [id,value] of Object.entries(answer.sources??{})) {
    check(/^S[1-9]\d*$/.test(id)&&!catalog[id],'New S ID required: '+id);
    check(!Object.values(catalog).some(s=>s.url===value.url),'Reuse existing source ID: '+id);
    check(related?value.role==='related':['primary','secondary','official'].includes(value.role),'Wrong role: '+id);
    catalog[id]=source(value);
  }
  if(!related && answer.visuals) {
    const ids=new Set();
    e.visuals=answer.visuals.map(({id,source,observed_features,rights_notes})=>{
      check(/^V[1-9]\d*$/.test(id)&&!ids.has(id)&&Object.hasOwn(catalog,source),'Invalid visual ID or source');
      ids.add(id);
      return {id,source_url:catalog[source].url,status:'VISUAL_VERIFIED',
        observed_features:line(observed_features,'observed_features'),rights_notes:line(rights_notes,'rights_notes')};
    });
  }
  if(!related && answer.secondary_unavailable) e.secondary_unavailable=line(answer.secondary_unavailable,'secondary_unavailable');
  check(Array.isArray(answer.facts),'facts must be an array');
  for(const f of answer.facts) {
    check(/^F[1-9]\d*$/.test(f.id)&&Array.isArray(f.refs)&&f.refs.length,'Invalid fact ID or refs');
    const sources=f.refs.map(id=>{
      check(Object.hasOwn(catalog,id),'Missing source '+id);
      return catalog[id];
    });
    e.facts.push({id:f.id,claim:line(f.claim,'claim'),critical:f.critical,
      status:f.status??'VERIFIED',sources});
  }
  for (const s of Object.values(catalog)) check(e.facts.some(f=>f.sources.some(v=>v.url===s.url)),'Unreferenced source: '+s.url);
  ctx.write(b+'/sources.json',catalog);
  ctx.write(b+'/evidence.json',e);
  if(related) {
    const root=json(b+'/candidates.json').selected.event_id;
    const nodes=answer.nodes.map(({source,...n})=>{
      check(Object.hasOwn(catalog,source),'Unknown node source');
      return {...n,url:catalog[source].url};
    });
    ctx.write(b+'/news-graph.json',{root,nodes,counter_search:answer.counter_search,empty_reason:answer.empty_reason});
  }
}

function insight(ctx,a) {
  const b=ctx.w.active_content;
  const {selected,date}=json(b+'/candidates.json');
  const profile=style(ctx.dir);
  const {section_range:[min,max],max_companies}=profile.structure;
  const {thesis,risk,watch,fact_ids,node_ids,outline,companies=[]}=a;
  check(Array.isArray(outline)&&outline.length>=min&&outline.length<=max,'outline count '+min+'..'+max);
  check(Array.isArray(companies)&&companies.length<=max_companies,'Too many companies');
  ctx.write(b+'/insight.json',{thesis:line(thesis,'thesis'),risk:line(risk,'risk'),watch:line(watch,'watch'),fact_ids,node_ids});
  ctx.write(b+'/research.json',{date,title:selected.title,angle:thesis,outline:outline.map(t=>line(t,'outline')),
    companies:companies.map(t=>line(t,'company')),visual_strategy:'기존 SVG 제작 지침',visual_references:[]});
  ctx.write(b+'/writing-profile.json',profile);
  finish(ctx,1);
}

function company(draft,name,a) {
  if(a.skip) {
    draft.skipped.push({name,reason:line(a.skip,'skip')});
  } else {
    const {code,market,paragraph,official,stock,claim}=a;
    check(['KOSPI','KOSDAQ'].includes(market) && typeof code==='string' && /^\d{6}$/.test(code)
      && !draft.companies.some(v=>v.code===code),'Invalid code or market');
    const url='https://stock.naver.com/domestic/stock/'+code+'/price';
    check(stock.url===url,'Wrong stock link');
    const sources=[source({...official,role:'official'}),source({...stock,role:'related',
      publisher:'Npay 증권',origin:'NPAY-'+code,published:'상시 종목 페이지'})];
    check(sources.every(s=>['FULL_TEXT','RETURNED_BODY'].includes(s.access)&&s.publisher&&s.origin&&s.method&&s.evidence)
      && new URL(official.url).protocol==='https:','Confirm official source and stock page');
    const fact={id:'C'+code,company_code:code,critical:false,claim:line(claim,'claim'),status:'VERIFIED',sources};
    draft.companies.push({name,market,code,paragraph:line(paragraph,'paragraph'),fact});
  }
  draft.company_index++;
}

function imagePlan(a,draft,e) {
  const ids=new Set();
  check(Array.isArray(a.images),'images array missing');
  const images=a.images.map(im=>{
    const {id,section,fact_ids,reference_ids=[]}=im;
    check(/^[a-z0-9-]+$/.test(id)&&!ids.has(id)&&Number.isInteger(section)&&draft.sections[section-1],'Invalid image id or section');
    ids.add(id);
    const sources=refs(fact_ids,e.facts).flatMap(v=>v.sources.map(s=>s.url));
    line(im.alt,'image alt');line(im.composition,'composition');line(im.visual_type,'visual_type');
    check(Array.isArray(reference_ids)&&reference_ids.every(r=>e.visuals.some(v=>v.id===r&&v.status==='VISUAL_VERIFIED'&&v.observed_features)),'Invalid references');
    if(!reference_ids.length) line(im.fallback,'fallback');
    return {...im,reference_ids,relative_path:'images/'+id+'.svg',position:draft.sections[section-1].heading,
      source_urls:[...new Set(sources)]};
  });
  return {status:'planned',theme:'white',images,...(images.length?{}:{empty_reason:line(a.empty_reason,'empty_reason')})};
}

function compose(ctx,job,a) {
  const b=ctx.w.active_content;
  const file=b+'/draft.json';
  const e=json(b+'/evidence.json');
  const draft=maybe(file,null) ?? {profile:maybe(b+'/writing-profile.json',null)??style(ctx.dir),
    sections:[],companies:[],skipped:[],company_index:0};
  const {step}=job;
  if(['opening','section','ending','company'].includes(step)) {
    const body=draft.profile.disclaimer?.body;
    check(!body || !JSON.stringify(a).includes(body),'Write without disclaimer');
  }
  if(step==='company') {
    company(draft,job.context.name,a);
    // Validate now, while the operator can still correct or skip this one company.
    verify(b,config(ctx.dir),2,{...e,gate:gate(2),facts:[...e.facts,...draft.companies.map(v=>v.fact)]});
  }
  else if(step==='images') {
    draft.plan=imagePlan(a,draft,e);
    // Fail at the editable answer, before persisting an unusable AUTO task.
    assemble(b,draft,[...e.facts,...draft.companies.map(v=>v.fact)]);
  }
  else if(step==='package') {
    e.facts.push(...draft.companies.map(v=>v.fact));
    e.gate=gate(2);
    ctx.write(b+'/evidence.json',e);
    for(const [file,data] of Object.entries(assemble(b,draft,e.facts))) ctx.write(b+'/'+file,data);
    ctx.profile=draft.profile;
    finish(ctx,2);
    return;
  } else {
    validatePart(step,a,draft.profile,e.facts);
    if(step==='ending') {
      const cited=[draft.opening,...draft.sections,a].flatMap(t=>t.fact_ids);
      const missing=e.facts.filter(f=>f.critical&&!cited.includes(f.id)).map(f=>f.id);
      check(!missing.length,'Address missing critical facts in closing: '+missing.join(','));
    }
    if(step==='section') draft.sections.push(a);
    else draft[step]=a;
  }
  ctx.write(file,draft);
}

function artwork(ctx,job,svg) {
  const b=ctx.w.active_content, im=job.context.image;
  check(typeof svg==='string' && /<\/svg>\s*$/.test(svg) && !/<(?:script|foreignObject)\b|\bon\w+\s*=|<!DOCTYPE|(?:href|src)\s*=\s*["'](?!#)/i.test(svg),'Provide a standalone SVG only');
  const file=b+'/image-review.json';
  const review=maybe(file,{schema_version:1,images:[]});
  const item={id:im.id,relative_path:im.relative_path,references:im.reference_ids,review_skipped:true,
    before_scores:[],after_scores:[],changes:['계획에 따른 SVG 제작'],render_checks:{before:false,after:false,passed:false},blockers:[]};
  ctx.write(b+'/'+im.relative_path,svg);
  check(imagePassed(b,im,item),'SVG structure failed: '+im.id);
  review.images=review.images.filter(v=>v.id!==im.id).concat(item);
  review.status='PENDING';
  review.gate={status:'PENDING',blockers:[]};
  ctx.write(file,review);
}

export function apply(ctx,job,a) {
  const {dir,w}=ctx, b=w.active_content,step=job.step;
  if(step==='discovery') {
    ctx.write(dir+'/inbox.json',a);
    return advance(ctx,step);
  }
  if(step==='scoring') {
    const inbox=json(dir+'/inbox.json');
    const keys=Object.keys(config(dir).weights).filter(k=>k!=='freshness');
    const cached=scoreCache(dir);
    if(job.status==='AUTO') a=[];
    check(Array.isArray(a)&&a.length===job.context.candidates.length,'One score per uncached candidate');
    let i=0;
    const scores=inbox.map(item=>{
      if(cached(item)) return cached(item);
      const {event_id,ratings,question,reason,follow_up_of,update}=a[i++];
      check(Array.isArray(ratings)&&ratings.length===keys.length,'Missing ratings');
      return {...item,event_id,reason,question:line(question,'question'),follow_up_of,update,
        ratings:Object.fromEntries(keys.map((k,j)=>[k,ratings[j]]))};
    });
    ctx.write(dir+'/inbox.json',scores);
    const result=advance(ctx,step);
    const history=maybe(dir+'/score-cache.json',[]).filter(x=>!scores.some(r=>r.url===x.url));
    ctx.write(dir+'/score-cache.json',history.concat(scores).slice(-30));
    return result;
  }
  if(step==='verification'||step==='related') {
    addFacts(ctx,a,step==='related');
    return advance(ctx,step);
  }
  if(step==='insight') return insight(ctx,a);
  if(step==='svg') return artwork(ctx,job,a);
  if(step==='release') {
    const file=b+'/image-review.json';
    const review=maybe(file,{schema_version:1,images:[]});
    const plan=json(b+'/image-prompts.json');
    check(!review.gate?.blockers?.length && review.gate?.status!=='BLOCKED','Resolve image blockers');
    if(!plan.images.length) review.empty_reason=plan.empty_reason;
    review.status='PASS'; review.gate={status:'PASS',blockers:[]};
    ctx.write(file,review);
    return finish(ctx,3);
  }
  return compose(ctx,job,a);
}
