// Use amber-berth.json with the five press interceptors returning to the lift.
import assert from 'node:assert/strict';
export default async function amberBerth(play){
 await play.loadSave(process.env.AMBER_PILOT);
 const read=play.evaluate;
 assert.ok(await read("target()?.amberRest"));
 await play.tap('F3');
 await play.waitFor("pilotBerthQueue()?.ship&&pilotBerthQueue().remaining>0&&!radio?.time",60000);
 const first=await read("pilotBerthQueue()");
 play.note(JSON.stringify(first));await play.shot('holding');
 await play.waitFor("pilotBerthQueue()?.ahead<"+first.ahead+"&&pilotBerthQueue()?.ship",35000);
 const second=await read("pilotBerthQueue()");
 play.note(JSON.stringify(second));await play.shot('next');
 assert.notEqual(first.ship,second.ship);
 await play.waitFor("pilotBerthQueue()?.ahead<=2",45000);
 const lock=await read(`(()=>{
  const mouth=berthFrame(getE(flight.dockingWait)).mouth;
  return {alignment:V.dot(V.unit(V.sub(mouth,flight.pos)),flight.direction[2]),speed:V.len(flight.vel)};
 })()`);
 play.note(JSON.stringify(lock));await play.shot('doors');
 assert.ok(lock.alignment>.99&&lock.speed<1,'Hold position facing the doors');
 await play.waitFor("mode==='approach'&&flight.sequence?.kind==='dock'",90000);
 await play.shot('released');
 await play.waitFor("mode==='station'&&p.port==='Bruchsal Base'",30000);
 play.assertNoErrors();
}
