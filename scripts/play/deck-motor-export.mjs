// Pack the reviewed medic, customs guard and port watch 08 standings for the
// receiving deck, and the porter 08 standing for the hall at Hearth. They walk
// and look about but never speak in these scenes, so
// the painted mouth stays and no oral cavity is added.
import {readStanding} from './medic-standing-render.mjs';
import {medicDisplay,finishMedicStanding} from './medic-standing-material.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {loadGuardStanding} from './guard-standing-audit.mjs';
import {guardStandingFinish} from './guard-standing-finish.mjs';
import {loadStanding} from './port-watch-standing-audit.mjs';
import {watchStandingFinish} from './port-watch-standing.mjs';
import {loadStanding as loadPorter} from './porter-standing-audit.mjs';
import {porterStandingFinish} from './porter-standing.mjs';
import {thicken,sleeves} from './field-motor-export.mjs';

export const deckRoles=['medic','guard','port-watch','porter'];
const linings=new Set(['lining','inside','inner','reverse','underside','liningDrill','foam','pile']);
const metals=new Set(['brass','hardware','tooth','teeth','metal','snap','patina','buckle','slider','track','antenna','zip']);
function group({kind,layer,control}){
 if(kind==='form'||linings.has(kind))return null;
 if(kind==='skin'||kind==='hand')return kind;
 if(layer==='nails'||kind==='nail')return 'nail';
 if(kind==='eye'&&layer==='base')return 'eyes';
 if(kind==='mouth'||kind==='recess')return 'mouth';
 if(layer==='hair')return {brows:'brows',mass:'cap'}[control]||'locks';
 // The runtime carries every cap label with the skull.
 if(layer==='wardrobe')return 'cap-helmet';
 if(layer==='jacket'||layer==='coat')return metals.has(kind)?'hardware':'coat';
 if(layer==='trousers'||layer==='boots')return layer;
 if(layer==='lower')return kind.startsWith('boot')?'boots':'trousers';
}
const covered=(p,q)=>p[q]===65&&p[q+1]===154&&p[q+2]===218;

export function exportDeck(site,emit,role,sample,legs){
 // The sleeves part from the body just above 1150 mm on the Slate three.
 let study,finish,armhole,stride;
 const cut=role==='porter'?1240:1150;
 if(role==='medic'){
  study=readStanding(site);
  study.sheets=readShirtArt(site,['body','rear','face']);
  const display=medicDisplay(study.model);study.display=(...args)=>display(...args,false);
  finish=finishMedicStanding;armhole=162;stride=6;
 }else if(role==='guard'){
  study=loadGuardStanding(site);finish=guardStandingFinish;armhole=182;stride=9;
 }else if(role==='porter'){
  study=loadPorter(site);finish=porterStandingFinish;armhole=152;stride=6;
 }else{
  study=loadStanding(site);finish=watchStandingFinish;armhole=168;stride=4;
 }
 let strand=0;
 const meshes=study.display(()=>true,()=>[1,1],2,2).filter(m=>m.kind==='brow'||!m.fibre||++strand%stride===0)
  .map(m=>m.fibre&&m.kind!=='brow'&&m.kind!=='coil'?thicken(m,9,3,1):m);
 // Only the guard's pass ends with a revision flag. The medic's last
 // argument collects pixel counts, which an atlas has no use for.
 const {parts,pixels:p}=sample(study,meshes,(...args)=>finish(...args.slice(0,role==='guard'?15:14)),group);
 const coats=parts.filter(q=>q.label==='coat').map(q=>q.m);
 const onArm=sleeves(coats.reduce((a,b)=>b.triangles.length>a.triangles.length?b:a),cut);
 for(const {m,label,base} of parts){
  const leg=label==='trousers'?legs(m):null;
  for(let i=0;i<m.triangles.length;i++){
   const t=m.triangles[i],points=t.map(k=>m.vertices[k]);
   const at=t.map((k,j)=>4*(base+(m.strips?3*i+j:k)));
   // The blue construction body never shows under the clothes.
   if((label==='skin'||label==='hand')&&at.some(q=>covered(p,q)))continue;
   if(label==='skin'&&points.some(([x,y])=>y<1395||Math.abs(x)>95&&y<1470))continue;
   const top=Math.max(points[0][1],points[1][1],points[2][1]);
   const middle=[0,1,2].map(k=>(points[0][k]+points[1][k]+points[2][k])/3),x=Math.abs(middle[0]);
   const seam=armhole-14*Math.min(1,Math.max(0,(top-1290)/110));
   const arm=(label==='coat'||label==='hardware')&&(top<cut?onArm(middle)??x>seam:x>seam);
   const name=leg&&top<669?leg(t[0]):arm?(label==='coat'?'sleeve':'sleeve-hardware'):label;
   emit(name,points.flat(),at.flatMap(q=>[p[q],p[q+1],p[q+2]]),label==='locks'?m:undefined,t);
  }
 }
 const joints={};
 for(const [key,j] of Object.entries(study.joints))joints[key]=j.surface??j.pupil??j.rest??j.xyz;
 return {joints};
}
