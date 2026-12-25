import {writeFileSync} from 'node:fs';
import {slateStudy} from './slate-fit-scene.mjs';
import {assembly,contact} from './slate-fit-marks.mjs';
const [dir,file,rate='30']=process.argv.slice(2),hz=Number(rate);
if(!file||!Number.isInteger(hz)||hz<1)throw Error('Pass cache, output JSON and optional sample rate');
const study=slateStudy(dir,{draw:false}),rows=[],bind={};
let minGap=Infinity,maxGap=-Infinity,maxDrift=0,minWristZ=Infinity;
for(let i=0;i<=Math.floor(11.1*hz);i++){
 const t=i/hz,scene=study.render(t);
 const hardware=assembly(scene,study.fits),hands=contact(study.fits.medic);
 if(hardware.gloveVsPodMm<70||hardware.gloveVsValveMm<25||hardware.barVsPodMm<94)
  throw Error('Hardware interference at '+t);
 minWristZ=Math.min(minWristZ,hardware.escortWristGapM);
 for(const {digitMm,palmMm} of hands){
  minGap=Math.min(minGap,palmMm,...digitMm);
  maxGap=Math.max(maxGap,...digitMm);
 }
 const feet={};
 for(const [role,{bones}]of Object.entries(study.fits)){
  feet[role]=bones.map(({side,lift,shoulder,elbow,wrist,pelvis,knee,ankle})=>{
   const pairs=[[shoulder,elbow],[elbow,wrist],[pelvis,knee],[knee,ankle]];
   const lengths=pairs.map(([p,q])=>Math.hypot(...p.map((v,k)=>v-q[k])));
   const rest=bind[role+side]??=lengths;
   maxDrift=Math.max(maxDrift,...lengths.map((v,k)=>Math.abs(v-rest[k])));
   return lift;
  });
  if(Math.min(...feet[role])>1e-6)throw Error('Both feet lifted at '+t);
 }
 rows.push({t,hands,feet,hardware});
}
if(!(minGap>=0&&maxGap<.3&&minWristZ>1.8&&maxDrift<1e-6))throw Error('Check digit contact, spacing and bone lengths');
const summary={hz,count:rows.length,minGapMm:minGap,maxGapMm:maxGap,minWristZ,maxDriftMm:1000*maxDrift};
writeFileSync(file,JSON.stringify({summary,rows}));
console.log(summary);
