import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Beckford Orders follow Kade, release under fire and never cancel a queued crossing',()=>{
 const run=pilot(3);
 assert.equal(run("helm()?.textContent"),"Form up with Kade");
 run("const wing=helm().dataset.action;doAction(wing);doAction(wing);save();startPilot('classic')");
 assert.ok(run("flight.autoMode==='formation'&&getE(flight.auto)===outlawShip('kade')&&!helm()"));
 run("const s=outlawState(),u=s.collector;u.attack=true;focusId=outlawShip('inspect0').id");
 assert.equal(run("helm()?.textContent"),'Break formation');
 run("const release=helm().dataset.action;doAction(release);doAction(wing)");
 assert.ok(run("!flight.auto&&target()===outlawShip('inspect0')&&!helm()"));
 run("u.struck=1");
 assert.match(run("assignmentText()"),/Stand clear of Beckford/);
 run("s.open=true;p.beckfordDestroyed=true;const exit=helm().dataset.action;doAction(exit);doAction(release)");
 assert.ok(run("flight.autoMode==='dock'&&getE(flight.auto)===surveyGate('Magellan')&&!helm()"));
 run("flight.auto=null;flight.autoMode=null;u.waiting=true;doAction(exit)");
 assert.ok(run("!flight.auto&&!helm()&&u.waiting"));
});

test('the ice challenge cuts formation before Track becomes available and respects a change of target',()=>{
 const run=pilot(4);
 run("const s=outlawState(),u=s.ice;u.muster=true;buildIceInterception(s);const follow=helm().dataset.action;doAction(follow)");
 assert.ok(run("getE(flight.auto)===outlawShip('kade')&&flight.autoMode==='formation'"));
 run("manualFlight();u.hail=true;doAction(follow)");
 assert.ok(run("!helm()&&!flight.auto"));
 run(`const a=outlawShip('wing0'),b=outlawShip('wing1');
 a.pos=V.add(flight.pos,[0,0,450]);b.pos=V.add(flight.pos,[20,0,480]);
 u.battle=s.engaged=true;focusId=a.id;const chase=helm().dataset.action;focusId=b.id;doAction(chase)`);
 assert.ok(run("target()===b&&!flight.auto&&helm().textContent==='Track '+b.name"));
 run("doAction(helm().dataset.action)");
 assert.ok(run("flight.auto===b.id&&flight.autoMode==='track'&&!helm()"));
 run("u.far=3");
 assert.match(run("assignmentText()"),/6 km.*7 s/);
 run("doAction(helm().dataset.action)");
 assert.ok(run("getE(flight.auto)===outlawShip('kade')&&flight.autoMode==='goto'"));
});

test('the Lantern berth can be requested once and the desk names the missing people before the pilot leaves',()=>{
 const run=pilot(5);
 run("const u=p.mission.outlaw.ice;const dock=helm().dataset.action;doAction(dock);doAction(dock)");
 assert.ok(run("flight.autoMode==='dock'&&getE(flight.auto)===laneRoutePort('Mactan Base')&&!helm()"));
 run("flight.auto=null;flight.autoMode=null;u.waiting=true;doAction(dock)");
 assert.ok(run("!flight.auto&&!helm()&&u.waiting"));
 run(`p.port='Mactan Base';p.beckfordDestroyed=true;p.resoluteBoatCrews=3;p.wardLaunch={sent:true,patched:7};
 p.mission.refugeLine=2;spawnLocal();showOutlawRoom()`);
 assert.match(run("assignmentText()"),/traffic desk.*Ada’s tug/);
 run("outlawRoomAction('desk');save();startPilot('classic')");
 assert.match(run("assignmentText()"),/unsigned enquiry.*sealed slip/);
 run("outlawRoomAction('wire');save();startPilot('classic')");
 assert.match(run("assignmentText()"),/harbour wire.*Return to Mair/);
 assert.ok(run("!p.wardLaunch.answered&&p.lanternInquiry.crews===3"));
});

function pilot(stage){
 const {run,context,updateFlightHud}=game({startFree:false});
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=()=>{};updateFlightConsole=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:3,port:null,system:${stage===3?"'New York'":"'Magellan'"},beckfordReferral:true,hearthSurvey:1,cressetSurvey:1,wayfarerSurvey:1});
 p.mission={source:'story',index:3,step:${stage},n:0,system:p.system,collectorSurvey:true,departureRevision:2};
 if(${stage}===5)p.mission.outlaw={leg:'hunters',ice:{departure:true,heard:[],calls:[]},lost:[],ships:{}};
 spawnLocal();enterFlight();
 if(${stage}===3){flight.pos=slateSurveyPoint(-10157,150,77236);updateOutlaw(.05)}
 const helm=()=>{refreshOrders();const b=$('#pump-helm');return b.hidden?null:b};`);
 return run;
}
