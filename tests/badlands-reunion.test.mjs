import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function rescuePilot(step,reply='frequency'){
 const {run}=game();
 run(`mountViewer=()=>{};
 p=newPilot('classic');
 Object.assign(p,{system:'New York',port:${step===2?'null':"'Buffalo Base'"},chapter:10,
  vigilSurvey:1,hearthSurvey:1,striderReply:'${reply}',credits:5000});
 p.mission={source:'story',index:10,step:${step},system:p.system,ferryOrigin:'Texas',rescueRevision:1};
 spawnLocal();
 // The station frame loop is live. The harness records speech without a device.
 renderer.gl={};let deckNow=100;lastRender=deckNow;
 const frames=n=>{for(let i=0;i<n;i++)gameLoop(deckNow+=50)};
 const line=()=>rescueLine('roster');
 const reopen=()=>startPilot('classic');`);
 return run;
}

test('F3 at the cleared lower berth opens and saves the Strider reunion immediately on touchdown',()=>{
 const run=rescuePilot(2);
 run(`enterFlight();const state=expeditionState(),base=laneRoutePort('Buffalo Base'),frame=berthFrame(base);
 const requestDock=()=>{flight.pos=frame.mouth.slice();flight.vel=[0,0,0];flight.speed=flight.throttle=0;focusId=base.id;keyFlight('F3',{})};
 requestDock();const refused=mode==='flight'&&!flight.sequence&&!p.port;
 const foes=expeditionHostiles();for(const foe of foes)hurt(foe,1e5,1e5,'laser',true);
 for(let i=0;i<1000&&state.phase!=='berth';i++)updateFlight(.1);
 for(let i=0;i<1000&&['kade','ward'].some(role=>dist(expeditionShip(role).pos,base.pos)>=950);i++)updateFlight(.1);
 const clear=state.phase==='berth'&&state.vigilAmbush.heard.includes('third');
 const beforeLandingLog=vigilRescueLog();
 requestDock();for(let i=0;i<100&&!flight.sequence;i++)updateFlight(.02);`);
 assert.ok(run("refused&&foes.length===5&&clear&&flight.sequence?.kind==='dock'"));
 assert.ok(run("beforeLandingLog.includes('The presidential dispatch')&&!beforeLandingLog.includes('Strider’s repair berth')"));
 run(`finishApproach();const landingLine=line();
 const onDeck=()=>mode==='station'&&p.port==='Buffalo Base'&&p.mission.step===3&&lastPortTab==='president'&&presidentialRoom()==='roster';
 const opened=onDeck();reopen();`);
 assert.ok(run('opened&&onDeck()&&line()===landingLine&&vigilRescueLog().includes("Strider’s repair berth")'));
 // The last approach call can finish after landing. Keep it ahead of the meeting.
 assert.ok(run("landingLine==='berth'&&p.mission.rescuePending.includes('berth')"));
 assert.equal(run('storyBackdrop'),'badlands-intercom');
 assert.doesNotMatch(run('vigilRescueLog()'),/work boots|piano|shirts to wash/);
 run("doAction('president:next')");
 assert.equal(run('line()'),'boots');
 assert.equal(run('storyBackdrop'),'badlands-strider');
 assert.match(run('vigilRescueLog()'),/work boots/);
});

test('a saved reunion uses the playing recording offset and restores muted reading time',()=>{
 const run=rescuePilot(3);
 run(`let mediaTime=null,offset=null,voiceBusy=false;
 AudioDeck.recordedTime=()=>mediaTime;
 AudioDeck.isSpeaking=()=>voiceBusy;
 AudioDeck.speak=(words,actor,at=0)=>{offset=at};
 save();reopen();frames(10);mediaTime=1.375;save();mediaTime=null;reopen();`);
 assert.equal(run('line()'),'boots');
 assert.equal(run('offset'),1.375);
 assert.equal(run('p.mission.striderDeckCue.age'),1.375);
 run(`doAction('president:next');frames(60);save();reopen();`);
 assert.equal(run('line()'),'chair');
 // Three seconds of the 6.32 s line have already elapsed. The .45 s gap remains.
 run('frames(75)');
 assert.equal(run('line()'),'chair');
 run('frames(1)');
 assert.equal(run('line()'),'crew');
 // The timer must not cut off a recording still playing.
 run('voiceBusy=true;frames(201)');
 assert.equal(run('line()'),'crew');
 run('voiceBusy=false;frames(1)');
 assert.equal(run('line()'),'frequency');
});

for(const [reply,choice,answer] of [['duty','aunt','wall'],['frequency','ticket','nurse']]){
 test('the '+choice+' choice survives a legacy docked save, then releases the repair desk and second launch',()=>{
  const run=rescuePilot(3,reply);
  // An older docked pilot has a saved line, without a per-line playhead.
  run(`p.mission.rescueLine='${reply}';save();reopen();`);
  assert.equal(run('lastPortTab'),'president');
  assert.equal(run('line()'),reply);
  run('frames(220)');
  assert.ok(run("line()==='choose'&&!p.plateQuestion&&ui.innerHTML.includes('president:aunt')&&ui.innerHTML.includes('president:ticket')"));
  run(`frames(240);doAction('president:next');save();reopen();frames(20);`);
  assert.ok(run("line()==='choose'&&!p.plateQuestion&&lastPortTab==='president'"));
  run(`doAction('president:${choice}');reopen();`);
  assert.ok(run(`p.plateQuestion==='${choice}'&&line()==='${choice}'`));
  assert.doesNotMatch(run('vigilRescueLog()'),/piano|shirts to wash|visitors’ door|return gate/);
  run('frames(125)');
  assert.equal(run('line()'),answer);
  run('doAction("president:next");frames(90)');
  assert.ok(run("presidentialRoom()===null&&lastPortTab==='concourse'&&p.mission.step===4"));
  run(`reopen();const afterReload=lastPortTab,notice=ui.innerHTML.includes('lower berth under the red lamps');doAction('dock:market');const market=lastPortTab;
  p.hull-=20;doAction('service');const desk=lastPortTab,fee=supplies().repair[1],funds=p.credits;
  doAction('supply:repair');const repaired=p.hull===maxHull()&&p.credits===funds-fee;
  doAction('launch');const departure=flight.sequence?.kind;finishApproach();`);
  assert.ok(run("afterReload==='concourse'&&notice&&market==='market'&&desk==='outfit'&&fee>0&&repaired"));
  assert.ok(run("departure==='launch'&&mode==='flight'&&!p.port&&expeditionLeg()==='rescueShortcut'&&p.mission.step===4"));
  assert.equal(run("vigilRescueLog().split('Strider’s repair berth').length-1"),1);
  assert.match(run('vigilRescueLog()'),choice==='ticket'?/shirts to wash/:/on her piano/);
  assert.doesNotMatch(run('vigilRescueLog()'),choice==='ticket'?/on her piano/:/shirts to wash/);
 });
}

test('the ward, the captain and the three boat numbers enter the log only as the returns come in',()=>{
 const run=rescuePilot(7);
 run(`p.system='Alaska';p.port='Prison Station Mitchell';p.mission.system=p.system;
 p.mission.rescueLine='cabin';mode='station';showPresidentialRoom();`);
 assert.doesNotMatch(run('vigilRescueLog()'),/empty saucer|return gate|open envelope/);
 run("doAction('president:next');reopen()");
 assert.match(run('vigilRescueLog()'),/empty saucer/);
 assert.doesNotMatch(run('vigilRescueLog()'),/stayed at the wheel|Dipper|Linnet|Little May/);
 run('p.striderFell=true');
 assert.match(run('vigilRescueLog()'),/stayed at the wheel/);
 assert.doesNotMatch(run('vigilRescueLog()'),/Dipper|open envelope/);
 run(`p.mission.step=9;p.system=p.mission.system='New York';p.port=null;
 p.downriverBoats={escaped:[2,0],lost:[1]};save();reopen();logPage();`);
 assert.match(run('ui.innerHTML'),/id="vigil-evacuation".*Dipper · through the gate.*Linnet · lost.*Little May · through the gate/s);
 assert.doesNotMatch(run('vigilRescueLog()'),/open envelope|writing paper|The second page/);
});

test('read Ward’s boat list at recovery without starting the interview or losing its place',()=>{
 const run=rescuePilot(10);
 run(`p.port=ferryName;p.striderFell=true;p.iversAboard=true;p.mission.rescueLine='name';
 mode='station';stationPage('concourse')`);
 assert.doesNotMatch(run('ui.innerHTML'),/downriverCopy/);
 run('p.downriverBoats={escaped:[2,1,0],lost:[]};stationPage("concourse")');
 assert.match(run('ui.innerHTML'),/Ward’s boat list/);
 run('doAction("downriverCopy")');
 assert.match(run('ui.innerHTML'),/Dipper · through the gate.*Linnet · through the gate.*Little May · through the gate/s);
 run('back();doAction("dock:president")');
 assert.ok(run('lastPortTab==="president"&&rescueLine("report")==="name"&&p.iversAboard'));
});

test('a legacy pilot gets no invented berth, missing boat, letter or presidential response',()=>{
 const run=rescuePilot(9);
 run(`delete p.vigilSurvey;delete p.mission.ferryOrigin;p.iversAboard=true;
 p.downriverBoats={escaped:[1,2,9],lost:[2]};`);
 const log=run('vigilRescueLog()');
 assert.match(log,/Linnet · through the gate/);
 assert.doesNotMatch(log,/Dipper|Little May|work boots|empty saucer|stayed at the wheel|open envelope/);
 run('p.mission=null;p.chapter=ClassicStory.length;delete p.iversAboard;delete p.downriverBoats');
 assert.equal(run('vigilRescueLog()'),'');
});

for(const [choice,answer,memory] of [['ticket','cap','bend the peak'],['aunt','clock','eleven minutes slow']]){
 test('the '+choice+' answer comes back to Hearth and the '+answer+' page survives the final chapter',()=>{
  const run=rescuePilot(10);
  run(`p.port=ferryName;p.striderFell=true;p.plateQuestion='${choice}';
   p.mission.rescueLine='${choice==='ticket'?'linen':'letters'}';
   mode='station';showPresidentialRoom();`);
  assert.match(run('ui.innerHTML'),choice==='ticket'?/Address the reply/:/Slip the plate/);
  assert.doesNotMatch(run('vigilRescueLog()'),/The second page/);
  run("for(let i=0;i<16&&p.mission?.index===10;i++)doAction('president:next')");
  assert.equal(run('p.chapter'),11);
  assert.match(run('vigilRescueLog()'),/Hearth landing concourse/);
  assert.match(run('vigilRescueLog()'),/id="vigil-report".*writing paper/s);
  assert.match(run('vigilRescueLog()'),choice==='ticket'?/reply back through the laundry/:/his plate into the envelope/);
  assert.doesNotMatch(run('vigilRescueLog()'),/nurse’s father|dent under the S|owe his daughter/);
  run("doAction('greyfinPost:open')");
  assert.equal(run('p.greyfinPost'),'waiting');
  run("p.chapter=ClassicStory.length;p.port='Manhattan';p.mission=null;save();reopen();doAction('dock:concourse');doAction('greyfinPost:cap')");
  assert.equal(run('p.greyfinPost'),'waiting');
  assert.match(run('ui.innerHTML'),/Read the letter/);
  run("doAction('greyfinPost:open');reopen();doAction('dock:bar')");
  assert.match(run('vigilRescueLog()'),/owe his daughter a page/);
  assert.match(run('ui.innerHTML'),choice==='ticket'?/nurse’s father/:/dent under the S/);
  assert.match(run('ui.innerHTML'),/speech she wrote/);
  run(`doAction('greyfinPost:${answer}');doAction('greyfinPost:${answer==='clock'?'cap':'clock'}');`);
  assert.ok(run('ui.innerHTML').includes(memory));
  assert.match(run('ui.innerHTML'),/Take the copy/);
  run("doAction('greyfinCopy')");
  assert.equal(run('page'),'log');
  assert.ok(run('ui.innerHTML').includes(memory));
  run("reopen()");
  assert.equal(run('p.greyfinPost'),answer);
  assert.ok(run('vigilRescueLog()').includes(memory));
  assert.equal(run('p.log.filter(s=>s.includes("page for Strider")).length'),1);
  assert.doesNotMatch(run('ui.innerHTML'),/greyfinPost:/);
 });
}

test('the visitors’ shutter seals on command and comes back latched without another closing stroke',()=>{
 const run=rescuePilot(7);
 run(`p.system='Alaska';p.port='Prison Station Mitchell';p.mission.system=p.system;
 p.mission.rescueLine='alarm';mode='station';showPresidentialRoom();
 let closures=0;sound=key=>{if(key==='ward-shutter')closures++};`);
 assert.match(run('ui.innerHTML'),/president:shutter/);
 assert.doesNotMatch(run("wardGlass('alarm',false)"),/class="ward-blades"/);
 run("doAction('president:next')");
 assert.equal(run('p.mission.rescueLine'),'alarm');
 run("doAction('president:shutter')");
 assert.equal(run('p.mission.rescueLine'),'curtain');
 assert.match(run("wardGlass('curtain',true)"),/sealed closing/);
 run('reopen()');
 assert.equal(run('p.mission.rescueLine'),'curtain');
 assert.match(run('wardGlass(p.mission.rescueLine,false)'),/class="ward-glass sealed"/);
 run("doAction('president:next')");
 assert.match(run('wardGlass(p.mission.rescueLine,false)'),/class="ward-blades"/);
 assert.equal(run('closures'),1);
});

test('Rook waits for the stroke to finish, and a dismissed shutter cannot interrupt another scene',async()=>{
 for(const dismissed of [false,true]){
  const run=rescuePilot(7);
  run(`p.system='Alaska';p.port='Prison Station Mitchell';p.mission.system=p.system;
  p.mission.rescueLine='alarm';mode='station';showPresidentialRoom();
  const panel={style:{},isConnected:true},spoken=[];
  let latch;const finished=new Promise(resolve=>{latch=resolve});
  const lookup=backdrop.querySelector.bind(backdrop);
  backdrop.querySelector=q=>q==='.ward-blades'?{getAnimations:()=>[{finished}]}:lookup(q);
  ui.querySelector=q=>q==='.hearth-dialogue'?panel:null;
  AudioDeck.speak=(line,actor)=>spoken.push([actor,line]);
  doAction('president:shutter');`);
  assert.equal(run('panel.style.visibility'),'hidden');
  assert.equal(run('panel.inert'),true);
  run("doAction('president:next');updateRescueDialogue(15)");
  assert.equal(run("rescueLine('ward')"),'curtain');
  assert.equal(run('p.mission.wardCue.age'),0);
  assert.equal(run('spoken.length'),0);
  await run(`panel.isConnected=${!dismissed};latch();finished`);
  assert.equal(run('spoken.length'),dismissed?0:1);
  if(!dismissed){
   assert.equal(run('panel.style.visibility'),'');
   assert.ok(run("JSON.stringify(spoken[0])===JSON.stringify(rescueTalk.curtain)"));
  }
 }
});

test('Orrel’s visitor pass admits the invited pilot to Hearth between jobs without lifting police orders or changing standing',()=>{
 const run=rescuePilot(10);
 run(`p.chapter=11;p.mission=null;p.port=null;p.greyfinPost='waiting';
 spawnLocal();enterFlight();
 const hearth=laneRoutePort('Manhattan'),police=portOwner(hearth);
 p.rep[police]=-90;
 const admitted=()=>dockingAllowed(hearth);
 const normalOrder=policeHostileTo;`);
 assert.ok(run("admitted()&&factionStanding(police)===-90&&greyfinPostLog().includes('visitor pass')"));
 assert.ok(run("!dockingAllowed(laneRoutePort('Fort Bush'))"));
 assert.ok(run("policeHostileTo=()=>true;!admitted()"));
 assert.ok(run("policeHostileTo=normalOrder;p.mission={source:'board'};!admitted()"));
 assert.ok(run("p.mission=null;p.greyfinPost='open';admitted()"));
 assert.ok(run("p.greyfinPost='clock';!admitted()&&factionStanding(police)===-90"));
 assert.ok(run("p.greyfinPost='waiting';p.slot='free';!admitted()"));
});

test('at Selvedge the hook on Strider’s rail explains the brass sample without changing the crew questions',()=>{
 for(const copy of ['signed','torn'])for(const stamp of [true,false]){
  const run=rescuePilot(3);
  run(`p.bunkRail={marks:7,matched:true,copy:'${copy}',stamp:${stamp}};p.mission.rescueLine='crew';save();reopen();
    const remembered=bunkHookNote();reopen();frames(470);`);
  assert.ok(run("p.bunkRail.found&&line()==='choose'&&ui.innerHTML.includes(remembered)&&ui.innerHTML.includes('president:aunt')&&ui.innerHTML.includes('president:ticket')"));
  assert.equal(run("p.log.filter(note=>note.includes(remembered)).length"),1);
  assert.equal(run("remembered.includes('Orr wrote back')"),copy==='signed');
  assert.equal(run("remembered.includes('double')"),stamp);
 }
});

test('touchdown carries a live approach take or silent reading clock into the reunion only once',()=>{
 for(const voiced of [true,false]){
  const run=rescuePilot(3);
  run(`const m=p.mission,watch={calls:['berth'],heard:[]},[actor,words]=rescueTalk.berth;
   m.expeditionState={vigilAmbush:watch};m.rescuePending=['berth'];
   const voiced=${voiced},takes=[];
   radio={orderBook:watch,flightOrder:'berth',line:words,speaker:actor,orderVoiced:voiced,time:badlandsCallSeconds.berth+.35-2.95};
   AudioDeck.recordedTime=voice=>voiced&&voice===VoiceBank.key(words,actor)?2.75:null;
   AudioDeck.isSpeaking=()=>voiced;
   AudioDeck.speak=(line,speaker,at)=>takes.push(at);
   carryBadlandsOrder(m,'berth');delete m.expeditionState;radio=null;showPresidentialRoom()`);
  const age=voiced?2.75:2.95;
  assert.ok(Math.abs(run('m.striderDeckCue.age')-age)<.001);
  assert.equal(run('takes.length'),voiced?0:1);
  run("AudioDeck.recordedTime=()=>null;AudioDeck.isSpeaking=()=>false;save();reopen()");
  assert.ok(Math.abs(run('takes.at(-1)')-age)<.001);
 }
});

test('a recording from a different order cannot advance the repair berth clock',()=>{
 const run=rescuePilot(3);
 run(`const watch={calls:['berth'],orderRecording:{key:'berth',voice:'stale',time:6}};
 const mission={expeditionState:{vigilAmbush:watch}};
 carryBadlandsOrder(mission,'berth')`);
 assert.equal(run("mission.striderDeckCue"),undefined);
 run("watch.orderRecording={key:'third',remaining:1};carryBadlandsOrder(mission,'berth')");
 assert.equal(run("mission.striderDeckCue"),undefined);
});

test('the two answers restore the right pictures and only the laundry question shows the torn ticket',()=>{
 for(const [reply,question,memory] of [['duty','aunt','letters'],['frequency','ticket','linen']]){
  const run=rescuePilot(3,reply);
  run("save();reopen()");
  for(const [key,art] of [['boots','strider'],['chair','kade'],['crew','bunks'],[reply,reply==='duty'?'signatures':'strider'],
   ['choose','roster'],[question,question==='aunt'?'bunks':'roster'],[question==='aunt'?'wall':'nurse',memory],['ready','parcel']]){
   assert.equal(run("line()"),key);
   assert.equal(run("storyBackdrop"),'badlands-'+art);
   assert.equal(run("ui.innerHTML.includes('linen-ticket')"),key==='ticket');
   if(art===memory){
    run("save();reopen()");
    assert.equal(run("storyBackdrop"),'badlands-'+art);
   }
   run("doAction('president:"+(key==='choose'?question:'next')+"')");
  }
  assert.equal(run("p.mission.step"),4);
 }
});
