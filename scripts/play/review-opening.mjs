#!/usr/bin/env node
// Developer-only rehearsals. Build the game in a separate directory first.
// The generated launcher embeds the pilots and isolates browser storage.
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';
import {rehearseEscort,rehearseTobin} from './long-measure.mjs';
import {wagerVisit,rehearseWager,rehearseMine} from './wager-pilot.mjs';
import {rehearseKrell,rehearseCedar,rehearseShear,rehearseCoast} from './krell-pilot.mjs';
import {rehearseYard} from './yard-pilot.mjs';
import {reviewHearth} from './review-hearth.mjs';
import {reviewStarts} from './review-starts.mjs';

const site=process.argv[2];
const justBar=process.argv[3]==='--bar';
const handoffs=process.argv[3]==='--handoffs';
const copper=process.argv[3]==='--copper';
if(process.argv.length>4||process.argv[3]&&!justBar&&!handoffs&&!copper)throw Error('Expected a build directory and optional --bar, --handoffs or --copper');
if(!site)throw Error('Supply the path to a disposable game build');
const temporary=await mkdtemp(join(tmpdir(),'rook-rehearsal-'));
const starts=[];

function rehearsal(){
 const {run}=game({startFree:false});
 run("mountViewer=()=>{};renderPortVista=()=>{};showHome()");
 return run;
}
async function capture(run,id,title,note,expected,action=[]){
 if(handoffs&&!['homeward','freework','ashbybar','slatedeck','slatesign','slatework'].includes(id))return;
 if(starts.some(start=>start.id===id))throw Error('Duplicate review pilot '+id+' at '+title);
 run('save()');
 const pilot=JSON.parse(run('JSON.stringify(p)'));
 const restore=rehearsal();
 restore(`const checkpoint=${JSON.stringify(pilot)};
  if(!validPilotRecord(checkpoint))throw Error('Invalid review record');
  localStorage.setItem(slotKey(checkpoint.slot),JSON.stringify(checkpoint));doAction('slot:'+checkpoint.slot);`);
 if(!restore(expected))throw Error('Could not restore '+id);
 const file=join(temporary,id+'.json');
 await writeFile(file,JSON.stringify({format:portableFormat,pilot}));
 starts.push({file,id,title,note,action});
}

async function captureSlate(){
 const slate=rehearsal();
 slate(`p=newPilot('classic');Object.assign(p,{chapter:1,port:null,system:'New York',ashbyQuestion:'windows',ashbyClearance:true});
   p.mission={source:'story',index:1,step:ClassicStory[1].steps.length-1,system:p.system,n:0,ashbyRevision:9,
    prisoner:true,slateDispatch:true,transport:{reports:['dispatch','leave']}};
   spawnLocal();enterFlight();dockAt(receivingShip());`);
 await capture(slate,'slatedeck','Slate Reach · Receiving deck','Watch the pressure check, then follow the custody transfer through to the escort bonus.',"mode==='cine'&&cinema.frames[cinema.index].shot==='deck'&&p.mission.prisoner");
 slate('while(!cinema.frames[cinema.index].signsCustody&&cinema.index<cinema.frames.length-1)advanceScene()');
 await capture(slate,'slatesign','Slate Reach · Sign for Ashby','The bounty has just cleared. Listen for the escort bonus and check the gate codes after the handoff.',"mode==='cine'&&cinema.frames[cinema.index].signsCustody&&p.mission.custodySigned&&p.concordClearance");
 slate('advanceScene(true)');
 await capture(slate,'slatework','Slate Reach · After the handoff','Review the receipt and the net-worth target for the next call. Visit Dispatch for work.',"p.chapter===2&&p.concordClearance&&independentBrief().includes('5,200')");
}

async function captureCopper(){
 const sunward=rehearsal();
 sunward(`p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,copperSurvey:1,borderSurvey:1,willardInvited:true,
   ashbyQuestion:'windows',concordClearance:true,system:'California',port:null});
  p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:7};
  spawnLocal();enterFlight();placeWitnessArrival('New York');updateFlight(.05)`);
 await capture(sunward,'rellpermit','Sunward · Milo’s clearance','Resume and choose Fly alongside Milo. Watch the clearance copy and decide whether to relay it when he answers the patrol.',"rellLinkOpen(witnessState())&&initialPortDisplay()==='orders'",['pause']);
 sunward(`doAction('rell:join');
   for(let i=0;i<1800&&step().kind==='witness';i++){
    if(witnessState().heard===6&&witnessState().link?.seal&&!witnessState().link.filed)doAction('rell:file');
    updateFlight(.05);
   }
   if(!p.rellReceipt)throw Error('Rell did not receive the witnessed permit');`);
 await capture(sunward,'copperinbound','Copper Reach · Northern ice works','Resume, plot a course to Copper Reach, then choose Dock when the lane ends. Listen for Kade and look for the canteen.',"p.rellReceipt?.seal&&step()?.willardMeeting==='moon'&&copperHelmControl()?.key==='course'",['pause']);
 const final=rehearsal();
 final(`const arrivalPilot=${sunward('JSON.stringify(p)')};
  localStorage.setItem(slotKey('classic'),JSON.stringify(arrivalPilot));doAction('slot:classic');
  doAction(copperHelmControl().action);
  for(let tick=0;tick<2400&&!copperHelmControl();tick++)updateFlight(.05);
  if(copperHelmControl()?.key!=='F3')throw Error('Missing landing clearance');`);
 await capture(final,'iceworks','Copper Reach · Landing ring','Resume and choose Dock at Copper Reach. Watch the heat exchangers and look for the canteen on arrival.',"copperHelmControl()?.key==='F3'&&p.rellReceipt?.seal",['pause']);
 sunward("dockAt(obj());stationPage('concourse')");
 await capture(sunward,'copperbrief','Copper Reach · The witness account','Find Kade in the canteen. Check the account of the lighter and try postponing the escort.',"atWillardMeeting()&&step().willardMeeting==='moon'&&p.rellReceipt?.seal");
 sunward(`stationPage('bar');warningAction('open');
   for(let i=0;i<22&&p.mission.canteenPhase!=='offer';i++)warningAction('next');
   warningAction('accept');
   for(let i=0;i<22&&step().willardMeeting;i++)warningAction('next');`);
 await capture(sunward,'borderlaunch','Copper Reach · Research convoy','Launch, read the flight plan and find ring 42. Check which evidence you can skip.',"borderBriefingAvailable()&&assignmentText().includes('Continue to launch')");
 sunward(`launch();doAction('borderlaunch');finishApproach();
   keyFlight('KeyN',{});keyFlight('F3',{});
   for(let i=0;i<3000&&passageState().phase!=='meet';i++)updateFlight(.05);`);
 await capture(sunward,'aldermeet','Glass Reach · Meet Alder','Resume and approach Alder before clearance expires. Try the convoy roster and look for Iona’s scan.',"passageState().phase==='meet'&&obj()===passageShip('lead')&&assignmentText().includes('2.5 km')",['pause']);
 sunward(`focusId=passageShip('lead').id;pilotCommand('wing');
   for(let i=0;i<3000&&passageState().mark<4&&mode==='flight';i++){
    const carrier=passageScanCandidate();
    if(carrier&&inInspectionRange(carrier))doAction('carrierscan');
    updateFlight(.05);
   }`);
 await capture(sunward,'depotwatch','Sable Passage · The second buoy','Resume in formation. When Iona calls out the mine, open Convoy, select a carrier and call for cover. Mark an attacker and break formation to pursue.',
   "p.passageScanned&&passageState().mark===4&&passageState().phase==='travel'&&flight.autoMode==='formation'&&getE(flight.auto)===passageShip('lead')",['pause']);

 // Independent close approach for inspecting the flight path, traffic and
 // shutter timing. Only the continuous depotwatch run tests the actual fight.
 const inbound=rehearsal();
 inbound(`p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,copperSurvey:1,borderSurvey:1,
   system:'California',port:null,passageScanned:true});
  p.mission={source:'story',index:2,step:ClassicStory[2].steps.findIndex(st=>st.barrera),n:0,system:p.system,
   willardRevision:7,passage:{phase:'travel',mark:6,age:70,convoyOrders:true,entrance:true,fourthBuoy:true,
    mineSet:true,mineGone:true,stationOrders:true,thanked:true,poses:{},lost:[],calls:[],delay:0}};
  spawnLocal();enterFlight();
  const axis=V.unit(V.sub(passageMark(5).pos,defenseStation().pos)),front=V.add(defenseStation().pos,V.mul(axis,4500));
  const yaw=Math.atan2(-axis[0],-axis[2]),basis=V.basis(yaw,0);
  for(const [role,offset] of Object.entries({lead:[0,0,0],wing:passageWingSlots.wing,kade:passageWingSlots.kade})){
   Object.assign(passageShip(role),{pos:mountToWorld(offset,front,basis,1),yaw});
  }
  passageShip('lead').health=276;p.hull=maxHull()*.76;
  flight.pos=mountToWorld([-36,0,-54],front,basis,1);flight.yaw=yaw;
  maneuver('formation',passageShip('lead'))`);
 await capture(inbound,'palefinal','Pale Reach · Freight approach','Resume in formation. Request a berth when the patrol calls. Watch the two carriers dock and check the repairs estimate on the station.',
   "passageState().mark===6&&flight.auto===passageShip('lead').id&&p.passageScanned",['pause']);

 // Independent scene starts for the two outcomes that otherwise need a battle.
 const pale=rehearsal();
 pale(`p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,copperSurvey:1,borderSurvey:1,
   system:'California',port:null,passageArrival:'both',passageScanned:true});
   p.mission={source:'story',index:2,step:ClassicStory[2].steps.findIndex(st=>st.convoyStop),n:0,system:p.system,
    willardRevision:7,passage:{phase:'hold',stationOrders:true,poses:{},lost:[],calls:[]}};
   spawnLocal();enterFlight();dockAt(defenseStation())`);
 await capture(pale,'paledesk','Pale Reach · The freight desk','Both crews survived. Check your pay and decide whether to countersign the scan. Launch and request a berth at Copper Reach.',"passageDeskAvailable()&&p.mission.advancePaid===3000&&assignmentText().includes('countersign')");
 // Carry the paid manifest and actual timing strip to Strider. Fast-forward
 // the voyage and resolve the firefight in this isolated rehearsal only.
 const captain=pale;
 captain(`passageDeskAction('read');passageDeskAction('continue');finishLaunch();
  const radioTicks=n=>{for(let i=0;i<n;i++){updateRadio(.1);updateSunwardFlight(.1)}};
  flight.pos=V.add(returnPorts().port.pos,[0,6501,0]);radioTicks(280);
  for(const i of [2,0,1]){doAction('sync:'+i);radioTicks(21)}
  radioTicks(160);
  for(const e of returnFighters())hurt(e,1e5,1e5,'kinetic',false);
  radioTicks(1);
  if(!p.greyfinTrace||sunwardFlight().phase!=='report')throw Error('Missing patrol strip');
  const moon=returnPorts().moon;
  flight.pos=V.add(moon.pos,[0,4500,0]);returnShip('kade').pos=V.add(flight.pos,[100,0,0]);
  for(let i=0;step().kind==='returnPatrol'&&i<1700;i++)radioTicks(1);
  if(!step().captainMeeting)throw Error('Missing landing clearance');
  dockAt(moon);stationPage('concourse')`);
 await capture(captain,'stridertable','Copper Reach · Meet Strider','Compare your three patrol clocks with Strider’s story. Ask about the shoes, then decide how to answer his offer.',"atCaptainTable()&&p.greyfinTrace.readings.includes('−11:00')&&assignmentText().includes('Meet the cruiser captain')");
 // Advance that same rehearsal through the actual meeting and autopilot.
 // Capture before the close pass, so the player can see the entire pan.
 captain(`captainAction('open');captainAction('next');captainAction('next');
  captainAction('clock-'+p.greyfinTrace.readings.indexOf('−11:00'));
  for(let i=0;i<3;i++)captainAction('next');
  captainAction('attach');captainAction('next');captainAction('duty');
  for(let i=0;i<4;i++)captainAction('next');
  launch();finishApproach();missionTarget();pilotCommand('wing');
  for(let i=0;i<2800&&sunwardFlight().air!=='privateChannel';i++)updateFlight(.05)`);
 await capture(captain,'greyfin','Greyfin · Private channel','Resume in formation for Strider’s recall. Watch the bridge and the two sister ships. Stay on the wing for the distress call.',
  "step().kind==='cruiserRun'&&sunwardFlight().phase==='recall'&&flight.auto===returnShip('cruiser0').id&&p.greyfinTrace.signed&&p.greyfinRecord==='scan'",['pause']);
 captain(`for(let i=0;i<2800&&sunwardFlight().air!=='impact';i++)updateFlight(.05)`);
 await capture(captain,'palerelief','Greyfin · Relief column','Resume on Greyfin’s wing. On arrival select an attacker, track it and fire. Protect Kade and the flagship. Ask for a berth when the channel clears.',
  "step().kind==='cruiserRun'&&sunwardFlight().phase==='relief'&&flight.auto===returnShip('cruiser0').id&&sunwardFlight().squadron.ice",['pause']);
}

async function preparePilots(){
 if(copper)return captureCopper();
 const run=rehearsal();
 run("doAction('campaigns');doAction('slot:classic');doAction('skip');if(mode==='cine')doAction('skip')");
 await capture(run,'nightdesk','Hearth · The night desk','Visit Equipment early. Return to the counter and check the pilot log.',"p.recruitment.barPlace==='entrance'");
 run("doAction('hearth:skip')");
 await capture(run,'askkade','Hearth · Ask Kade','Choose either question. Listen through Kade’s answer and watch the harbour.',"p.recruitment.barPlace==='booth'&&!p.hearthConcern");
 if(justBar)return;
 run("doAction('hearth:lonner');doAction('dock:outfit');doAction('hearth:skip');doAction('hearth:next');doAction('dock:bar')");
 await capture(run,'openoffer','Hearth · The open offer','You asked about Lonner, heard the terms and left the bay. Check your ship in the log, find the job again and see what changes once you sign.',"p.recruitment.room==='bar'&&hearthBrief().includes('still open')");
 run("doAction('dock:outfit');doAction('hearth:accept')");
 await capture(run,'wardlaunch','Waylark · First launch','Launch. Use Objective, Go To and Formation. Check the radio recordings after the briefing.',"p.port==='Manhattan'&&step().kind==='meet'");
 // Fly a separate copy of the accepted job so its radio and formation
 // can be reviewed again without touching the payment rehearsal.
 const arrival=rehearsal();
 arrival(`localStorage.setItem(slotKey('classic'),JSON.stringify(${run("JSON.stringify(p)")}));
  doAction('slot:classic');doAction('launch');finishApproach();missionTarget();pilotCommand('goto');
  for(let i=0;i<800&&!p.mission.meeting?.met;i++)updateFlight(.05);
  pilotCommand('wing');
  for(let i=0;i<650&&p.mission.meeting?.elapsed<26;i++)updateFlight(.05)`);
 await capture(arrival,'isararrival','Waystation Nine · Diplomatic traffic','Resume and listen to Ward. Follow the arrival and check why the freighters must wait. Open the pilot log after the attack.',"step()?.kind==='meet'&&p.mission.meeting?.elapsed>=26&&p.mission.meeting.elapsed<27",['pause']);
 // Seed the first payout via dockAt so the payment and reply gate are real.
 run("launch();finishApproach();p.mission.step=currentDef().steps.findIndex(s=>s.landingBrief);buildStage(false);dockAt(obj())");
 await capture(run,'freightpay','Foundry · Freight money','Try launching, answer Ward, check the payment and launch again.',"wardOnPad()&&!p.wardReply");
 run(`answerWard('warn');launch();finishApproach();
   const stages=currentDef().steps;
   p.mission.step=stages.findIndex(s=>s.prison);buildStage(false);`);
 await capture(run,'cinder','Foundry · Cinder 19','Check the change from closing on the transport to protecting it. Compare Orders with the pilot log.',"mode==='flight'&&step().prison&&initialPortDisplay()==='orders'&&!p.mission.rescueEngaged&&assignmentText().includes('Intercept Cinder')",['pause']);
 // Skip the remaining patrol, then use the real landing and dispatch gates.
 run(`p.mission.step=stages.findIndex(s=>s.homeward);buildStage(false);dockAt(obj())`);
 await capture(run,'homeward','Foundry · The last call','Listen for Lena’s name and the news from Hearth. The patrol is already paid. Check Dispatch when the call ends.',"mode==='cine'&&p.homewardDebrief&&cinema.index===0&&p.chapter===1&&!p.mission");
 run("advanceScene(true);stationPage('concourse')");
 await capture(run,'freework','Foundry · Between assignments','Find the net-worth requirement, take local work and check the balance again.',"p.port==='Pittsburgh'&&awaitingAshby()&&initialPortDisplay()==='orders'&&ashbyIntervalBrief().includes('3,500')");

 // Exercise the actual independent-work gate. Fast-forward the encounters
 // through the normal handlers, leaving payment to the contract desk.
 run(`stationPage('dispatch');
  function takePosting(test){
   const i=jobs().findIndex(j=>test(j.steps[0])&&!contractRestriction(j));
   if(i<0)throw Error('Opening board has changed. Review the Foundry contract route.');
   doAction('job:'+i);finishApproach();
   if(initialPortDisplay()!=='orders')throw Error('Contract instructions hidden');
  }
  takePosting(st=>st.kind==='bounty');
  for(let j=0;j<26&&p.mission;j++){
   if(!p.mission.bounty.active){flight.pos=V.add(obj().pos,[0,0,-2100]);updateBounty(.05)}
   const enemy=world.find(e=>!e.dead&&e.bountyLeg===step().leg);
   if(!enemy)throw Error('Missing patrol member');
   hurt(enemy,1e6,1e6,'laser');
  }
  if(p.mission||!awaitingAshby())throw Error('Expected another local contract before Kade calls');
  dockAt(laneRoutePort('Pittsburgh'));stationPage('dispatch');
  takePosting(st=>st.phase==='bearings');
  for(let i=0;step()?.kind==='fieldSurvey'&&i<7;i++){
   flight.pos=V.add(obj().pos,[0,0,-50]);updateFieldSurvey(.1);
   flight.pos=V.add(obj().pos,[0,0,-50]);operateSurvey(obj());updateFieldSurvey(9);
  }
  if(!step()?.fieldHandoff)throw Error('Weather archive unavailable');
  dockAt(obj());stationPage('concourse')`);
 await capture(run,'fileweather','Foundry · Second contract','Read the log. File the weather archive at Dispatch and check that the receipt leaves Kade on the radio.',"surveyDeskReady()&&assignmentText().includes('File weather archive')&&!p.ashbyInvited");
 run("doAction('dock:dispatch');doAction('surveyhandoff:deliver');if(radio.speaker!=='Kade'||!p.lastFieldReport)throw Error('Dispatch interrupted Kade');stationPage('concourse')");
 await capture(run,'ashbycall','Foundry · Kade calls back','Open Dispatch, plot a course to Hearth and follow the orders to the arrivals bar.',"p.port==='Pittsburgh'&&!awaitingAshby()&&ashbyIntervalBrief().includes('Plot a course')");
 // Branch from Kade’s call, take Lonner’s camera lead and let Dock fly
 // each outbound leg. Capture the junction and inspection on the same trip.
 run(`doAction('acceptstory');launch();finishApproach();dockAt(obj());stationPage('bar');doAction('acceptstory');
 `);
 await capture(run,'ashbybar','Hearth · The customs key','Meet Kade and Ward. Take the key, choose Launch for the service stairs, then ask Lonner about the list or the shuttle.',"ashbyAtHearth()&&lastPortTab==='case'&&p.mission.ashby.room==='bar'&&p.mission.ashby.line===0");
 if(handoffs)return captureSlate();
 run(`const finishRoom=()=>{const s=p.mission.ashby;for(let n=0;n<18&&s.line<ashbyDialogue(s.room).length-1;n++)ashbyAction('next')};
  finishRoom();ashbyAction('accept');launch();finishRoom();ashbyAction('windows');
  finishRoom();ashbyAction('follow');finishRoom();ashbyAction('leave');launch();finishApproach();
  const flyLeg=(leg)=>{
   keyFlight('KeyN',{});keyFlight('F3',{});
   for(let i=0;i<3200&&p.system==='New York'&&p.mission.outbound?.leg===leg;i++)updateFlight(.05);
  };
  flyLeg(0)`);
 await capture(run,'juniperturn','Juniper Reach · Change lanes','Resume and follow the second lane to Red Mesa. Let Ward speak to the Vigilant.',"mode==='flight'&&p.mission.outbound?.leg===1&&obj()===ashbyLaneRing(1)&&initialPortDisplay()==='orders'",['pause']);
 // One call a leg. Each call has its own time limit.
 run('flyLeg(1)');
 run('flyLeg(2)');
 run(`if(p.system!=='Colorado')throw Error('Did not reach the Red Mesa watch');
  keyFlight('KeyN',{});keyFlight('F2',{});
  for(let i=0;i<980;i++)updateFlight(.05)`);
 await capture(run,'convoyeta','Red Mesa · Customs watch','Resume. Watch the three lane arrivals count down, then listen for Ward to split the work.',"inspectionReceiver()&&watchArrivalSeconds(watchShip('survey'))>0&&bandContacts('Watch').length===0",['pause']);
 run(`for(let i=0;i<900&&p.mission.customs.release==null;i++)updateFlight(.05);
  focusId=watchShip('tools').id`);
 await capture(run,'grayescort','Red Mesa · The third ship','A freighter is selected. Compare the selection with Orders, then use Objective and try scanning before and after closing the distance.',"inspectionReceiver()&&target()===watchShip('tools')&&obj()===watchShip('survey')",['pause']);
 // Start the next interval through the signed handoff, with the camera
 // lead on file. The Sunward branch starts at the gate after the detour.
 await captureSlate();
 await captureCopper();
 const apron=rehearsal();
 apron(`p=newPilot('classic');Object.assign(p,{chapter:3,rank:7,port:'Manhattan',system:'New York',
  striderReply:'freedom',sunwardWitness:'saved'});
  spawnLocal();startMission('story',3)`);
 await capture(apron,'greyfinroll','Hearth · The casualty roll','You flew alongside Greyfin and kept your civilian frequency. Read Kade’s report. Try declining the plan, leaving and coming back.',"atDeparturePad()&&p.mission.departure.room==='ledger'&&p.striderReply==='freedom'");
 apron(`const followApron=when=>{for(let i=0;i<18&&!when();i++)departureAction('next')};
  const lastLine=()=>p.mission.departure.line===departureDialogue(p.mission.departure).length-1;
  followApron(lastLine);departureAction('review');departureAction('later');followApron(()=>!p.mission);
  doAction('acceptstory');followApron(lastLine);departureAction('review');departureAction('join');
  followApron(()=>p.mission.departure.room==='witness');followApron(lastLine);`);
 await capture(apron,'kezladder','Hearth · The man at the ladder','Choose what to ask Kez. Return to the Concourse, check what changed in the log and follow the first diversion.',"atDeparturePad()&&p.mission.departure.room==='witness'&&assignmentText().includes('Ask how he found you')");
 const lab=rehearsal();
 lab(`p=newPilot('classic');Object.assign(p,{chapter:3,rank:7,port:'Beckford Research Station',system:'New York',
  havenStone:{witness:'Kez Marr',evidence:'ticket'},cressetSurvey:1});
  p.mission={source:'story',index:3,step:2,n:0,system:p.system,departureRevision:2,escapeFlight:{boats:[{aboard:true}]}};
  spawnLocal();showBeckford()`);
 await capture(lab,'beckfordlab','Beckford · The infirmary call','Answer the infirmary or keep talking. Follow the log to the stone and check what Van Esch makes of the ticket.',"atBeckford()&&assignmentText().includes('infirmary')");
 lab(`for(let i=0;i<beckfordTalk.door.length;i++)beckfordAction('next');beckfordAction('bench')`);
 await capture(lab,'stonebench','Beckford · The optical bench','Try the lamp at two angles. Check when the notebook changes and whether you can return to the conversation early.',"atBeckford()&&p.mission.labBench?.inspecting");
 const vale=rehearsal();
 vale("doAction('campaigns');doAction('slot:register');doAction('skip')");
 await capture(vale,'valeclock','The Second Register · A Minute Missing','Resume. On Nav choose Objective, then Interact.',"mode==='flight'&&step().kind==='scan'&&initialPortDisplay()==='orders'",['pause']);

 const split=rehearsal();
 split(`p=newPilot('classic');Object.assign(p,{system:'Magellan',chapter:3,rank:7,wayfarerSurvey:1,port:null});
 p.mission={source:'story',index:3,step:6,system:p.system,n:0,departureRevision:2,lanternDeparture:{branch:'after'}};
 spawnLocal();enterFlight();const raid=outlawState(),u=raid.raid;u.launchKade=u.incoming=true;u.incomingAt=0;buildLanternRaid(raid);
 const kade=outlawShip('kade')||raidShips().find(e=>e.outlawRole==='kade');
 kade.docked=false;delete kade.npcPort;kade.pos=V.add(raidPort().pos,[400,25,560]);flight.pos=V.add(kade.pos,[40,10,-50]);
 armLanternRaid(raid);for(const e of raidFoes())hurt(e,1e6,1e6,'pulse',false);
 for(let i=0;i<8000&&radio?.flightOrder!=='farewell';i++){updateRadio(.05);updateOutlaw(.05)}`);
 await capture(split,'lanternsplit','Lantern Anchor · Separate routes','Resume after the last attackers fall. Listen to Bell and Kade. Which route should you take and who is waiting on the other side?', "mode==='flight'&&assignmentText().includes('exit fixes')",['pause']);
 const shop=rehearsal();
 shop(`p=newPilot('classic');Object.assign(p,{system:'Leeds',chapter:3,port:'Leeds',greyhavenSurvey:1});
   p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.refugeRoom==='tobin'),
    system:'Leeds',n:0,departureRevision:2,greyhavenArrival:{calls:[],heard:[]}};
   spawnLocal();showOutlawRoom();`);
 await capture(shop,'tobinfront','Greyhaven · Public counter','Check the near rain, water, reflections and traffic beyond the workshop.',"outlawRoom()==='tobin'&&p.mission.tobinBench");
 shop(`for(let i=0;i<3;i++)outlawRoomAction('next');outlawRoomAction('tell');
   for(let i=0;i<8&&!p.mission.tobinBench.offered;i++)outlawRoomAction('next');
   outlawRoomAction('tin')`);
 await capture(shop,'tobintin','Greyhaven · The apprentice’s pay','Open the tin. Return to Tobin and finish the visit without buying equipment. Compare your credits before and after.',"outlawRoom()==='tobin'&&p.mission.tobinBench.inside&&assignmentText().includes('hasp')");
 shop(`outlawRoomAction('tin');
  for(let i=0;i<8&&outlawRoom();i++)outlawRoomAction('next');
  stationPage('concourse')`);
 await capture(shop,'quillwork','Greyhaven · While Kade is away','Check the log after leaving Tobin, then compare it with Dispatch. What brings the next call? Do you have to spend the money?', "p.chapter===4&&!p.mission&&waitingForQuill()&&independentBrief().includes('rank 9')");
 const interview=rehearsal();
 interview(`p=newPilot('classic');Object.assign(p,{system:'Cambridge',chapter:4,rank:9,tobinGift:true,kadeCheckedIn:true,
  port:'Cambridge',storyWork:{chapter:4,earned:true},havenStone:{evidence:'ticket',witness:'Kez Marr'}});
  spawnLocal();stationPage('bar');
  const cue=()=>expeditionLines('pub')[p.mission.quillLine||0];
  const followVoss=to=>{for(let i=0;i<24&&expeditionRoom()==='pub'&&cue()!==to;i++)
   expeditionRoomAction(cue()==='offer'?'join':cue()==='empty'?'paper':'next')};
  followVoss('offer')`);
 await capture(interview,'vossoffer','University · The empty chair','Consider the terms, decline the interview and come back. What does Kade need from you?', "expeditionRoom()==='pub'&&assignmentText().includes('unpaid')");
 interview("followVoss('destination')");
 await capture(interview,'bluedocket','University · The burnt docket','Read both sides. Check the notebook, then compare the instructions before and after you return to the landing pad.', "expeditionRoom()==='pub'&&assignmentText().includes('GA 4716')");
 interview("expeditionRoomAction('turn');followVoss(null)");
 await capture(interview,'researchyards','University · Outbound with Kade','Launch with Kade. Try the Orders buttons through both lanes and the border crossing. Watch how clearance changes while the crew is talking.', "expeditionLeg()==='yards'&&assignmentText().includes('Launch')");
 const trench=rehearsal();
 trench(`p=newPilot('classic');Object.assign(p,{system:'Omega-3',chapter:4,rank:9,port:'Sprague',riftSurvey:1,
  havenStone:{evidence:'ticket',witness:'Kez Marr'},vossQuestion:'paper',vossStamps:true,quillSigned:true});
  p.mission={source:'story',index:4,step:3,quillRevision:1,system:p.system,n:0,universityOffer:true};
  spawnLocal();recordObservation('artifact',blueDocket.id,blueDocket.name,'At the university table with Voss');
  showExpeditionRoom();
  const reach=key=>{for(let i=0;i<40&&goldenCue()!==key;i++)expeditionRoomAction(({beacon:'shelf',fieldFootsteps:'walk',stone:'show',trenchLeave:'ramp'})[goldenCue()]||'next')};
  reach('dig')`);
 await capture(trench,'senetcopy','Golden Anchor · The field number','Decide who keeps the docket. Compare the notebook and the copy at the loading cut.', "goldenCue()==='dig'&&assignmentText().includes('blue copy')");
 trench("expeditionRoomAction('give-docket');reach('panelCut')");
 await capture(trench,'panelcut','Golden Anchor · The shallow cut','Inspect the stone under both lighting angles. Follow the evacuation through the loading cut and check where the panels went.', "goldenCue()==='panelCut'&&assignmentText().includes('Lower the work light')");
 trench(`expeditionRoomAction('light');expeditionRoomAction('trace');reach('rackCall');expeditionRoomAction('stow');
  reach('rackRelease');expeditionRoomAction('board')`);
 await capture(trench,'iceflight','Golden Anchor · Leave the trench','Launch with the crew. Follow the escape orders and see when the berth at Wick Sound opens.', "p.mission.goldenVisit.briefing&&p.senetPanels==='aboard'");
 const wick=rehearsal();
 wick(`p=newPilot('classic');Object.assign(p,{system:'Omega-3',chapter:4,rank:9,port:'Wick Sound Survey Station',riftSurvey:1,
  digRingLost:true,senetPanels:'aboard',senetPrint:true,docketCustody:'tally',havenStone:{evidence:'ticket',witness:'Kez Marr'}});
  p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(st=>st.quillRoom==='darkroom'),quillRevision:1,system:p.system,n:0,escapeCollar:true};
  spawnLocal();showExpeditionRoom()`);
 await capture(wick,'wickprint','Wick Sound · The field print','Check the print against Kez’s stone and ticket. What was in the box? Who has the photograph when the alarm sounds?', "p.mission.wickVisit&&assignmentText().includes('light table')");
 wick("for(const a of ['print','next','next','next','window','next','next'])expeditionRoomAction(a)");
 await capture(wick,'wickwindow','Wick Sound · The receiver','Use the receiver. Check what changed outside the station and who is carrying the print.', "assignmentText().includes('perimeter receiver')");
 wick("for(const a of ['receive','next','deck'])expeditionRoomAction(a)");
 await capture(wick,'wickexit','Wick Sound · The open channel','Launch. Listen for a voice on the station perimeter. Who was she protecting?', "lastPortTab==='wickDeck'&&p.mission.wickPrint&&expeditionHostiles().length===7");
 // Follow the actual calls, formation, crossing and approach. Only the
 // seven combat outcomes at the station are supplied for these pilots.
 wick(`Math.random=seeded('wick return');launch();finishApproach();
  const followCrew=until=>{
   for(let i=0;i<4800&&mode==='flight';i++){
    const s=expeditionState();
    if(until(s))return;
    if(p.wickDestroyed&&s.leg==='breakout'&&s.phase==='start')
     for(const e of expeditionHostiles())hurt(e,1e6,1e6,'pulse',false);
    if(i%10===0){
     const order=quillFlightGuide()?.control;
     if(order)doAction(order.action);
    }
    updateFlight(.05);
   }
   throw Error('Could not reach the next Wick Sound call');
  };
  followCrew(s=>s.wickAssault?.open&&!s.wickAssault.released)`);
 await capture(wick,'surveyhole','Wick Sound · The survey hole','Wait for Kade’s call. When should you take the lead? Use Orders to get through and approach the relay.', "assignmentText().includes('Hold at the survey hole')");
 wick("followCrew(s=>s.phase==='hail'&&s.wickReturn?.heard.includes('defect'))");
 await capture(wick,'vollhail','Amber Crossing · A familiar voice','Hear both pilots out. Check the radio recordings after Senet speaks. What makes Kade trust them?', "expeditionState().phase==='hail'&&assignmentText().includes('refused an order')");
 const door=rehearsal();
 door(`p=newPilot('classic');Object.assign(p,{system:'Leeds',port:'Leeds',chapter:4,greyhavenSurvey:true,senetPanels:'aboard'});
   p.mission={source:'story',index:4,quillRevision:1,step:ClassicStory[4].steps.findIndex(s=>s.quillRoom==='shop'),
    n:0,system:p.system,wickPassage:true};
   spawnLocal();showExpeditionRoom();
   for(let i=0;i<tobinHomeLines.indexOf('shopClear');i++){updateTobinHome(3);expeditionRoomAction('next')}`);
 await capture(door,'senetdoor','Greyhaven · Senet at the service door','Compare the collar and silhouette to the painting. Check her turn and hand placement.',"lastPortTab==='expedition'&&p.mission.shopVisit.key==='shopClear'");
 door(`p.docketCustody='tally';
  recordObservation('artifact',blueDocket.id,blueDocket.name,'At the university table with Voss');
  for(let i=0;i<18&&p.mission.shopVisit.key!=='shopRack';i++)expeditionRoomAction('next')`);
 await capture(door,'tobinreceipt','Greyhaven · The panel receipt','Read the tally. Who takes custody of the panels? Check the log after signing.', "p.mission.shopVisit.key==='shopRack'&&assignmentText().includes('GA 4716')");
 door(`expeditionRoomAction('receipt');
  for(let i=0;i<24&&p.mission?.shopVisit;i++)expeditionRoomAction('next')`);
 await capture(door,'payingflight','Greyhaven · Eight breakfasts','Senet has the rack. Compare the next task in the log and on the Concourse. Try a contract at Dispatch.', "p.chapter===5&&p.senetPanels==='delivered'&&independentBrief().includes('rank 11')");
 const wager=wagerVisit();
 const stops={
  holliswatch:['Wager · The stopped watch','Ask about the watch or offer the fare. What would you win?', "wagerRoom()&&assignmentText().includes('Neither choice')"],
  hollisagain:['Wager · The held place','After walking away, find Hollis again. Check what he remembers.', "p.hollisBookmark&&independentBrief().includes('Visit the lounge bar')"],
  wagergrid:['Wager · The race entry','Check the course choice on the Concourse, then Launch. Try taking back the controls and rejoining the grid.', "atWager()&&wagerIsRunning()&&foundersRace()"],
  wagerlights:['Wager · Under the lights','Acknowledge the signal, engage cruise and aim through the gold frame. Check how close Hollis comes.', "page==='wagerStart'&&wagerState().phase==='clearance'"],
  wagerfinish:['Wager · The finish line','Request a berth before clearance. Check the orders while following Hollis home.', "wagerState().passed===22&&assignmentText().includes('Request a berth')"],
  wagerdeck:['Wager · Beside the ship','Hollis has a debt to settle. Listen for the watch and who needs the passenger kept off the books.', "wagerRoom()==='winner'&&lastPortTab==='wager'"],
  orechart:['Wager · The ore chart','Read the four fixes. Change approach, copy the chart and compare the notebook with your next orders.', "wagerRoom()==='winner'&&assignmentText().includes('surveyed approach')"]
 };
 await rehearseWager(wager,id=>capture(wager,id,...stops[id]));
 const mineStops={
  oredeparture:['Wager · The copied chart','Compare the route in the log to the notebook. Launch and use Go To.', "p.notebook[hollisChartKey].oreChart.length===4&&assignmentText().includes('surveyed approach')"],
  minehail:['Bellwether · The distress call','Listen to the watch, examiner and Pike before acting. Check the log during each call.', "bellState().phase==='challenge'&&assignmentText().includes('Docking is on hold')"],
  minelock:['Bellwether · Pressure lock','The defenders have prevailed in this rehearsal. Request docking and listen to Quill’s first question.', "step().bellRoom==='mine'&&!p.port&&assignmentText().includes('Dock (F3)')"],
  quillproof:['Bellwether · Proof for Quill','How can Rook prove he knows Senet? Visit the weighhouse and return before answering.', "bellRoom()==='mine'&&assignmentText().includes('field print')"],
  longmeasure:['Bellwether · The Long Measure','Check what Quill needs to bring home, then launch. Look for his transport by the ore loader.', "p.quillAgreed&&assignmentText().includes('ore loader')"]
 };
 await rehearseMine(wager,id=>capture(wager,id,...mineStops[id]));
 const escortStops={
  leadquill:['Long Measure · Taking the lead','Use Orders to fly the survey fix. Compare Objective with what Quill just said.',"bellState().phase==='run'&&assignmentText().includes('Lead Quill')"],
  quilldrive:['Long Measure · A silent drive','The convoy has made contact. Check the selected ship, the radio and the log.',"bellState().phase==='ambush'&&!bellState().pump"],
  pumprestart:['Long Measure · The gauge','The gunboat and Pike are gone in this rehearsal. Check who calls for help and what is left to do.',"bellState().pump&&p.mission.lostWatch.includes(0)&&bellFoes().length>0"],
  takepoint:['Long Measure · In Pike’s place','Quill has the helm again. Lead him to the crossing.',"bellState().phase==='approach'&&assignmentText().includes('Lead Quill')"],
  threecontacts:['Long Measure · Three returns','The passage is blocked. Check how many contacts are still out there.',"bellState().phase==='screen'&&bellFoes().length>0"],
  passageopen:['Long Measure · Steady trace','Try Dock early. Watch the order change as Quill brings both ships into alignment.',"bellState().phase==='hole'&&bellState().windowEntry"],
  quillqueue:['Long Measure · Jump queued','The jump is already queued. Let Quill finish speaking. Do both ships cross without another command?', "flight.gateQueued&&assignmentText().includes('Jump queued')"],
  planetlane:['Greyhaven · On the planet side','Join the relay. Check what Quill remembers about Senet while you travel.',"bellLeg()==='inbound'&&bellState().laneOrdered"],
  quillhome:['Greyhaven · Back on the apron','Find the delivery payment and the next meeting. Check the Concourse and log.',"bellRoom()==='home'&&assignmentText().includes('equipment shop')"]
 };
 await rehearseEscort(wager,id=>capture(wager,id,...escortStops[id]));
 const shopStops={
  pikesletter:['Greyhaven · One name missing','Compare Rook’s account of Pike with the crossing. Whose family needs to hear from the crew?', "bellRoom()==='home'&&bellLines('home')[p.mission.bellLine]==='lostPike'",['dock:bell']],
  examinerdoor:['Greyhaven · At the back door','Listen to Tobin. Why is the crew about to leave again?', "bellRoom()==='home'&&bellLines('home')[p.mission.bellLine]==='knock'",['dock:bell']],
  krellchoice:['Greyhaven · Kade’s offer','You postponed the flight. Find Kade again and decide whether to go.',"p.krellDeferred&&independentBrief().includes('Speak to Tobin')"],
  tobinkey:['Greyhaven · The till key','Kade has your answer. Choose what to tell Tobin before you leave.',"krellRoom()==='farewell'&&krellLines('farewell')[p.mission.krellLine]==='key'",['dock:krell']],
  twoescorts:['Greyhaven · Two notebooks','Who is leaving with you? Launch, wait for Kade and check formation.',"step().expedition==='greyRun'&&assignmentText().includes('Launch')"]
 };
 await rehearseTobin(wager,id=>capture(wager,id,...shopStops[id]));
 const gateStops={
  twowakes:['Greyhaven · Two wakes','Stay on Kade’s wing. What alerted her before you could see anything?', "expeditionState().phase==='challenge'&&assignmentText().includes('two wakes')"],
  lastwarning:['Greyhaven · Final warning','Check the order while the examiner is speaking and when the transmission ends.',"assignmentText().includes('Hold fire')"],
  cobaltline:['Greyhaven · First light to port','Kade has called the first relay. Use Orders to lead Quill and Senet out.',"expeditionState().phase==='firstLane'&&assignmentText().includes('Dock')"],
  cobaltride:['Cobalt Crossing · A crate of glass','The transport ledger goes back twenty years. Watch the time to the exit as Quill explains.',"transit?.lane&&assignmentText().includes('Stay coupled')"],
  cobaltwatch:['Cobalt Crossing · Inbound traffic','Where did the fighters come from? Check the count as they turn for the transports.',"expeditionState().exchangeFlight.engaged&&assignmentText().includes('still attacking')"],
  cobaltescape:['Cobalt Crossing · Two empty returns','Two escorts just went dark. Check when it is safe to take the next lane.',"assignmentText().includes('Let the survivors go')"],
  driftline:['Cobalt Crossing · Gate line','Take the second relay. What is happening at the outpost beside the gate?', "expeditionState().phase==='secondLane'&&assignmentText().includes('Dock')"],
  registry:['Drift gate · The Registry','The outpost and the transports both need help. Check who is calling and what blocks the gate.',"expeditionState().driftBlockade.engaging&&assignmentText().includes('Defend')"],
  sundaybest:['Drift gate · Sunday Best','Listen for the answer to Rook’s request at the shop. Watch the objective as the cruiser breaks up.',"assignmentText().includes('Tobin')"],
  gatequeue:['Drift gate · Flight sheet','The jump is queued. Wait for roll call without touching Dock again.',"expeditionState().driftBlockade.waiting&&assignmentText().includes('Jump queued')"],
  driftpassage:['Drift gate · Crossing','Already inside the gate. Check the view as the convoy enters Drift-31.',"transit?.age>.69&&transit.e===krellPortal()"],
  cedarwake:['Drift-31 · Pump frequency','Wait for Kade to clear the first relay. Check whether the new course makes sense.',"expeditionLeg()==='iceRun'&&assignmentText().includes('Cedar Hollow')"]
 };
 await rehearseKrell(wager,id=>capture(wager,id,...gateStops[id]));
 const iceStops={
  pumpchannel:['Drift-31 · Ice water','Take the first relay. Check which of the two transport pilots knows this system.',"expeditionState().cedarFlight.laneOpen&&assignmentText().includes('Dock')"],
  silentwatch:['Cedar Hollow · The silent watch','The pump watch usually answers. Use Orders to check the gate line.',"expeditionState().cedarFlight.outbound&&assignmentText().includes('Go To')"],
  bareframe:['Cedar Hollow · The bare frame','Turn away from the gate. Check what Tobin wants you to do at A8.',"expeditionState().phase==='divert'&&assignmentText().includes('A8')"],
  worklights:['Cedar Hollow · Work lights','Why does a relay marked for another system make sense here? Take the live coil.',"expeditionState().cedarFlight.constructionOpen&&assignmentText().includes('A7')"],
  towline:['Cedar Hollow · On the tow line','Stay coupled through the work lights. Watch what happens to the last coil.',"transit?.lane&&assignmentText().includes('Stay coupled')"],
  gunboats:['Cedar Hollow · Rearguard','Count the immediate pursuers. Watch who stays behind with you.',"assignmentText().includes('Two gunboats')"],
  onegone:['Cedar Hollow · One left','Watch the count after the first gunboat goes down. How long do you need to stay?', "assignmentText().includes('One gunboat')"],
  icerally:['Drift-31 · Clear of the patrol','Follow the scientists into the ice. What route did Quill find?', "expeditionState().phase==='rally'&&assignmentText().includes('Rejoin')"],
  iceroll:['Drift-31 · Roll call','Check which way to cross and where to send a message to Krell.',"expeditionState().phase==='open'&&assignmentText().includes('Drift-29 hole')"],
  icecrossing:['Drift-31 · Inside the hole','Resume partway through the crossing. The convoy should emerge together.',"transit?.hole&&transit.age>.67&&assignmentText().includes('Crossing to Drift-29')"],
  channelmarks:['Juniper Hollow · Channel lights','Follow the station fix. Try requesting a berth before you reach the gallery.',"expeditionState().hollowFlight.marked&&assignmentText().includes('Dock')"],
  galleryqueue:['Juniper Hollow · Receiving gallery','Wait behind the Long Measure. Check whether the approach resumes automatically.', "expeditionState().hollowFlight.waiting&&assignmentText().includes('Berth queued')"],
  junipercounter:['Juniper Hollow · The operator','Find the counter Quill used when he last wrote to his father.', "krellRoom()==='relay'&&assignmentText().includes('Ask the operator')"],
  privatewire:['Juniper Hollow · A private line','What can you tell Krell without giving names? Try each answer and check the battery receipt.',"krellRoom()==='relay'&&p.mission.krellLine===2",['dock:krell']]
 };
 await rehearseCedar(wager,id=>capture(wager,id,...iceStops[id]));
 const fieldStops={
  redfix:['Juniper · Across the methane field','Check whose reply came back. Follow the coordinates and listen to Senet.',"assignmentText().includes('Go To')&&expeditionState().fieldDeparture.course"],
  shadowline:['Juniper · A moving shadow','Who speaks first? Check Orders before the captain identifies the ship.',"expeditionState().phase==='fleet'&&!expeditionState().fieldDeparture.shear"],
  shearreply:['Juniper · An answer in ink','How does Quill know who these pilots are? Wait for the transports to break away.',"expeditionState().fieldDeparture.heard.includes('shearKnow')&&!expeditionState().fieldDeparture.battle"],
  shearbreak:['Juniper · Below the flagship','Take over from Shear. Check the count and the selected contact.',"expeditionState().fieldDeparture.battle&&expeditionHostiles().length>0"],
  surveyfix:['Juniper · The survey fix','With the fleet gone, find Quill and Senet beyond the clearing.',"expeditionState().phase==='rally'&&assignmentText().includes('Rejoin')"],
  darkside:['Juniper · The dark side','Queue the crossing before the radio call. Listen for clearance.',"expeditionState().phase==='open'&&!expeditionState().fieldDeparture.jumpCleared"],
  shearcrossing:['Drift-23 · With Shear','Resume inside the hole. Is there anything to press while crossing?', "transit?.hole&&transit.e===krellPortal()&&assignmentText().includes('Crossing')"],
  threelights:['Verdant Gate · Three lights','Use Dock from outside the belt. The crew should recognize the landing watch.',"expeditionState().verdantApproach.marked&&assignmentText().includes('Dock')"],
  yellowline:['Verdant Gate · Next berth','Wait for Quill’s ship to enter first. Check the order on arrival.',"expeditionState().verdantApproach.waiting&&assignmentText().includes('queued')"],
  krellguard:['Verdant Gate · The guard','Find the person who controls access to the landing line.',"krellRoom()==='refuge'"],
  bothkeys:['Verdant Gate · The chart room','Meet the scientists again and ask why Krell expected them.',"krellRoom()==='archive'&&!p.mission.krellLine"],
  vigilquestion:['Verdant Gate · An answer from Krell','Ask either question. What can Hasumi do for the scientists?', "krellRoom()==='archive'&&p.mission.krellLine===4",['dock:krell']],
  folio:['Verdant Gate · The museum case','Check who is staying and who is going. Where do you need to go next?', "p.krellShelter&&expeditionLeg()==='coastRun'&&assignmentText().includes('Hasumi')"]
 };
 await rehearseShear(wager,id=>capture(wager,id,...fieldStops[id]));
 const coastStops={
  pilotlight:['Verdant Gate · Shear One’s last job','Queue the jump. Who is staying behind?', "expeditionState().coastGuide.course&&assignmentText().includes('queue the jump')"],
  coastpatrol:['Drift-23 · The Directorate patrol','Clear the hole with Kade and Shear One. Try losing the fight and reloading in it.', "expeditionState().phase==='patrol'&&expeditionHostiles().length>0"],
  shearhold:['Drift-23 · The pilot light','Wait for Shear to turn and Kade to clear you. Try cancelling and rejoining.', "expeditionState().coastGuide.waiting&&assignmentText().includes('Jump queued')"],
  tidehole:['Azure Coast · The tide hole','Resume mid-crossing and watch for the ferry frequency.', "transit?.hole&&assignmentText().includes('Azure Coast')"],
  factoryline:['Azure Coast · The factory line','Which relay has the next ferry connection?', "expeditionState().azureFlight.course&&assignmentText().includes('factory lane')"],
  vesperride:['Azure Coast · The first ferry','Stay coupled. Read the name of the transfer stop.', "transit?.lane&&assignmentText().includes('Ride the factory')"],
  willowchange:['Willow Landing · Change lines','Find the harbour relay and listen to Kade at Vesper.', "expeditionState().route===1&&assignmentText().includes('Change lanes')"],
  harbourride:['Willow Landing · The harbour line','Wait for the ring at the end of this line.', "transit?.lane&&assignmentText().includes('Ride the harbour')"],
  coastring:['Azure Coast · The orbital ring','Request landing and listen for the harbour watch.', "expeditionState().route===2&&assignmentText().includes('orbital ring')"],
  harbourhold:['Azure Coast · Two names','Does landing resume after clearance?', "expeditionState().azureFlight.waiting&&assignmentText().includes('Landing queued')"],
  ferrybar:['Azure Coast · The short table leg','Join Hasumi and ask what happened to the museum case.', "krellRoom()==='ferry'&&assignmentText().includes('Hasumi')"],
  tracingcase:['Azure Coast · Waiting for a name','Try Dispatch. How much more net worth do you need for rank 14?', "waitingForHasumi()&&independentBrief().includes('rank 14')"],
  noodlemail:['Hoshin · A seat below arrivals','Earnings supplied for review. Find the route to Kade through Dispatch.', "p.metHasumi&&!waitingForHasumi()&&independentBrief().includes('Slate Landing')"]
 };
 await rehearseCoast(wager,id=>capture(wager,id,...coastStops[id]));
 const yardStops={
  noodles:['Slate Landing · Noodle counter','Earnings supplied for the invitation. Compare the local outfitter, then talk to Kade and inspect Onda’s pass.',"yardRoom()==='offer'"],
  slatepoint:['Slate Landing · Take point','The pilot bought a Surveyor and promised to check the roll. Enter the gate line.',"expeditionState().serpentFlight.marked"],
  serpents:['Hoshin · Off the record','Wait for Onda’s detour. Find Kaoru beyond the last relay.',"expeditionState().serpentFlight.diverted"],
  tailwatch:['Hoshin · Kaoru’s watch','Does the queued crossing wait for the other pilots?', "expeditionState().serpentFlight.waiting"],
  freighthole:['Heartwater · The old freight hole','Resume in the crossing and listen for Sumi on the yard frequency.',"transit?.hole&&transit.age===.7"],
  siding:['Quiet Landing · Oxygen siding','Approach Glass Heron with Onda. Why does Four stay behind?', "expeditionState().heartwaterFlight.marked"],
  nightroll:['Quiet Landing · Missing from the roll','Compare Sumi’s list with the clock. Is anyone still inside?', "obj()?.watchAddress==='clock'"],
  radiator:['Quiet Landing · One heat trace','Find the apprentice. Which part of the yard is obscured by the gantry?', "obj()?.watchAddress==='radiator'"],
  bridgepods:['Quiet Landing · Two transponders','Try the rescue button. Save during the tow and check both air clocks.', "yardPodReadings().length===2"],
  bridgecar:['Quiet Landing · The pressure bridge','Protect the boarding car. Check the escort count and wait for Sumi.',"expeditionState().phase==='board'&&yardRollCall()==='bothSafe'"],
  heronwing:['Quiet Landing · Out of the cradle','Join Glass Heron. Stay with Sumi through the cloud.',"!!expeditionState().heronEscort"],
  pursuit:['Heartwater · Aft contact','Break formation. Check the four pursuers and Glass Heron’s hull.',"expeditionState().phase==='intercept'&&expeditionHostiles().length===4"],
  rejoinheron:['Heartwater · All clear','Rejoin Sumi and ride out to the western freight hole.',"expeditionState().heronEscort.fought"],
  spirewatch:['Brass Spire · Three flashes','Listen to Miki and wait for the receiving mast. Who does she recognize?', "!!expeditionState().spireArrival"],
  heronhold:['Brass Spire · The museum case','Check the arrival payment. Meet Kade in the hold to look for the Folio.',"yardRoom()==='hold'&&p.mission.spireSettlement"],
  scaleticket:['Brass Spire · Under the lid','Return to the cargo hold. Read the back of the inspection slip.', "yardLines('hold')[p.mission.yardLine]==='slip'"],
  sendticket:['Brass Spire · A worker’s signature','Return to the hold. Choose what to send to Hasumi and check the recovery bonus.',"yardLines('hold')[p.mission.yardLine]==='choiceEnd'"],
  ondaswait:['Brass Spire · Scouts away','The pilot sent only the berth code. Check the log and earn the next dispatch.',"waitingForOnda()&&p.yardSlip==='copy'&&independentBrief().includes('rank 16')"]
 };
 await rehearseYard(wager,id=>capture(wager,id,...yardStops[id]));
}

try{
 await preparePilots();
 await reviewStarts(site,starts);
 if(!handoffs&&!copper)await reviewHearth(site);
 console.log('Verified '+starts.length+' temporary pilots in '+join(site,'review-starts.html'));
}finally{
 await rm(temporary,{recursive:true,force:true});
}
