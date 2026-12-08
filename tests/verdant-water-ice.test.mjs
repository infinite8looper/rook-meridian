import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();run("arrive('Manchester');const belts=[verdantNorthIce,verdantSouthIce],go=f=>{flight.pos=f.pos.slice();flight.direction=V.basis();updateIronmereIce(.05)}");
 return run;
}
test('north and south have separate measured extents, clearings, six placements and optics',()=>{
 const run=visit();
 assert.ok(run(`belts.every(f=>nearIronmereDeposit(f.pos)===f)&&verdantNorthIce.voids.length===9&&verdantSouthIce.voids.length===1&&
 belts.map(f=>f.fill).join()==='1400,1500'&&belts.map(f=>f.cards).join()==='400,300'&&belts.map(f=>f.band.height).join()==='6000,5000'&&
 belts.every(f=>f.band.sections.length===6&&f.clear(f.voids.at(-1).pos)&&f.stencil.length===6)&&
 verdantNorthIce.cardRegion.worldContains(verdantNorthIce.voids[1].pos)&&!verdantNorthIce.cardRegion.worldContains(verdantNorthIce.voids[0].pos)`));
 assert.ok(run(`const north=verdantNorthIce,axis=riftRockBasis([0,70,0])[2];
 insideMining(north,V.add(north.pos,V.mul(axis,44999)))&&!insideMining(north,V.add(north.pos,V.mul(axis,45001)))&&
 Math.abs(dist(north.band.spokes[Math.round(north.band.spokes.length/4)].pos,north.pos)-42000)<80&&
 verdantSouthIce.stencil.map(e=>e.size).join()==='30,10,30,10,30,30'&&north.stencil.map(e=>e.size).join()==='10,30,30,30,10,60'`));
 assert.ok(run(`belts.every(f=>{go(f);const rocks=[...flight.ironCells.values()].find(group=>group.length===6),cube=rift41Cube(rocks[0].ironCube,f.empty);
 return rocks.every((e,i)=>e.iceDeposit===f&&dist(e.pos,mountToWorld(f.stencil[i].offset,e.ironCube,cube.basis,200))<.001&&e.hp===Infinity&&e.ore===0)})`));
});
test('each water field recycles one-in-ten mineral chips and restores every live spin and yield',()=>{
 const run=visit();
 assert.ok(run(`let samples=0,rich=0,carbon=0;
 for(const f of belts){go(f);
  for(let j=0;j<85;j++){for(const e of flight.ironDrift)if(e)e.dead=true;updateIronmereIce(.005);
   const live=flight.ironDrift.filter(e=>e&&!e.dead);if(live.length!==9)throw Error('Lost field slots');
   for(const e of live){samples++;rich+=e.ore;carbon+=Number(e.good!=='Water')}}
 }
 samples===1530&&rich>120&&rich<189&&carbon===0`));
 assert.ok(run(`const old=flight.ironDrift.find(e=>e.ore)||flight.ironDrift[0];
 const state=()=>JSON.stringify(flight.ironDrift.map(e=>[e.pos,e.vel,e.turn,e.turnRate,e.ore,e.model,e.iceDeposit.id]));
 const before=state();save();startPilot('free');p.ironmereIceDrift.field==='south'&&state()===before`));
 assert.ok(run(`go(verdantNorthIce);flight.ironRegion===verdantNorthIce&&flight.ironDrift.every(e=>e.iceDeposit===verdantNorthIce)&&
 !world.some(e=>!e.dead&&e.iceDeposit===verdantSouthIce)`));
});
test('the northern cleared corridor follows all nine twin-bore relays and restores an actual coupled lane ride',()=>{
 const run=visit();
 assert.ok(run(`const rings=world.filter(e=>e.verdantRing>=1&&e.verdantRing<=9).sort((a,b)=>a.verdantRing-b.verdantRing),entry=rings[8],exit=rings[0];
 rings.length===9&&rings.every((e,i)=>twinLaneRelay(e)&&!e.texasRing&&e.r===85&&e.scale===250&&Math.abs(e.yaw-136*Math.PI/180)<1e-6&&
 dist(e.pos,[40012-5209*i,0,-72513+5396*i])<.001&&verdantNorthIce.clear(e.pos))`));
 assert.ok(run(`const axis=V.unit(V.sub(exit.pos,entry.pos));const socket=texasLaneBore(entry,axis);flight.pos=V.sub(socket,V.mul(axis,35));
 flight.direction=V.basis(entry.yaw);focusId=entry.id;keyFlight('F3',{});for(let i=0;i<2000&&!transit;i++)updateFlight(.025);
 transit?.lane&&transit.e===entry&&dist(transit.to,texasLaneBore(exit,axis))<.001`));
 assert.ok(run(`for(let i=0;i<120;i++)updateFlight(.025);const age=transit.age,pose=flight.pos.slice();save();startPilot('free');
 !p.texasRide&&transit?.e.verdantRing===9&&transit.age===age&&dist(pose,flight.pos)<.001`));
});
test('earlier carbon-only airborne pilots keep their original lane and ice until a real system entry',()=>{
 const run=visit();assert.ok(run(`go(ironmereIce);delete p.ironmereWaterSurvey;save();delete p.ironmereIceDrift.field;
 localStorage.setItem(slotKey('free'),JSON.stringify(p));startPilot('free');
 !world.some(e=>e.verdantRing)&&flight.ironRegion===ironmereIce&&flight.ironDrift.filter(Boolean).length===14&&ironmereIceFields().length===1`));
 assert.ok(run(`arrive('Leeds');arrive('Manchester');ironmereIceFields().length===3&&world.filter(e=>e.verdantRing>=1&&e.verdantRing<=9).length===9`));
});
test('the real below-ring F3 approach clears the housing on the way to the lower bore',()=>{
 const run=visit();assert.ok(run(`const ring=world.find(e=>e.verdantRing===9);
 p.ship=U.ships.findIndex(s=>s.name==='Capstan');flight.pos=V.add(ring.pos,[20,-609,11]);flight.direction=V.basis();
 focusId=ring.id;keyFlight('F3',{});const opening=twinLaneDockPoint(ring),axis=V.basis(ring.yaw)[2];
 Math.abs(V.dot(V.sub(opening,flight.pos),axis))>200&&flight.relayApproach.points.length===3`));
 assert.ok(run(`const initial=p.hull;for(let i=0;i<3600&&!transit;i++)updateFlight(.025);
 transit?.lane&&transit.e===ring&&p.hull===initial&&Math.abs(transit.to[1]+254.50851)<.001`));
});
