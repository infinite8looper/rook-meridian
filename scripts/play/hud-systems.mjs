// Test keyboard swaps, the cockpit and the two live ship readers.
import assert from 'node:assert/strict';
export default async function hudSystems(play){
 const click=a=>play.clickSelector('[data-action="'+a+'"]');
 await play.waitFor("mode==='home'");
 await click('options');await click('bindings');await click('bind:KeyN');
 await play.tap('KeyJ');
 assert.equal(await play.evaluate("pilotKey('KeyN')+pilotKey('KeyJ')"),'JN');
 await click('bind:F2');await play.tap('KeyO');
 await play.shot('bindings');
 await play.tap('Escape');await play.tap('Escape');
 await play.freeFlight();
 const visible=async()=>{
  const data=await play.evaluate(`(()=>{
   const bar=ui.querySelector('.flight-strip'),r=bar.getBoundingClientRect();
   const nav=ui.querySelector('.maneuvers').getBoundingClientRect();
   const overlap=Math.min(nav.bottom,r.bottom)>Math.max(nav.top,r.top)&&Math.min(nav.right,r.right)>Math.max(nav.left,r.left);
   return {readings:[...bar.querySelectorAll('b')].map(el=>el.textContent),shown:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&getComputedStyle(bar).visibility==='visible',overlap};
  })()`);
  assert.ok(data.shown&&!data.overlap&&data.readings.length===4&&data.readings.every(v=>/^\d+%$/.test(v)),JSON.stringify(data));
 };
 await play.shot('first');await visible();
 await play.keyDown('KeyN');
 assert.ok(await play.evaluate("keys.has('KeyJ')&&!keys.has('KeyN')"));
 await play.keyUp('KeyN');
 assert.ok(await play.evaluate("!keys.has('KeyJ')"));
 await play.stage(()=>{radio=null});
 await play.stage(()=>{
  flight.view='cockpit';flight.throttle=.36;
  window.testContact=world.find(e=>e.model!=null&&e.kind==='traffic'&&!e.dead&&!e.docked);
  if(!testContact)throw Error('No test traffic');
  testContact.pos=V.add(flight.pos,V.mul(flight.direction[2],280));focusId=testContact.id;
 });
 await play.wait(280);await play.shot('front');await visible();
 assert.ok(await play.evaluate("getComputedStyle(projectorLayer).zIndex*1>getComputedStyle(ui.orderPlate).zIndex*1"));
 assert.equal(await play.evaluate("ui.orderPlate.parts.cap.textContent"),'O');
 await play.tap('KeyO');
 assert.ok(await play.evaluate("flight.auto===testContact.id"));
 await play.tap('Escape');
 await click('inspectship:self');await play.waitFor("!!ui.querySelector('.scope-pin')");
 await play.shot('own');
 const box=await play.evaluate("ui.querySelector('.scope-view canvas').getBoundingClientRect().toJSON()");
 const x=box.x+box.width/2,y=box.y+box.height/2;
 await play.drag(x,y,x+box.width*.29,y-40,{steps:10,ms:300});
 await play.clickSelector('.scope-pin');
 await play.shot('rotated');
 await play.clickSelector('.scope-pin:nth-of-type(3)');
 await play.shot('boost');
 assert.ok(await play.evaluate("ui.querySelector('.scope-info').textContent.includes(hardwareSpec('thruster').name)"));
 assert.ok(await play.evaluate("!mouse.fire&&!mouse.steer&&!!ui.querySelector('.scope-info strong')"));
 await play.clickSelector('.scope-close');await click('inspectship:target');
 await play.clickSelector('.scope-pin');
 await play.shot('target');await play.tap('Escape');
 await play.stage(()=>{flight.showSchematic=true;updateTargetPanel()});
 await play.keyDown('KeyV');await play.wait(250);await play.shot('rear');await visible();await play.keyUp('KeyV');
 await play.tap('F5');await play.wait(300);await play.shot('chase');await visible();
 await play.tap('Backspace');await play.wait(200);await play.shot('fold');await visible();
}
