import {refineAssembly,dressedDetail} from './clerk-standing-detail.mjs';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {patternRow} from './cast-pattern.mjs';
import {clothRows,legAxis} from './clerk-lower.mjs';
import {sleeves,hem,collar,cuff,armCentre,channel,frontRows,backRows} from './clerk-shirt.mjs';
import {standingPage} from './cast-standing-page.mjs';
import {exportStudy} from './review-cast.mjs';
import {clerkArt} from './clerk-measure.mjs';
import {palette,helpers as dependencies} from './clerk-portrait.mjs';
import {clerkFinish} from './clerk-pigment.mjs';
import {prepareClerkStance} from './clerk-stance.mjs';
import {clerkCloth} from './clerk-shirt-pigment.mjs';
import {lowerFinish} from './clerk-lower-pigment.mjs';
import {prepareHands} from './clerk-hands-review.mjs';
import {handFrameSource} from './clerk-hands.mjs';
import {handsFinish,neckContact,handPigmentSource} from './clerk-hands-pigment.mjs';

export const switches={coat:'Jacket',trim:'Yoke, pockets & zip',trousers:'Trousers',boots:'Boots',
 gear:'Pockets & laces',mass:'Hair volume',hair:'Close curls',ends:'Stubble',brows:'Brows'};
const report=id=>JSON.parse(readFileSync(join(clerkArt,'../clerk-'+id+'.json')));
// Both fabric shaders stop reading a registered patch after five pixels
// of padding. Keep two more pixels for bilinear taps and omit the rest.
export function packPanel(map){
 const {w,h,rgb,distance}=map,runs=[];
 for(let i=0;i<w*h;){
  if(distance[i]>7){i++;continue}
  const start=i++;
  while(i<w*h&&distance[i]<=7)i++;
  runs.push([start,Array.from(rgb.subarray(start*3,i*3)),Array.from(distance.subarray(start,i))]);
 }
 return {w,h,runs};
}
export function unpackPanel({w,h,runs}){
 const rgb=new Uint8Array(3*w*h),distance=new Uint16Array(w*h).fill(65535);
 for(const [i,ink,mask] of runs){
  rgb.set(ink,i*3);
  distance.set(mask,i);
 }
 return {w,h,rgb,distance};
}
function compactMaps(maps){
 return Object.fromEntries(Object.entries(maps).map(([key,m])=>[key,{w:m.w,h:m.h,mean:m.mean,
  v:m.v,x:m.x,y:m.y,rgb:Array.from(m.rgb),distance:Array.from(m.distance)}]));
}
function unpackDyes(dyes){
 const {upper,lower}=dyes;
 return {
  upper:{colors:upper.colors,patches:upper.patches.map(p=>({...p,map:unpackPanel(p.map)}))},
  lower:{maps:lower.maps,zones:lower.zones.map(p=>({...p,mask:unpackPanel(p.mask)}))}
 };
}
export function standingClerk(donor,portrait,stance,shirt,lower,hands){
 const fit=prepareHands(donor,portrait,shirt,lower),prior=report('hands-07');
 for(const [site,expected] of [[stance,prior.inputs.stance],[hands,prior.page]]){
  if(digest(readFileSync(join(site,'index.html')))!==expected)throw Error('Unexpected Motor pool clerk page');
 }
 const {surface,nails,material,parts,coat,data,inputs}=fit;
 if(JSON.stringify(prior.inputs)!==JSON.stringify(inputs)||digest(JSON.stringify(nails))!==prior.geometry.nails||
   digest(JSON.stringify([surface.vertices,surface.triangles]))!==prior.geometry.geometry||
   JSON.stringify(material.audit)!==JSON.stringify(prior.pigment))throw Error('Motor pool clerk hand revision mismatch');
 const {views,original,joints}=prepareClerkStance(donor);
 const {model:head,views:photos,joints:features}=JSON.parse(readFileSync(join(portrait,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 const dyes={
  upper:{colors:compactMaps(fit.upper.colors),patches:fit.upper.patches.map(p=>({...p,map:packPanel(p.map)}))},
  lower:{maps:compactMaps(fit.atlas.maps),zones:fit.atlas.zones.map(p=>({...p,mask:packPanel(p.mask)}))},
  hands:{maps:compactMaps(material.maps),chains:material.chains,digits:material.digits}};
 const model=[{...surface,layer:'base',kind:'skin',dyes},...head.slice(1),
  ...nails.map(m=>({...m,layer:'base',group:'nail'}))];
 for(const m of coat){
  const shell=m===coat[0]||m.name==='Lining';
  model.push({...m,control:shell?'coat':'trim',parent:shell?undefined:'coat'});
 }
 for(const [i,m] of parts.entries()){
  const main=i<5||m.kind==='lug'||m.name.endsWith(' lug lining')||m.name.endsWith(' block lining')||
   parts.slice(0,3).some(v=>m.name===v.name+' lining');
  model.push({...m,control:main?m.layer:'gear',parent:main?undefined:m.layer});
 }
 refineAssembly(model);
 for(const m of model){
  if(m.layer!=='base'&&!Object.hasOwn(switches,m.control))throw Error('Missing control for '+m.name);
  if(!m.vertices.every(p=>p.every(Number.isFinite)))throw Error('Invalid mesh '+m.name);
 }
 for(const [id,v] of Object.entries(views)){
  const {camera,center,level,scale,sin,cos,rollSin,rollCos}=original[id];
  data.views[id]={...v,previous:{camera,center,level,scale,sin,cos,rollSin,rollCos},
   fitNote:'Previous cameras restores the first registration. The body stays in its fitted stance.'};
 }
 for(const [id,v] of Object.entries(photos))data.views[id]={...v,collar:[0,1489,43]};
 data.joints={...joints,...features};
 return {model,data};
}
export function clerkColors(model){
 const colors={...palette,form:'#4498d8',hand:'#808080',nail:'#808080'};
 for(const m of model)colors[m.kind]??='#808080';
 return colors;
}

// Partition the one continuous surface just for rendering. The base
// OBJ retains the shared edges, original arm tags and finger chains.
export function clerkDisplay(model){
 const [body,...parts]=model;
 const section=(kind,layer)=>({kind,layer,vertices:body.vertices,triangles:[],eyes:body.eyes});
 const skin=section('skin','base'),hand=section('hand','hands'),form=section('form','base');
 for(const t of body.triangles){
  const head=t.every(i=>body.vertices[i][1]>1430&&Math.abs(body.vertices[i][0])<115);
  const wrist=t.every(i=>body.areas[i].endsWith('arm')&&body.vertices[i][1]<928);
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
export function clerkStandingFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C,scale,body){
 if(!textured||!sheets.face)return;
 const args=[meshes,pixels,ids,xyz,depth,w,h];
 clerkFinish(...args,sheets,views,true,S,C);
 const dyes=sheets.clerkDyes??=unpackDyes(body.dyes);
 if(meshes.some(m=>m.layer==='coat')){
  neckContact(...args);
  clerkCloth(...args,dyes.upper);
 }
 lowerFinish(...args,dyes.lower);
 handsFinish(...args,body.dyes.hands);
 dressedDetail(...args);
}
function helpers(){
 // Scope projection and coordinate helpers to this viewer. The original
 // material functions are also used by the independent offline checks.
 const shading=['const {clerkCloth,lowerFinish,handsFinish,neckContact,dressedDetail}=(()=>{',
  'const g=clerkBell,s=clerkEase,ramp=s,bell=g,range=8000;',
  'const sleeves='+JSON.stringify(sleeves)+';',
  'const cuff='+cuff+',hem='+hem+',collar='+collar+';',
  'const clothRows='+JSON.stringify(clothRows)+',frontRows='+JSON.stringify(frontRows)+',backRows='+JSON.stringify(backRows)+';',
  project,patternRow,armCentre,channel,legAxis,clerkCloth,lowerFinish,handFrameSource(),handPigmentSource(),dressedDetail,
  'return {clerkCloth,lowerFinish,handsFinish,neckContact,dressedDetail};})();'].join('\n');
 return [...dependencies,clerkFinish,clerkDisplay,unpackPanel,unpackDyes,shading];
}
export function exportClerkStanding(donor,portrait,stance,shirt,lower,hands,out){
 if(!out||existsSync(out))throw Error('Use a fresh Motor pool clerk directory');
 const {model,data}=standingClerk(donor,portrait,stance,shirt,lower,hands);
 exportStudy(clerkArt,out,data,model,clerkStandingFinish,'Motor pool clerk · Standing 08',helpers());
 const file=join(out,'index.html'),colors=clerkColors(model);
 const html=standingPage(readFileSync(file,'utf8'),{colors,switches,display:clerkDisplay,finish:clerkStandingFinish,
  instructions:'Inspect the cream collar, chest flaps, fingertips and ankle boots. Hidden clothing reveals the blue construction surface. Use Previous cameras to restore the initial framing.'});
 writeFileSync(file,html);
 return digest(html);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==9)throw Error('Expected DONOR PORTRAIT_03 STANCE_04 SHIRT_05 LOWER_06 HANDS_07 NEW_FOLDER');
 console.log(exportClerkStanding(...process.argv.slice(2)));
}
