import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {exportStudy} from './review-cast.mjs';
import {portraitViews,portraitControls} from './cast-portrait.mjs';
import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {strandLight,strandAxes} from './cast-strands.mjs';
import {measurePorter,porterArt} from './porter-measure.mjs';
import {porterHead,porterBell,porterEase} from './porter-head.mjs';
import {porterGroom,hairEdge} from './porter-curls.mjs';
import {porterSwatches,porterFinish} from './porter-pigment.mjs';

export const palette={skin:'#80a9bc',eye:'#d5d1d1',iris:'#77502e',irisCore:'#392317',pupil:'#150d0a',
 limbus:'#402913',mouth:'#401611',hair:'#434340',brow:'#504645'};
export const helpers=[resolveCoverage,pigmentAt,pigmentIsland,strandLight,strandAxes,porterBell,porterEase,hairEdge,porterSwatches];

export function porterPortrait(data){
 const model=porterHead(data);
 model.push(...porterGroom(model[0]));
 for(const m of model){
  if(!palette[m.kind])throw Error('Unexpected porter material '+m.kind);
  for(const p of m.vertices)for(let k=0;k<3;k++){
   if(!Number.isFinite(p[k]))throw Error('Invalid vertex on '+m.name);
   p[k]=+p[k].toFixed(3);
  }
 }
 return model;
}
export function exportPorter(donor,out){
 if(!out||existsSync(out))throw Error('Choose a fresh portrait directory');
 const data=measurePorter(donor),model=porterPortrait(data);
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
  if(id==='face-1')v.gaze=[0,1625,98];
  v.fitNote=id==='face-2'||id==='face-6'?
   'The pupils and nose register this camera. Other marks check the fit.' :
   'Dots show visible features in this painting. The profiles show only the near eye.';
 }
 exportStudy(porterArt,out,data,model,porterFinish,'Porter · Portrait 03',helpers);
 portraitControls(out,palette,porterFinish,{center:205});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected DONOR NEW_PORTER_REVIEW');
 exportPorter(process.argv[2],process.argv[3]);
}
