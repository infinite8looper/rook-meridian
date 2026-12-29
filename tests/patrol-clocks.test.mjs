import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function returnFlight(){
 const run=game(true);
 run(`mountViewer=()=>{};AudioDeck.unlock=()=>{};
 p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,port:'Willard Research Station',copperSurvey:1,borderSurvey:1,passageStatement:'read'});
 p.mission={source:'story',index:2,step:5,system:p.system,n:0,willardRevision:6,passage:{stationOrders:true}};
 spawnLocal();finishLaunch();let s=sunwardFlight();
 const tick=(n=1)=>{for(let i=0;i<n;i++){updateRadio(.1);updateSunwardFlight(.1)}};
 const fly=d=>{flight.pos=V.add(returnPorts().port.pos,[0,d,0])};
 const flyToPatrol=()=>{fly(6501);tick(280)};
 const tune=i=>doAction('sync:'+i);
 const reload=()=>{save();const copy=JSON.stringify(p);readStore=()=>JSON.parse(copy);radio=null;startPilot('classic');s=sunwardFlight()};
 const finish=()=>{for(const e of returnFighters())hurt(e,1e5,1e5,'kinetic',false);tick()};`);
 return run;
}

test('an outbound pilot gets the receipt before the course and defers a call that would be cut off',()=>{
 const run=returnFlight();
 run("fly(6499);flight.vel=[0,35,0];tick(90)");
 assert.equal(run("s.air==='filed'&&!s.routeGiven"),true);
 run("tick(250)");
 assert.equal(run("s.routeGiven&&!s.air&&s.calls[0]==='commander'"),true);
 run("fly(6501);tick()");
 assert.equal(run("s.air==='contact'&&s.deferred[0]==='commander'"),true);
});

test('the receiver needs two continuous seconds in range and restores a partial sample from the actual ship',()=>{
 const run=returnFlight();
 run("tune(0);flyToPatrol();tune('bad');tune(3)");
 assert.equal(run("s.phase==='hails'&&!s.clock&&patrolClockPanel().includes('Oriel')"),true);
 run("tune(1);tune(0);tick(12);returnFighters()[1].pos[0]+=1600;tick(10);tune(1)");
 assert.equal(run("s.clock.slot==null&&!s.clock.readings[1]&&patrolClockPanel().includes('700 m')"),true);
 run("tune(0);tick(13);leaveFlightBroadcast();reload()");
 assert.equal(run("!returnCameraActive()&&s.clock.slot===0&&!s.clock.readings[0]"),true);
 run("tick(8);tune(0)");
 assert.equal(run("!!s.clock.readings[0]&&s.clock.slot==null"),true);
 run("hurt(returnFighters()[0],2,2,'laser',true);tune(2);tick(22)");
 assert.equal(run("p.mission.firstShot&&s.phase==='combat'&&!patrolClockPanel()&&!s.clock.readings[2]"),true);
 run("hurt(returnShip('kade'),1e6,1e6,'kinetic',false)");
 assert.equal(run("!s.clock&&!p.mission.firstShot&&s.phase==='hails'"),true);
 run("tick(260);finish()");
 assert.equal(run("s.phase==='report'&&!p.greyfinTrace&&!patrolClockLog()"),true);
});

test('a full timing strip links a live patrol to Strider and the later casualty roll without replaying his voice',()=>{
 const run=returnFlight();
 run("flyToPatrol();for(const i of [2,0,1]){tune(i);tick(21)}");
 assert.equal(run("patrolClockPanel().includes('3/3')&&!p.greyfinTrace"),true);
 run("tick(160);reload();finish()");
 assert.equal(run("p.greyfinTrace.readings.filter(x=>x==='−11:00').length"),1);
 run(`p.mission.step=6;p.port='California Minor';spawnLocal();stationPage('bar');captainAction('open');
 const choice=p.greyfinTrace.readings.indexOf('−11:00'),submit=i=>doAction('captain:clock-'+i);
 submit(choice);captainAction('next');captainAction('next');`);
 assert.equal(run("!p.greyfinTrace.signed&&ui.innerHTML.includes('captain:clock-')"),true);
 run("let voices=0;AudioDeck.speak=()=>voices++;submit((choice+1)%3)");
 assert.equal(run("p.greyfinTrace.missed&&!p.greyfinTrace.signed&&captainClockCard().includes('only seconds')"),true);
 run("submit(choice);submit(choice)");
 assert.equal(run("!voices&&p.log.filter(l=>l.includes('signed my patrol')).length===1&&patrolClockLog().includes('Strider signed')"),true);
 run("reload();captainAction('open')");
 assert.equal(run("ui.innerHTML.includes('today’s date')&&!ui.innerHTML.includes('captain:clock-')"),true);
 run("p.mission=null;p.chapter=3;p.rank=7;p.system='New York';p.port='Manhattan';spawnLocal();startMission('story',3)");
 assert.equal(run("ui.innerHTML.includes('Strider signed it yesterday')"),true);
 run("departureAction('next')");
 assert.equal(run("ui.innerHTML.includes('Lost with all hands')&&!ui.innerHTML.includes('timing-strip')"),true);
});

test('the first shot frames the full formation on a phone and keeps the lead in view across the cuts',()=>{
 const run=returnFlight();
 run(`flyToPatrol();Object.assign(renderer.canvas,{clientWidth:390,clientHeight:844});
 const framed=(all)=>{
   const cam=returnCamera(renderer.cam),[right,up,forward]=cam.basis,h=Math.tan(cam.fov/2);
   return returnFighters().slice(0,all?3:1).every(e=>{
    const d=V.sub(e.pos,cam.eye),height=V.dot(d,forward)*h;
    return Math.abs(V.dot(d,right))+e.r<=height*390/844&&Math.abs(V.dot(d,up))+e.r<=height;
   });
 };`);
 assert.equal(run("framed(true)"),true);
 assert.equal(run("tick(42);!s.repeated&&framed(false)"),true);
 assert.equal(run("tick(68);s.repeated&&framed(false)"),true);
});

test('the lab reply follows a recorded question on both freight paths',()=>{
 for(const statement of ['read','listen']){
  const run=returnFlight();
  run(`p.passageStatement='${statement}';flyToPatrol();tick(190);finish();
   flight.pos=V.add(returnPorts().moon.pos,[0,7000,0]);tick();`);
  const calls=Array.from(run("s.calls"));
  const i=calls.indexOf('link');
  assert.ok(i>0);
  assert.equal(calls[i-1],statement==='read'?'manifest':'copy');
  assert.equal(run("returnCalls[s.calls[s.calls.indexOf('link')-1]][1].endsWith('Who else got a copy?')"),true);
  assert.ok(run("VoiceBank.clips[VoiceBank.key(returnCalls.copy[1],returnCalls.copy[0])]"));
 }
});

test('R responds to the close patrol fighter while N keeps the fighter chasing Kade',()=>{
 const run=returnFlight();
 run(`flyToPatrol();tick(500);
 const [first,wing,close]=returnFighters();
 hurt(first,1e5,1e5,'kinetic',false);tick();
 wing.pos=V.add(flight.pos,[0,0,3200]);close.pos=V.add(flight.pos,[0,0,290]);
 objectiveId=focusId=wing.id;findTarget(true);`);
 assert.equal(run('s.phase'),'combat');
 assert.equal(run('target().name'),run('close.name'));
 assert.ok(run('missionTarget();target()===wing'));
});
