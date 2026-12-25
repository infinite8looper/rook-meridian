import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {standingPage} from './cast-standing-page.mjs';
import {exportStudy} from './review-cast.mjs';
import {guardArt} from './guard-measure.mjs';
import {prepareGuardStance} from './guard-stance-review.mjs';
import {portraitHelpers} from './guard-portrait.mjs';
import {guardFinish} from './guard-pigment.mjs';
import {guardUniformHelpers,guardUniformFinish} from './guard-shirt-pigment.mjs';
import {guardLowerHelpers,guardLowerFinish} from './guard-lower-pigment.mjs';
import {guardHandHelpers,guardHandFinish} from './guard-hand-pigment.mjs';
import {guardHandsRig,guardHandsFinish} from './guard-hand-render.mjs';

import {guardRefit} from './guard-standing-harness.mjs';
import {guardStandingFinish} from './guard-standing-finish.mjs';
import {guardClothAudit,guardStrapFit} from './guard-shirt-audit.mjs';
import {guardHandContact} from './guard-hand-audit.mjs';

export const switches={coat:'Station jacket',hardware:'Zip, metal & laces',trousers:'Trousers',helmet:'Helmet',
 boots:'Boots',pattern:'08 harness & finish',mass:'Hair volume',hair:'Curls',brows:'Stubble, brows & lashes'};
const hash=value=>digest(JSON.stringify(value));
const proof=id=>JSON.parse(readFileSync(join(guardArt,'../guard-'+id+'.json')));

// Keep the shared edges, joint chains and original arm tags in one mesh
// in the export. Recreate the three compact material groups of 07 only
// when drawing. This function also runs in the standalone viewer.
export function guardDisplay(model){
 const [body,...parts]=model,{vertices,areas}=body;
 const groups={hand:[],skin:[],form:[]};
 for(const t of body.triangles){
  const k=t.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<967)?'hand':
   t.some(i=>vertices[i][1]>1320)?'skin':'form';
  groups[k].push(t);
 }
 const base=Object.entries(groups).map(([kind,faces])=>{
  const index=new Map(),points=[];
  const get=i=>{
   if(!index.has(i))index.set(i,points.push(vertices[i])-1);
   return index.get(i);
  };
  const m={kind,layer:'base',name:'Guard · '+kind,vertices:points,triangles:faces.map(t=>t.map(get))};
  if(kind==='hand')m.axes=body.axes;
  return m;
 });
 function key({layer,kind,control}){
  if(layer==='lower'){
   if(kind==='bootBrass'||kind==='bootLace')return 'hardware';
   return kind.startsWith('boot')?'boots':'trousers';
  }
  if(layer==='coat'&&['brass','tooth','hardware'].includes(kind))return 'hardware';
  return layer==='wardrobe'?'helmet':control||layer;
 }
 const available=parts.map(part=>{
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of (part.earlier?[...part.vertices,...part.earlier]:part.vertices))for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}
  const box=Array.from({length:8},(_,k)=>lo.map((x,i)=>k&(1<<i)?hi[i]:x));
  return {box,control:key(part),mesh:part.kind==='guardNail'?{...part,layer:'nails'}:part};
 });
 return (enabled,show,w,h,drag=false)=>{
  const visible=enabled('base')?[...base]:[];
  for(const [i,{box,control,mesh}] of available.entries()){
   if(!enabled(control)||control==='hardware'&&!enabled(mesh.layer==='lower'?'boots':'coat'))continue;
   if(drag&&mesh.fibre&&control==='hair'&&i%5)continue;
   const hit=box.map(show);
   if(hit.every(p=>p[0]<0)||hit.every(p=>p[0]>w)||hit.every(p=>p[1]<0)||hit.every(p=>p[1]>h))continue;
   if(mesh.earlier&&!enabled('pattern')){
    const {earlier,...original}=mesh;
    visible.push({...original,vertices:earlier});
   }else visible.push(mesh);
  }
  return visible;
 };
}

export const guardStandingHelpers=[...new Set([...portraitHelpers,guardFinish,...guardUniformHelpers,guardUniformFinish,
 ...guardLowerHelpers,guardLowerFinish,...guardHandHelpers,guardHandFinish,guardHandsFinish,guardDisplay])];

export function prepareGuardStanding(donor,portrait,stance,shirt,lower){
 const fit=prepareGuardStance(donor),rig=guardHandsRig(fit,portrait,stance);
 const previous=proof('lower-06');
 for(const [site,page] of [[shirt,rig.base.shirt],[lower,previous.page]]){
  if(digest(readFileSync(join(site,'index.html')))!==page)throw Error('Unexpected Guard garment revision');
 }
 if(rig.base.lower!==previous.mesh)throw Error('Unexpected Guard lower mesh');
 const body={...fit.skin,kind:'form',layer:'base',axes:rig.model[0].axes};
 const model=[body,...guardRefit(rig.model.slice(3)).map(m=>m.layer==='nails'?{...m,layer:'base'}:m)];
 const displayed=guardDisplay(model)(key=>key==='base'||key!=='pattern'&&Object.hasOwn(switches,key),()=>[1,1],2,2);
 if(hash(displayed)!==hash(rig.model))throw Error('Guard display differs from 07');
 const views={};
 for(const [id,v] of Object.entries(fit.views)){
  const {camera,center,level,scale,sin,cos,rollSin,rollCos}=fit.original[id];
  views[id]={...v,previous:{camera,center,level,scale,sin,cos,rollSin,rollCos},
   fitNote:'Previous cameras restores the original framing. The fitted stance stays fixed.'};
 }
 const {views:photos,model:head}=JSON.parse(readFileSync(join(portrait,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 const details=hash(head.slice(1));
 if(hash(model.slice(1,head.length))!==details)throw Error('Changed Guard portrait details');
 const upper=model.filter(m=>m.layer==='coat'&&!m.name.endsWith(' wrist return'));
 const clearance=guardClothAudit(fit.skin,upper);
 const contact=guardHandContact(fit,{...rig,upper});
 const changed=upper.filter(m=>m.earlier);
 const bounds=(parts,k,which)=>{
  let a=which==='max'?-Infinity:Infinity;
  for(const m of parts)for(const [i,p] of m.vertices.entries()){
   if(m.earlier&&p.every((x,k)=>x===m.earlier[i][k]))continue;
   a=Math[which](a,p[k]);
  }
  return a;
 };
 const crown=bounds(changed,1,'max'),base=bounds(changed,1,'min');
 const hair=bounds(head.slice(1),1,'min'),legs=bounds(rig.lower,1,'max');
 if(clearance.body||clearance.self||clearance.detached.length||contact.crossings||hair<=crown||base<=legs)
  throw Error('Standing collision '+JSON.stringify({clearance,contact,hair,crown,base,legs}));
 body.review={...rig.base,details,lowerPage:previous.page,
  refit:{mesh:hash(upper),pieces:changed.length,straps:guardStrapFit(upper),clearance,contact,limits:{legs,base,crown,hair}}};
 for(const [id,v] of Object.entries(photos))views[id]={...v,collar:[0,1461,53]};
 return {model,data:{...fit.data,views,joints:fit.joints},colors:rig.colors,base:rig.base};
}

export function writeGuardStanding({model,data,colors},out){
 if(!out||existsSync(out))throw Error('Use a fresh Guard directory');
 exportStudy(guardArt,out,data,model,guardStandingFinish,'Station guard · Standing 08',guardStandingHelpers);
 const file=join(out,'index.html');
 const html=standingPage(readFileSync(file,'utf8'),{colors,switches,display:guardDisplay,finish:guardStandingFinish,
  instructions:'Switch off 08 harness & finish for the previous pattern and materials. Removing garments reveals the blue construction surface. Previous cameras restores the original framing.'});
 const call='n*scale*v.scale,model[0])';
 if(!html.includes(call))throw Error('Missing standing finish');
 const final=html.replace(call,"n*scale*v.scale,model[0],enabled('pattern'))");
 writeFileSync(file,final);
 return digest(final);
}
export function exportGuardStanding(donor,portrait,stance,shirt,lower,hands,out){
 if(!out||existsSync(out))throw Error('Use a fresh Guard directory');
 const prior=proof('hands-07'),study=prepareGuardStanding(donor,portrait,stance,shirt,lower);
 if(digest(readFileSync(join(hands,'index.html')))!==prior.page||hash(prior.base)!==hash(study.base))
  throw Error('Unexpected Guard hands revision');
 study.model[0].review.handsPage=prior.page;
 return writeGuardStanding(study,out);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==9)throw Error('Expected DONOR PORTRAIT_03 STANCE_04 SHIRT_05 LOWER_06 HANDS_07 NEW_FOLDER');
 console.log(exportGuardStanding(...process.argv.slice(2)));
}
