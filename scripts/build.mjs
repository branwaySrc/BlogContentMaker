import {readdir,readFile,writeFile,mkdir,cp,access,rm} from 'node:fs/promises';
const entries=[];
await rm('dist',{recursive:true,force:true});await mkdir('dist');
await cp('index.html','dist/index.html');
for(const root of ['tests','contents']){
 let dirs;try{dirs=await readdir(root,{withFileTypes:true})}catch(e){if(e.code==='ENOENT')continue;throw e}
 for(const dir of dirs.filter(d=>d.isDirectory()&&/^[a-zA-Z0-9_-]+$/.test(d.name))){
 const base=root+'/'+dir.name;let m,w;
 try{m=JSON.parse(await readFile(base+'/metadata.json','utf8'));w=JSON.parse(await readFile(base+'/workflow.json','utf8'));await access(base+'/index.html')}catch(e){if(e.code==='ENOENT')continue;throw e}
 if(!w.stages?.length||!w.stages.every(s=>s.checked===true))continue;
 if(w.schema_version===2||w.stages.some(s=>s.id===4)){
  if(w.stages.length!==4||!w.stages.every((s,i)=>s.id===i+1))throw Error('Invalid stages: '+base);
  const review=JSON.parse(await readFile(base+'/image-review.json','utf8'));
  const plan=JSON.parse(await readFile(base+'/image-prompts.json','utf8'));
  if(review.schema_version!==1||review.gate?.status!=='PASS'||!Array.isArray(review.images)||!Array.isArray(plan.images)||review.images.length!==plan.images.length)throw Error('Invalid visual gate: '+base);
  if(!plan.images.length&&!review.empty_reason)throw Error('Missing empty reason: '+base);
  for(const item of plan.images){const v=review.images.find(x=>x.id===item.id);const max=[25,25,20,15,10,5];if(!v||v.relative_path!==item.relative_path||!Array.isArray(v.after_scores)||v.after_scores.length!==6||!v.after_scores.every((n,i)=>Number.isFinite(n)&&n>=0&&n<=max[i])||v.after_scores.reduce((a,n)=>a+n,0)<85||v.render_checks?.before!==true||v.render_checks?.after!==true||v.render_checks?.passed!==true||!Array.isArray(v.blockers)||v.blockers.length)throw Error('Visual review failed: '+base+'/'+item.id);if(!/^images\/[a-zA-Z0-9_-]+\.svg$/.test(item.relative_path))throw Error('Invalid image path');await access(base+'/'+item.relative_path);}
 }
 if(!/^\d{4}-\d{2}-\d{2}$/.test(m.date)||typeof m.title!=='string'||!m.title.trim())throw Error('Invalid metadata: '+base);
 await mkdir('dist/'+base,{recursive:true});await cp(base+'/index.html','dist/'+base+'/index.html');await cp(base+'/images','dist/'+base+'/images',{recursive:true});
 entries.push({date:m.date,title:m.title,path:base+'/index.html',test:root==='tests'||m.test===true});
 }}
entries.sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title,'ko'));
await writeFile('dist/archive.json',JSON.stringify({entries},null,2));
console.log('Built archive:',entries.length);
