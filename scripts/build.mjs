import {cpSync,existsSync,mkdirSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {check,json,validateWorkflow,visualGate} from './checks.mjs';
import {marketState,config,verifyInsight} from './research.mjs';
import {isDeepStrictEqual} from 'node:util';

check(!existsSync('.connector-partial'),'Fetch all files and run connector.mjs full before building');
const entries = [];
const rootState = json('workflow.json');
const markets = Object.keys(rootState.markets);
check(rootState.schema_version === 4 && markets.includes(rootState.default_market),'Invalid market router');
for (const id of markets) {
  const {w,dir} = marketState(rootState,id);
  validateWorkflow(w);
  if (w.active_content) {
    check(isDeepStrictEqual(w,json(w.active_content+'/workflow.json')), 'Workflow snapshots differ');
    if (w.stages[2].checked) {
      verifyInsight(w.active_content,config(dir),2);
      const lead = json(w.active_content+'/candidates.json').selected;
      const records = json(dir+'/events.json').filter(e=>e.event_id === lead.event_id);
      check(records.length === 1 && records[0].path === w.active_content,'Invalid release event');
    }
  }
}

rmSync('dist',{recursive:true,force:true});
mkdirSync('dist');
cpSync('index.html','dist/index.html');
for (const root of ['tests','contents',...markets.map(id=>'contents/'+id)]) {
  if (!existsSync(root)) continue;
  for (const dir of readdirSync(root,{withFileTypes:true})) {
    if (!dir.isDirectory() || !/^[\w-]+$/.test(dir.name)) continue;
    const base = root+'/'+dir.name;
    if (!existsSync(base+'/workflow.json')) continue;
    const w = json(base+'/workflow.json');
    if (!w.stages?.length || !w.stages.every(s => s.checked === true)) continue;
    // Before v2 the fourth task was packaging, with no image-review.json.
    const oldPackaging = w.schema_version == null && w.stages.length === 4
      && w.stages[3].task === 'quality_control_and_packaging';
    let images;
    if (root.startsWith('contents/')) {
      check(w.schema_version === 3 && root === 'contents/'+w.market,'Invalid market archive: '+base);
    }
    if (w.schema_version === 3) {
      images = visualGate(base,w);
    } else if (w.schema_version === 2 || w.stages.some(s => s.id === 4) && !oldPackaging) {
      check(w.stages.length === 4 && w.stages.every((s,i) => s.id === i+1), 'Invalid stages: '+base);
      images = visualGate(base,w);
    } else {
      check((w.schema_version == null || w.schema_version === 1) && (oldPackaging || w.stages.length === 3)
        && w.stages.every((s,i) => s.id === i+1), 'Unknown workflow: '+base);
    }
    const m = json(base+'/metadata.json');
    check(/^\d{4}-\d{2}-\d{2}$/.test(m.date) && typeof m.title === 'string' && m.title.trim(), 'Invalid metadata: '+base);
    const out = 'dist/'+base;
    mkdirSync(out+'/images',{recursive:true});
    cpSync(base+'/index.html',out+'/index.html');
    if (images) {
      for (const {relative_path:path} of images) cpSync(base+'/'+path,out+'/'+path);
    } else {
      cpSync(base+'/images',out+'/images',{recursive:true});
    }
    entries.push({date:m.date,title:m.title,path:base+'/index.html',test:root === 'tests' || m.test === true});
  }
}
entries.sort((a,b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title,'ko'));
writeFileSync('dist/archive.json',JSON.stringify({entries},null,2));
console.log('Built archive:',entries.length);
