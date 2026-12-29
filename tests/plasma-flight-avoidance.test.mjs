import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function launch(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};openPortVista=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:11,rank:19,system:'New York',port:ferryName});
 stationFerry(p.system);spawnLocal();stationPage('bar');
 while(!p.mission)lairAction(lairLine('offer')==='offer'?'sign':'next');
 while(p.system!=='Omicron Beta')lairAction('next');
 doAction('launch');finishApproach();Math.random=seeded('lair escort interceptors');
 const watch=()=>lairState().plasmaWatch;`);
 return run;
}

for(const [key,role] of [['F4','Kade'],['F2','Ward']]){
 test(key+' settles astern of '+role+' inside Night Ferry’s broad radius without crossing the hull',()=>{
  const run=launch();
  run(`const carrier=world.find(e=>e.cellCarrier),lead=expeditionShip('${role.toLowerCase()}'),f=flight;
   const heading=()=>V.basis(lead.yaw,lead.pitch,lead.roll);
   const offset='${key}'==='F2'?[-34,0,-Math.max(65,vesselReach(lead)+56)]:[-36,0,-54];
   const seat=()=>mountToWorld(offset,lead.pos,heading(),1);
   // Follow becomes available when the escort starts moving at 19 s.
   if('${key}'==='F2')watch().clock=18.9;
   focusId=lead.id;keyFlight('${key}',{});
   const originalImpact=resolveHullImpact;
   let hits=0,error=0,alignment=1;
   resolveHullImpact=(...args)=>{hits++;return originalImpact(...args)};
   for(let i=0;i<200;i++){
    updateFlight(.05);
    if(i<160)continue;
    error=Math.max(error,dist(f.pos,seat()));
    alignment=Math.min(alignment,V.dot(f.direction[2],heading()[2]));
   }`);
  assert.ok(run('!carrier.dead&&dist(seat(),carrier.pos)<berthBodyRadius(carrier)'));
  assert.equal(run('hits'),0);
  assert.ok(run('f.auto===lead.id&&error<1&&alignment>.999&&f.speed<1'),
   run('JSON.stringify({error,alignment,speed:f.speed,mode:f.autoMode})'));
  // A course through the keel still requires a detour.
  assert.ok(run(`world=[carrier];const across=V.sub(V.mul(carrier.pos,2),f.pos);
   !!autopilotObstacle({pos:across},f)`));
 });
}

test('Go To clears the actual rotated rock face and flies the open space above its slab',()=>{
 const run=launch();
 const result=JSON.parse(run(`JSON.stringify((()=>{
  const stone=world.find(e=>e.plasmaRock===200),[across,up]=stone.riftAxes;
  const point=(x,y)=>V.add(stone.pos,V.add(V.mul(across,x),V.mul(up,y)));
  const nav=add('beacon','Survey',[0,0,0],{r:1});world=[stone,nav];
  function course(height){
   flight.pos=point(-245,height);nav.pos=point(245,height);flight.speed=80;
   return autopilotObstacle(nav,flight);
  }
  return {blocked:!!course(0),clear:course(64)===null,
   aboveInsideBroadRadius:64<stone.r,actualTop:plasmaRockBounds[200][1][1]};
 })())`));
 assert.deepEqual(result,{blocked:true,clear:true,aboveInsideBroadRadius:true,actualTop:25.904});
});

test('a signed carrier launch reaches the 2,700 m survey handoff and the live defenses on Go To',()=>{
 const run=launch();
 const result=JSON.parse(run(`JSON.stringify((()=>{
  while(!watch().foldAt)updateFlight(.05);
  const fix=lairObjective(),start=dist(flight.pos,lairCenter);
  maneuver('goto',fix);
  while(mode==='flight'&&watch().clock<170&&watch().contactAt==null)updateFlight(.05);
  const arrival=dist(flight.pos,plasmaPoint(-1373,100,-1237)),hp=p.hull,handedOver=flight.auto==null&&flight.autoMode==null;
  // The range trigger releases the helm under active fire. Fly the same evasive
  // square used by the starter ship in the two native survey runs.
  const strafe=['KeyD','KeyI','KeyA','KeyK'];
  for(let leg=0;mode==='flight'&&watch().clock<180&&watch().revealAt==null;leg++){
   const key=strafe[leg%4];keys.add(key);
   for(let i=0;i<24&&mode==='flight'&&watch().revealAt==null;i++)updateFlight(.05);
   keys.delete(key);
  }
  const reports=[...watch().heard,...watch().calls,radio?.flightOrder];
  return {start,arrival,hp,handedOver,contact:watch().contactAt,reveal:watch().revealAt,
   guns:world.filter(e=>e.plasmaBattery&&!e.dead).length,
   reports:['dropEcho','shadow','pulse'].every(key=>reports.includes(key))};
 })())`));
 assert.ok(result.start>11000&&result.hp>0&&result.handedOver&&result.reports,JSON.stringify(result));
 assert.ok(result.arrival<=2700&&result.arrival>2650&&result.contact>0);
 assert.ok(result.reveal>result.contact&&result.guns===12);
});

test('Continue frees an enclosed older hull and preserves the pose of the same pilot beside the slab',()=>{
 const run=launch();
 const result=JSON.parse(run(`JSON.stringify((()=>{
  const trapped=[603.5114772808992,6567.4274498403975,40395.5448615728];
  flight.pos=trapped.slice();flight.yaw=.0605126;flight.pitch=-.4683206;flight.roll=-2.9711638;
  flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
  p.mission.lairChart=1;p.mission.plasmaRocks=1;lairState().phase='approach';watch().foldAt=36;watch().clock=87;
  maneuver('goto',lairObjective());save();startPilot('classic');
  const cleared=flight.pos.slice(),offset=dist(cleared,trapped),angles=[flight.yaw,flight.pitch,flight.roll];
  save();startPilot('classic');const stable=dist(cleared,flight.pos);
  const helm=getE(flight.auto)===lairObjective()&&flight.autoMode==='goto';
  for(let i=0;i<120;i++)updateFlight(.05);
  return {offset,stable,angles,helm,travel:dist(cleared,flight.pos),hull:p.hull};
 })())`));
 assert.ok(result.offset>4&&result.offset<65);
 assert.equal(result.stable,0);
 assert.deepEqual(result.angles,[.0605126,-.4683206,-2.9711638]);
 assert.ok(result.helm&&result.travel>100&&result.hull>0);
});

test('a saved Lintel in the seam clears the upper plates before turning toward the next feed',()=>{
 const run=launch();
 run(`p.ship=56;watch().foldAt=1;cellPhase('feeds');buildLairFlight();
  const f=flight,feed=expeditionShip('feed2');
  const old=lairOffset([-5.0156,167.5706,755.9075]);
  Object.assign(f,{pos:V.add(old,[.2,0,0]),direction:V.basis(1.39474,.12234,-.68359),vel:[10,0,0]});
  sweepLairHull(old,f.pos);
  const course=pos=>lairFeedDetour(feed,pos,V.unit(V.sub(feed.pos,pos)),dist(feed.pos,pos));
  const lift=course(f.pos),rise=f.pos[1]-old[1];`);
 assert.ok(run("rise>1&&rise<20&&lift[0]===f.pos[0]&&lift[1]>f.pos[1]&&lift[2]===f.pos[2]"));
 assert.ok(run(`const next=course(lift)||feed.pos;
  !lairSurface(f.pos,[0,1,0],dist(f.pos,lift))&&
  !lairSurface(lift,V.unit(V.sub(next,lift)),dist(lift,next))`));
});

test('the vent approach steers around an intercepting patrol while ordinary crossing traffic retains priority',()=>{
 const run=launch();
 run(`const pilot=flight,vessel={kind:'enemy',pos:V.add(pilot.pos,[90,0,390]),r:20,vel:[-30,0,-30]};
  const conflict=()=>trafficConflict(vessel,pilot,[0,0,1],100,780,true);`);
 assert.ok(run('!conflict().yield&&!!conflict().center'));
 assert.ok(run("vessel.kind='traffic';conflict().yield"));
});

test('Go To backs out of a roofed slot along the way in, clears the crest and reaches the generator',()=>{
 const run=launch();
 // A chase from generator 2 in Chrome slid under this overhang and pressed on
 // its roof for a minute, 1.9 km from the last generator, with the clock running.
 run(`watch().foldAt=1;cellPhase('feeds');buildLairFlight();world=world.filter(e=>!isHostile(e)||e.lairFeed);
  const f=flight,feed=expeditionShip('feed2'),s=watch();s.shellTrail=undefined;
  const way=[[-23,250,1087],[-23,138,1087],[-7,139,1077],[-8,143,1036],[-11,147,996],[-8,152,937],[-8,157,881],[-7,161,837],[-8,167,775],[-10,173,717],[-12,176,677],[-15,180,638],[-19,183,600],[-23,186,563]];
  f.auto=null;f.vel=[0,0,0];
  for(let i=1;i<way.length;i++)for(let k=1;k<=4;k++){f.pos=lairOffset(V.mix(way[i-1],way[i],k/4));recordShellTrail(.2)}
  const under=!!lairSurface(f.pos,[0,1,0],345),roofed=s.shellRoof,length=s.shellTrail.length;
  focusId=feed.id;maneuver('goto',feed);let seconds=0,crest=-Infinity;
  while(seconds<45&&dist(f.pos,feed.pos)>650){p.shield=maxShield();p.hull=maxHull();updateFlight(1/30);seconds+=1/30;crest=Math.max(crest,f.pos[1]-lairCenter[1])}`);
 assert.ok(run('under&&roofed&&length>8'));
 assert.ok(run('crest>345&&dist(f.pos,feed.pos)<=650&&!s.shellRoof'));
 // A save made there before the way in was kept gets lifted over the ribs.
 run(`f.auto=null;f.pos=lairOffset(way.at(-1));f.vel=[0,0,0];delete s.shellTrail;delete s.shellCheck;updateFlight(1/30)`);
 assert.ok(run('f.pos[1]-lairCenter[1]>345'));
});
