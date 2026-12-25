import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {exportStudy} from './review-cast.mjs';
import {portraitViews,portraitControls} from './cast-portrait.mjs';
import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {strandLight,strandAxes} from './cast-strands.mjs';
import {measureClerk,clerkArt} from './clerk-measure.mjs';
import {clerkHead,clerkBell,clerkEase} from './clerk-head.mjs';
import {clerkGroom,clipEdge} from './clerk-crop.mjs';
import {clerkIslands,clerkFinish} from './clerk-pigment.mjs';

export const palette={skin:'#80a9bc',eye:'#bba49b',iris:'#65402a',irisCore:'#362219',pupil:'#100a08',
 limbus:'#302013',mouth:'#431e1c',hair:'#382d2a',brow:'#392927'};
export const helpers=[resolveCoverage,pigmentAt,pigmentIsland,strandLight,strandAxes,clerkBell,clerkEase,clipEdge,clerkIslands];

export function clerkPortrait(data){
 const model=clerkHead(data);
 model.push(...clerkGroom(model[0]));
 for(const m of model){
  if(!palette[m.kind])throw Error('Unexpected clerk material '+m.kind);
  for(const p of m.vertices)for(let k=0;k<3;k++){
   if(!Number.isFinite(p[k]))throw Error('Invalid vertex on '+m.name);
   p[k]=+p[k].toFixed(3);
  }
 }
 return model;
}
export function exportClerk(donor,out){
 if(!out||existsSync(out))throw Error('Choose a fresh portrait directory');
 const data=measureClerk(donor),model=clerkPortrait(data);
 portraitViews(data);
 for(const key of Object.keys(data.joints))if(!key.startsWith('face-'))delete data.joints[key];
 for(const [i,n] of [468,473].entries()){
  const j=data.joints['face-'+n];
  j.xyz=j.surface;
  j.rest=model[0].eyes[i];
  delete j.surface;
 }
 for(const [id,v] of Object.entries(data.views)){
  if(id==='face-4')continue;
  v.picks=Object.values(data.joints).map(j=>j.marks[id]).filter(Boolean);
  if(id==='face-1')v.gaze=[0,1646,97];
  v.fitNote=id==='face-2'||id==='face-6'?
   'The pupils and nose register this camera. Other marks check the fit.' :
   'Dots show visible features in this painting. The profiles show only the near eye.';
 }
 exportStudy(clerkArt,out,data,model,clerkFinish,'Motor pool clerk · Portrait 03',helpers);
 portraitControls(out,palette,clerkFinish,{center:193});
 const path=join(out,'index.html');
 const page=readFileSync(path,'utf8').replace('Hair volume','Clipper cut')
  .replace('Curls & strands','Crown fibres').replace('Loose locks','Stubble');
 writeFileSync(path,page);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected DONOR NEW_CLERK_REVIEW');
 exportClerk(process.argv[2],process.argv[3]);
}
