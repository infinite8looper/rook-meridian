import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function enterRing(storage,route='wire'){
 const {run}=game({storage});
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'Leeds',chapter:3,port:null,greyhavenSurvey:1,lanternInquiry:{route:'${route}'}});
 p.mission={source:'story',index:3,step:7,system:'Leeds',departureRevision:2,n:0,greyhavenArrival:{calls:[],heard:[],clearance:true}};
 spawnLocal();enterFlight();const planet=laneRoutePort('Leeds');flight.pos=berthFrame(planet).exit.slice();
 stationTransition('dock',planet,()=>dockAt(planet));const s=flight.sequence`);
 return run;
}

test('the ring cue holds through the crossing instead of pointing to the aft entry fix',()=>{
 const run=enterRing(new Map());
 assert.equal(run('berthLatchReading(planet)'),null);
 assert.doesNotMatch(run('assignmentText()'),/\[2\]|Objective \[N\]/);
 assert.match(run('assignmentText()'),/final approach/);
 run(`const place=gap=>{flight.pos=V.add(planet.landingRing,V.mul(s.berthRoute.frame.axis,gap));return berthLatchReading(planet)}`);
 assert.equal(run('place(34).caption'),'RING ENTRY');
 assert.ok(run('place(1).closure<place(-5).closure'));
 assert.equal(run('place(-18).caption'),'RING CLEAR');
 assert.equal(run('place(-40).closure'),1);
 assert.equal(run("greyhavenLanding(planet,'launch')"),false);
 run('p.mission=null');
 assert.equal(run("greyhavenLanding(planet,'dock')"),false);
});

for(const route of ['wire','carry'])test(`Greyhaven ${route} keeps the crossing, descent and concourse distinct from the shop payment`,()=>{
 const storage=new Map(),run=enterRing(storage,route);
 const credits=run('p.credits');
 run('s.t=s.duration*.8;approachPose(s,.8);save()');
 const cross=game({storage,startFree:false}).run;
 cross("mountViewer=()=>{};startPilot('classic');const crossing=flight.sequence");
 assert.equal(cross('mode'),'approach');
 assert.equal(cross('crossing.t/crossing.duration'),.8);
 cross('renderBerthView=()=>{};approachFrame(crossing.duration-crossing.t+.001)');
 assert.equal(cross('flight.sequence.surfaceAge'),0);
 cross('approachFrame(8.27);save()');
 const clock=cross('p.quayClock');
 for(const skip of [true,false]){
  const restored=game({storage:new Map(storage),startFree:false}).run;
  restored("mountViewer=()=>{};startPilot('classic')");
  assert.equal(restored('flight.sequence.surfaceAge'),8.27);
  assert.equal(restored('dockVista.elapsed'),clock);
  restored(skip?'finishApproach()':'approachFrame(40)');
  assert.equal(restored('mode'),'station');
  assert.equal(restored('p.port'),'Leeds');
  assert.equal(restored('p.credits'),credits);
  assert.equal(restored('p.lanternInquiry.route'),route);
  assert.match(restored('assignmentText()'),/Visit Tobin/);
  assert.ok(Math.abs(restored('p.quayClock')-clock-15.656+8.27)<1e-6);
  assert.equal(restored('p.cobaltClearance'),undefined);
 }
});

test('the pilot reaches the measured parking pose on both screens before the stairs move',()=>{
 const run=enterRing(new Map());
 run(`const plan=portVistaPlan(sys(),planet),poses=Array.from({length:158},(_,i)=>greyhavenLandingPose(i*.1))`);
 assert.ok(run('poses.every((p,i)=>!i||p.offset[1]<=poses[i-1].offset[1]&&p.gear>=poses[i-1].gear)'));
 assert.ok(run('poses[50].wide&&!poses[67].wide&&poses[132].gear===1&&!poses[132].drive&&!poses[132].wash'));
 for(const aspect of [844/390,1360/765]){
  assert.ok(run(`(()=>{
   const aspect=${aspect},layout=parkedLayout({plan},aspect),{envelope,direction,floor}=layout;
   const scale=clamp((envelope.hi[2]-envelope.lo[2])/30,.34,1.8);
   for(const [i,m] of poses.entries()){
    const {camera,body,heading,landingLights}=greyhavenPadStaging(layout,m,i*.1,false,aspect,scale);
    if(landingLights?.sample(floor)||m.wide&&!landingLights?.sample(body))return false;
    const ly=Math.tan(camera.fov/2),pt=SpaceRenderer.prototype.project.call({cam:camera,lens:[ly*aspect,ly]},body);
    if(!(pt.z>0&&pt.x>.19&&pt.x<.82&&pt.y>.16&&pt.y<.95))return false;
    if(i>=132&&(dist(body,V.add(floor,[0,envelope.clearance,0]))>1e-6||dist(heading[2],direction[2])>1e-6))return false;
   }
   return true;
  })()`));
 }
});

test('landing jets attach to the underside, miss the struts and cross the quay at deck height',()=>{
 const run=enterRing(new Map());
 const result=run(`(()=>{
   const layout=parkedLayout({plan:portVistaPlan(sys(),planet)},16/9);
   const m=greyhavenLandingPose(10);
   const pose={...greyhavenPadStaging(layout,m,10,false,16/9,.34),layout,t:10};
   return [0,1,6,12,14,18,20,22,24].map(index=>{
    const hull=shipMesh(index),mounts=greyhavenLiftPorts(hull),legs=parkedGearSockets(hull);
    const jets=greyhavenJets(pose,hull);
    return {index,n:jets.length,
     attached:mounts.every(pt=>{
      const local=V.mul(pt,1/pilotHullScale);
      const hit=meshContact(hull,V.sub(local,[0,.15,0]),[0,1,0]);
      return hit&&Math.abs(hit.distance-.15)<1e-6;
     }),
     free:mounts.every(pt=>legs.every(q=>Math.hypot(pt[0]-q[0],pt[2]-q[2])>=.34)),
     spill:jets.every(j=>j.ground>0&&j.ground<=j.power&&Math.abs(j.contact[1]-layout.floor[1])<1e-6),
     cold:greyhavenJets({...pose,t:13.2},hull).length===0};
   });
 })()`);
 for(const hull of result)assert.ok(hull.n===4&&hull.attached&&hull.free&&hull.spill&&hull.cold,JSON.stringify(hull));
});
