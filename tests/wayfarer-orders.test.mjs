import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Beckford Orders follow Kade, release under fire and never cancel a queued crossing',()=>{
 const run=pilot(3);
 assert.equal(run("helm()?.textContent"),"Form up with Kade");
 run("const wing=helm().dataset.action;doAction(wing);doAction(wing);save();startPilot('classic')");
 assert.ok(run("flight.autoMode==='formation'&&getE(flight.auto)===outlawShip('kade')&&!helm()"));
 run("const s=outlawState(),u=s.collector;u.attack=true;focusId=outlawShip('inspect0').id");
 assert.equal(run("helm()?.textContent"),'Break formation');
 run("const release=helm().dataset.action;doAction(release);doAction(wing)");
 assert.ok(run("!flight.auto&&target()===outlawShip('inspect0')&&!helm()"));
 run("u.struck=1");
 assert.match(run("assignmentText()"),/Stand clear of Beckford/);
 run("s.open=true;p.beckfordDestroyed=true;const exit=helm().dataset.action;doAction(exit);doAction(release)");
 assert.ok(run("flight.autoMode==='dock'&&getE(flight.auto)===surveyGate('Magellan')&&!helm()"));
 run("flight.auto=null;flight.autoMode=null;u.waiting=true;doAction(exit)");
 assert.ok(run("!flight.auto&&!helm()&&u.waiting"));
});

test('the ice challenge cuts formation before Track becomes available and respects a change of target',()=>{
 const run=pilot(4);
 run("const s=outlawState(),u=s.ice;u.muster=true;buildIceInterception(s);const follow=helm().dataset.action;doAction(follow)");
 assert.ok(run("getE(flight.auto)===outlawShip('kade')&&flight.autoMode==='formation'"));
 run("manualFlight();u.hail=true;doAction(follow)");
 assert.ok(run("!helm()&&!flight.auto"));
 run(`const a=outlawShip('wing0'),b=outlawShip('wing1');
 a.pos=V.add(flight.pos,[0,0,450]);b.pos=V.add(flight.pos,[20,0,480]);
 u.battle=s.engaged=true;focusId=a.id;const chase=helm().dataset.action;focusId=b.id;doAction(chase)`);
 assert.ok(run("target()===b&&!flight.auto&&helm().textContent==='Track '+b.name"));
 run("doAction(helm().dataset.action)");
 assert.ok(run("flight.auto===b.id&&flight.autoMode==='track'&&!helm()"));
 run("u.far=3");
 assert.match(run("assignmentText()"),/6 km.*7 s/);
 run("doAction(helm().dataset.action)");
 assert.ok(run("getE(flight.auto)===outlawShip('kade')&&flight.autoMode==='goto'"));
});

test('the Lantern berth can be requested once and the desk names the missing people before the pilot leaves',()=>{
 const run=pilot(5);
 run("const u=p.mission.outlaw.ice;const dock=helm().dataset.action;doAction(dock);doAction(dock)");
 assert.ok(run("flight.autoMode==='dock'&&getE(flight.auto)===laneRoutePort('Mactan Base')&&!helm()"));
 run("flight.auto=null;flight.autoMode=null;u.waiting=true;doAction(dock)");
 assert.ok(run("!flight.auto&&!helm()&&u.waiting"));
 run(`p.port='Mactan Base';p.beckfordDestroyed=true;p.resoluteBoatCrews=3;p.wardLaunch={sent:true,patched:7};
 p.mission.refugeLine=2;spawnLocal();showOutlawRoom()`);
 assert.match(run("assignmentText()"),/traffic desk.*Ada’s tug/);
 run("outlawRoomAction('desk');save();startPilot('classic')");
 assert.match(run("assignmentText()"),/unsigned enquiry.*sealed slip/);
 run("outlawRoomAction('wire');save();startPilot('classic')");
 assert.match(run("assignmentText()"),/harbour wire.*Return to Mair/);
 assert.ok(run("!p.wardLaunch.answered&&p.lanternInquiry.crews===3"));
});

for(const [input,command] of [['F2',"keyFlight('F2',{})"],['Orders','doAction(track)'],['console',"consoleCommand('track')"]]){
 test(input+' changes the Lantern approach to pursuit on the first explicit Track request',()=>{
  const run=pilot(6);
  run(`const s=outlawState();Object.assign(s.raid,{launchKade:true,incoming:true,incomingAt:0,heavyFit:true});
   buildLanternRaid(s);const lead=()=>outlawShip('wing0');
   flight.pos=V.add(lead().pos,[0,0,800]);
   const approach=helm().dataset.action;doAction(approach)`);
  assert.ok(run("flight.auto===lead().id&&flight.autoMode==='goto'&&!helm()"));
  if(input==='F2'){
   run("keyFlight('F2',{})");
   assert.ok(run("flight.auto==null&&approachLabel(target())==='Go To'&&helm().dataset.action===approach"));
   run('doAction(approach)');
  }
  run("armLanternRaid(s);doAction(approach)");
  if(input==='Orders')run("startPilot('classic')");
  assert.ok(run("flight.auto===lead().id&&flight.autoMode==='goto'&&target()===lead()"));
  assert.equal(run('helm()?.textContent'),'Track '+run('lead().name'));
  assert.ok(run("!pilotControlState('goto',target(),currentManeuver()).selected&&approachLabel(target())==='Track'"));
  run('const track=helm().dataset.action;'+command+';doAction(track)');
  assert.ok(run("flight.auto===lead().id&&flight.autoMode==='track'&&!helm()&&approachLabel(target())==='Release'"));
  run("keyFlight('F2',{})");
  assert.ok(run("flight.auto==null&&target()===lead()&&helm().dataset.action===track"));
 });
}

test('an early hit turns Heavy 1 into a combat pass outside the perimeter until six seconds without a hit',()=>{
 const run=pilot(6);
 run(`const s=outlawState(),u=s.raid;
  s.age=36;Object.assign(u,{launchKade:true,incoming:true,incomingAt:24,heavyFit:true});
  buildLanternRaid(s);
  const port=raidPort(),lead=outlawShip('wing0'),range=()=>dist(lead.pos,flight.pos);
  lead.pos=V.add(port.pos,[0,0,2900]);lead.yaw=Math.PI;lead.pitch=0;
  flight.pos=V.add(lead.pos,[0,0,330]);flight.yaw=Math.PI;flight.pitch=0;
  armLanternRaid(s);hurt(lead,1,1,'pulse',true);
  let closest=Infinity,farthest=0;
  for(let tick=0;tick<118;tick++){
   updateFlight(.05);
   closest=Math.min(closest,range());farthest=Math.max(farthest,range());
  }`);
 // The assignment alone is insufficient. The old perimeter steering
 // still sent the attacker down to 930 m from the mine at 260 m/s.
 assert.ok(run('raidOpponent(lead,s)===flight&&closest<115&&farthest<590'));
 assert.ok(run('dist(lead.pos,port.pos)>2500&&u.hits===0'));
 run(`lead.pass=V.add(lead.pos,[0,0,300]);
  for(let i=0;i<4;i++)updateFlight(.05);
  const before=dist(lead.pos,port.pos)`);
 assert.ok(run('raidOpponent(lead,s)===port&&!lead.pass'));
 run('for(let i=0;i<20;i++)updateFlight(.05)');
 assert.ok(run('before-dist(lead.pos,port.pos)>250'));
});

test('protecting the gallery draws the lead off the station only while Rook is close and scoring hits',()=>{
 const run=pilot(6);
 run(`let s=outlawState(),u=s.raid;
 u.launchKade=u.incoming=true;u.incomingAt=0;u.heavyFit=true;buildLanternRaid(s);
 const lead=()=>outlawShip('wing0'),pilotHit=()=>hurt(lead(),1,1,'pulse',true);
 flight.pos=V.add(lead().pos,[0,0,600]);const identify=helm().dataset.action;
 armLanternRaid(s);doAction(identify)`);
 assert.ok(run("!flight.auto&&raidOpponent(lead(),s)===raidPort()"));
 assert.match(run('assignmentText()'),/gallery.*5 hits.*1.3 km/);
 run("doAction(helm().dataset.action);pilotHit()");
 assert.ok(run("flight.auto===lead().id&&flight.autoMode==='track'&&raidOpponent(lead(),s)===flight"));
 run("save();startPilot('classic');s=outlawState();u=s.raid");
 assert.match(run('assignmentText()'),/Lead diverted/);
 run("flight.pos=V.add(lead().pos,[1300,0,0])");
 assert.ok(run("raidOpponent(lead(),s)===raidPort()"));
 run("flight.pos=V.add(lead().pos,[0,0,500]);simTime+=6.1");
 assert.ok(run("raidOpponent(lead(),s)===raidPort()"));
 run("for(let i=0;i<4;i++)lanternGalleryHit(raidPort(),{source:lead().id})");
 assert.match(run("assignmentText()"),/1 hit left/);
 run("lanternGalleryHit(raidPort(),{source:lead().id})");
 assert.match(run("assignmentText()"),/Gallery hit/);
});

for(const burned of [false,true])test('the '+(burned?'damaged':'intact')+' gallery tells the pilot where to find the reply',()=>{
 const run=pilot(6);
 run(`const s=outlawState();p.wardLaunch={sent:true,patched:7};p.lanternInquiry={route:'wire',crews:3};
 p.lanternGalleryBurned=${burned};s.raid.heard.push('split');updateLanternExit(s);`);
 assert.match(run('assignmentText()'),burned?/Wire cut.*Tobin/:/Beckford reply in Pilot log/);
 assert.equal(run("!!p.wardLaunch.answered"),!burned);
 assert.equal(run("helm().textContent"),'Jump to Greyhaven');
});

test('the Greyhaven planetary ring command survives the split without an active wing',()=>{
 const run=pilot(7);
 assert.equal(run('helm()?.textContent'),'Dock at Greyhaven');
 run("const ring=helm().dataset.action;doAction(ring);doAction(ring);save();startPilot('classic')");
 assert.ok(run("!helm()&&flight.autoMode==='dock'&&getE(flight.auto)===laneRoutePort('Leeds')"));
 run("p.port='Leeds';lastPortTab='concourse';p.lanternInquiry={route:'wire',relay:'held'}");
 assert.match(run("assignmentText()"),/Tobin has a harbour wire/);
 run("p.lanternInquiry={route:'carry'}");
 assert.match(run("assignmentText()"),/sealed enquiry/);
});

function pilot(stage){
 const {run,context,updateFlightHud}=game({startFree:false});
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=()=>{};updateFlightConsole=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:3,port:null,system:${JSON.stringify(stage===3?'New York':stage===7?'Leeds':'Magellan')},beckfordReferral:true,hearthSurvey:1,cressetSurvey:1,wayfarerSurvey:1});
 p.mission={source:'story',index:3,step:${stage},n:0,system:p.system,collectorSurvey:true,departureRevision:2};
 if(${stage}===6)p.mission.lanternDeparture={branch:'after'};
 if(${stage}===7){p.greyhavenSurvey=1;p.mission.greyhavenArrival={calls:[],heard:[]}}
 if(${stage}===5)p.mission.outlaw={leg:'hunters',ice:{departure:true,heard:[],calls:[]},lost:[],ships:{}};
 spawnLocal();enterFlight();
 if(${stage}===3){flight.pos=slateSurveyPoint(-10157,150,77236);updateOutlaw(.05)}
 const helm=()=>{refreshOrders();const b=$('#pump-helm');return b.hidden?null:b};`);
 return run;
}

test('breaking formation leaves inertia, cuts thrust and offers a return before losing Beckford',()=>{
 const run=pilot(3);
 run(`doAction(helm().dataset.action);
 const k=outlawShip('kade'),s=outlawState();s.collector.attack=true;
 flight.speed=97;flight.vel=[0,0,97];flight.throttle=1;
 doAction(helm().dataset.action);`);
 assert.ok(run("flight.throttle===0&&flight.speed===97&&flight.vel[2]===97&&!flight.auto"));
 run("flight.pos=V.add(k.pos,[3200,0,0])");
 assert.equal(run("helm()?.textContent"),"Return to Kade");
 assert.match(run("assignmentText()"),/3\.2 \/ 6 km/);
 run("const returnOrder=helm().dataset.action;doAction(returnOrder);doAction(returnOrder)");
 assert.ok(run("flight.auto===k.id&&flight.autoMode==='goto'&&!helm()"));
 run("s.open=true;doAction(returnOrder)");
 assert.equal(run("helm()?.textContent"),"Take the survey gate");
});
