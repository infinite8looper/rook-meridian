// Silent local review. Capture the composited browser page, including HTML
// labels and the separately composited projector. Never reuse an old take.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,renameSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import launch from './sable-launch.mjs';
import bank from './sable-bank.mjs';
import mailboat from './mailboat-lock.mjs';
import crossing from './downriver-crossing.mjs';
import chamber from './chamber-lock.mjs';

export default async function recordLaunch(play){
 const banking=process.env.BANK_TURN==='1',tracking=process.env.TRACK_MAILBOAT==='1';
 const tow=process.env.TRACK_TOW==='1',lock=process.env.TRACK_LOCK==='1';
 if([banking,tracking,tow,lock].filter(Boolean).length>1)throw Error('Choose one flight per take.');
 if(lock&&process.env.LOCK_SHOTS)throw Error('Keep screenshots separate from the live crossing.');
 if(tow&&(process.env.RELOAD||!['key','miss'].includes(process.env.MAY)))throw Error('Record a single tow from cable.json using MAY=key or MAY=miss');
 const flight=lock?chamber:tow?crossing:tracking?mailboat:banking?bank:launch;
 const filename=lock?'lock.mp4':tow?'tow.mp4':tracking?'mailboat.mp4':banking?'bank.mp4':'launch.mp4';
 const dir=mkdtempSync(join(play.output,'take-')),times=[];
 let last=-Infinity;
 try{
  async function startTake(){
   await play.screencast((data,seconds)=>{
    if(!Number.isFinite(seconds))throw Error('Missing compositor timestamp');
    // Preserve the wall clock if the GPU drops a frame during takeoff.
    if(seconds-last<.026)return;
    last=seconds;
    writeFileSync(join(dir,times.length+'.jpg'),data);
    times.push(seconds);
   });
   await play.wait(650);
  }
  await flight({...play,async loadSave(file){
   await play.loadSave(file);
   const pilot=createHash('sha256').update(typeof file==='string'?readFileSync(file):JSON.stringify(file)).digest('hex');
   const bundle=await play.evaluate(`document.querySelector('script[src*="rook-meridian.js"]')?.src.split('?v=')[1]`);
   play.note(JSON.stringify({launchSource:{pilot,bundle}}));
   if(!tracking)await startTake();
  }},{lookBack:process.env.LOOK_BACK==='1',onApproach:startTake});
  if(tracking)await play.wait(6500);
  if(banking)await play.wait(1200);
  if(lock)await play.wait(1800);
  await play.screencast(null);
  const duration=times.at(-1)-times[0];
  if(!(duration>10&&times.length/duration>12))throw Error('Insufficient live frames for a review take');
  const rows=times.map((t,i)=>'file '+i+'.jpg\noption framerate 1000\nduration '+((times[i+1]??t+.04)-t).toFixed(6));
  writeFileSync(join(dir,'flight.txt'),'ffconcat version 1.0\n'+rows.join('\n')+'\n');
  execFileSync('ffmpeg',['-v','error','-f','concat','-safe','0','-i','flight.txt','-an',
   '-vf','fps=30,pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-pix_fmt','yuv420p',
   '-crf','16','-preset','veryfast','-movflags','+faststart','launch.mp4'],{cwd:dir});
  renameSync(join(dir,'launch.mp4'),join(play.output,filename));
  play.note(times.length+' live frames over '+duration.toFixed(2)+' seconds');
 }finally{
  try{await play.screencast(null)}finally{rmSync(dir,{recursive:true,force:true})}
 }
}
