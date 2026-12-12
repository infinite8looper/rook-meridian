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
