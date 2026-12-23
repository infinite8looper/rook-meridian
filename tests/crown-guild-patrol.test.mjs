import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function crown(){
 const {run}=game();
 run(`p.system='Omicron Theta';spawnLocal();enterFlight();
  {const inbound=laneRoutePort('hole:Omicron Gamma');flight.pos=inbound.pos.slice();transitStart(inbound)}
  for(let i=0;i<300&&transit;i++)updateFlight(.05);
  if(transit||p.system!=='Omicron Gamma')throw Error('Crown patrol pilot did not reach manual flight');
  const route=currentPatrolRoute('hi02/bounty1');
  const center=i=>V.mix(...route.legs[i],.5),zoneKey=route.key+'/1';
  const wing=()=>world.filter(q=>!q.dead&&q.saffronPatrol===route.key);
  function roll(chance,size=.1,direction=.9){
   const previous=Math.random,draws=[chance,size,direction];
   Math.random=()=>draws.length?draws.shift():.55;
   try{updateSaffronPatrols(90)}finally{Math.random=previous}
  }
  flight.pos=center(0);flight.throttle=0;flight.vel=[0,0,0];`);
 return run;
}

test('the three surveyed cylinders have flat caps, 750 m radii and the retail encounter clock',()=>{
 const run=crown();
 assert.deepEqual(JSON.parse(run('JSON.stringify(route.legs.map(leg=>leg.map(p=>p.map(Math.round))))')),[
  [[-3673,0,-29611],[-11613,0,-27631]], [[-11640,0,-27579],[-3200,0,-19427]], [[-3209,0,-19397],[-3571,0,-29761]]
 ]);
 assert.ok(run(`route.legs.every(([a,b])=>{
  const axis=V.unit(V.sub(b,a)),middle=V.mix(a,b,.5);
  return insideSaffronLeg([a,b],V.add(middle,[0,749.99,0]))&&!insideSaffronLeg([a,b],V.add(middle,[0,750.01,0]))&&
   !insideSaffronLeg([a,b],V.sub(a,V.mul(axis,.1)))&&!insideSaffronLeg([a,b],V.add(b,V.mul(axis,.1)));
 })`));
 run('flight.pos=V.add(center(0),[0,751,0]);roll(0);flight.pos=center(0);updateSaffronPatrols(89);');
 assert.ok(run("wing().length===0&&p.saffronPatrols.wait[zoneKey]===1"));
 run("save();startPilot('free');Math.random=()=>.4;updateSaffronPatrols(1);");
 assert.ok(run('wing().length===0&&p.saffronPatrols.wait[zoneKey]===90'));
 run("roll(.399,.8);");assert.equal(run('wing().length'),3);
 run(`flight.pos=V.mix(...route.legs[0],.15);
  const isolated=route.legs.filter(leg=>insideSaffronLeg(leg,flight.pos)).length===1&&wing().every(e=>dist(e.pos,flight.pos)>3000);
  roll(.01);
  const sameZone=wing().length;flight.pos=center(1);updateSaffronPatrols(41);`);
 assert.ok(run('isolated'));assert.equal(run('sameZone'),3);
 assert.equal(run("p.saffronPatrols.wait[route.key+'/2']"),49);
});

test('two or three Guild Makos arrive under cruise in their original slots and patrol the full triangle in either direction',()=>{
 for(const reverse of [false,true]){
  const run=crown();
  run(`roll(.1,${reverse?.2:.8},${reverse?.2:.8});let members=wing(),lead=members[0],g=U.guns;
   const course=V.basis(lead.yaw,lead.pitch,lead.roll);
   const slots=members.map(e=>{const d=V.sub(e.pos,lead.pos);return course.map(a=>Math.round(V.dot(d,a)))});
   const arrival=members.every(e=>e.cruise&&V.len(e.vel)>500);
   flight.pos=V.add(lead.pos,[0,140,0]);focusId=lead.id;scanShip(lead);
   const report=lead.scanReport;scanShip(members[1]);const escortReport=members[1].scanReport;const turns=[lead.patrolLeg];
   for(let i=0;i<2200&&turns.length<4;i++){
    for(const e of members)flySaffronPatrol(e,.1);
    if(lead.patrolLeg!==turns.at(-1))turns.push(lead.patrolLeg);
   }`);
  assert.ok(run('arrival'));
  const source=[[0,0,0],[-45,0,-14],[45,0,-14]];
  assert.deepEqual(JSON.parse(run('JSON.stringify(slots)')),source.slice(0,reverse?2:3));
  assert.deepEqual(JSON.parse(run('JSON.stringify(turns)')),reverse?[0,2,1,0]:[0,1,2,0]);
  assert.ok(run("members.every(e=>e.faction==='Bounty Hunters Guild'&&U.ships[e.model].registry==='Hammerhead'&&e.maxHealth===811&&e.maxShield===1519&&e.missileStock===0&&e.disruptorStock===5&&e.mineStock===5&&e.cmStock===20)"));
  assert.ok(run("report.weapons.length===7&&report.weapons.slice(0,6).every(w=>g[w.index].registry==='Reaver Mk II')&&g[report.weapons[6].index].registry==='Gunslinger Mk I Turret'&&report.destination.includes('leg 1/3')&&report.activity.includes('D18')&&escortReport.activity.includes('D17')"));
 }
});

test('patrol losses, a surviving wingmate’s fittings, expended rounds, formation and relief clock survive reload',()=>{
 const run=crown();
 run(`roll(.1,.8,.8);let [lead,escort,third]=wing();
  flight.pos=V.add(lead.pos,[0,150,0]);focusId=third.id;keyFlight('F4',{});
  const joined=flight.auto===lead.id&&focusId===lead.id;
  let commanded;const normalAvoid=autopilotObstacle;
  autopilotObstacle=(target,ship,goal)=>{commanded={target,goal};return normalAvoid(target,ship,goal)};
  // The obstacle ray runs one second ahead. The formation itself
  // still uses the banked offset in the moving leader's frame.
  const leaderSeat=mountToWorld([0,-50,-105],lead.pos,V.basis(lead.yaw,lead.pitch,lead.roll),1);
  const patrolAim=V.add(leaderSeat,lead.vel);
  updateFlight(.05);autopilotObstacle=normalAvoid;
  const aimed=commanded.target===lead&&dist(commanded.goal,patrolAim)<.0001;
  hurt(lead,1e6,1e6,'energy',false);
  const promoted=flight.auto===escort.id&&focusId===escort.id;
  escort.shield=0;const nose=npcWeaponMounts(escort)[0];hitNpcFitting(escort,nose,npcFittingStrength(nose),escort.pos,false);
  hurt(escort,16,0,'energy',false);escort.shield=escort.maxShield-90;
  escort.cmStock=16;escort.disruptorStock=3;escort.mineStock=4;
  for(let i=0;i<20;i++){flySaffronPatrol(escort,.1);flySaffronPatrol(third,.1)}
  flight.pos=mountToWorld(route.playerSlot,escort.pos,V.basis(escort.yaw,escort.pitch),1);
  const pos=escort.pos.slice(),vel=escort.vel.slice(),slot=escort.patrolSlot;
  const interval=p.saffronPatrols.wait[zoneKey]=22.4;save();startPilot('free');
  const restored=wing().find(e=>e.patrolSlot===slot);`);
 assert.ok(run('joined'),'F4 selects the patrol leader');
 assert.ok(run('aimed'),'clear the predicted path to the moving slot');
 assert.ok(run('promoted'),'promote the surviving wingmate');
 assert.ok(run("wing().length===2&&flight.auto===restored.id&&flight.autoMode==='formation'&&dist(restored.pos,pos)===0&&dist(restored.vel,vel)===0&&restored.health===795&&restored.shield===1429&&restored.fittingHealth[0]===0&&restored.cmStock===16&&restored.disruptorStock===3&&restored.mineStock===4&&p.saffronPatrols.wait[zoneKey]===interval"));
 run(`restored.roll=.5;const intendedSlot=mountToWorld([0,-50,-105],restored.pos,V.basis(restored.yaw,restored.pitch,restored.roll),1);
  const restoredAim=V.add(intendedSlot,restored.vel),bankedOffset=V.sub(intendedSlot,restored.pos);
  let commandedSlot;const normalObstacle=autopilotObstacle;
  autopilotObstacle=(target,ship,goal)=>{if(target===restored)commandedSlot=goal;return normalObstacle(target,ship,goal)};
  updateFlight(.05);autopilotObstacle=normalObstacle;`);
 assert.ok(run('dist(commandedSlot,restoredAim)<.0001'));
 assert.ok(run('flight.wingOffset.id===restored.id&&dist(flight.wingOffset.offset,bankedOffset)<.0001'));
 run(`manualFlight();flight.pos=center(0);const rivals=[];
  for(let i=0;i<3;i++)rivals.push(add('enemy','Test Corsair',V.add(flight.pos,[i*120,0,200]),{faction:'Corsairs'}));
  for(const e of wing())e.dead=true;roll(.1,.8);const crowded=wing().length;
  const relief=p.saffronPatrols.wait[zoneKey];for(const e of rivals)e.dead=true;
  updateSaffronPatrols(29);Math.random=()=>.1;updateSaffronPatrols(1);`);
 assert.ok(run('crowded===0&&relief===30&&wing().length===2'));
});

test('Crown warrant traffic respects in-progress saves and can coexist with the four-ship Choir encounter',()=>{
 const run=crown();run(`roll(.1);flight.pos=[24406,0,-43335];Math.random=()=>.1;updateFlight(.05);
  updateFrontierPatrol(25);const choir=world.filter(e=>!e.dead&&e.frontierSlot!=null);
  const legacy=newPilot('classic');legacy.chapter=13;legacy.system='Omicron Gamma';legacy.port=null;
  legacy.loc={pos:[450,0,0],yaw:0,pitch:0,roll:0};p=legacy;spawnLocal(true);enterFlight();
  const unsurveyed=!p.crownBurialChart&&!activePatrolRoutes();
  p.chapter=10;p.crownBurialChart=1;const early=!activePatrolRoutes();
  p.chapter=13;p.mission={source:'story',index:0,step:1};const mission=updateSaffronPatrols(100);`);
 assert.ok(run('choir.length===4&&unsurveyed&&early&&mission===false'));
});
