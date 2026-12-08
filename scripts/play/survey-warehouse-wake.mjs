// Sample the live warehouse launch and its wake along two painted waterlines.
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {game,repoRoot} from './seed-chapter.mjs';

const {values}=parseArgs({options:{record:{type:'string'},canvas:{type:'boolean'}}});
if(values.canvas&&!values.record)throw Error('--canvas requires --record <directory>');

const {run}=game();
const survey=run(`(()=>{
 const boats=[
  {name:'Small distant hull',edge:[[678,172],[704,172]]},
  {name:'Open-framed hull',edge:[[775,183],[846,186],[867,180]]}
 ];
 // One design pixel per row and two per column, as in prepareHarborWake.
 const w={x:0,y:145,width:1040,height:150,sx:1,sy:1};
 const wake=w.wake=prepareHarborWake(w,null,true);
 function world([u,v]){
  const z=4120/(v-148);
  return [(u-520)*z/515,z];
 }
 function sampleEdge(edge,visit){
  for(let i=1;i<edge.length;i++){
   const [x,y]=edge[i-1],[endX,endY]=edge[i];
   for(let j=0;j<=40;j++)visit(x+(endX-x)*j/40,y+(endY-y)*j/40);
  }
 }
 function distanceToEdge(contact,edge){
  let closest=Infinity;
  for(let i=1;i<edge.length;i++){
   const a=world(edge[i-1]),b=world(edge[i]),dx=b[0]-a[0],dz=b[1]-a[1];
   const t=clamp(((contact[0]-a[0])*dx+(contact[1]-a[1])*dz)/(dx*dx+dz*dz),0,1);
   closest=Math.min(closest,Math.hypot(contact[0]-a[0]-t*dx,contact[1]-a[1]-t*dz));
  }
  return closest;
 }
 const distances=[],peaks=boats.map(()=>0);
 let peakNearStern=0;
 for(let tick=0;tick<=28*8;tick++){
  const time=tick/8;
  const {stern,forward}=copperfieldLaunchTrack(time);
  const center=[0,2].map(i=>stern[i]+copperfieldLaunchLength*.5*forward[i]);
  if([18,21,24,28].includes(time)){
   distances.push([time,...boats.map(b=>distanceToEdge(center,b.edge))]);
  }
  wake.active=false;wake.data.fill(128);wake.elevation.fill(0);
  addWarehouseWash(w,time);
  boats.forEach(({edge},i)=>sampleEdge(edge,(u,v)=>{
   peaks[i]=Math.max(peaks[i],Math.abs(copperfieldWakeElevation(w,u,v)));
  }));
  const bank=warehouseWakeBank(copperfieldLaunchTrack(time-3),1,3);
  peakNearStern=Math.max(peakNearStern,Math.abs(copperfieldWakeElevation(w,...bank)));
 }
 return {boats:boats.map(b=>b.name),distances,peaks,peakNearStern};
})()`);

console.table(survey.distances.map(([seconds,...distances])=>Object.fromEntries([
 ['Seconds',seconds],...survey.boats.map((name,i)=>[name+' (m)',distances[i].toFixed(1)])
])));
console.log('Largest launch-induced surface displacement over 28 seconds');
for(const [i,name] of survey.boats.entries())console.log(name, (100*survey.peaks[i]).toFixed(2),'cm');
console.log('Three-second-old wake beside the stern', (100*survey.peakNearStern).toFixed(2),'cm');

if(values.record){
 const directory=path.resolve(values.record),scene='copperfield-warehouse-launch';
 // Always call the game's normal recording path first. The close-up retains the
 // real quay, moored hulls, water and camera from that same verified passage.
 execFileSync(process.execPath,['scripts/generate-previews.mjs','--only',scene,'--output',directory,
  ...(values.canvas?['--canvas']:[])],{cwd:repoRoot,stdio:'inherit'});
 const clip=path.join(directory,'warehouse-turn-closeup.mp4');
 execFileSync('ffmpeg',['-nostdin','-v','error','-y','-ss','12','-i',path.join(directory,scene+'.mp4'),
  '-t','16','-an','-vf','crop=540:174:595:280','-c:v','libx264','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',clip]);
 console.log('Wrote fixed-camera turn detail to '+clip);
}
