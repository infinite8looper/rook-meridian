import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function launch(route,skipAt){
 const run=wagerVisit();
 run(`reach('door');reply('watch');reach('offer');reply('sign');reach(null);
 p.port='Bellwether Mine';p.bellSurvey=true;p.oreApproach='${route}';p.greyhavenSurvey=true;
 p.mission.step=ClassicStory[5].steps.findIndex(s=>s.bellRoom==='mine');spawnLocal();stationPage('bell');
 for(let i=0;i<15&&bellRoom();i++)doAction(bellLines('mine')[p.mission.bellLine]==='stop'?'bell:print':'bell:next');
 resume();doAction('launch');
 for(let i=0;i<1200&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.1);
 renderBerthView=()=>{};
 const quillTransport=()=>bellShip('quill'),launchGap=()=>dist(quillTransport().pos,flight.pos);
 let minimumDepartureGap=Infinity;
 for(let frame=0;frame<600&&mode==='approach';frame++){
  if(flight.sequence.t>=${skipAt})finishApproach();else approachFrame(1/30);
  minimumDepartureGap=Math.min(minimumDepartureGap,launchGap());
 }`);
 assert.equal(run('mode'),'flight');
 return run;
}

for(const route of ['survey','outer'])test('skipping the '+route+' departure keeps the Long Measure ahead of the pilot',()=>{
 const reference=launch(route,Infinity);
 assert.ok(reference('minimumDepartureGap>100'));
 const exit=reference('quillTransport().pos.slice()');
 for(const at of [0,1.5]){
  const run=launch(route,at);
  assert.ok(run('minimumDepartureGap>100'),'clear the transport when skipping after '+at+' s');
  assert.ok(run('dist(quillTransport().pos,'+JSON.stringify(exit)+')<3'));
  run('resume()');
  assert.ok(run('launchGap()>100'));
 }
});

test('a hidden convoy attacker does not get a named objective before the receiver acquires it',()=>{
 const run=launch('survey',0);
 run("keyFlight('KeyN',{});keyFlight('F2',{});advanceUntil(()=>bellState().phase==='run',50)");
 assert.match(run('brief()'),/Lead Quill/);
 run("keyFlight('KeyN',{});keyFlight('F2',{});advanceUntil(()=>bellState().phase==='ambush',50)");
 assert.equal(run('bellState().phase'),'ambush');
 assert.ok(run('obj()===quillTransport()'));
 assert.doesNotMatch(run('brief()'),/gunboat/i);
 run("advanceUntil(()=>obj()?.gunboat,5)");
 assert.ok(run('obj()?.gunboat&&sensorVisible(obj())'));
 assert.match(run('brief()'),/gunboat/);
});
