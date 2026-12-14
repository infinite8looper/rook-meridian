// Run with ROOK_PHONE=1, --width 390 --height 844 and the Sable Anchor pilot.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
export default async function phoneTurn(play){
 const read=play.evaluate;
 const turn=async(w,h)=>{
  await play.phoneScreen(w,h);
  await play.waitFor('innerWidth==='+w+'&&innerHeight==='+h+'&&turningPhone==='+String(w<h));
  await play.wait(180);
 };
 await play.waitFor("mode==='home'&&document.querySelector('#phone-turn[open]')");
 await play.shot('upright');
 await play.tap('Escape');
 assert.ok(await read("turningPhone&&document.querySelector('#phone-turn').open"));
 await turn(844,390);
 await play.shot('home');
 await play.loadSave(process.env.AMBER_PILOT);
 await play.shot('station');
 await play.clickSelector('[data-action="launch"]');
 await play.waitFor("mode==='approach'&&flight.sequence.t>1.1");
 await turn(390,844);
 const t=await read("flight.sequence.t");
 await play.shot('turn');
 await play.wait(650);
 assert.equal(await read("flight.sequence.t"),t);
 await turn(844,390);
 await play.waitFor("flight.sequence?.t>=2.95");
 await play.shot('projector');
 await play.waitFor("mode==='flight'",18000);
 await play.shot('flight');
 await play.touchDown(423,99);
 assert.ok(await read("touchPress!=null"));
 await turn(390,844);
 await play.touchUp();
 const snapshot="JSON.stringify([simTime,flight.pos,flight.vel,gameClock])";
 const frozen=await read(snapshot);
 await play.tap('ArrowRight');await play.wait(600);
 assert.equal(await read(snapshot),frozen);
 assert.ok(await read("!keys.size&&!touchPress&&!touchShot&&!mouse.fire&&!mouse.steer&&!secondTouch&&flightPointer===null"));
 await turn(667,375);
 await play.wait(400);
 assert.notEqual(await read(snapshot),frozen);
 assert.ok(await read("mode==='flight'&&flight.view==='cockpit'"));
 await play.shot('small');
 await play.touchDown(333,99);await play.touchUp();
 await play.wait(180);
 await play.shot('resumed');
 // Use the same real job setup as the phone gallery, then tap its live
 // timer. A mounted but covered clock should fail this check.
 const source=readFileSync(new URL('../previews/cockpit.js',import.meta.url),'utf8');
 await read('(async()=>{'+source+'\nawait cockpitPreview({panel:"clock"});return true})()');
 await play.wait(250);
 await play.shot('courier');
 const clock=await read(`(()=>{
  const b=ui.querySelector('.deck-center .courier-clock'),r=b.getBoundingClientRect();
  const x=r.x+r.width/2,y=r.y+r.height/2;
  return {x,y,w:r.width,h:r.height,clear:document.elementFromPoint(x,y)===b};
 })()`);
 play.note(JSON.stringify(clock));
 assert.ok(clock.clear&&clock.w>=44&&clock.h>=44);
 await play.touch(clock.x,clock.y);
 await play.waitFor("page==='cargo'&&!!ui.querySelector('.courier-waybill')");
 await play.shot('waybill');
 play.assertNoErrors();
}
