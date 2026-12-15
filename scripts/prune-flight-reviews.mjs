// Prune only the superseded PNGs recorded by repeated local flight checks.
// This is opt-in. Nothing in the game or release build invokes it.
import {existsSync,lstatSync,readFileSync,readdirSync,unlinkSync,writeFileSync} from 'node:fs';
import {basename,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';

const checks=new Set(['check-review-starts','sable-launch','record-launch','surface-launch',
 'alder-hull','sable-repairs','sable-research','gate-wing','bell-apron','sable-lock']);
const interval=2*60*60*1000;
function regular(path){
 const info=lstatSync(path,{throwIfNoEntry:false});
 return info?.isFile()&&info.nlink===1?info:null;
}
export function plan(root,protectedNames,now=Date.now()){
 const runs=[];
 for(const d of readdirSync(root,{withFileTypes:true})){
  if(!d.isDirectory()||!/^dec\d{1,2}-watch\d+$/.test(d.name)||protectedNames.has(d.name))continue;
  const path=join(root,d.name),log=join(path,'log.json'),report=regular(log);
  if(!report||report.size>16*1024*1024)continue;
  let data;
  try{data=JSON.parse(readFileSync(log,'utf8'))}catch{continue}
  const {name,errors,warnings,renderer,viewport,screenshots,wallSeconds}=data||{};
  if(data?.failure||data?.failed||!checks.has(name)||!Array.isArray(errors)||errors.length||!Array.isArray(warnings)||warnings.length||
   !Array.isArray(screenshots)||!screenshots.length||!(wallSeconds>0)||!renderer||!viewport?.width||!viewport.height)continue;
  if(existsSync(join(path,'.keep'))||readdirSync(path).some(f=>/\.(html?|mp4|webm|mov)$/i.test(f)))continue;
  if(new Set(screenshots.map(s=>s?.file)).size!==screenshots.length)continue;
  const frames=[];
  for(const s of screenshots){
   if(!s||s.name==='failure'||typeof s.file!=='string'||!/^[-\w.]+\.png$/.test(basename(s.file)))continue;
   const file=join(path,basename(s.file));
   if(s.file!==file||basename(file)!==s.name+'.png')continue;
   const info=regular(file);
   if(!info||!info.size||info.mtimeMs>report.mtimeMs)continue;
   const key=JSON.stringify([name,renderer,viewport.width,viewport.height,s.name,s.mode,s.view]);
   frames.push({file,info,key});
  }
  if(frames.length===screenshots.length)runs.push({name,frames,time:report.mtimeMs,path});
 }
 // Keep whole runs. A one-off view or missing shot protects the entire run.
 // Count only complete runs that will themselves remain available.
 const retained=new Map(),remove=[];
 for(const run of runs.sort((a,b)=>b.time-a.time)){
  const keys=new Set(run.frames.map(f=>f.key));
  if(now-run.time>=interval&&[...keys].every(k=>retained.get(k)>=3))remove.push(run);
  else for(const key of keys)retained.set(key,(retained.get(key)||0)+1);
 }
 return remove;
}
export function prune(args=process.argv.slice(2)){
 if(args.some(a=>!['--apply','--if-due'].includes(a)))throw Error('Expected --apply or --if-due');
 const repo=fileURLToPath(new URL('../',import.meta.url)),root=resolve(repo,'dist/review');
 for(const dir of [join(repo,'dist'),root]){
  if(!existsSync(dir))return;
  if(!lstatSync(dir).isDirectory())throw Error('Expected an ordinary directory at '+dir);
 }
 const marker=join(root,'.last-flight-prune');
 if(existsSync(marker)&&!regular(marker))throw Error('Unexpected cleanup marker');
 if(args.includes('--if-due')&&Date.now()-(regular(marker)?.mtimeMs||0)<interval)return;
 const tracked=execFileSync('git',['ls-files','-z'],{cwd:repo,encoding:'utf8'}).split('\0');
 const protectedNames=new Set();
 for(const file of tracked){
  const source=join(repo,file);
  const refs=/\.(md|mjs|html|txt|js|py|sh)$/.test(file)&&lstatSync(source,{throwIfNoEntry:false})?.isFile()?readFileSync(source,'utf8'):'';
  for(const m of (file+' '+refs).matchAll(/dec\d{1,2}-watch\d+/g))protectedNames.add(m[0]);
 }
 const runs=plan(root,protectedNames),apply=args.includes('--apply');
 let bytes=0,count=0;
 const byCheck={};
 for(const run of runs){
  for(const {file,info} of run.frames){
   if(apply){
    const current=regular(file);
    if(!current||current.ino!==info.ino||current.size!==info.size||current.mtimeMs!==info.mtimeMs)throw Error('Changed file '+file);
    unlinkSync(file);
   }
   bytes+=info.size;count++;
  }
  byCheck[run.name]=(byCheck[run.name]||0)+1;
 }
 if(apply)writeFileSync(marker,JSON.stringify({time:new Date(),bytes,count,byCheck})+'\n');
 console.log(apply?'Removed':'Dry run',count,'generated screenshots,',bytes,'bytes',byCheck);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)prune();

// Workstation opt-in for active play sessions only. The marker lives
// outside version control and never ships in the game.
export function afterFlight(){
 const flag=fileURLToPath(new URL('../dist/review/.auto-prune-flights',import.meta.url));
 if(regular(flag)&&readFileSync(flag,'utf8').trim()==='enabled')prune(['--apply','--if-due']);
}
