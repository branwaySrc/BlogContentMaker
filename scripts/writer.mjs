import {readFileSync} from 'node:fs';
import {check,json} from './checks.mjs';

const css=readFileSync(new URL('article.css',import.meta.url),'utf8').trim();
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const target=' target="_blank" rel="noopener noreferrer"';
const anchor=(url,name)=>'<a href="'+esc(url)+'"'+target+'>'+esc(name)+'</a>';
const idMark=/[\[(（]\s*F\d+\s*(?=[,，~–—\-\])）])/u;
export function line(s,field) {
  check(typeof s==='string' && s.trim() && s.length<=1200 && !/[\r\n\0]/.test(s)
    && !idMark.test(s) && !s.includes('<!--'),'Invalid text: '+field);
  return s.trim();
}
function list(items,name,[min,max]) {
  check(Array.isArray(items) && items.length>=min && items.length<=max,name+' expected '+min+'..'+max);
  return items.map(v=>line(v,name));
}
export function style(dir) {
  const profile=json(dir+'/writing.json');
  const s=profile.structure;
  check(Number.isInteger(profile.version) && profile.version>0 && s && profile.direction,'writing.json: version, direction, structure');
  for (const k of ['section_range','paragraphs_per_section','watch_items']) {
    const r=s[k];
    check(Array.isArray(r) && r.length===2 && r.every(Number.isInteger) && 1<=r[0] && r[0]<=r[1] && r[1]<=10,'writing.json: '+k);
  }
  check(Number.isInteger(s.summary_items)&&s.summary_items>=1&&s.summary_items<=6
    && Number.isInteger(s.max_companies)&&s.max_companies>=0&&s.max_companies<=3
    && typeof s.section_summary==='boolean','writing.json: invalid counts');
  for (const key of ['summary','companies','watch','conclusion']) line(profile.labels?.[key],key);
  for (const key of ['audience','voice','opening','body','closing']) line(profile.direction[key],key);
  list(profile.direction.avoid,'direction.avoid',[0,20]);
  const d=profile.disclaimer;
  check(typeof d?.enabled==='boolean','writing.json: disclaimer.enabled');
  if(d.enabled) {
    check(line(d.heading,'heading').includes('{date}'),'writing.json: missing {date}');
    line(d.body,'body');
  }
  return profile;
}
export function refs(ids,facts) {
  check(Array.isArray(ids) && ids.length && ids.every(id=>facts.some(f=>f.id===id)),'Use valid fact_ids');
  return facts.filter(f=>ids.includes(f.id));
}
export function validatePart(kind,data,profile,facts) {
  const s=profile.structure;
  refs(data.fact_ids,facts);
  if (kind==='opening') {
    check(line(data.title,'title')===data.title,'Trim title');
    list(data.intro,'intro',[1,3]);
    list(data.summary,'summary',[s.summary_items,s.summary_items]);
  } else if (kind==='section') {
    line(data.heading,'heading');
    list(data.paragraphs,'paragraphs',s.paragraphs_per_section);
    if (s.section_summary) list(data.summary,'section summary',[2,4]);
  } else {
    list(data.watch,'watch',s.watch_items);
    line(data.conclusion,'conclusion');
    const tags=list(data.tags,'tags',[1,12]);
    check(tags.every(t=>/^[\p{L}\p{N}_]+$/u.test(t)),'tags: no # or whitespace');
  }
}
export function assemble(base,draft,facts) {
  const {opening:o,sections,companies,ending:z,profile,plan}=draft;
  const {structure:s,labels}=profile;
  const {date}=json(base+'/candidates.json');
  validatePart('opening',o,profile,facts);
  validatePart('ending',z,profile,facts);
  check(sections.length>=s.section_range[0] && sections.length<=s.section_range[1],'Invalid section count');
  check(companies.length<=s.max_companies,'Company limit');
  const md=['# '+o.title],html=['<!doctype html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(o.title)+'</title><style>'+css+'</style></head><body><main><article>','<h1>'+esc(o.title)+'</h1>'];
  function heading(t) { md.push('## '+t); html.push('<h2>'+esc(t)+'</h2>'); }
  function paragraphs(arr) {
    for (const t of arr) { md.push(t); html.push('<p>'+esc(t)+'</p>'); }
  }
  function bullets(arr,summary=true) {
    md.push(arr.map((t,i)=>i+1+'. '+t).join('\n'));
    const body='<ol>'+arr.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>';
    html.push(summary?'<div class="summary">'+body+'</div>':body);
  }
  paragraphs(o.intro);
  heading(labels.summary);
  bullets(o.summary);
  sections.forEach((section,i)=>{
    validatePart('section',section,profile,facts);
    html.push('<section>');
    heading((i+1)+'. '+section.heading);
    if (s.section_summary) bullets(section.summary);
    for (const im of plan.images.filter(v=>v.section===i+1)) {
      const path=im.relative_path;
      md.push('!['+im.alt+']('+path+')');
      html.push('<figure><a href="'+path+'"'+target+'><img src="'+path+'" alt="'+esc(im.alt)+'" loading="lazy"></a></figure>');
    }
    paragraphs(section.paragraphs);
    html.push('</section>');
  });
  if (companies.length) heading(labels.companies);
  companies.forEach(({name,market,code,paragraph},i)=>{
    const link='https://stock.naver.com/domestic/stock/'+code+'/price';
    check(facts.some(f=>f.company_code===code && f.sources.some(a=>a.url===link)),'Unverified company: '+code);
    const tail=' ('+market+' '+code+')';
    md.push('### '+(i+1)+'. ['+name+']('+link+')'+tail);
    html.push('<h3>'+(i+1)+'. '+anchor(link,name)+esc(tail)+'</h3>');
    paragraphs([paragraph]);
  });
  heading(labels.watch); bullets(z.watch,false);
  heading(labels.conclusion); paragraphs([z.conclusion]);
  const used=[o,...sections,z,...plan.images].flatMap(d=>d.fact_ids);
  check(facts.filter(f=>f.critical).every(f=>used.includes(f.id)),'Cite every critical fact');
  const urls=new Map();
  for (const f of facts.filter(f=>used.includes(f.id)||f.company_code)) {
    for (const source of f.sources) {
      if (f.company_code && source.role==='related') continue;
      check(!/[\s<>"]/.test(source.url) && !/[\[\]\n]/.test(source.publisher),'Invalid citation');
      urls.set(source.url,line(source.publisher,'publisher'));
    }
  }
  const counts=new Map();
  const sources=[...urls].map(([url,publisher])=>{
    const n=(counts.get(publisher)??0)+1;
    counts.set(publisher,n);
    return {url,name:publisher+([...urls.values()].filter(t=>t===publisher).length>1?' '+String.fromCodePoint(0x245f+n):'')};
  });
  heading('출처');
  md.push(sources.map(a=>'['+a.name+']('+a.url+')').join(' · '));
  html.push('<p>'+sources.map(a=>anchor(a.url,a.name)).join(' · ')+'</p>');
  const tags=z.tags.map(t=>'#'+t).join(' ');
  md.push(tags);html.push('<p class="tags">'+esc(tags)+'</p>','</article></main></body></html>');
  const source=md.join('\n\n')+'\n';
  check(!profile.disclaimer?.body || !source.includes(profile.disclaimer.body),'Write without disclaimer');
  return {'content.md':source,'final.md':source,'index.html':html.join('\n')+'\n',
    'image-prompts.json':plan,
    'metadata.json':{date,title:o.title,test:false,format:'terminal-v1',style_version:profile.version,notice:!!profile.disclaimer?.enabled}};
}
