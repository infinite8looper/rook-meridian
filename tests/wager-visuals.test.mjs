import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

test('the Founders gallery lights the course and keeps both hulls clear of the radio captions',()=>{
 const run=wagerVisit();
 run(`reach('door');reply('watch');reach('offer');reply('sign');reach(null);
 doAction('launch');finishApproach();
 const s=wagerState(),hollis=wagerRival();
 flight.pos=V.add(wagerGrid(),[41.5,.05,-6]);hollis.pos=hollisGrid();`);
 assert.equal(run('wagerFrameSignal(wagerGate(0))'),'idle');
 run('stageWagerGrid()');
 assert.ok(run("wagerFrameSignal(wagerGate(0))==='active'&&wagerFrameSignal(wagerGate(1))==='next'"));
 run(`function galleryFrame(w,h){
  innerWidth=w;innerHeight=h;
  const camera=wagerGridCamera(chaseCam(0)),lens=Math.tan(camera.fov/2);
  // Signed distance to each safe-area frustum plane must exceed the radius.
  function fits(pos,r){
   const [x,y,z]=camera.basis.map(axis=>V.dot(axis,V.sub(pos,camera.eye)));
   const safe=(offset,slope)=>z*slope-offset>=r*Math.hypot(1,slope);
   return safe(Math.abs(x),.90*lens*w/h)&&safe(y,.76*lens)&&safe(-y,.51*lens);
  }
  return fits(flight.pos,pilotModelRadius())&&fits(hollis.pos,hollis.r);
 }`);
 for(let frame=1;frame<=21*30;frame++){
  run('updateWagerRace(1/30)');
  if(frame<60)continue; // Initial blend from the pilot's seat.
  for(const size of ['1440,810','844,390']){
   assert.ok(run(`galleryFrame(${size})`),`${size} at ${frame/30} s`);
  }
 }
});

function rematch(onTurn=false){
 const run=wagerVisit();
 run(`reach('door');reply('fare');reach('offer');reply('sign');reach(null);
 doAction('launch');finishApproach();
 const s=wagerState(),h=wagerRival();
 flight.pos=wagerGrid();h.pos=hollisGrid();stageWagerGrid();startWagerLap(s);
 wagerLose(false,true);`);
 if(onTurn){
  assert.ok(run('wagerRematchCameraActive()'));
  return run;
 }
 run(`
 // Offset measured on return from a timed-out second gate.
 flight.pos=V.add(wagerGrid(),[18.25,2.52,-37.99]);h.pos=hollisGrid();
 s.regrid.leg='grid';
 stageWagerGrid();`);
 assert.ok(run("wagerGridCameraActive()&&skinFor(h)==='#d6953a'"));
 return run;
}

test('the return flight cuts between local views of the two racers, even kilometres apart',()=>{
 const run=rematch(true);
 run(`h.pos=V.add(wagerGrid(),[-4275,-5,-3477]);
 let prior,previous;
 function frameCheck(t){
  s.time=t;
  const subject=t<6||t>=11?flight:h;
  const camera=flightCamera(0),ray=V.sub(subject.pos,camera.eye);
  const range=V.len(ray),forward=camera.basis[2];
  if(range<20||range>100||V.dot(ray,forward)<.999*range)return false;
  if(subject===prior&&V.dot(previous,forward)<Math.cos(30*Math.PI/180/30))return false;
  previous=forward;prior=subject;
  return true;
 }`);
 for(let frame=0;frame<600;frame++)assert.ok(run(`frameCheck(${frame}/30)`),frame/30+' s');
 assert.ok(run('s.time=20;!wagerRematchCameraActive()&&JSON.stringify(flightCamera(0))===JSON.stringify(chaseCam(0))'));
});

test('skipping either rematch feed hands control back to the cockpit immediately',()=>{
 for(const turn of [true,false]){
  const run=rematch(turn);
  run('s.time=7;renderer.cam=flightCamera(0);leaveFlightBroadcast()');
  assert.ok(run('!flight.broadcastReturn&&!flightBroadcastName()&&JSON.stringify(flightCamera(0))===JSON.stringify(chaseCam(0))'));
 }
});

test('the rematch orbits the actual Mainspring without clipping it or crossing the pilot',()=>{
 const run=rematch();
 run(`const mesh=shipMesh(h.model,skinFor(h)),basis=V.basis(h.yaw,h.pitch,h.roll);
 const points=new Map();
 for(let j=0;j<mesh.p.length;j+=3){
  const v=mesh.p.slice(j,j+3);
  points.set(v.join(),mountToWorld(v,h.pos,basis,h.scale));
 }
 let previous=null;
 function checkGallery(){
  if(!wagerGridCameraActive())return 'early cut';
  const c=flightCamera(0),lens=Math.tan(c.fov/2),[right,up,forward]=c.basis;
  if(dist(c.eye,flight.pos)<pilotModelRadius()+5||dist(c.eye,h.pos)<h.r+5)return 'camera too close';
  if(previous&&V.dot(previous,forward)<Math.cos(45*Math.PI/180/30))return 'angular speed exceeds 45 degrees per second';
  previous=forward;
  // Test the narrowest aspect first. Wider landscape phones have extra room.
  for(const point of points.values()){
   const relative=V.sub(point,c.eye),z=V.dot(relative,forward);
   if(z<1)return 'hull behind near plane';
   if(Math.abs(V.dot(relative,right))>1.2*lens*z)return 'outside 4:3 frame';
   const y=V.dot(relative,up);
   if(y>.56*lens*z||y<-.47*lens*z)return 'over controls or subtitles';
  }
  if(s.time>=9){
   const d=V.sub(flight.pos,c.eye),depth=V.dot(d,forward);
   if(Math.abs(V.dot(d,right))+pilotModelRadius()>depth*lens*1.2||
      Math.abs(V.dot(d,up))+pilotModelRadius()>depth*lens*.47)return 'pilot missing from wide shot';
  }
  return '';
 }`);
 assert.ok(run('points.size>0'));
 for(let frame=0;frame<330;frame++){
  if(frame)run('updateWagerRace(1/30)');
  assert.equal(run('checkGallery()'),'',frame/30+' s');
 }
 run('updateWagerRace(1/30+.0001)');
 assert.ok(run("!wagerGridCameraActive()&&s.phase==='countdown'&&wagerGridCount(s).go-s.time>3.9"));
 assert.ok(run('JSON.stringify(flightCamera(0))===JSON.stringify(chaseCam(0))'));
});

test('a mid-orbit reload preserves rematch framing and time',()=>{
 const run=rematch();
 run(`for(let i=0;i<189;i++)updateWagerRace(1/30);
 const before=JSON.stringify(flightCamera(0)),time=s.time;
 save();startPilot('classic');`);
 assert.ok(run("wagerGridCameraActive()&&wagerState().time===time&&before===JSON.stringify(flightCamera(0))"));
});

function winner(late){
 const run=wagerVisit();
 run(`reach('door');reply('watch');reach('offer');reply('sign');reach(null);
 doAction('launch');finishApproach();
 const s=wagerState(),h=wagerRival(),gate=wagerGate(0);
 flight.pos=wagerGrid();h.pos=hollisGrid();stageWagerGrid();startWagerLap(s);
 s.passed=21;s.time=74;s.gateStart=69;
 // Desktop pilot's measured gap in the penultimate leg, or a near tie.
 s.rivalPassed=${late?20:21};
 s.rivalArc=${late?'496.63':'foundersRivalLeg(21).lengths.at(-1)-10'};
 if(${late})callWagerWing(s,20);
 s.previous=V.sub(gate.pos,gate.gateAxis);flight.pos=V.add(gate.pos,gate.gateAxis);
 updateWagerRace(1/30);`);
 assert.ok(run("s.phase==='won'&&wagerFinishCameraActive()"));
 return run;
}

test('a near tie frames both racers as they cross and cuts to the seat at three seconds',()=>{
 const run=winner(false);
 run(`updateWagerRace(1/30);
 const view=flightCamera(0);
 const framed=pos=>{
  const [x,y,z]=view.basis.map(axis=>V.dot(axis,V.sub(pos,view.eye)));
  const lens=z*Math.tan(view.fov/2);
  return z>10&&Math.abs(x)<lens&&Math.abs(y)<.45*lens;
 };`);
 assert.ok(run('s.rivalPassed===22&&framed(h.pos)&&framed(flight.pos)'));
 run('updateWagerRace(3)');
 assert.ok(run('!wagerFinishCameraActive()&&JSON.stringify(flightCamera(0))===JSON.stringify(chaseCam(0))'));
});

test('a trailing racer completes the last bend without cutting across a firing platform',()=>{
 const run=winner(true);
 run(`const batteries=world.filter(e=>e.foundersBattery);
 function checkFinish(){
  const t=s.time,c=flightCamera(0),rivalShot=t>=3.36&&t<15;
  const subject=rivalShot?h:flight,relative=V.sub(subject.pos,c.eye);
  if(V.dot(V.unit(relative),c.basis[2])<.999||V.len(relative)>100)return 'off subject';
  if(batteries.some(e=>dist(e.pos,h.pos)<e.r+h.r||dist(e.pos,c.eye)<e.r))return 'battery overlap';
  updateWagerRace(1/30);
  return '';
 }`);
 assert.ok(run('s.payout.interfered&&batteries.length>0'));
 for(let i=0;i<18*30;i++)assert.equal(run('checkFinish()'),'',i/30+' s');
 assert.ok(run('s.rivalPassed===22&&s.payout.turnAt>5&&s.payout.turnAt<9'));
 run('renderer.cam=flightCamera(0);leaveFlightBroadcast()');
 assert.ok(run('!flight.broadcastReturn&&!wagerFinishCameraActive()&&JSON.stringify(flightCamera(0))===JSON.stringify(chaseCam(0))'));
});
