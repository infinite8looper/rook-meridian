import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {project} from './reference-tailor.mjs';
import {digest} from './reference-set.mjs';
import {png} from './cast-png.mjs';
import {palette} from './clerk-portrait.mjs';
import {clerkFinish} from './clerk-pigment.mjs';
import {clerkCloth} from './clerk-shirt-pigment.mjs';
import {lowerFinish} from './clerk-lower-pigment.mjs';
import {handsFinish,neckContact} from './clerk-hands-pigment.mjs';

export const cells=[
 ['body-1',127,309],['body-2',136,270],['body-3',181,null],['body-4',213,34],
 ['body-5',null,81],['body-6',8,146],['rear-1',370,72],['rear-2',339,42]
];
function cut(m,select){
 const keep=new Map(),vertices=[],triangles=[];
 for(const t of m.triangles){
  if(!select(t))continue;
  triangles.push(t.map(i=>{
   if(!keep.has(i))keep.set(i,vertices.push(m.vertices[i])-1);
   return keep.get(i);
  }));
 }
 return {...m,vertices,triangles};
}
export function handStage({surface,coat,parts,nails,head}){
 const arm=t=>t.every(i=>surface.areas[i].endsWith('arm'));
 const limb=cut(surface,t=>arm(t)&&t.some(i=>surface.vertices[i][1]<975));
 Object.assign(limb,{kind:'hand',layer:'hands'});
 const body=cut(surface,t=>!arm(t)&&t.some(i=>surface.vertices[i][1]<1190&&surface.vertices[i][1]>390));
 body.kind='form';
 const clothes=[...coat,...parts].map(m=>cut(m,t=>t.some(i=>m.vertices[i][1]<1190&&m.vertices[i][1]>390))).filter(m=>m.triangles.length);
 const high=t=>t.every(i=>surface.vertices[i][1]>1430&&Math.abs(surface.vertices[i][0])<115);
 const neck=cut(surface,t=>!high(t)&&t.some(i=>surface.vertices[i][1]>1240));
 neck.kind='form';
 const portrait={...head[0],kind:'skin',vertices:surface.vertices,triangles:surface.triangles.filter(high)};
 const torso=[portrait,neck,...head.slice(1),...coat.filter(m=>m.vertices.some(p=>p[1]>1240))];
 const model=[body,limb,...nails,...clothes];
 const colors=Object.fromEntries([...model,...torso].map(m=>[m.kind,'#808080']));
 Object.assign(colors,palette);
 return {model,torso,colors};
}
function crop(sheet,x,y,w,h){
 const image=Buffer.alloc(w*h*4);
 for(let j=0;j<h;j++){
  const at=4*((y+j)*sheet.w+x);
  sheet.pixels.copy(image,j*w*4,at,at+4*w);
 }
 return png(image,w,h);
}
export function handRender(study,stage,card){
 const {view,side,yaw,pitch=0,neck=false}=card;
 const v=study.data.views[view],sign=side==='right'?1:-1;
 const angle=(v?.camera[0]??yaw)*Math.PI/180,S=Math.sin(angle),C=Math.cos(angle);
 const P=Math.sin(pitch*Math.PI/180),F=Math.cos(pitch*Math.PI/180);
 const n=view?.startsWith('rear')?2:1;
 const w=v?(neck?150:70)*6:pitch?576:438,h=v?(neck?98:96)*6:pitch?454:574;
 const ss=v?1:2;
 const x0=neck?Math.round(v.center)-75:card.x,y0=neck?64:n===2?630:329;
 const ref=v?crop(study.sheets[view.split('-')[0]],x0+v.cell[0],y0+v.cell[1],w*n/6,h*n/6):null;
 function show(p){
  if(v){
   const [x,y]=project(v,p);
   return [(x-x0)*6/n,(y-y0)*6/n,p[0]*S+p[2]*C];
  }
  const x=p[0]-sign*(pitch?218:230),y=p[1]-(pitch?(Math.abs(yaw)>150?789:753):798),z=p[2]-(sign>0?61:54)-(pitch?6:0);
  const front=x*S+z*C,depth=front*F+y*P;
  const k=(pitch?3.82:3.09)*8000/(8000-depth);
  return [ss*(w/2+k*(z*S-x*C)),ss*(h/2+k*(-y*F+front*P)),depth];
 }
 const counts={hand:0,underCuff:0,nails:{},neck:0};
 const render=shadeConstruction(neck?stage.torso:stage.model,show,stage.colors,w*ss,h*ss,S,C,
  (meshes,pixels,ids,xyz,depth,width,height)=>{
   const args=[meshes,pixels,ids,xyz,depth,width,height];
   if(neck){clerkFinish(...args,study.sheets,study.data.views,true,S,C);neckContact(...args)}
   else{
    lowerFinish(...args,study.atlas);
    handsFinish(...args,study.material);
   }
   clerkCloth(...args,study.upper);
   for(let i=0;i<ids.length;i++){
    if(!depth[i])continue;
    const m=meshes[ids[i]],y=xyz[3*i+1];
    if(m.kind==='form')throw Error('Underlying form visible in '+JSON.stringify(card)+' '+xyz.slice(i*3,i*3+3));
    if(m.kind==='hand'){
     counts.hand++;
     if(y>844)counts.underCuff++;
    }
    if(m.kind==='nail')counts.nails[m.name]=(counts.nails[m.name]||0)+1;
    if(m.kind==='skin'&&y<1581)counts.neck++;
   }
  });
 const image=resolveCoverage(render,w,h,ss);
 return {ref,png:png(image,w,h),audit:{...card,ss,counts,render:digest(image)}};
}
