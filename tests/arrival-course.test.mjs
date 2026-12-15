import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function passage(hole=false,departing=false){
 const {run}=game();
 run(`p.slot='free';arrive('${hole?'Hamburg':'Texas'}');
 const mouth=${hole?"world.filter(e=>e.kind==='hole'&&e.destination==='Frankfurt')[1]":"world.find(e=>e.kind==='gate'&&e.destination==='New York')"};
 flight.pos=V.add(mouth.pos,[23,-15,36]);transitStart(mouth);
 updateTransit(${departing?2:hole?7.1:8.6});
 const port=()=>world.find(e=>e.kind==='station'&&canRouteToBerth(e));
 const order=(kind,e=port())=>{openPage('map');doAction(kind+':'+e.id)};
 const finish=()=>updateTransit(transit.duration-transit.age);
 const destination=()=>getE(flight.localCourse?.destination??flight.auto)?.name;`);
 assert.equal(run('transit.passagePhase'),departing?'out':'in');
 return run;
}

for(const hole of [false,true]){
 test((hole?'Hole':'Gate')+' retains an exit course on Continue and waits for control before taking it',()=>{
  const run=passage(hole);
  run("const name=port().name;order('lanedock');updateTransit(.3);const age=transit.age;save()");
  assert.ok(run("mode==='flight'&&transit.arrivalOrder?.target.name===name&&!flight.auto&&!flight.localCourse"));
  run("startPilot('free')");
  assert.ok(run("transit.arrivalOrder?.target.name===name&&transit.age===age&&!flight.auto"));
  run("finish()");
  assert.ok(run("!transit&&!flight.holeArrivalRest&&destination()===name&&(flight.localCourse?.requestDock||flight.autoMode==='dock')"));
 });
}

test('the Manual button cancels a queued course without interrupting the passage',()=>{
 const run=passage();
 run("order('goto');const manual=()=>pilotControlState('manual',target(),currentManeuver()).available");
 assert.ok(run('manual()'));
 run("pilotCommand('manual');startPilot('free')");
 assert.ok(run("!manual()&&!transit.arrivalOrder"));
 run('finish()');
 assert.ok(run('flight.holeArrivalRest&&!flight.auto&&!flight.localCourse'));
});

test('replacing the order rechecks landing permission at the exit',()=>{
 const run=passage(true);
 run("order('localcourse');order('contactdock');");
 assert.equal(run('transit.arrivalOrder.kind'),'contactdock');
 run('dockingAllowed=()=>false;finish()');
 assert.ok(run('flight.holeArrivalRest&&!flight.auto&&!flight.localCourse'));
});

test('an outgoing transit keeps the chart up instead of pointing the next sector at an old ID',()=>{
 const run=passage(false,true);
 run("order('localcourse')");
 assert.ok(run("page==='map'&&!transit.arrivalOrder"));
});

test('a malformed imported order does not commandeer the helm',()=>{
 const run=passage();
 run(`order('goto');const record=JSON.parse(localStorage.getItem(slotKey('free')));
 record.loc.gatePassage.arrivalOrder.kind='launch';
 localStorage.setItem(slotKey('free'),JSON.stringify(record));startPilot('free');finish()`);
 assert.ok(run("mode==='flight'&&flight.holeArrivalRest&&!flight.auto"));
});

test('a phone held upright freezes the receiving tunnel and keeps the course for landscape',()=>{
 const run=passage();
 run(`const prompt=document.getElementById('phone-turn');
 prompt.showModal=()=>prompt.open=true;prompt.close=()=>prompt.open=false;
 globalThis.screen={width:390,height:844};navigator.maxTouchPoints=5;
 globalThis.performance={now:()=>3000};
 innerWidth=844;innerHeight=390;syncPhoneTurn();
 order('lanedock');
 const name=port().name,age=transit.age,clock=gameClock;
 innerWidth=390;innerHeight=844;syncPhoneTurn();gameLoop(4000);gameLoop(10000)`);
 assert.ok(run('turningPhone&&prompt.open&&age===transit.age&&gameClock===clock&&!flight.auto'));
 run('innerWidth=844;innerHeight=390;syncPhoneTurn()');
 assert.ok(run('!turningPhone&&!prompt.open&&lastRender===0&&transit.arrivalOrder.target.name===name'));
 run('finish()');
 assert.ok(run('destination()===name&&!flight.holeArrivalRest'));
});
