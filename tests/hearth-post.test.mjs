import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function flight(registry){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');${registry==null?'':'p.hullRegistry='+registry+';'}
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

test('the first independent survey points to Dispatch until the weather archive is filed',()=>{
 const run=flight();
 assert.equal(run('initialPortDisplay()'),'orders');
 assert.match(run('assignmentText()'),/Scan within/);
 run("finish();dockAt(obj());stationPage('concourse')");
 assert.match(run('ui.innerHTML'),/Open Dispatch .*File weather archive/);
 run("restore();openPage('log')");
 assert.match(run('ui.innerHTML'),/File weather archive/);
 run("stationPage('dispatch');surveyHandoff('deliver');stationPage('concourse')");
 assert.ok(run('!p.mission&&p.lastFieldReport&&p.credits>initial'));
 assert.doesNotMatch(run('ui.innerHTML'),/File weather archive/);
});

test('survey helm respects the selected post, rejects stale controls and leaves sending the forecast optional',()=>{
 const run=flight();
 run("focusId=null;const tap=()=>doAction(surveyHelmControl().action);tap();const route=surveyHelmControl().action;tap();doAction(route)");
 assert.ok(run("flight.auto===obj().id&&!surveyHelmControl()"));
 run(`manualFlight();const other=world.find(q=>q.surveySite&&q!==obj());focusId=other.id;
  flight.pos=V.add(other.pos,[0,420,0]);const scan=surveyHelmControl().action;doAction(route);`);
 assert.ok(run("scan.includes('KeyO')&&!flight.auto&&!flight.surveySample"));
 run("tap();updateFieldSurvey(2);doAction(scan)");
 assert.ok(run("!surveyHelmControl()&&flight.surveySample.time===2"));
 run("updateFieldSurvey(3);flight.pos=obj().pos.slice();doAction(scan)");
 assert.ok(run("p.mission.fieldSurvey.readings[other.surveySite]&&!flight.surveySample"));
 run("read(obj());read(obj());restore();keyFlight('KeyN',{});flight.pos=obj().pos.slice()");
 assert.ok(run("obj().surveyFix&&surveyHelmControl().key==='F2'"));
 run("updateFieldSurvey(.1);tap();updateFieldSurvey(5);keyFlight('KeyN',{})");
 assert.ok(run("surveyHelmControl().key==='F3'&&!now().cleared&&postControls().includes('post:send')"));
 assert.match(run('assignmentText()'),/Dock at Hearth .*File weather archive/);
 run("tap();doAction(scan)");
 assert.ok(run("flight.autoMode==='dock'&&!surveyHelmControl()&&!now().cleared"));
});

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

function letter(registry){
 const run=flight(registry);
 run(`postCommand('track');hail();ticks(840);
 const laps=now().laps;restore();finish();postCommand('send');ticks(1300);file();
 const act=id=>doAction('postcard:'+id),card=()=>p.hearthPost.card;
 const bar=where=>{p.port=where;spawnLocal(true);stationPage('bar')};
 const toHaro=()=>{act('ask');act('take');bar('Pittsburgh');act('talk');act('deliver');act('stairs');act('answer');act('reply')};
 stationPage('bar');act('meet');`);
 return run;
}

// Registry 23 seats a second teller of Haro's rumor. Hearing it consumes
// that duplicate, but must not reroll a seat or change an unrelated offer.
for(const registry of [1,23])test('Bess remembers the observed laps and Haro retains the bar offers · registry '+registry,()=>{
 const run=letter(registry);
 assert.ok(run("laps>=1&&now().laps===laps&&postWindow().includes('last number in the window was '+laps)"));
 run(`act('take');const refused=!card().taken;act('ask');act('why');act('take');restore();stationPage('bar');
 const account=p.credits;act('plot');const plotted=p.launchTarget;cancelMailCourses();
 const canceled=!p.launchTarget;
 bar('Pittsburgh');const board=()=>quietOccupants().map(({id,seat,offer})=>({id,seat,offer}));
 const expected=JSON.parse(JSON.stringify(board())),teller=expected.find(q=>q.id===haroSeat);
 const duplicates=expected.filter(q=>q!==teller&&q.offer?.kind==='rumor'&&q.offer.id===teller.offer?.id);
 for(const other of duplicates)other.offer=null;
 act('deliver');const unopened=!card().delivered;act('talk');act('deliver');act('answer');`);
 assert.ok(run("refused&&plotted==='Pittsburgh'&&canceled&&unopened&&card().delivered&&!card().wantsStamp"));
 assert.ok(run("residentVisit().selected===haroSeat&&postWindow().includes('blue nose')"));
 run(`act('stairs');doAction('residentleave');act('answer');const away=!card().wantsStamp;act('talk');act('answer');act('reply');
 const seated=JSON.stringify(board());restore();stationPage('bar');act('plot')`);
 assert.equal(run('duplicates.length'),registry===23?1:0);
 assert.equal(run('seated'),run('JSON.stringify(expected)'));
 assert.equal(run('JSON.stringify(board())'),run('seated'));
 assert.ok(run("away&&p.launchTarget==='Manhattan'&&p.credits===account&&card().reply"));
 run("bar('Manhattan');act('give');act('give');act('later');restore()");
 assert.ok(run("card().done&&card().followed&&!card().ships&&postcardLog().includes('sorting lamp')&&p.credits===account"));
 assert.equal(run("p.log.filter(t=>t.includes('boy found his old sorting lamp')).length"),1);
});

test('the postmark preserves public traffic from the actual scan and cannot be overwritten after Continue',()=>{
 const run=letter();
 run(`toHaro();launch();finishApproach();
 const planet=laneRoutePort('Pittsburgh'),scan=d=>{
  focusId=planet.id;flight.pos=V.add(planet.pos,[0,0,planet.r+d]);scanTarget()
 };
 scan(710);const outOfRange=!card().ships;
 const forbidden=add('traffic','Test hidden',[...flight.pos],{r:12,model:7,regionalSlot:2,cloak:1});
 scan(630);const first=JSON.stringify(card().ships),proof=postcardPrint(card());
 forbidden.cloak=0;scan(510);restore();`);
 assert.ok(run("outOfRange&&card().ships.length>0&&first===JSON.stringify(card().ships)&&!proof.includes('Test hidden')"));
 run(`bar('Manhattan');act('give');const stamped=postWindow();act('later');restore()`);
 assert.ok(run("stamped.includes('traffic over Foundry')&&postcardLog().includes(proof)&&card().done"));
});

test('lost mail and a pending landing have independent responses and cannot issue the family drawing',()=>{
 const run=flight();
 run(`finish();file();stationPage('bar');doAction('postcard:meet');const waited=!p.hearthPost.card;
 losePost();stationPage('bar');doAction('postcard:meet');doAction('postcard:ask');doAction('postcard:take');`);
 assert.ok(run("waited&&p.hearthPost.card.missing&&!p.hearthPost.card.taken&&postWindow().includes('crew office')"));
});

test('the complete post circuit, counter and family conversations use installed speaker-specific recordings',()=>{
 const {run}=game();
 assert.ok(run(`[[postRadio,'Ira Noll · Night Sort'],[windowLines,'Bess Lask'],[haroLines,'Haro Lask']].every(([lines,name])=>
  Object.entries(lines).every(([key,line])=>VoiceBank.clips[VoiceBank.key(line,key==='slot'?'Lane control':name)]))`));
 assert.ok(run("foundryRoom().byId.get(haroSeat).intro===haroLines.intro"));
});

test('independent campaign pilots can take the lanes home without unlocking gates or stale destination buttons',()=>{
 const run=letter();
 run(`act('ask');act('take');act('plot');launch();finishApproach();
 const dest=laneRoutePort('Pittsburgh');focusId=dest.id;updateFlightConsole=()=>{};setConsolePage('Nav');
 const key='berth/'+dest.id;
 const allowed=canRouteToBerth(dest)&&!canRouteToBerth(laneRoutePort('gate:California'))&&consoleMarkup('Nav').includes('flightcmd:'+key);
 focusId=laneRoutePort('Manhattan').id;consoleCommand(key);const stale=!flight.auto;
 focusId=dest.id;consoleCommand(key);const original=flight.localCourse?.itinerary.length;restore()`);
 assert.ok(run("allowed&&stale&&original>0&&flight.localCourse?.requestDock&&getE(flight.auto)?.kind==='lane'"));
 run("p.mission={source:'job'}");
 assert.ok(run("!canRouteToBerth(laneRoutePort('Pittsburgh'))"));
});

test('Haro has news of the boy when asked after the return trip',()=>{
 const run=letter();
 run(`toHaro();bar('Manhattan');act('give');act('drawings');const early=!!card().drawings;
 bar('Pittsburgh');quietBarAction('talkresident',haroSeat);act('drawings')`);
 assert.ok(run("!early&&card().drawings&&postWindow().includes(haroLines.back)"));
 assert.ok(run("!postcardPrint({ships:[null,{}, {name:'<svg>',bearing:1,model:-1}]}).includes('<svg>')"));
});

test('signing a job keeps the drawing across Continue and restores the outbound address when the pilot is free',()=>{
 const run=letter();
 run(`act('ask');act('take');act('plot');const addressed=p.launchTarget;
 doAction('job:0');const paid=p.mission?.source;restore();
 const reserved=!p.launchTarget&&!card().departureTarget&&card().taken&&!postcardNav();
 const held=JSON.stringify(card());act('hearth');act('foundry');
 const untouched=held===JSON.stringify(card());
 p.mission=null;flight.sequence=null;mode='flight';p.port=null;flight.consolePage='Nav';updateFlightConsole=()=>{};
 const available=postcardNav();focusId=null;act('hearth');const refused=!focusId;
 act('foundry');`);
 assert.ok(run("addressed==='Pittsburgh'&&paid==='job'&&reserved&&untouched"));
 assert.ok(run("available.includes('postcard:foundry')&&!available.includes('postcard:hearth')&&refused&&target()?.name==='Pittsburgh'"));
});

test('each independent address replaces the previous departure without losing either letter',()=>{
 const run=letter();
 run(`act('ask');act('take');act('plot');
 p.kestrelTable={lastPort:p.port,labels:[null,null,null]};doAction('kestrel:plot');restore();
 const next=p.launchTarget,retired=!card().departureTarget&&card().taken;
 stationPage('bar');act('plot');restore();
 const old=!p.kestrelTable.departureTarget&&p.kestrelTable.labels.length===3;
 doAction('chartgoto:'+laneRoutePort('Newark Station').id);restore()`);
 assert.ok(run("next==='Newark Station'&&retired&&old&&p.launchTarget==='Newark Station'&&card().taken&&!card().departureTarget"));
});

test('a paid job owns scans and stale Nav taps until the reply can be resumed',()=>{
 const run=letter();
 run(`toHaro();launch();finishApproach();updateFlightConsole=()=>{};flight.consolePage='Nav';
 const foundry=laneRoutePort('Pittsburgh');flight.pos=V.add(foundry.pos,[0,0,foundry.r+320]);
 focusId=foundry.id;p.mission={source:'job'};act('hearth');
 const protectedScan=!stampPostcard(foundry)&&!card().ships&&target()===foundry&&!postcardNav();
 p.mission=null;const resumed=stampPostcard(foundry);act('hearth');flight.consolePage='Nav';act('foundry');`);
 assert.ok(run("protectedScan&&resumed&&card().ships.length&&target()?.name==='Manhattan'&&!postcardNav().includes('postcard:foundry')"));
});
