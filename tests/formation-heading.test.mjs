import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function encounter(){
 const run=game();
 run(`spawnClock=1e8;world=[];
 const lead=add('traffic','Wing leader',[0,0,0],{r:12,model:0,faction:'Zoners',yaw:0,pitch:0,roll:.35,vel:[0,0,65]});
 // Prescribe a level, constant-speed pass. Keep the pilot's actual helm,
 // propulsion, collision and input code throughout the encounter.
 updateLocalWorld=()=>{};
 const f=flight;Object.assign(f,{pos:[0,0,450],vel:[0,0,0],speed:0,yaw:Math.PI,pitch:0,roll:0,controlBank:0,direction:V.basis(Math.PI)});
 const gap=()=>dist(f.pos,lead.pos),axes=()=>V.basis(lead.yaw,lead.pitch,lead.roll);
 let nearestPass=Infinity;focusId=lead.id;
 function fly(seconds){
  for(let i=0;i<seconds*20;i++){
   updateFlight(.05);lead.pos=V.add(lead.pos,V.mul(lead.vel,.05));
   nearestPass=Math.min(nearestPass,gap());
  }
 }`);
 return run;
}

for(const [key,mode] of [['F2','goto'],['F4','formation']]){
 test(key+' joins an oncoming friendly ship clear of its hull and matches its heading through a stop',()=>{
  const run=encounter();
  if(key==='F2')assert.equal(run('approachLabel(lead)'),'Follow');
  run(`keyFlight('${key}',{});fly(12)`);
  if(key==='F2')assert.ok(run("flightDriveStatus().includes('FOLLOW')&&approachLabel(lead)==='Release'"));
  assert.ok(run('f.director.id===lead.id&&dist(f.director.point,lead.pos)>25'));
  assert.ok(run("nearestPass>vesselReach(lead)+pilotModelRadius()+8"));
  assert.ok(run(`f.auto===lead.id&&f.autoMode==='${mode}'&&dist(f.vel,lead.vel)<1`));
  assert.ok(run('V.dot(V.sub(f.pos,lead.pos),axes()[2]) < -50&&V.dot(f.direction[2],axes()[2])>.999'));
  run('lead.vel=[0,0,0];fly(7)');
  assert.ok(run('f.speed<1&&gap()>50&&V.dot(f.direction[1],axes()[1])>.999'));
  run(`keyFlight('${key}',{})`);
  assert.ok(run('f.auto==null'));
 });
}

for(const key of ['F2','F4']){
 test(key+' keeps a cruising escort in range around a rock obstructing only the wing seat',()=>{
  const run=encounter();
  run(`lead.roll=0;lead.vel=[0,0,565];lead.cruise=true;
   Object.assign(f,{pos:[-34,0,-100],yaw:0,direction:V.basis(),vel:[0,0,565],speed:565,cruise:true});
   const rock=add('rock','Stone',[-55,0,900],{r:32,scale:32,model:0,yaw:0,pitch:0,roll:0,spin:0});
   keyFlight('${key}',{});
   const kept=f.cruise;
   let held=false,margin=Infinity,maxGap=0;
   for(let i=0;i<40*20;i++){
    fly(.05);
    held||=!!holdingCruiseCharge(f)&&!f.cruise;
    margin=Math.min(margin,dist(f.pos,rock.pos)-rock.r);
    maxGap=Math.max(maxGap,gap());
   }`);
  assert.ok(run('kept&&held&&margin>pilotModelRadius()+8'));
  assert.ok(run('f.auto===lead.id&&f.cruise&&maxGap<3000&&gap()<100'));
  assert.ok(run('dist(f.vel,lead.vel)<1&&V.dot(f.direction[2],axes()[2])>.999'));
 });
}

test('F2 can hold a cruising leader inside 680 m and still releases on a normal stationary Go To',()=>{
 const run=encounter();
 run(`Object.assign(f,{pos:[-35,0,-120],yaw:0,direction:V.basis(),vel:[0,0,565],speed:565});
 lead.vel=[0,0,565];keyFlight('F2',{});f.cruise=true;fly(5)`);
 assert.ok(run('f.cruise&&f.speed>550&&gap()<100&&f.auto===lead.id'));
 run("keyFlight('F2',{});lead.vel=[0,0,0];f.vel=[0,0,0];f.speed=0;keyFlight('F2',{});fly(2)");
 assert.ok(run("f.auto==null&&f.speed<1"));
});

test('a delivery slot matches a stopped hull’s pitch, heading and bank without chasing the seat',()=>{
 const run=encounter();
 run(`Object.assign(lead,{boardHauler:true,yaw:.7,pitch:.2,roll:-.5,vel:[0,0,0]});
 const seat=mountToWorld([-36,0,-54],lead.pos,V.basis(.7,.2),1);
 f.pos=V.add(seat,[0,0,.4]);keyFlight('F4',{});fly(11)`);
 assert.ok(run('dist(f.pos,seat)<1&&f.direction.every((axis,i)=>V.dot(axis,axes()[i])>.999)'));
});

test('lane capture goes around the lead and turns along one continuous arc through the yaw seam',()=>{
 const run=game();
 run(`world=[];const entry=add('lane','Entry',[0,0,0],{r:42}),exit=add('lane','Exit',[0,0,1800],{r:42});
 entry.mate=exit.id;exit.mate=entry.id;
 const lead=add('traffic','Leader',[0,0,0],{r:15,model:0,faction:'Zoners',yaw:-2.4,pitch:0,vel:[0,0,40]});
 const f=flight;Object.assign(f,{pos:[0,0,75],vel:[0,0,40],yaw:1.2,pitch:0,roll:0,direction:V.basis(1.2),auto:lead.id,autoMode:'formation'});
 let gap=Infinity,turn=1;startNpcLane(lead,entry);
 for(let i=0;i<600&&transit;i++){
  const forward=f.direction[2];updateFlight(1/120);
  turn=Math.min(turn,V.dot(forward,f.direction[2]));gap=Math.min(gap,dist(f.pos,lead.pos));
 }`);
 assert.ok(run('turn>.998&&gap>vesselReach(lead)+pilotModelRadius()'));
 assert.ok(run("!transit&&f.auto===lead.id&&f.autoMode==='formation'&&dist(f.vel,lead.vel)<.01"));
 assert.ok(run("V.dot(f.direction[2],V.basis(lead.yaw,lead.pitch)[2])>.999"));
});

test('an F4 lane join after a vertical loop takes the short turn and clears a long transport',()=>{
 const run=game();
 run(`world=[];const entry=add('lane','Entry',[0,0,0],{r:42}),exit=add('lane','Exit',[0,0,1800],{r:42});
 entry.mate=exit.id;exit.mate=entry.id;
 const lead=add('traffic','Freight',[0,0,0],{r:42,model:0,faction:'Zoners',yaw:0,pitch:0,vel:[0,0,40]});
 // Just over the top of the loop. Heading and roll have both wrapped by pi,
 // but only the pitch needs to change to look down the lane.
 const f=flight,angle=Math.PI/2+.02,attitude=[Math.PI,Math.PI-angle,Math.PI];
 Object.assign(f,{pos:[0,0,147],vel:[0,0,40],yaw:attitude[0],pitch:attitude[1],roll:attitude[2],direction:V.basis(...attitude)});
 focusId=lead.id;keyFlight('F4',{});startNpcLane(lead,entry);
 const coupled=transit?.formation===lead.id;
 let turn=0,gap=Infinity;
 for(let i=0;i<600&&transit;i++){
  const nose=f.direction[2],before=V.sub(f.pos,lead.pos);updateFlight(1/120);
  turn+=Math.acos(clamp(V.dot(nose,f.direction[2]),-1,1));
  gap=Math.min(gap,segmentGap(before,V.sub(f.pos,lead.pos),[0,0,0]));
 }`);
 assert.ok(run('coupled&&!transit&&f.auto===lead.id'));
 assert.ok(run('Math.abs(turn-angle)<.001'),run('turn'));
 assert.ok(run('gap>vesselReach(lead)+pilotModelRadius()'),run('gap'));
 assert.ok(run('f.direction[2][2]>.999&&dist(f.vel,lead.vel)<.01'));
});

test('a pair chasing the same escaping fighter keeps separate lines of approach',()=>{
 const run=game();
 run(`world=[];
 const pair=[0,1].map(i=>add('traffic','Watch '+i,[-56*i,12*i,-76*i],{
  model:0,scale:2.8,r:6,saffronPatrol:'test',patrolGroup:3,patrolPlace:i,faction:'Bretonia Police',slow:0
 }));
 const speed=npcFlightHull(pair[0]).speed;
 const point=[0,0,560];let gap=Infinity;
 for(let n=0;n<800;n++){
  point[2]+=speed*.9*.05;
  for(const e of pair)flyCombatPass(e,point,.05,e.id);
  gap=Math.min(gap,dist(pair[0].pos,pair[1].pos));
 }`);
 assert.ok(run('gap>35&&pair.every(e=>dist(e.pos,point)<450)&&pair[1].pos[0]<-30'));
});
