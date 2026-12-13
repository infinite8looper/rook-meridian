import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('a banked Wayfarer arrival turns onto the hoist axis before the collar takes control',()=>{
 const run=game();
 run(`p.system='Magellan';p.rep['Lane Hackers']=20;spawnLocal();enterFlight();
 const port=laneRoutePort('Mactan Base'),frame=berthFrame(port);
 // Measure centreline capture independently of ships crossing the path.
 world=world.filter(e=>!isFlightVessel(e));
 flight.pos=V.add(frame.exit,[3800,85,-1400]);
 flight.yaw=-1.93;flight.pitch=-.02;flight.roll=-2.6;flight.controlBank=0;
 flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
 const start=p.hull;
 maneuver('dock',port);
 let seen=0,alignment=1,upright=1;
 for(let i=0;i<1200&&mode==='flight';i++){
   updateFlight(.05);
   const d=dist(flight.pos,port.pos);
   if(d<1100){
     seen++;
     alignment=Math.min(alignment,-V.dot(flight.direction[2],frame.axis));
     upright=Math.min(upright,V.dot(flight.direction[1],frame.basis[1]));
   }
 }`);
 assert.ok(run("mode==='approach'&&flight.sequence.port===port&&p.hull===start"));
 assert.ok(run('seen>60&&alignment>.99&&upright>.99'),run('JSON.stringify({seen,alignment,upright})'));
});

test('a short final does not send the pilot back to the outer turn',()=>{
 const run=game();
 run(`p.system='Magellan';spawnLocal();const port=laneRoutePort('Mactan Base'),frame=berthFrame(port);
 flight.pos=V.add(frame.exit,[90,15,-122]);
 const course=berthInterceptCourse(port,flight,frame.exit);`);
 assert.ok(run('dist(course.point,frame.exit)<.01&&dist(course.mouth,frame.mouth)<.01'));
});

test('the hoist clears loose chips on the axis while mining stays open on either side',()=>{
 const run=game();
 run(`p.system='Magellan';spawnLocal();
 const {mouth,axis,basis}=berthFrame(laneRoutePort('Mactan Base'));
 const site=liveMining.find(f=>f.field==='Lantern ice field');
 const inbound=V.add(mouth,V.mul(axis,1100));
 const limit=side=>site.excluded(V.add(inbound,V.mul(basis[0],side)),1);`);
 assert.ok(run('limit(0)&&limit(70)&&!limit(-95)&&!limit(95)'));
 assert.ok(run('!site.excluded(V.add(mouth,V.mul(axis,2100)),1)'));
});

test('the outbound freighter turns clear of the inbound ship before releasing the collar',()=>{
 const run=game();
 run(`p.system='Magellan';spawnLocal();enterFlight();
 const port=laneRoutePort('Mactan Base'),frame=berthFrame(port);
 const freighter=world.find(e=>e.kind==='traffic');
 for(const e of world)delete e.npcPort;
 flight.pos=frame.exit.slice();
 Object.assign(freighter,{pos:frame.inside.slice(),docked:true,npcPort:{port:port.id,axis:frame.axis,
   phase:'docked',age:0,duration:0,berthRoute:{frame}}});
 updateNpcPort(freighter,.01);
 flight.portRequest={port:port.id,kind:'dock',ticket:++portQueueTicket};
 let minGap=Infinity,samples=0,aligned=true,blocked=true;
 for(let i=0;i<800&&freighter.npcPort;i++){
   blocked&&=portCorridorBusy(port);
   if(i===300)restoreNpcBerth(freighter,port,JSON.parse(JSON.stringify(savedNpcBerth(freighter))));
   updateNpcPort(freighter,.01);
   const direction=V.basis(freighter.yaw,freighter.pitch,freighter.roll)[2];
   if(V.len(freighter.vel)>1)aligned&&=V.dot(V.unit(freighter.vel),direction)>.999;
   minGap=Math.min(minGap,dist(freighter.pos,flight.pos));samples++;
 }`);
 assert.ok(run('blocked&&samples>400&&!portCorridorBusy(port)'));
 assert.ok(run('aligned&&minGap>40'),run('JSON.stringify({minGap,aligned})'));
 assert.ok(run('V.dot(V.unit(freighter.vel),frame.basis[0])<-.999'));
});

test('Greyhaven keeps the chart fix and puts the planet in the descent path through its ring',()=>{
 const run=game();
 run(`p.system='Leeds';p.greyhavenSurvey=1;spawnLocal();enterFlight();
 const planet=laneRoutePort('Leeds'),frame=berthFrame(planet);
 const inward=V.mul(frame.axis,-1),down=V.sub(planet.pos,frame.mouth);
 const sky=V.add(V.mul(inward,Math.cos(.2)),V.mul(frame.basis[1],Math.sin(.2)));
 const intersects=ray=>V.dot(down,ray)>0&&V.len(V.cross(ray,down))<planet.r;`);
 assert.ok(run('dist(chartOrigin(planet),[16369,0,36660])<.01&&dist(frame.mouth,[13215,0,35862])<.01'));
 assert.ok(run('intersects(inward)&&!intersects(sky)&&!intersects(frame.axis)'));
 run(`flight.pos=[32933,0,49931];flight.yaw=-2.56;flight.direction=V.basis(flight.yaw);
 maneuver('dock',planet);
 let final=0,worst=1;
 for(let i=0;mode==='flight'&&i<2200;i++){
   updateFlight(.05);
   if(dist(flight.pos,frame.mouth)<1000){
     final++;
     worst=Math.min(worst,V.dot(flight.direction[2],inward),V.dot(flight.direction[1],frame.basis[1]));
   }
 }`);
 assert.ok(run("mode==='approach'&&flight.sequence.port===planet&&final>60&&worst>.99"),
   run('JSON.stringify({mode,final,worst})'));
});

test('the university has a visible limb on final and its two lanes stay outside the atmosphere',()=>{
 const run=game();
 run(`p.system='Cambridge';p.port=null;spawnLocal();enterFlight();
 const globe=laneRoutePort('Cambridge'),frame=berthFrame(globe);
 const inward=V.mul(frame.axis,-1),down=V.sub(globe.pos,frame.mouth);
 const sky=V.add(V.mul(inward,Math.cos(.2)),V.mul(frame.basis[1],Math.sin(.2)));
 const hits=ray=>V.dot(down,ray)>0&&V.len(V.cross(ray,down))<globe.r;
 const rings=world.filter(e=>e.kind==='lane'&&e.gridIndex!=null);
 flight.pos=[-9361,0,35368];flight.yaw=.72;flight.direction=V.basis(flight.yaw);
 const hull=p.hull;
 maneuver('dock',globe);
 for(let i=0;mode==='flight'&&i<1600;i++)updateFlight(.05);`);
 assert.ok(run('globe.r===44000&&dist(frame.mouth,[-9073,0,36967])<.01&&hits(inward)&&!hits(sky)'));
 assert.ok(run('rings.length===50&&rings.every(e=>dist(e.pos,globe.pos)>globe.r+1700)'));
 assert.ok(run("mode==='approach'&&flight.sequence.port===globe&&hull===p.hull"),
   run('JSON.stringify({mode,hull,after:p.hull,pos:flight.pos})'));
});

test('an airborne university save keeps the old globe until the next safe visit',()=>{
 const run=game();
 run(`p.system='Cambridge';p.port=null;delete p.scholarsHorizon;
 p.loc={pos:[-13000,-3100,39000]};spawnLocal(true);
 const old=laneRoutePort('Cambridge');
 p.port='Cambridge';spawnLocal(true);
 const changed=laneRoutePort('Cambridge');`);
 assert.ok(run('!old.orbitalChart&&old.r===3000&&changed.r===44000&&p.scholarsHorizon'));
 assert.ok(run('dist(old.landingRing,changed.landingRing)<.01&&dist(old.pos,chartOrigin(changed))<.01'));
});

test('Go To from the Crownwell lane finishes facing into the university ring before Dock',()=>{
 const run=game();
 run(`p.system='Cambridge';p.port=null;spawnLocal();enterFlight();
 const globe=laneRoutePort('Cambridge'),frame=berthFrame(globe);
 flight.pos=[-9361,0,35368];flight.yaw=.72;flight.direction=V.basis(flight.yaw);
 maneuver('goto',globe);
 for(let i=0;flight.auto!=null&&i<1600;i++)updateFlight(.05);
 const facing=-V.dot(flight.direction[2],frame.axis),up=V.dot(flight.direction[1],frame.basis[1]);
 const distance=dist(flight.pos,frame.exit);`);
 assert.ok(run("mode==='flight'&&flight.auto==null&&distance<25&&facing>.99&&up>.99"),
   run('JSON.stringify({mode,distance,facing,up})'));
});
