import {existsSync} from 'node:fs';
import {check,json,read,visualGate} from './checks.mjs';
import {config,verifyInsight,verify,graph} from './research.mjs';
import {route} from './flow.mjs';
import {style} from './writer.mjs';

export const maybe=(f,fallback)=>existsSync(f)?json(f):fallback;
export const limits=c=>({official:c.max_official,secondary:c.max_secondary,related:c.max_related});
export function catalog(b,e) {
  if(existsSync(b+'/sources.json')) return json(b+'/sources.json');
  const entries=new Map(e.facts.flatMap(f=>f.sources.map(s=>[s.url,s])));
  return Object.fromEntries([...entries.values()].map((s,i)=>['S'+(i+1),s]));
}
function claims(e) {
  return e.facts.map(({id,claim,critical})=>({id,claim,...(critical?{critical}:{} )}));
}

export function scoreCache(dir) {
  const cache=maybe(dir+'/score-cache.json',[]);
  return item=>cache.find(r=>r.url===item.url && r.published_at===item.published_at && r.title===item.title);
}
function research(ctx,step) {
  const {dir,w}=ctx,b=w.active_content,c=config(dir);
  if(step==='discovery') return {sections:c.primary.sections,hours:c.lookback_hours,limit:c.candidate_limit,timezone:c.timezone};
  if(step==='scoring') {
    const events=[...json(dir+'/events.json'),...maybe(dir+'/deferred.json',[])];
    const cached=scoreCache(dir);
    return {keys:Object.keys(c.weights).filter(k=>k!=='freshness'),candidates:json(dir+'/inbox.json').filter(x=>!cached(x)),
      recent:events.slice(-6).map(({event_id,title})=>[event_id,title])};
  }
  const {selected}=json(b+'/candidates.json');
  if(step==='verification') return {selected,limits:limits(c),secondary:c.secondary,official:c.official};
  const e=verify(b,c);
  if(step==='related') {
    const sources=catalog(b,e);
    return {root:selected.event_id,facts:claims(e),sources:Object.fromEntries(
      Object.entries(sources).map(([id,s])=>[id,s.url])),max_related:c.max_related};
  }
  const {nodes,counter_search}=graph(b,c,e);
  const {section_range,max_companies}=style(dir).structure;
  return {topic:selected.title,question:selected.question,facts:claims(e),nodes,counter_search,section_range,max_companies};
}

function writing(ctx) {
  const b=ctx.w.active_content;
  verifyInsight(b,config(ctx.dir),1);
  const draft=maybe(b+'/draft.json',null);
  const profile=draft?.profile??maybe(b+'/writing-profile.json',null)??style(ctx.dir);
  const {direction,structure:s}=profile;
  const {outline,companies:raw=[]}=json(b+'/research.json');
  check(Array.isArray(outline) && outline.length>=s.section_range[0] && outline.length<=s.section_range[1],
    'research.json: outline does not match writing profile');
  const companies=raw.slice(0,s.max_companies).map(c=>typeof c==='string'?c:c.name);
  check(companies.every(n=>typeof n==='string' && n.trim()),'research.json: invalid company name');
  const e=json(b+'/evidence.json');
  const insight=json(b+'/insight.json');
  const facts=claims(e);
  const shared={audience:direction.audience,voice:direction.voice,avoid:direction.avoid};
  if(!draft) return ['opening',{...shared,direction:direction.opening,summary_items:s.summary_items,outline,insight,facts}];
  if(draft.sections.length<outline.length) {
    const n=draft.sections.length;
    return ['section',{...shared,direction:direction.body,position:n+1,topic:outline[n],title:draft.opening.title,
      previous:draft.sections.map(v=>v.heading),paragraphs:s.paragraphs_per_section,section_summary:s.section_summary,
      thesis:insight.thesis,risk:insight.risk,facts}];
  }
  if(draft.company_index<companies.length) return ['company',{...shared,name:companies[draft.company_index],thesis:insight.thesis}];
  if(!draft.ending) return ['ending',{...shared,direction:direction.closing,watch_items:s.watch_items,
    cited:[...new Set([draft.opening,...draft.sections].flatMap(v=>v.fact_ids))],summary:draft.opening.summary,headings:draft.sections.map(v=>v.heading),insight,facts}];
  if(!draft.plan) return ['images',{sections:draft.sections.map(({heading,fact_ids})=>({heading,fact_ids})),facts,visuals:e.visuals}];
  return ['package',{}];
}

export function task(ctx) {
  const {dir,w}=ctx,b=w.active_content;
  const next=route(ctx);
  let step,context;
  if(next.resume==='check_production') {
    visualGate(b,w);
    step='production';context={article:b};
  } else if(next.stage===1) {
    step=next.step;
    context=research(ctx,step);
  } else if(next.stage===2) {
    [step,context]=writing(ctx);
  } else if(next.image) {
    const im=json(b+'/image-prompts.json').images.find(i=>i.id===next.image);
    const file=b+'/'+im.relative_path;
    step='svg';
    const evidence=json(b+'/evidence.json');
    context={image:im,facts:claims(evidence).filter(f=>im.fact_ids.includes(f.id)),
      references:evidence.visuals.filter(v=>im.reference_ids.includes(v.id)),design:read('commands/03-svg/review.md').split('\n3.')[0],existing:existsSync(file)?read(file):undefined};
  } else {
    step='release';context={article:b};
  }
  const contract=json('commands/terminal.json')[step];
  check(contract,'No terminal contract for '+step);
  const auto=['package','release'].includes(step) || (step==='scoring' && !context.candidates.length);
  const status=step==='production'?'DEPLOY':auto?'AUTO':'INPUT';
  return {status,step,...contract,context};
}
