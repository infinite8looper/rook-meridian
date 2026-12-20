import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {exportStudy} from './review-cast.mjs';
import {portraitViews,portraitControls} from './cast-portrait.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {strandLight,strandAxes} from './cast-strands.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {senetContact} from './senet-pigment.mjs';
import {fatherArt,prepareFather} from './father-measure.mjs';
import {fatherSkin,fatherMouth} from './father-skin.mjs';
import {fatherHair} from './father-hair.mjs';
import {fatherFacialHair} from './father-facial-hair.mjs';
import {fatherCharts,fatherFlesh,fatherWaves,fatherEye,fatherFinish} from './father-pigment.mjs';

export {fatherFinish};
export const fatherHelpers=[pigmentIsland,pigmentAt,strandLight,strandAxes,senetContact,
 fatherCharts,fatherFlesh,fatherWaves,fatherEye,resolveCoverage];
export const fatherColors={skin:'#808080',mouth:'#371714',eye:'#eee2d8',pupil:'#0f0d0c',iris:'#68402b',
 irisCore:'#412413',limbus:'#281c13',roots:'#808080',wave:'#211f23',brow:'#35241e',lash:'#271a13',stubble:'#78543e'};

export function fatherPortrait(data){
 const [body,...eyes]=fatherSkin(data);
 const {kind,name,layer,vertices,triangles}=body;
 const head=trimPanel({kind,name,layer,vertices,triangles,eyes:body.eyes},(x,y)=>y-1465);
 const parts=[head,...eyes,fatherMouth(),...fatherHair(body),...fatherFacialHair(body)];
 for(const m of parts){
  if(!fatherColors[m.kind])throw Error('Unknown material '+m.kind);
  m.vertices=m.vertices.map(p=>p.map(x=>{
   if(!Number.isFinite(x))throw Error('Invalid vertex in '+m.name);
   return +x.toFixed(3);
  }));
 }
 return parts;
}
export function exportFather(donor,out){
 if(!out||existsSync(out))throw Error('Choose a new father portrait folder');
 const data=prepareFather(donor);
 const model=fatherPortrait(data);
 portraitViews(data);
 for(const [key,v] of Object.entries(data.views)){
  if(key!=='face-4'){
   v.ear=[v.sin<0?-78:77,1588,6];
   v.gaze=[v.sin*31,1616.65,100];
   v.jaw=[-.5,1533,112];
  }
  v.fitNote={
   'face-1':'Compare the eye openings, lip line and ends of both ears.',
   'face-2':'Right oblique. The pupils informed the camera registration.',
   'face-3':'Right profile. Check the bridge of the nose and the edge beneath the jaw.',
   'face-4':'Check the crown parting, whorl and nape.',
   'face-5':'Left profile. Only the visible eye was measured.',
   'face-6':'Left oblique. Compare the far eyelid and temple.'
  }[key];
 }
 exportStudy(fatherArt,out,data,model,fatherFinish,'Arrivals father · Portrait 03',fatherHelpers);
 portraitControls(out,fatherColors,fatherFinish,{center:202,caption:'Brows, lashes & stubble'});
 const path=join(out,'index.html');
 const html=readFileSync(path,'utf8').replace("if(query.has('hair'))el('hair').checked=true;sync();",
  "el('fine').checked=!query.has('fast');sync();");
 if(!html.includes("!query.has('fast')"))throw Error('Check the portrait sampling controls');
 writeFileSync(path,html);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected DONOR NEW_SITE');
 exportFather(...process.argv.slice(2));
}
