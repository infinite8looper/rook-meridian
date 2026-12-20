import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {exportStudy} from './review-cast.mjs';
import {portraitViews,portraitControls} from './cast-portrait.mjs';
import {prepareLookout,lookoutArt} from './lookout-measure.mjs';
import {lookoutSkin,lookoutCut} from './lookout-skin.mjs';
import {lookoutHair,lookoutBrows} from './lookout-hair.mjs';
import {lookoutColors,lookoutFinish,lookoutHelpers} from './lookout-pigment.mjs';

export function lookoutModel(data){
 const [body,...inserts]=lookoutSkin(data),head=lookoutCut(body);
 const parts=[head,...inserts,...lookoutHair(head),...lookoutBrows(head)];
 for(const m of parts){
  if(!lookoutColors[m.kind])throw Error('Missing material '+m.kind);
  m.vertices=m.vertices.map(p=>p.map(n=>{
   if(!Number.isFinite(n))throw Error('Invalid vertex '+m.name);
   return +n.toFixed(3);
  }));
 }
 return parts;
}
export function exportLookout(donor,out){
 if(!out||existsSync(out))throw Error('Choose a fresh portrait folder');
 const data=prepareLookout(donor),model=lookoutModel(data);
 data.joints=Object.fromEntries(Object.entries(data.joints).filter(([key])=>key.startsWith('face-')));
 portraitViews(data);
 for(const [id,v] of Object.entries(data.views)){
  if(id!=='face-4'){
   v.gaze=[v.sin*29,1615,90];v.ear=[v.sin<0?-70:70,1592,4];v.jaw=[0,1547,104];
  }
  v.fitNote=['Front with both eyes and the swept fringe.','Right oblique. Check the cheek mark, eyelids and ear.',
   'Right profile. Marks use the visible side only.','Check the curl directions at the crown and nape.',
   'Left profile. Check the exposed part above the ear.','Left oblique. Compare the jaw and the far eye.'][Number(id.at(-1))-1];
 }
 exportStudy(lookoutArt,out,data,model,lookoutFinish,'Lantern lookout · Portrait 03',lookoutHelpers);
 // Keep the eye apex coordinates in the same design units as
 // the corresponding globe centres in the joint download.
 const joints=join(out,'joints.json'),points=JSON.parse(readFileSync(joints));
 for(const point of Object.values(points))if(point.apex)
  point.apex=point.apex.map(x=>+(x*data.meta.height/1743).toFixed(4));
 writeFileSync(joints,JSON.stringify(points,null,2)+'\n');
 portraitControls(out,lookoutColors,lookoutFinish,{center:203});
 const path=join(out,'index.html');
 const html=readFileSync(path,'utf8').replace("if(query.has('hair'))el('hair').checked=true;sync();",
  "el('fine').checked=!query.has('fast');sync();");
 if(!html.includes("!query.has('fast')"))throw Error('Fine sampling control changed');
 writeFileSync(path,html);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected DONOR NEW_SITE');
 exportLookout(...process.argv.slice(2));
}
