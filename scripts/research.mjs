import {existsSync} from 'node:fs';
import {check,json,evidence} from './checks.mjs';

export const steps = ['discovery','scoring','verification','related','insight'];
export function instruction(step) {
  check(steps.includes(step),'Invalid research step');
  return 'commands/01-research/0'+(steps.indexOf(step)+1)+'-'+step+'.md';
}

export function marketState(router, requested) {
  const id = requested ?? router.default_market;
  const dir = 'markets/'+id;
  const file = router.markets[id];
  check(/^[a-z]{2}$/.test(id) && file === dir+'/workflow.json','Unknown market: '+id);
  const w = json(file);
  check(w.market === id && (!w.active_content || w.active_content.startsWith('contents/'+id+'/')), 'Wrong market snapshot');
  if (!w.stages[0].checked) {
    const step = w.research.step;
    check(w.stages[0].command === instruction(step) &&
      Boolean(w.active_content) === (steps.indexOf(step) >= 2), 'Invalid research checkpoint');
  }
  return {id,dir,file,w};
}

export function config(dir) {
  const m = json(dir+'/market.json');
  check(dir === 'markets/'+m.market,'Market configuration mismatch');
  return {...m,...json(dir+'/sources.json'),...json(dir+'/scoring.json')};
}
const filled = x => typeof x === 'string' && x.trim().length > 0;
const key = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
function url(s) {
  const u = new URL(s);
  check(['http:','https:'].includes(u.protocol) && !u.username && !u.password,'Invalid news URL');
  u.hash = '';
  for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/i.test(k)) u.searchParams.delete(k);
  u.searchParams.sort();
  return u;
}
const primary = (u,c) => u.hostname === c.primary.domain || u.hostname.endsWith('.'+c.primary.domain);
const dated = s => filled(s) && /T.*(?:Z|[+-]\d\d:\d\d)$/.test(s) && Number.isFinite(Date.parse(s));
const slug = s => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s ?? '') && s.length <= 90;

export function discover(rows,c,now = Date.now()) {
  check(Array.isArray(rows) && rows.length <= c.candidate_limit,'Candidate limit exceeded');
  const seen = new Set();
  const items = [];
  for (const r of rows) {
    const u = url(r.url);
    check(filled(r.title) && dated(r.published_at) && primary(u,c) && u.pathname !== '/', 'Invalid primary article');
    const age = now-Date.parse(r.published_at);
    if (age < 0 || age > c.lookback_hours*3600000 || seen.has(u.href)) continue;
    seen.add(u.href);
    items.push({title:r.title,url:u.href,published_at:r.published_at});
  }
  return items;
}

export function rank(rows,c,events,now = Date.now()) {
  const fresh = discover(rows,c,now);
  const weights = Object.entries(c.weights);
  check(weights.reduce((sum,[,v]) => sum+v,0) === 100,'Weights must total 100');
  const ranked = [];
  for (const r of fresh) {
    const a = rows.find(x=>url(x.url).href === r.url);
    check(slug(a.event_id) && filled(a.reason),'Missing event_id or reason');
    if (events.some(e=>e.event_id === a.event_id)) continue;
    const match = events.find(e=>key(e.title) === key(a.title) || (e.url && url(e.url).href === r.url));
    if (match && (!filled(a.update) || a.follow_up_of !== match.event_id)) continue;
    if (a.follow_up_of) {
      check(filled(a.update) && events.some(e=>e.event_id === a.follow_up_of),'Unknown parent event or missing update');
      if (events.some(e=>e.follow_up_of === a.follow_up_of && key(e.update) === key(a.update))) continue;
    }
    const age = (now-Date.parse(r.published_at))/3600000;
    const freshness = Math.max(1,5-Math.floor(5*age/c.lookback_hours));
    const ratings = {...a.ratings,freshness};
    let score = 0;
    for (const [k,weight] of weights) {
      check(Number.isInteger(ratings[k]) && ratings[k]>=0 && ratings[k]<=5, 'Rating must be 0..5: '+k);
      score += weight*ratings[k]/5;
    }
    const row = {...r,event_id:a.event_id,ratings,score:Math.round(score),reason:a.reason};
    if (filled(a.question)) row.question=a.question.trim();
    if (a.follow_up_of) Object.assign(row,{follow_up_of:a.follow_up_of,update:a.update});
    ranked.push(row);
  }
  ranked.sort((a,b)=>b.score-a.score || Date.parse(b.published_at)-Date.parse(a.published_at) || a.url.localeCompare(b.url));
  return ranked.filter((r,i)=>ranked.findIndex(x=>x.event_id === r.event_id)===i);
}

export function verify(base,c,stage=1,proposed) {
  const e = evidence(base,stage,proposed);
  const lead = json(base+'/candidates.json').selected;
  check(slug(lead.event_id) && dated(lead.published_at) && filled(lead.title) &&
    Number.isInteger(lead.score) && lead.score >= c.minimum && lead.score <= 100,'Invalid selected event');
  const sources = {primary:new Set(),secondary:new Set(),official:new Set(),related:new Set()};
  const origins = new Map();
  const companies = new Set();
  for (const f of e.facts) {
    // Company examples cannot substitute for primary or independent research.
    const example = Object.hasOwn(f,'company_code');
    if (example) {
      const code = f.company_code;
      const price = 'https://stock.naver.com/domestic/stock/'+code+'/price';
      check(c.market === 'kr' && stage === 2 && !f.critical && f.status === 'VERIFIED'
        && typeof code === 'string' && /^[0-9]{6}$/.test(code) && !companies.has(code)
        && f.sources.length === 2
        && f.sources.some(s=>s.role==='related' && s.url===price)
        && f.sources.some(s=>s.role==='official' && url(s.url).protocol==='https:'
          && !primary(url(s.url),c) && url(s.url).hostname!=='stock.naver.com'),
        'Invalid company example: '+f.id);
      companies.add(code);
      check(companies.size <= (c.max_company_examples ?? 0),'Company example limit');
    }
    const independent = new Set();
    for (const s of f.sources) {
      const u = url(s.url);
      check(Object.hasOwn(sources,s.role) && filled(s.origin) && key(s.origin) && dated(s.checked_at)
        && ['FULL_TEXT','RETURNED_BODY'].includes(s.access),'Missing body or provenance: '+f.id);
      if (s.role === 'primary') check(u.href === lead.url && primary(u,c),'Wrong primary source');
      if (s.role === 'secondary') check(!primary(u,c),'Primary cannot be secondary');
      check(!origins.has(u.href) || origins.get(u.href) === s.role+'|'+s.origin,'Conflicting source: '+u.href);
      origins.set(u.href,s.role+'|'+s.origin);
      independent.add(key(s.origin));
      if (!example) sources[s.role].add(u.href);
    }
    if (f.status === 'CROSS_VERIFIED') check(independent.size >= 2,'Same origin: '+f.id);
    if (f.critical) check(f.sources.some(s=>s.role==='official') || independent.size >= 2,
      'Need official or independent support: '+f.id);
  }
  check(sources.primary.size === 1 && sources.secondary.size <= c.max_secondary &&
    sources.official.size <= c.max_official && sources.related.size <= c.max_related,'Source limits');
  check(sources.secondary.size > 0 || (sources.official.size && filled(e.secondary_unavailable)),
    'Missing secondary coverage or failure reason');
  const retries = new Map();
  for (const r of e.recovery) {
    check(filled(r.id) && Array.isArray(r.attempts),'Invalid recovery');
    const count = (retries.get(r.id) ?? 0)+r.attempts.length;
    check(count <= c.max_retries,'Source retry limit');
    retries.set(r.id,count);
  }
  return e;
}

export function graph(base,c,e) {
  const g = json(base+'/news-graph.json');
  check(g.root === json(base+'/candidates.json').selected.event_id && Array.isArray(g.nodes)
    && g.nodes.length <= c.max_related && (g.nodes.length || filled(g.empty_reason)), 'Invalid graph root or size');
  const depth = new Map([[g.root,0]]);
  const relations = ['CONFIRMS','CAUSES','IMPACTS','CONTRADICTS','PRECEDES','FOLLOWS','RISKS'];
  for (const n of g.nodes) {
    check(filled(n.id) && !depth.has(n.id) && depth.has(n.parent) && depth.get(n.parent)<c.max_depth
      && relations.includes(n.relation) && filled(n.summary),'Invalid graph branch: '+n.id);
    const f = e.facts.find(x=>x.id === n.fact_id);
    check(f?.sources.some(s=>url(s.url).href === url(n.url).href),'Unsupported graph node: '+n.id);
    depth.set(n.id,depth.get(n.parent)+1);
  }
  const counter = g.counter_search;
  check(filled(counter?.query) && filled(counter.result) &&
    (!counter.node || g.nodes.some(n=>n.id === counter.node && ['CONTRADICTS','RISKS'].includes(n.relation))),
    'Missing counter-evidence search');
  return g;
}

export function verifyInsight(base,c,stage) {
  const i = json(base+'/insight.json');
  const data = json(base+'/evidence.json');
  const problems=[];
  for(const field of ['risk','watch','thesis']) {
    if(!filled(i[field])) problems.push('insight.json.'+field+' expected string');
  }
  for(const field of ['facts','visuals','recovery']) {
    if(!Array.isArray(data[field])) problems.push('evidence.json.'+field+' expected array');
  }
  check(!problems.length,'Unlinked insight or malformed evidence: '+problems.join(', '));
  const e = verify(base,c,stage,data);
  const g = graph(base,c,e);
  const r = json(base+'/research.json');
  check(Array.isArray(i.fact_ids) && i.fact_ids.length
    && i.fact_ids.every(id=>e.facts.some(f=>f.id===id)) && e.facts.filter(f=>f.critical).every(f=>i.fact_ids.includes(f.id))
    && Array.isArray(i.node_ids) && (!g.nodes.length || i.node_ids.length)
    && i.node_ids.every(id=>g.nodes.some(n=>n.id===id)), 'Unlinked insight: thesis/risk/watch must be strings, check fact_ids/node_ids');
  check(filled(r.title) && base === 'contents/'+c.market+'/'+r.date+'-'+g.root,'Research path mismatch');
}

export function selection(dir,c,items,now=Date.now()) {
  const events = json(dir+'/events.json');
  const file = dir+'/deferred.json';
  const deferred = existsSync(file) ? json(file) : [];
  const rows = rank(items,c,[...events,...deferred],now);
  const selected = rows[0];
  if (!selected || selected.score < c.minimum) return null;
  const date = new Intl.DateTimeFormat('sv-SE',{timeZone:c.timezone}).format(now);
  const base = 'contents/'+c.market+'/'+date+'-'+selected.event_id;
  check(!existsSync(base),'Article path already exists');
  return {base,batch:{date,selected,ranked:rows}};
}
