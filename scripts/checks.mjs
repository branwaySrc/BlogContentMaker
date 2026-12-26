import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

export const read = file => readFileSync(file, 'utf8');
export const json = file => JSON.parse(read(file));
export function check(ok, message) {
  if (!ok) throw new Error(message);
}
const filled = value => typeof value === 'string' && value.trim().length > 0;
const empty = value => Array.isArray(value) && value.length === 0;
const svgPath = /^images\/[\w-]+\.svg$/;
const locked = ['content.md','final.md','index.html','image-prompts.json','metadata.json','evidence.json'];

export function validateWorkflow(w) {
  check(w.schema_version === 3 && w.stages?.length === 3, 'Expected v3 with three stages');
  let pending = false;
  for (const [i, s] of w.stages.entries()) {
    check(s.id === i+1 && filled(s.task) && filled(s.command) && typeof s.checked === 'boolean'
      && !(pending && s.checked), 'Invalid stage order or command');
    pending ||= !s.checked;
  }
  check(filled(w.release?.command), 'Missing release command');
  check(/^contents\/(?:[a-z]{2}\/)?\d{4}-\d{2}-\d{2}-[\w-]+$/.test(w.active_content)
    || (w.active_content === null && !w.stages[0].checked), 'Invalid active_content');
}

export function fingerprints(base, edits = {}) {
  return Object.fromEntries(locked.map(file => {
    const path = base+'/'+file;
    const bytes = Object.hasOwn(edits,path) ? Buffer.from(edits[path]) : readFileSync(path);
    const sha = createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    return [file,sha];
  }));
}

export function checkLock(w) {
  for (const [file,sha] of Object.entries(fingerprints(w.active_content))) {
    check(w.editorial_blobs?.[file] === sha, 'Stage 2 file changed: '+file+' → commands/03-svg/repair.md');
  }
}

export function evidence(base, stage, proposed) {
  const e = proposed ?? json(base+'/evidence.json');
  check(e.schema_version === 1 && e.gate?.stage === stage && e.gate.status === 'PASS'
    && filled(e.gate.checked_at) && empty(e.gate.blockers), 'Evidence gate '+stage+' incomplete');
  check(Array.isArray(e.facts) && e.facts.some(f => f.critical === true),'Missing evidence: facts[].critical');
  check(Array.isArray(e.visuals) && Array.isArray(e.recovery),
    'evidence.json: visuals and recovery must be arrays. Put secondary_unavailable at root.');
  const ids = new Set();
  for (const f of e.facts) {
    check(filled(f.id) && !ids.has(f.id) && filled(f.claim) && typeof f.critical === 'boolean', 'Invalid fact ID');
    check(['VERIFIED','CROSS_VERIFIED'].includes(f.status) && Array.isArray(f.sources)
      && f.sources.length >= (f.status === 'CROSS_VERIFIED' ? 2 : 1)
      && f.sources.every(s => /^https?:\/\//.test(s.url) &&
        [s.publisher,s.method,s.checked_at,s.access,s.evidence].every(filled)), 'Missing evidence: '+f.id);
    ids.add(f.id);
  }
  return e;
}

// Limit the check to citation markers. A name such as "F1 그랑프리" is valid prose.
export function checkSourceLinks(draft,final,html) {
  const marker = /[\[(（]\s*F\d+\s*(?=[,，~–—\-\])）])/u;
  for (const doc of [draft,final,html]) {
    check(!marker.test(doc), 'Remove internal fact markers from reader copy');
  }
  const markdown = doc => {
    const row = doc.match(/^## 출처\s*\n+([^\n]+)/m)?.[1] ?? '';
    return row.split(/\s+·\s+/).map(link=>{
      const m = link.match(/^\[([^\]]+)\]\((https?:\/\/\S+)\)$/);
      check(m, 'Use publisher links only under ## 출처');
      return [m[1],m[2]];
    });
  };
  const links = markdown(final);
  check(new Set(links.map(([,url])=>url)).size === links.length,'Duplicate source URL');
  const row = html.match(/<h2>출처<\/h2>\s*<p\b[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '';
  const decode = value => value.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
  const anchors = row.trim().split(/\s+·\s+/).map(link=>{
    const m = link.match(/^<a\b[^>]*\bhref="(https?:\/\/[^"]+)"[^>]*>([^<]+)<\/a>$/);
    check(m, 'Use publisher links only in the HTML source paragraph');
    return [decode(m[2]),decode(m[1])];
  });
  check([markdown(draft),anchors].every(a=>JSON.stringify(a)===JSON.stringify(links)),
    'Source links differ across article files');
  return links;
}

export function editorial(base, edits = {}) {
  const e = evidence(base, 2);
  const plan = json(base+'/image-prompts.json');
  const meta = json(base+'/metadata.json');
  check(meta.test === false && filled(meta.title) && /^\d{4}-\d{2}-\d{2}$/.test(meta.date), 'Invalid metadata');
  const [draft,final,html] = ['content.md','final.md','index.html'].map(f => edits[base+'/'+f] ?? read(base+'/'+f));
  check([draft,final,html].every(filled), 'Empty article');
  const links=checkSourceLinks(draft,final,html);
  const allowed=new Set(e.facts.flatMap(f=>f.sources.map(s=>s.url)));
  // Earlier pre-market packages did not inventory every citation.
  if (meta.format==='terminal-v1' || /^contents\/[a-z]{2}\//.test(base)) {
    for (const [,url] of links) check(allowed.has(url),'Unverified article source: '+url);
  }
  const heading = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '';
  const text=heading.replace(/<[^>]+>/g,'').replaceAll('&lt;','<').replaceAll('&gt;','>')
    .replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&amp;','&');
  check(text.trim()===meta.title && [draft,final].every(doc=>doc.match(/^# (.+)$/m)?.[1].trim()===meta.title),
    'Article titles differ');
  if (meta.format==='terminal-v1') {
    check(meta.date===json(base+'/candidates.json').date,'Article date mismatch');
    const pattern=/<!-- market-disclaimer -->/g;
    check([final,html].every(s=>(s.match(pattern)??[]).length===Number(meta.notice)), 'Notice count mismatch');
  }
  check(plan.theme === 'white' && Array.isArray(plan.images) && (plan.images.length || filled(plan.empty_reason)), 'Invalid image plan');
  const ids = new Set(), paths = new Set();
  for (const p of plan.images) {
    const path = p.relative_path;
    check(filled(p.id) && !ids.has(p.id) && svgPath.test(path) && !paths.has(path) && filled(p.alt), 'Invalid image: '+p.id);
    ids.add(p.id);
    paths.add(path);
    check(Array.isArray(p.fact_ids) && p.fact_ids.length && p.fact_ids.every(id => e.facts.some(f => f.id === id)), 'Unknown fact: '+p.id);
    check(Array.isArray(p.reference_ids) && (p.reference_ids.length || filled(p.fallback))
      && p.reference_ids.every(id => e.visuals.some(v => v.id === id && v.status === 'VISUAL_VERIFIED'
        && filled(v.observed_features))), 'Invalid visual reference: '+p.id);
    check([draft,final].every(md => md.includes(']('+path+')'))
      && html.includes('src="'+path+'"') && html.includes('href="'+path+'"'), 'Missing image link: '+path);
  }
  for (const doc of [draft,final,html]) {
    for (const path of doc.match(/images\/[\w-]+\.svg/g) ?? []) check(paths.has(path), 'Unplanned link: '+path);
  }
  return plan;
}

const max = [25,25,20,15,10,5];
const scored = a => Array.isArray(a) && a.length === max.length
  && a.every((n,i) => Number.isFinite(n) && n >= 0 && n <= max[i]);
const total = a => a.reduce((s,n) => s+n,0);

export function imagePassed(base, p, v, strict = true) {
  if (!svgPath.test(p.relative_path) || !v || v.id !== p.id || v.relative_path !== p.relative_path || !empty(v.blockers)) return false;
  const skipped = strict && v.review_skipped === true;
  if (!skipped && (!scored(v.after_scores) || total(v.after_scores) < 85
    || !['before','after','passed'].every(k => v.render_checks?.[k] === true))) return false;
  let bytes;
  try { bytes = readFileSync(base+'/'+p.relative_path); }
  catch (err) { if (err.code === 'ENOENT') return false; throw err; }
  if (!strict) return true;
  const svg = bytes.toString('utf8');
  const background = svg.match(/<svg\b[^>]*>\s*(?:<(title|desc)>[^<]*<\/\1>\s*)*<rect\b[^>]*>/i)?.[0];
  const structure = /viewBox=["']0 0 1600 900["']/.test(svg)
    && !!background && /<rect\b[^>]*\bfill=["']#ffffff["']/i.test(background)
    && /<rect\b[^>]*\bwidth=["'](1600|100%)["']/.test(background)
    && /<rect\b[^>]*\bheight=["'](900|100%)["']/.test(background)
    && !/INDUSTRY BRIEF/i.test(svg);
  if (skipped) return structure && Array.isArray(v.references) && v.references.length === p.reference_ids.length && p.reference_ids.every(id => v.references.includes(id));
  return scored(v.before_scores) && (total(v.after_scores) > total(v.before_scores)
      || (total(v.after_scores) === total(v.before_scores) && filled(v.tie_reason)))
    && Array.isArray(v.changes) && v.changes.some(filled)
    && Array.isArray(v.references) && v.references.length === p.reference_ids.length
    && p.reference_ids.every(id => v.references.includes(id))
    && createHash('sha256').update(bytes).digest('hex') === v.sha256
    && /viewBox=["']0 0 1600 900["']/.test(svg)
    && !!background && /<rect\b[^>]*\bfill=["']#ffffff["']/i.test(background)
    && /<rect\b[^>]*\bwidth=["'](1600|100%)["']/.test(background)
    && /<rect\b[^>]*\bheight=["'](900|100%)["']/.test(background)
    && !/INDUSTRY BRIEF/i.test(svg);
}

export function visualGate(base, w) {
  const strict = w.schema_version === 3;
  if (strict) {
    validateWorkflow(w);
    check(base === w.active_content, 'Snapshot path mismatch');
    checkLock(w);
  }
  const plan = strict ? editorial(base) : json(base+'/image-prompts.json');
  const r = json(base+'/image-review.json');
  check(r.schema_version === 1 && r.gate?.status === 'PASS'
    && (!strict || (r.status === 'PASS' && empty(r.gate.blockers)))
    && Array.isArray(plan.images) && Array.isArray(r.images)
    && plan.images.length === r.images.length, 'Visual gate incomplete: '+base);
  if (!plan.images.length) check(filled(r.empty_reason), 'Missing empty reason');
  for (const p of plan.images) {
    check(imagePassed(base,p,r.images.find(v => v.id === p.id),strict), 'Visual review failed: '+base+'/'+p.id);
  }
  return plan.images;
}
