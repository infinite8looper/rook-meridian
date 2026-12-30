import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function prisonLaunch(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',port:'Prison Station Mitchell',prisonSurvey:1,iversAboard:true});
 const wing=Object.fromEntries(['strider','tender','kade','ward','cruiserEscort0','selvedge0'].map(role=>[role,{}]));
 p.mission={source:'story',index:10,step:8,system:p.system,rescueRevision:1,prisonWing:wing};
 spawnLocal();mode='station';doAction('launch');finishApproach();
 let s=expeditionState(),r=s.prisonEscape;
 const gate=()=>rescueGate(),greyfin=()=>expeditionShip('strider');
 const near=(contact,radius)=>{flight.pos=V.add(contact.pos,[radius,0,0]);flight.vel=[0,0,0];flight.throttle=flight.speed=0};
 const sample=()=>updatePrisonEscapeRecall(s);
 const elapsed=()=>{r.clock=r.recall.due;sample()};
 const reopen=()=>{save();doAction('slot:classic');s=expeditionState();r=s.prisonEscape};
 const join=role=>{focusId=expeditionShip(role).id;keyFlight('F4',{})};
 const advance=()=>{updateRadio(.1);updateRescueFlight(.1)};
 const until=condition=>{for(let i=0;i<1100&&!condition();i++)advance();if(!condition())throw Error('No event in '+s.phase)};
 `);
 return run;
}

test('the last transmission opens on Greyfin and keeps her heading across the cut to October',()=>{
 const run=prisonLaunch();
 run(`const lead=greyfin(),axis=V.unit([1,.13,2]);
 Object.assign(lead,{yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1]),roll:0});
 s.phase='sacrifice';s.age=0;s.impact=V.add(lead.pos,V.mul(axis,950));r.ramAxis=axis;
 const frame=()=>rescueCamera(lookAt([100000,50,100000],[0,0,0]));
 const visible=(pos,c)=>{
  const d=V.sub(pos,c.eye),h=Math.tan(c.fov/2)*V.dot(d,c.basis[2]);
  return Math.abs(V.dot(d,c.basis[1]))<h&&Math.abs(V.dot(d,c.basis[0]))<h*renderer.canvas.clientWidth/renderer.canvas.clientHeight;
 };`);
 for(const [width,height] of [[1440,900],[390,844]]){
  run(`Object.assign(renderer.canvas,{clientWidth:${width},clientHeight:${height}});
  r.closeAt=r.fuseAt=null;s.age=0;`);
  assert.ok(run('visible(lead.pos,frame())&&V.dot(frame().basis[0],axis)>0'));
  const initial=run('dist(lead.pos,frame().eye)');
  assert.ok(run('s.age=32;visible(lead.pos,frame())&&V.dot(frame().basis[0],axis)>0'));
  assert.ok(run('dist(lead.pos,frame().eye)')<initial);
  assert.ok(run('r.closeAt=1;visible(lead.pos,frame())&&visible(s.impact,frame())&&V.dot(frame().basis[0],axis)>0'));
  assert.ok(run('r.fuseAt=2;r.clock=17;visible(greyfinSternPosition(s,12),frame())'));
 }
});

test('the blockship and pursuit ship report zero speed on station and can move again',()=>{
 const run=prisonLaunch();
 run(`r.blockedAt=10;r.warnedAt=9;reopen();
 const block=expeditionShip('block0'),pursuer=expeditionShip('prisonGunboat');
 block.pos=[65301,-150,33591];pursuer.pos=V.add(greyfin().pos,[1501,0,0]);
 const advancePair=()=>[block,pursuer].forEach(e=>movePrisonBreakout(e,s,.1));
 advancePair();const settled=[block.pos.slice(),pursuer.pos.slice()];`);
 assert.ok(run('V.len(block.vel)===65&&V.len(pursuer.vel)===265'));
 run('advancePair()');
 assert.ok(run('[block,pursuer].every((e,i)=>V.len(e.vel)===0&&dist(settled[i],e.pos)===0)'));
 run('greyfin().pos[0]-=200;advancePair()');
 assert.equal(run('V.len(pursuer.vel)'),265);
});

test('Greyfin’s departure transmission opens the 8 km gate recall until the cruiser’s gate sighting',()=>{
 const run=prisonLaunch();
 run(`until(()=>radio?.flightOrder==='wakeLights');const before=!r.recall;
 until(()=>r.heard.includes('wakeLights'));near(gate(),8000);elapsed();const exact=r.recall.due===null;
 near(gate(),9001);sample();near(gate(),8101);elapsed();const progress=r.recall.due===null;
 sample();join('ward');elapsed();const sameWing=r.recall.calls.length===0;reopen();elapsed();
 const helm=flight.autoMode==='formation'&&getE(flight.auto)?.expeditionRole==='ward';
 join('strider');elapsed();const message=radio.flightOrder==='prisonReturnCourseRecall'&&radio.speaker==='Kade';
 r.heard.push('holdWakes');near(gate(),8100);greyfin().pos=V.add(gate().pos,[8000,0,0]);advance();
 const edge=r.recall?.reason===24185;greyfin().pos=V.add(gate().pos,[7999.99,0,0]);advance();
 const canceled=r.blockedAt!=null&&!r.recall&&radio?.flightOrder!=='prisonReturnCourseRecall';`);
 for(const key of ['before','exact','progress','sameWing','helm','message','edge','canceled'])assert.ok(run(key),key);
});

test('Kade defends the moving Greyfin from her cover order through the captain’s manual helm line',()=>{
 const run=prisonLaunch();
 run(`s.phase='blockade';r.blockedAt=20;r.clock=22;r.heard=['wakeLights','gateSilhouette','downriverBridge'];r.calls=['guardDownriver','gateCrossfire'];
 near(greyfin(),6100);until(()=>radio?.flightOrder==='guardDownriver');const before=!r.recall;
 until(()=>r.heard.includes('guardDownriver'));const armed=r.recall.reason===24197;
 near(greyfin(),6000);elapsed();const edge=r.recall.due===null;
 near(greyfin(),7000);sample();const earlier=flight.pos.slice();greyfin().pos[0]+=800;near(greyfin(),6100);
 elapsed();const current=dist(earlier,greyfin().pos)-6100<900&&r.recall.calls.length===1;
 r.calls=[];radio=null;r.recall.calls=[];join('kade');elapsed();const joined=!r.recall.calls.length;
 join('ward');elapsed();const warning=radio.speaker==='Kade'&&radio.flightOrder==='gateRecall';
 r.ramAt=r.clock;r.heard.push('ramCourse');sample();const moving=r.recall.reason===24197;
 r.heard.push('manualHelm');sample();const silent=!r.recall&&radio?.flightOrder!=='gateRecall';`);
 for(const key of ['before','armed','edge','current','joined','warning','moving','silent'])assert.ok(run(key),key);
});

test('Ward’s 1 m gate recall survives Continue, fourth playback completion and flight-deck Retry',()=>{
 const run=prisonLaunch();
 run(`s.phase='open';r.heard=['wakeLights','guardDownriver','ramCourse','manualHelm','gatePassage'];r.blockedAt=4;r.ramAt=5;r.clock=150;
 const released=s.prisonCheckpoint.loc.pos.slice(),stock=p.missiles;near(gate(),1);sample();
 const exact=r.recall.reason===24187&&r.recall.due==null;near(gate(),1.01);sample();
 const due=r.recall.due;reopen();const retained=r.recall.due===due;
 let speaking=false,offset=null;AudioDeck.isSpeaking=()=>speaking;AudioDeck.recordedTime=()=>.8;
 AudioDeck.speak=(line,speaker,at)=>{speaking=true;offset=at};AudioDeck.stopVoice=()=>{speaking=false};
 for(let i=0;i<3;i++){elapsed();speaking=false;sample()}
 elapsed();const during=mode==='flight'&&r.recall.heard.length===3&&radio.speaker==='Ward';reopen();sample();
 const resumed=offset===.8&&radio.orderVoiced;speaking=false;sample();const failed=r.recallFailed===24187&&mode==='dead';
 doAction('slot:classic');const line=mode==='dead'&&ui.innerHTML.includes(frostlineRecallFailure[24187]);
 doAction('respawn');const live=expeditionState(),retry=mode==='flight'&&p.iversAboard&&p.missiles===stock&&!live.prisonEscape.recallFailed&&dist(flight.pos,released)<.01;`);
 for(const key of ['exact','retained','during','resumed','failed','line','retry'])assert.ok(run(key),key);
});

test('older Greyfin one-off migrates once, and the real gate passage clears the outbound warning',()=>{
 const run=prisonLaunch();
 run(`s.phase='blockade';r.blockedAt=1;r.heard=['wakeLights','guardDownriver','gateRecall'];r.calls=[];
 near(greyfin(),9000);sample();const old=r.recall.heard.length===1&&!r.heard.includes('gateRecall');reopen();sample();
 const once=r.recall.heard.length===1;
 s.phase='open';r.heard.push('manualHelm','gatePassage');r.finalAt=4;r.fuseAt=5;r.lostAt=4;r.clock=170;
 near(gate(),4000);sample();elapsed();const voice=radio.flightOrder==='prisonReturnExitRecall';
 const g=gate();flight.pos=V.add(g.pos,V.mul(V.basis(g.yaw,g.pitch,g.roll)[2],-g.scale*.9));
 focusId=g.id;keyFlight('F3',{});const admitted=transit?.e===g&&r.recall.reason===24187;
 for(let i=0;i<500&&p.system==='Alaska';i++)updateFlight(.1);
 const crossed=p.system==='New York'&&p.mission.step===9&&!r.recall&&radio?.flightOrder!=='prisonReturnExitRecall';`);
 for(const key of ['old','once','voice','admitted','crossed'])assert.ok(run(key),key);
});

test('old airborne escape records without a launch recorder retry their own position and code',()=>{
 for(const reason of [24185,24197]){
  const run=prisonLaunch();
  run(`delete s.prisonCheckpoint;p.credits=31854;
   s.phase=${reason===24185?"'run'":"'blockade'"};r.clock=80;r.calls=[];r.heard=['wakeLights'];
   if(${reason}===24197){r.blockedAt=60;r.heard.push('guardDownriver')}
   near(${reason===24185?'gate()':'greyfin()'},9000);
   const anchor=flight.pos.slice();sample();const prevented=!s.prisonCheckpoint.mission.expeditionState.prisonEscape.recall;
   for(let i=0;i<4;i++){elapsed();radio.time=0;sample()}
   doAction('slot:classic');const loss=mode==='dead'&&expeditionState().prisonEscape.recallFailed===${reason}&&ui.innerHTML.includes(frostlineRecallFailure[${reason}]);
   doAction('respawn');const retried=mode==='flight'&&p.credits===31854&&p.iversAboard&&dist(anchor,flight.pos)<.001&&!expeditionState().prisonEscape.recall;`);
  for(const key of ['prevented','loss','retried'])assert.ok(run(key),reason+' '+key);
 }
});

test('an older Greyfin warning resumes under its own counter or retires after the helm line',()=>{
 const run=prisonLaunch();
 run(`s.phase='blockade';r.clock=84;r.blockedAt=70;r.heard=['guardDownriver'];r.calls=['gateRecall'];
 const stamp=VoiceBank.key(rescueTalk.gateRecall[1],'Kade');r.orderRecording={key:'gateRecall',voice:stamp,time:1.1};
 near(greyfin(),7000);let at;AudioDeck.speak=(line,speaker,offset)=>{at=offset};radio=null;
 updateRescueFlight(.01);const promoted=radio?.orderBook===r.recall&&at===1.1&&!r.calls.includes('gateRecall')&&!r.orderRecording;
 stopFrostlineRecall(r);r.heard.push('manualHelm');r.calls=['gateRecall'];r.orderRecording={key:'gateRecall',voice:stamp,time:1};
 radio=null;at=null;updateRescueFlight(.01);const obsolete=!r.recall&&!r.calls.includes('gateRecall')&&!r.orderRecording&&at===null;`);
 assert.ok(run('promoted&&obsolete'));
});

test('the plate keeps the way home in view while the return order is being timed',()=>{
 const run=prisonLaunch();
 run(`rescuePhase('open');r.heard.push('gatePassage');near(gate(),1500);
 const hunter=expeditionHostiles().find(e=>isFlightVessel(e)&&isHostile(e));hunter.cloak=0;
 hunter.pos=V.add(flight.pos,[0,0,500]);focusId=gate().id;
 const plate=()=>{const a=currentTask()?.action;return a&&{verb:a.verb,object:a.object,command:a.command}};`);
 assert.ok(run('radioThreat(hunter)'),'a pursuer is close enough to fight');
 for(const hit of ['-Infinity','simTime']){
  run('flight.lastHit='+hit);
  assert.doesNotMatch(run('JSON.stringify(plate())'),/Track|Target/);
  assert.match(run('JSON.stringify(plate())'),/Meridian/);
 }
 // A pilot who has locked the pursuer is told how to get the gate back.
 run('focusId=hunter.id');
 assert.match(run('JSON.stringify(plate())'),/Select.*Meridian/);
});

test('a loss at the Frostline gate retries from the gate with a sound ship, and the launch stays on offer',()=>{
 const run=prisonLaunch();
 run(`const mark0=s.prisonCheckpoint.loc.pos.slice(),g_stock=p.bots;
 Object.assign(r,{clock:120,warnedAt:1,warningEnded:2,uncloakedAt:3,secondPair:true,contacts:[64000,0,20000]});
 for(const key of ['wakeLights','wardGunboat','holdWakes'])if(!r.heard.includes(key))r.heard.push(key);
 s.phase='run';p.hull=9;p.shield=0;p.bots=0;flight.pos=V.add(gate().pos,[0,0,-7000]);greyfin().pos=V.add(gate().pos,[0,0,-6500]);
 const g_at=flight.pos.slice();updatePrisonBreakout(s,.05);
 const g_kept=s.phase==='blockade'&&!!s.prisonGateCheckpoint&&!s.prisonGateCheckpoint.mission.expeditionState.prisonCheckpoint&&p.hull===9;
 mode='dead';deathPage();
 const g_offered=ui.innerHTML.includes('Retry from the Frostline gate')&&ui.innerHTML.includes('data-action="retryprison"');
 save();doAction('slot:classic');const g_reopened=mode==='dead'||mode==='flight';mode='dead';
 doAction('respawn');s=expeditionState();r=s.prisonEscape;
 const g_near1=dist(flight.pos,g_at)<60,g_back=mode==='flight'&&s.phase==='blockade'&&g_near1&&p.hull===maxHull()&&p.bots===g_stock&&!!s.prisonCheckpoint&&!!s.prisonGateCheckpoint;
 for(let i=0;i<40;i++)updateRescueFlight(.1);const g_runs=expeditionState().phase==='blockade'&&!!greyfin();
 mode='dead';doAction('respawn');const g_again=dist(flight.pos,g_at)<60;
 mode='dead';deathPage();doAction('retryprison');
 const g_whole=mode==='flight'&&dist(flight.pos,mark0)<.01&&!expeditionState().prisonGateCheckpoint&&!!expeditionState().prisonCheckpoint;`);
 for(const key of ['g_kept','g_offered','g_reopened','g_back','g_runs','g_again','g_whole'])assert.ok(run(key),key);
});
