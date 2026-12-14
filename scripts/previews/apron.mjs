// The hosted renderer ran out of time at frame 1681 in run 49261398208.
// Three independent Chrome sessions visit the same clock. Each renders
// the next take's first frame too. Encode once, with one continuous mix.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,copyFile,mkdtemp,rm} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
import {captureParts} from './parts.mjs';
import {scenes,previewFilename} from './scenes.mjs';
import {builtGameFingerprint,captureRecipeFingerprint,captureRevision} from './build-fingerprint.mjs';
import {verifyApron,verifyRecordedLines} from './haven.mjs';

const scene='hearth-east-apron',workers=['apron-1','apron-2','apron-3'];
const {frames,hz}=scenes[scene].motion;
const scriptDir=fileURLToPath(new URL('../',import.meta.url));
const file=i=>String(i).padStart(3,'0')+'.jpg';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

// A stream with side data can have a trailing empty CSV field ("2142,").
// Read the named field instead. Unknown counts must still fail the join.
export function checkApronFrames(probe){
 const count=probe.streams?.[0]?.nb_frames;
 if(String(count)!==String(frames))
  throw Error('Hearth movie has '+(count??'unknown')+' frames, expected '+frames);
}

export function apronRange(part){
 const index=workers.indexOf(part);
 if(index<0)throw Error('Unknown Hearth worker '+part);
 const at=n=>Math.floor(n*frames/workers.length);
 return {part,start:at(index),end:Math.min(frames,at(index+1)+1)};
}
function owner(){
 const entry=Object.entries(captureParts).find(([,v])=>v.scenes?.includes(scene));
 if(entry?.[1].scenes.length!==1)throw Error('Reserve a separate gallery for the east apron');
 return entry[0];
}
export function captureWorkers(){
 const gallery=owner();
 return Object.keys(captureParts).flatMap(part=>part===gallery?workers:part);
}
async function identity(root){
 return {revision:captureRevision(),run:process.env.GITHUB_RUN_ID||'local',
  bundleSha256:hash(await readFile(path.join(root,'src/rook-meridian.js'))),
  gameSha256:await builtGameFingerprint(root),recipeSha256:await captureRecipeFingerprint(scriptDir)};
}
async function digest(dir,range){
 const bytes=createHash('sha256');
 for(let i=range.start;i<range.end;i++){
  const data=await readFile(path.join(dir,file(i)));
  bytes.update(i+':'+data.length+':').update(data);
 }
 if(!range.start)bytes.update(await readFile(path.join(dir,'audio.wav')));
 return bytes.digest('hex');
}
export async function writeApronReceipt(root,dir,range,sample,radio){
 const receipt={...await identity(root),...range,sample,radio,sha256:await digest(dir,range)};
 await writeFile(path.join(dir,'take.json'),JSON.stringify(receipt)+'\n');
}

export function checkApronJoin(a,b){
 // Different software rasterizers may round edges differently. Compare
 // decoded pixels at the same simulation time, before discarding the repeat.
 if(!a.length||a.length!==b.length)throw Error('Incompatible Hearth join');
 let delta=0,changed=0;
 for(let i=0;i<a.length;i++){
  const d=Math.abs(a[i]-b[i]);delta+=d;if(d>12)changed++;
 }
 if(delta/a.length>1||changed/a.length>.01)
  throw Error('Hearth overlap does not match: '+(changed*100/a.length).toFixed(2)+'% changed');
}
function decode(filename){
 return execFileSync('ffmpeg',['-v','error','-i',filename,'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:8*1024*1024});
}
export async function joinApron(root,parts){
 const gallery=owner(),expected=await identity(root),samples=[];
 const dir=await mkdtemp(path.join(parts,'.apron-'));
 let previous,radio;
 try{
  for(const worker of workers){
   const from=path.join(parts,'capture-'+worker),range=apronRange(worker);
   const receipt=JSON.parse(await readFile(path.join(from,'take.json'),'utf8'));
   for(const [k,v] of Object.entries({...expected,...range}))
    if(receipt[k]!==v)throw Error(worker+' has different '+k);
   if(receipt.sha256!==await digest(from,range))throw Error(worker+' failed capture hash check');
   if(!previous){
    radio=receipt.radio;
    if(radio.length!==12)throw Error('Incomplete Hearth dialogue');
    await copyFile(path.join(from,'audio.wav'),path.join(dir,'audio.wav'));
   }else{
    if(JSON.stringify(receipt.radio)!==JSON.stringify(radio))throw Error('Hearth cues changed');
    checkApronJoin(decode(previous),decode(path.join(from,file(range.start))));
   }
   samples.push(receipt.sample);
   for(let i=range.start;i<range.end;i++){
    previous=path.join(from,file(i));
    if(i!==range.start||!i)await copyFile(previous,path.join(dir,file(i)));
   }
  }
  console.log('Verified Hearth joins and '+verifyApron(samples));
  const name=previewFilename(scene),movie=path.join(dir,name);
  execFileSync('ffmpeg',['-nostdin','-v','error','-framerate',String(hz),'-i','%03d.jpg',
   '-i','audio.wav','-map','0:v','-map','1:a','-c:a','aac','-b:a','160k','-af','apad','-t',String(frames/hz),
   '-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',name],{cwd:dir});
  const probe=execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','json',movie],{encoding:'utf8'});
  checkApronFrames(JSON.parse(probe));
  verifyRecordedLines(movie,root,radio);
  const dest=path.join(parts,'capture-'+gallery),output='previews/'+name;
  await mkdir(path.join(dest,'previews'),{recursive:true});
  await copyFile(movie,path.join(dest,output));
  await writeFile(path.join(dest,'part.json'),JSON.stringify({part:gallery,...expected,files:{[output]:hash(await readFile(movie))}})+'\n');
  console.log('Verified '+frames+' Hearth frames, both joins and twelve spoken lines');
 }finally{await rm(dir,{recursive:true,force:true})}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 if(process.argv[2]==='--parts')console.log(JSON.stringify(captureWorkers()));
 else if(process.argv[2]==='--join')await joinApron('dist','capture-parts');
 else throw Error('Expected --parts or --join');
}
