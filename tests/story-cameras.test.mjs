import {test} from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

function scene(system,shot){
 const run=game();
 run(`p=newPilot('register');p.system='${system}';p.port=null;spawnLocal();enterFlight();
      cinema={frames:[{shot:'${shot}'}],index:0,shotIndex:0,shotAge:1,number:3}`);
 return run;
}

test('Pale Reach camera stays outside the inhabited side throughout the approach',()=>{
 const run=scene('California','station');
 assert.ok(run(`(()=>{
   const h=world.find(e=>e.kind==='station'),port=berthFrame(h);
   return isResearchBerth(h)&&[0,1.2,8,18,32].every(t=>{
     cinema.shotAge=t;
     return V.dot(V.sub(cinemaCam().eye,h.pos),port.axis)>port.body;
   })
 })()`));
 assert.ok(run('Landmarks.researchLab(true).p.length/9>10000'));
 assert.ok(run('Landmarks.researchLab(false).p.every(Number.isFinite)'));
});

test('convoy camera follows the working freighter and gives the mission escort priority',()=>{
 const run=scene('Colorado','convoy');
 const check=run(`(()=>{
   const traffic=world.filter(e=>e.kind==='traffic'&&!e.dead&&!e.docked);
   const freighter=traffic.find(e=>e.model===7),other=traffic.find(e=>e.model!==7);
   return escort=>{
     if(escort)other.kind='escort';
     const subject=escort?other:freighter;
     const d=V.sub(cinemaCam().eye,subject.pos);
     return Math.hypot(...d)/subject.scale;
   }
 })()`);
 for(const escort of [false,true]){
   const distance=check(escort);
   assert.ok(distance>=5&&distance<=5.91,`Camera distance was ${distance} ship scales`);
 }
});
