import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {engineering} from './cast-stance-review.mjs';
import {png} from './cast-png.mjs';
import {kezShirt} from './kez-shirt-detail.mjs';
import {kezCanvas,dyeCanvas} from './kez-shirt-pigment.mjs';
import {kezLower} from './kez-lower-detail.mjs';
import {lowerCharts,lowerDye} from './kez-lower-pigment.mjs';

function crop(m,ceiling){
 return {...m,triangles:m.triangles.filter(t=>t.some(i=>m.vertices[i][1]<ceiling))};
}
export function assemble(fit){
 const lower=kezLower(),coat=kezShirt(),charts=lowerCharts(fit.views);
 const jacket=dyeCanvas(kezCanvas(fit.views)),dye=lowerDye(charts);
 const hands=[],body=[];
 const {vertices,triangles,areas}=fit.skin;
 for(const face of triangles){
  if(face.every(i=>vertices[i][1]>1090))continue;
  const hand=face.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<875);
  (hand?hands:body).push(face);
 }
 const blue=[body,hands].map(triangles=>({vertices,triangles,kind:'body'}));
 const hem=coat.map(m=>crop(m,1090)).filter(m=>m.triangles.length);
 return {coat,lower,charts,dye,jacket,blue,hem};
}

export function turn(yaw){
 const a=yaw*Math.PI/180;
 return {width:330,height:538,center:165,level:486,scale:.516,sin:Math.sin(a),cos:Math.cos(a),rollSin:0,rollCos:1};
}
export function renderLower(v,s,spin=false){
 const scale=spin?1:v.height===724?2:1;
 const top=spin?0:v.height*320/724;
 const w=v.width*scale,h=spin?538:808;
 const show=p=>{
  const [x,y]=project(v,p);
  return [x*scale,(y-top)*scale,p[0]*v.sin+p[2]*v.cos];
 };
 const draw=(parts,fn)=>shadeConstruction(parts,show,
  Object.fromEntries(parts.map(m=>[m.kind,m.kind==='body'?'#77bce9':'#969696'])),w,h,v.sin,v.cos,fn);
 const encode=p=>png(p,w,h).toString('base64');
 const images={};
 let skin,skinIds,coatDepth;
 const body=draw(s.blue,(...args)=>{
  engineering(...args);
  skin=args[4];skinIds=args[2];
 });
 draw(s.hem,(m,p,ids,xyz,z)=>{
  coatDepth=z;
  for(let i=0;i<z.length;i++){
   if(z[i]>skin[i]){
    s.jacket(m[ids[i]].kind,xyz[i*3],xyz[i*3+1],xyz[i*3+2],p[4*i]/150,p,4*i);
    body.set(p.subarray(i*4,i*4+4),i*4);
   }
  }
 });
 if(!spin)images.base=encode(body);
 const visible=new Uint8Array(w*h);
 let leaks=0;
 const paint=(meshes,base)=>draw(meshes,(m,p,ids,xyz,z)=>{
  const plain=base||spin?null:Buffer.from(p);
  for(let i=0;i<z.length;i++){
   const k=i*4;
   if(!base&&skinIds[i]===0&&skin[i]>z[i]&&skin[i]>coatDepth[i])leaks++;
   if(!z[i]||skin[i]>z[i]||coatDepth[i]>z[i]){
    p[k+3]=0;
    if(plain)plain[k+3]=0;
   }else{
    s.dye(m[ids[i]],xyz[i*3],xyz[i*3+1],xyz[i*3+2],p[k]/150,p,k);
    if(!base)visible[i]=1;
   }
  }
  if(plain)images.plain=encode(plain);
 });
 const lower=paint(s.lower,false);
 if(!spin){
  images.colour=encode(lower);
  images.shell=encode(paint(s.lower.slice(0,9),true));
  return {images,visible,w,h,top,scale,leaks};
 }
 let open=0;
 draw(s.lower.map(m=>({...m,triangles:m.triangles.map(([a,b,c])=>[c,b,a])})),(_,p,ids,xyz,z)=>{
  for(let i=0;i<z.length;i++)if(!visible[i]&&z[i]>skin[i]&&z[i]>coatDepth[i])open++;
 });
 for(let i=0;i<w*h;i++)if(visible[i])body.set(lower.subarray(i*4,i*4+4),i*4);
 return {image:encode(body),leaks,open};
}
