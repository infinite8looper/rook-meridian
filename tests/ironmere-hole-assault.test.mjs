import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('Manchester');const zones=ironmereOuterWatchZones,route=ironmereGuildHunts.get(zones[2]);
 const state=p.saffronPatrols={system:p.system,next:0,wait:{},cedarHeartbeat:2.31};
 const crew=()=>world.filter(e=>e.saffronPatrol===route.key&&!e.dead);
 const addHunter=(seat,x=300000)=>createSaffronPatroller(route,'hunter',61+seat,61,seat,0,false,[x,0,0]);
 Math.random=seeded('Br02 Guild');`);
 return run;
}

test('only the two hole pools spend their original points on Bounty Hunters',()=>{
 const r=visit();
 assert.deepEqual(Array.from(r(`zones.map(z=>Array.from({length:z.weights.reduce((a,b)=>a+b,0)},(_,i)=>ironmereTradeTicket(z,i+.5)).filter(x=>x==='assault').length)`)),[0,3,2]);
 assert.deepEqual(Array.from(r(`[21.999,22,23.999,24,24.999,25].map(n=>ironmereTradeTicket(zones[1],n))`)),['defend','assault','assault','assault','assault',null]);
 assert.ok(r(`delete p.ironmereHoleHuntSurvey;save();startPilot('free');const legacy=!p.ironmereHoleHuntSurvey&&ironmereTradeTicket(zones[2],22)===null;
 arrive('Leeds');arrive('Manchester');legacy&&ironmereTradeTicket(zones[2],22)==='assault'`));
});

test('a normal arrival fields a D6 Piranha with one or two equipped D5s, O and F4',()=>{
 const r=visit();
 assert.ok(r(`flight.pos=zones[2].center.slice();for(let n=0;n<80&&!crew().length;n++)populateIronmereLaneArrival(flight.pos);
 [2,3].includes(crew().filter(e=>e.patrolGroup===crew()[0].patrolGroup).length)`));
 assert.ok(r(`const flightGroup=crew().filter(e=>e.patrolGroup===crew()[0].patrolGroup);
 flightGroup.every((e,i)=>npcHullSpec(e).registry==='Piranha'&&e.pilotLevel===(i?5:6)&&e.thetaJob===(i?'assault_job':'assault_leader_job')&&
  !e.npcLane&&!e.npcPort&&e.wanderOrder.point.length===3&&
  npcWeaponMounts(e).map(m=>U.guns[m.index].registry).join('/')==='Winchester Mk I/Gunslinger Mk I/Gunslinger Mk II/Gunslinger Mk II/Gunslinger Mk I Turret'&&
  !e.missileStock&&!e.disruptorStock&&!e.mineStock&&e.cmStock===20&&!Object.keys(e.cargo||{}).length)`));
 assert.ok(r(`const leader=flightGroup[0];flight.pos=V.add(leader.pos,[0,20,0]);p.rep[leader.faction]=70;focusId=leader.id;keyFlight('KeyO',{});keyFlight('F4',{});
 leader.scanReport.role==='Guild assault leader'&&leader.scanReport.weapons.length===5&&flight.auto===leader.id`));
});

test('hunters engage the local defenders; the wing waits for its captain and honors both combat radii',()=>{
 const r=visit();
 assert.ok(r(`const c=addHunter(0),w=addHunter(1,300001),gaian=ironmereDefenseRoutes.get(zones[2])[0].route;
 const mark=createSaffronPatroller(gaian,gaian.fleet,74,74,0,0,false,[302500,0,0]);
 const idle=npcOpponent(w)==null&&npcOpponent(c)===mark;c.ironmereEngaged=true;
 const watching=npcOpponent(w)===mark;mark.pos[0]+=.01;
 const limit=npcOpponent(w)==null&&npcOpponent(c)===mark;c.dead=true;
 const promoted=npcOpponent(w)===mark;mark.pos[0]=w.pos[0]+5000;
 idle&&watching&&limit&&promoted&&npcOpponent(w)==null`));
});

test('fitted breakoff, commander loss, issued escape bearing and recovered cargo survive Continue',()=>{
 const r=visit();
 const result=r(`const c=addHunter(0),w=addHunter(1,300001),lost=addHunter(2,300002);lost.dead=true;flight.pos=[300001,500,700];
 const fraction=(e,n)=>{e.health=e.maxHealth*n;e.shield=e.maxShield*n};
 fraction(c,.101);fraction(w,.201);const held=!thetaDamageBreakoff(c)&&!thetaDamageBreakoff(w);
 fraction(c,.099);fraction(w,.199);const wounded=thetaDamageBreakoff(c)&&thetaDamageBreakoff(w);fraction(w,1);
 c.fleeing=true;c.asterRetreatBearing=[.6,0,-.8];const inherited=updateNpcEscape(w,.02)&&w.fleeing&&w.asterRetreatBearing.join()===c.asterRetreatBearing.join();
 const parcel={amount:2,good:'Oxygen',pos:c.pos};takeDemandParcel(c,parcel);c.ironmereEngaged=true;
 const snapshot=()=>JSON.stringify(crew().map(e=>[e.patrolSlot,e.health,e.shield,e.ironmereEngaged,e.fleeing,e.asterRetreatBearing,e.pos,e.vel,e.cargo]));
 const before=snapshot();save();startPilot('free');[held,wounded,inherited,before===snapshot(),crew().length,p.saffronPatrols.cedarHeartbeat]`);
 assert.deepEqual(Array.from(result),[true,true,true,true,2,2.31]);
});
