import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(storage=new Map()){
 const {run}=game({storage});run(`arrive('Texas');p.rep.Xenos=70;
 const path=texasXenoFieldRoute,holeside=laneRoutePort('hole:Hudson'),zones=texasXenoFieldZones,
  members=()=>world.filter(e=>e.saffronPatrol===path.key&&!e.dead);
 const ledger=p.saffronPatrols??={system:p.system,next:0,wait:{}};
 const sample=(n,at=zones[n].center)=>drawHudsonEncounter({zone:zones[n],pos:at,arrival:true},ledger);
 Math.random=seeded('Aldrin field fixtures');`);return run;
}
test('the Aldrin field patrol joins the five original cylinders to the one hole, separate from their physical discovery bounds',()=>{
 const run=visit();
 assert.ok(run(`path.guideLegs.every((leg,i)=>dist(leg[1],path.guideLegs[(i+1)%5][0])<1e-5)&&
  dist(path.guideLegs[0][0],V.mix(path.legs[0][0],path.legs[4][1],.5))<1e-5&&
  dist(path.guideLegs[0][0],holeside.pos)<500&&zones.every(z=>z.repop===90&&z.density===3&&z.relief===30&&z.battle===4)`));
 assert.deepEqual(JSON.parse(run('JSON.stringify(zones.map(z=>z.center.map(Math.round)))')),
  [[10695,0,71725],[27753,0,54955],[22441,0,41672],[12868,0,51174],[4047,0,64713]]);
 assert.ok(run(`activePatrolSegments().filter(seg=>seg.key.startsWith(path.key+'/')).every(seg=>JSON.stringify(seg.weights)==='[["Xenos",10]]')&&
  zones.every(z=>insideSaffronLeg(path.legs[z.leg],V.add(z.center,[0,750,0]))&&!insideSaffronLeg(path.legs[z.leg],V.add(z.center,[0,750.1,0])))`));
});
test('field captains and wingmen take the pirate patrol jobs, stay with a damaged hull and flee when both Scorpions are lost',()=>{
 const run=visit();
 run(`flight.pos=V.add(zones[3].center,[0,650,0]);const counts=new Set();
 for(let i=0;i<30&&counts.size<2;i++){counts.add(sample(3));for(const e of members())e.dead=true}
 sample(3);const group=members(),captain=group[0],wing=group[1];
 wing.shield=0;wing.health=1;captain.fleeing=true;const holds=!thetaDamageBreakoff(wing);
 wing.fittingHealth={'0':0};const oneGun=!thetaDamageBreakoff(wing);wing.fittingHealth['1']=0;
 const foe=add('traffic','Enemy of the Xenos',V.add(wing.pos,[0,0,4999]),{faction:'Liberty Navy',model:5,r:8,health:100});
 const acquired=saffronOpponent(wing,'xeno')===foe,breaks=updateNpcEscape(wing,.01);
 foe.pos=V.add(wing.pos,[0,0,5000]);
 const distant=saffronOpponent(wing,'xeno')!==foe;`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([...counts].sort())')),[2,3]);
 assert.ok(run(`group.every(e=>e.pilotLevel===(e.patrolPlace?2:3)&&e.thetaJob===(e.patrolPlace?'patrol_job':'patrol_leader_job')&&
  e.faction==='Xenos'&&e.model===0&&e.gunLoadout.map(i=>U.guns[i].registry).join(',')==='Scorpion,Scorpion'&&
  e.shieldType==='Molecular'&&e.cmStock===20&&e.disruptorStock===0&&!e.mineStock)&&holds&&oneGun&&acquired&&breaks&&distant`));
});
test('a reached job exclusion protects the field and an older airborne chart gains the route only on a clean visit',()=>{
 const storage=new Map(),run=visit(storage);
 run(`flight.pos=zones[3].center.slice();p.mission={source:'job',texasFieldTraffic:true,system:'Texas',step:0,
  def:{steps:[{kind:'bounty',leg:0}]},bounty:{sites:[flight.pos.slice()]}};
 const quiet=sample(3)===0;delete p.texasXenoFieldSurvey;p.mission=null;save();`);
 assert.ok(run('quiet'));const {run:cold}=game({storage,startFree:false});
 cold(`startPilot('free');const legacy=activePatrolSegments().length;arrive('Hudson');arrive('Texas')`);
 assert.ok(cold('legacy===54&&activePatrolSegments().length===59&&p.texasXenoFieldSurvey===1'));
 cold(`p.mission={source:'story'}`);assert.ok(cold('!texasDistrictZones(texasXenoFieldZones[2].center)'));
});
test('each course direction finishes at the physical Hudson hole with the living wing intact on the preceding saved approach',()=>{
 for(const reverse of [false,true]){
  const storage=new Map(),run=visit(storage);
  run(`const leg=${reverse?0:4};flight.pos=V.add(path.guideLegs[0][0],[0,650,0]);
   for(let i=0;i<100;i++){sample(leg,flight.pos);if(members().some(e=>e.patrolReverse===${reverse}))break;for(const e of members())e.dead=true}
   const crew=members().filter(e=>e.patrolReverse===${reverse}),id=crew[0].patrolGroup;
   const read=()=>crew.map(e=>[e.pos,e.vel,e.patrolPlace,e.thetaJob,e.thetaEnd]);for(let i=0;i<2;i++)for(const e of crew)flySaffronPatrol(e,.04);
   const receipt=JSON.stringify(read());save();`);
  const {run:cold}=game({storage,startFree:false});cold(`startPilot('free');const group=world.filter(e=>e.saffronPatrol==='li04/xenos2'&&e.patrolGroup===${run('id')});
   const restored=JSON.stringify(group.map(e=>[e.pos,e.vel,e.patrolPlace,e.thetaJob,e.thetaEnd]));
   const mouth=holeDockMount(laneRoutePort('hole:Hudson'));for(let i=0;i<2200&&group.some(e=>!e.dead);i++)for(const e of group)if(!e.dead)flySaffronPatrol(e,.05);`);
  assert.equal(cold('restored'),run('receipt'));
  assert.ok(cold('group.length>=2&&group.every(e=>e.dead&&dist(e.pos,mouth)<holeDockSphereRadius)'));
 }
});

test('a naturally drawn patrol flies all five joined legs in order and takes its wing through Aldrin',()=>{
 const run=visit();
 run(`flight.pos=V.add(holeside.pos,[0,620,0]);
 for(let i=0;i<90&&!members().some(e=>!e.patrolReverse);i++){
  sample(0,flight.pos);for(const e of members())if(e.patrolReverse)e.dead=true;
 }
 const crew=members(),captain=crew[0],legs=new Set();let seconds=0;
 for(;seconds<1000&&crew.some(e=>!e.dead);seconds+=.2){
  legs.add(captain.patrolLeg);for(const e of crew)if(!e.dead)flySaffronPatrol(e,.2);
 }`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([...legs])')),[0,1,2,3,4]);
 assert.ok(run('seconds>150&&crew.length>=2&&crew.every(e=>e.dead&&dist(e.pos,holeDockMount(holeside))<150)'));
});
