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
 if(!/^\d{4}-\d{2}-\d{2}$/.test(m.date)||typeof m.title!=='string'||!m.title.trim())throw Error('Invalid metadata: '+base);
 await mkdir('dist/'+base,{recursive:true});await cp(base+'/index.html','dist/'+base+'/index.html');await cp(base+'/images','dist/'+base+'/images',{recursive:true});
 entries.push({date:m.date,title:m.title,path:base+'/index.html',test:root==='tests'||m.test===true});
 }}
entries.sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title,'ko'));
await writeFile('dist/archive.json',JSON.stringify({entries},null,2));
console.log('Built archive:',entries.length);
