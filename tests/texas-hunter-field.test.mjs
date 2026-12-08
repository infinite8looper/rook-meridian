import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('Texas');const routes=activePatrolRoutes(),state=p.saffronPatrols={system:'Texas',next:0,wait:{}};
 const go=pos=>{flight.pos=pos.slice();flight.vel=[0,0,0];flight.speed=flight.throttle=0};
 const boats=()=>world.filter(e=>!e.dead&&e.saffronPatrol===texasHunterRoute.key);
 const draw=dt=>updateTexasGuildPatrols(routes,state,dt);
 const north=[-110,3800,24800];go(north);`);
 return run;
}

test('South Dallas has a separate five-ship D3 sweep beyond the D4 scrap field with its own density, battle and relief gates',()=>{
 const run=visit();
 assert.ok(run("p.texasHunterSurvey===1&&insideMining(texasHunterField,north)&&!dallasPopulations.some(pop=>insideMining(pop.field,north))"));
 run(`const oldRand=Math.random;Math.random=()=>.25;draw(2.99);const before=state.next;draw(.011);const exact=state.next;
 const hostile=Array.from({length:4},(_,i)=>add('traffic','Hostile '+i,V.add(north,[20*i,900,0]),{aggressed:true}));
 Math.random=()=>.01;draw(3);const battle=state.next;hostile.forEach(e=>e.dead=true);draw(3);
 for(let i=0;i<11;i++)draw(3);const calm=state.next;draw(3);
 const first=boats(),leader=first[0];`);
 assert.ok(run('before===0&&exact===0&&battle===0&&calm===0&&first.length===2'));
 assert.equal(run('JSON.stringify(first.map(e=>[e.pilotLevel,e.faction,e.gunLoadout.length,e.turretLoadout.length]))'),
  JSON.stringify([[3,'Bounty Hunters Guild',4,1],[2,'Bounty Hunters Guild',4,1]]));
 assert.ok(run("first.every(e=>insideMining(texasHunterField,e.pos)&&e.wanderOrder.point.length===3)"));
 run(`go(V.add(leader.pos,[0,95,0]));focusId=leader.id;keyFlight('KeyO',{});const manifest=leader.scanReport;
  keyFlight('F4',{});updateFlight(.02);const snapshots=()=>JSON.stringify(boats().map(e=>[e.pos,e.vel,e.health,e.patrolSlot,e.wanderOrder]));
  const stored=snapshots(),stroke=state.guildHeartbeat;save();startPilot('free');`);
 assert.ok(run("manifest.weapons.length===5&&manifest.destination===texasHunterField.field&&snapshots()===stored&&p.saffronPatrols.guildHeartbeat===stroke&&getE(flight.auto)?.patrolSlot===leader.patrolSlot"));
});

test('the two overlapping field tables share a heartbeat and the original zero-density pockets suppress every covered draw',()=>{
 const run=visit();
 run(`go([-503,4000,61000]);const picks=regionalPopulationRequests(texasHunterNeighbors,flight.pos).map(q=>q.zone.field?.field.field);
 const rand=seeded('second additive Dallas field');let rolls=[.5,.999,.001];Math.random=()=>rolls.length?rolls.shift():rand();
 draw(3);const second=boats().length;
 const pockets=[];for(const [x,y,z,r] of [[252,0,49772,9000],[-40239,0,2986,10000]]){
  go([x+r+9,y,z]);const blocked=texasPopulationVoid(flight.pos),before=state.next;Math.random=()=>0;draw(3);
  go([x+r+11,y,z]);pockets.push([blocked,state.next===before,texasPopulationVoid(flight.pos)]);
 }`);
 assert.equal(run('JSON.stringify(picks)'),JSON.stringify(['South Dallas debris field','South Dallas hunter field']));
 assert.ok(run('second>=2&&second<=3&&pockets.every(([blocked,quiet,outside])=>blocked&&quiet&&!outside)'));
});

test('board exclusion arms at its reached objective and protects every incoming hunter across Continue; old airborne charts update on reentry',()=>{
 const run=visit();
 run(`p.mission={source:'job',system:'Texas',step:0,texasFieldTraffic:true,def:{steps:[{kind:'bounty',leg:0}]},bounty:{sites:[north.slice()]}};
 Math.random=()=>.01;draw(3);const blocked=!boats().length&&texasBattleExclusions().length===1;
 go(V.add(north,[10500,0,0]));Math.random=seeded('hunter on the far side');for(let i=0;i<200&&!boats().length;i++)draw(3);
 const clear=boats().length&&boats().every(e=>dist(e.pos,north)>=10000);save();startPilot('free');
 const persistent=texasBattleExclusions().length===1&&boats().every(e=>dist(e.pos,north)>=10000);
 p.mission=null;delete p.texasHunterSurvey;go(north);save();startPilot('free');const old=!p.texasHunterSurvey;
 arrive('Hudson');arrive('Texas');`);
 assert.ok(run('blocked&&clear&&persistent&&old&&p.texasHunterSurvey===1'));
});

test('an approaching pilot can first draw the northern sweep ahead and then within its two-kilometre neighborhood',()=>{
 const run=visit();
 run(`const tip=[-110,0,16908];const request=(gap,yaw)=>regionalPopulationRequests(texasHunterNeighbors,V.sub(tip,[0,0,gap]),V.basis(yaw)).find(q=>q.zone===texasHunterZone);
 const near=request(1999,Math.PI),ahead=request(3000,0),away=request(3000,Math.PI),far=request(4001,0);`);
 assert.ok(run('near.limit===5&&near.pos[2]===14909&&ahead.limit===1&&ahead.pos[2]===18908&&!away&&!far'));
});
