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

test('malformed and later prison records cannot replace the active pilot or its recovery',()=>{
 const run=launchPilot();
 run(`takeOff();const armed=JSON.parse(localStorage.getItem(entry.key)),point=state().prisonCheckpoint;
 p.credits+=950;save();const slotBefore=localStorage.getItem(slotKey('classic'));
 const oldBackup={id:entry.recovery,pilot:JSON.parse(slotBefore),name:'Previous sortie',created:44};
 localStorage.setItem(entry.backup,JSON.stringify(oldBackup));
 const invalid=[r=>delete r.calls,r=>r.calls={},r=>r.heard=['gatePassage'],r=>r.heard=null,
  r=>r.uncloakedAt=0,r=>r.recallFailed=24187,r=>r.orderRecording={key:'gateRecall',offset:1}];
 const untouched=invalid.every(change=>{
  const row=JSON.parse(JSON.stringify(armed));change(row.pilot.mission.expeditionState.prisonEscape);
  state().prisonCheckpoint=row.pilot;localStorage.setItem(entry.key,JSON.stringify(row));openSaves();
  const active=localStorage.getItem(slotKey('classic'));
  return !ui.innerHTML.includes('loadpilot:'+entry.id)&&!loadNamedPilotSave(entry.id)&&
   localStorage.getItem(slotKey('classic'))===active&&JSON.parse(active).credits===24450&&localStorage.getItem(entry.backup)===JSON.stringify(oldBackup);
 });
 state().prisonCheckpoint=point;
 // The only local file is broken, but this pilot still has their actual launch.
 openSaves();const repaired=row()?.created===armed.created&&row().pilot.credits===23500;
 localStorage.removeItem(entry.key);p.mission.index=9;openSaves();
 const wrongOwner=!row();`);
 assert.ok(run('untouched&&repaired&&wrongOwner'));
});

test('a named reload rebuilds retail positions, attitude and crews from the mission and recovers the live sortie',()=>{
 const run=launchPilot();
 run(`takeOff();const saved=JSON.parse(localStorage.getItem(entry.key));
 const flightState=saved.pilot.mission.expeditionState;
 flightState.ships.kade.pos=[4,2,7];flightState.ships.tender.pos=[-1,-2,-3];saved.pilot.loc.yaw=.5;
 flightState.prisonEscape.helm={vel:[50,2,4],charge:4,throttle:.86,cruise:true};
 localStorage.setItem(entry.key,JSON.stringify(saved));loadRecord(entry.id);
 const source=prisonFormation([65165,0,15065],[.0401,.0177,.9966,-.0693]);
 const up=V.unit(V.sub(source.position([0,1,0]),mark));
 const facing=dist(V.basis(flight.yaw,flight.pitch,flight.roll)[1],up)<.00002&&
  dist(V.basis(flight.yaw,flight.pitch)[2],V.basis(source.yaw,source.pitch)[2])<1e-8;
 const rest=V.len(flight.vel)===0&&flight.charge===0&&!flight.cruise;
 const sourceFleet=prisonFormation([65065,0,15730],[0,0,1,0]);
 const physical=dist(expeditionShip('kade').pos,[65065,0,15530])<.001&&
  dist(expeditionShip('ward').pos,[65065,0,15630])<.001&&
  dist(expeditionShip('strider').pos,sourceFleet.position(frostlineCruiserSeats[0]))<.001&&
  dist(expeditionShip('tender').pos,sourceFleet.position(frostlineCruiserSeats[1]))<.001;
 const opening=state().phase==='start'&&!state().prisonEscape.heard.length&&!state().prisonEscape.calls.length;
 loadRecord(entry.id);loadRecord(entry.recovery);
 const recovered=!expeditionShip('selvedge1')&&expeditionShip('cruiserEscort0').health===120;`);
 for(const fact of ['facing','rest','physical','opening','recovered'])assert.ok(run(fact),fact);
});

test('a failed classic-slot write restores the displaced prison recovery byte for byte',()=>{
 const run=launchPilot();
 run(`takeOff();p.credits+=400;loadRecord(entry.id);
 const previous=localStorage.getItem(entry.backup);p.credits+=52;save();
 const put=localStorage.setItem;localStorage.setItem=(k,v)=>{
  if(k===slotKey('classic'))throw Error('quota');put(k,v);
 };
 const refused=!loadNamedPilotSave(entry.id);
 localStorage.setItem=put;
 const protectedPilot=localStorage.getItem(entry.backup)===previous&&p.credits===23552;
 loadRecord(entry.recovery);const recovered=p.credits===23900;`);
 assert.ok(run('refused&&protectedPilot&&recovered'));
});
