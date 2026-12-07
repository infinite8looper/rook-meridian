import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function launchPilot(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',port:'Prison Station Mitchell',prisonSurvey:1,iversAboard:true,wardRecorder:'Kade',credits:23500});
 p.mission={source:'story',index:10,step:8,system:p.system,rescueRevision:1,
  prisonWing:{strider:{},tender:{},kade:{},ward:{},selvedge0:{missileStock:1},cruiserEscort0:{health:120}}};
 const entry=campaignCheckpoints.find(e=>e.id==='campaign-33110'),row=()=>campaignSave(entry),backup=()=>campaignSave(entry,true);
 const openSaves=()=>doAction('saves'),loadRecord=id=>{openSaves();doAction('loadpilot:'+id)};
 const takeOff=()=>{spawnLocal();flight.pos=berthFrame(laneRoutePort(p.port)).exit;finishLaunch()};
 const mark=[65165,0,15065],state=()=>p.mission.expeditionState,atMark=()=>dist(flight.pos,mark)<.01;`);
 return run;
}

test('the ward launch files Flee from Prison and keeps a separate ordinary Continue for the surviving wing',()=>{
 const run=launchPilot();
 assert.equal(run('row()'),null);
 run('takeOff();const live=flight.pos.slice();save();doAction("slot:classic");');
 assert.equal(run("dist(flight.pos,live)<.01&&!expeditionShip('selvedge1')&&expeditionShip('cruiserEscort0').health===120"),true);
 assert.equal(run('row()?.name'),'Mission 11: Flee from Prison');
 run("p.credits+=700;loadRecord(entry.id)");
 assert.equal(run("atMark()&&V.len(flight.vel)===0&&expeditionShip('cruiserEscort0').health>120&&expeditionShip('selvedge3')!=null"),true);
 assert.equal(run("row().pilot.credits===23500&&backup().pilot.credits===24200&&!!state().prisonCheckpoint"),true);
 run("loadRecord(entry.id);const saved=backup().pilot.credits;p.missiles=0;mode='dead';respawn();");
 assert.equal(run('saved===24200&&atMark()&&p.missiles===12&&!state().prisonCheckpoint.mission.expeditionState.prisonCheckpoint'),true);
 run("loadRecord(entry.recovery)");
 assert.equal(run("p.credits===24200&&!expeditionShip('selvedge1')&&dist(flight.pos,live)<.01"),true);
});

test('older launch retries promote once, and damaged, unrelated or deleted records stay out of the list',()=>{
 const run=launchPilot();
 run(`takeOff();const point=state().prisonCheckpoint;
 localStorage.removeItem(entry.key);openSaves();const migrated=ui.innerHTML.includes('loadpilot:'+entry.id);
 doAction('deletepilot:'+entry.id);openSaves();const removed=!row();
 localStorage.removeItem(entry.key);
 const invalid=[q=>q.mission.step=6,q=>q.system='New York',q=>q.loc.pos=[0,0,0],q=>q.mission.expeditionState.prisonEscape.clock=1,q=>q.mission.expeditionState.ships.tender.pos=[0]];
 const rejected=invalid.every(change=>{const q=JSON.parse(JSON.stringify(point));change(q);state().prisonCheckpoint=q;openSaves();return !row()});`);
 assert.ok(run('migrated&&removed&&rejected'));
});
