import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {standingPage} from './cast-standing-page.mjs';
import {exportStudy} from './review-cast.mjs';
import {mairArt} from './mair-measure.mjs';
import {prepareMairStance} from './mair-stance-review.mjs';
import {portraitHelpers} from './mair-portrait.mjs';
import {mairFinish} from './mair-pigment.mjs';
import {mairCoatHelpers,mairCoatFinish} from './mair-coat-pigment.mjs';
import {mairLowerHelpers,mairLowerFinish} from './mair-lower-pigment.mjs';
import {mairHandHelpers,mairHandFinish} from './mair-hand-pigment.mjs';
import {mairWisps,mairStandingFinish} from './mair-standing-portrait.mjs';
import {mairHandsRig,mairHandsFinish} from './mair-hand-render.mjs';

export const switches={coat:'Cardigan & shirt',apron:'Apron & harness',tools:'Bib pocket & tools',
 trousers:'Trousers',boots:'Boots',mass:'Hair volume',hair:'Waves & flyaways',brows:'Brows & lashes',jewellery:'Hoops'};
const hash=value=>digest(JSON.stringify(value));
const proof=id=>JSON.parse(readFileSync(join(mairArt,'../mair-'+id+'.json')));

// Keep the shared edges, joint chains and original arm tags in one mesh
// in the export. Recreate the three compact material groups of 07 only
// when drawing. This function also runs in the standalone viewer.
export function mairDisplay(model){
 const [body,...parts]=model,{vertices,areas}=body;
 const groups={hand:[],skin:[],form:[]};
 for(const t of body.triangles){
  const k=t.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<1000)?'hand':
   t.some(i=>vertices[i][1]>1340)?'skin':'form';
  groups[k].push(t);
 }
 const base=Object.entries(groups).map(([kind,faces])=>{
  const index=new Map(),points=[];
  const get=i=>{
   if(!index.has(i))index.set(i,points.push(vertices[i])-1);
   return index.get(i);
  };
  const m={kind,layer:'base',name:'Mair · '+kind,vertices:points,triangles:faces.map(t=>t.map(get))};
  if(kind==='hand')m.axes=body.axes;
  return m;
 });
 function key({layer,kind,control}){
  if(layer==='lower')return kind.startsWith('boot')?'boots':'trousers';
  if(layer==='apron'){
   if(kind.startsWith('gear'))return 'tools';
   if(['buffLinen','brownHorn','wool'].includes(kind))return 'coat';
  }
  return control==='ends'?'hair':control||layer;
 }
 const available=parts.map(part=>{
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of part.vertices)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}
  const box=Array.from({length:8},(_,k)=>lo.map((x,i)=>k&(1<<i)?hi[i]:x));
  return {box,control:key(part),mesh:part.kind==='mairNail'?{...part,layer:'nails'}:part};
 });
 return (enabled,show,w,h,drag=false)=>{
  const visible=enabled('base')?[...base]:[];
  for(const [i,{box,control,mesh}] of available.entries()){
   if(!enabled(control)||control==='tools'&&!enabled('apron'))continue;
   if(drag&&mesh.fibre&&control==='hair'&&i%5)continue;
   const hit=box.map(show);
   if(hit.every(p=>p[0]<0)||hit.every(p=>p[0]>w)||hit.every(p=>p[1]<0)||hit.every(p=>p[1]>h))continue;
   visible.push(mesh);
  }
  return visible;
 };
}

export const mairStandingHelpers=[...new Set([...portraitHelpers,mairFinish,...mairCoatHelpers,mairCoatFinish,
 ...mairLowerHelpers,mairLowerFinish,...mairHandHelpers,mairHandFinish,mairHandsFinish,mairDisplay])];

export function prepareMairStanding(donor,portrait,stance,shirt,lower){
 const fit=prepareMairStance(donor),rig=mairHandsRig(fit,portrait,stance);
 const previous=proof('lower-06');
 for(const [site,page] of [[shirt,rig.base.shirt],[lower,previous.page]]){
  if(digest(readFileSync(join(site,'index.html')))!==page)throw Error('Unexpected Mair garment revision');
 }
 if(rig.base.lower!==previous.mesh)throw Error('Unexpected Mair lower mesh');
 const body={...fit.skin,kind:'form',layer:'base',axes:rig.model[0].axes};
 const model=[body,...rig.model.slice(3).map(m=>m.layer==='nails'?{...m,layer:'base'}:m)];
 const displayed=mairDisplay(model)(key=>key==='base'||Object.hasOwn(switches,key),()=>[1,1],2,2);
 if(hash(displayed)!==hash(rig.model))throw Error('Mair display differs from 07');
 model.push(...mairWisps(body));
 const views={};
 for(const [id,v] of Object.entries(fit.views)){
  const {camera,center,level,scale,sin,cos,rollSin,rollCos}=fit.original[id];
  views[id]={...v,previous:{camera,center,level,scale,sin,cos,rollSin,rollCos},
   fitNote:'Previous cameras restores the original framing. The fitted stance stays fixed.'};
 }
 const {views:photos,model:head}=JSON.parse(readFileSync(join(portrait,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 const details=hash(head.slice(1));
 if(hash(model.slice(1,head.length))!==details)throw Error('Changed Mair portrait details');
 body.review={...rig.base,details,lowerPage:previous.page};
 for(const [id,v] of Object.entries(photos))views[id]={...v,collar:[0,1442,65]};
 return {model,data:{...fit.data,views,joints:fit.joints},colors:rig.colors,base:rig.base};
}

export function writeMairStanding({model,data,colors},out){
 if(!out||existsSync(out))throw Error('Use a fresh Mair directory');
 exportStudy(mairArt,out,data,model,mairStandingFinish,'Mair Bell · Standing 08',mairStandingHelpers);
 const file=join(out,'index.html');
 const html=standingPage(readFileSync(file,'utf8'),{colors,switches,display:mairDisplay,finish:mairStandingFinish,
  instructions:'Inspect the knit, apron tools, hands and boots. Removing garments reveals the blue construction surface. Previous cameras restores the original framing.'});
 writeFileSync(file,html);
 return digest(html);
}
export function exportMairStanding(donor,portrait,stance,shirt,lower,hands,out){
 if(!out||existsSync(out))throw Error('Use a fresh Mair directory');
 const prior=proof('hands-07'),study=prepareMairStanding(donor,portrait,stance,shirt,lower);
 if(digest(readFileSync(join(hands,'index.html')))!==prior.page||hash(prior.base)!==hash(study.base))
  throw Error('Unexpected Mair hands revision');
 study.model[0].review.handsPage=prior.page;
 return writeMairStanding(study,out);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==9)throw Error('Expected DONOR PORTRAIT_03 STANCE_04 SHIRT_05 LOWER_06 HANDS_07 NEW_FOLDER');
 console.log(exportMairStanding(...process.argv.slice(2)));
}
