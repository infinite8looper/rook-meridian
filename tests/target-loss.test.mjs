import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function flight(){
 const {run}=game();
 run(`world=[];hazardZones=[];flight.pos=[0,0,0];updateEnvironment(0);
  const contact=(kind,name,d,extras={})=>add(kind,name,[0,0,d],{r:8,model:0,scale:2,health:20,maxHealth:20,shield:0,...extras});
  const kill=(e,credited=false)=>hurt(e,1e5,1e5,'laser',credited);
  const enemy=(name,d)=>contact('enemy',name,d);
  const victim=enemy('Target',200),escort=contact('escort','Wing',90);
  flight.auto=escort.id;flight.autoMode='formation';focusId=victim.id;`);
 return run;
}

test('destroying the active target picks a sensed hostile of any ship class and preserves the flight order',()=>{
 const run=flight();
 run(`const missed=enemy('Outside',2600);const hidden=enemy('Cloaked',40);hidden.cloak=1;
  const pilot=enemy('Docked',50);pilot.docked=true;
  const far=enemy('Second',500),near=contact('traffic','Angry trader',300,{retaliating:true});
  objectiveId=escort.id;kill(victim);const first=target();kill(near,true);const second=target();kill(far);`);
 assert.ok(run('first===near&&second===far&&focusId===null&&obj()===escort&&flight.auto===escort.id'));
});

test('a static hostile platform joins the automatic list only when the mission marks it',()=>{
 const run=flight();
 run(`const post=contact('enemy','Guard platform',70,{structure:true}),patrol=enemy('Patrol',400);
  kill(victim);const first=target();objectiveId=post.id;kill(patrol);`);
 assert.ok(run('first===patrol&&target()===post'));
});

test('local interference at a hostile receiver removes it from the automatic candidates',()=>{
 const run=flight();
 run(`const noisy=enemy('Inside the jamming field',800),clear=enemy('Clear signal',1100);
  hazardZones=[{name:'Receiver noise',kind:'sensor interference',pos:noisy.pos.slice(),r:90,loss:.8}];
  updateEnvironment(0);kill(victim);`);
 assert.ok(run('!sensorVisible(noisy)&&target()===clear'));
});

test('a lethal first shot at a selected neutral does not select a combat target',()=>{
 const run=flight();
 run(`const trader=contact('traffic','Trader',180,{faction:'Zoners'});focusId=trader.id;kill(trader,true)`);
 assert.ok(run('trader.dead&&!target()&&!victim.dead'));
});

test('a marked hostile takes priority and a friendly, fully cloaked, or docked marker cannot win',()=>{
 const run=flight();
 run(`const near=enemy('Near',250),marked=enemy('Marked',700);objectiveId=marked.id;kill(victim);const first=target();
  focusId=near.id;keyFlight('KeyR',{});const manual=target();marked.cloak=1;keyFlight('KeyR',{});kill(near);const blank=focusId===null;
  const spare=enemy('Spare',400),last=enemy('Last',100);focusId=last.id;marked.cloak=0;marked.docked=true;kill(last);`);
 assert.ok(run('first===marked&&manual===marked&&blank&&target()===spare'));
});

test('losing another mission enemy preserves a manual selection and a deliberately cleared display',()=>{
 const run=flight();
 run(`p.mission={source:'job',system:p.system,step:0,n:0,def:{steps:[{kind:'kill',count:5}]}};
  const fix=contact('wreck','Charted wreck',7900);rememberLocation(fix);environment.sensorRange=600;
  const a=enemy('Patrol one',115),b=enemy('Patrol two',160),c=enemy('Patrol three',230);
  for(const q of [a,b,c])q.mission=true;
  focusId=fix.id;objectiveId=a.id;kill(a);const manual=target();const first=obj();
  keyFlight('Delete',{});kill(b);`);
 assert.ok(run('manual===fix&&!sensorVisible(fix)&&first===b&&focusId===null&&obj()===c&&p.mission.n===2'));
});

test('a capture contract selects the ejected pilot over live escorts and rebinds the pod on reload',()=>{
 const {run}=game();
 run(`p.mission={source:'job',system:p.system,employer:'Liberty Police, Inc.',step:0,n:0,def:{
  title:'Warrant',system:p.system,reward:2500,targetFaction:'Liberty Rogues',
  steps:[{kind:'capture',timeLimit:150,text:'Warrant target'},{kind:'dock',targetName:'Return port',text:'Return for payment'}]}};
  buildStage(false);const leader=world.find(e=>e.contractTarget);focusId=leader.id;leader.shield=0;hurt(leader,1e5);
  const assigned=target(),before=assigned?.prisoner&&target()===obj()&&world.some(e=>e.contractGuard&&!e.dead);
  save();startPilot('free');`);
 assert.ok(run('before&&target()?.prisoner&&target()===obj()&&target()!==assigned'));
});

test('a mission loss that returns early hands off to a live marked city contact and persists the chosen role',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
  source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
  spawnLocal();enterFlight();const state=()=>expeditionState().innerFlight;
  updateSphereFlight(2);state().heard.push('innerBearing');updateSphereFlight(.1);
  flight.pos=V.add(innerCity,[0,8500,0]);updateSphereFlight(.1);updateSphereFlight(60);
  const ward=expeditionShip('ward');focusId=ward.id;keyFlight('F4',{});
  const lost=expeditionShip('cityGun0');focusId=lost.id;
  const live=expeditionShips().filter(innerSupplyMarked),expected=nearest(live).expeditionRole;
  const close=expeditionShip('cityGun1');close.pos=V.add(flight.pos,[0,0,30]);
  hurt(lost,1e6);const initial=target()?.expeditionRole;
  startPilot('classic');updateFlight(.01);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([live.length,initial,target()?.expeditionRole,!expeditionShip(lost.expeditionRole)])')),[5,run('expected'),run('expected'),true]);
 assert.ok(run("flight.auto===expeditionShip('ward').id&&flight.autoMode==='formation'"));
 run("keyFlight('Delete',{});save();startPilot('classic');updateFlight(.01)");
 assert.ok(run("!target()&&flight.auto===expeditionShip('ward').id"));
});
