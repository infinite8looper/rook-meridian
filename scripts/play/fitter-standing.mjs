import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {standingPage} from './cast-standing-page.mjs';
import {exportStudy} from './review-cast.mjs';
import {fitterArt} from './fitter-measure.mjs';
import {prepareFitterStance} from './fitter-stance-review.mjs';
import {portraitHelpers} from './fitter-portrait.mjs';
import {fitterFinish} from './fitter-pigment.mjs';
import {fitterDrillHelpers,fitterDrillFinish} from './fitter-shirt-pigment.mjs';
import {fitterLowerHelpers,fitterLowerFinish} from './fitter-lower-pigment.mjs';
import {fitterHandHelpers,fitterHandFinish} from './fitter-hand-pigment.mjs';
import {fitterHandsRig,fitterHandsFinish} from './fitter-hand-render.mjs';

import {fitterRefit} from './fitter-standing-collar.mjs';
import {fitterStandingFinish} from './fitter-standing-finish.mjs';
import {fitterClothAudit} from './fitter-shirt-audit.mjs';
import {fitterHandContact} from './fitter-hand-audit.mjs';

export const switches={coat:'Upper coveralls',hardware:'Zips, snaps & laces',trousers:'Trousers',rag:'Pocket rag',
 boots:'Boots',pattern:'08 collar & finish',mass:'Hair volume',hair:'Waves & flyaways',brows:'Brows & lashes'};
const hash=value=>digest(JSON.stringify(value));
const proof=id=>JSON.parse(readFileSync(join(fitterArt,'../fitter-'+id+'.json')));

// Keep the shared edges, joint chains and original arm tags in one mesh
// in the export. Recreate the three compact material groups of 07 only
// when drawing. This function also runs in the standalone viewer.
export function fitterDisplay(model){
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
  const m={kind,layer:'base',name:'Fitter · '+kind,vertices:points,triangles:faces.map(t=>t.map(get))};
  if(kind==='hand')m.axes=body.axes;
  return m;
 });
 function key({layer,kind,control}){
  if(layer==='lower'){
   if(kind==='wiping'||kind==='clothHem')return 'rag';
   if(kind==='bootBrass'||kind==='bootLace')return 'hardware';
   return kind.startsWith('boot')?'boots':'trousers';
  }
  if(layer==='coat'&&['antique','tooth','steel'].includes(kind))return 'hardware';
  return control==='ends'?'hair':control||layer;
 }
 const available=parts.map(part=>{
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of (part.earlier?[...part.vertices,...part.earlier]:part.vertices))for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}
  const box=Array.from({length:8},(_,k)=>lo.map((x,i)=>k&(1<<i)?hi[i]:x));
  return {box,control:key(part),mesh:part.kind==='fitterNail'?{...part,layer:'nails'}:part};
 });
 return (enabled,show,w,h,drag=false)=>{
  const visible=enabled('base')?[...base]:[];
  for(const [i,{box,control,mesh}] of available.entries()){
   if(!enabled(control)||control==='hardware'&&!enabled(mesh.layer==='lower'?'boots':'coat')||
      control==='rag'&&!enabled('trousers'))continue;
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

export const fitterStandingHelpers=[...new Set([...portraitHelpers,fitterFinish,...fitterDrillHelpers,fitterDrillFinish,
 ...fitterLowerHelpers,fitterLowerFinish,...fitterHandHelpers,fitterHandFinish,fitterHandsFinish,fitterDisplay])];

export function prepareFitterStanding(donor,portrait,stance,shirt,lower){
 const fit=prepareFitterStance(donor),rig=fitterHandsRig(fit,portrait,stance);
 const previous=proof('lower-06');
 for(const [site,page] of [[shirt,rig.base.shirt],[lower,previous.page]]){
  if(digest(readFileSync(join(site,'index.html')))!==page)throw Error('Unexpected Fitter garment revision');
 }
 if(rig.base.lower!==previous.mesh)throw Error('Unexpected Fitter lower mesh');
 const body={...fit.skin,kind:'form',layer:'base',axes:rig.model[0].axes};
 const model=[body,...fitterRefit(rig.model.slice(3)).map(m=>m.layer==='nails'?{...m,layer:'base'}:m)];
 const displayed=fitterDisplay(model)(key=>key==='base'||key!=='pattern'&&Object.hasOwn(switches,key),()=>[1,1],2,2);
 if(hash(displayed)!==hash(rig.model))throw Error('Fitter display differs from 07');
 const views={};
 for(const [id,v] of Object.entries(fit.views)){
  const {camera,center,level,scale,sin,cos,rollSin,rollCos}=fit.original[id];
  views[id]={...v,previous:{camera,center,level,scale,sin,cos,rollSin,rollCos},
   fitNote:'Previous cameras restores the original framing. The fitted stance stays fixed.'};
 }
 const {views:photos,model:head}=JSON.parse(readFileSync(join(portrait,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 const details=hash(head.slice(1));
 if(hash(model.slice(1,head.length))!==details)throw Error('Changed Fitter portrait details');
 const upper=model.filter(m=>m.layer==='coat'&&m.kind!=='innerDrill');
 const clearance=fitterClothAudit(fit.skin,upper);
 const contact=fitterHandContact(fit,{...rig,upper,turns:[]});
 const changed=upper.filter(m=>m.earlier);
 const bounds=(parts,k,which)=>{
  let a=which==='max'?-Infinity:Infinity;
  for(const m of parts)for(const p of m.vertices)a=Math[which](a,p[k]);
  return a;
 };
 const crown=bounds(changed,1,'max'),base=bounds(changed,1,'min');
 const hair=bounds(head.slice(1),1,'min'),legs=bounds(rig.lower,1,'max');
 if(clearance.body||clearance.self||clearance.detached.length||contact.crossings||hair<=crown||base<=legs)
  throw Error('Standing collision '+JSON.stringify({clearance,contact,hair,crown,base,legs}));
 body.review={...rig.base,details,lowerPage:previous.page,
  refit:{mesh:hash(upper),pieces:changed.length,clearance,contact,limits:{legs,base,crown,hair}}};
 for(const [id,v] of Object.entries(photos))views[id]={...v,collar:[0,1442,65]};
 return {model,data:{...fit.data,views,joints:fit.joints},colors:rig.colors,base:rig.base};
}

export function writeFitterStanding({model,data,colors},out){
 if(!out||existsSync(out))throw Error('Use a fresh Fitter directory');
 exportStudy(fitterArt,out,data,model,fitterStandingFinish,'Motor pool fitter · Standing 08',fitterStandingHelpers);
 const file=join(out,'index.html');
 const html=standingPage(readFileSync(file,'utf8'),{colors,switches,display:fitterDisplay,finish:fitterStandingFinish,
  instructions:'Switch off 08 collar & finish for the previous pattern and materials. Removing garments reveals the blue construction surface. Previous cameras restores the original framing.'});
 const call='n*scale*v.scale,model[0])';
 if(!html.includes(call))throw Error('Missing standing finish');
 const final=html.replace(call,"n*scale*v.scale,model[0],enabled('pattern'))");
 writeFileSync(file,final);
 return digest(final);
}
export function exportFitterStanding(donor,portrait,stance,shirt,lower,hands,out){
 if(!out||existsSync(out))throw Error('Use a fresh Fitter directory');
 const prior=proof('hands-07'),study=prepareFitterStanding(donor,portrait,stance,shirt,lower);
 if(digest(readFileSync(join(hands,'index.html')))!==prior.page||hash(prior.base)!==hash(study.base))
  throw Error('Unexpected Fitter hands revision');
 study.model[0].review.handsPage=prior.page;
 return writeFitterStanding(study,out);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==9)throw Error('Expected DONOR PORTRAIT_03 STANCE_04 SHIRT_05 LOWER_06 HANDS_07 NEW_FOLDER');
 console.log(exportFitterStanding(...process.argv.slice(2)));
}
