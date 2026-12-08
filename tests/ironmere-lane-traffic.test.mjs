import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 // An existing airborne custody survey retains its original encounter pool.
 run(`arrive('Manchester');delete p.ironmereCommercialSurvey;const st=p.saffronPatrols={system:p.system,next:0,wait:{}};
 const fleet=()=>world.filter(e=>!e.dead&&e.hudsonOrder?.stops);
 const at=i=>{const zone=ironmereLaneZones[i];flight.pos=zone.center.slice();return {zone,pos:flight.pos}};
 const draw=(q,seed)=>{Math.random=seeded(seed);for(let n=0;n<300;n++)if(drawIronmereLaneTraffic(q,st))return true;return false};
 `);
 return run;
}
test('the five D4 custody distributions retain their competing tickets and their linked relay positions',()=>{
 const run=visit();
 assert.deepEqual(Array.from(run('ironmereLaneZones.map(z=>z.weights.join())')),['4,18,12','5,17,12','4,1,15,10,5','3,5,14,9,4','5,1,16,11']);
 assert.ok(run(`ironmereTradeLanes.every(lane=>lane.rings.every(([x,z],i)=>{
 const e=world.find(e=>e.verdantRing===lane.first+i);return e&&dist(e.pos,[x,0,z])===0&&e.gridRings.length===lane.rings.length&&laneRoutePort(lane.to)
 }))&&ironmereLaneZones.slice(0,2).every(z=>gikkaPopulationDistance(z,V.add(z.center,[0,426,0]))===1)&&
 ironmereLaneZones.slice(2).every(z=>gikkaPopulationDistance(z,V.add(z.center,[0,z.radius+1,0]))===1)`));
 assert.ok(run(`Math.random=()=>.8;ironmereLaneZones.every((z,i)=>drawIronmereLaneTraffic(at(i),st)===0)&&fleet().length===0`));
});
test('the regular clock admits three real coupled ships, restores the current entry relay and observes the seven-second directional headway',()=>{
 const run=visit();
 assert.ok(run(`const q=at(0);Math.random=seeded('Ironmere coupled sighting');updateSaffronPatrols(2.99);
 let quiet=!fleet().length;for(let t=0;t<300&&!fleet().length;t++)updateSaffronPatrols(3);
 quiet&&fleet().length===3&&fleet().every(e=>e.npcLane&&Math.abs(V.len(e.vel)-2500)<1)`));
 assert.deepEqual(Array.from(run('fleet().map(e=>e.pilotLevel)')),[4,4,3]);
 assert.ok(run(`const lead=fleet()[0],track=lead.npcLane,seat=gridKey(getE(track.entry)),end=getE(track.exit).verdantRing;
 const samples=()=>JSON.stringify(fleet().map(e=>[e.hudsonOrder,e.pos,e.vel,e.npcLane.age,gridKey(getE(e.npcLane.entry)),gridKey(getE(e.npcLane.exit))]));
 const before=samples(),gap=dist(getE(track.entry).pos,q.pos);
 save();startPilot('free');gap>5000&&seat[1]>0&&seat[1]<9&&samples()===before`));
 assert.ok(run(`const restored=fleet();for(const e of restored){updateNpcLane(e,e.npcLane.duration);e.docked=true}
 const exit=world.find(e=>e.verdantRing===end);flight.pos=V.add(exit.pos,[0,100,0]);
 const near={zone:ironmereLaneZones[0],pos:flight.pos},r=ironmereLaneRoutes[0];
 const held=!ironmereLaneArrival(near,r,[])&&p.saffronPatrols.laneHeadway[end]===7;
 updateLocalWorld(.4);save();startPilot('free');
 const time=p.saffronPatrols.laneHeadway[end];
 // Keep the admission probe isolated from the next random population draw.
 for(const e of fleet())e.docked=true;
 updateLocalWorld(6.61);held&&Math.abs(time-6.6)<1e-8&&!p.saffronPatrols.laneHeadway[end]&&!!ironmereLaneArrival({zone:near.zone,pos:flight.pos},r,[])`));
});
test('arriving pilots meet free-space trading formations at each gate or station; their roster stays out of reserved combat sites',()=>{
 const run=visit();
 for(const i of [2,3,4]){
  assert.ok(run(`{const q=at(${i});q.pos=flight.pos=V.add(q.pos,[0,1200,0]);q.arrival=true;draw(q,'port-'+${i})&&fleet().every(e=>!e.npcLane&&e.hudsonOrder.arrivalFix&&Object.keys(npcCargo(e)).length===0)}`));
  run('for(const e of fleet())e.dead=true');
 }
 assert.ok(run(`const q=at(3);p.mission={source:'job',newgateBattleSites:[flight.pos.slice()]};
 !drawIronmereLaneTraffic(q,st)&&!fleet().length`));
});
test('the group travels through the Birmingham interchange and reverses its complete itinerary after servicing',()=>{
 const run=visit();
 assert.ok(run(`const group={entry:true,outward:false},route=ironmereLaneRoutes[0];
 Math.random=()=>.9;const stops=ironmereTradeStops(route,group);stops.length===3&&stops[1]==='Birmingham Station'`));
 assert.ok(run(`const e=ironmerePoliceShip(route,V.add(ironmereLaneEnd(route.tradeLane,false).pos,[0,0,60]),78,0);
 e.saffronPatrol=route.key;e.hudsonOrder={stops,leg:0,end:stops.at(-1),lane:true};
 flyHudsonFreight(e,route,null,.05);const next=ironmereTradeLeg(e.hudsonOrder);
 const advanced=e.hudsonOrder.leg===1&&!e.hudsonOrder.lane&&[next.from,next.to].includes(stops[2]);
 hudsonFreightLaunch(e);advanced&&e.hudsonOrder.stops.join()===stops.slice().reverse().join()&&e.hudsonOrder.end===stops[0]&&e.hudsonOrder.leg===0`));
});
test('a prior Ironmere flight resumes at the original pose with nine relays and adopts the added connections on its next visit',()=>{
 const run=visit();
 assert.ok(run(`flight.pos=[250,345,670];save();const old=readStore(slotKey('free'));delete old.ironmereLaneTrafficSurvey;
 localStorage.setItem(slotKey('free'),JSON.stringify(old));startPilot('free');
 !p.ironmereLaneTrafficSurvey&&world.filter(e=>e.verdantRing).length===9&&dist(flight.pos,old.loc.pos)===0`));
 assert.ok(run(`arrive('Leeds');arrive('Manchester');world.filter(e=>e.verdantRing).length===25&&ironmereLaneTrafficChart()`));
});
test('Birmingham service survives Continue at its own port before the same ship takes the return lane',()=>{
 const run=visit();
 assert.ok(run(`const q=at(3);q.pos=flight.pos=V.add(q.pos,[0,1200,0]);q.arrival=true;draw(q,'Ironmere service');
 const e=fleet()[0],port=laneRoutePort('Birmingham Station'),home='gate:New London';
 e.hudsonOrder={...e.hudsonOrder,stops:[home,port.name],end:port.name,leg:0,lane:true};delete e.hudsonOrder.arrivalFix;
 e.pos=berthFrame(port,e).exit.slice();e.vel=[0,0,0];
 for(let t=0;t<250&&!e.docked;t++)flyHudsonFreight(e,currentPatrolRoute(e.saffronPatrol),null,.05);
 e.docked&&e.npcPort.duration>=20&&e.npcPort.duration<=30`));
 assert.ok(run(`updateNpcPort(e,4.25);const left=e.npcPort.duration-e.npcPort.age,slot=e.patrolSlot;
 save();startPilot('free');const shipper=fleet().find(e=>e.patrolSlot===slot),visit=shipper.npcPort;
 const exact=shipper.docked&&getE(visit.port).name==='Birmingham Station'&&visit.duration-visit.age===left;
 updateNpcPort(shipper,left);exact&&shipper.hudsonOrder.end===home&&shipper.hudsonOrder.stops.join()==='Birmingham Station,gate:New London'`));
});
