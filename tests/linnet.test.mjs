import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function outbound(hit=true){
 const {run}=game({storage:new Map()});
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',port:null,prisonSurvey:1,iversAboard:true});
 const wing=Object.fromEntries(['strider','tender','kade','ward','selvedge0'].map(id=>[id,{}]));
 p.mission={source:'story',index:10,step:8,system:p.system,rescueRevision:1,prisonWing:wing};
 spawnLocal();enterFlight();
 let s=expeditionState(),r=s.prisonEscape;
 const resume=()=>{save();startPilot('classic');s=expeditionState();r=s.prisonEscape};
 const boat=()=>expeditionShip('boat1');
 const signal=()=>pressCockpitLamp('signal');
 function waitLight(t){
  simTime+=t;r.clock+=t;updateLinnet(s);
  if(boat())moveRescueShip(boat(),t);
 }
 rescuePhase('blockade');
 Object.assign(r,{clock:81,blockedAt:41,heard:['guardDownriver','downriverHelp'],boatsAway:1});
 if(${hit})r.fireAt=72;
 expeditionShip('tender').pos=rescueGateOffset([360,120,-1280]);
 s.evacuated=[0];updatePrisonGateBattle(s)`);
 return run;
}

test('a working radio needs no intervention and a late hit cannot reopen the launch',()=>{
 const r=outbound(false);
 assert.ok(r('boat()&&!s.prisonEscape.linnet'));
 r('r.fireAt=81;updatePrisonGateBattle(s);waitLight(10)');
 assert.ok(r('s.evacuated.includes(1)&&!r.linnet'));
});

test('Pilot and Cadet can guide Linnet with one tap while keeping their guns on the escort',()=>{
 for(const difficulty of ['Pilot','Cadet']){
  const r=outbound();
  r("prefs.difficulty='"+difficulty+"'");
  assert.match(r('assignmentText()'),/Guide boat once/);
  r('waitLight(28.7);doAction("decklamp:signal");const sent=r.linnet.autoAt;waitLight(.95);signal()');
  assert.ok(r('r.linnet.count===1&&sent!=null&&flight.signalUntil<=simTime'));
  assert.match(r('assignmentText()'),/signalling automatically/);
  r('resume();waitLight(.5)');
  assert.ok(r('r.linnet.count===2&&flight.signalUntil>simTime&&!boat().signalFlash'));
  r('waitLight(2.1);signal()');
  assert.ok(r('boat().signalFlash&&!r.linnet.outcome'));
  r('resume();waitLight(.95);waitLight(.2)');
  assert.ok(r("r.linnet.outcome==='guided'&&!boat().signalFlash&&flight.signalUntil>simTime"));
  assert.equal(r("r.calls.filter(k=>k==='linnetFound').length"),1);
 }
});

test('Ace and existing manual exchanges keep distinct flashes, a reply and a final signal',()=>{
 const r=outbound();r("prefs.difficulty='Ace'");
 assert.ok(r("boat()&&linnetRequest(s)&&radio.flightOrder==='linnetLight'"));
 assert.match(r('assignmentText()'),/Flash twice to guide Linnet/);
 r('signal();signal();const start=boat().pos.slice();waitLight(1);prefs.difficulty="Pilot";resume()');
 assert.match(r('assignmentText()'),/Flash again/);
 assert.equal(r('r.linnet.count'),1);
 assert.ok(r('dist(start,boat().pos)>90'));
 r('signal();waitLight(.95);signal()');
 assert.match(r('assignmentText()'),/Wait for Linnet/);
 assert.ok(r('!r.linnet.outcome&&!boat().signalFlash'));
 r('waitLight(1.2);resume();waitLight(.08)');
 assert.ok(r('boat().signalFlash'));
 assert.match(r('assignmentText()'),/Flash once/);
 r('signal();waitLight(.1)');
 assert.ok(r("r.linnet.outcome==='guided'&&!boat().signalFlash&&!linnetRequest(s)"));
 r('resume();waitLight(20);waitLight(20)');
 assert.ok(r('s.evacuated.filter(i=>i===1).length===1&&!s.lost.includes("boat1")'));
});

test('silence leaves a single last fix, surviving Continue and late signals',()=>{
 const r=outbound();
 r('waitLight(18);resume();waitLight(10.9);const fix=boat().pos.slice();waitLight(.11);resume();signal();buildEvacuationBoats()');
 assert.ok(r("!boat()&&r.linnet.outcome==='missing'&&dist(r.linnet.fix,fix)<.01"));
 assert.ok(r("s.lost.filter(x=>x==='boat1').length===1&&r.calls.includes('linnetGone')"));
 assert.ok(r("p.downriverBoats={lost:[1],escaped:[0,2],linnet:r.linnet};downriverReturns()[1].status==='missing'"));
 assert.match(r('downriverBoatLog()'),/Linnet · missing in the ice/);
});

test('a destroyed boat has no stray lamp, second loss or invented search position',()=>{
 const r=outbound();
 r("signal();hurt(boat(),1e5);waitLight(31);signal();resume()");
 assert.ok(r("!boat()&&r.linnet.outcome==='lost'&&!r.linnet.fix&&!r.calls.includes('linnetGone')"));
 assert.equal(r("s.lost.filter(x=>x==='boat1').length"),1);
});

function lastBoat(hits=56){
 const run=outbound();
 run(`
  const may=()=>expeditionShip('boat2');
  const near=()=>{flight.pos=rescueGateOffset([0,0,-140])};
  function towTick(t){
   simTime+=t;r.clock+=t;updatePrisonGateBattle(s);
   if(may())moveRescueShip(may(),t);
  }
  r.tenderHits=${hits};r.finalAt=r.clock;
  r.heard.push('downriverLast');r.calls=[];radio=null;
  near();towTick(.01);
  function openChannel(){
   waitLight(30);radio=null;r.calls=[];
   towTick(.02);towTick(.02);towTick(2);
  }`);
 return run;
}
test('the last boat waits for a single clear channel and then takes a real tow through Continue',()=>{
 const r=lastBoat();
 assert.ok(r('r.may&&linnetRequest(s)&&!littleMayRequest(s)&&expeditionShip("tender")'));
 r('openChannel()');
 assert.ok(r('littleMayRequest(s)&&radio.flightOrder==="mayCaught"&&dist(may().pos,r.may.stop)<.01'));
 r("collect();const started=r.may.fired;towTick(1.3);collect();resume();near()");
 assert.ok(r("r.may.fired===started&&littleMayPull(r)>0&&littleMayPull(r)<1&&target()?.id!==undefined"));
 r(`const lines=[];drawLittleMay({beam(...a){lines.push(a)},glow(){}},s)`);
 assert.ok(r("lines.length===11&&lines.at(-1)[4].owner===flight&&lines.at(-1)[4].loot===may()&&dist(lines.at(-1)[1],may().pos)<.01"));
 r("towTick(2);towTick(1.6);towTick(8)");
 assert.ok(r('r.may.outcome==="free"&&s.evacuated.includes(2)&&!may()&&!expeditionShip("tender")'));
 assert.equal(r("downriverTally(s)"),'2 of 3 boats clear · Linnet missing');
 assert.ok(r("r.calls.includes('mayClear')&&!r.calls.includes('mayLost')"));
});
test('breaking range drops the beam and the pilot can reacquire without a fresh countdown',()=>{
 const r=lastBoat();
 r("openChannel();const stop=r.may.until;doAction('maytow');towTick(1);flight.pos=rescueGateOffset([0,0,3000]);towTick(.1)");
 assert.ok(r('r.may.fired==null&&littleMayPull(r)===0&&r.may.until===stop'));
 r("near();doAction('maytow');towTick(3.5)");
 assert.ok(r("r.may.outcome==='free'&&r.may.until===stop"));
});
test('the untowed boat is destroyed only once and remains distinct from Linnet after reload',()=>{
 const r=lastBoat();
 r("openChannel();towTick(19.5);collect();towTick(1);resume();towTick(1)");
 assert.ok(r("r.may.outcome==='lost'&&!may()&&!expeditionShip('tender')&&r.calls.includes('mayLost')"));
 assert.equal(r("downriverRadio(s)"),'1/3 clear · Linnet missing · 1 lost');
 assert.ok(r("s.lost.filter(k=>k==='boat2').length===1&&!r.calls.includes('mayClear')"));
});
test('the ordinary release still works without sustained hits',()=>{
 const r=lastBoat(3);
 r('towTick(10)');
 assert.ok(r("!r.may&&s.evacuated.includes(2)&&!expeditionShip('tender')"));
});

function search(){
 const {run}=game({storage:new Map()});
 run(`mountViewer=()=>{};renderPortVista=()=>{};ui.querySelector=()=>null;
 p=newPilot('classic');Object.assign(p,{system:'New York',port:'Manhattan',chapter:11,greyfinPost:'clock',
  wardRecorder:'Vigil',downriverDesk:{sent:true,read:3,heard:7,seats:[1,2,0]},
  downriverBoats:{escaped:[0,2],lost:[1],linnet:{outcome:'missing',fix:[68138,990,34170]}}});
 spawnLocal();stationPage('concourse');
 const tap=k=>doAction('nightList:'+k);
 tap('start');tap('read2');
 const pick=()=>tap('echo'+linnetEchoes().findIndex(e=>!e.side&&!e.rise));
 const miss=()=>tap('echo'+linnetEchoes().findIndex(e=>!e.side&&e.rise));`);
 return run;
}
test('both projections are necessary and a near match stays at the desk across Continue',()=>{
 const r=search();
 assert.ok(r('linnetPlotReady()&&p.downriverDesk.views===1'));
 r('pick()');assert.ok(r('!p.downriverDesk.dispatch'));
 r("tap('profile');miss();doAction('slot:classic');tap('start')");
 assert.ok(r("p.downriverDesk.redo==='profile'&&!p.downriverDesk.dispatch"));
 assert.match(r("ui.innerHTML"),/Held at the desk/);
 r("pick();const fix=p.downriverDesk.dispatch;miss();tap('profile');pick();receiveLinnetPost('Manhattan')");
 assert.ok(r("fix.length===3&&fix===p.downriverDesk.dispatch&&!p.downriverDesk.answer"));
 r("receiveLinnetPost('Battleship Night Ferry');receiveLinnetPost('Fort Bush')");
 assert.ok(r("p.downriverDesk.answer==='Battleship Night Ferry'&&p.greyfinPost==='clock'"));
 assert.match(r('vigilRescueLog()'),/yard clinic/);
 assert.match(r('downriverBoatLog()'),/Linnet · found by the search crew/);
 assert.doesNotMatch(r('vigilRescueLog()'),/Search open|missing in the ice/);
});
test('the chart uses measured drift and can recover a heading from a position-only save',()=>{
 const r=search();
 r('const track=p.downriverBoats.linnet,original=JSON.stringify(linnetEchoes())');
 for(const value of ['[]','[0,0,0]','[NaN,10,2]']){
  assert.ok(r(`track.drift=${value};JSON.stringify(linnetEchoes())===original`));
 }
 assert.ok(r("track.drift=[102,0,0];linnetEchoes().every(e=>e.pos[1]===track.fix[1]+e.rise&&e.pos[2]===track.fix[2]+e.side)"));
});
test('the search is unavailable for an absent fix, an unconfirmed record or a destroyed boat',()=>{
 const r=search();
 for(const edit of ["delete p.downriverBoats.linnet.fix","p.downriverBoats.linnet.fix=[12,1,NaN]","p.downriverBoats.lost=[]","p.downriverBoats.linnet.outcome='lost'"]){
  assert.ok(r(`(()=>{const original=JSON.stringify(p.downriverBoats);${edit};tap('profile');tap('echo2');const ok=!linnetPlotReady()&&!p.downriverDesk.dispatch;p.downriverBoats=JSON.parse(original);return ok})()`));
 }
});

test('the tractor approach closes to Little May once and lets the launch leave alone',()=>{
 const r=lastBoat();
 r(`openChannel();flight.pos=V.add(may().pos,[0,0,1900]);doAction('maytow')`);
 assert.ok(r("flight.auto===may().id&&flight.autoMode==='goto'&&!r.may.fired"));
 r("flight.charge=1;doAction('maytow')");
 assert.ok(r('flight.charge===1&&flight.auto===may().id'));
 r("near();doAction('maytow');towTick(3.5)");
 assert.ok(r("r.may.outcome==='free'&&!flight.auto&&!flight.autoMode&&!flight.throttle&&!flight.charge"));
});

test('clearing the cable preserves an independent course the pilot has selected',()=>{
 const r=lastBoat();
 r("openChannel();doAction('maytow');const other=expeditionShip('strider');maneuver('goto',other);towTick(3.5)");
 assert.ok(r("r.may.outcome==='free'&&flight.auto===other.id&&flight.autoMode==='goto'"));
});
