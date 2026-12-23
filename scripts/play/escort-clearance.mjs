// node scripts/play/escort-clearance.mjs
// Rebuild the four combat ships from story state in memory. This slower
// hardware audit checks triangle edges across the full sampled aiming arc.
import assert from 'node:assert/strict';
import {game} from './seed-chapter.mjs';

const {run}=game({startFree:false});
const {actors,V,mountToWorld,meshContact,visitNpcEquipment,npcWeaponMounts,shipMesh,time}=run(`
 Math.random=seeded('escort hardware');
 p=newPilot('classic');
 Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
  source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
 spawnLocal();enterFlight();
 ({actors:['ward','kade','orrel','otto'].map(expeditionShip),V,mountToWorld,meshContact,
  visitNpcEquipment,npcWeaponMounts,shipMesh,time:simTime});
`);

// Transform the first mesh into the second's local frame, then test each
// triangle edge against its contact tree. A point sample can miss a thin fin.
function crosses(a,b){
 const points=a.mesh.p;
 function point(i){
  const world=mountToWorld([points[i],points[i+1],points[i+2]],a.pos,a.basis,a.scale);
  const offset=V.sub(world,b.pos);
  return b.basis.map(axis=>V.dot(offset,axis)/b.scale);
 }
 for(let i=0;i<points.length;i+=9){
  const p=[point(i),point(i+3),point(i+6)];
  for(let j=0;j<3;j++){
   const delta=V.sub(p[(j+1)%3],p[j]),length=V.len(delta);
   if(length>1e-6&&meshContact(b.mesh,p[j],V.mul(delta,1/length),length))return true;
  }
 }
 return false;
}
const touches=(a,b)=>crosses(a,b)||crosses(b,a);
const rad=Math.PI/180;
let count=0;
for(const actor of actors){
 const mounts=npcWeaponMounts(actor),rest=actor.mountAim;
 const hull={mesh:shipMesh(actor.model),basis:V.basis(.74,-.34,.53),pos:actor.pos,scale:actor.scale};
 Object.assign(actor,{yaw:.74,pitch:-.34,roll:.53});
 function pose(yaw,pitch,recoil){
  actor.mountAim=yaw==null?rest:{};
  actor.mountShots={};
  for(const m of mounts){
   if(yaw!=null){
    const y=yaw*rad*(m.turret?5:1),p=(m.turret?Math.max(-3,pitch*2.4):pitch)*rad;
    actor.mountAim[m.key]={axis:V.basis(y,p)[2],yaw:y,pitch:p};
   }
   if(recoil)actor.mountShots[m.key]=[time-.125,time-.11];
  }
  const parts=[];
  visitNpcEquipment(actor,{cam:{eye:actor.pos},glow(){},mesh(key,make,pos,scale,basis){
   assert.ok(Number.isFinite(scale)&&scale>0,key);
   parts.push({key,mesh:make(),pos,scale,basis});
  }});
  let seen=0;
  for(const [i,gun] of parts.entries()){
   if(!gun.key.startsWith('mounted-gun-'))continue;
   const id=[actor.expeditionRole,seen++,yaw??'parked',pitch,recoil].join('/');
   const shoe=parts[i-2],yoke=parts[i-1];
   if(yaw==null&&!recoil){
    assert.ok(touches(shoe,hull),id+' floats off hull');
    assert.ok(touches(yoke,shoe),id+' detached yoke');
   }
   assert.ok(touches(gun,yoke),id+' detached gun');
   assert.ok(!crosses(gun,hull)&&!crosses(yoke,hull),id+' hits own hull');
   count++;
  }
  assert.equal(seen,mounts.length);
 }
 for(const recoil of [false,true]){
  pose(null,null,recoil);
  for(const yaw of [-36,-18,0,18,36])for(const pitch of [-36,-8,8,36])pose(yaw,pitch,recoil);
 }
 console.log(actor.expeditionRole,mounts.length,'mounts checked');
}
assert.equal(count,798);
console.log(count,'gun poses passed');
