import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/game-vm.mjs';

test('west portal fits the tow lane, hoist and parked Waylark',()=>{
 const run=game();
 const {clear,tip,rig,blocked}=run(`(()=>{
  p=newPilot('classic');spawnLocal();p.hearthConcern='lonner';
  p.recruitment={room:'outfit',outfit:hearthMeetings.outfit.length,bayView:'bench'};
  const room=motorPoolParty(p.recruitment,{age:1.58,clock:6});
  const {portal,hook}=Landmarks.hearthMotorPool().rig;
  const rig=[portal,hook].map(m=>m.p.length/9);
  let clear=true,blocked=0;
  for(let z=-4;z<=4;z+=.5)for(const y of [.4,1,2,2.5]){
   if(meshContact(portal,[-21,y,z],[1,0,0],13))clear=false;
  }
  const {camera}=room;
  let bottom=[0,0,0];
  for(let j=0;j<hook.p.length;j+=3)if(hook.p[j+1]<bottom[1])bottom=hook.p.slice(j,j+3);
  const delta=V.sub(V.add(V.add(bottom,hearthTacklePivot),motorPoolOrigin),camera.eye);
  const [u,v,d]=camera.basis.map(axis=>V.dot(axis,delta)),f=212.5/Math.tan(camera.fov/2);
  const tip=[377.5+f*u/d,212.5-f*v/d];
  renderer.mesh=(key,build,origin,scale,basis)=>{
   if(key==='Hearth west gantry'||key==='Hearth chain block')return;
   const m=typeof build==='function'?build():build;
   if(!m?.p)return;
   for(let j=0;j<m.p.length;j+=3){
    const [x,y,z]=mountToWorld(m.p.slice(j,j+3),origin,basis,scale);
    if(x<81.1&&z>4.95||x<80.84&&z>2.20&&z<2.90&&y>3.18)blocked++;
   }
  };
  drawParkedLoaner(room);
  return {clear,tip,rig,blocked};
 })()`);
 assert.ok(clear);
 assert.equal(blocked,0,'tail, fittings or wing reach the gallery or hook');
 assert.ok(Math.hypot(tip[0]-434,tip[1]-99)<6,'hook in painted camera '+tip);
 assert.ok(rig[0]+rig[1]<12500,'watch the extra triangle cost');
});
