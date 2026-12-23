import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('all five city generators enclose their beam sockets and taper without contact gaps',()=>{
 const {run}=game();
 const checks=run(`innerCrystals.map((pos,i)=>{
  const mesh=sphereGeometry({innerCrystal:i});
  const beam=V.unit(V.sub(V.add(innerCity,cityBeamSockets[i]),V.add(pos,cityGeneratorLamp)));
  const exit=meshContact(mesh,cityGeneratorLamp,beam,485);
  let radius=0;
  for(let j=0;j<mesh.p.length;j+=3)radius=Math.max(radius,Math.hypot(mesh.p[j],mesh.p[j+1],mesh.p[j+2]));
  const sealed=Array.from({length:64},(_,k)=>{
   const axis=[Math.cos(k*Math.PI/32),0,Math.sin(k*Math.PI/32)];
   const reach=y=>meshContact(mesh,[0,y,0],axis,485)?.distance;
   const tip=reach(-280),middle=reach(-116),belt=reach(81);
   return tip>0&&tip<middle&&middle<belt&&belt<485;
  }).every(Boolean);
  return mesh===Landmarks.cityPowerSupply(i)&&mesh.choirCrystal&&radius<485&&sealed
   &&exit?.distance>0&&meshContact(mesh,[0,485,0],[0,-1,0],485)?.distance>0;
 })`);
 assert.deepEqual(Array.from(checks),Array(5).fill(true));
});
