// A witness camera around the actual watch ship, using drawContact and
// the active flight renderer. Run with and without --canvas.
import assert from 'node:assert/strict';

export default async function vigilant(play){
 await play.freeFlight();
 await play.waitFor("mode==='flight'&&world.some(e=>e.gateWatch)");
 const identity=await play.stage(()=>{
  const watch=world.find(e=>e.gateWatch);
  const axes=V.basis(watch.yaw,watch.pitch,watch.roll||0);
  const point=v=>mountToWorld(v,watch.pos,axes,watch.scale);
  flightBroadcastName=()=>watch.name;
  flightCamera=()=>lookAt(point(window.watchView),point([0,.18,0]),.81,axes[1]);
  window.watchView=[3.9,1.52,2.7];
  return [watch.name,watch.model,watch.scale];
 });
 assert.deepEqual(identity,['CV Vigilant',36,34]);
 for(const [name,eye] of [['bow',[3.9,1.52,2.7]],['side',[-4.1,.04,.2]],['stern',[2.15,1.3,-4.75]]]){
  await play.stage(v=>{window.watchView=v},eye);
  await play.wait(750);
  await play.shot(name);
 }
}
