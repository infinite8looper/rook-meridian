import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function enterGateDefense(firstSentryPresent=true){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,hearthSurvey:1,zone21Survey:1,vigilSurvey:1});
 p.mission={source:'story',index:10,step:5,system:p.system,ferryOrigin:'Texas',foldCrossed:true,rescueRevision:1};
 spawnLocal();enterFlight();let s=expeditionState(),r=s.vigilArray;
 Object.assign(r,{clock:150,deployed:8,watchArrived:10,departed:150});s.lost=['dish',...Array.from({length:6},(_,i)=>'screen'+i)];
 rescuePhase('muster');r.heard.push('fence');expeditionShip('kade').pos=V.add(expeditionShip('strider').pos,[2499,0,0]);updateFrostlineMuster(s,0);
 doAction('loadpilot:campaign-33105');s=expeditionState();r=s.vigilArray;
 flight.pos=V.add(expeditionShip('gateWatch0').pos,[0,0,-8999]);
 if(!${firstSentryPresent}){
  // A previously filed loss is restored by role when the gate formation is built.
  s.lost.push('gateWatch0');save();startPilot('classic');s=expeditionState();r=s.vigilArray;
  if(expeditionShip('gateWatch0'))throw Error('Recorded sentry loss was not restored');
 }
 updateFrostlineConvoy(s,0);
 expeditionShip('strider').pos=V.add(rescueGate().pos,[0,0,-11000]);flight.pos=expeditionShip('kade').pos.slice();
 const advance=dt=>{updateRadio(dt);updateFrostlineWatch(s,dt)};
 const until=condition=>{for(let i=0;i<3000&&!condition();i++)advance(.05);if(!condition())throw Error(r.heard+' / '+r.calls)};
 const reopen=()=>{save();startPilot('classic');s=expeditionState();r=s.vigilArray};
 const clear=()=>{for(const e of expeditionShips().filter(e=>e.gateOriginal))hurt(e,1e7);advance(0)};
 const completed=()=>r.heard.filter(k=>k.startsWith('fence')||k==='codes'||k==='accepted').join(',');
 const pending=key=>r.calls.includes(key),playing=key=>radio?.orderBook===r&&radio.flightOrder===key;
 advance(0);`);
 return run;
}

for(const delay of [0,8])test('early clearance keeps both attack timers with '+delay+' extra seconds on the warning',()=>{
 const run=enterGateDefense();
 assert.ok(run("playing('fenceChallenge')"));
 // Older checkpoints queued the second sentry before the first finished.
 run("advance(1);r.calls.push('fenceReply');clear();const hack=r.hackAt;reopen();until(()=>r.heard.includes('fenceChallenge'));advance(0)");
 assert.ok(run("s.phase==='codes'&&hack===r.hackAt&&r.breakAt==null&&r.challengeEnded>hack"));
 run("until(()=>r.clock-r.challengeEnded>=9.8)");
 assert.equal(run("pending('fenceBreak')"),false);
 run("until(()=>pending('fenceBreak'));const sentAt=r.clock;reopen();until(()=>r.heard.includes('fenceBreak'));advance(0)");
 assert.ok(run("sentAt-r.challengeEnded>=10&&sentAt-r.challengeEnded<10.1&&r.breakAt>r.hackAt&&r.prototypeWarningDue===r.breakAt+7"));
 // A prior save format kept breakAt and hackAt but did not store the timer.
 run("delete r.prototypeWarningDue;reopen();until(()=>playing('fenceGlass'));const receivedAt=r.clock");
 assert.ok(run('receivedAt>=r.breakAt+7'));
 // With the saved playhead the reply starts just before the gate unlocks.
 // A longer warning leaves clearance queued ahead of the captain's reply.
 run(`radio.time+=${delay};until(()=>playing('fenceGuns'));const replyAt=r.clock;
  until(()=>s.phase==='open'&&r.heard.includes('fenceGuns'))`);
 assert.equal(run('replyAt<r.unlockedAt'),delay===0);
 const end=delay?'accepted,fenceGuns':'fenceGuns,accepted';
 assert.equal(run('completed()'),'fenceChallenge,fenceWire,codes,fenceBreak,fenceDigits,fenceGlass,fenceCover,'+end);
 assert.ok(run("r.unlockedAt-r.hackAt>=50&&r.unlockedAt-r.hackAt<50.1"));
});

test('defender clearance cancels the pending seven-second warning before it is sent',()=>{
 const run=enterGateDefense();
 run("until(()=>r.breakAt!=null);until(()=>r.clock-r.breakAt>=6.85);clear();delete r.prototypeWarningDue;reopen();until(()=>s.phase==='open')");
 assert.ok(run("r.hackAt-r.breakAt>=6.85&&r.hackAt-r.breakAt<7"));
 assert.equal(run('completed()'),'fenceChallenge,fenceReply,fenceBreak,fenceWire,codes,fenceDigits,fenceCover,accepted');
});

test('a warning already transmitted earns Greyfin’s complete reply even if the last original dies during it',()=>{
 const run=enterGateDefense();
 run("until(()=>playing('fenceGlass'));const warningAt=r.clock;advance(.8);r.calls.push('fenceGuns');clear();const inProgress=playing('fenceGlass')&&radio.time>0&&!pending('fenceGuns');reopen();");
 assert.ok(run('inProgress&&warningAt-r.breakAt>=7&&warningAt-r.breakAt<7.1'));
 run("advance(.05);until(()=>playing('fenceWire'));const hackFirst=r.heard.includes('fenceGlass')&&pending('fenceGuns');until(()=>playing('fenceGuns'));const replying=r.heard.includes('fenceGlass')&&!r.heard.includes('fenceGuns')&&radio.time>8;until(()=>s.phase==='open')");
 assert.ok(run('hackFirst&&replying'));
 assert.equal(run('completed()'),'fenceChallenge,fenceReply,fenceBreak,fenceGlass,fenceWire,fenceGuns,codes,fenceDigits,fenceCover,accepted');
});

test('leaving New York retires an armed local timer before it can transmit in the prison system',()=>{
 const run=enterGateDefense();
 run(`clear();const gate=rescueGate();r.hackAt=r.clock-52;r.unlockedAt=r.clock-2;
 r.heard=['fenceChallenge','fenceReply','fenceWire','codes','fenceDigits','fenceCover','accepted','fenceBreak'];
 r.calls=[];radio=null;rescuePhase('open');advance(0);
 const armed=r.prototypeWarningDue===r.clock+7;
 flight.pos=V.add(gate.pos,V.mul(V.basis(gate.yaw,gate.pitch,gate.roll)[2],-gate.scale*.9));
 flight.speed=flight.throttle=0;flight.vel=[0,0,0];focusId=gate.id;keyFlight('F3',{});
 for(let i=0;i<1800&&p.system==='New York';i++)updateFlight(1/120);
 const crossed=p.system==='Alaska'&&p.mission.step===6&&r.clock<r.prototypeWarningDue;
 for(let i=0;i<120;i++)updateFlight(.1);
 const gone=!expeditionState().vigilArray&&!r.calls.includes('fenceGlass')&&radio?.flightOrder!=='fenceGlass';
 save();startPilot('classic');`);
 assert.ok(run("armed&&crossed&&gone&&!expeditionState().vigilArray"));
});

test('Greyfin receives no reply slot until the warning recording ends, including after a mid-clip Continue',()=>{
 const run=enterGateDefense();
 run(`until(()=>r.breakAt!=null);
 let speaking=false,head=1.23,restoredOffset;
 AudioDeck.speak=(line,speaker,offset)=>{speaking=true;restoredOffset=offset};
 AudioDeck.isSpeaking=()=>speaking;AudioDeck.stopVoice=()=>{speaking=false};
 AudioDeck.recordedTime=()=>head;
 until(()=>playing('fenceGlass'));clear();advance(12);
 const held=playing('fenceGlass')&&radio.orderVoiced&&!pending('fenceGuns')&&!r.heard.includes('fenceGlass');
 doAction('pause');doAction('home');doAction('campaigns');doAction('slot:classic');s=expeditionState();r=s.vigilArray;advance(0);const continued=playing('fenceGlass')&&restoredOffset===head&&!pending('fenceGuns');
 speaking=false;advance(0);const complete=playing('fenceWire')&&r.heard.includes('fenceGlass')&&pending('fenceGuns');
 speaking=false;advance(0);const next=playing('fenceGuns')&&radio.orderVoiced;`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([held,continued,complete,next])')),[true,true,true,true]);
});

test('a destroyed first sentry cannot issue the challenge or arm its completion trigger',()=>{
 const run=enterGateDefense(false);
 run("clear();until(()=>s.phase==='open')");
 assert.equal(run('r.challengeEnded??null'),null);
 assert.equal(run('completed()'),'fenceWire,codes,fenceDigits,fenceCover,accepted');
});

test('a sentry reply already on the air survives its sender’s destruction',()=>{
 const run=enterGateDefense();
 run("until(()=>playing('fenceReply'));hurt(expeditionShip('gateWatch1'),1e7);advance(.2);const onAir=playing('fenceReply')&&!r.heard.includes('fenceReply');until(()=>r.heard.includes('fenceBreak'))");
 assert.ok(run("onAir&&r.heard.includes('fenceReply')"));
});

test('the queued gate maneuver lights the dock control and can be canceled before clearance',()=>{
 const run=enterGateDefense();
 run(`clear();const gate=rescueGate();
 flight.pos=V.add(gate.pos,V.mul(V.basis(gate.yaw,gate.pitch,gate.roll)[2],-gate.scale*.9));focusId=gate.id;
 keyFlight('F3',{});const queued=r.requested&&flight.auto==null&&currentManeuver()==='dock';
 const lit=pilotControlState('dock',gate,currentManeuver());
 doAction('huddock');const toggled=!r.requested&&currentManeuver()==='manual'&&mode==='flight';
 keyFlight('F3',{});setCockpitThrottle(20);
 const lever=!r.requested&&currentManeuver()==='manual'&&flight.throttle===.2;
 keyFlight('F3',{});keyFlight('Escape',{});const escape=!r.requested&&mode==='flight';
 reopen();r.heard.push('accepted');updateFrostlineWatch(s,0);
 const stayed=s.phase==='open'&&!transit&&flight.auto==null;`);
 for(const condition of ['queued','lit.selected&&lit.available','toggled','lever','escape','stayed'])assert.ok(run(condition),condition);
});

test('the gate contact list distinguishes Greyfin, Rook’s wing, the trials flight and the fixed platforms on reload',()=>{
 const run=enterGateDefense();
 for(const role of ['strider','tender','kade','ward','prototype0','gatePlatform0']){
  const expected=role==='gatePlatform0'?'Gate platform':role==='prototype0'?'Trials fighter':
   ['kade','ward'].includes(role)?'Wing fighter':'Concord cruiser';
  assert.equal(run(`contactClass(expeditionShip('${role}'))`),expected);
 }
 run("reopen();const leader=expeditionShip('strider');flight.pos=V.add(leader.pos,[0,0,-200]);focusId=leader.id");
 assert.match(run('sensorReadout()'),/Concord cruiser.*CNS Greyfin/);
});

test('a fast pilot who clears both relief wings hears no late warning or orphaned reply',()=>{
 const run=enterGateDefense();
 run(`until(()=>r.heard.includes('fenceGuns'));clear();until(()=>playing('codes'));
 const wave=()=>expeditionShips().filter(e=>e.expeditionRole.startsWith('gatewing'));
 const takeWave=()=>wave().forEach(e=>hurt(e,1e7));
 takeWave();advance(.05);
 const second=r.secondRelief&&wave().length===4&&pending('fenceDigits');
 takeWave();reopen();advance(.05);
 const quiet=playing('codes')&&!wave().length&&!pending('fenceDigits')&&!pending('fenceCover');
 until(()=>s.phase==='open')`);
 assert.ok(run('second&&quiet'));
 assert.equal(run("r.heard.slice(-3).join(',')"),'fenceWire,codes,accepted');
 assert.ok(run('r.unlockedAt-r.hackAt>=50&&r.unlockedAt-r.hackAt<50.1'));
});

test('a relief warning already on the air still finishes with Kade’s reply after a reload',()=>{
 const run=enterGateDefense();
 run(`until(()=>r.heard.includes('fenceGuns'));clear();
 const takeWave=()=>expeditionShips().filter(e=>e.expeditionRole.startsWith('gatewing')).forEach(e=>hurt(e,1e7));
 takeWave();advance(.05);until(()=>playing('fenceDigits'));advance(1);
 takeWave();advance(.05);const left=radio.time;
 reopen();advance(0);const resumed=playing('fenceDigits')&&radio.time===left;
 until(()=>s.phase==='open')`);
 assert.ok(run('resumed'));
 assert.equal(run("r.heard.slice(-5).join(',')"),'fenceWire,codes,fenceDigits,fenceCover,accepted');
});
