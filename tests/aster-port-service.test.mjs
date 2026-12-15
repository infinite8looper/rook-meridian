import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function harbor(){
 const {run}=game();run(`arrive('Kepler');const port=laneRoutePort('Ames Research Station');flight.pos=V.add(port.pos,[0,1650,0]);spawnClock=1e6;
  const state=p.asterTraffic={wait:1e6,northWait:1e6,portWait:1e6,next:0};
  const guests=()=>world.filter(e=>e.asterTrade&&!e.dead);
  const trader=(group,slot=0)=>guests().find(e=>e.asterGroup===group&&e.asterSlot===slot);
  function until(test,n=8000){for(let i=0;i<n&&!test();i++)updateFlight(.05);return !!test()}
  function reload(){save();startPilot('free')}
  function arrival(roles,zoner){spawnAsterPortArrival(state,roles,zoner?4:0,roles[1]==='transport',true,port)}
  const stock=CommodityMarkets.stock(p.system,port.name);
 `);return run;
}
test('a Dromedary docks in a pressure berth, exchanges its cargo once and departs with its spent stores intact',()=>{
 const run=harbor();
 run(`const original=Math.random,rolls=[.27,.05,.9,0,.1];Math.random=()=>rolls.shift()??.5;
  p.asterTraffic.portWait=0;updateAsterFreeport(.1);Math.random=original;p.asterTraffic.portWait=1e6;
  const dromedary=()=>trader(0);dromedary().cargo={Diamonds:71};dromedary().missileStock=0;`);
 assert.ok(run("dromedary().asterLeg==='port-inbound'&&until(()=>dromedary().asterVisit?.phase==='approach')"));
 assert.ok(run(`const fix=dromedary().pos.slice(),bay=dromedary().asterVisit.slot;reload();
  bay<'E'&&dist(dromedary().pos,fix)<1e-7&&dromedary().asterVisit.slot===bay&&dromedary().cargo.Diamonds===71`));
 assert.ok(run("until(()=>dromedary().asterVisit?.phase==='service')&&dromedary().docked"));
 run('updateFlight(.3);const left=dromedary().asterVisit.time;reload()');
 assert.ok(run('dromedary().docked&&dromedary().asterVisit.time===left&&dromedary().cargo.Diamonds===71'));
 assert.ok(run("until(()=>dromedary().asterVisit?.phase==='release')&&!dromedary().docked&&dromedary().missileStock===0&&stock.includes(Object.keys(dromedary().cargo)[0])"));
 assert.ok(run("const cargo=JSON.stringify(dromedary().cargo);reload();until(()=>dromedary().asterLeg==='cross')&&JSON.stringify(dromedary().cargo)===cargo"));
});
test('two external medium sockets receive a pair of four-pod carriers and a queued third resumes after reload',()=>{
 const run=harbor();
 run(`// Hold the observing pilot inside scanner range through the alignment turn.
  flight.throttle=0;flight.speed=0;flight.vel=[0,0,0];
  arrival(['transport','transport'],false);
  const visitor=createAsterTrader(0,'transport',0,state.next++,false,true,V.add(port.pos,[0,820,0]));
  visitor.asterLeg='port-inbound';const originals=guests().map(e=>e.name);
  for(const e of guests()){e.cargo={Diamonds:83};e.fittingHealth={t0:0}}
  const visit=(e,phase)=>e.asterVisit?.phase===phase;
  const busy=e=>e.asterVisit?.slot;
  const queue=()=>guests().filter(e=>visit(e,'queue'));
 `);
 assert.ok(run("until(()=>queue().length===1&&guests().filter(busy).length===2)"));
 assert.ok(run("const occupied=guests().filter(busy).map(e=>e.asterVisit.slot).sort().join('');occupied==='EF'"));
 assert.ok(run("const first=queue()[0].name,ticket=queue()[0].asterVisit.ticket;reload();queue()[0].name===first&&queue()[0].asterVisit.ticket===ticket"));
 assert.ok(run("until(()=>guests().some(e=>visit(e,'service')))"));
 assert.ok(run(`const m=guests().find(e=>visit(e,'service')),b=asterDockFrame(port,m.asterVisit.slot,m),s=freightSocket(m);
  const coupling=mountToWorld([s.seat[0],s.seat[1],s.reach],m.pos,V.basis(m.yaw,m.pitch,m.roll),1);
  canScanShip(m)&&scanShip(m)&&!m.docked&&m.cargo.Diamonds===83&&dist(coupling,b.mouth)<.001&&m.scanReport?.destination===port.name&&m.scanReport.activity.includes(m.asterVisit.slot)`));
 assert.ok(run("until(()=>guests().some(e=>e.name===first&&visit(e,'service')))"));
 assert.ok(run("until(()=>guests().every(e=>e.asterLeg!=='port-inbound'))&&guests().every(e=>e.fittingHealth.t0===0&&!e.cargo.Diamonds)"));
});

test('the formation pilot can watch either exposed berth clear without sitting on its rail',()=>{
 const run=harbor();
 assert.ok(run(`['E','F'].every((slot,i)=>{
  const e=createAsterTrader(0,'transport',0,i,false,false,port.pos);
  e.asterVisit={phase:'outer',slot};
  const b=asterDockFrame(port,slot,e);
  flight.pos=mountToWorld([i?85:-85,0,0],b.exit,b.basis,1);
  const {point,sight}=asterViewingPosition(e);
  flight.pos=mountToWorld([i?-85:85,0,0],b.exit,b.basis,1);
  e.asterVisit=JSON.parse(JSON.stringify(e.asterVisit));
  const repeated=asterViewingPosition(e);
  const sightline=V.unit(V.sub(sight,point));
  return dist(point,repeated.point)<1e-6&&[b.inside,b.exit].every(pos=>
   V.dot(sightline,V.unit(V.sub(pos,point)))>.9)&&
   Array.from({length:21},(_,k)=>dist(point,V.mix(b.inside,b.exit,k/20))).every(d=>d>e.r+160);
 })`));
});

test('a formation pilot released at each external bay can see both ends of the launch without steering',()=>{
 for(const slot of ['E','F']){
  const run=harbor();
  run(`const e=createAsterTrader(0,'transport',0,0,false,false,port.pos);
   const b=asterDockFrame(port,'${slot}',e);
   e.asterLeg='port-inbound';e.asterVisit={phase:'outer',slot:'${slot}'};
   e.pos=mountToWorld([250,320,450],b.exit,b.basis,1);
   const axes=lookAt(e.pos,b.exit).basis;
   e.yaw=Math.atan2(axes[2][0],axes[2][2]);e.pitch=Math.asin(axes[2][1]);e.roll=0;
   flight.pos=mountToWorld(asterPlayerSeat(e),e.pos,axes,1);
   maneuver('formation',e)`);
  assert.ok(run("flight.auto===e.id&&until(()=>e.asterVisit?.phase==='service',800)"));
  const result=run(`(()=>{
   const ends=[b.inside,b.exit].map(pos=>flight.direction.map(a=>V.dot(a,V.unit(V.sub(pos,flight.pos)))));
   let gap=Infinity;
   for(let i=0;i<440;i++){
    updateFlight(.05);gap=Math.min(gap,dist(e.pos,flight.pos)-e.r);
   }
   return {ends,gap,auto:flight.auto};
  })()`);
  assert.ok(result.auto==null&&result.gap>45&&result.ends.every(([x,y,z])=>z>.89&&Math.abs(y)<.23),slot+' '+JSON.stringify(result));
 }
});

test('Cedar closes its jaws on the stationary bow, then opens them before the transport moves',()=>{
 const run=harbor();
 assert.ok(run(`const grip=t=>asterJawClosure({phase:'service',time:t});
  grip(6)===0&&grip(3)===1&&grip(0)===0&&Math.abs(grip(freightLatchTime/2)-.5)<1e-8&&
  Math.abs(grip(6-freightLatchTime/2)-.5)<1e-8&&asterJawClosure({phase:'release'})===0&&asterJawClosure()===0`));
});

test('Cedar departures clear the sockets before turning and travel nose first from enclosed bays',()=>{
 const run=harbor();
 run(`function traceBerth(slot,hz){
  const outside=slot>='E',dt=1/hz;
  const e=createAsterTrader(outside?0:4,outside?'transport':'freighter',0,12,false,false,port.pos);
  const frame=asterDockFrame(port,slot,e),rot=()=>V.basis(e.yaw,e.pitch,e.roll);
  Object.assign(e,{asterLeg:'port-inbound',asterVisit:{phase:'outer',slot},pos:frame.exit.slice(),
   yaw:Math.atan2(frame.axis[0],frame.axis[2]),pitch:Math.asin(frame.axis[1]),roll:deckRoll(frame.basis)});
  let angle=0,step=0,moving=0,bad=0,gripped=false;
  for(let i=0;i<40*hz;i++){
   const before=rot(),at=e.pos.slice(),hidden=e.docked;
   flyAsterPortVisit(e,dt);
   const v=e.asterVisit,after=rot(),speed=V.len(e.vel);
   if(!hidden&&!e.docked){
    const trace=before.reduce((sum,axis,k)=>sum+V.dot(axis,after[k]),0);
    angle=Math.max(angle,Math.acos(clamp((trace-1)/2,-1,1))*hz);
    step=Math.max(step,dist(at,e.pos)*hz);
   }
   if(v.phase==='service')gripped=true;
   if(v.phase==='release'&&speed>.01){
    moving++;
    if(V.dot(V.unit(e.vel),frame.axis)<.9999||V.dot(after[2],frame.axis)*(outside?-1:1)<.9999)bad++;
    if(outside&&npcDrivePower(e)!==0)bad++;
   }
   if(v.phase==='rally')break;
  }
  const phase=e.asterVisit.phase,drift=dist(e.pos,frame.exit);
  flyAsterPortVisit(e,dt);
  return {angle,step,moving,bad,gripped,phase,drift,acceleration:V.len(e.vel)*hz};
 }`);
 for(const [i,slot] of [...'ABCDEF'].entries()){
  const sample=run(`traceBerth('${slot}',${[30,60,120][i%3]})`,20000);
  assert.ok(sample.gripped&&sample.phase==='rally'&&sample.drift<1e-6&&sample.moving>90&&
   sample.angle<2.01&&sample.step<=42.01&&sample.acceleration<=28.01&&!sample.bad,slot+' '+JSON.stringify(sample));
 }
});

test('the visiting hulls sweep clear of the freeport body and each assigned bay or external coupling',()=>{
 const run=harbor();
 const obstructions=JSON.parse(run(`JSON.stringify((()=>{
  const collisions=[],drom=createAsterTrader(4,'freighter',0,10,false,false,port.pos),
   carrier=createAsterTrader(0,'transport',0,11,false,false,port.pos);
  for(const e of [drom,carrier])for(const slot of asterServiceSlots(e)){
   const b=asterDockFrame(port,slot,e),inward=V.mul(b.axis,-1);
   Object.assign(e,{pos:b.inside,yaw:Math.atan2(inward[0],inward[2]),pitch:Math.asin(inward[1]),roll:-deckRoll(b.basis)});
   // At full extension the external coupling intentionally contacts the jaw.
   const end=e.mooring?V.add(b.inside,V.mul(b.axis,3)):b.inside;e.pos=end;
   const sweep=fittedShipSweep(b.exit,end,part=>visitVesselSolids(e,part));
   const collision=berthBodyContact(port,sweep.mesh)||sweep.mesh(Landmarks.berthGallery(),berthFrame(port).mouth,berthFrame(port).basis,1);
   if(collision)collisions.push([slot,collision.distance]);
  }
  return collisions;
 })())`));
 assert.deepEqual(obstructions,[]);
});
