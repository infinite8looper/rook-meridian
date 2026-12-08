import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function wayfarerPilot(step){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Magellan',chapter:3,port:null,wayfarerSurvey:1});
 p.mission={source:'story',index:3,step:${step},system:p.system,n:0,departureRevision:2,lanternDeparture:{branch:'after'}};
 spawnLocal();enterFlight();let s=outlawState();
 const marks=()=>world.filter(wayfarerMarked).map(e=>e.outlawRole||e.lanternGuide||'mine').sort().join(',');
 const again=()=>{save();startPilot('classic');s=outlawState()};`);
 return run;
}

test('Wayfarer marks all eight warrants on the completed challenge, then Bell separately, while preserving another selected contact',()=>{
 const run=wayfarerPilot(4);
 run(`flight.pos=V.add(laneRoutePort('gate:New York').pos,[199,0,0]);updateOutlaw(.1);updateOutlaw(3.01);
 const before=marks();const u=s.ice;u.sent=u.hail=true;
 maneuver('formation',outlawShip('kade'));focusId=outlawShip('cutter1').id;
 u.heard.push('answerWrit');updateOutlaw(.01);const warrants=marks(),lock=target().outlawRole;
 u.heard.push('join');const joined=marks();u.signalAt=0;const mine=marks();
 const designation=contactDesignation(outlawShip('wing4'));
 again();const restored=marks(),separateLock=target()?.outlawRole==='cutter1'&&getE(flight.auto)?.outlawRole==='kade';
 clearFlightTarget();again();const cleared=focusId==null&&getE(flight.auto)?.outlawRole==='kade';`);
 assert.equal(run('before'),'kade');
 assert.equal(run('warrants'),'kade,wing0,wing1,wing2,wing3,wing4,wing5,wing6,wing7');
 assert.equal(run('joined'),'cutter0,'+run('warrants'));
 assert.equal(run('mine'),run('warrants').replace('kade,','kade,mine,'));
 assert.equal(run('restored'),run('mine'));assert.equal(run('lock'),'cutter1');assert.match(run('designation'),/marked/);
 assert.ok(run('separateLock&&cleared'));
});

test('the Lantern sortie exchanges the mine for Kade at fourteen seconds and marks only surviving raiders after her transmission',()=>{
 const run=wayfarerPilot(6);
 run(`const initial=marks();s.age=13.99;s.raid.launchKade=true;buildLanternRaid(s);
 const pilot=raidShips().find(e=>e.outlawRole==='kade');pilot.docked=false;delete pilot.npcPort;
 const justBefore=marks();s.age=14;s.raid.incoming=true;buildLanternRaid(s);
 const beforeRadio=marks();s.raid.heard.push('artifact');const all=marks();
 const down=outlawShip('wing2');hurt(down,1e6,1e6,'pulse',false);const survivors=marks();
 again();const restored=marks();focusId=raidPort().id;const oldLock=focusId;s.open=true;selectOutlawObjective();const afterSplit=marks(),kept=focusId===oldLock&&obj()===surveyGate('Leeds');
 p.mission=null;const free=marks();`);
 assert.equal(run('initial'),'mine');assert.equal(run('justBefore'),'mine');
 assert.equal(run('beforeRadio'),'kade');assert.equal(run('all'),'kade,wing0,wing1,wing2,wing3');
 assert.equal(run('survivors'),'kade,wing0,wing1,wing3');assert.equal(run('restored'),run('survivors'));
 assert.equal(run('afterSplit'),'wing0,wing1,wing3');assert.ok(run('kept'));assert.equal(run('free'),'');
});
