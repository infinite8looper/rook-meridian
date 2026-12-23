import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the three spar tips, four tower roofs and clear space between them share one inspection and contact mesh',()=>{
 const {run}=game();
 run(`const mesh=cityPlatformMesh(),bounds=contactTree(mesh);
  const tips=[[-410.165,6.4,163.8],[356.177,5,184.829],[156.2,4.7,-405.357]];
  const vertices=Array.from({length:mesh.p.length/3},(_,i)=>mesh.p.slice(3*i,3*i+3));`);
 assert.ok(run('mesh===cityPlatformMesh()&&tips.every(t=>vertices.some(v=>dist(t,v)<.12))'));
 assert.ok(run('dist(bounds.lo,[-410.165,-341.41,-405.357])<.7&&dist(bounds.hi,[356.177,341.171,184.829])<.7'));
 assert.ok(run(`const down=(x,z)=>meshContact(mesh,[x,450,z],[0,-1,0],900);
  down(-46,10).distance<110&&down(87,-12).distance<241&&down(34,0).distance>345&&
  !down(232,5)&&!down(-290,-140)&&down(140,-350)&&!down(100,-350)`));
});

test('all eight cases sit flush at their measured frames, including the oppositely inclined faces',()=>{
 const {run}=game();
 // Independent rounded projections of one original metre on the turret's
 // neutral bore. Ship forward is +Z, and the donor gun points along local -Z.
 const checks=run(`const pedestal={pos:[1020,-300,1810],yaw:1.3,pitch:.5,roll:-.6};
  const native=[
   [[-45.86821,341.43707,9.78432],[-1,0,0]],[[87.29733,210.72849,-12.33576],[1,0,0]],
   [[65.22856,-340.73691,15.73774],[1,0,0]],[[-67.93747,-210.43427,-8.66015],[-1,0,0]],
   [[4.51513,69.74291,100.09463],[0,-.529919,.848048]],[[-10.57326,67.30006,-116.32993],[0,-.573576,-.819152]],
   [[-10.36132,-66.31,-112.22057],[.002283,.559150,-.829063]],[[4.51515,-70.70806,102.36662],[0,.492423,.870356]]];
  native.map(([at,forward],i)=>{
   const {anchor,b,yawLimit}=cityPlatformFrame(pedestal,i),local=V.sub(anchor,pedestal.pos),up=b[1],radii=[0,27.84];
   const support=radii.flatMap(radius=>Array.from({length:32},(_,j)=>{
    const angle=Math.PI*j/16,start=mountToWorld([radius*Math.cos(angle),10,radius*Math.sin(angle)],local,b,1);
    return meshContact(cityPlatformMesh(),start,V.mul(up,-1),30)?.distance??Infinity;
   }));
   return dist(local,at)<.000012&&dist(b[2],forward)<.000002&&dist(V.cross(b[0],up),b[2])<1e-8
    &&Math.abs(yawLimit-[360,140,360,140,120,120,120,120][i]*Math.PI/180)<.00004
    &&support.every(d=>Math.abs(d-10)<.025)
  })`);
 assert.deepEqual(Array.from(checks),Array(8).fill(true));
});

test('the watch galleries and armour leave all eight gun sweeps clear even on a restored downward aim',()=>{
 const {run}=game();
 const blocked=run(`const station={pos:[0,0,0],cityGun:0,scale:1,batteries:[]},blocked=[];
  for(let i=0;i<defenseGunCount(station);i++){
   const {b,yawLimit,minElevation}=cityPlatformFrame(station,i);
   for(const pitch of [-.17454,minElevation,0,.2,.85])for(let step=-90;step<=90;step++){
    const yaw=Math.min(Math.PI,yawLimit)*step/90;
    const aim=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
    station.batteries[i]=mountToWorld(aim,station.pos,b,1);
    const pose=defenseBatteryPose(station,i);
    if(Math.abs(V.dot(pose.axis,b[1])-Math.sin(Math.max(pitch,minElevation)))>1e-6)throw Error('Pitch stop '+i);
    if(meshContact(cityPlatformMesh(),pose.breech,pose.axis,dist(pose.breech,pose.muzzle)))blocked.push([i,yaw,pitch]);
   }
  }
  blocked`);
 assert.deepEqual(Array.from(blocked),[]);
});

test('the fifteen live M13 [MsnSolar] placements have default identity orientation, also after a flight reload',()=>{
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,
  mission:{source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
  spawnLocal();enterFlight();const deployed=()=>world.filter(e=>e.cityGun!=null);
  const poses=()=>JSON.stringify(deployed().map(e=>[e.cityGun,e.pos,cityPlatformBasis(e),cityPlatformFrame(e,7).anchor]));
  const first=poses();save();startPilot('classic');`);
 assert.ok(run(`deployed().length===15&&deployed().every(e=>JSON.stringify(cityPlatformBasis(e))===JSON.stringify(V.basis()))
  &&poses()===first&&dist(deployed()[0].pos,[-12505.16,-28.65,15998.43])<.02&&dist(deployed()[14].pos,[-16575.42,-28.65,13567.56])<.02`));
});
