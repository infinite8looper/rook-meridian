import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// A fresh VM for each side of a cold load. The channel and its media
// cursor are deliberately independent of the mission and dispatch clock.
function cabin(storage){
 const {run}=game({storage,startFree:false});
 run(`mountViewer=renderPortVista=()=>{};
  let active=null,offset=0;
  AudioDeck.speak=(line,speaker,t=0)=>{active=VoiceBank.key(line,speaker);offset=t};
  AudioDeck.stopVoice=()=>{active=null};
  AudioDeck.recordedTime=k=>k===active?offset:null;
  AudioDeck.isSpeaking=()=>!!active;
  const cue=()=>radio?.returnCue, state=()=>JSON.stringify([sunwardFlight().calls,sunwardFlight().wait,p.credits,p.transmissions]);
  const tick=t=>{updateRadio(t);if(step().stationDefense)updateDefense(t);else updateSunwardFlight(t)};
  const nextCall=()=>{active=null;tick(12)};`);
 return run;
}

function depart(storage,read){
 const run=cabin(storage);
 run(`p=newPilot('classic');
  Object.assign(p,{chapter:2,rank:5,system:'California',port:'Willard Research Station',copperSurvey:1,borderSurvey:1,
   passageArrival:'${read?'both':'leader'}',passageScanned:${read},passageStatement:'${read?'read':'listen'}'});
  p.mission={source:'story',index:2,n:0,system:p.system,willardRevision:7,advancePaid:3000,
   step:ClassicStory[2].steps.findIndex(st=>st.kind==='returnPatrol'),
   passage:{phase:'hold',stationOrders:true,poses:{},lost:[],calls:[]}};
  spawnLocal();finishLaunch();flight.pos=V.add(returnPorts().port.pos,[0,1400,0]);nextCall()`);
 return run;
}

function resume(storage,run,call){
 assert.equal(run('cue()'),call);
 const voice=run('active');
 assert.ok(voice&&run('VoiceBank.clips[active]'));
 run("offset=1.42;tick(1.42);const paused=state();openPage('pause');back()");
 assert.ok(run("active&&offset===1.42&&state()===paused"));
 run("offset=2.17;tick(.75);save()");
 const cold=cabin(storage);
 cold("startPilot('classic')");
 assert.equal(cold("cue()"),call);
 assert.equal(cold("active"),voice);
 assert.equal(cold("offset"),2.17);
 assert.equal(cold("state()"),run("state()"));
 return cold;
}

for(const call of ['filed','kept']){
 test('Kade keeps her place in the '+call+' reply through Pause and cold Continue',()=>{
  const storage=new Map(),run=depart(storage,call==='filed');
  const cold=resume(storage,run,call);
  assert.ok(cold("p.heardFreightReceipt&&!sunwardFlight().routeGiven"));
  cold("nextCall()");
  assert.equal(cold("cue()"),'launch');
  assert.ok(cold('!sunwardFlight().routeGiven'));
  cold("nextCall()");
  assert.ok(cold('sunwardFlight().routeGiven&&obj()===returnPorts().moon'));
 });
}

test('the patrol camera holds its cut through the second challenge and opens combat once',()=>{
 const storage=new Map(),run=depart(storage,false);
 run(`flight.pos=V.add(returnPorts().port.pos,[0,6501,0]);
  for(let i=0;i<8&&cue()!=='repeat';i++)nextCall()`);
 const cold=resume(storage,run,'repeat');
 assert.ok(cold('returnCameraActive()'));
 assert.equal(cold('JSON.stringify(returnCamera().eye)'),run('JSON.stringify(returnCamera().eye)'));
 cold("nextCall()");
 assert.ok(cold("sunwardFlight().phase==='combat'&&!returnCameraActive()&&returnFighters().length===3"));
});

test('Greyfin retains the formation slot and camera position through Strider’s recall',()=>{
 const storage=new Map(),run=cabin(storage);
 run(`p=newPilot('classic');
  Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,port:'California Minor'});
  p.mission={source:'story',index:2,n:0,willardRevision:7,system:p.system,
   step:ClassicStory[2].steps.findIndex(st=>st.kind==='cruiserRun')};
  spawnLocal();finishLaunch();
  const lead=returnShip('cruiser0');flight.pos=V.add(lead.pos,[0,100,300]);maneuver('formation',lead);
  for(let i=0;i<15&&cue()!=='recall';i++)nextCall()`);
 const cold=resume(storage,run,'recall');
 assert.ok(cold('greyfinCameraActive()'));
 assert.equal(cold('JSON.stringify(greyfinCamera().eye)'),run('JSON.stringify(greyfinCamera().eye)'));
 cold("nextCall()");
 assert.equal(cold('cue()'),'query');
});

test('a completed reply keeps its caption without repeating the recording on a second Continue',()=>{
 const storage=new Map(),run=depart(storage,true);
 run("active=null;tick(.2);openPage('pause');back();save()");
 assert.ok(run("cue()==='filed'&&!active&&sunwardFlight().take.finished"));
 for(let i=0;i<2;i++){
  const cold=cabin(storage);
  cold("startPilot('classic');save()");
  assert.ok(cold("cue()==='filed'&&radio.line===passageDeskLines.filed[1]&&!active"));
  assert.equal(cold("state()"),run("state()"));
 }
});

for(const [call,amount] of [['transferFull',3000],['transferLoss',2000]]){
 test('the '+amount+' credit payment survives interruption without posting twice',()=>{
  const storage=new Map(),run=cabin(storage);
  run(`p=newPilot('classic');
   Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,port:'California Minor'});
   p.mission={source:'story',index:2,n:0,willardRevision:7,advancePaid:3000,system:p.system,
    step:ClassicStory[2].steps.findIndex(st=>st.kind==='cruiserRun')};
   spawnLocal();finishLaunch();
   const fleet=sunwardFlight();fleet.phase='relief';fleet.calls=[];fleet.air=null;fleet.wait=0;
   flight.pos=V.add(defenseStation().pos,[0,1400,0]);
   returnShip('cruiser0').pos=V.add(flight.pos,[50,0,0]);
   updateSunwardFlight(.01);updateDefense(.01);updateDefense(60);
   if(${amount===2000})hurt(returnShip('cruiser1'),1e6,1e6);
   for(const e of defenseHostiles())hurt(e,1e6,1e6,'pulse',false);
   updateDefense(.01);const funds=p.credits;
   for(let i=0;i<350&&p.mission&&!p.mission.balancePaid;i++){active=null;tick(.5)}`);
  const cold=resume(storage,run,call);
  cold("for(let i=0;i<350&&p.mission;i++){active=null;tick(.5)}");
  assert.ok(cold("!p.mission&&p.paleWatch.balance==="+amount));
  assert.equal(cold('p.credits')-run('funds'),amount);
  assert.equal(cold("p.log.filter(v=>v.startsWith('Pale Reach relief payment')).length"),1);
 });
}
