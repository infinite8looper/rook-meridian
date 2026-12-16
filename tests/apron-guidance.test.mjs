import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

for(const [reply,question,clue] of [['duty','buyer',/tailor ticket/],['freedom','ledger',/bent ladder rung/]]){
 test('Hearth apron follows '+reply+' through a postponed plan, '+question+' and the changed route',()=>{
  const {run}=game({startFree:false});
  run(`mountViewer=()=>{};renderPortVista=()=>{};showHome();
   p=newPilot('classic');Object.assign(p,{chapter:3,rank:7,port:'Manhattan',system:'New York',striderReply:'${reply}',sunwardWitness:'saved'});
   spawnLocal();startMission('story',3);
   const follow=when=>{for(let i=0;i<18&&!when();i++)departureAction('next')};
   const endTalk=()=>follow(()=>p.mission.departure.line===departureDialogue(p.mission.departure).length-1);
   const resume=()=>{stationPage('concourse');save();startPilot('classic')};`);
  assert.doesNotMatch(run('assignmentText()'),/five years|Kez/);
  assert.equal(run('departureDialogue(p.mission.departure)[2][1]'),run(`departureTalk.${reply==='duty'?'captainDuty':'captainFreedom'}[1]`));
  run('endTalk()');
  assert.match(run('assignmentText()'),/five years.*yesterday.*Read Kade/);
  run("departureAction('review');departureAction('later');follow(()=>!p.mission)");
  assert.match(run('independentBrief()'),/Concourse.*Meet Kade/);
  run("doAction('acceptstory');endTalk();departureAction('review');resume()");
  assert.match(run('assignmentText()'),/Return to the ship.*decline.*proposed fee/);
  run("departureAction('open');departureAction('join');follow(()=>p.mission.departure.room==='witness');endTalk()");
  assert.match(run('assignmentText()'),/Ask how he found you or who wanted the stone/);
  run(`departureAction('${question}');resume()`);
  assert.match(run('assignmentText()'),/Return to the ship.*Hear his account/);
  run("departureAction('open');follow(()=>p.mission.departure.room==='officer');endTalk()");
  assert.match(run('assignmentText()'),/Stow Kez/);
  run("departureAction('leave');resume()");
  assert.match(run('assignmentText()'),clue);
  assert.match(run('assignmentText()'),/Greyfin has to wait.*Launch.*badlands/);
  run("launch();finishApproach();keyFlight('KeyN',{});keyFlight('F2',{})");
  assert.equal(run("getE(flight.auto)===escapeObjective()&&cordonClosed(escapeObjective())"),true);
  assert.match(run('assignmentText()'),/Go To/);
  run("for(let i=0;i<2100&&escapeState().phase==='launch';i++)updateFlight(.05)");
  assert.match(run('assignmentText()'),/warrant closed Juniper.*Resolute/);
  assert.ok(run("p.havenWarrant&&mode==='flight'&&!escapeState().warned"));
 });
}
