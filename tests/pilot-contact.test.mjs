import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

function pilot(){
 const run=game();
 run(`world=[];
 const pass=(e,mesh,start,length)=>{
  world=[e];
  const axes=V.basis(e.yaw,e.pitch,e.roll);
  const from=mountToWorld(start,e.pos,axes,1),to=V.add(from,V.mul(axes[2],length));
  Object.assign(flight,{direction:axes,pos:to,vel:V.mul(axes[2],565)});
  const surface=fittedPilotSweep(from,to).mesh(mesh,e.pos,axes,e.scale);
  const blocked=sweepFlightSolids(from,to,0,{craft:flight,radius:16});
  sweepFlightSolids(from,to,length/565);
  return {blocked,contact:surface?.distance,moved:dist(from,flight.pos)};
 };`);
 return run;
}

function impact({blocked,contact,moved}){
 assert.ok(contact>.5,'the ship starts clear of the measured surface');
 assert.ok(blocked,'the prospective sweep sees the same surface as the fitted ship');
 assert.ok(moved<=contact&&moved>=contact-.51,`expected contact at ${contact} m, stopped at ${moved} m`);
}

test('a cruise step hits a registry wreck before and after salvage, but clears its empty flank',()=>{
 const run=pilot();
 run(`p.system='New York';spawnWrecks();
 const wreck=world.find(e=>e.name==='Flintlock'),hull=shipMesh(wreck.model);`);
 impact(run('pass(wreck,hull,[5,0,-14],28)'));
 impact(run('wreck.salvaged=true;pass(wreck,hull,[5,0,-14],28)'));
 const clear=run('pass(wreck,hull,[10,0,-14],28)');
 assert.ok(!clear.blocked&&clear.contact==null&&Math.abs(clear.moved-28)<1e-6);
});

test('a courier ring stops a wing on the rim and leaves the actual bore open',()=>{
 const run=pilot();
 run(`const ring=add('ring','Courier',[0,0,0],{r:32,scale:18,courierGate:true,seq:0});`);
 impact(run('pass(ring,Models.gate(),[30,0,-14],28)'));
 const clear=run('pass(ring,Models.gate(),[28,0,-14],28)');
 assert.ok(!clear.blocked&&clear.contact==null&&clear.moved===28);
});

test('a Meridian Lens signal exposes its rotated derelict hull to the pilot',()=>{
 const run=pilot();
 run(`p.system='New York';spawnArtifacts();
 const site=world.find(e=>e.artifact&&e.name.includes('Meridian Lens'));`);
 impact(run('pass(site,shipMesh(site.model),[0,0,-19],28)'));
});

test('manual cruise and Go To both resolve a late rim strike during a single flight tick',()=>{
 const run=pilot();
 run(`const fly=(x,automatic)=>{
  world=[];flight=newFlight();p.shield=90;
  add('ring','Courier',[0,0,0],{r:32,scale:18,courierGate:true,seq:0});
  const mark=add('waypoint','Ahead',[x,0,1700],{r:1});
  Object.assign(flight,{pos:[x,0,-14],vel:[0,0,565],speed:565,throttle:1,cruise:true});
  if(automatic)maneuver('goto',mark);
  updateFlight(.05);
  return {z:flight.pos[2],shield:p.shield};
 };`);
 for(const automatic of [false,true]){
  const rim=run(`fly(30,${automatic})`),clear=run(`fly(28,${automatic})`);
  assert.ok(rim.z<0&&rim.shield<90);
  assert.ok(clear.z>0&&clear.shield===90);
 }
});

test('short steps against the outer arm of a Choir gate are not culled as distant',()=>{
 const run=pilot();
 run(`const gate=add('gate','Choir',[0,0,0],{scale:84,r:258,choirGate:true});`);
 impact(run('pass(gate,Models.choirGate(),[-239,80,-37],3)'));
});

test('the planetary approach clears the east train berth across Continue and respects an existing final approach',()=>{
 const run=game(true);
 run(`p=newPilot('free');p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const ring=()=>berthFrame(laneRoutePort('Schutz'));
 const berth=claimFreightFrame(laneRoutePort('Solarius Station'),0,createClaimTrain(diamondRun,0,0,[2100,100,0],true,false,true));
 const first=ring().mouth.slice();
 const clear=Math.min(segmentGap(berth.inside,berth.exit,first),segmentGap(berth.inside,berth.exit,ring().exit));
 flight.pos=ring().exit.slice();save();
 const record=JSON.stringify(p);readStore=()=>JSON.parse(record);startPilot('free');
 const restored=dist(ring().mouth,first)<.01&&dist(flight.pos,ring().exit)<.01;
 const legacy=JSON.parse(record);delete legacy.furnaceEastClear;
 readStore=()=>JSON.parse(JSON.stringify(legacy));startPilot('free');
 const old=ring().mouth.slice();
 spawnLocal(false);`);
 assert.ok(run('clear>450&&restored'));
 assert.ok(run('dist(old,first)>500&&dist(ring().mouth,first)<.01'));
});
