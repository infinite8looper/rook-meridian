// Replay an earned buoy checkpoint with real taps. Stage only the observer
// after checking the receiver. The tender follows its own clock and berth.
import {parseArgs} from 'node:util';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {reviewControls} from './control-review.mjs';

const {values:{build,out,from}}=parseArgs({options:{from:{type:'string'},build:{type:'string',default:'dist'},out:{type:'string',default:'dist/review/night-sort'}}});
const pilot=from&&JSON.parse(await readFile(from,'utf8')).pilot;
assert.ok(pilot?.slot==='classic'&&pilot?.mission?.fieldSurvey?.readings.source&&pilot.mission.fieldSurvey.post&&!pilot.hearthPost,'Use an unsent Hearth weather archive from the buoy');
await reviewControls({build,out,port:35996},async({width,tab,ev,click,shot})=>{
  await ev(`localStorage.setItem(slotKey('classic'),${JSON.stringify(JSON.stringify(pilot))})`);
  await click('campaigns');await click('slot:classic');
  await tab.waitFor("mode==='flight'&&!!hearthPacket()",12000);
  const nav=async()=>{await click('console:Helm');await click('console:Nav')};
  await nav();await click('console:Receiver');await shot('receiver');
  await click('post:track');
  assert.ok(await ev('target()?.hearthPacket'));
  await nav();await click('flightcmd:KeyP');
  await tab.waitFor("radio?.speaker?.includes('Ira Noll')",3500);
  await click('console:Receiver');await click('post:send');
  await tab.waitFor("p.hearthPost?.early",3000);
  await click('console:close');
  console.log(width,'forecast sent');
  const observe=async (position,offset)=>ev(`(()=>{
    const frame=berthFrame(laneRoutePort('Manhattan'));
    flight.pos=mountToWorld([${position}],frame.mouth,frame.basis,1);
    const view=V.unit(V.sub(mountToWorld([0,0,${offset}],frame.mouth,frame.basis,1),flight.pos));
    flight.yaw=Math.atan2(view[0],view[2]);flight.pitch=Math.asin(view[1])-.065;
    flight.roll=flight.speed=flight.throttle=0;flight.direction=V.basis(flight.yaw,flight.pitch);
  })()`);
  // Keep both ends of the approach in the narrow portrait field of view.
  await observe(width===390?[-243,85,158]:[-175,68,210],width===390?58:105);
  await tab.waitFor("hearthPacket()?.npcPort?.phase==='approach'",60000);
  await shot('approach');
  await tab.waitFor("hearthPacket()?.npcPort?.age>hearthPacket()?.npcPort?.duration*.64",10000);
  await shot('inbound');
  await tab.waitFor('p.hearthPost.arrived&&!hearthPacket()',24000);
  await tab.waitFor("document.querySelector('.deck-notice')?.textContent.includes('Night Sort has landed')",4000);
  await shot('landed');
  // Compare in the shared plane of the instrument, before the seat rolls.
  assert.ok(await ev(`(()=>{
   const notice=document.querySelector('.deck-notice'),keys=document.querySelector('.deck-center .flight-console');
   return notice.offsetParent===keys.offsetParent&&notice.offsetHeight>0&&keys.offsetHeight>0&&
    (notice.offsetLeft+notice.offsetWidth<=keys.offsetLeft||notice.offsetTop+notice.offsetHeight<=keys.offsetTop);
  })()`),'Controls cover the landing notice');
  assert.ok(await ev("step().fieldHandoff&&p.credits==="+pilot.credits));
  await observe([43,11,115],0);await shot('rim');
  await observe([-51,16,-116],0);await shot('reverse');
  console.log(width,'landed with archive still unpaid');
});
