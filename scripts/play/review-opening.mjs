#!/usr/bin/env node
// Developer-only rehearsals. Build the game in a separate directory first.
// The generated launcher embeds the pilots and isolates browser storage.
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';
import {reviewStarts} from './review-starts.mjs';

const site=process.argv[2];
if(!site)throw Error('Supply the path to a disposable game build');
const temporary=await mkdtemp(join(tmpdir(),'rook-rehearsal-'));
const starts=[];

function rehearsal(){
 const {run}=game({startFree:false});
 run("mountViewer=()=>{};renderPortVista=()=>{};showHome()");
 return run;
}
async function capture(run,id,title,note,expected,action=[]){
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

try{
 const run=rehearsal();
 run("doAction('campaigns');doAction('slot:classic');doAction('skip');if(mode==='cine')doAction('skip')");
 await capture(run,'nightdesk','Hearth · The night desk','Visit Equipment early. Return to the counter and check the pilot log.',"p.recruitment.barPlace==='entrance'");
 run("doAction('hearth:skip')");
 await capture(run,'askkade','Hearth · Ask Kade','Choose either question. Listen through Kade’s answer and watch the harbour.',"p.recruitment.barPlace==='booth'&&!p.hearthConcern");
 run("doAction('hearth:lonner');doAction('dock:outfit');doAction('hearth:skip');doAction('hearth:next');doAction('hearth:accept')");
 await capture(run,'wardlaunch','Waylark · First launch','Launch. Use Objective, Go To and Formation. Check the radio recordings after the briefing.',"p.port==='Manhattan'&&step().kind==='meet'");
 // Seed the first payout via dockAt so the payment and reply gate are real.
 run("launch();finishApproach();p.mission.step=currentDef().steps.findIndex(s=>s.landingBrief);buildStage(false);dockAt(obj())");
 await capture(run,'freightpay','Foundry · Freight money','Try launching, answer Ward, check the payment and launch again.',"wardOnPad()&&!p.wardReply");
 run(`answerWard('warn');launch();finishApproach();
   const stages=currentDef().steps;
   p.mission.step=stages.findIndex(s=>s.prison);buildStage(false);`);
 await capture(run,'cinder','Foundry · Cinder 19','Check the change from closing on the transport to protecting it. Compare Orders with the pilot log.',"mode==='flight'&&step().prison&&initialPortDisplay()==='orders'&&!p.mission.rescueEngaged&&assignmentText().includes('Intercept Cinder')",['pause']);
 // Skip the remaining patrol, then use the real landing and dispatch gates.
 run(`p.mission.step=stages.findIndex(s=>s.homeward);buildStage(false);dockAt(obj());advanceScene(true);stationPage('concourse')`);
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
 const vale=rehearsal();
 vale("doAction('campaigns');doAction('slot:register');doAction('skip')");
 await capture(vale,'valeclock','The Second Register · A Minute Missing','Resume. On Nav choose Objective, then Interact.',"mode==='flight'&&step().kind==='scan'&&initialPortDisplay()==='orders'",['pause']);

 const shop=rehearsal();
 shop(`p=newPilot('classic');Object.assign(p,{system:'Leeds',chapter:3,port:'Leeds',greyhavenSurvey:1});
   p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.refugeRoom==='tobin'),
    system:'Leeds',n:0,departureRevision:2,greyhavenArrival:{calls:[],heard:[]}};
   spawnLocal();showOutlawRoom();`);
 await capture(shop,'tobinfront','Greyhaven · Public counter','Check the near rain, water, reflections and traffic beyond the workshop.',"outlawRoom()==='tobin'&&p.mission.tobinBench");
 const door=rehearsal();
 door(`p=newPilot('classic');Object.assign(p,{system:'Leeds',port:'Leeds',chapter:4,greyhavenSurvey:true,senetPanels:'aboard'});
   p.mission={source:'story',index:4,quillRevision:1,step:ClassicStory[4].steps.findIndex(s=>s.quillRoom==='shop'),
    n:0,system:p.system,wickPassage:true};
   spawnLocal();showExpeditionRoom();
   for(let i=0;i<tobinHomeLines.indexOf('shopClear');i++){updateTobinHome(3);expeditionRoomAction('next')}`);
 await capture(door,'senetdoor','Greyhaven · Senet at the service door','Compare the collar and silhouette to the painting. Check her turn and hand placement.',"lastPortTab==='expedition'&&p.mission.shopVisit.key==='shopClear'");
 await reviewStarts(site,starts);
 console.log('Verified '+starts.length+' temporary pilots in '+join(site,'review-starts.html'));
}finally{
 await rm(temporary,{recursive:true,force:true});
}
