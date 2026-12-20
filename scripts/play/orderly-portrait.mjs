import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {exportStudy} from './review-cast.mjs';
import {portraitViews,portraitControls} from './cast-portrait.mjs';
import {prepareOrderly,orderlyArt} from './orderly-measure.mjs';
import {orderlySkin,orderlyCut} from './orderly-skin.mjs';
import {orderlyGroom,orderlyFaceHair} from './orderly-hair.mjs';
import {orderlyColors,orderlyFinish,orderlyHelpers} from './orderly-pigment.mjs';

export function orderlyModel(data){
 const [body,...inserts]=orderlySkin(data),head=orderlyCut(body);
 // Preserve the correspondence to the measured continuous donor across
 // the neck cut. These are indices into the exported head surface.
 head.anchors=Object.fromEntries([294,291,164,135,136,237,455,468,496,732,5211,5162,578].map(i=>{
  const local=head.vertices.indexOf(body.vertices[i]);
  if(local<0)throw Error('Missing orderly anchor '+i);
  return [i,local];
 }));
 const parts=[head,...inserts,...orderlyGroom(head),...orderlyFaceHair(head,inserts.slice(0,2))];
 for(const m of parts){
  if(!orderlyColors[m.kind])throw Error('Missing material '+m.kind);
  m.vertices=m.vertices.map(p=>p.map(n=>{
   if(!Number.isFinite(n))throw Error('Invalid vertex '+m.name);
   return +n.toFixed(3);
  }));
 }
 return parts;
}
export function exportOrderly(donor,out){
 if(!out||existsSync(out))throw Error('Choose a fresh portrait folder');
 const data=prepareOrderly(donor),model=orderlyModel(data);
 data.joints=Object.fromEntries(Object.entries(data.joints).filter(([key])=>key.startsWith('face-')));
 portraitViews(data);
 for(const [id,v] of Object.entries(data.views)){
  if(id!=='face-4'){
   v.gaze=[v.sin*31,1638,98];v.ear=[v.sin<0?-78:78,1614,-1];v.jaw=[0,1564,111];
  }
  v.fitNote=['Front with both eyes and the receding hairline.','Right oblique. Check the sideburn, eyelids and ear.',
   'Right profile. Marks use the visible side only.','Check the curl directions at the crown and nape.',
   'Left profile. Check the thin curls above the ear.','Left oblique. Compare the jaw and the far eye.'][Number(id.at(-1))-1];
 }
 exportStudy(orderlyArt,out,data,model,orderlyFinish,'Arrivals orderly · Portrait 03',orderlyHelpers);
 // Keep the eye apex coordinates in the same design units as
 // the corresponding globe centres in the joint download.
 const joints=join(out,'joints.json'),points=JSON.parse(readFileSync(joints));
 for(const point of Object.values(points))if(point.apex)
  point.apex=point.apex.map(x=>+(x*data.meta.height/1743).toFixed(4));
 writeFileSync(joints,JSON.stringify(points,null,2)+'\n');
 portraitControls(out,orderlyColors,orderlyFinish,{center:203});
 const path=join(out,'index.html');
 const html=readFileSync(path,'utf8').replace("if(query.has('hair'))el('hair').checked=true;sync();",
  "el('fine').checked=!query.has('fast');sync();");
 if(!html.includes("!query.has('fast')"))throw Error('Fine sampling control changed');
 writeFileSync(path,html.replace('Loose locks','Facial hair').replace('Curls & strands','Short coils'));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected DONOR NEW_SITE');
 exportOrderly(...process.argv.slice(2));
}
