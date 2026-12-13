// Load an earned arch-signed export before servicing the ship. The chart
// stays at 091° when the helmsman starts turning to the actual aperture.
import assert from 'node:assert/strict';

export default async function bearing(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 if(!await read('projectorOnline()')){
  const credits=await read('p.credits'),cost=await read('supplies().repair[1]');
  assert.ok(cost>0&&cost<=credits);
  await play.shot('fault');
  await play.clickSelector('.holo-repair');
  await play.shot('service');
  await play.clickSelector('[data-action="supply:repair"]');
  assert.equal(await read('p.credits'),credits-cost);
  assert.ok(await read('projectorOnline()&&!document.querySelector(".holo-warning")'));
  await play.shot('serviced');
 }
 await play.clickSelector('[data-action="launch"]');
 await play.waitFor("mode==='approach'&&projectorIgnition()?.labels>0",16000);
 await play.shot('scan');
 await play.waitFor("mode==='flight'&&!flight.sequence",18000);
 await play.wait(500);
 assert.equal(await read('Math.round(copiedChannelCourse()*180/Math.PI)'),91);
 assert.ok(await read('target()===archPortal()&&!archDepartureReady()'));
 assert.ok(await read('!projectorLayer.hidden&&projectorSample?.glass.split(",").includes(String(focusId))'));
 await play.shot('bearing');
 await play.tap('F3');
 await play.waitFor('Math.abs(normAngle(flight.yaw-copiedChannelCourse()))<.44',15000);
 await play.shot('turn');
 await play.wait(3100);
 await play.shot('aligned');
 play.assertNoErrors();
}
