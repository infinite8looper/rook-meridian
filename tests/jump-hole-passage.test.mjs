import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function departure(){
 const {run}=game();
 run(`p.slot='free';arrive('Hamburg');
  const mouth=world.filter(e=>e.kind==='hole'&&e.destination==='Frankfurt')[1];
  flight.pos=V.add(mouth.pos,[23,-15,36]);flight.yaw=.85;flight.pitch=.61;flight.roll=-.48;
  flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);flight.vel=[16,23,50];
  const original=[...flight.pos,flight.yaw,flight.pitch,flight.roll];transitStart(mouth);const seed=jumpPresentation().tunnelSeed;
  const pose=()=>JSON.stringify([flight.pos,flight.vel,flight.speed,flight.throttle,flight.yaw,flight.pitch,flight.roll,transit?.age,transit?.passagePhase,transit?.e?.holeChart?.nickname,jumpPresentation()?.tunnelSeed]);`);
 return run;
}

test('a normal hole holds the accepted pose, changes system at seven seconds and brakes along the reciprocal solar',()=>{
 const run=departure();
 run(`let calls=0,arrivalVoice;const oldSay=say;say=function(line,speaker){
  if(line.startsWith('Jump complete.')){calls++;arrivalVoice=VoiceBank.key(line,speaker)}
  return oldSay(...arguments)
 };updateFlight(6.988);`);
 assert.ok(run("p.system==='Hamburg'&&jumpPresentation().opacity===1&&JSON.stringify(original)===JSON.stringify([...flight.pos,flight.yaw,flight.pitch,flight.roll])"));
 run('updateFlight(.012);const port=transit.e,end=transit.end.slice(),axis=V.basis(port.yaw,port.pitch,port.roll)[2];');
 assert.ok(run("p.system==='Frankfurt'&&port.portalIndex===1&&jumpPresentation().ordinaryHole&&jumpPresentation().tunnelSeed===seed&&transit.passagePhase==='in'&&Math.abs(jumpPresentation().phase-7)<1e-7"));
 assert.ok(run('dist(flight.pos,V.add(end,V.mul(axis,2000)))<1e-6&&!port.holeDoor'));
 run('updateFlight(3);');
 assert.equal(run('flight.speed'),4000);assert.equal(run('calls'),0);
 run('updateFlight(.25);');
 assert.ok(run('dist(flight.pos,V.add(end,V.mul(axis,1125)))<1e-6&&dist(flight.vel,V.mul(axis,-3000))<1e-6&&jumpPresentation().opacity>0'));
 run('updateFlight(.15);');
 assert.ok(run('jumpPresentation().opacity<1e-8'));
 run('updateFlight(.6);');
 assert.ok(run('dist(flight.pos,end)<1e-7&&flight.speed<1e-7&&!!transit&&calls===1'));
 assert.ok(run("arrivalVoice===VoiceBank.key(VoiceBank.arrivalLine('Frankfurt'),'Ship computer')&&!!VoiceBank.clips[arrivalVoice]"));
 run('updateFlight(.99);manualFlight();const guarded=!!transit;updateFlight(.01);');
 assert.ok(run('guarded&&!transit&&flight.holeArrivalRest&&dist(flight.pos,end)<1e-7&&flight.speed===0&&!port.holeDoor'));
});

test('every charted destination has its own recorded arrival in the ship computer voice',()=>{
 const {run}=game();
 assert.ok(run(`new Set(U.systems.map(system=>VoiceBank.clips[VoiceBank.key(VoiceBank.arrivalLine(system.name),'Ship computer')])).size===U.systems.length&&
  U.systems.every(system=>!!VoiceBank.clips[VoiceBank.key(VoiceBank.arrivalLine(system.name),'Ship computer')])`));
 run(`arrive('Alaska');const destinationCall=radio.line;const controlSpeaker=radio.speaker;
  flight.pos=[15000,0,0];lastHazard='';radio=null;updateEnvironment(0);const warning=radio;
  updateEnvironment(0);`);
 assert.ok(run(`destinationCall===VoiceBank.arrivalLine('Alaska')&&controlSpeaker==='Ship computer'&&
  warning===radio&&warning.line===VoiceBank.frostlineFog&&!!VoiceBank.clips[VoiceBank.key(warning.line,warning.speaker)]`));
});

test('the chase eye stays at its physical offset throughout the receiving brake at different frame rates',()=>{
 for(const fps of [24,30,60]){
  const run=departure();
  const error=run(`flight.view=prefs.pilotView='chase';updateFlight(7);chaseCam(1/${fps});
   let maxError=0;
   for(let frame=0;frame<5*${fps};frame++){
    if(frame===Math.floor(3.5*${fps})){save();startPilot('free')}
    for(let step=0;step<120/${fps};step++)updateFlight(1/120);
    const eye=chaseCam(1/${fps}).eye;
    maxError=Math.max(maxError,Math.abs(dist(eye,flight.pos)-Math.hypot(15.2,4.7)));
   }
   maxError`);
  assert.ok(error<1e-6,`chase camera drifted ${error} m at ${fps} fps`);
 }
});

test('slot reopening rebinds the right mouth and continues each distinct stage, including the last control lock',()=>{
 const run=departure();
 for(const dt of [1.14,5.87,2.99,.21,.84]){
  run('updateFlight('+dt+');');
  const saved=run('save();pose()');
  run("startPilot('free')");
  assert.equal(run('pose()'),saved);
 }
 run('updateFlight(.96);');
 assert.ok(run('!transit&&flight.holeArrivalRest'));
});

test('wrong slot, changed mission and old flight records cannot restart an ordinary passage',()=>{
 const run=departure();
 run("updateFlight(.123);save();const record={...p.loc.holePassage};transit=null;p.loc.holePassage.slot='classic';restoreSolarPassage();");
 assert.equal(run('transit'),null);
 run("p.loc.holePassage=record;p.mission={source:'job'};restoreSolarPassage();");
 assert.equal(run('transit'),null);
 run("p.mission=null;p.loc.holePassage.system='Frankfurt';restoreSolarPassage();");
 assert.equal(run('transit'),null);
 run('delete p.loc.holePassage;restoreSolarPassage();delete p.jumpHoleSurveys.Hamburg;transitStart(mouth);');
 assert.ok(run('!transit.passagePhase&&transit.duration===2.15'));
});

test('an obstruction behind the receiving plane changes the azimuth so the whole two-kilometre brake clears it',()=>{
 const run=departure();
 run(`transit=null;world=[mouth];hazardZones=[];const basis=V.basis(mouth.yaw,mouth.pitch,mouth.roll);
  const random=Math.random;Math.random=()=>0;
  const end=solarReleasePosition(mouth,basis),moon=add('planet','Test moon',V.add(end,V.mul(basis[2],900)),{r:88,scale:88});
  const actual=solarReleasePosition(mouth,basis,2000);Math.random=random;
  const from=V.add(actual,V.mul(basis[2],2000));`);
 assert.ok(run('dist(end,actual)>1&&segmentGap(from,actual,moon.pos)>moon.r+pilotModelRadius()'));
 assert.ok(run('Math.abs(dist(actual,mouth.pos)-Math.hypot(350,500))<1e-7'));
});

test('the system switch fades through white over both 1.5 second intervals',()=>{
 const run=departure();
 assert.deepEqual(JSON.parse(run(`JSON.stringify([
  ...[5,5.5,6.25,7].map(age=>solarSwitchWhite({passagePhase:'out',age})),
  ...[0,.75,1.5,3].map(age=>solarSwitchWhite({passagePhase:'in',age})),
  solarSwitchWhite(null),solarSwitchWhite({hole:true,age:1})])`)),[0,0,.5,1,1,.5,0,0,0,0]);
});

test('the chase HUD withdraws during the passage and returns on release or an earlier airborne save',()=>{
 const run=departure();
 run(`let layers=[];renderWorld=()=>{};flightCamera=()=>({});overlayFlight=()=>layers.push('pilot');
  resizeOverlay=()=>layers.push('clear');flight.view=prefs.pilotView='chase';renderFlightFrame(0);`);
 assert.ok(run("ui.dataset.holeExterior==='true'&&layers.at(-1)==='clear'"));
 run("updateTransit(6.25);save();startPilot('free');renderFlightFrame(0)");
 assert.ok(run("ui.dataset.holeExterior==='true'&&ui.dataset.holeWash==='true'&&layers.at(-1)==='clear'"));
 run("flight.view='cockpit';renderFlightFrame(0)");
 assert.ok(run("!ui.dataset.holeExterior&&ui.dataset.holeWash==='true'&&layers.at(-1)==='pilot'"));
 run("flight.view='chase';updateTransit(5.75);renderFlightFrame(0)");
 assert.ok(run("!transit&&!ui.dataset.holeExterior&&!ui.dataset.holeWash&&layers.at(-1)==='pilot'"));
 run("save();const older=readStore(slotKey('free'));delete older.loc.holePassage;delete older.loc.holeArrivalRest;localStorage.setItem(slotKey('free'),JSON.stringify(older));startPilot('free');renderFlightFrame(0)");
 assert.ok(run("!transit&&!ui.dataset.holeExterior&&!ui.dataset.holeWash&&layers.at(-1)==='pilot'"));
});
