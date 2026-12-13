// Stage a failed relay, then test the compiled HUD against the emergency
// save. The inbound Colorado checkpoint must have come from amber-route.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {game} from './seed-chapter.mjs';
export default async function laneRelease(play){
 const {pilot}=JSON.parse(await readFile(process.env.AMBER_PILOT,'utf8'));
 assert.ok(pilot.system==='Colorado'&&pilot.slot==='classic'&&!pilot.port&&!pilot.mission);
 const {run}=game({storage:new Map([['sirius.pilot.3.classic',JSON.stringify(pilot)]]),startFree:false});
 const seed=JSON.parse(run(`
  mountViewer=()=>{};renderPortVista=()=>{};startPilot('classic');
  const gate=world.find(e=>e.kind==='gate'&&e.destination==='New York');
  if(!plotLocalCourse(gate,true))throw Error('No course to Meridian');
  const ring=getE(flight.auto);
  if(ring.kind!=='lane')throw Error('Expected a relay on the approach');
  flight.pos=ring.pos.slice();transitStart(ring);
  while(transit&&dist(flight.pos,ring.pos)<55800)updateTransit(.05);
  if(!transit)throw Error('Lane ended early');
  damageLane(ring,200);updateTransit(.05);
  if(!releasedDestination()||transit||flight.auto)throw Error('Missed interruption');
  JSON.stringify(p);`));
 play.note('Staged loss of Red Mesa transmitter 55.8 km into the lane.');
 const read=play.evaluate,click=async action=>{await play.clickSelector('[data-action="'+action+'"]');await play.wait(360)};
 await play.loadSave(seed);
 const panel=async()=>{
  await play.waitFor('!!document.querySelector("#laneRelease:not([hidden])")');
  const state=await read('[flight.auto,flight.autoMode,flight.throttle,!!transit,releasedDestination()?.destination,flight.releasedCourse?.requestDock]');
  assert.deepEqual(state,[null,null,0,false,'New York',true]);
  assert.ok(await read(`[...document.querySelectorAll('#laneRelease button')].every(b=>{
   const r=b.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b;
  })`));
 };
 await panel();await play.shot('braking');
 await play.waitFor('flight.speed<1',9000);
 await play.shot('stopped');await play.tap('F1');await play.waitFor("page==='pause'");await click('home');await click('campaigns');await click('slot:classic');
 await panel();await play.shot('restored');
 if(process.env.AMBER_DISMISS){
  await click('dropcourse');assert.ok(await read("!flight.releasedCourse&&!flight.auto"));
  await play.shot('manual');
 }else{
  await click('resumecourse');
  assert.ok(await read("!flight.releasedCourse&&getE(flight.localCourse?.destination||flight.auto)?.destination==='New York'"));
  await play.shot('replotted');
  await play.waitFor("p.system==='New York'&&!transit&&!warp",150000);
  await play.shot('arrived');
 }
 play.assertNoErrors();
}
