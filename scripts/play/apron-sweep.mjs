// Pass the optional 08 cache to use each worker’s own skeleton over the
// complete moving shot and report clearance on each digit, in millimetres.
import {writeFileSync} from 'node:fs';
import {apronStage} from './apron-stage.mjs';
import {grips} from './apron-fit.mjs';
import {walkers} from './apron-walk.mjs';
import {trolleyGloves} from './apron-gloves.mjs';
const [file,rate='10',dir]=process.argv.slice(2),hz=Number(rate);
if(!file||!Number.isInteger(hz)||hz<=0)throw Error('Pass an output JSON path and a positive integer sample rate');
const team=dir&&walkers(dir,false),hands=trolleyGloves(team?.wrist);
const stage=apronStage({draw:false,pose:a=>{team?.pose(a);hands.pose(a)},adjust:m=>{team?.adjust(m);hands.adjust(m)}});
const lengths={},motion={};
function flexion(a,b,c){
 const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-b[i]);
 const cosine=u.reduce((s,x,i)=>s+x*v[i],0)/(Math.hypot(...u)*Math.hypot(...v));
 return Math.acos(Math.max(-1,Math.min(1,cosine)))*180/Math.PI;
}
function sample(role,name,value){
 if(!Number.isFinite(value))throw Error('Invalid '+name);
 const metrics=motion[role]??={},range=metrics[name]??=[Infinity,-Infinity];
 range[0]=Math.min(range[0],value);range[1]=Math.max(range[1],value);
}
let drift=0,airborne=0;
function gait(){
 const row={};
 for(const [role,{limbs,torso}] of Object.entries(team.fits)){
  sample(role,'hipShiftMm',500*(limbs[0].pelvis[0]+limbs[1].pelvis[0]));
  sample(role,'chestYawDegrees',Math.asin(-torso[6])*180/Math.PI);
  sample(role,'hipTwistMm',1000*(limbs[1].pelvis[2]-limbs[0].pelvis[2]));
  row[role]=limbs.map(({side,shoulder,elbow,wrist,pelvis,knee,ankle,lift})=>{
   const spans=[[shoulder,elbow],[elbow,wrist],[pelvis,knee],[knee,ankle]].map(([a,b])=>Math.hypot(...a.map((v,k)=>v-b[k])));
   const bind=lengths[role+side]??=spans;
   drift=Math.max(drift,...spans.map((v,k)=>Math.abs(v-bind[k])));
   const arm=flexion(shoulder,elbow,wrist),leg=flexion(pelvis,knee,ankle);
   sample(role,'elbowFlexDegrees',arm);
   sample(role,'kneeFlexDegrees',leg);
   return {ankle,lift,arm,leg};
  });
  if(limbs.every(l=>l.lift>1e-6))airborne++;
 }
 return row;
}
const rows=[];
let min=Infinity,max=-Infinity;
for(let frame=0;frame<22*hz;frame++){
 const t=21+frame/hz,contacts=grips(stage.render(t));
 for(const g of Object.values(contacts)){
  if(g.digits.length!==5)throw Error('Missing digit at '+t);
  min=Math.min(min,g.fingersMm,...g.digits);
  max=Math.max(max,...g.digits);
 }
 rows.push({t,contacts,legs:team?gait():undefined});
}
if(!(min>=0&&max<.3))throw Error('Unexpected separation in grip samples '+[min,max]);
if(drift>1e-6||airborne)throw Error('Check reach and stance');
if(team){
 for(const [role,m] of Object.entries(motion)){
  const [l,r]=m.hipShiftMm;
  if(l> -25||r<25||m.chestYawDegrees[0]> -2||m.chestYawDegrees[1]<2)
   throw Error('Stiff torso on '+role);
  if(m.elbowFlexDegrees[0]<(role==='orderly'?30:22))throw Error('Locked elbow on '+role);
 }
 console.log(motion);
}
writeFileSync(file,JSON.stringify({hz,min,max,rows,walk:team?{maxDriftMm:drift*1000,airborne,motion}:undefined}));
console.log(rows.length+' samples at '+hz+' Hz',min,max);
