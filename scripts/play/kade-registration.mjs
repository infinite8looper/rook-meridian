import {readFileSync} from 'node:fs';
import {intervals} from './cast-wardrobe.mjs';
import {kadeContours} from './kade-contours.mjs';
import {liftTemple} from './kade-ear.mjs';
import {finishTemples} from './kade-temples.mjs';
import {finishTempleHair} from './kade-pinna.mjs';
import {refineHead} from './kade-refine.mjs';
import {lowerFace} from './kade-jaw.mjs';

const field=JSON.parse(readFileSync(new URL('./kade-fit.json',import.meta.url),'utf8'));
let crop;
function loadCrop(){
 return crop??=JSON.parse(readFileSync(new URL('./kade-crop.json',import.meta.url),'utf8'));
}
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

// Shared by the three portrait angles. The cap and wisps meet at their
// roots and remain attached when the lower edge moves over the brow.
export function settleHair([x,y,z],sweep,fringe=field.fringe){
 if(!fringe||y<=1585||y>=1715||z<=38)return [x,y,z];
 const weight=limit((y-1585)/33)*limit((1715-y)/34)*limit((z-38)/41);
 let lift=0,total=0;
 for(const [centre,root,tips] of fringe){
  const k=Math.max(0,1-((x-centre)/34)**2)**3;
  total+=k;
  lift+=k*(root+(sweep?tips:0));
 }
 return [x,y+weight*lift/Math.max(total,1),z];
}
// Move the hair in its rest position. The spline is shared by every
// angle and falls away at the ears, the sideburns and the neckline.
export function fitCrop([x,y,z],{radius,controls}=loadCrop()){
 const weight=limit((y-1565)/46)*(.05+.95*Math.max(limit((y-1600)/36),limit((z-8)/42)));
 if(!weight)return [x,y,z];
 let dx=0,dy=0,dz=0,mass=0;
 for(const [a,b,c,u,v,w] of controls){
  if(Math.abs(y-b)>=radius||Math.abs(x-a)>=radius||Math.abs(z-c)>=radius)continue;
  const r=1-((x-a)**2+(y-b)**2+(z-c)**2)/(radius*radius);
  if(r<=0)continue;
  const s=r**3;
  mass+=s;dx+=s*u;dy+=s*v;dz+=s*w;
 }
 const gain=weight/Math.max(1,mass);
 return [x+gain*dx,y+gain*dy,z+gain*dz];
}

export function registerKade(data,model,{fitHair=true}={}){
 for(const [name,v] of Object.entries(data.views)){
  let [yaw,x,y,scale,roll]=field.cameras[name];
  // The right oblique has less foreshortening between the near ear
  // and the pupils than the body-only outline fit predicts.
  if(name==='face-2'){
   yaw-=3.11;x+=8.37;y-=.15;scale*=.998;roll+=.13;
  }
  if(name==='face-6'){yaw+=.44;x-=1.12}
  const a=yaw*Math.PI/180,r=roll*Math.PI/180;
  Object.assign(v,{center:x,level:y,scale,sin:Math.sin(a),cos:Math.cos(a),rollSin:Math.sin(r),rollCos:Math.cos(r),
   camera:[yaw,x,y/1000,v.height/scale/1000,0,roll]});
  const d=data.detections[name],outline=kadeContours(name,d.contours,v.width,v.height,intervals);
  if(outline!==d.contours){d.originalContours=d.contours;d.contours=outline}
 }
 for(const j of Object.values(data.joints))if(j.rest)j.rest=lowerFace(fittedPoint(j.rest));
 for(const m of model){
  const hair=m.layer==='hair',sweep=m.name.startsWith('Part sweep ');
  const head=m.name==='Kade head and hands'||m.finish==='oral'||m.finish==='liner';
  m.vertices=m.vertices.map(p=>{
   const q=fittedPoint(p,hair);
   return (hair?liftTemple(settleHair(q,sweep)):head?lowerFace(q,m.finish==='oral'):q).map(v=>+v.toFixed(3));
  });
  if(m.digits)for(const [key,chain] of Object.entries(m.digits))m.digits[key]=chain.map(p=>fittedPoint(p));
 }
 finishTemples(model);
 refineHead(model);
 finishTempleHair(model);
 if(!fitHair)return model;
 for(const m of model)if(m.layer==='hair')
  m.vertices=m.vertices.map(p=>fitCrop(p).map(x=>+x.toFixed(3)));
 return model;
}
