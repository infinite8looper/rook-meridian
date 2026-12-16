import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function postBattle(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Magellan',chapter:3,wayfarerSurvey:1,port:null});
 p.mission={source:'story',index:3,step:6,system:p.system,n:0,departureRevision:2,lanternDeparture:{branch:'after'}};
 spawnLocal();enterFlight();let s=outlawState(),u=s.raid;u.launchKade=u.incoming=true;u.incomingAt=0;buildLanternRaid(s);
 const kade=()=>raidShips().find(e=>e.outlawRole==='kade'),mine=()=>raidPort(),hole=()=>surveyGate('Leeds');
 kade().docked=false;delete kade().npcPort;kade().pos=V.add(mine().pos,[400,25,560]);flight.pos=V.add(kade().pos,[40,10,-50]);
 armLanternRaid(s);for(const e of raidFoes())hurt(e,1e6,1e6,'pulse',false);
 const tickOrders=()=>{updateRadio(.05);updateOutlaw(.05)};
 const playTo=key=>{for(let i=0;i<8000&&radio?.flightOrder!==key;i++)tickOrders();return radio?.flightOrder===key};
 const again=()=>{save();startPilot('classic');s=outlawState();u=s.raid};`);
 return run;
}

test('Bell clears only the Greyhaven hole after her farewell. Kade’s first parting call releases the plotted objective and formation',()=>{
 const run=postBattle();
 assert.ok(run("playTo('farewell')&&!outlawCrossing(hole())"));
 assert.match(run('assignmentText()'),/Receive the exit fixes/);
 run("maneuver('formation',kade());const joined=flight.auto===kade().id;again();playTo('split')");
 assert.ok(run("joined&&!s.open&&outlawCrossing(hole())&&!outlawCrossing(surveyGate('Manchester'))&&flight.auto===kade().id&&obj()!==hole()"));
 run("again();playTo('wait');const position=kade().pos.slice();flyLanternRaid(kade(),s,.1);const other=surveyGate('Manchester');");
 assert.ok(run("s.open&&flight.auto==null&&obj()===hole()&&u.heard.includes('split')&&!u.heard.includes('promise')&&dist(position,other.pos)>dist(kade().pos,other.pos)"));
 run("const cutter=outlawShip('cutter0');maneuver('formation',cutter)");
 assert.ok(run("!flight.auto&&!pilotControlState('wing',cutter,'manual').available"));
});

test('Rook’s own one-kilometre crossing silently removes Kade on her independent route and survives a reload without a loss',()=>{
 const run=postBattle();run("playTo('wait');flight.pos=V.add(hole().pos,[1000,0,0]);updateOutlaw(.01)");
 assert.ok(run("kade()&&!u.exitApproach&&!s.departed&&dist(kade().pos,flight.pos)>1000"));
 run("flight.pos[0]-=.01;const oldEffects=eventsFX.length;updateOutlaw(.01);const silent=eventsFX.length===oldEffects;again()");
 assert.match(run('assignmentText()'),/Jump to Greyhaven.*Dock/);
 assert.ok(run("silent&&s.departed&&u.exitApproach&&!kade()&&!s.ships.kade&&!s.lost.includes('kade')&&outlawCrossing(hole())"));
});

test('a saved earlier Greyhaven approach retires the old Kade seat even after the pilot has flown back from the hole',()=>{
 const run=postBattle();run("s.open=true;u.exitApproach=true;again();updateOutlaw(.01);again()");
 assert.ok(run("s.departed&&!kade()&&outlawCrossing(hole())&&u.exitApproach&&!s.lost.includes('kade')"));
});

test('the three named defenders hold fire on Rook for the sortie despite hostile faction standing',()=>{
 const run=postBattle();
 run(`p.rep['Lane Hackers']=-90;const guns=world.filter(e=>e.iceBattery!=null);
 const cold=guns.every(e=>!isHostile(e)&&contactDisposition(e)==='Neutral')&&contactDisposition(raidPort())==='Neutral';
 guns[1].retaliating=true;const individual=guns.map(isHostile);delete p.mission.outlaw.raid;
 const regional=guns.every(isHostile);`);
 assert.equal(run('guns.length'),3);assert.ok(run("cold&&individual.join()==='false,true,false'&&regional"));
});

test('leaving Kade before the heavy fighters arrive restarts a ten-second separation clock each time the pilot returns',()=>{
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Magellan',chapter:3,wayfarerSurvey:1,port:null});
 p.mission={source:'story',index:3,step:6,system:p.system,n:0,departureRevision:2,lanternDeparture:{branch:'after'}};
 spawnLocal();enterFlight();let s=outlawState();const kade=()=>outlawShip('kade');
 updateOutlaw(7);const launched=raidShips().find(e=>e.outlawRole==='kade');launched.docked=false;delete launched.npcPort;const movePilot=x=>{flight.pos=V.add(kade().pos,[x,0,0])};
 movePilot(6010);updateOutlaw(6.9);const early=s.raid.far||0;
 updateOutlaw(.2);const armed=s.raid.far;
 movePilot(6000);updateOutlaw(.1);const inside=s.raid.far;
 movePilot(6001);updateOutlaw(5);save();startPilot('classic');s=outlawState();const partial=s.raid.far,order=assignmentText();missionTarget();const marked=target()===kade();pilotCommand('goto');const returning=assignmentText();
 updateOutlaw(4.99);const alive=mode==='flight'&&!s.raid.incoming&&s.raid.far<10;
 const seat=kade().pos.slice();updateOutlaw(.011);const lost=mode==='dead'&&!kade()&&eventsFX.some(e=>e.type==='detonation'&&dist(e.pos,seat)<.001);
 const oldCalls=s.raid;respawn();const again=mode==='flight'&&!outlawState().raid.far&&radio?.orderBook!==oldCalls;`);
 assert.equal(run('early'),0);assert.ok(Math.abs(run('armed')-.1)<1e-8);assert.equal(run('inside'),0);
 assert.match(run('order'),/6 km of Kade · 5 s.*Go To/);assert.ok(run('marked'));assert.match(run('returning'),/Closing on Kade/);
 assert.equal(run('partial'),5);assert.ok(run('alive&&lost&&again'));
});

test('the last heavy fighter cancels separation before Bell completes the farewell',()=>{
 const run=postBattle();
 run(`s.age=50;u.far=9.9;flight.pos=V.add(kade().pos,[6500,0,0]);updateOutlaw(.2)`);
 assert.ok(run("mode==='flight'&&kade()&&!u.far&&!u.heard.includes('farewell')&&raidFoes().length===0"));
 assert.doesNotMatch(run('assignmentText()'),/Return within/);
});

test('a fire interrupts the reply from Beckford and Tobin can retrieve it once',()=>{
 for(const burned of [false,true]){
  const run=postBattle();
  run(`p.lanternInquiry={route:'wire',crews:3};p.lanternGalleryBurned=${burned};
    playTo('split');while(!s.open)tickOrders();again();`);
  assert.equal(run('p.lanternInquiry.relay'),burned?'held':'hoist');
  assert.match(run('lanternInquiryNote()'),burned?/gallery went dark/:/Three taps/);
  run('payTobinWages();payTobinWages()');
  assert.equal(run('p.lanternInquiry.relay'),burned?'counter':'hoist');
  assert.equal(run("p.log.filter(l=>l.includes('Three taps on the infirmary')).length"),1);
  assert.doesNotMatch(run("availablePortReports().find(r=>r.id==='beckford-enquiry').body.join(' ')"),/Three taps/);
 }
});

test('the separation marker leaves the current lock alone and Go To can recover Kade during the raid',()=>{
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Magellan',chapter:3,wayfarerSurvey:1,port:null});
 p.mission={source:'story',index:3,step:6,system:p.system,n:0,departureRevision:2,lanternDeparture:{branch:'after'}};
 spawnLocal();enterFlight();const s=outlawState(),u=s.raid;u.launchKade=u.incoming=true;u.incomingAt=0;buildLanternRaid(s);
 const kade=raidShips().find(e=>e.outlawRole==='kade');kade.docked=false;delete kade.npcPort;
 kade.pos=V.add(raidPort().pos,[400,25,560]);flight.pos=V.add(kade.pos,[6100,0,0]);s.age=15;
 armLanternRaid(s);const lock=raidFoes()[0];focusId=lock.id;updateOutlaw(.05)`);
 assert.ok(run('target()===lock&&obj()===kade'));
 run(`missionTarget();pilotCommand('goto');
 for(let i=0;i<195&&mode==='flight'&&u.far;i++)updateFlight(.05)`);
 assert.ok(run("mode==='flight'&&!u.far&&dist(flight.pos,kade.pos)<=6000&&raidFoes().includes(obj())"));
});
