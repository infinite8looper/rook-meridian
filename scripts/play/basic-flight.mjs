/* First play scenario: enter Free Flight and fly with real keys and a real
   mouse. Nothing is staged; every change below is caused by an input event.
     node scripts/play-driver.mjs --scenario scripts/play/basic-flight.mjs --output <dir> [--canvas] */
import assert from 'node:assert/strict';
export const name='basic-flight';
const turn=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));

export default async function basicFlight(play){
 const cx=Math.round(play.width/2),cy=Math.round(play.height*.42);
 await play.freeFlight();
 const start=await play.sample('start');
 assert.equal(start.mode,'flight');assert.equal(start.view,'cockpit');
 await play.shot('01-cockpit');

 // Throttle: S down to zero, then W up to full.
 await play.keyDown('KeyS');
 try{await play.waitFor('flight.throttle<.05',45000)}finally{await play.keyUp('KeyS')}
 const idle=await play.sample('after holding S');
 assert.ok(idle.throttle<.05,'S did not close the throttle: '+idle.throttle);
 await play.keyDown('KeyW');await play.wait(300);
 const held=await play.sample('W held');
 assert.ok(held.keys.includes('KeyW'),'The game keydown listener did not register KeyW');
 try{await play.waitFor('flight.throttle>.95 && flight.speed>'+ (idle.speed+20),45000)}finally{await play.keyUp('KeyW')}
 const fast=await play.sample('after holding W');
 assert.ok(!fast.keys.includes('KeyW'),'KeyW stayed down after keyup');
 assert.ok(fast.throttle>.95,'W did not open the throttle: '+fast.throttle);
 assert.ok(fast.speed>idle.speed+20,'Speed did not rise with throttle: '+idle.speed+' -> '+fast.speed);

 // Mouse wheel trims the throttle.
 await play.mouseMove(cx,cy);await play.wheel(120);await play.wheel(120);await play.wait(150);
 const trimmed=await play.sample('after two wheel notches down');
 assert.ok(trimmed.throttle<fast.throttle-.1,'Wheel did not trim the throttle: '+trimmed.throttle);
 await play.wheel(-120);await play.wheel(-120);

 // Steer: hold the left button and drag right and slightly up.
 await play.drag(cx,cy,cx+Math.round(play.width*.23),cy-Math.round(play.height*.1),{ms:350,release:false});
 const steering=await play.sample('left button held, dragging right');
 assert.ok(steering.mouse.steer,'Left button did not engage steering');
 // A right-button press during a left drag must fire without releasing the helm.
 await play.mouseDown('right');
 try{
  await play.waitFor("mouse.steer && mouse.fire && bolts.some(b=>b.who==='player')",30000);
  await play.sample('firing during a steering drag');
 }finally{await play.mouseUp('right')}
 await play.waitFor("mouse.steer && !mouse.fire",10000);
 const yaw=fast.yaw,pitch=fast.pitch;
 try{
  await play.waitFor(`Math.abs(Math.atan2(Math.sin(flight.yaw-(${yaw})),Math.cos(flight.yaw-(${yaw}))))>.25 && Math.abs(flight.pitch-(${pitch}))>.03`,45000);
 }finally{await play.mouseUp('left')}
 const turned=await play.sample('after steering drag');
 assert.ok(!turned.mouse.steer,'Steering stayed engaged after the button came up');
 assert.ok(turn(turned.yaw,fast.yaw)>.25,'Yaw did not change under the drag: '+fast.yaw+' -> '+turned.yaw);
 assert.ok(Math.abs(turned.pitch-fast.pitch)>.03,'Pitch did not change under the drag');

 // Fire guns with the right button while a frame sequence is taken.
 await play.mouseMove(cx,cy);await play.wait(400);
 const before=await play.sample('before firing');
 await play.mouseDown('right');await play.waitFor("bolts.some(b=>b.who==='player')",30000);
 const frames=await play.sequence('firing',8,160);
 const firing=await play.sample('right button held');
 await play.mouseUp('right');
 await play.sheet('02-firing-sheet',frames);
 assert.ok(firing.mouse.fire,'Right button did not engage the trigger');
 assert.ok(firing.counts.playerBolts>0,'No player shots in flight while firing');
 assert.ok(firing.energy<before.energy,'Weapon energy did not fall while firing');
 await play.wait(900);
 const quiet=await play.sample('trigger released');
 assert.ok(!quiet.mouse.fire,'Trigger stayed engaged after the button came up');

 // J fires the guns from the keyboard.
 await play.waitFor("!bolts.some(b=>b.who==='player')",30000);
 await play.keyDown('KeyJ');await play.waitFor("bolts.some(b=>b.who==='player')",30000);
 const keyboardFire=await play.sample('J held');await play.keyUp('KeyJ');
 assert.ok(keyboardFire.counts.playerBolts>0,'J did not fire the guns');

 // Afterburner on Tab.
 await play.keyDown('Tab');await play.waitFor('flight.boost && flight.speed>'+ (fast.speed+10),45000);
 const burn=await play.sample('Tab held');await play.keyUp('Tab');
 assert.ok(burn.boost,'Tab did not light the afterburner');
 assert.ok(burn.speed>fast.speed+10,'Afterburner did not add speed: '+fast.speed+' -> '+burn.speed);

 // Views: cockpit, cockpit rear window (hold V), chase (F5), chase looking back (hold V).
 await play.keyDown('KeyV');await play.wait(500);
 const rearCockpit=await play.sample('V held in cockpit');await play.shot('03-cockpit-rear');await play.keyUp('KeyV');
 assert.ok(rearCockpit.rearLook,'V did not look back');
 await play.tap('F5');await play.wait(900);
 const chase=await play.sample('after F5');await play.shot('04-chase');
 assert.equal(chase.view,'chase','F5 did not switch to the chase view');
 await play.keyDown('KeyV');await play.wait(500);
 await play.sample('V held in chase');await play.shot('05-chase-rear');await play.keyUp('KeyV');
 await play.tap('F5');await play.wait(600);
 const back=await play.sample('after second F5');
 assert.equal(back.view,'cockpit','Second F5 did not return to the cockpit');

 await play.measureRate(2000,'at speed after the view changes');
 play.assertNoErrors();
}
