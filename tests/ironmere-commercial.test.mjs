import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('Manchester');delete p.ironmereLightFreightSurvey;delete p.ironmereArmoredSurvey;const state=p.saffronPatrols={system:p.system,next:0,wait:{}};
 const cargoShips=()=>world.filter(e=>!e.dead&&e.hudsonOrder?.freight);
 const crewOf=e=>world.filter(q=>!q.dead&&q.patrolGroup===e.patrolGroup&&q.saffronPatrol===e.saffronPatrol);
 const sample=(i,arrival,seed)=>{const z=ironmereLaneZones[i];flight.pos=V.add(z.center,[0,arrival?1300:0,0]);
 const q={zone:z,pos:flight.pos,arrival};Math.random=seeded(seed);
 for(let j=0;j<200&&!cargoShips().length;j++)drawIronmereLaneTraffic(q,state);return cargoShips()[0]};
 const port=laneRoutePort('Birmingham Station'),lane=ironmereTradeLanes[0];`);
 return run;
}
test('the two lane boxes and three approaches issue their own D4 carriers and senior/junior crews',()=>{
 const r=visit();
 assert.deepEqual(Array.from(r('ironmereTransportMix.map(a=>a.join())')),['25,25,25,25,0','29,0,29,29,14','25,25,25,25,0','24,17,24,24,12','29,0,29,29,14']);
 for(let i=0;i<5;i++){
  assert.ok(r(`{const e=sample(${i},${i>1},'mixed '+${i});const crew=crewOf(e);
   const ok=e.vesselClass==='Two-pod Transport'&&npcWeaponMounts(e).length===5&&crew.every(q=>q.pilotLevel===(q.hudsonOrder.job==='escort'?3:4))&&
   crew.every(q=>q.faction===e.faction)&&(e.npcLane?Math.abs(V.len(e.vel)-2500)<1:!!e.hudsonOrder.arrivalFix||!!e.npcPort);
   for(const q of world.filter(q=>q.saffronPatrol))q.dead=true;ok}`));
 }
 assert.ok(r(`const bmm=ironmereCommercialRoute(lane,'ironMiner',2,true),box=ironmereCommercialRoute(lane,'ironmereCourier',2,true);
 [0,1,2,3].map(i=>ironmereTradeShip(bmm,[0,0,0],i,i)).map(e=>e.npcHull.registry).join()==='Two-pod Transport,Two-pod Transport,Startracker,Startracker'&&
 [2,3].map(i=>ironmereTradeShip(box,[0,0,0],i,i)).map(e=>e.npcHull.registry).join()==='Startracker,Starflier'&&bmm.wingOffsets[1].join()==='0,-50,-300'`));
});
test('a two-carrier guide shares its physical manifest and restores each cargo hold independently',()=>{
 const r=visit();
 assert.ok(r(`let e;for(let i=0;i<100;i++){e=sample(0,false,'paired '+i);if(e&&crewOf(e).filter(q=>q.hudsonOrder.freight).length===2&&e.hudsonOrder.freight.good)break;
 for(const q of world.filter(q=>q.saffronPatrol))q.dead=true}
 const savedSlot=e.patrolSlot,signed=e.hudsonOrder.freight,crew=crewOf(e);
 const carriers=crew.filter(q=>q.hudsonOrder.freight);carriers.length===2&&carriers[0].hudsonOrder.freight!==carriers[1].hudsonOrder.freight&&carriers.every(q=>q.cargo[signed.good]===799999)&&
 crew.filter(q=>!q.hudsonOrder.freight).every(q=>!Object.keys(q.cargo).length)`));
 assert.ok(r(`carriers[1].cargo[signed.good]-=5;flight.pos=V.add(e.pos,[0,150,0]);scanShip(e);const original=JSON.stringify(carriers.map(q=>[q.pos,q.vel,q.hudsonOrder,q.cargo,q.npcLane.age]));
 save();startPilot('free');const kept=world.find(q=>q.patrolSlot===savedSlot);
 original===JSON.stringify(crewOf(kept).filter(q=>q.hudsonOrder.freight).map(q=>[q.pos,q.vel,q.hudsonOrder,q.cargo,q.npcLane.age]))&&
 kept.scanReport.cargo[signed.good]===799999&&kept.scanReport.ship==='Two-pod Transport'`));
 assert.ok(r(`const twin=crewOf(kept).find(q=>q!==kept&&q.hudsonOrder.freight),unchanged=JSON.stringify(twin.hudsonOrder);
 hudsonFreightLaunch(kept);unchanged===JSON.stringify(twin.hudsonOrder)&&kept.hudsonOrder.freight.back===signed.good`));
});
test('a singleton launches from an available medium post within the source shell and stays visible over a cold Continue',()=>{
 const r=visit();
 assert.ok(r(`const route=ironmereCommercialRoute(lane,'ironMiner',1,false),probe=(d,arrival)=>{flight.pos=V.add(port.pos,[0,d,0]);
 return ironmereDockArrival({zone:ironmereLaneZones[3],pos:flight.pos,arrival},route,[])};
 !probe(3499,false)&&probe(3500,false)&&probe(4000,false)&&!probe(4001,false)&&!probe(3501,true)&&probe(3499,true)`));
 assert.ok(r(`const group=probe(3550,false),e=createSaffronPatroller(route,route.fleet,7,7,0,0,false,port.pos.slice());
 const stops=['Birmingham Station','gate:New London'],freight=ironmereManifest(route,stops);
 e.hudsonOrder={stops,leg:0,end:stops[1],grade:4,job:'transport',freight};ironmereLaunchFromPort(e,group);updateNpcPort(e,.1);updateNpcPort(e,1.7);
 const before=JSON.stringify([e.pos,e.vel,e.hudsonOrder,e.npcPort.age,e.cargo]);save();startPilot('free');const restored=cargoShips()[0];
 before===JSON.stringify([restored.pos,restored.vel,restored.hudsonOrder,restored.npcPort.age,restored.cargo])&&!restored.docked&&
 restored.npcPort.phase==='launch'&&restored.hudsonOrder.end===stops[1]`));
});
test('a prior airborne custody pilot retains its quiet chart until a fresh visit; board battle sites still exclude the new transports',()=>{
 const r=visit();
 assert.ok(r(`const e=sample(0,false,'initial cargo');flight.pos=[125,385,999];save();const prior=readStore(slotKey('free'));delete prior.ironmereCommercialSurvey;
 prior.saffronPatrols.ships=prior.saffronPatrols.ships.filter(x=>!x.hudsonOrder?.freight);localStorage.setItem(slotKey('free'),JSON.stringify(prior));startPilot('free');
 !p.ironmereCommercialSurvey&&dist(flight.pos,prior.loc.pos)===0&&!cargoShips().length`));
 assert.ok(r(`arrive('Leeds');arrive('Manchester');const z=ironmereLaneZones[0];flight.pos=z.center.slice();
 p.mission={source:'job',newgateBattleSites:[flight.pos.slice()]};Math.random=()=>.9;
 p.ironmereCommercialSurvey===1&&drawIronmereLaneTraffic({zone:z,pos:flight.pos},state)===0&&!cargoShips().length`));
});
