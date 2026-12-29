import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {verifyFatherGarment} from './father-garment-archive.mjs';
import {project} from './reference-tailor.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {fatherArt} from './father-measure.mjs';
import {fatherColors,fatherFinish} from './father-portrait.mjs';
import {fatherTailoring} from './father-tailoring.mjs';
import {fatherShirtColors,fatherShirtFinish} from './father-shirt-pigment.mjs';
import {fatherDenim} from './father-jean-detail.mjs';
import {denimColors,fatherDenimFinish} from './father-denim-pigment.mjs';
import {fatherBoots} from './father-boots.mjs';
import {fatherBootColors,fatherBootFinish} from './father-boot-pigment.mjs';
import {fatherNails} from './father-nails.mjs';
import {fatherHandColors,fatherHandFinish,registerFatherHands} from './father-hand-pigment.mjs';
import {fatherCollarBase,fatherCollar} from './father-collar.mjs';

const archive=id=>JSON.parse(readFileSync(join(fatherArt,'../father-'+id+'.json')));
const hash=p=>digest(JSON.stringify(p));
const round=v=>+v.toFixed(3);

// Preserve each 04 triangle once. Only remap the vertex indices for
// independent material assignments and height-restricted review crops.
function subset(mesh,triangles){
 const ids=new Map(),vertices=[];
 function add(i){
  if(!ids.has(i))ids.set(i,vertices.push(mesh.vertices[i])-1);
  return ids.get(i);
 }
 return {...mesh,vertices,triangles:triangles.map(t=>t.map(add))};
}
function regions({vertices,areas,triangles}){
 const groups={blue:[],hand:[],neck:[],skin:[]};
 for(const t of triangles){
  const kind=t.every(i=>vertices[i][1]>=1465)?'skin':
   t.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<900)?'hand':
   t.some(i=>vertices[i][1]>1340)?'neck':'blue';
  groups[kind].push(t);
 }
 return Object.entries(groups).map(([kind,t])=>subset({vertices,kind,layer:'base',name:'Father '+kind},t));
}

export function fatherHandsRig(fit,portrait){
 const lower06=archive('lower-06'),shirt05=archive('shirt-05'),stance04=archive('stance-04');
 const page=readFileSync(join(portrait,'index.html'),'utf8');
 if(digest(page)!==archive('portrait-03').page||digest(page)!==lower06.base.head)
  throw Error('Expected the father 03 portrait');
 const {model:[head,...details]}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 if(hash([head.vertices,head.triangles])!==fit.portraitCut||fit.portraitCut!==stance04.head.portraitCut||
   hash([fit.skin.vertices,fit.skin.triangles])!==lower06.base.geometry||lower06.base.stance!==stance04.page)
  throw Error('Father 04 skin changed');
 for(const [id,v] of Object.entries(fit.views)){
  const frame=[v.camera[0],round(v.center),+v.scale.toFixed(7),round(v.level)];
  if(hash(frame)!==hash(lower06.base.cameras[id]))throw Error('Changed father camera '+id);
 }
 for(const k of ['face','body','rear']){
  const id=digest(readFileSync(join(fatherArt,k+'.png')));
  if(id!==shirt05.sources[k])throw Error('Changed father painting '+k);
 }
 const original=fatherTailoring(),lower=[...fatherDenim(),...fatherBoots()];
 verifyFatherGarment(original,shirt05.mesh);
 verifyFatherGarment(lower,lower06.mesh);
 if(lower06.prior!==shirt05.page)
  throw Error('Expected the father 05 and 06 builds');
 const additions=fatherCollar(),upper=[...fatherCollarBase(original),...additions];
 const nails=fatherNails(fit.skin);
 const model=[...regions(fit.skin),...details,...upper,...lower,...nails];
 const colors={...fatherColors,...fatherHandColors,...fatherShirtColors,...denimColors,...fatherBootColors,blue:'#379adc'};
 for(const m of model)if(!Object.hasOwn(colors,m.kind))throw Error('Unknown father surface '+m.kind);
 const sheets=readShirtArt(fatherArt,['face','body','rear']);
 sheets.fatherFingers=registerFatherHands(fit.skin,nails);
 const base={...lower06.base,sources:shirt05.sources,shirt:shirt05.mesh,lower:lower06.mesh,
  prior:lower06.page,upper:hash(upper),collar:hash(additions),nails:hash(nails)};
 return {model,colors,sheets,views:fit.data.views,upper,lower,nails,additions,base};
}

export function fatherHandsFinish(...args){
 fatherFinish(...args);
 fatherShirtFinish(...args);
 fatherDenimFinish(...args);
 fatherBootFinish(...args);
 fatherHandFinish(...args);
}

function band(model,lo,hi){
 const parts=[];
 for(const m of model){
  const t=m.triangles.filter(f=>f.some(i=>m.vertices[i][1]>=lo)&&f.some(i=>m.vertices[i][1]<=hi));
  if(t.length)parts.push(t.length===m.triangles.length||m.fibre||m.kind==='roots'?m:subset(m,t));
 }
 return parts;
}

export function fatherCrops(rig){
 const neck=band(rig.model,1140,1660),hands=band(rig.model,478,1045),turns={};
 for(const [side,s] of [['right',1],['left',-1]]){
  const select=[];
  for(const m of band(hands,660,915)){
   if(m.name==='Coat Lower edge fold')continue;
   if(m.kind!=='hand'&&m.kind!=='nail'&&m.layer!=='coat')continue;
   // The tailored sleeve is separate from the body below the elbow.
   // The space between the forearm and waistband must remain empty.
   const t=m.triangles.filter(f=>f.every(i=>s*m.vertices[i][0]>189||m.kind==='hand'||m.kind==='nail')&&
    s*m.vertices[f[0]][0]>0);
   if(t.length)select.push(t.length===m.triangles.length?m:subset(m,t));
  }
  turns[side]=select;
 }
 return {neck,hands,turns};
}

const centres={
 'body-1':{right:125,left:297},'body-2':{right:152,left:289},'body-3':{right:182},
 'body-4':{right:241,left:70},'body-5':{left:130},'body-6':{right:68,left:219},
 'rear-1':{right:393,left:120},'rear-2':{right:424,left:137}
};
export function fatherBoxes(views){
 const hands={},neck={};
 const box=(v,x,y,w,h)=>[Math.min(v.width-w,Math.max(0,Math.round(x-w/2))),y,w,h];
 for(const [id,c] of Object.entries(centres)){
  const v=views[id],rear=id.startsWith('rear');
  hands[id]=Object.fromEntries(Object.entries(c).map(([side,x])=>[side,
   rear?box(v,x,660,172,209):box(v,x,343,98,110)]));
  neck[id]=rear?box(v,v.center,149,314,200):box(v,v.center,78,176,112);
 }
 for(let i=1;i<=6;i++)neck['face-'+i]=[0,296,512,216];
 return {hands,neck};
}

function draw(rig,model,show,width,height,S,C,ss,inspect){
 const raw=shadeConstruction(model,show,rig.colors,width*ss,height*ss,S,C,(m,p,ids,q,d,w,h)=>{
  fatherHandsFinish(m,p,ids,q,d,w,h,rig.sheets,rig.views,true,S,C);
  inspect?.(m,p,ids,q,d,w,h);
 });
 return {pixels:resolveCoverage(raw,width,height,ss),w:width,h:height};
}
export function fatherPair(rig,model,id,box,inspect){
 const v=rig.views[id],S=v.sin,C=v.cos,[left,top,w,h]=box;
 const scale=id.startsWith('face')?1:id.startsWith('rear')?2:3;
 const at=p=>{
  const [x,y]=project(v,p);
  return [(x-left)*scale*2,(y-top)*scale*2,p[0]*S+p[2]*C];
 };
 const frame=draw(rig,model,at,w*scale,h*scale,S,C,2,inspect);
 const source=rig.sheets[id.split('-')[0]],ref=Buffer.alloc(w*h*4);
 for(let j=0;j<h;j++){
  const i=4*(v.cell[0]+left+(v.cell[1]+top+j)*source.w);
  source.pixels.copy(ref,4*w*j,i,i+4*w);
 }
 return {...frame,ref};
}
export function fatherTurn(rig,model,angle,side,inspect){
 const a=angle*Math.PI/180,S=Math.sin(a),C=Math.cos(a);
 const scale=side?1.63:1.48,w=side?356:428,h=side?337:303;
 const at=([x,y,z])=>{
  const dx=x-(side?side==='right'?225:-217:0),dz=z-(side?90:0);
  return [w+2*scale*(dz*S-dx*C),2*scale*((side?884:1542)-y),dx*S+dz*C];
 };
 return draw(rig,model,at,w,h,S,C,2,inspect);
}

// View from below at the same angle for both hands. Rotate geometry for
// lighting and restore standing coordinates before evaluating pigments.
export function fatherFingertips(rig,parts,side,inspect){
 const model=parts.filter(m=>m.kind==='hand'||m.kind==='nail');
 const C=Math.cos(55*Math.PI/180),S=Math.sin(55*Math.PI/180);
 const w=548,h=478,scale=3.93;
 const show=([x,y,z])=>[w/2-scale*(x-(side==='right'?220:-212)),h/2-scale*y,z];
 const rotated=model.map(m=>({...m,vertices:m.vertices.map(([x,y,z])=>
  [x,C*(y-740)+S*(z-90),C*(z-90)-S*(y-740)])}));
 const pixels=shadeConstruction(rotated,show,rig.colors,w,h,0,1,(m,p,ids,q,d)=>{
  for(let i=0;i<d.length;i++)if(d[i]){
   const y=q[3*i+1],z=q[3*i+2];
   q[3*i+1]=740+C*y-S*z;q[3*i+2]=90+C*z+S*y;
  }
  fatherHandsFinish(model,p,ids,q,d,w,h,rig.sheets,rig.views,true,0,1);
  inspect(model,p,ids,q,d,w,h);
 });
 return {pixels,w,h};
}
