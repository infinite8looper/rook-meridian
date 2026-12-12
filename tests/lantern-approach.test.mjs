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
 const course=lanternDockCourse(port,flight,frame.exit);`);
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
