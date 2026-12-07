import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('all pilot hulls carry the jump stream on their real exhausts with a stopped helm',()=>{
 const {run}=game();
 const result=run(`mode='flight';flight.pos=[23,57,101];flight.direction=V.basis(.6,-.3,.62);
  flight.engineKill=true;flight.throttle=flight.speed=0;flight.vel=[0,0,0];
  renderPlayerEquipment=()=>{};
  const r={cache:new Map(),gl:{},jets:[],cam:{eye:[0,0,-25]},project:()=>({x:.5,y:.5,z:20}),
   mesh(key,make){if(!this.cache.has(key))this.cache.set(key,{m:make()})},glow(){}};
  const sector={sample:()=>({ambient:[.1,.25,.3],rays:[{axis:[0,1,0],rgb:[.4,.5,.5]},{axis:[0,0,-1],rgb:[.1,.2,.3]}]})};
  r.systemLighting=sector;
  const checks=U.ships.map((h,i)=>{
   p.ship=i;r.jets=[];drawExternalPilot(r,{ordinaryHole:true,opacity:1});
   const sockets=Models.ship(h.model).exhaust;
   return r.jets.length===sockets.length&&r.jets.every((jet,j)=>{const s=sockets[j];
    return jet.core>0&&dist(jet.origin,mountToWorld([s.x,s.y,s.z],flight.pos,flight.direction,pilotHullScale))<1e-8&&V.dot(jet.axis,flight.direction[2])<-.999999})&&r.systemLighting===sector;
  });
  r.jets=[];drawExternalPilot(r,{hole:true,opacity:1});const oldCount=r.jets.length;
  drawExternalPilot(r,{ordinaryHole:true,opacity:0});
  [checks.length,checks.every(Boolean),oldCount,r.jets.length,flight.speed,flight.throttle,V.len(flight.vel),flight.engineKill]`);
 assert.ok(result[0]>=59);
 assert.deepEqual(Array.from(result).slice(1),[true,0,0,0,0,0,true]);
});

test('receiving exposure fades back to the sector and restores a saved intermediate phase',()=>{
 const {run}=game();
 run(`p.slot='free';arrive('Hamburg');const mouth=world.find(e=>e.kind==='hole'&&e.destination==='Frankfurt');transitStart(mouth);
  updateFlight(7);updateFlight(3.2);
  const lighting=()=>passageShipLighting(null,flight.direction,smoothStep(jumpPresentation().opacity),true).sample(flight.pos);
  const middle=lighting();`);
 assert.ok(run('Math.abs(middle.weight-.5)<1e-8&&middle.ambient[0]===(25/255)**2.2'));
 assert.ok(run(`save();startPilot('free');JSON.stringify(middle)===JSON.stringify(lighting())`));
 assert.ok(run(`updateFlight(.2);jumpPresentation().opacity<1e-9&&flight.throttle===0`));
});
