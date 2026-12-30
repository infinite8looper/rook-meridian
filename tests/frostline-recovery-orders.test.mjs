import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function recoveryFlight({run}=game({startFree:false})){
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,zone21Survey:1,
  prisonSurvey:1,hearthSurvey:1,vigilSurvey:1,iversAboard:true,striderFell:true,downriverBoats:{escaped:[],lost:[]}});
 p.mission={source:'story',index:10,step:9,system:p.system,rescueRevision:1,
  prisonWing:{kade:{health:770},ward:{health:710},cruiserEscort0:{health:137}},ferryOrigin:'Texas'};
 spawnLocal();enterFlight();flight.pos=V.add(rescueGate().pos,[0,225,150]);const mouth=slateSurveyPoint(...recoveryMouthFix);
 const tick=()=>{updateRadio(.1);updateRescueFlight(.1)};tick();
 const heard=k=>expeditionState().prisonReturn.heard.includes(k);
 const waitFor=k=>{for(let i=0;i<1500&&!heard(k);i++)tick();if(!heard(k))throw Error('No message '+k)};
 const marks=()=>world.filter(e=>e.expeditionRole&&frostlineShipMarked(e)).map(e=>e.expeditionRole).sort().join(',');
 const lock=role=>{focusId=expeditionShip(role).id};
 const again=()=>{save();startPilot('classic')};
 `);
 return run;
}

test('the return course, combat orders and revealed berth leave a chosen ship on the sight through Continue',()=>{
 const run=recoveryFlight();
 assert.ok(run("!obj()&&marks()==='kade,ward'"));
 run("lock('ward');waitFor('homePursuit');again();");
 assert.ok(run("obj().expeditionMark===recoveryMouthName&&target()===expeditionShip('ward')"));
 run("flight.pos=V.add(mouth,[5000,0,0]);tick();");
 assert.ok(run("marks()==='kade,ward'&&expeditionState().phase==='pursuit'"));
 run("flight.pos=V.add(mouth,[4999.9,0,0]);tick();again()");
 assert.ok(run("marks()==='helmstead,kade,recoveryCruiser0,recoveryCruiser1,recoveryCruiser2,ward'&&target()===expeditionShip('ward')&&obj()?.expeditionMark===recoveryMouthName"));
 run("waitFor('askIvers');again();");
 assert.ok(run("!obj()&&!world.some(e=>e.expeditionMark===recoveryMouthName)&&target()===expeditionShip('ward')"));
 run("waitFor('carrierWake');");
 assert.ok(run("!!laneRoutePort(ferryName)&&!obj()"));
 run("waitFor('carrierInvitation');again();");
 assert.ok(run("obj()===laneRoutePort(ferryName)&&target()===expeditionShip('ward')&&recoveryFlightOrders(expeditionState())[0].includes('Dock')"));
});

test('damage cannot repair a returning officer and the completed course transmission repairs both exactly once',()=>{
 const run=recoveryFlight();
 run(`const fraction=role=>{const ship=expeditionShip(role);return ship.health/ship.maxHealth};
 const hitOfficer=role=>{
  const ship=expeditionShip(role);ship.shield=0;
  resolveVesselProjectile({damage:ship.maxHealth,shieldDamage:0,weaponKind:'energy',vel:[0,0,1]},
   {entity:ship,point:ship.pos,mount:null},false,null);
 };
 for(const [role,part] of [['ward',.1],['kade',.6]]){
  const ship=expeditionShip(role);ship.health=part*ship.maxHealth;hitOfficer(role);
 }
 const before=[fraction('ward'),fraction('kade')];
 waitFor('homePursuit');again();const repaired=[fraction('ward'),fraction('kade')];
 hitOfficer('ward');hitOfficer('kade');again();tick();`);
 const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' expected '+expected);
 for(const [key,expected] of [['before',[.1,.6]],['repaired',[.8,1]],["[fraction('ward'),fraction('kade')]",[.8,.9]]])
  [...run(key)].forEach((value,i)=>near(value,expected[i]));
});

test('the last recorded syllable saves the repair before an advisory can take the channel',()=>{
 const storage=new Map(),open=()=>game({startFree:false,storage});
 const run=recoveryFlight(open());
 run("const ward=expeditionShip('ward');ward.health=.1*ward.maxHealth;save()");
 const {run:resume}=open();
 resume(`let speaking=false;AudioDeck.speak=line=>{speaking=line===rescueTalk.homePursuit[1]};
  AudioDeck.isSpeaking=()=>speaking;startPilot('classic');
  for(let i=0;i<300&&!speaking;i++){updateRadio(.1);updateRescueFlight(.1)}`);
 assert.ok(resume("radio.flightOrder==='homePursuit'&&radio.orderVoiced"));
 resume('updateRadio(30)');
 const repaired="expeditionState().prisonReturn.heard.includes('homePursuit')";
 assert.equal(resume(repaired),false);
 resume("speaking=false;updateRadio(.05);say('Channel advisory','Traffic control')");
 const {run:reload}=open();
 reload("startPilot('classic')");
 assert.ok(reload(repaired));
 assert.ok(reload("const ward=expeditionShip('ward');Math.abs(ward.health/ward.maxHealth-.8)<1e-8"));
});

test('the original 5 km contact trigger works even if the pilot outruns the spoken course',()=>{
 const run=recoveryFlight();
 run("lock('cruiserEscort0');flight.pos=V.add(mouth,[0,4990,0]);tick();");
 assert.ok(run("!heard('homePursuit')&&expeditionState().prisonReturn.mouthAt!=null&&!!expeditionShip('mouthScreen2')&&!expeditionShip('mouthScreen3')&&target()===expeditionShip('cruiserEscort0')&&!obj()"));
});

test('mouth recall gives credit for closing, stops at the blockading fleet and leaves a joined Kade wing on frequency',()=>{
 const run=recoveryFlight();
 run(`const entry=flight.pos.slice();waitFor('homePursuit');const state=()=>expeditionState().prisonReturn;
 const until=fn=>{for(let n=0;n<900&&!fn();n++)tick();if(!fn())throw Error('Timed out')};
 until(()=>state().recall?.due!=null);const deadline=state().recall.due;
 flight.pos=V.add(flight.pos,V.mul(V.unit(V.sub(mouth,flight.pos)),901));
 until(()=>state().clock>deadline+.1);const madeProgress=state().recall.heard.length===0&&!state().recall.calls.length;
 flight.auto=expeditionShip('kade').id;flight.autoMode='formation';
 const quietUntil=state().clock+23;until(()=>state().clock>quietUntil);
 const stayedQuiet=state().recall.heard.length===0&&!state().recall.calls.length;
 flight.auto=flight.autoMode=null;until(()=>radio?.flightOrder==='recoveryMouthRecall');const recorded=VoiceBank.clips[VoiceBank.key(radio.line,radio.speaker)];
 again();until(()=>radio?.flightOrder==='recoveryMouthRecall');flight.pos=V.add(mouth,[4998,0,0]);tick();`);
 for(const check of ['madeProgress','stayedQuiet','recorded','!state().recall',"radio?.flightOrder!=='recoveryMouthRecall'",'state().mouthAt!=null'])assert.ok(run(check),check);
});

test('four completed berth reminders retain the failure on Continue and retry restores the gate arrival',()=>{
 const run=recoveryFlight();
 run(`const start=flight.pos.slice();flight.pos=V.add(mouth,[4500,0,0]);waitFor('carrierBerth');tick();
 let r=expeditionState().prisonReturn;for(let i=0;i<1500&&mode==='flight';i++){
  if(r.recall?.heard.length===3&&radio?.flightOrder==='recoveryBerthRecall'&&radio.time>2)break;
  tick()
 }`);
 assert.ok(run("mode==='flight'&&r.recall.heard.length===3&&r.recall.reason===24192&&radio.flightOrder==='recoveryBerthRecall'&&!!VoiceBank.clips[VoiceBank.key(radio.line,radio.speaker)]"));
 run("for(let i=0;i<100&&mode==='flight';i++)tick();startPilot('classic');");
 assert.ok(run("mode==='dead'&&page==='loss'&&ui.innerHTML.includes('failed to dock with Night Ferry')"));
 run("respawn();");
 assert.ok(run("mode==='flight'&&dist(start,flight.pos)<.01&&!expeditionState().prisonReturn.recallFailed&&expeditionShip('cruiserEscort0').health===137"));
});

test('the escape score follows the completed radio calls, the timed reveal and the invitation after Continue',()=>{
 const run=recoveryFlight();
 run(`let state;AudioDeck.tick=(dt,sound)=>{state=sound};
 const cue=()=>{tickSoundtrack(.025);return ['chase','gateChallenge','combat','victory','anticipation'].filter(k=>state[k]).join(',')};
 const first=cue();waitFor('homePursuit');flight.pos=V.add(mouth,[4800,0,0]);tick();const contact=cue();
 waitFor('homeCapital');const challenge=cue();const challengeCleared=state.combatCleared;
 waitFor('askIvers');const defense=cue();const ringing=!state.combatCleared;
 while(expeditionState().prisonReturn.revealAt==null)tick();const victory=cue();again();const resumed=cue();
 waitFor('carrierInvitation');const boarding=cue();const noBattleTail=state.combatCleared;`);
 assert.deepEqual([...run('[first,contact,challenge,defense,victory,resumed,boarding]')],['chase','chase','gateChallenge','combat','victory','victory','anticipation']);
 assert.ok(run('challengeCleared&&ringing&&noBattleTail'));
});

test('the carrier remembers a close docking request and releases it only when the pilot keeps the order',()=>{
 for(const cancel of [true,false]){
  const run=recoveryFlight();
  run(`flight.pos=V.add(mouth,[4500,0,0]);waitFor('carrierInvitation');let port=laneRoutePort(ferryName);
   flight.pos=berthFrame(port).exit;focusId=port.id;keyFlight('F3',{});
   const held=heldDockOrder()?.target===port&&!flight.sequence;
   again();port=laneRoutePort(ferryName);const stayed=heldDockOrder()?.target===port;
   if(${cancel})keyFlight('Escape',{});
   waitFor('carrierBerth');tick();`);
  assert.ok(run('held&&stayed&&!heldDockOrder()'));
  assert.equal(run("!!(flight.sequence?.kind==='dock'||flight.autoMode==='dock'&&flight.auto===port.id||p.port===ferryName)"),!cancel);
 }
});

test('a carrier round starts a five-second sectional breakup that resumes without repeating the blasts',()=>{
 const run=recoveryFlight();
 run(`flight.pos=V.add(mouth,[4500,0,0]);waitFor('carrierWake');
 const state=()=>expeditionState().prisonReturn,victim=()=>expeditionShip('recoveryCruiser0');
 const carrier=()=>laneRoutePort(ferryName),impact=(from,damage)=>resolveVesselProjectile(
  {source:from.id,damage,shieldDamage:0,weaponKind:'laser',vel:[1,0,0]},
  {entity:victim(),point:victim().pos,mount:null},false,from);
 victim().shield=0;impact(expeditionShip('ward'),1e5);const unrelated=!state().breaches&&!!victim();
 impact(carrier(),12);const start=state().breaches.recoveryCruiser0;
 const clips=[];soundAt=(name,pos,detail)=>{if(name==='explosion')clips.push({age:state().clock-start,...detail})};
 const advance=age=>{while(state().clock-start+.001<age)tick()};
 advance(1.6);again();impact(carrier(),1e5);const savedStart=state().breaches.recoveryCruiser0;
 advance(4.9);const stillAlive=!!victim();advance(5.1);again();
 const spans=clips.filter(q=>q.kind==='section').map(q=>q.age);
 const gone=!victim()&&!!expeditionShip('recoveryCruiser1')&&expeditionState().lost.filter(k=>k==='recoveryCruiser0').length===1;`);
 assert.ok(run('unrelated&&start===savedStart&&stillAlive&&gone'));
 const spans=[...run('spans')];assert.equal(spans.length,4);
 for(const [i,expected] of [1,1.5,2.5,4].entries())assert.ok(Math.abs(spans[i]-expected)<.101);
});

test('carrier reveal moves between the two surveyed camera poses and retains its horizontal lens',()=>{
 const run=recoveryFlight();
 run(`const shot=t=>recoveryRevealCamera(t,1.85),start=shot(0),end=shot(4),half=shot(2);
 const source=pos=>slateSurveyPoint(...pos),near=(a,b)=>dist(a,b)<.005;
 const axis=V.unit(V.sub(source([64773.078156,174.141702,17594.21063]),source([64773,174.2537,17593.22])));
 flight.pos=V.add(mouth,[0,0,4000]);waitFor('carrierWake');const beforeSave=rescueCamera(chaseCam(.1));again();
 const restored=rescueCamera(chaseCam(.1));`);
 assert.ok(run('near(start.eye,source([64782.5,83.02621,17634.98]))&&near(end.eye,source([64773,174.2537,17593.22]))'));
 assert.ok(run('near(half.eye,V.mix(start.eye,end.eye,.5))&&near(shot(12).eye,end.eye)&&V.dot(end.basis[2],axis)>.99999'));
 assert.ok(run('Math.abs(2*Math.atan(Math.tan(start.fov/2)*1.85)-70*Math.PI/180)<1e-8&&near(restored.eye,beforeSave.eye)'));
 run("const film=expeditionState().prisonReturn;film.clock=film.revealAt+19.99;");
 assert.ok(run('rescueCameraActive()'));
 run('film.clock+=.02');assert.equal(run('rescueCameraActive()'),false);
});

test('Night Ferry fires from its fitted barrels and a resumed volley keeps its cruiser targets',()=>{
 const run=recoveryFlight();
 run(`Math.random=seeded('Frostline carrier batteries');flight.pos=V.add(mouth,[0,0,4000]);waitFor('carrierWake');
  const carrier=()=>laneRoutePort(ferryName),mounts=()=>cedarBatteryMounts(carrier()),salvos=[];
  const emit=launchBolt;launchBolt=(pos,vel,options)=>{
   if(options.tidalGun){
    const mount=mounts().find(m=>m.key===options.mount),pose=cedarGunPose(carrier(),mount);
    salvos.push({socket:mount.key,atTip:pose.muzzles.some(q=>dist(pos,q)<1e-7),role:options.victimRole});
   }
   return emit(pos,vel,options);
  };
  const seconds=n=>{for(let i=0;i<n*60;i++)updateFlight(1/60)};
  const rounds=()=>bolts.filter(b=>b.tidalGun&&b.age<b.ttl);
  for(let i=0;i<480&&!rounds().length;i++)updateFlight(1/60);
  const snap=()=>rounds().map(b=>[b.mount,b.victimRole,b.pos.join(','),b.age].join('|')).sort().join(';');
  const before=snap();again();const restored=snap();
  const attached=rounds().every(b=>b.source===carrier().id&&b.victim===expeditionShip(b.victimRole)?.id);
  `);
 // Keep all 960 simulation steps, with a fresh VM watchdog for each four seconds.
 for(let batch=0;batch<4;batch++)run('seconds(4)');
 assert.deepEqual([...run('mounts().map(m=>m.spec.muzzles.length)')],[1,1,1,1,2,2,2,2]);
 assert.ok(run('before.length>0&&before===restored&&attached'));
 assert.ok(run("salvos.length>0&&salvos.every(b=>b.atTip&&b.role)&&new Set(salvos.map(b=>b.socket)).size>=2"));
 assert.ok(run("recoveryCapitals.slice(1).every(([role])=>expeditionState().lost.includes(role))"));
});

test('the carrier cloak holds for three seconds, sounds once and unrolls over five more through Continue',()=>{
 const run=recoveryFlight();
 run(`const calls=[];soundAt=(name,pos)=>{if(name==='carrier-cloak')calls.push(pos.slice())};
  flight.pos=V.add(mouth,[0,0,4000]);const state=()=>expeditionState().prisonReturn;
  while(state().revealAt==null)tick();
  const age=()=>state().clock-state().revealAt;
  const to=t=>{while(age()+.001<t)tick()};
  const cloak=()=>ferryCloakPlane(laneRoutePort(ferryName))?.fraction||0;
  const initial=cloak();to(2.9);const quiet=!calls.length&&cloak()===1;again();
  to(5.5);const half=cloak();again();const resumed=cloak();to(8.1);const end=cloak();`);
 assert.ok(run("initial===1&&quiet&&Math.abs(half-.5)<.03&&Math.abs(half-resumed)<.00001&&end===0"));
 assert.ok(run("calls.length===1&&dist(calls[0],laneRoutePort(ferryName).pos)<.01"));
});

test('the plate offers Night Ferry over the blockade once Kade has called everyone aboard',()=>{
 const run=recoveryFlight();
 run(`waitFor('homePursuit');flight.pos=V.add(mouth,[0,900,0]);waitFor('askIvers');
 const cruiser=expeditionShip('helmstead'),beside=()=>{flight.pos=V.add(cruiser.pos,[0,500,0]);focusId=cruiser.id;flight.lastHit=simTime;flight.auto=flight.autoMode=null};
 const plate=()=>{const a=currentTask()?.action;return a?a.verb+' '+a.object:''};beside();`);
 // While the wing is held at the mouth, the cruiser is a fair target.
 assert.match(run('plate()'),/Track|Fire on|Closing on/);
 // She stays in the line for the story after her guns are beaten. Do not send
 // the pilot after a hull that will not go down.
 run('cruiser.health=1');
 assert.doesNotMatch(run('plate()'),/Helmstead/);
 run("cruiser.health=2000;waitFor('carrierBerth');tick();beside()");
 assert.match(run('plate()'),/Night Ferry/);
 assert.doesNotMatch(run('plate()'),/Track|Target|Helmstead/);
});
