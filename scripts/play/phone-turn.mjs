// Run with ROOK_PHONE=1, --width 390 --height 844 and the Sable Anchor pilot.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
export default async function phoneTurn(play){
 const read=play.evaluate;
 const turn=async(w,h,viewport=h,reverse=false)=>{
  await play.phoneScreen(w,h,reverse,viewport);
  await play.waitFor('innerWidth==='+w+'&&innerHeight==='+viewport+'&&turningPhone==='+String(w<h));
  await play.wait(180);
 };
 await play.waitFor("mode==='home'&&document.querySelector('#phone-turn[open]')");
 await play.shot('upright');
 const button=await read(`(()=>{
  const b=document.querySelector('#turn-fullscreen'),r=b.getBoundingClientRect();
  const available=!!(document.fullscreenEnabled&&document.documentElement.requestFullscreen&&screen.orientation?.lock);
  const x=r.x+r.width/2,y=r.y+r.height/2;
  return {available,hidden:b.hidden,x,y,height:r.height,clear:document.elementFromPoint(x,y)===b};
 })()`);
 assert.equal(button.hidden,!button.available);
 if(button.available){
  assert.ok(button.clear&&button.height>=44);
  if(process.env.TURN_FULLSCREEN){
   await play.touch(button.x,button.y);
   await play.waitFor('!!document.fullscreenElement');
   await play.wait(500);
   await play.shot('landscape-request');
   assert.ok(await read('innerWidth>innerHeight||turningPhone'));
   await read('document.exitFullscreen()');
   await turn(390,844);
  }
 }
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
 await turn(844,390,390,true);
 await play.touchUp();
 assert.ok(await read("!turningPhone&&!touchPress&&!touchShot&&flightPointer===null&&!mouse.steer"));
 await play.touchDown(423,99);
 assert.ok(await read("touchPress!=null"));
 await turn(390,844);
 await play.touchUp();
 const snapshot="JSON.stringify([simTime,flight.pos,flight.vel,gameClock])";
 const frozen=await read(snapshot);
 await turn(390,844,280);
 await play.shot('upright-short');
 assert.ok(await read("document.querySelector('#phone-turn .turn-help').getBoundingClientRect().bottom<=innerHeight"));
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
 // Test the projected controls at their actual touch locations. Bounds
 // alone miss keys clipped by a neighbouring panel or a scroll container.
 const tapKey=async action=>{
  const key=await read(`(()=>{
   const b=ui.querySelector('.flight-console [data-action="console:${action}"]'),r=b.getBoundingClientRect();
   const x=r.x+r.width/2,y=r.y+r.height/2;
   return {x,y,w:r.width,h:r.height,clear:b.contains(document.elementFromPoint(x,y))};
  })()`);
  play.note(action+' '+JSON.stringify(key));
  assert.ok(key.clear&&key.w>=44&&key.h>=44,action);
  await play.touch(key.x,key.y);
  await play.waitFor(action==='close'?'!flight.consolePage':"flight.consolePage==='"+action+"'");
  await play.wait(450);
 };
 async function checkControls(prefix){
  let row;
  for(const name of ['Helm','Combat','Nav','Ship','Mounts','close']){
   await tapKey(name);
   if(name==='close')break;
   await play.shot(prefix+'-'+name);
   const controls=await read(`[...ui.querySelectorAll('.flight-console :is(button,input)')].map(b=>{
    const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    const hit=dy=>b.contains(document.elementFromPoint(x,y+dy));
    return {label:b.dataset.action||b.type,x,y,w:r.width,h:r.height,clear:hit(0)&&hit(-21)&&hit(21)};
   })`);
   row??=controls[0].y;
   assert.ok(Math.abs(row-controls[0].y)<3,name+' moved the page tabs');
   for(const b of controls)assert.ok(b.w>=44&&b.h>=44&&b.clear,name+' '+JSON.stringify(b));
   if(name==='Helm'){
    const slider=controls.find(b=>b.label==='range');
    if(prefix==='wide'){
     await play.touchDown(slider.x,slider.y);
     try{
      await play.waitFor('flight.throttle>.45&&flight.throttle<.55');
      await turn(844,390,390,true);
     }finally{await play.touchUp()}
     assert.ok(await read("flight.throttle>.45&&flight.throttle<.55&&!turningPhone"));
     await turn(844,390);
    }
    const high=await read('flight.throttle<.5');
    await play.touch(slider.x+slider.w*(high ? .22 : -.22),slider.y);
    await play.waitFor(high?'flight.throttle>.65&&flight.throttle<.8':'flight.throttle>.2&&flight.throttle<.35');
   }
  }
 }
 await checkControls('small');
 await turn(844,390);
 await checkControls('wide');
 await turn(667,375,275,true);
 await checkControls('short');
 await turn(667,375);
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
