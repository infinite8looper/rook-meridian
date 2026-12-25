import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {digest} from './reference-set.mjs';
import {exportStudy} from './review-cast.mjs';
import {standingPage} from './cast-standing-page.mjs';
import {patientArt} from './patient-measure.mjs';
import {patientColors} from './patient-material.mjs';
import {preparePatientStance} from './patient-stance.mjs';
import {handBase} from './patient-hand-review.mjs';
import {patientNails} from './patient-nails.mjs';
import {patientStand} from './patient-standing-collar.mjs';
import {patientDisplay,standingHelpers,finishPatientStanding} from './patient-standing-material.mjs';

export const switches={coat:'Coat',shirt:'Inner shirt',trousers:'Trousers',boots:'Boots',nails:'Nails',
 mass:'Hair volume',hair:'Waves',brows:'Brows',ends:'Beard & moustache'};
export const previous=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/patient-hands-07.json',import.meta.url)));

export function assemblePatient(fit,portrait){
 const {head,upper,lower,base}=handBase(fit,portrait);
 const nails=patientNails(fit.skin);
 if(JSON.stringify(base)!==JSON.stringify(previous.base)||digest(JSON.stringify(nails))!==previous.checks.geometry)
  throw Error('Patient 07 changed');
 // handBase checks the exact 1460 mm cut against the archived portrait.
 // Preserve the full continuous surface and distinguish its two draw groups.
 const {areas,...body}=fit.skin;
 body.handFaces=[];
 for(const [i,t] of body.triangles.entries())
  if(t.every(j=>areas[j].endsWith('arm')&&body.vertices[j][1]<923))body.handFaces.push(i);
 const model=[body,...head.slice(1),...upper,...patientStand(body),...lower,...nails];
 const colors={...patientColors,lining:'#808080',reverse:'#808080',nail:'#979797',hand:'#979797'};
 for(const m of model){
  const control=m.control||m.layer;
  if(control!=='base'&&!Object.hasOwn(switches,control))throw Error('Unknown layer '+control);
  colors[m.kind]??='#808080';
 }
 const views={...fit.data.views,...fit.views};
 for(const [id,v] of Object.entries(views)){
  if(Object.hasOwn(fit.original,id)){
   const {camera,center,sin,cos,level,scale,rollCos,rollSin}=fit.original[id];
   views[id]={...v,previous:{camera,center,sin,cos,level,scale,rollCos,rollSin},
    fitNote:'Previous cameras restores the original registration. The patient keeps one fixed stance in both.'};
  }else{
   views[id]={...v,collar:[0,1447,28]};
   if(id==='face-3'||id==='face-5')views[id].picks=Object.values(fit.data.joints).map(j=>j.marks?.[id]).filter(Boolean);
  }
 }
 return {data:{...fit.data,joints:fit.joints,views},model,colors};
}

export function exportPatientStanding(donor,portrait,out){
 if(!out||existsSync(out))throw Error('Choose a fresh standing folder');
 const {data,model,colors}=assemblePatient(preparePatientStance(donor),portrait);
 exportStudy(patientArt,out,data,model,finishPatientStanding,'Patient · Standing 08',standingHelpers);
 const path=join(out,'index.html');
 writeFileSync(path,standingPage(readFileSync(path,'utf8'),{colors,switches,display:patientDisplay,finish:finishPatientStanding,
  instructions:'Covered surfaces stay blue. Inspect the folded neckline in a portrait with Neck &amp; collar, or use the left and right hand frames to check wrist shading and nails.'}));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==5)throw Error('Expected DONOR PATIENT_03 NEW_SITE');
 exportPatientStanding(...process.argv.slice(2));
}
