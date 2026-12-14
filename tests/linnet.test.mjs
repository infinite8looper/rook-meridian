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

test('the lamp needs two distinct flashes, the answering light, and a final signal',()=>{
 const r=outbound();
 assert.ok(r("boat()&&linnetRequest(s)&&radio.flightOrder==='linnetLight'"));
 r('signal();signal();const start=boat().pos.slice();waitLight(1);resume()');
 assert.equal(r('r.linnet.count'),1);
 assert.ok(r('dist(start,boat().pos)>90'));
 r('signal();waitLight(.95);signal()');
 assert.ok(r('!r.linnet.outcome&&!boat().signalFlash'));
 r('waitLight(1.2);resume();waitLight(.08)');
 assert.ok(r('boat().signalFlash'));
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
