import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function search(lost){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'California',chapter:3,rank:6,copperSurvey:1,borderSurvey:1,port:'Willard Research Station'});
 p.visited.push(p.system);spawnLocal();stationPage('dispatch');
 const normal=jobs().map(j=>j.title).join(),funds=p.credits;
 p.paleWatch={hulls:{cruiser0:72,guard:${lost?0:61}},balance:${lost?2000:3000},deduction:${lost?1000:0},copy:'yard'};
 const read=key=>{const site=world.find(e=>e.surveySite===key);focusId=site.id;flight.pos=site.pos.slice();scanTarget();updateFieldSurvey(5)};
 const reload=()=>{save();startPilot('classic')};
 const choose=k=>doAction('surveyhandoff:'+k);`);
 return run;
}
for(const [lost,origin] of [[true,'Bellwether'],[false,'the lab']]){
 test('a borrowed suit from '+origin+' survives Continue in the tractor beam and pays after identification',()=>{
  const run=search(lost);
  assert.equal(run("jobs()[0].paleSearch"),origin);
  assert.ok(run("jobs().slice(1).map(j=>j.title).join()===normal"));
  run("doAction('job:0');finishApproach();read('rim');read('deep');reload();read('north')");
  assert.ok(run("step().livePod&&obj().physicalPod&&dist(obj().pos,p.mission.fieldSurvey.sites.source)<50"));
  assert.equal(run('contactClass(obj())'),'Life sign');
  assert.ok(run("surveyReceiverHTML().includes('surveyplot:pod')&&surveyReceiverHTML().includes('Tractor pod')"));
  run("surveyPlot('pod')");
  assert.ok(run("flight.autoMode==='goto'&&flight.auto===obj().id&&target()===obj()"));
  run(`flight.pos=V.add(obj().pos,[0,0,740]);collect(true);updateSalvageTractor(.55);
   const haul=obj().tractor.haul;reload()`);
  assert.ok(run('haul>0&&obj().tractor?.haul===haul&&!p.mission.fieldSurvey.survivor'));
  run("updateSalvageTractor(10);reload()");
  assert.ok(run("step().kind==='dock'&&p.mission.fieldSurvey.survivor&&!p.mission.prisoner"));
  run("dockAt(obj());choose('deliver');choose('jori');choose('mina');reload();stationPage('dispatch')");
  assert.ok(run("surveyDeskReady()&&surveyDeskBody().includes('Look underneath')&&p.credits===funds"));
  run("choose('tag');reload();stationPage('dispatch')");
  assert.ok(run("surveyDeskBody().includes('Jori Olt')&&p.credits===funds"));
  run("choose('jori');choose('jori');reload()");
  assert.equal(run('p.paleWatch.rescue'),origin);
  assert.ok(run("surveyReceiptBody().includes('Dad?')&&surveyReceiptBody().includes('Mina Olt')"));
  assert.ok(run("!p.mission&&p.credits===funds+4600&&p.contracts===1&&!jobs().some(j=>j.paleSearch)&&paleWatchLog().includes('Mina')"));
 });
}

test('diverting to local medics closes the search without learning the name or claiming the fee',()=>{
 const run=search(true);
 run(`delete p.paleWatch.copy;doAction('job:0');finishApproach();read('rim');read('deep');read('north');
  flight.pos=V.add(obj().pos,[0,0,740]);collect(true);updateSalvageTractor(10)`);
 assert.ok(run('p.mission.fieldSurvey.survivor&&!abandonContract()'));
 run(`p.port='Los Angeles';stationPage('dispatch')`);
 assert.ok(run("dispatchBody().includes('forfeit fee')"));
 run("doAction('abandon');p.port='Willard Research Station';reload()");
 assert.ok(run("p.credits===funds&&!p.mission&&!p.contracts&&!paleSearchJob()"));
 assert.ok(run("paleWatchLog().includes('local medics')&&!/Mina|Jori|Balance paid/.test(paleWatchLog())&&!paleWatchEvidence()"));
});
