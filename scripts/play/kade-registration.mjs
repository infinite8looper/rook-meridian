import {readFileSync} from 'node:fs';
import {intervals} from './cast-wardrobe.mjs';
import {kadeContours} from './kade-contours.mjs';

const field=JSON.parse(readFileSync(new URL('./kade-fit.json',import.meta.url),'utf8'));
const limit=a=>Math.min(1,Math.max(0,a));
// One smooth displacement in millimetres for the entire
// costume and anatomy. Only hair has signed (negative radius) controls. No camera or view index enters this function.
export function fittedPoint([x,y,z],hair=false){
 const a=Math.abs(x);
 let dx=0,dy=0,dz=0,total=0;
 for(const [u,v,w,r,h,b,vx,vy,vz] of field.controls){
  if((r<0&&!hair)||Math.abs(y-v)>=2.5*h)continue;
  const rho=1-.16*((((r<0?x:a)-u)/r)**2+((y-v)/h)**2+((z-w)/b)**2);
  if(rho<=0)continue;
  const gain=rho**3;
  total+=gain;dx+=vx*gain;dy+=vy*gain;dz+=vz*gain;
 }
 const protect=limit((y-1486)/24)*limit((1655-y)/30)*limit((z-16)/50)*limit((77-a)/30);
 const weight=(1-.96*protect)/Math.max(1,total);
 return [x+weight*dx*Math.max(-1,Math.min(1,x/32)),y+weight*dy*limit(y/27),z+weight*dz];
}

export function registerKade(data,model){
 for(const [name,v] of Object.entries(data.views)){
  const [yaw,x,y,scale,roll]=field.cameras[name];
  const a=yaw*Math.PI/180,r=roll*Math.PI/180;
  Object.assign(v,{center:x,level:y,scale,sin:Math.sin(a),cos:Math.cos(a),rollSin:Math.sin(r),rollCos:Math.cos(r),
   camera:[yaw,x,y/1000,v.height/scale/1000,0,roll]});
  const d=data.detections[name],outline=kadeContours(name,d.contours,v.width,v.height,intervals);
  if(outline!==d.contours){d.originalContours=d.contours;d.contours=outline}
 }
 for(const j of Object.values(data.joints))if(j.rest)j.rest=fittedPoint(j.rest);
 for(const m of model){
  m.vertices=m.vertices.map(p=>fittedPoint(p,m.layer==='hair').map(v=>+v.toFixed(3)));
  if(m.digits)for(const [key,chain] of Object.entries(m.digits))m.digits[key]=chain.map(p=>fittedPoint(p));
 }
 return model;
}
