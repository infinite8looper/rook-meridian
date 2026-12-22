import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function rescue(calls){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');spawnLocal();enterFlight();
  const stages=allStory()[0].steps;
  p.mission={source:'story',index:0,step:stages.findIndex(s=>s.prison),n:0,system:p.system,
   advancePaid:1500,foundryRevision:5,patrol:{outerSweep:true,ships:{}}};
  buildStage(false);
  const liner=world.find(e=>e.rescue);
  if(${calls}){
   flight.pos=V.add(liner.pos,[200,50,-8000]);updateRescueCraft(liner,8000,19);
  }
  flight.pos=V.add(liner.pos,[200,50,-350]);updateRescueCraft(liner,420,.1);
  if(${calls}){
   liner.health=liner.maxHealth*.015;
   for(let i=0;i<100;i++)updateRescueCraft(liner,420,.1);
  }
  for(let i=0;i<8;i++)hurt(world.find(e=>e.rescueAttacker&&!e.dead),1e5,1e5);
  save();startPilot('classic');`);
 assert.ok(run("step().kind==='relief'&&!p.cinderSlip&&!cinderLog()"));
 // Skip the intervening search and depot, keeping this patrol's actual rescue.
 run(`p.mission.step=stages.findIndex(s=>s.homeward);buildStage(false);
  const before=p.credits;dockAt(obj());advanceScene(true);
  const worth=pilotWorth(),paid=p.credits,work=currentStoryWork().target;
  const act=k=>doAction('cinder:'+k);`);
 assert.ok(run("lastPortTab==='dispatch'&&paid===before+3000&&work===worth+3500"));
 return run;
}

for(const [choice,calls,reply] of [['signed',true,'east gantry'],['sealed',false,'gave me Saturday']]){
 test('Cinder 19 · '+choice+' report survives Continue, replies only after landing again and stays in the log',()=>{
  const run=rescue(calls);
  const paper=run('ui.innerHTML');
  assert.match(paper,/Cinder 19 · Correct the rescue report/);
  assert.match(paper,/data-action="cinder:signed"/);
  assert.match(paper,/data-action="cinder:sealed"/);
  assert.equal(paper.includes('Prisoner at the switch'),calls);
  assert.equal(paper.includes('bottles came round'),calls);
  assert.match(paper,/Local contracts/);
  run(`act('keep');act('${choice}');act('${choice==='sealed'?'signed':'sealed'}');act('keep');
   doAction('dock:bar');doAction('dock:dispatch');save();startPilot('classic');`);
  assert.ok(run(`p.cinderSlip.filed==='${choice}'&&!p.cinderSlip.read&&!cinderReplyDue()&&
    p.credits===paid&&pilotWorth()===worth&&currentStoryWork().target===work&&!p.mission&&!p.ashbyInvited`));
  assert.ok(!run('cinderLog()').includes(reply));
  assert.match(run("cinderDesk('dispatch')"),/next landing/);
  run("doAction('launch');finishApproach();act('keep');dockAt(world.find(e=>e.name==='Pittsburgh'));act('keep')");
  assert.ok(run("cinderReplyDue()&&!p.cinderSlip.read&&lastPortTab==='concourse'"));
  assert.match(run('ui.innerHTML'),/Read the reply at Dispatch/);
  assert.match(run('ui.innerHTML'),/The fourth cup/);
  run("doAction('dock:dispatch')");
  assert.ok(run('ui.innerHTML').includes(reply));
  run("act('keep');act('keep');save();startPilot('classic');doAction('log')");
  assert.ok(run(`p.cinderSlip.read&&p.log.filter(line=>line.includes('I kept the reply')).length===1&&
    !cinderDesk('dispatch')&&!cinderDesk('concourse')&&p.credits===paid&&ui.innerHTML.includes('${reply}')`));
 });
}

test('pre-existing patrols can file at Foundry without fabricated radio calls or disturbing signed work',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.port='Pittsburgh';p.chapter=1;spawnLocal();
  const file=()=>doAction('cinder:signed');
  stationPage('dispatch');file();`);
 assert.ok(run('!p.cinderSlip&&!cinderLog()'));
 run(`p.homewardRecorded=true;p.slot='free';stationPage('dispatch');file();
  p.slot='classic';p.port='Manhattan';stationPage('dispatch');file();
  p.port='Pittsburgh';stationPage('concourse');file();`);
 assert.ok(run('!p.cinderSlip'));
 run(`stationPage('dispatch');
  const offer=ui.innerHTML;
  startMission('job',0,jobs()[0]);stationPage('dispatch');
  const job=p.mission,funds=p.credits;
  file();`);
 assert.match(run('offer'),/Ward’s flight sheet/);
 assert.doesNotMatch(run('offer'),/Bridge transmission|bottles came round/);
 assert.ok(run("p.cinderSlip.filed==='signed'&&p.mission===job&&job.source==='job'&&p.credits===funds"));
});
