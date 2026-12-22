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
