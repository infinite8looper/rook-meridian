import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function prisonFlight(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',port:null,prisonSurvey:1});
 const prisonWing=Object.fromEntries(['strider','tender','kade','ward','selvedge0','cruiserEscort0'].map(role=>[role,{}]));
 p.mission={source:'story',index:10,step:6,system:p.system,rescueRevision:1,prisonWing};spawnLocal();enterFlight();
 let s=expeditionState(),r=s.prisonArrival;
 const port=()=>laneRoutePort('Prison Station Mitchell'),radioTick=()=>{updateRadio(.1);updateRescueFlight(.1)};
 const until=cond=>{for(let i=0;i<2800&&!cond();i++)radioTick();if(!cond())throw Error(JSON.stringify([s.phase,r.clock,r.calls,r.heard,r.recall]))};
 const park=range=>{flight.pos=V.add(port().pos,[0,0,range]);flight.vel=[0,0,0];flight.speed=flight.throttle=0};
 const sample=()=>updatePrisonRecall(s,port());
 const deadline=()=>{r.clock=r.recall.due;sample()};
 const reopen=()=>{save();doAction('slot:classic');s=expeditionState();r=s.prisonArrival};
 const join=role=>{focusId=expeditionShip(role).id;keyFlight('F4',{})};park(9000);`);
 return run;
}

test('Kade takes the inner marker while Go To finishes facing the visitors’ doors',()=>{
 const run=prisonFlight();
 run(`const station=port(),b=berthFrame(station),kade=expeditionShip('kade');
 s.phase='arrival';r.reached=1;r.clock=15;
 kade.pos=V.add(b.exit,[45,0,300]);
 for(let i=0;i<80;i++)movePrisonEscort(kade,s,.1);
 flight.pos=V.add(b.exit,[0,0,10]);flight.vel=[0,0,0];flight.throttle=flight.speed=0;
 flight.yaw=Math.PI;flight.pitch=flight.roll=0;flight.direction=V.basis(Math.PI);
 flight.auto=station.id;flight.autoMode='goto';
 for(let i=0;i<80&&flight.auto;i++)updateFlight(.05);`);
 assert.ok(run('dist(kade.pos,b.exit)>50&&dist(kade.pos,b.mouth)<55'));
 assert.ok(run('V.dot(V.basis(kade.yaw,kade.pitch)[2],b.axis)<-.999'));
 assert.ok(run('!flight.auto&&dist(flight.pos,b.exit)<24&&V.dot(V.unit(V.sub(b.mouth,flight.pos)),flight.direction[2])>.99'));
});

test('Kade’s course recall follows Strider’s completed call, checks both strict limits, and stops when Greyfin reaches the prison',()=>{
 const run=prisonFlight();
 run(`until(()=>radio?.flightOrder==='wardList');const waiting=!r.recall;
 until(()=>r.orderedAt!=null);const course=r.recall.reason===24180;
 delete r.recall;park(4000);sample();const edge=r.recall.due==null;
 park(4900.01);sample();r.recall.heard=['old','old'];park(4000.01);deadline();
 const progress=!r.recall.heard.length&&r.recall.due==null;
 sample();r.recall.heard=['old'];park(4000);deadline();const inside=!r.recall.heard.length&&r.recall.due==null;
 park(9000);sample();join('kade');deadline();const joined=!r.recall.calls.length;
 reopen();const helm=flight.autoMode==='formation'&&getE(flight.auto)?.expeditionRole==='kade';
 join('ward');deadline();const separate=r.recall.calls[0]==='prisonCourseRecall';
 expeditionShip('strider').pos=V.add(port().pos,[0,0,6000]);radioTick();const stillActive=r.recall.reason===24180;
 expeditionShip('strider').pos=V.add(port().pos,[0,0,5999]);radioTick();const canceled=!r.recall;
 until(()=>radio?.flightOrder==='port');const notYet=!r.recall;
 until(()=>r.heard.includes('port'));const dock=r.recall.reason===24182&&!r.recall.heard.length;`);
 assert.ok(run('waiting&&course&&edge&&progress&&inside&&joined&&helm&&separate&&stillActive&&canceled&&notYet&&dock'));
});

test('Ward uses the prison datum and exempts real formation, docking and a held berth request',()=>{
 const run=prisonFlight();
 run(`r.heard=['wardAir','wardList','port'];Object.assign(r,{reached:2,departed:1,orderedAt:1});s.phase='arrival';
 park(1);sample();const edge=r.recall.reason===24182&&r.recall.due==null;
 park(1.01);sample();const armed=r.recall.due===r.clock+20;
 park(8500);join('ward');deadline();const wing=!r.recall.calls.length;reopen();deadline();
 const wingAfter=!r.recall.calls.length&&getE(flight.auto)?.expeditionRole==='ward';
 focusId=port().id;keyFlight('F3',{});deadline();const approach=flight.autoMode==='dock'&&!r.recall.calls.length;
 park(port().r+50);maneuver('dock',port());deadline();const queued=r.waiting&&!r.recall.calls.length&&currentManeuver()==='dock';
 keyFlight('Escape',{});const canceled=mode==='flight'&&currentManeuver()==='manual'&&!r.waiting;
 reopen();park(8500);sample();deadline();const speaking=r.recall.calls[0]==='prisonDockRecall'&&radio.speaker==='Ward';
 `);
 for(const condition of ['edge','armed','wing','wingAfter','approach','queued','canceled','speaking'])assert.ok(run(condition),condition);
});

test('old Alaska pilots preserve actual progress for Retry, resume a spoken warning, and only fail after the fourth completion',()=>{
 const run=prisonFlight();
 run(`r.heard=['wardAir','wardList'];r.departed=1;r.orderedAt=1;r.clock=30;s.phase='approach';
 p.credits=47013;const fix=flight.pos.slice();sample();const first=r.recall.due;reopen();
 const legacy=r.recall.due===first&&s.frostlineCheckpoint.system==='Alaska';
 let speaking=false,offset=null;AudioDeck.isSpeaking=()=>speaking;
 AudioDeck.speak=(line,actor,at)=>{speaking=true;offset=at};AudioDeck.stopVoice=()=>{speaking=false};
 AudioDeck.recordedTime=()=>.75;
 for(let i=0;i<3;i++){deadline();speaking=false;sample()}
 deadline();const during=r.recall.heard.length===3&&mode==='flight'&&radio.speaker==='Kade';
 reopen();sample();const resumed=offset===.75&&radio.orderVoiced&&mode==='flight';
 speaking=false;sample();const fail=r.recallFailed===24180&&mode==='dead'&&ui.innerHTML.includes('Retry the prison approach');
 doAction('slot:classic');const persisted=mode==='dead'&&ui.innerHTML.includes(frostlineRecallFailure[24180]);
 doAction('respawn');const fresh=expeditionState().prisonArrival;
 const retry=mode==='flight'&&p.system==='Alaska'&&p.credits===47013&&dist(flight.pos,fix)<.001&&!fresh.recallFailed&&!fresh.recall;
 `);
 assert.ok(run('legacy&&during&&resumed&&fail&&persisted&&retry'));
});

test('the real gate crossing carries the prior rendezvous retry into Alaska through ordinary Continue and Ward’s failure',()=>{
 const {run}=game();run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,zone21Survey:1,hearthSurvey:1,vigilSurvey:1});
 p.mission={source:'story',index:10,step:5,n:0,system:p.system,ferryOrigin:'Texas',foldCrossed:true,rescueRevision:1};
 spawnLocal();enterFlight();let s=expeditionState(),r=s.vigilArray;
 Object.assign(r,{clock:150,deployed:8,watchArrived:10,departed:150});
 s.lost=['dish',...Array.from({length:6},(_,i)=>'screen'+i)];rescuePhase('muster');r.heard.push('fence');
 const lead=expeditionShip('strider');expeditionShip('kade').pos=V.add(lead.pos,[2499,0,0]);updateFrostlineMuster(s,0);
 const mark=s.frostlineCheckpoint.loc.pos.slice();r.heard.push('codes','accepted');r.unlockedAt=r.clock-1;rescuePhase('open');
 const gate=rescueGate();flight.pos=V.add(gate.pos,V.mul(V.basis(gate.yaw,gate.pitch,gate.roll)[2],-gate.scale*.9));
 focusId=gate.id;keyFlight('F3',{});const accepted=transit?.e===gate;
 for(let i=0;i<500&&p.system!=='Alaska';i++)updateFlight(.1);
 save();doAction('slot:classic');s=expeditionState();r=s.prisonArrival;
 const crossing=p.system==='Alaska'&&s.frostlineCheckpoint?.system==='New York';
 r.departed=1;r.orderedAt=1;r.reached=2;r.heard=['wardAir','wardList','port'];s.phase='berth';
 const prison=laneRoutePort('Prison Station Mitchell');flight.pos=V.add(prison.pos,[0,0,5000]);manualFlight();radio=null;
 updatePrisonRecall(s,prison);for(let i=0;i<4;i++){r.clock=r.recall.due;updatePrisonRecall(s,prison);radio.time=0;updatePrisonRecall(s,prison)}
 const lost=mode==='dead'&&r.recallFailed===24182&&ui.innerHTML.includes('Retry from the cruiser rendezvous');
 doAction('slot:classic');const persisted=mode==='dead'&&ui.innerHTML.includes(frostlineRecallFailure[24182]);
 doAction('respawn');const retry=p.system==='New York'&&p.mission.step===5&&expeditionState().vigilArray.gateWatch&&dist(flight.pos,mark)<.01;
 `);
 assert.ok(run('accepted&&crossing&&lost&&persisted&&retry'));
});

test('real F3 berthing cancels Ward’s unfinished warning and the station Continue retains the rescue objective',()=>{
 const run=prisonFlight();
 run(`s.phase='berth';Object.assign(r,{departed:1,orderedAt:2,reached:4,heard:['wardAir','wardList','port']});
 expeditionShip('kade').docked=true;p.mission.n=0;sample();deadline();
 const message=radio?.orderBook===r.recall&&radio.speaker==='Ward';
 flight.pos=berthFrame(port()).exit.slice();focusId=port().id;keyFlight('F3',{});
 const docking=mode==='approach'&&flight.sequence?.kind==='dock';
 if(docking)finishApproach();
 const landed=p.port==='Prison Station Mitchell'&&p.mission.step===7&&!r.recall&&radio?.flightOrder!=='prisonDockRecall';
 doAction('slot:classic');const saved=mode==='station'&&p.port==='Prison Station Mitchell'&&p.mission.step===7;`);
 for(const condition of ['message','docking','landed','saved'])assert.ok(run(condition),condition);
});

test('a pre-survey compact mission reopens on its own prison layout and keeps its legacy objectives',()=>{
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',port:null});
 p.mission={source:'story',index:10,step:6,n:0,system:p.system,rescueRevision:1};
 spawnLocal();enterFlight();save();doAction('slot:classic');const oldLayout=laneRoutePort('Prison Station Mitchell').pos.slice();
 for(let i=0;i<220;i++){updateRadio(.1);updateRescueFlight(.1)}
 `);
 assert.equal(run("p.system==='Alaska'&&p.mission.step===6&&!expeditionState().prisonArrival&&!expeditionState().frostlineCheckpoint&&dist(oldLayout,frostlinePrisonFix)>1000"),true);
});
