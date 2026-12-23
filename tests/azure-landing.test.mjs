import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function coast(kind){
 const storage=new Map(),{run}=game({storage});
 run(`mountViewer=()=>{};p=newPilot('free');p.system='Kyushu';p.port=${kind==='launch'?"'Kyushu'":"null"};
  spawnLocal();const port=laneRoutePort('Kyushu');`);
 assert.ok(run("azurePier(port)&&!azurePier({name:'Kyushu',landingRing:port.landingRing})&&!port.planetRing"));
 if(kind==='dock')run(`enterFlight();stationTransition('dock',port,()=>dockAt(port));approachFrame(flight.sequence.duration)`);
 else run(`stationPage('concourse');launch();for(let i=0;i<1500&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.04)`);
 assert.ok(run("mode==='approach'&&flight.view==='cockpit'&&flight.sequence.surfaceAge===0"));
 return {run,storage};
}

test('landing, takeoff and the marked circle meet at the same point in the local frame',()=>{
 const {run}=game();
 assert.ok(run(`const at=(kind,surfaceAge)=>azurePadPose({kind,surfaceAge});
 const resting=at('dock',azurePadSeconds.dock),ascent=at('launch',0);
 dist(resting.eye,ascent.eye)<1e-8&&resting.eye.join()==='0,18,165'&&
 !resting.speed&&!ascent.speed&&resting.gear===1&&ascent.gear===1`));
 for(const kind of ['dock','launch']){
  assert.ok(run(`Array.from({length:181},(_,i)=>at('${kind}',azurePadSeconds.${kind}*i/180)).every((v,i,a)=>
   v.eye[1]>=18&&Math.abs(v.eye[0])<24&&v.speed>=0&&v.cloud>=0&&v.cloud<=1&&
   (!i||v.eye[2]>a[i-1].eye[2]&&('${kind}'==='dock'?v.eye[1]<a[i-1].eye[1]:v.eye[1]>a[i-1].eye[1])))`));
 }
 assert.ok(run(`at('dock',0).cloud===1&&at('launch',7.6).cloud===1&&
  at('dock',3).cloud===0&&at('launch',5).cloud===0`));
});

test('the actual camera frames the tower, approach lights and ferry on separate sides of the approach',()=>{
 const {run}=game();
 run(`const deck=Landmarks.azureQuay(),s={kind:'dock',surfaceAge:4},study=azurePierCamera(s,16/9);
 const screen=point=>{
  const {basis,eye,fov}=study.camera;
  const [x,y,z]=basis.map(axis=>V.dot(V.sub(point,eye),axis)),scale=941/(2*z*Math.tan(fov/2));
  return [836+x*scale,470.5-y*scale];
 };
 const closeTo=(point,x,y,tol)=>{const [u,v]=screen(point);return Math.hypot(u-x,v-y)<tol}`);
 assert.ok(run('closeTo(deck.anchor,1306,121,20)&&closeTo([0,12,0],875,611,27)&&closeTo(study.ferry,165,481,39)'));
 assert.ok(run(`Object.values(deck).filter(m=>m.p).every(m=>m.azureQuay&&m.e.length%3===0&&
  m.p.length===m.e.length*3&&m.n.every(Number.isFinite)&&m.p.every(Number.isFinite))`));
 assert.ok(run(`['launch','dock'].every(kind=>Array.from({length:60},(_,i)=>azurePierCamera({kind,surfaceAge:i*.12},568/320))
  .every(({camera,ferry},i,a)=>ferry[0]+21<-93&&camera.azureWake[1]===ferry[0]&&camera.azureWake[2]===ferry[2]&&
   (!i||ferry[0]<a[i-1].ferry[0])))`));
});

for(const kind of ['launch','dock'])test('Continue restores the Azure '+kind+' camera, drive and elapsed time through skip or completion',()=>{
 const {storage,run:first}=coast(kind);
 first("p.quayClock=41;approachFrame(3.2);save()");
 const speed=first('pilotSpeedReading()');
 assert.ok(speed>20);
 for(const skip of [false,true]){
  const {run}=game({storage:new Map(storage),startFree:false});
  run("mountViewer=()=>{};startPilot('free')");
  assert.ok(run("mode==='approach'&&flight.sequence.surfaceAge===3.2&&flight.view==='cockpit'"));
  assert.equal(run('pilotSpeedReading()'),speed);
  if(kind==='launch')assert.ok(run("Math.abs(simTime-flight.projectorLaunchAt-3.2)<1e-6"));
  else assert.match(run('sensorReadout()'),/Ferry pier/);
  run(skip?'finishApproach()':'approachFrame(25)');
  assert.ok(run("Math.abs(p.quayClock-41-azurePadSeconds."+kind+")<1e-6"));
  if(kind==='launch'){
   assert.ok(run("flight.sequence.surfaceAge==null&&flight.sequence.launchDelay===0&&mode==='approach'"));
   if(!skip){
    run("approachFrame(.4);const eye=flight.pos.slice(),age=simTime-flight.projectorLaunchAt;save();startPilot('free')");
    assert.ok(run("dist(eye,flight.pos)<.001&&Math.abs(simTime-flight.projectorLaunchAt-age)<1e-5"));
   }
   run("finishApproach()");
   assert.ok(run("!p.port&&mode==='flight'&&pilotSpeedReading()>=34"));
  }else assert.ok(run("p.port==='Kyushu'&&mode==='station'&&!flight.sequence"));
 }
});
