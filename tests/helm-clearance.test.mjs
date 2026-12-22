import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function space(){
 const run=game();
 run(`world=[];spawnClock=1e6;hazardZones=[];mode='flight';
 Object.assign(flight,{pos:[0,0,0],vel:[0,0,0],yaw:0,pitch:0,roll:0,speed:0,throttle:0,controlBank:0,cruise:false,direction:V.basis()});
 const tick=(dt=.05)=>{simTime+=dt;updateFlight(dt)};`);
 return run;
}

test('Go To clears the neighbours of a blocking rock and returns to the same fix',()=>{
 for(const [speed,rocks] of [
  [565,[[0,0,600,75],[105,0,575,73]]],
  [200,[[0,0,460,80],[100,0,485,95],[-115,0,420,76]]],
  [470,[[10,0,500,80],[-76,0,715,100],[112,0,960,135]]]
 ]){
  const run=space();
  run(`const rocks=${JSON.stringify(rocks)}.map(([x,y,z,r])=>add('rock','Stone',[x,y,z],{r,scale:r,model:0}));
   const fix=add('waypoint','Beacon',[0,0,1800],{r:6});
   maneuver('goto',fix);flight.vel=[0,0,${speed}];flight.speed=${speed};flight.cruise=${speed>420};
   let gap=Infinity;
   for(let n=0;n<600&&flight.auto!=null;n++){
    tick();
    for(const e of rocks)gap=Math.min(gap,dist(flight.pos,e.pos)-e.r);
   }`);
  assert.ok(run('gap>pilotModelRadius()&&flight.lastHit<0'),String(speed));
  assert.ok(run('!flight.auto&&dist(fix.pos,flight.pos)<85'));
 }
});

test('lateral and far-side arrivals settle facing the tilted berth before releasing the helm',()=>{
 for(const [side,depth] of [[-230,50],[64,50],[330,50],[0,-580],[65,-580]]){
  const run=space();
  run(`const port=add('station','Cove',[0,0,0],{r:68,scale:55,yaw:.81,pitch:.13,roll:.28}),b=berthFrame(port);
   flight.pos=mountToWorld([${side},20,${depth}],b.exit,b.basis,1);
   maneuver('goto',port);
   for(let n=0;n<420&&flight.auto;n++)tick();`);
  assert.ok(run('!flight.auto&&flight.lastHit<0&&flight.speed<8&&dist(flight.pos,b.exit)<6'));
  assert.ok(run('V.dot(flight.direction[2],b.axis)<-.999&&V.dot(flight.direction[1],b.basis[1])>.99'));
 }
});

test('a wingmate trims across an offset and holds the same heading through a stop',()=>{
 const run=space();
 run(`const leader=add('traffic','Lead',[36,0,54],{r:6,model:0,faction:'Zoners',yaw:0,pitch:0,roll:0});
  maneuver('formation',leader);flight.pos=[19,-7,0];
  let z=54,worst=1,miss=0;
  for(let n=0;n<300;n++){
   // Provide an independent leader trajectory. Let the pilot fly it.
   const speed=n<160?65:0;
   Object.assign(leader,{pos:[36,0,z],vel:[0,0,speed],yaw:0,pitch:0,roll:0});
   tick();z+=speed*.05;
   worst=Math.min(worst,flight.direction[2][2]);
   if(n===159)miss=dist(flight.pos,[0,0,z-54]);
  }
  const finalGap=dist(flight.pos,[0,0,z-54]);`);
 assert.ok(run('worst>.98&&miss<3&&finalGap<3&&flight.speed<2&&flight.auto===leader.id'),
  run('JSON.stringify([worst,miss,finalGap,flight.speed,flight.auto])'));
});

test('a banked leader keeps the wing slot and the 900 m tail in its local frame',()=>{
 for(const command of ['formation','trail']){
  const run=space();
  run(`const attitude={yaw:.6,pitch:.25,roll:.52},basis=V.basis(.6,.25,.52);
   const leader=add('traffic','Courier',[0,0,0],{r:6,model:0,faction:'Zoners',...attitude});
   const offset='${command}'==='trail'?[0,0,-900]:[-36,0,-54];
   const slot=mountToWorld(offset,leader.pos,basis,1);
   flight.pos=V.add(slot,[13,-20,-5]);maneuver('${command}',leader);
   for(let n=0;n<220;n++){
    Object.assign(leader,{pos:[0,0,0],vel:[0,0,0],...attitude});
    tick();
   }`);
  assert.ok(run('dist(slot,flight.pos)<1&&flight.speed<1&&V.dot(flight.direction[2],basis[2])>.999&&V.dot(flight.direction[1],basis[1])>.998'),
   command+run('JSON.stringify([dist(slot,flight.pos),flight.speed,V.dot(flight.direction[2],basis[2]),V.dot(flight.direction[1],basis[1])])'));
 }
});

test('the helm holds off a buried seat and rejoins when the leader moves on',()=>{
 const run=space();
 run(`const leader=add('traffic','Lead',[36,0,54],{r:6,model:0,faction:'Zoners'});
  const rock=add('rock','Stone',[0,0,0],{r:33,scale:33,model:0});
  maneuver('formation',leader);flight.pos=[0,0,-480];
  let gap=1e6,wing=1e6;
  function watch(z,speed){
   Object.assign(leader,{pos:[36,0,z+54],vel:[0,0,speed],yaw:0,pitch:0,roll:0});
   tick();
   gap=Math.min(gap,dist(rock.pos,flight.pos)-rock.r);
   wing=Math.min(wing,dist(leader.pos,flight.pos));
  }
  for(let n=0;n<250;n++)watch(0,0);`);
 assert.ok(run('gap>pilotModelRadius()&&wing>30&&flight.speed<1&&flight.direction[2][2]>.99'));
 run('for(let n=0;n<350;n++)watch(Math.min(400,n*2),n<200?40:0)');
 assert.ok(run('gap>pilotModelRadius()&&flight.lastHit<0&&flight.auto===leader.id&&dist(flight.pos,[0,0,400])<1'));
});

test('the helm clears a corner of the docking hood that slips between the five sight lines',()=>{
 const run=space();
 run(`const port=add('station','Cove',[0,0,0],{r:68,scale:55,yaw:0,pitch:0,roll:0}),b=berthFrame(port);
 const fix=add('waypoint','Beacon',[0,0,0],{r:6});
 Object.assign(flight,{yaw:Math.PI/2,direction:V.basis(Math.PI/2,0,0)});
 function cross(y,z){
  flight.pos=[-64,y,b.mouth[2]-z];fix.pos=[480,y,b.mouth[2]-z];
  const straight=fittedPilotSweep(flight.pos,fix.pos,{...flight,pos:fix.pos});
  const contact=straight.mesh(b.mesh(),b.mouth,b.basis,b.scale);
  return [!!contact,!!autopilotObstacle(fix,flight)].join(',');
 }`);
 assert.equal(run('cross(22,22)'),'false,false');
 for(const [y,z] of [[12.5,8.5],[13,8.5],[13.5,8.5],[13,9]])
  assert.equal(run(`cross(${y},${z})`),'true,true');
 run(`maneuver('goto',fix);
 for(let n=0;n<650&&flight.auto;n++)tick();`);
 assert.ok(run('flight.lastHit<0&&!flight.auto&&dist(flight.pos,fix.pos)<85'));
});
