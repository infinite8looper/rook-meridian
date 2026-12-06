'use strict';
// Bounds of the transformed Level0 CMP parts, in the donor ship's frame.
const cedarCapitalBounds=[[-68.159,-125.426,-348.103],[68.159,143.462,327.409]];

const cedarGunSeats=new WeakMap();
function cedarSeatBasis(normal,forward){
 let right=V.cross(normal,forward);
 if(V.len(right)<.001)right=V.cross(normal,Math.abs(normal[2])<.9?[0,0,1]:[0,1,0]);
 right=V.unit(right);return [right,normal,V.cross(right,normal)];
}
function cedarFootSupported(mesh,surface,basis,foot){
 for(const x of [-foot[0],0,foot[0]])for(const z of [-foot[1],0,foot[1]]){
  const point=mountToWorld([x,.05,z],surface,basis,1);
  const hit=meshContact(mesh,point,V.mul(basis[1],-1),.052);
  if(!hit||Math.abs(hit.distance-.05)>.0015)return false;
 }
 return true;
}
// A broad carriage needs one backing plate under all four bolted corners.
// Start outside the model so bridge detail cannot supply a buried seat.
function cedarPlateSeat(mesh,target,up,forward,foot){
 const frame=cedarSeatBasis(up,forward),reach=contactTree(mesh).radius*3;
 const step=Math.max(...foot),ray=V.mul(up,-1);
 let best=null,bestCost=Infinity;
 for(let a=-12;a<=12;a++)for(let b=-12;b<=12;b++){
  const offset=(a*a+b*b)*step*step;
  if(offset>=bestCost)continue;
  const origin=mountToWorld([a*step,reach,b*step],target,frame,1);
  const hit=meshContact(mesh,origin,ray,2*reach);
  if(!hit)continue;
  const align=V.dot(up,hit.normal),cost=offset+.25*(1-align);
  if(align<.93||cost>=bestCost)continue;
  const surface=V.add(origin,V.mul(ray,hit.distance)),basis=cedarSeatBasis(hit.normal,forward);
  if(cedarFootSupported(mesh,surface,basis,foot)){best={surface,normal:hit.normal,basis};bestCost=cost}
 }
 return best;
}
function cedarHullSeat(model,bounds,mount,mesh=shipMesh(model)){
 let cache=cedarGunSeats.get(mesh);if(!cache){cache=new Map();cedarGunSeats.set(mesh,cache)}
 if(cache.has(mount))return cache.get(mount);
 const {lo,hi}=contactTree(mesh),[low,high]=bounds;
 const target=mount.origin.map((v,i)=>{
  let fraction=(v-low[i])/(high[i]-low[i]);if(i===2)fraction=1-fraction;
  return lo[i]+fraction*(hi[i]-lo[i]);
 });
 const convert=v=>[v[0],v[1],-v[2]],up=convert(mount.up),forward=convert(mount.forward);
 if(mount.foot){
  const plate=cedarPlateSeat(mesh,target,up,forward,mount.foot);
  if(plate){cache.set(mount,plate);return plate}
 }
 const faces=[];
 for(let i=0;i<mesh.p.length;i+=9){
  const tri=[mesh.p.slice(i,i+3),mesh.p.slice(i+3,i+6),mesh.p.slice(i+6,i+9)];
  const normal=V.unit(V.cross(V.sub(tri[1],tri[0]),V.sub(tri[2],tri[0]))),align=V.dot(normal,up);
  if(align<=0)continue;
  const surface=closestMineTriangle(target,tri);
  faces.push({surface,normal,score:dist(target,surface)**2+.045*(1-align)});
 }
 faces.sort((a,b)=>a.score-b.score);
 let seat=null;
 for(const {surface,normal} of faces){
  if(meshContact(mesh,V.add(surface,V.mul(normal,.001)),normal))continue;
  const basis=cedarSeatBasis(normal,forward);
  seat??={surface,normal,basis};
  if(!mount.foot||cedarFootSupported(mesh,surface,basis,mount.foot)){seat={surface,normal,basis};break}
 }
 // A replacement model may have no externally visible face with that normal.
 if(!seat){const {surface,normal}=faces[0];seat={surface,normal,basis:cedarSeatBasis(normal,forward)}}
 cache.set(mount,seat);return seat;
}
