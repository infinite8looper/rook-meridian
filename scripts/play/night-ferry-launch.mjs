// Start at recovery-complete.json, still aboard Night Ferry.
import assert from 'node:assert/strict';

export default async function nightFerryLaunch(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("mode==='station'&&laneRoutePort(p.port)?.recoveryFerry&&projectorIntegrity()>0"));
 await play.clickSelector('[data-action="launch"]');
 await play.waitFor("flight.sequence?.kind==='launch'");
 for(const [time,name] of [[.26,'seal'],[.85,'tracks'],[1.9,'grid'],[3.2,'labels'],[4.45,'scan'],[5.4,'outside']]){
  await play.waitFor(`!flight.sequence||flight.sequence.t>=${time}`,10000,20);
  const state=await read(`({
   cockpit:flight.view==='cockpit'&&!lookingBack(),boot:projectorIgnition(),
   forward:V.dot(flight.direction[2],renderer.cam.basis[2]),speed:V.dot(flight.vel,flight.direction[2]),
   open:shutterOpening(laneRoutePort(ferryName)),
   tag:projectorSample?.glass.split(',').includes(String(focusId))
  })`);
  play.note(JSON.stringify(state));
  assert.ok(state.cockpit&&state.forward>.9999&&state.speed>=0);
  if(time<1)assert.ok(state.open>0&&state.open<1&&state.speed===0);
  if(time>1.4)assert.equal(state.open,1);
  if(time<2.4)assert.ok(!state.tag&&state.boot.labels===0);
  if(name==='labels')assert.ok(state.boot.labels>0&&state.boot.wires===0);
  if(name==='scan')assert.ok(state.boot.wires>0&&state.boot.wires<1);
  if(time>3.75)assert.ok(state.tag);
  await play.shot(name);
 }
 await play.waitFor("mode==='flight'");
 assert.ok(await read("flight.view==='cockpit'&&!lookingBack()&&target()?.recoveryFerry"));
 if(!await read('inLairPocket()'))return;
 await play.waitFor('carrierDropFeedAvailable()');
 await play.wait(800);
 assert.ok(await read("!flightBroadcastName()&&flight.view==='cockpit'&&ui.dataset.broadcast==='false'"));
 await play.shot('released');
 const click=action=>play.clickSelector('[data-action="'+action+'"]');
 await click('console:Helm');
 await play.waitFor("flight.consolePage==='Helm'&&flight.consoleLean>.99");
 await click('console:Ship');
 await play.waitFor("flight.consolePage==='Ship'");
 await play.wait(400);
 await play.shot('controls');
 await click('flightcmd:launchFeed');
 await play.waitFor("carrierDropCameraActive()&&ui.dataset.broadcast==='true'");
 await play.shot('relay');
 await click('resumeflightview');
 await play.wait(300);
 assert.ok(await read("!flightBroadcastName()&&!flight.broadcastReturn&&flight.view==='cockpit'"));
 await play.shot('cockpit');
}
