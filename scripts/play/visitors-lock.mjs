// Chapter 11, prison-landing.json. Kade has the first berth.
import assert from 'node:assert/strict';
export default async function visitorsLock(play){
 await play.loadSave(process.env.AMBER_PILOT);
 const read=play.evaluate;
 const approach=await read(`(()=>{
  const k=expeditionShip('kade'),port=target(),b=berthFrame(port);
  return {ahead:dist(flight.pos,k.pos),rook:V.dot(flight.direction[2],V.unit(V.sub(b.mouth,flight.pos))),
   kade:-V.dot(V.basis(k.yaw,k.pitch)[2],b.axis),message:reliefTelemetry()};
 })()`);
 play.note(JSON.stringify(approach));
 assert.ok(approach.ahead>40&&approach.rook>.999&&approach.kade>.99);
 assert.match(approach.message,/Dock to queue/);
 await play.shot('first');
 await play.tap('F3');
 await play.waitFor("expeditionState().prisonArrival.waiting",2000);
 assert.match(await read('reliefTelemetry()'),/dock queued/);
 await play.shot('queued');
 await play.waitFor("mode==='approach'&&flight.sequence.kind==='dock'",12000);
 assert.equal(await read("expeditionShip('kade')?.docked"),true);
 await play.shot('ours');
 await play.waitFor("mode==='station'&&p.port==='Prison Station Mitchell'",15000);
 play.assertNoErrors();
}
