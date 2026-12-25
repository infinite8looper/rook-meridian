import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {exportStudy} from './review-cast.mjs';
import {portraitViews,portraitControls} from './cast-portrait.mjs';
import {prepareMedic,medicArt} from './medic-measure.mjs';
import {medicSkin,medicCut} from './medic-skin.mjs';
import {medicGroom,medicLids} from './medic-hair.mjs';
import {medicColors,medicFinish,medicHelpers} from './medic-pigment.mjs';

export function medicModel(data){
 const [body,...inserts]=medicSkin(data),head=medicCut(body);
 // Preserve the correspondence to the measured continuous donor across
 // the neck cut. These are indices into the exported head surface.
 head.anchors=Object.fromEntries([294,291,164,135,136,237,455,468,496,732,5211,5162,578].map(i=>{
  const local=head.vertices.indexOf(body.vertices[i]);
  if(local<0)throw Error('Missing medic anchor '+i);
  return [i,local];
 }));
 const parts=[head,...inserts,...medicGroom(head),...medicLids(head,inserts.slice(0,2))];
 for(const m of parts){
  if(!medicColors[m.kind])throw Error('Missing material '+m.kind);
  m.vertices=m.vertices.map(p=>p.map(n=>{
   if(!Number.isFinite(n))throw Error('Invalid vertex '+m.name);
   return +n.toFixed(3);
  }));
 }
 return parts;
}
export function exportMedic(donor,out){
 if(!out||existsSync(out))throw Error('Choose a fresh portrait folder');
 const data=prepareMedic(donor),model=medicModel(data);
 data.joints=Object.fromEntries(Object.entries(data.joints).filter(([key])=>key.startsWith('face-')));
 portraitViews(data);
 for(const [id,v] of Object.entries(data.views)){
  if(id!=='face-4'){
   v.gaze=[v.sin*30,1631,96];v.ear=[v.sin<0?-70:70,1610,3];v.jaw=[0,1552,106];
  }
  v.fitNote=['Front. Check the eyes, freckles and parting.','Right oblique. Check the cheek, lash line and ear.',
   'Right profile. The iris mark follows the visible eye.','Back. Inspect the two braids and low wrapped bun.',
   'Left profile. Check the temple and nose.','Left oblique. Compare her brow line and upper lip.'][Number(id.at(-1))-1];
 }
 exportStudy(medicArt,out,data,model,medicFinish,'Slate medic · Portrait 03',medicHelpers);
 // Keep the eye apex coordinates in the same design units as
 // the corresponding globe centres in the joint download.
 const joints=join(out,'joints.json'),points=JSON.parse(readFileSync(joints));
 for(const point of Object.values(points))if(point.apex)
  point.apex=point.apex.map(x=>+(x*data.meta.height/1743).toFixed(4));
 writeFileSync(joints,JSON.stringify(points,null,2)+'\n');
 portraitControls(out,medicColors,medicFinish,{center:197});
 const path=join(out,'index.html');
 const html=readFileSync(path,'utf8').replace("if(query.has('hair'))el('hair').checked=true;sync();",
  "el('fine').checked=!query.has('fast');sync();");
 if(!html.includes("!query.has('fast')"))throw Error('Fine sampling control changed');
 writeFileSync(path,html.replace('Loose locks','Loose strands').replace('Curls & strands','Braids and strands'));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected DONOR NEW_SITE');
 exportMedic(...process.argv.slice(2));
}
