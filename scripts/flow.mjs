import {existsSync,writeFileSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import {read,json,check,validateWorkflow,evidence,editorial,checkLock,fingerprints,imagePassed,visualGate} from './checks.mjs';

function main([action = 'next', number, newPath, readySha]) {
  const w = json('workflow.json');
  validateWorkflow(w);
  const base = w.active_content;
  if (base) check(isDeepStrictEqual(w,json(base+'/workflow.json')), 'Workflow snapshots differ');
  const pending = w.stages.find(s => !s.checked);
  if (action === 'next') {
    const result = {stage:pending?.id ?? 3,command:pending?.command ?? w.release.command,active_content:base};
    if (!pending) result.resume = 'check_production';
    if (pending?.id === 3) {
      checkLock(w);
      const plan = json(base+'/image-prompts.json');
      const file = base+'/image-review.json';
      const done = existsSync(file) ? json(file).images : [];
      const next = plan.images.find(p => !imagePassed(base,p,done.find(v => v.id === p.id)));
      result.resume = next ? (existsSync(base+'/'+next.relative_path) ? 'refine' : 'create') : 'finalize_review';
      result.image = next?.id ?? null;
    }
    check(existsSync(result.command), 'Command missing: '+result.command);
    console.log(JSON.stringify(result));
    return;
  }
  check(action === 'finish' && number === String(pending?.id ?? 1), 'Specify the first incomplete stage');
  if (!pending) {
    check(w.cycle?.enabled && base && newPath && readySha, 'Confirm previous production READY SHA and new path first');
    const previous = execFileSync('git',['log','-1','--format=%H','--',base+'/workflow.json'],{encoding:'utf8'}).trim();
    check(previous && previous === readySha, 'Release SHA mismatch');
    visualGate(base,w);
    json(base+'/research.json');
    for (const s of w.stages) s.checked = false;
    delete w.editorial_blobs;
    w.active_content = null;
  }
  if (w.active_content === null) {
    w.active_content = newPath;
    validateWorkflow(w);
    check(newPath && !existsSync(newPath+'/workflow.json'), 'New path must be unused');
  } else check(!newPath || newPath === base, 'Cannot replace an unfinished article');

  const path = w.active_content;
  if (number === '1') {
    const research = json(path+'/research.json');
    check(research.title?.trim() && research.date && path.startsWith('contents/'+research.date+'-'), 'Research date/title missing or inconsistent');
    evidence(path,1);
  } else if (number === '2') {
    editorial(path);
    w.editorial_blobs = fingerprints(path);
  } else {
    visualGate(path,w);
  }
  w.stages[Number(number)-1].checked = true;
  const data = JSON.stringify(w,null,2)+'\n';
  const snapshot = path+'/workflow.json';
  const previousRoot = read('workflow.json');
  const previousCopy = existsSync(snapshot) ? read(snapshot) : null;
  try {
    writeFileSync(snapshot,data);
    writeFileSync('workflow.json',data);
    if (number === '3') execFileSync(process.execPath,['scripts/build.mjs'],{stdio:'inherit'});
  } catch (error) {
    if (previousCopy === null) rmSync(snapshot,{force:true});
    else writeFileSync(snapshot,previousCopy);
    writeFileSync('workflow.json',previousRoot);
    throw error;
  }
  console.log('Prepared stage',number,'for',path,'(local only)');
}

try { main(process.argv.slice(2)); }
catch (error) { console.error(error.message); process.exitCode = 1; }
