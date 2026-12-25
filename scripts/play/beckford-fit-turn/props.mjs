import {stage,stone,glass} from '../beckford-fit-set.mjs';
import {dressBench} from '../beckford-fit-detail.mjs';

const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function transform(turn){
 const rotate=p=>turn.roll.map(row=>dot(row,p));
 const tilt=p=>add(turn.glass,rotate(sub(p,glass)));
 const yaw=p=>{
  const [x,y,z]=sub(p,stone),s=Math.sin(turn.yaw),c=Math.cos(turn.yaw);
  return add(turn.stone,[c*x+s*z,y,c*z-s*x]);
 };
 return {tilt,rotate,yaw};
}

export function rotation(run,plan,turn){
 const original=stage(run,plan),{tilt,rotate}=transform(turn);
 return r=>{
  original(r);
  const m=run('Landmarks.beckfordLab()'),V=run('V');
  for(let i=plan.glass;i<plan.tray;i+=3){
   const p=tilt(m.p.slice(i,i+3)),n=rotate(m.n.slice(i,i+3));
   for(let j=0;j<3;j++){m.p[i+j]=p[j];m.n[i+j]=n[j]}
  }
  const stone=r.faces.find(f=>f.specimen);
  stone.pos=turn.stone;
  stone.basis=V.basis(-1.58+turn.yaw);
 };
}
export function dressing(run,plan,room,r,turn){
 const make=plan.make,{tilt}=transform(turn),distance=p=>Math.hypot(...sub(p,glass));
 const tube=(m,a,b,...args)=>distance(a)<.04&&distance(b)<.04?
  make.tube(m,tilt(a),tilt(b),...args):make.tube(m,a,b,...args);
 dressBench({V:run('V'),make:{...make,tube},room,r});
}
export function beam(turn){
 const {rotate,tilt}=transform(turn);
 return {
  direction:rotate([-.0349,-.70667,.70667]),
  source:tilt([-.12894,1.04406,-.11206]),
  center:turn.stone
 };
}
export function movedStone(solids,turn){
 const {yaw}=transform(turn);
 solids.stone=solids.stone.map(t=>t.map(p=>yaw(p.map(x=>x/1000)).map(x=>1000*x)));
 return solids;
}

// Trace the optic against the actual rotated triangles. Report the
// first surface, not just the distance to the mineral's centre.
export function spot(V,light,triangles){
 const ray=V.unit(light.direction),p=V.mul(light.source,1000);
 let first=Infinity;
 for(const [a,b,c] of triangles){
  const e=V.sub(b,a),f=V.sub(c,a),n=V.cross(ray,f),det=V.dot(e,n);
  if(Math.abs(det)<1e-8)continue;
  const delta=V.sub(p,a),u=V.dot(delta,n)/det,q=V.cross(delta,e),v=V.dot(q,ray)/det;
  if(u<0||v<0||u+v>1)continue;
  const t=V.dot(q,f)/det;
  if(t>0&&t<first)first=t;
 }
 if(!Number.isFinite(first))throw Error('Optical axis misses the mineral');
 const hit=V.add(p,V.mul(ray,first));
 return {hit,firstMM:first,centerMM:V.len(V.sub(p,V.mul(light.center,1000))),
  downwardDeg:Math.asin(-ray[1])*180/Math.PI};
}

// The emitter is parked 2.1 mm outside the front cap to avoid lighting
// the barrel from inside. Verify its direction against an independent
// measurement of the rendered cap's plane and the centre of its rim.
export function opticReading(V,light,{glass,stone},{eye,focal}){
 const [a,b,c]=glass[64],normal=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));
 // The front cap is a fan of thirty triangles around vertex zero.
 const rim=[a,c,...glass.slice(64,94).map(t=>t[1])];
 const center=V.mul(rim.reduce(V.add,[0,0,0]),1/rim.length);
 const beamAngleDeg=Math.acos(Math.min(1,V.dot(normal,V.unit(light.direction))))*180/Math.PI;
 const delta=V.sub(V.mul(light.source,1000),center);
 const axialMM=V.dot(delta,normal);
 const offsetMM=V.len(V.sub(delta,V.mul(normal,axialMM)));
 const lens=spot(V,{source:V.mul(center,.001),direction:normal,center:light.center},stone);
 // Lower bound on the gap between the two projected convex envelopes.
 // Find a separating screen direction to within one degree.
 const project=solids=>solids.flat().map(([x,y,z])=>{
  const k=focal/(z-1000*eye[2]);
  return [(x-1000*eye[0])*k,(y-1000*eye[1])*k];
 });
 const barrel=project(glass),mineral=project(stone);
 let gapPX=-Infinity;
 for(let i=0;i<180;i++){
  const x=Math.cos(i*Math.PI/180),y=Math.sin(i*Math.PI/180);
  let top=Infinity,base=-Infinity;
  for(const q of barrel)base=Math.max(base,x*q[0]+y*q[1]);
  for(const q of mineral)top=Math.min(top,x*q[0]+y*q[1]);
  gapPX=Math.max(gapPX,top-base);
 }
 return {gapPX,beamAngleDeg,axialMM,offsetMM,lens};
}
