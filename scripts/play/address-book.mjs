// Use a completed Silver Anchor return trip with an earlier visit to Lantern Anchor.
import assert from 'node:assert/strict';
export default async function book(play){
 const read=play.evaluate;
 const click=async a=>{await play.clickSelector('[data-action="'+a+'"]');await play.wait(480)};
 await play.loadSave(process.env.WATCH_PILOT);
 const before=await read('[routeEnd,p.credits,p.rep]');
 await click('log');await click('addresses');
 await play.shot('people');
 const locate=async name=>await read("Array.from(ui.querySelectorAll('.address-place button')).find(b=>decodeURIComponent(b.dataset.action).includes("+JSON.stringify(name)+"))?.dataset.action");
 const there=await locate('Curacao');
 assert.ok(there);
 await click(there);
 assert.ok(await read("page==='map'&&mapChoice==='Cortez'&&chart.level==='sector'"));
 await play.shot('away');await click('back');
 await click(await locate('Manhattan'));
 assert.ok(await read("page==='map'&&chart.level==='local'&&chartSelectedContact().name==='Manhattan'"));
 await play.shot('here');await click('back');
 await click('addressview:brokers');await play.shot('brokers');
 await play.clickSelector('.address-search');await play.insertText('broken oath');await play.wait(400);
 assert.equal(await read("ui.querySelectorAll('.address-cards article:not([hidden])').length"),1);
 await play.shot('filtered');
 const broker=await locate('Mactan Base');assert.ok(broker);
 await click(broker);await play.shot('introduction');
 await click('back');assert.ok(await read("addressView==='brokers'&&ui.querySelectorAll('.address-cards article:not([hidden])').length===1"));
 await click('back');assert.ok(await read("page==='log'"));
 await click('back');assert.ok(await read("mode==='station'"));
 assert.deepEqual(await read('[routeEnd,p.credits,p.rep]'),before);
 play.assertNoErrors();
}
