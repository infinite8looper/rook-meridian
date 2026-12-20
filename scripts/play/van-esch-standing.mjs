import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {rolledEdge,vanWisps,clothDetail} from './van-esch-standing-wrap.mjs';
import {standingPage} from './cast-standing-page.mjs';
import {exportStudy} from './review-cast.mjs';
import {vanArt} from './van-esch-measure.mjs';
import {palette,dependencies} from './van-esch-portrait.mjs';
import {vanFinish} from './van-esch-pigment.mjs';
import {prepareVanStance} from './van-esch-stance.mjs';
import {vanShirtFinish} from './van-esch-shirt-pigment.mjs';
import {vanLowerFinish} from './van-esch-lower-pigment.mjs';
import {prepareHands} from './van-esch-hands-review.mjs';
import {nailSpace,dorsum,bell,fade} from './van-esch-hands.mjs';
import {handsFinish,neckContact,detail,grain,graze} from './van-esch-hands-pigment.mjs';

export const switches={coat:'Field coat',trim:'Scarf & fittings',trousers:'Trousers',boots:'Boots',
 gear:'Pockets & laces',mass:'Hair volume',hair:'Waves & flyaways',beard:'Beard & moustache',brows:'Brows & lashes'};
const report=id=>JSON.parse(readFileSync(join(vanArt,'../van-esch-'+id+'.json')));
function compactMaps(maps){
 return Object.fromEntries(Object.entries(maps).map(([key,m])=>[key,{w:m.w,h:m.h,mean:m.mean,
  rgb:Array.from(m.rgb),distance:Array.from(m.distance)}]));
}
export function standingVan(donor,portrait,stance,shirt,lower,hands){
 const fit=prepareHands(donor,portrait,shirt,lower),prior=report('hands-07');
 for(const [site,expected] of [[stance,prior.inputs.stance],[hands,prior.page]]){
  if(digest(readFileSync(join(site,'index.html')))!==expected)throw Error('Unexpected Van Esch page');
 }
 const {surface,nails,material,parts,coat,data,inputs}=fit;
 if(JSON.stringify(prior.inputs)!==JSON.stringify(inputs)||digest(JSON.stringify(nails))!==prior.geometry.nails||
   digest(JSON.stringify([surface.vertices,surface.triangles]))!==prior.geometry.geometry||
   JSON.stringify(material.audit)!==JSON.stringify(prior.pigment))throw Error('Van Esch hand revision mismatch');
 const {views,original,joints}=prepareVanStance(donor);
 const {model:head,views:photos,joints:features}=JSON.parse(readFileSync(join(portrait,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 const dyes={upper:{maps:compactMaps(fit.upper.maps)},lower:{maps:compactMaps(fit.atlas.maps)},
  hands:{maps:compactMaps(material.maps),chains:material.chains,digits:material.digits}};
 const model=[{...surface,layer:'base',kind:'skin',dyes},...head.slice(1).filter(m=>m.layer!=='scarf'),
  ...nails.map(m=>({...m,layer:'base',group:'nail'}))];
 for(const m of model)if(m.control==='ends')m.control='hair';
 for(const m of coat){
  const shell=m===coat[0]||m.name===coat[0].name+' lining';
  model.push({...m,control:shell?'coat':'trim',parent:shell?undefined:'coat'});
 }
 for(const [i,m] of parts.entries()){
  const main=i<=2||m.name==='Laminated sole'||m.name.startsWith('Lug');
  model.push({...m,control:main?m.layer:'gear',parent:main?undefined:m.layer});
 }
 model.push(...rolledEdge(),...vanWisps());
 for(const m of model){
  if(m.layer!=='base'&&!Object.hasOwn(switches,m.control))throw Error('Missing control for '+m.name);
  if(!m.vertices.every(p=>p.every(Number.isFinite)))throw Error('Invalid mesh '+m.name);
 }
 for(const [id,v] of Object.entries(views)){
  const {camera,center,level,scale,sin,cos,rollSin,rollCos}=original[id];
  data.views[id]={...v,previous:{camera,center,level,scale,sin,cos,rollSin,rollCos},
   fitNote:'Previous cameras restores the first registration. The body stays in its fitted stance.'};
 }
 for(const [id,v] of Object.entries(photos))data.views[id]={...v,collar:[0,1460,11]};
 data.joints={...joints,...features};
 return {model,data};
}
export function vanColors(model){
 const colors={...palette,skin:'#80a7b7',form:'#80a7b7',hand:'#808080',nail:'#808080',
  bronze:'#7d6250',stud:'#684b39',patina:'#261407',glint:'#ccaf91'};
 for(const m of model)colors[m.kind]??='#808080';
 return colors;
}

// Partition the one continuous surface just for rendering. The base
// OBJ retains the shared edges, original arm tags and finger chains.
export function vanDisplay(model){
 const [body,...parts]=model;
 const section=(kind,layer)=>({kind,layer,vertices:body.vertices,triangles:[],eyes:body.eyes});
 const skin=section('skin','base'),hand=section('hand','hands'),form=section('form','base');
 for(const t of body.triangles){
  const head=t.every(i=>body.vertices[i][1]>=1475);
  const wrist=t.every(i=>body.areas[i].endsWith('arm')&&body.vertices[i][1]<893);
  (head?skin:wrist?hand:form).triangles.push(t);
 }
 const empty={...skin,vertices:[],triangles:[]};
 const available=parts.map(m=>{
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of m.vertices)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}
  const box=Array.from({length:8},(_,k)=>lo.map((x,i)=>k&(1<<i)?hi[i]:x));
  return {box,mesh:m.group==='nail'?{...m,layer:'hands'}:m};
 });
 return (enabled,show,w,h,drag=false)=>{
  const visible=enabled('base')?[skin,form,hand]:[empty];
  for(const [index,{mesh:m,box}] of available.entries()){
   const key=m.control||(m.group==='nail'?'base':m.layer);
   if(!enabled(key)||m.parent&&!enabled(m.parent))continue;
   if(drag&&(m.fibre&&index%5&&m.control!=='brows'||m.kind==='thread'))continue;
   const hit=box.map(show);
   if(hit.every(p=>p[0]<0)||hit.every(p=>p[0]>w)||hit.every(p=>p[1]<0)||hit.every(p=>p[1]>h))continue;
   visible.push(m);
  }
  return visible;
 };
}
export function vanStandingFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C,scale,body){
 if(!textured||!sheets.face)return;
 const args=[meshes,pixels,ids,xyz,depth,w,h];
 vanFinish(...args,sheets,views,true,S,C);
 if(meshes.some(m=>m.layer==='coat')){
  neckContact(...args);
  vanShirtFinish(...args,body.dyes.upper);
  clothDetail(...args,sheets.van);
 }
 vanLowerFinish(...args,body.dyes.lower);
 handsFinish(...args,body.dyes.hands);
}
function helpers(){
 // Keep the 07 shade functions together. Their local falloff is scoped
 // separately from the portrait's own fade and strand routines.
 const shading='const {handsFinish,neckContact}=(()=>{\nconst labels=["thumb","index","middle","ring","pinky"];\n'+
  ['const bell='+bell+';', 'const fade='+fade+';',nailSpace,dorsum,detail,grain,graze,handsFinish,neckContact].join('\n')+'\nreturn {handsFinish,neckContact};})();';
 return [...dependencies,vanFinish,vanDisplay,vanShirtFinish,vanLowerFinish,clothDetail,shading];
}
export function exportVanStanding(donor,portrait,stance,shirt,lower,hands,out){
 if(!out||existsSync(out))throw Error('Use a fresh Van Esch directory');
 const {model,data}=standingVan(donor,portrait,stance,shirt,lower,hands);
 exportStudy(vanArt,out,data,model,vanStandingFinish,'Van Esch · Standing 08',helpers());
 const file=join(out,'index.html'),colors=vanColors(model);
 const html=standingPage(readFileSync(file,'utf8'),{colors,switches,display:vanDisplay,finish:vanStandingFinish,
  instructions:'Inspect the scarf, instrument pocket, hands and boots. Hidden clothing reveals the blue construction surface. Previous cameras restores the initial framing.'});
 writeFileSync(file,html);
 return digest(html);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==9)throw Error('Expected DONOR PORTRAIT_03 STANCE_04 SHIRT_05 LOWER_06 HANDS_07 NEW_FOLDER');
 console.log(exportVanStanding(...process.argv.slice(2)));
}
