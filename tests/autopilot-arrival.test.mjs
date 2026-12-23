import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// Use real destinations, fittings, helm, clearance and capture. Isolate
// the approach from traffic so a legitimate queue can't skew the timings.
function arrival(system,name){
 const {run}=game();
 run(`
  Math.random=seeded('dock266');p.slot='free';arrive('${system}');
  const port=world.find(e=>e.name==='${name}');
  world=world.filter(e=>e===port||e.kind==='lane');
  const impact=resolveHullImpact;let hits=0;
  resolveHullImpact=(...a)=>{hits++;return impact(...a)};
  function approach(from,fix,dt,viaMap=false){
   const heading=V.unit(V.sub(fix,from));
   const yaw=Math.atan2(heading[0],heading[2]),pitch=Math.asin(heading[1]),roll=2.95;
   Object.assign(flight,{pos:from,yaw,pitch,roll,direction:V.basis(yaw,pitch,roll),
    speed:0,vel:[0,0,0],throttle:0});
   if(viaMap)navigate(port);else maneuver('dock',port);
   let length=0,wait=0,crawl=0,elapsed=0;
   for(let i=0;i<25/dt&&mode==='flight'&&!transit&&flight.auto!=null;i++){
    elapsed+=dt;
    const before=flight.pos.slice();
    if(dist(before,fix)<48)wait+=dt;
    updateFlight(dt);
    if(flight.speed<10&&!transit)crawl+=dt;
    length+=dist(before,flight.pos);
   }
   return {length,wait,crawl,hits,elapsed};
  }
 `);
 return run;
}

for(const [port,start,hz] of [
 ['Newark Station',[0,0,2000],20],
 ['Manhattan',[1600,300,300],30],
 ['Battleship Platte',[1600,300,300],20]
]){
 test(port+' receives a banked ship in motion on its first approach',()=>{
  const run=arrival('New York',port);
  const flight=run(`
   const b=berthFrame(port),from=mountToWorld(${JSON.stringify(start)},b.exit,b.basis,1);
   approach(from,b.exit,1/${hz})`);
  const summary=JSON.stringify(flight);
  assert.ok(run("mode==='approach'&&flight.sequence.port===port&&inInteractionRange(port,flight.pos)"),summary);
  assert.ok(run('ringAttitudeReady(flight.direction,V.mul(b.axis,-1),b.basis[1])'),summary);
  assert.ok(flight.wait<=(start[0]===0?1/hz:.8)&&flight.crawl<.15,summary);
  assert.ok(flight.length<Math.hypot(...start)&&!flight.hits,summary);
 });
}

for(const viaMap of [false,true]){
 test('a local orbital arrival skips the long descent loop via '+(viaMap?'map':'Dock'),()=>{
  const run=arrival('Cambridge','Cambridge');
  const flight=run(`
   const b=berthFrame(port),from=mountToWorld([1600,300,300],b.exit,b.basis,1);
   approach(from,b.exit,.05,${viaMap})`);
  const summary=JSON.stringify(flight);
  assert.ok(run("mode==='approach'&&flight.sequence.port===port&&ringAttitudeReady(flight.direction,V.mul(b.axis,-1),b.basis[1])"),summary);
  assert.ok(flight.length<1660&&flight.wait<.75&&!flight.hits,summary);
 });
}

test('canceling a charted landing before arrival releases the helm',()=>{
 const run=arrival('Cambridge','Cambridge');
 assert.ok(run(`
  const b=berthFrame(port);flight.pos=mountToWorld([1600,300,300],b.exit,b.basis,1);
  navigate(port);
  const started=flight.auto===port.id&&flight.autoMode==='dock';
  navigate(port);started&&flight.auto==null&&flight.autoMode==null&&!flight.sequence`));
});

test('a clear orbital arrival abeam of Cambridge skips the outward flight to the descent marker',()=>{
 const run=arrival('Cambridge','Cambridge');
 const flight=run(`
  const b=berthFrame(port),from=mountToWorld([3600,0,0],b.exit,b.basis,1);
  approach(from,b.exit,.05,true)`);
 const summary=JSON.stringify(flight);
 assert.ok(run("mode==='approach'&&flight.sequence.port===port&&ringAttitudeReady(flight.direction,V.mul(b.axis,-1),b.basis[1])"),summary);
 assert.ok(flight.length<3640&&flight.elapsed<16&&!flight.hits,summary);
 // Retain the outer approach when the same chord would enter the planet.
 assert.ok(run('needOrbitalIntercept(port,{...flight,pos:V.sub(port.pos,V.sub(b.exit,port.pos))})'));
});

test('Dock turns past the side of the Hamburg spar rather than doubling back from the outer marker',()=>{
 const run=arrival('Hamburg','New Berlin jump gate');
 const flight=run(`
  const from=builtGatePoint(port,[251,-285,-166]),axes=V.basis(port.yaw,port.pitch,port.roll);
  approach(from,port.pos,.05)`);
 const summary=JSON.stringify(flight);
 assert.ok(run('transit?.e===port&&insideBuiltGateDock(port,flight.pos)&&ringAttitudeReady(flight.direction,axes[2],axes[1])'),summary);
 assert.ok(flight.length<615&&flight.elapsed<7&&!flight.hits,summary);
});

test('N then Go To clears the spar without claiming the gate and F3 can launch immediately',()=>{
 const run=arrival('Hamburg','New Berlin jump gate');
 run(`
  const from=builtGatePoint(port,[251,-285,-166]),axes=V.basis(port.yaw,port.pitch,port.roll);
  const heading=V.unit(V.sub(port.pos,from)),yaw=Math.atan2(heading[0],heading[2]),pitch=Math.asin(heading[1]);
  Object.assign(flight,{pos:from,yaw,pitch,roll:2.95,direction:V.basis(yaw,pitch,2.95),speed:0,vel:[0,0,0],throttle:0});
  objectiveId=port.id;focusId=null;keyFlight('KeyN',{});keyFlight('F2',{});
  let distance=0;
  for(let i=0;i<200&&flight.auto!=null&&!transit;i++){
   const before=flight.pos.slice();updateFlight(.05);distance+=dist(before,flight.pos);
  }`);
 assert.ok(run('target()===port&&!flight.auto&&!port.builtDoor&&!transit&&!hits&&distance<670'));
 assert.ok(run('insideBuiltGateDock(port,flight.pos)&&ringAttitudeReady(flight.direction,axes[2],axes[1])'));
 run("keyFlight('F3',{})");
 assert.ok(run('transit?.e===port'));
});

for(const side of [-1,1]){
 test('Hamburg gate joins the near face from abeam without a detour or stop, sign '+side,()=>{
  const run=arrival('Hamburg','New Berlin jump gate');
  const flight=run(`
   const side=${side},axes=V.basis(port.yaw,port.pitch,port.roll);
   const from=builtGatePoint(port,[1600,300,side*300]);
   approach(from,port.pos,.05)`);
  const summary=JSON.stringify(flight);
  assert.ok(run('transit?.e===port&&transit.travelSign===-side&&insideBuiltGateDock(port,flight.pos)'),summary);
  assert.ok(run('ringAttitudeReady(flight.direction,V.mul(axes[2],-side),axes[1])'),summary);
  const direct=run('dist(from,flight.pos)');
  assert.ok(flight.length<direct+25&&flight.crawl<.15&&!flight.hits,summary);
 });
}

test('an oblique charted approach joins the gate directly without a dogleg at the outer fixes',()=>{
 const run=arrival('Hamburg','New Berlin jump gate');
 const flight=run(`
  const from=builtGatePoint(port,[1750,200,-2900]);
  approach(from,port.pos,.05,true)`);
 const summary=JSON.stringify(flight);
 assert.ok(run('transit?.e===port&&transit.travelSign===1&&insideBuiltGateDock(port,flight.pos)'),summary);
 assert.ok(flight.length<run('dist(from,flight.pos)')+5&&flight.elapsed<13&&!flight.hits,summary);
});

test('a pilot just outside the bore banks into alignment without backing out of the gate',()=>{
 const run=arrival('Hamburg','New Berlin jump gate');
 const flight=run(`
  const from=builtGatePoint(port,[-60,0,-300]),axes=V.basis(port.yaw,port.pitch,port.roll);
  approach(from,port.pos,.05)`);
 const summary=JSON.stringify(flight);
 assert.ok(run('transit?.e===port&&transit.travelSign===1&&ringAttitudeReady(flight.direction,axes[2],axes[1])'),summary);
 assert.ok(flight.length<115&&flight.elapsed<3.2&&flight.crawl<.15&&!flight.hits,summary);
});

test('a gate casing blocking both diagonals gets a short outward clearance leg',()=>{
 const run=arrival('Hamburg','New Berlin jump gate');
 const flight=run(`
  const from=builtGatePoint(port,[-375,20,-70]);
  const result=approach(from,port.pos,.05);
  result`);
 const summary=JSON.stringify(flight);
 assert.ok(run('transit?.e===port&&transit.travelSign===1'),summary);
 assert.ok(flight.length<650&&flight.elapsed<7&&!flight.hits,summary);
});

test('a straight trade lane approach couples in motion at its first aligned clearance',()=>{
 const run=arrival('Colorado','New York jump gate → Pueblo Station · 1');
 const flight=run(`
  const axis=V.unit(V.sub(getE(port.mate).pos,port.pos));
  const from=V.sub(port.pos,V.mul(axis,2000));
  approach(from,port.pos,.05)`);
 const summary=JSON.stringify(flight);
 assert.ok(run('transit?.e===port&&ringAttitudeReady(flight.direction,axis,laneFrameUp(port,axis))'),summary);
 assert.ok(run('inInteractionRange(port,flight.pos)&&V.dot(flight.vel,axis)>40'),summary);
 assert.ok(flight.length<1950&&!flight.hits&&!flight.crawl,summary);
});

test('a pilot approaching the back of a twin relay rounds the frame and boards facing the lane',()=>{
 const run=arrival('Texas','New York jump gate → Houston · 1');
 const flight=run(`
  const exit=getE(port.mate),axis=V.unit(V.sub(exit.pos,port.pos)),mouth=texasLaneBore(port,axis);
  const from=V.add(mouth,V.mul(axis,1200));
  let backward=false;
  const tick=updateFlight;
  updateFlight=dt=>{
   const depth=V.dot(V.sub(flight.pos,mouth),axis);
   tick(dt);
   const rel=V.sub(flight.pos,mouth);
   if(depth>=0&&V.dot(rel,axis)<0&&V.len(V.cross(rel,axis))<210)backward=true;
  };
  approach(from,mouth,.05)`);
 const summary=JSON.stringify(flight);
 assert.ok(run('!backward&&transit?.e===port&&V.dot(transit.axis,axis)>.9999'),summary);
 assert.ok(run('ringAttitudeReady(flight.direction,axis,laneFrameUp(port,axis))'),summary);
 assert.ok(run('V.dot(V.sub(transit.from,mouth),axis)<0&&dist(transit.from,mouth)<=fieldRange(port)'),summary);
 assert.equal(flight.hits,0);
});

for(const name of ['Newark Station','Battleship Platte']){
 test(name+' carries incoming velocity all the way to the lock without reversing',()=>{
  const run=arrival('New York',name);
  run(`const b=berthFrame(port);
   approach(mountToWorld([1600,300,300],b.exit,b.basis,1),b.exit,1/20);
   const seq=flight.sequence,r=seq.berthRoute;
   const depth=pos=>V.dot(V.sub(pos,b.mouth),b.axis);`);
  assert.ok(run('!!r.glide&&r.duration<4.5&&!hits'));
  assert.ok(run('dist(dockingRoutePose(r,0).vel,r.velocity)<1e-6'));
  assert.ok(run('dist(dockingRoutePose(r,r.glide.duration-1e-6).vel,r.final.startVelocity)<.001'));
  assert.ok(run(`(()=>{
   let prev=r.from;
   const started=worldClock;
   for(let i=1;i<=80;i++){
    const t=i*r.duration/80,{pos,vel}=dockingRoutePose(r,t);
    if(depth(pos)>=depth(prev)||V.dot(vel,b.axis)>.001)return false;
    worldClock=started+t;
    if(hasShutters(port)&&shutterOpening(port)<1&&depth(pos)<45)return false;
    const {basis,yaw,pitch,roll}=dockingAttitude(r,t,seq.yaw,seq.pitch,seq.roll);
    if(depth(pos)<45&&V.dot(basis[2],b.axis)>-.99999)return false;
    const sweep=fittedPilotSweep(prev,pos,{...flight,pos,direction:basis,yaw,pitch,roll});
    if(berthBodyContact(port,sweep.mesh)||sweep.mesh(b.mesh(),b.mouth,b.basis,b.scale)||
        shutterContact(port,b,sweep.mesh))return false;
    prev=pos;
   }
   return dist(prev,b.inside)<1e-6&&V.len(dockingRoutePose(r,r.duration).vel)<1e-6;
  })()`));
 });
}

test('the short glide rejects sideways, outbound and premature captures',()=>{
 const run=arrival('New York','Battleship Platte');
 run(`const b=berthFrame(port),inward=V.mul(b.axis,-1);
  flight.direction=[V.mul(b.basis[0],-1),b.basis[1],inward];
  const canGlide=(x,z,speed)=>{
   flight.pos=mountToWorld([x,0,z],b.mouth,b.basis,1);
   flight.vel=V.mul(inward,speed);
   return !!dockingRoute(port,flight).glide;
  };`);
 assert.ok(run('canGlide(0,125,52)&&!canGlide(0,125,-10)&&!canGlide(35,125,52)&&!canGlide(0,40,52)&&!canGlide(0,125,220)'));
 assert.ok(run('flight.direction=b.basis;!canGlide(0,125,52)'));
});
