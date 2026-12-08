import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('Manchester');const zones=[...ironmereDefenseRoutes.keys()];
 const state=p.saffronPatrols={system:p.system,next:0,wait:{},cedarHeartbeat:2.4};
 const crew=()=>world.filter(e=>!e.dead&&currentPatrolRoute(e.saffronPatrol)?.defenseArea);
 const at=zone=>flight.pos=zone.center.slice();
 Math.random=seeded('Ironmere area_defend');`);
 return run;
}
test('the seven local defense weights share the original pools with custody, shipping, assault and independent trade',()=>{
 const r=visit();
 assert.deepEqual(Array.from(r(`zones.map(zone=>Array.from({length:zone.weights.reduce((a,b)=>a+b,0)},(_,i)=>ironmereTradeTicket(zone,i+.5)).filter(x=>x==='defend').length)`)),[1,5,1,10,11,22,22]);
 assert.deepEqual(Array.from(r('zones.map(zone=>zone.weights.reduce((a,b)=>a+b,0))')),[35,35,33,37,35,63,63]);
 assert.deepEqual(Array.from(r('zones.flatMap(zone=>[zone.radius,zone.battle,zone.relief])')),[4000,4,15,5000,6,20,5000,6,20,4000,6,20,4000,6,20,4000,4,15,4000,4,15]);
 assert.ok(r(`zones.every(z=>ironmereLiveLaneZones().includes(z)&&z.repop===10)&&
 newgateWatchZones[0].encounters[0][1]===.4&&ironmereLaneZones.slice(0,2).every(z=>!ironmereDefenseRoutes.has(z))&&
 laneRoutePort('Liverpool Border Station').pos.join()==='89221,0,-9974'`));
});
test('each owner gets the source leader and junior fits, independent target range and real player seat',()=>{
 const r=visit();
 const rows=JSON.parse(r(`JSON.stringify(zones.flatMap(z=>ironmereDefenseRoutes.get(z)).filter((x,i,a)=>a.findIndex(y=>x.route.fleet===y.route.fleet)===i).flatMap(({route})=>[0,1].map(seat=>{
  const e=createSaffronPatroller(route,route.fleet,state.next++,0,seat,0,false,route.field.pos);
  at({center:V.add(e.pos,[0,10,0])});focusId=e.id;keyFlight('KeyO',{});
  if(e.patrolTargetRange!==5000||e.newgateDuty!==(seat?'defend_job':'defend_leader_job')||route.playerSlot.join()!=='0,-50,-105'||
   e.cargo&&Object.keys(e.cargo).length||e.scanReport.role!==(seat?'Local defense wing':'Local defense leader'))throw Error(route.key);
  return [e.faction,e.pilotLevel,npcHullSpec(e).registry,npcWeaponMounts(e).map(m=>U.guns[m.index].registry).join('/'),e.maxShield,
   e.missileStock,e.disruptorStock,e.mineStock,e.cmStock,!!e.policeSlot];
 })))`));
 const pair=(faction,grade,hull,guns,shield,missiles,disruptors,mines,police)=>[grade,grade-1].map(d=>[faction,d,hull,guns,shield,missiles,disruptors,mines,20,police]);
 assert.deepEqual(rows,[
  ...pair('Bretonia Police',4,'Cavalier','Adv. Ripper/Adv. Ripper/Ripper',592,20,5,5,true),
  ...pair('Bretonia Mining and Manufacturing',4,'Startracker','Flashpoint/Flashpoint/Heavy Starbeam',123,0,0,null,false),
  ...pair('Gaians',6,'Startracker',"Gaia's Savior/Gaia's Savior/Gaia's Savior",231,0,0,null,false),
  ['Lane Hackers',6,'Dagger',Array(4).fill('Hellflurry Mk II').join('/'),231,0,5,null,20,false],
  ['Lane Hackers',5,'Dagger','Hellflurry Mk I/Hellflurry Mk I',169,20,5,null,20,false]]);
});
test('a natural-hole arrival and its three-second heartbeat retain the surveyed roster, issued course, fittings and lost seat on Continue',()=>{
 const r=visit();
 assert.ok(r(`at(zones[5]);for(let i=0;i<40&&!crew().length;i++)populateIronmereLaneArrival(flight.pos);
 const members=crew().filter(e=>e.patrolGroup===crew()[0].patrolGroup);
 [2,3].includes(members.length)&&members.every((e,i)=>e.pilotLevel===(i?5:6)&&!e.npcPort&&!e.npcLane&&e.wanderOrder.point.length===3)`));
 assert.ok(r(`const e=members[0],lost=members[1].patrolSlot;members[1].dead=true;e.fittingHealth={'0':0};
 const parcel={amount:3,good:'Oxygen',pos:e.pos};takeDemandParcel(e,parcel);e.fleeing=true;e.asterRetreatBearing=[.6,0,-.8];e.vel=[-12,0,71];
 const snap=()=>JSON.stringify(crew().map(e=>[e.saffronPatrol,e.patrolSlot,e.patrolGroup,e.pos,e.vel,e.wanderOrder,e.fittingHealth,e.cargo,!!e.fleeing,e.asterRetreatBearing]));
 const before=snap();save();startPilot('free');before===snap()&&p.saffronPatrols.cedarHeartbeat===2.4&&!crew().some(e=>e.patrolSlot===lost)`));
});
test('an airborne pre-survey pilot keeps its chart and existing groups until the next sector visit',()=>{
 const r=visit();
 assert.ok(r(`delete p.ironmereDefenseSurvey;save();startPilot('free');const preserved=!p.ironmereDefenseSurvey&&
 !ironmereLiveLaneZones().includes(ironmereOuterWatchZones[0])&&ironmereTradeTicket(ironmereLaneZones[3],4)===null&&
 ironmereTradeTicket(ironmereKingstonZone,35)==='armored';
 arrive('Leeds');arrive('Manchester');preserved&&p.ironmereDefenseSurvey&&ironmereLiveLaneZones().includes(ironmereOuterWatchZones[0])`));
});
test('a defense wing acquires enemies within 5 km of itself and 2.5 km of its living captain',()=>{
 const r=visit();
 assert.ok(r(`const route=ironmereDefenseRoutes.get(zones[6])[0].route;
 const leader=createSaffronPatroller(route,route.fleet,55,55,0,0,false,[300000,0,0]);
 const wing=createSaffronPatroller(route,route.fleet,56,55,1,0,false,[300001,0,0]);
 const enemy=createSaffronPatroller(newgateDefenders,'newgatePolice',70,70,0,0,false,[302500,0,0]);
 const inside=npcOpponent(wing)===enemy;enemy.pos[0]+=.01;
 const outside=npcOpponent(wing)==null&&npcOpponent(leader)===enemy;
 leader.dead=true;const promoted=npcOpponent(wing)===enemy;
 enemy.pos[0]=wing.pos[0]+5000;
 inside&&outside&&promoted&&npcOpponent(wing)==null`));
});
test('a filed bounty site and the source post-combat delay suppress replacement guards',()=>{
 const r=visit();
 assert.ok(r(`const zone=zones[5];at(zone);const request={zone,pos:flight.pos};
 const occupied={...state,battleCount:4},relief={...state,calmAge:14.999};
 const held=drawIronmereLaneTraffic(request,occupied)===0&&drawIronmereLaneTraffic(request,relief)===0;
 p.mission={source:'job',system:p.system,step:0,def:{steps:[{kind:'bounty',leg:0}]},bounty:{sites:[flight.pos.slice()]}};
 const excluded=drawIronmereLaneTraffic(request,state)===0&&p.mission.newgateBattleSites.length===1;
 held&&excluded&&!crew().length`));
});
