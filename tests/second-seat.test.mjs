import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

function verdict(){
 const {run}=game();
 run(`mountViewer=renderPortVista=renderWorld=overlayFlight=resizeOverlay=()=>{};
 p=newPilot('free');
 const parked={pos:[100379,84,-15139],scale:3,r:8,model:20,health:245,maxHealth:270,
  yaw:4.1,pitch:.024,roll:.1,tint:'#b94331',finish:[97,48]};
 Object.assign(p,{system:'Colorado',port:'Denver',regionalBarArrivals:{Denver:4},
  platformHearing:{pilot:'Adri Vergas',issuer:'pell',seal:'CT-16172',arrival:4,car:7,weight:19,time:'06:30',away:true,hull:parked}});
 spawnLocal();
 const act=doAction,bar=()=>act('dock:bar'),talk=id=>act('talkresident:'+id),pick=k=>act('mailcheck:'+k);
 const reload=()=>{save();startPilot('free')},state=()=>p.mission?.escortRun,lead=escortHauler;
 const offer=()=>{bar();talk('nessa');pick('meet')};
 function sign(key){
  offer();pick(key);
  for(let i=0;mode==='station'&&i<500;i++)updatePortDeparture(.05);
  if(mode==='approach')finishApproach();
 }
 function match(){
  flight.pos=V.add(lead().pos,[50,0,0]);flight.vel=[0,0,0];focusId=lead().id;
  scanTarget();maneuver('formation',lead());
 }
 const move=dt=>moveBoardEscort(lead(),dt);
 function castOff(){
  sign('line');match();move(6);state().running=32;move(.05);
 }
 stationPage('concourse');bar();talk('pell')`);
 return run;
}

test('the signed receipt unlocks an introduction, reserves a starter and excludes duplicate jobs',()=>{
 const run=verdict();
 run("pick('line');p.bots=0;pick('meet');pick('kitchen')");
 assert.ok(run("!p.mission&&ui.innerHTML.includes(seatScript.thanks)"));
 run("act('residentleave');pick('line');p.bots=1;talk('nessa');act('dock:market');pick('kitchen')");
 assert.ok(run("!p.mission"));
 run("sign('kitchen');p.hull=5;deployRepairSupply(true);pick('line')");
 assert.ok(run("p.mission.def.relief==='kitchen'&&p.bots===1&&p.hull===5"));
 assert.ok(run("p.port='Denver';const kept=!sellRepairSupply('bots')&&p.bots===1;p.port=null;kept"));
 run("const first=lead();scanTarget();const travel=contractCourseTarget()===first;reload()");
 assert.ok(run("travel&&state().phase==='locate'&&npcDrivePower(lead())===0&&lead().health===245"));
 assert.equal(run("JSON.stringify(npcHullFinish(lead()))"),'[97,48]');
 assert.ok(run("skinFor(lead())===parked.tint&&dist(lead().pos,parked.pos)<.01"));
});

test('the passenger remembers one question, and keeps the warrant name on the radio',()=>{
 const run=verdict();
 run("sign('line');pick('flight');radio=null;move(19)");
 assert.ok(run("radio.line===seatScript.memory&&radio.speaker==='Adri Vergas'&&!state().reply"));
 run("openPage('log');pick('punch');pick('flight');act('back');reload()");
 assert.ok(run("state().reply==='punch'&&platformLog().includes(seatScript.punch)"));
 run("match();openPage('log');pick('flight');act('back')");
 assert.ok(run("state().reply==='punch'"));
 const keys=run(`[...Object.entries(reliefLines).flatMap(([id,lines])=>Object.values(lines).map(line=>
  VoiceBank.key(line,(bellowsRoom.byId.get(id)||verdantRoom.byId.get(id)).name))),
  ...Object.values(seatQuestions).map(line=>VoiceBank.key(line,'Elias Rook')),
  ...seatVoices.flatMap(actor=>Object.values(seatScript).map(line=>VoiceBank.key(line,actor)))]`);
 const catalog=JSON.parse(readFileSync('assets/voice-catalog.json','utf8')).filter(q=>q.scene==='second-seat');
 assert.deepEqual(catalog.map(q=>q.key).sort(),Array.from(keys).sort());
});

test('transfer follows both sockets, reels back on separation and consumes a single canister',()=>{
 const run=verdict();
 run(`sign('kitchen');match();move(3);const calls=[],r={mesh:(...args)=>calls.push(args),beam:(...args)=>calls.push(args),glow(){}};
 drawReliefEquipment(lead(),r);
 const link=calls[1],capsule=calls[2][2],middle=V.mix(link[0],link[1],.5);
 const close=dist(capsule,middle)<.001&&dist(tractorOrigin(),link[0])<.001;
 flight.vel=[40,0,0];move(1);reload()`);
 assert.ok(run("close&&state().charge===1.5&&p.bots===5&&state().phase==='transfer'"));
 run("flight.vel=[0,0,0];move(4.5);reload()");
 assert.ok(run("state().phase==='inbound'&&p.bots===4&&!reserveStarter()&&lead().name==='Adri Vergas'"));
 run("abandonContract();reload()");
 assert.ok(run("!p.mission&&p.platformHearing.outcome==='parted'&&p.bots===4"));
});

test('a bolted case detaches from its fitting, drifts and survives a mid-beam save in a full hold',()=>{
 const run=verdict();
 run(`castOff();
 const box=obj(),attach=toolboxMount(lead()),aligned=dist(box.pos,attach.pos)<.001,origin=box.pos.slice();
 move(4);const drift=dist(origin,box.pos);
 p.cargo.Water=holdSize();collect(true);updateSalvageTractor(.35);reload()`);
 assert.ok(run("aligned&&Math.abs(drift-152)<.01&&obj().reliefBox&&obj().tractor.haul>0&&obj().tractor.haul<1"));
 run("updateSalvageTractor(1);reload()");
 assert.ok(run("state().phase==='hold'&&state().tool==='saved'&&obj()===lead()&&!looseToolbox()&&load()===holdSize()"));
});

test('timeout, deliberate release and damage cannot resurrect a case or pay a lost ship',()=>{
 for(const finish of ["move(61)","focusId=lead().id;hail()"]){
  const run=verdict();
  run("castOff();"+finish+";reload()");
  assert.ok(run("state().tool==='lost'&&state().phase==='hold'&&!looseToolbox()&&obj()===lead()"));
  run("const cash=p.credits;damageEscort(lead(),10000);reload()");
  assert.ok(run("p.platformHearing.outcome==='lost'&&!p.mission&&p.credits===cash"));
 }
});
