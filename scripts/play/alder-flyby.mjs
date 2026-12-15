// Break formation by hand at the first pressure loss and slide out to
// port. All movement uses normal flight controls. No stage or camera edits.
import assert from 'node:assert/strict';
export default async function alderFlyby(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 const state=`(()=>{
  const f=flight,e=passageShip('lead'),s=p.mission.passage;
  if(!e||mode!=='flight')return {mode};
  const v=V.sub(e.pos,f.pos),[x,y,z]=f.direction.map(a=>V.dot(v,a));
  return {mode,age:s.age,at:s.ventAt,view:f.view,auto:f.auto,range:V.len(v),speed:V.len(f.vel),
    throttle:f.throttle,yaw:Math.atan2(x,z),pitch:Math.atan2(y,z),turn:ship().turn*prefs.sens};
 })()`;
 const log=async()=>{const s=await read(state);play.note(JSON.stringify(s));return s};
 await play.waitFor("mode==='flight'&&flight.autoMode==='formation'");
 await log();
 await play.waitFor("mode==='dead'||p.mission.passage.ventAt!=null",150000);
 const start=await log();
 assert.equal(start.view,'cockpit');
 await play.keyDown('KeyS');
 await play.tap('Escape');
 await play.keyDown('KeyA');
 await play.hold('ArrowDown',90);
 await play.hold('ArrowRight',1000*(start.yaw+.23)/start.turn);
 await play.keyUp('KeyS');
 for(const name of ['bank','pass','plume','clear']){
  const s=await log();
  assert.equal(s.view,'cockpit');
  assert.ok(!s.auto);
  if(name==='bank'||name==='pass')assert.ok(s.speed>25);
  if(name==='pass')await play.keyUp('KeyA');
  await play.shot(name);
  const delta=s.yaw+(name==='bank'?.43:0);
  if(Math.abs(delta)>.07)await play.hold(delta>0?'ArrowRight':'ArrowLeft',Math.min(430,1000*Math.abs(delta)/s.turn));
  await play.wait(name==='bank'?60:380);
 }
 play.assertNoErrors();
}
