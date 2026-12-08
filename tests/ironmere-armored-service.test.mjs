import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('Manchester');const lane=ironmereTradeLanes[0],port=laneRoutePort(lane.from);
 const corporate=()=>world.find(e=>!e.dead&&e.ironmereOrbital),police=()=>world.find(e=>!e.dead&&e.custodyCarrier);
 const route=ironmereCommercialRoute(lane,'ironOrbital',1,true,'armored');`);
 return run;
}
test('only the two original Ironmere approach distributions release the Orbital carrier',()=>{
 const r=visit();
 assert.deepEqual(Array.from(r(`ironmereLaneZones.map(z=>Array.from({length:z.weights.reduce((a,b)=>a+b,0)},(_,i)=>ironmereTradeTicket(z,i+.5)).filter(s=>s==='armored').length)`)),[0,0,5,4,0]);
 assert.deepEqual(Array.from(r(`[29.99,30,34.999,35].map(value=>ironmereTradeTicket(ironmereLaneZones[2],value))`)),['transport','armored','armored',null]);
 assert.deepEqual(Array.from(r(`const pos=V.add(port.pos,[0,2700,0]);const dock=arrival=>ironmereDockArrival({arrival,pos},route,[]);[!!dock(false),!!dock(true),dock(false).slot,ironmereMarket('gate:New London',5),ironmereMarket('gate:Cortez',5)]`)),[true,false,undefined,'New London',null]);
 assert.deepEqual(Array.from(r('ironmereGoods[5]')),['Consumer Goods','Food Rations','H-Fuel','Luxury Consumer Goods','Luxury Food','Oxygen','Pharmaceuticals','Water']);
});

test('the D4 corporate case, D4 and D3 escort seats and source cargo remain distinct from the prisoner transport',()=>{
 const r=visit();
 assert.ok(r(`const e=createSaffronPatroller(route,'ironOrbital',10,10,0,0,false,[0,0,0]);
 const lead=ironmereTradeShip(route,[0,0,0],11,1),wing=ironmereTradeShip(route,[0,0,0],12,2);
 const c=ironmerePoliceShip(ironmereLaneRoutes[0],[0,0,1],14,0);
 e.faction==='Orbital Spa and Cruise'&&e.maxHealth===Math.round(c.maxHealth/1.601613)&&e.maxShield===0&&!e.custodyCarrier&&c.custodyCarrier&&
 npcWeaponMounts(e).length===9&&npcWeaponMounts(e).every(m=>U.guns[m.index].registry==='Starbeam Turret'&&!!armoredSocket(e,m))&&
 npcWeaponMounts(c).every(m=>U.guns[m.index].registry==='Ripper Turret')&&
 lead.npcHull.registry==='Startracker'&&wing.npcHull.registry==='Starflier'&&route.playerSlot.join()==='38.4,-12,-30'&&route.wingOffsets[1].join()==='38.4,0,84.4'&&
 ironmereCargoLoad(e,'H-Fuel')['H-Fuel']===799999`));
});

test('a scanned corporate hull saves its last surveyed fittings, destroyed shoulder, current guide and actual remaining cargo',()=>{
 const r=visit();
 assert.ok(r(`const z=ironmereLaneZones[3],state=p.saffronPatrols={system:p.system,next:0,wait:{}};
 flight.pos=V.add(port.pos,[0,2000,0]);Math.random=seeded('Birmingham spa bay');
 for(let i=0;i<400&&!corporate();i++){
   drawIronmereLaneTraffic({zone:z,pos:flight.pos},state);
   if(!corporate())for(const e of world.filter(e=>e.saffronPatrol))e.dead=true;
 }
 let carrier=corporate();const slot=carrier.patrolSlot;flight.pos=V.add(carrier.pos,[0,80,0]);carrier.cargo={Water:45};
 scanShip(carrier);const inspected=()=>Object.values(p.notebook).find(e=>e.type==='vessel'&&e.shipName==='Orbital armored transport');
 const old=inspected().fit.guns.length,mount=npcWeaponMounts(carrier)[4];
 hitNpcFitting(carrier,mount,npcFittingStrength(mount),carrier.pos,false);const firstReading=inspected().fit.guns.length;scanShip(carrier);
 const sample=JSON.stringify([carrier.pos,carrier.vel,carrier.hudsonOrder,carrier.cargo]);save();startPilot('free');carrier=corporate();
 old===9&&firstReading===9&&inspected().fit.guns.length===8&&validNotebookEntry(inspected())&&carrier.fittingHealth.t4===0&&
 sample===JSON.stringify([carrier.pos,carrier.vel,carrier.hudsonOrder,carrier.cargo])&&carrier.patrolSlot===slot&&
 carrier.scanReport.role==='Armored freight pilot'&&carrier.scanReport.cargo.Water===45`));
});

test('a pre-Orbital pilot keeps the saved custody and civilian hulls and adopts the armored tickets on the next visit',()=>{
 const r=visit();
 assert.ok(r(`delete p.ironmereArmoredSurvey;p.saffronPatrols={system:p.system,next:10,wait:{}};const cases=[ironmereLaneRoutes[0],ironmereCommercialRoute(lane,'ironMiner',1,false,'freighter')];
 for(const [i,path] of cases.entries()){
  const e=createSaffronPatroller(path,path.fleet,8+i,8+i,0,0,false,[i,0,0]);e.hudsonOrder={stops:[lane.from,lane.to],leg:0,end:lane.to,grade:4,job:i?'freighter':'custody',...(i?{freight:{good:'Water'}}:{})};
  e.cargo=i?{Water:52}:{};e.health-=7;
 }save();startPilot('free');
 const oldF=world.find(e=>e.hudsonOrder?.job==='freighter');!p.ironmereArmoredSurvey&&!corporate()&&police().health===police().maxHealth-7&&oldF.cargo.Water===52&&
 ironmereTradeTicket(ironmereLaneZones[2],32)===null`));
 assert.ok(r(`arrive('New London');arrive('Manchester');ironmereTradeTicket(ironmereLaneZones[2],32)==='armored'`));
});

test('Kingston’s original Cortez gate approach issues its own 6-of-37 ticket and the ship can follow the physical border station route',()=>{
 const r=visit();
 assert.ok(r(`const z=ironmereKingstonZone,station=laneRoutePort('Kingston Border Station'),border=laneRoutePort('gate:Cortez');
 station.pos.join()==='40998,0,-72837'&&dist(station.pos,z.center)<4000&&dist(border.pos,z.center)<4000&&
 ironmereTradeTicket(z,30.999)===null&&ironmereTradeTicket(z,31)==='armored'&&ironmereTradeTicket(z,36.999)==='armored'&&ironmereTradeTicket(z,37)===null&&
 ironmereLiveLaneZones().includes(z)`));
 assert.ok(r(`const kr=ironmereCommercialRoute(verdantIceLane,'ironOrbital',1,false,'armored');
 Math.random=()=>.05;const group=ironmereDockArrival({pos:station.pos,arrival:false},kr,[]);
 const stops=ironmereTradeStops(kr,group);
 group.dock===station&&group.outward&&stops.join()==='Kingston Border Station,Birmingham Station'&&
 ironmereTradeLeg({stops,leg:0})===verdantIceLane`));
});
