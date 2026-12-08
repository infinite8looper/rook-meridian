import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function sector(storage=new Map()){
 const {run}=game({storage});
 run(`arrive('Texas');p.rep.Xenos=70;Math.random=seeded('Texas assault paths');
 const [western,eastern]=texasAssaultRoutes;
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}};
 const raidMembers=id=>world.filter(e=>!e.dead&&e.saffronPatrol&&e.patrolGroup===id);
 const nearRoute=(route,leg)=>texasAssaultZones.find(z=>z.role===route&&z.leg===leg);
 const sampleWing=(route,leg,pos,select=()=>true)=>{
  const zone=nearRoute(route,leg);flight.pos=V.add(pos,[0,650,0]);
  for(let n=0;n<200;n++){
   const id=state.next;
   drawHudsonEncounter({zone,pos,arrival:true},state);
   const crew=raidMembers(id);
   if(crew.length&&select(crew[0]))return crew;
   for(const e of crew)e.dead=true;
  }
  throw Error('No eligible wing at '+leg);
 };`);
 return run;
}

test('thirteen original chart volumes produce nineteen ordered traversals and preserve the separate lane raid',()=>{
 const run=sector();
 assert.deepEqual(JSON.parse(run('JSON.stringify(texasAssaultZones.map(z=>z.traversals))')),
  [[0,14],[1,13],[2,12],[3,11],[4,10],[5,9],[6],[7],[8],[0],[1],[2],[3]]);
 assert.ok(run(`texasAssaultZones.every(z=>z.density===3&&z.repop===90&&z.battle===4&&z.relief===30&&z.encounters[0][1]===29)&&
  activePatrolSegments().filter(s=>s.key.startsWith(western.key+'/')||s.key.startsWith(eastern.key+'/')).length===13&&
  dist(eastern.guideLegs[3][1],laneRoutePort('LPI Huntsville').pos)<1000&&
  dist(western.guideLegs[3][1],laneRoutePort('hole:California').pos)<3100&&
  dist(western.guideLegs[10][1],laneRoutePort('hole:California').pos)<3100&&
  currentPatrolRoute('li04/xenos3/lane-raid/3').laneRaid&&!eastern.laneRaid`));
});

test('a shared western cylinder can generate either traversal and either docking object for the whole group',()=>{
 const run=sector();
 run(`const zone=nearRoute(western,3),ends=new Set(),legs=new Set(),sizes=new Set();
  for(let i=0;i<100;i++){
   const crew=sampleWing(western,3,zone.center),captain=crew[0],outlet=thetaPatrolDestination(captain,western);
   if(!crew.every(e=>e.thetaEnd===captain.thetaEnd&&e.patrolLeg===captain.patrolLeg&&thetaPatrolDestination(e,western)===outlet))
    throw Error('wing diverged before entering its patrol');
   ends.add(captain.thetaEnd);legs.add(captain.patrolLeg);sizes.add(crew.length);for(const e of crew)e.dead=true;
   if(ends.size===4&&legs.size===2&&sizes.size===2)break;
  }`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([...ends].sort((a,b)=>a-b))')),[0,4,11,15]);
 assert.deepEqual(JSON.parse(run('JSON.stringify([...legs].sort((a,b)=>a-b))')),[3,11]);
 assert.deepEqual(JSON.parse(run('JSON.stringify([...sizes].sort())')),[3,4]);
});

test('the western wing shares its mid-route outlet and survives cold Continue before physically taking the California hole',()=>{
 const storage=new Map(),run=sector(storage);
 run(`const fix=western.guideLegs[3][1],crew=sampleWing(western,3,fix,e=>e.thetaEnd===4&&e.patrolLeg===3&&!e.patrolReverse);
 const snapshot=xs=>JSON.stringify(xs.map(e=>[e.patrolSlot,e.pos,e.vel,e.patrolLeg,e.patrolReverse,e.thetaEnd,e.pilotLevel,e.thetaJob,e.health,e.shield,e.cmStock]));
 crew[1].health-=7;crew.at(-1).dead=true;
 const live=crew.filter(e=>!e.dead);const before=snapshot(live);
 const hole=thetaPatrolDestination(crew[0],western);save();`);
 assert.ok(run(`crew.length>=3&&crew.length<=4&&live.every(e=>e.thetaEnd===4&&e.gunLoadout.length===2&&e.pilotLevel===(e.patrolPlace?2:3))&&hole.destination==='California'`));
 const {run:cold}=game({storage,startFree:false});
 cold(`startPilot('free');const group=world.filter(e=>e.saffronPatrol==='li04/xenos1'&&!e.dead);
 const restored=(${run('snapshot.toString()')})(group);
 const outlet=holeDockMount(laneRoutePort('hole:California'));
 for(let i=0;i<3000&&group.some(e=>!e.dead);i++)for(const e of group)if(!e.dead)flySaffronPatrol(e,.05);`);
 assert.equal(cold('restored'),run('before'));
 assert.ok(cold('group.length>=2&&group.every(e=>e.dead&&dist(e.pos,outlet)<150)'));
});

test('Huntsville turns back an outward patrol which then flies all four return legs and leaves via the Hudson mouth',()=>{
 const run=sector();
 run(`const crew=sampleWing(eastern,3,V.mix(...eastern.guideLegs[3],.5),e=>!e.patrolReverse);
 const cap=crew[0],legs=new Set(),mouth=holeDockMount(laneRoutePort('hole:Hudson'));let seconds=0;
 for(;seconds<900&&crew.some(e=>!e.dead);seconds+=.2){
  legs.add((cap.patrolReverse?'-':'+')+cap.patrolLeg);
  for(const e of crew)if(!e.dead)flySaffronPatrol(e,.2);
 }`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([...legs])')),['+3','-3','-2','-1','-0']);
 assert.ok(run('seconds>100&&crew.every(e=>e.thetaEnd===0&&e.dead&&dist(e.pos,mouth)<150)'));
});

test('pre-survey airborne charts and signed job battle exclusion survive Continue',()=>{
 const storage=new Map(),run=sector(storage);
 run(`delete p.texasXenoAssaultSurvey;const where=texasAssaultZones[3].center;flight.pos=where.slice();
 p.mission={source:'job',texasFieldTraffic:true,system:'Texas',step:0,def:{steps:[{kind:'bounty',leg:0}]},bounty:{sites:[where.slice()]}};
 const blocked=drawHudsonEncounter({zone:texasAssaultZones[3],pos:where,arrival:true},state)===0;
 p.mission=null;save();`);
 assert.ok(run('blocked'));
 const {run:cold}=game({storage,startFree:false});
 cold(`startPilot('free');const old=activePatrolSegments().length;arrive('Hudson');arrive('Texas');`);
 assert.ok(cold('old===59&&activePatrolSegments().length===72'));
});

test('disarming the wing breaks off an assault and a West Dallas salvage hull can maneuver in the same fight',()=>{
 const run=sector();
 run(`const fix=western.guideLegs[3][1],group=sampleWing(western,3,fix);
 const wing=group[1];wing.fittingHealth={'0':0};const armed=!thetaDamageBreakoff(wing);
 wing.fittingHealth['1']=0;const breaking=thetaDamageBreakoff(wing);
 const service=currentPatrolRoute('li04/west-dallas/junker-scavenger');
 const hauler=createSaffronPatroller(service,'junker',2000,2000,0,0,false,V.add(group[0].pos,[170,0,0]));
 p.rep.Junkers=-100;flight.pos=V.add(hauler.pos,[0,0,250]);
 const was=hauler.pos.slice();updateFlight(.04);`);
 assert.ok(run('armed&&breaking&&hauler.hullIndex===-1&&hauler.npcHull&&hauler.pos.every(Number.isFinite)&&dist(hauler.pos,was)>0'));
});
