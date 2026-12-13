// Use an earned wall-feed-2 or city-supply-1 pilot. Only the two losses
// are staged. Both recoveries use the visible flight recorder controls.
import assert from 'node:assert/strict';

export default async function sphereRecording(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&!!expeditionState().sphereRecord");
 const state='p.mission.expeditionState';
 const count=await read(state+'.sphereRecord.count');
 const original=await read('('+state+'.innerCheckpoint||'+state+'.outerCheckpoint).loc.pos');
 const destroy=async()=>{
  await play.stage(()=>{takeHit(1e6,'laser')});
  await play.waitFor("mode==='dead'&&page==='loss'");
 };
 await destroy();
 await play.wait(400);
 await play.shot('recorder');
 await play.clickSelector('[data-action="retrysphere"]');
 await play.waitFor("mode==='flight'");
 assert.equal(await read(state+'.sphereRecord.count'),count);
 assert.ok(await read('dist(flight.pos,'+state+'.sphereRecord.pilot.loc.pos)<200'));
 await play.shot('resume');
 await destroy();
 await play.clickSelector('[data-action="respawn"]');
 await play.waitFor("mode==='flight'");
 assert.ok(await read('!'+state+'.sphereRecord&&dist(flight.pos,'+JSON.stringify(original)+')<200'));
 await play.shot('restart');
 play.assertNoErrors();
}
