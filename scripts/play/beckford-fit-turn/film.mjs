// A new temporary folder on each invocation prevents mixing stills,
// render revisions or stale room data. Remove only this job's files.
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {last} from './motion.mjs';
const [van,cast,out,cache,jobs='2',shot='study']=process.argv.slice(2);
const count=Number(jobs);
if(!cache||!Number.isInteger(count)||count<1||!['insert','study'].includes(shot))throw Error('Pass VAN_08 PILOTS OUT CACHE [JOBS] [insert|study]');
mkdirSync(cache,{recursive:true});
mkdirSync(out,{recursive:true});
const work=mkdtempSync(join(cache,'inspection-'));
function run(file,...args){
 return new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,['--max-old-space-size=5200',fileURLToPath(new URL(file,import.meta.url)),...args],{stdio:'inherit'});
  child.once('error',reject);
  child.once('exit',code=>code===0?resolve():reject(Error(file+' exited '+code)));
 });
}
try{
 let next=0;
 const workers=Array.from({length:count},async()=>{
  while(next<=last){
   const start=next,end=Math.min(last,start+4);
   next=end+1;
   for(let i=start;i<=end;i++)await run('room-sample.mjs',cast,work,i,shot);
   await run('composite.mjs',van,work,start,end);
  }
 });
 const failure=(await Promise.allSettled(workers)).find(x=>x.status==='rejected');
 if(failure)throw failure.reason;
 await run('encode.mjs',work,out,shot);
}finally{
 rmSync(work,{recursive:true});
}
