import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function clearDepot(lost=[]){
 const {run}=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
  p.mission={source:'story',index:0,step:12,n:0,system:p.system,foundryRevision:5};buildStage(false);
  const s=p.mission.assault,r=s.rally,center=patrolAnchor(step());
  Object.assign(s,{approach:'base',engaged:true,inbound:true,destroyed:true,down:[0,1,2,3,4]});
  Object.assign(r,{age:100,heard:3,impactAt:30,blastAt:43,voiceUntil:0,runJoined:true});r.wings.released=true;
  restoreDepotFlights(s);for(const slot of ${JSON.stringify(lost)}){const e=depotRallyShip(slot);e.dead=true;depotRallyLoss(e)}
  const old=depotRallyShip(3);old.torpedoStock=1;old.fittingHealth={depotTube:110};old.health=216;
  updateDepotAssault(.05);let state=p.mission.patrol;
  const watch=()=>state.wreckPatrol,actor=role=>patrolActor(role);
  function reload(){save();startPilot('classic');state=p.mission.patrol}
  function move(role,dt=.05){movePatrolActor(actor(role),dt)}
 `);
 return run;
}

test('surviving depot ships form both wreck patrols on the independent retail clocks',()=>{
 const run=clearDepot();
 assert.equal(run("step().homeward&&actor('kiln1')===old&&depotGuardRoles.filter(actor).length===5"),true);
 run(`tickReturnFlight(2.99);move('slate0');move('kiln1');const held=!watch().slate&&!watch().kiln;
  tickReturnFlight(.01);move('slate1');move('slate2');
  const joined=['slate1','slate2'].every(role=>actor(role).slotLeader===actor('slate0').id);
  tickReturnFlight(4.99);const deltaWait=!watch().kiln;
  tickReturnFlight(.01);move('kiln1');const kiln=actor('kiln1').slotLeader===actor('kiln0').id;
  watch().slate.leg=3;watch().kiln.leg=2;tickReturnFlight(25);
  const slateRepeat=watch().slate.order===1&&watch().slate.leg===0&&watch().kiln.leg===2;
  tickReturnFlight(5);reload();`);
 assert.ok(run('held&&joined&&deltaWait&&kiln&&slateRepeat'));
 assert.equal(run('watch().kiln.course'),'counterclockwise');
 assert.equal(run('watch().kiln.leg'),0);
 assert.equal(run("actor('kiln1').torpedoStock===1&&actor('kiln1').fittingHealth.depotTube===110&&actor('kiln1').health===216&&actor('kiln1').maxHealth===240"),true);
 run(`const lead=actor('kiln0');lead.pos=V.add(center,[663,100,-279]);move('kiln0');
  const firstLeg=watch().kiln.leg,before=lead.pos.slice(),destination=V.add(center,[-802,150,-1914]);
  for(let i=0;i<20;i++)move('kiln0',.1);reload();`);
 assert.equal(run('firstLeg'),1);
 assert.equal(run('watch().kiln.leg'),1);
 assert.ok(run("dist(actor('kiln0').pos,destination)<dist(before,destination)&&!actor('kiln0').cruise"));
 assert.deepEqual(Array.from(run('depotGuardCourses.counterclockwise.at(-1)')),[663,150,-279]);
});

test('the first surviving Slate pilot receives the formation order and an absent leader never receives the thirty-second reissue',()=>{
 for(const lost of [[0],[0,1]]){
  const run=clearDepot(lost);
  run(`tickReturnFlight(3);watch().slate.leg=3;tickReturnFlight(30);reload();`);
  assert.equal(run('watch().slate.lead'),lost.length===1?'slate1':'slate2');
  assert.equal(run('watch().slate.leg'),3);
  assert.equal(run('watch().slate.order'),0);
  assert.equal(run("actor('slate0')"),undefined);
 }
});
