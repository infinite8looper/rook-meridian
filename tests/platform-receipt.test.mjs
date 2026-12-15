import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

function shift(){
 const {run}=game();
 run(`mountViewer=renderPortVista=renderWorld=overlayFlight=resizeOverlay=()=>{};
 p=newPilot('free');
 Object.assign(p,{system:'Colorado',port:'Denver',hullRegistry:1797291731077,regionalBarArrivals:{Denver:2}});
 spawnLocal();
 const act=doAction,bar=()=>act('dock:bar'),talk=()=>act('talkresident:dora');
 const reload=()=>{save();startPilot('free')};
 const ask=()=>act('mailcheck:ask'),choose=i=>{openPage('log');act('mailcheck:'+i);act('back')};
 const posted=()=>residentVisit().regulars.find(q=>q.id==='dora')?.offer?.job;
 stationPage('concourse');bar();talk();
 const job=posted(),before=p.credits;
 function launch(){
  act('residentaccept:dora');
  for(let i=0;mode==='station'&&i<500;i++)updatePortDeparture(.05);
  if(mode==='approach')finishApproach();
 }
 function near(e,d=40){focusId=e.id;flight.pos=V.add(e.pos,[0,0,-d])}
 function readLog(){near(obj());scanTarget()}
 function reach(){near(obj(),1900);updateArrest(.1);near(obj())}
 `);
 assert.ok(run("platformWarrant(job)&&ui.innerHTML.includes('mailcheck:ask')"));
 return run;
}

test('an older verdict without a flight record can lead to a new recovery only after closing',()=>{
 const run=shift();
 run("p.platformHearing={closed:false,issuer:'dora',pilot:'Earlier pilot'};ask()");
 assert.ok(run("!job.platformSlip&&!platformEvidence(job)"));
 run("p.platformHearing.closed=true;p.platformHearing.hull={pos:[0,0,1]};ask()");
 assert.ok(run("!job.platformSlip&&!platformEvidence(job)"));
 run("delete p.platformHearing.hull;ask()");
 assert.ok(run("job.platformSlip&&p.platformHearing.pilot==='Earlier pilot'"));
});

test('a witness answers only at a live platform posting and on neutral terms',()=>{
 const run=shift();
 run("act('residentleave');ask();p.rep['Universal Shipping']=-1;talk();ask()");
 assert.ok(run("!job.platformSlip&&!ui.innerHTML.includes('mailcheck:ask')&&ui.innerHTML.includes('neutral with Universal Shipping')"));
 run("p.rep['Universal Shipping']=0;talk();ask();const slip=job.platformSlip;ask()");
 assert.ok(run("slip===job.platformSlip&&ui.innerHTML.includes(platformLines.ora.check)"));
 run("reload();bar();talk()");
 assert.ok(run("JSON.stringify(posted().platformSlip)===JSON.stringify(slip)&&!p.mission"));
 run("act('dock:market');bar()");
 assert.ok(run("!posted()?.platformSlip&&!platformLog()"));
 assert.ok(run("!platformWarrant({...job,barPatron:{base:'Denver',id:'other'}})&&!platformWarrant({...job,terminalType:'destroy'})"));
});

test('both car and weight matter, for either issuer and every ordering',()=>{
 const run=shift();
 run(`const slots=new Set();
 for(let i=0;i<200;i++){
  const sample={...job,key:'posting'+i,barPatron:{base:'Denver',id:i%2?'pell':'dora'}};
  const s=platformReceipt(sample),rows=platformReports(s);
  slots.add(s.slot);
  if(!platformWarrant(sample)||rows.filter(q=>q.car===s.car).length!==2||
     rows.filter(q=>q.weight===s.weight).length!==2||rows[s.slot].car!==s.car||rows[s.slot].weight!==s.weight||
     !rows.every(q=>/^06:[0-5][0-9]$/.test(q.time)))throw Error('Ambiguous record');
 }`);
 assert.equal(run('slots.size'),3);
 const lines=run("Object.entries(platformLines).flatMap(([id,takes])=>Object.values(takes).map(line=>VoiceBank.key(line,bellowsRoom.byId.get(id).name)))");
 const catalog=JSON.parse(readFileSync('assets/voice-catalog.json','utf8')).filter(q=>q.scene==='return-half');
 assert.deepEqual(catalog.map(q=>q.key).sort(),Array.from(lines).sort());
});

test('a wrong receipt closes just the witness option, even after reloading',()=>{
 const run=shift();
 run("ask();launch();choose(1);scanTarget()");
 assert.ok(run("p.mission.arrest.phase==='lead'&&p.mission.arrest.mailChoice==null"));
 run("readLog();choose('00');choose(3);act('mailcheck:0')");
 assert.ok(run("p.mission.arrest.phase==='travel'&&p.mission.arrest.mailChoice==null"));
 run("const match=p.mission.def.platformSlip.slot;choose(match);choose((match+1)%3);reach();near(obj(),1300);hail()");
 assert.ok(run("platformHailReady()&&sensorAction(obj(),1300)[2]"));
 run("near(obj());hail();reload();choose(match)");
 assert.ok(run("p.mission.arrest.mailDeclined&&!platformHailReady()&&platformLog().includes('another bag')"));
 run("near(obj());obj().shield=0;hurt(obj(),obj().health*.35);updateArrest(.1);hail()");
 assert.ok(run("obj().arrestPod&&!platformLog()&&!p.platformHearing&&radio.speaker==='Lane control'"));
});

test('a correct hail still needs a live pickup, delivery and another port before the verdict',()=>{
 const run=shift();
 run("ask();launch();readLog();choose(p.mission.def.platformSlip.slot);reload();reach()");
 assert.ok(run("platformHailReady()&&sensorAction(obj(),40)[1]==='Send receipt'"));
 run("hail();reload()");
 assert.ok(run("obj().arrestPod&&platformLog().includes('oxygen')&&!p.platformHearing&&p.credits===before"));
 run("near(obj());collect(true);for(let i=0;i<60&&!step().arrestReceipt;i++)updateFlight(.05);reload()");
 assert.ok(run("step().arrestReceipt&&platformLog().includes('Deliver')&&!p.platformHearing"));
 run("dockAt(obj());updateTerminalClosing(4);reload()");
 assert.ok(run("p.credits===before&&!p.platformHearing"));
 run("updateTerminalClosing(2);reload();bar();talk()");
 assert.ok(run("p.credits===before+job.reward&&ui.innerHTML.includes(platformLines.dora.filed)&&platformLog().includes('Visit another port')"));
 run("const land=name=>{enterFlight();dockAt(laneRoutePort(name));bar()};land('Denver');reload()");
 assert.ok(run("!p.platformHearing.closed"));
 run("land('Pueblo Station');reload();land('Denver');talk()");
 assert.ok(run("ui.innerHTML.includes(platformLines.dora.after)&&p.credits===before+job.reward&&platformLog().includes('dismissed')"));
 run("reload();bar()");
 assert.ok(run("platformReply(bellowsRoom.byId.get('ora'))===platformLines.ora.after&&p.log.filter(q=>q.includes('cleared of theft')).length===1"));
});

test('a direct signature keeps the ordinary custody flight',()=>{
 const run=shift();
 run("launch();ask();readLog();choose(0);reach();hail()");
 assert.ok(run("!p.mission.def.platformSlip&&!platformLog()&&!platformHailReady()&&p.mission.arrest.phase==='contact'"));
});
