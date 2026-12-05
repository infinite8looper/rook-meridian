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
 await play.hold('KeyS',1300);
 const idle=await play.sample('after holding S');
 assert.ok(idle.throttle<.05,'S did not close the throttle: '+idle.throttle);
 await play.keyDown('KeyW');await play.wait(300);
 const held=await play.sample('W held');
 assert.ok(held.keys.includes('KeyW'),'The game keydown listener did not register KeyW');
 await play.wait(1500);await play.keyUp('KeyW');await play.wait(1500);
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
 await play.drag(cx,cy,cx+330,cy-90,{ms:350,release:false});
 const steering=await play.sample('left button held, dragging right');
 assert.ok(steering.mouse.steer,'Left button did not engage steering');
 await play.wait(1100);await play.mouseUp('left');
 const turned=await play.sample('after steering drag');
 assert.ok(!turned.mouse.steer,'Steering stayed engaged after the button came up');
 assert.ok(turn(turned.yaw,fast.yaw)>.25,'Yaw did not change under the drag: '+fast.yaw+' -> '+turned.yaw);
 assert.ok(Math.abs(turned.pitch-fast.pitch)>.03,'Pitch did not change under the drag');

 // Fire guns with the right button while a frame sequence is taken.
 await play.mouseMove(cx,cy);await play.wait(400);
 const before=await play.sample('before firing');
 await play.mouseDown('right');await play.wait(250);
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
 await play.wait(1600);await play.keyDown('KeyJ');await play.wait(350);
 const keyboardFire=await play.sample('J held');await play.keyUp('KeyJ');
 assert.ok(keyboardFire.counts.playerBolts>0,'J did not fire the guns');

 // Afterburner on Tab.
 await play.keyDown('Tab');await play.wait(1500);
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
