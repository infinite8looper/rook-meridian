import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {exportStudy} from './review-cast.mjs';
import {portraitViews,neckCut,portraitControls} from './cast-portrait.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {prepareFitter,fitterArt} from './fitter-measure.mjs';
import {fitterCut,fitterSkin,fitterRecess} from './fitter-skin.mjs';
import {fitterDetail} from './fitter-detail.mjs';
import {fitterHair} from './fitter-hair.mjs';
import {fitterFinish,fitterHelpers} from './fitter-pigment.mjs';

export const fitterColors={skin:'#808080',eye:'#b3927a',pupil:'#101011',iris:'#674129',irisCore:'#352115',
 limbus:'#37271f',recess:'#261116',brow:'#282022',lash:'#33211a',roots:'#808080',wave:'#808080'};
export const portraitHelpers=[...fitterHelpers,resolveCoverage];

export function fitterPortrait(data){
 const [skin,...eyes]=fitterSkin(data);
 const portrait=neckCut(skin,fitterCut);
 const model=[portrait,...eyes,fitterRecess(),...fitterDetail(portrait),...fitterHair(portrait)];
 for(const m of model){
  if(!Object.hasOwn(fitterColors,m.kind))throw Error('Missing material '+m.name);
  m.vertices=m.vertices.map(p=>p.map(x=>{
   if(!Number.isFinite(x))throw Error('Invalid geometry '+m.name);
   return +x.toFixed(3);
  }));
 }
 return model;
}

export function exportFitter(donor,out){
 if(!out||existsSync(out))throw Error('Choose a fresh Fitter directory');
 const data=prepareFitter(donor),model=fitterPortrait(data);
 portraitViews(data);
 const notes=[
  'Compare his heavy lids, close brows and the grease at his left temple.',
  'Check the near ear and grey sweep over the right sideburn.',
  'Check the chin, closed lips and eye. Landmarks show the hand-traced profile.',
  'Inspect the low taper across the nape and the visible ear rims.',
  'Check the part above the left temple, cheek ridge and ear. Landmarks show visible profile features.',
  'Compare the left cheek and the angle of the brow under the oil mark.'
 ];
 for(const [id,v] of Object.entries(data.views)){
  if(id!=='face-4'){
   v.ear=[v.sin<0?-74:74,1602,6];
   v.jaw=[19*v.sin,1556,118];
   v.gaze=[30*v.sin,1629,102];
  }
  v.fitNote=notes[Number(id.slice(-1))-1];
 }
 exportStudy(fitterArt,out,data,model,fitterFinish,'Motor pool fitter · Portrait 03',portraitHelpers);
 portraitControls(out,fitterColors,fitterFinish,{center:202});
 const path=join(out,'index.html');
 const html=readFileSync(path,'utf8').replace("if(query.has('hair'))el('hair').checked=true;sync();","el('fine').checked=!query.has('fast');sync();");
 if(!html.includes("!query.has('fast')"))throw Error('Check the portrait template');
 writeFileSync(path,html);
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 if(process.argv.length!==4)throw Error('Expected DONOR NEW_SITE');
 exportFitter(...process.argv.slice(2));
}
