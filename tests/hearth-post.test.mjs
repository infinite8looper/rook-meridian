import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function flight(){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:1,rank:2,credits:7532,storyWork:{chapter:1,target:13308},port:'Manhattan',homewardRecorded:true,juniperGrid:1,slateSurvey:1,foundryReturnSurvey:1});
 spawnLocal();stationPage('dispatch');
 const contract=jobs().find(j=>j.kind==='Recon sweep');
 startMission('job',0,contract);finishApproach();
 const boat=()=>hearthPacket(),now=()=>postRecord(),restore=()=>{save();startPilot('classic')};
 const ticks=(n)=>{for(let i=0;i<n&&boat();i++)flyPost(boat(),.05)};
 const read=e=>{focusId=e.id;flight.pos=e.pos.slice();scanTarget();updateFieldSurvey(5)};
 const finish=()=>{for(let i=0;i<3;i++)read(obj());flight.pos=obj().pos.slice();updateFieldSurvey(.1);read(obj())};
 const file=()=>{dockAt(obj());surveyHandoff('ask');surveyHandoff('deliver')};
 const initial=p.credits`);
 return run;
}

test('Night Sort holds through survey stages, uses the filed forecast and lands before payment',()=>{
 const run=flight();
 run(`const start=boat().pos.slice();postCommand('send');postCommand('track');hail();ticks(100);
 const held=boat().pos.slice();`);
 assert.ok(run("now().hailed&&!now().cleared&&dist(start,held)>150&&radio.line.includes('sorting window')"));
 run('restore();finish()');
 assert.ok(run("step().fieldHandoff&&dist(boat().pos,held)<.001&&postControls().includes('post:send')"));
 run(`doAction('post:send');postCommand('send');ticks(30);
 const underway=boat().pos.slice();restore()`);
 assert.ok(run("now().early&&dist(boat().pos,underway)<.001&&p.credits===initial&&world.filter(e=>e.hearthPacket).length===1"));
 run(`for(let i=0;i<600&&boat()&&!boat().npcPort;i++)ticks(1);
 const phase=boat()?.npcPort?.phase,age=boat()?.npcPort?.age;restore()`);
 assert.ok(run("phase==='approach'&&boat().npcPort.age===age&&boat().npcPort.port===obj().id"));
 run('ticks(700)');
 assert.ok(run("!boat()&&now().arrived&&p.credits===initial&&step().fieldHandoff"));
 run("file();surveyHandoff('deliver');restore();stationPage('bar')");
 assert.ok(run("!p.mission&&p.credits===initial+contract.reward&&!boat()&&p.hearthPost.arrived"));
 assert.match(run('ui.innerHTML'),/first letter/);
 assert.match(run('ui.innerHTML'),/owe him a number/);
});

test('waiting for Dispatch holds the flight until the archive arrives and persists the inbound ship',()=>{
 const run=flight();
 run("finish();ticks(2000);const waiting=boat().pos.slice();file();restore()");
 assert.ok(run("!p.mission&&now().filed&&!now().early&&now().cleared&&!now().arrived&&dist(waiting,boat().pos)<.01"));
 run("launch();finishApproach();ticks(1400)");
 assert.ok(run("boat()&&boat().trafficHold==='pilot'&&!now().arrived"));
 run("restore();flight.pos=V.add(flight.pos,[0,500,0]);ticks(450);restore()");
 assert.ok(run("p.hearthPost.arrived&&!boat()&&p.credits===initial+contract.reward"));
});

test('a lost tender never respawns or reports a safe landing',()=>{
 const run=flight();
 run("finish();destroyShip(boat(),false);restore();file();restore()");
 assert.ok(run("!boat()&&p.hearthPost.lost&&!p.hearthPost.arrived&&p.lastFieldReport.line.includes('relief flight')"));
 assert.match(run("postWindow()"),/missing/);
});

test('the written weather receipt leaves Kade on air when independent work reaches rank three',()=>{
 const run=flight();
 run(`finish();p.storyWork.target=pilotWorth()+contract.reward-100;
  p.kestrelTable={delivery:'ward',matched:true,labels:[0,1,2]};
  file();`);
 assert.ok(run("p.ashbyInvited&&p.rank===3&&radio.speaker==='Kade'&&radio.line.includes('customs key')"));
 assert.match(run('ui.innerHTML'),/Last field report/);
 run('restore()');
 assert.ok(run("p.ashbyInvited&&p.kestrelTable.delivery==='ward'&&p.log.filter(x=>x.includes('Kade and Ward are waiting')).length===1"));
});
