// Use an earned juniper-fight-0 pilot. Observe a real strike without
// overriding the simulation clock, the targeting solution or any damage.
import assert from 'node:assert/strict';
import {sightPixels} from './sable-launch.mjs';

export default async function canopyImpact(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&flight.view==='cockpit'&&projectorOnline()&&!projectorIgnition()");
 const sample=async key=>{
  const frame=await read(`({time:simTime,hull:p.hull,shield:p.shield,hit:flight.projectorHitAt,
   fault:projectorInterference(),online:projectorOnline(),light:(${sightPixels})()})`);
  play.note(key+' '+JSON.stringify(frame));
  await play.shot(key);
  return frame;
 };
 const start=await sample('before');
 await play.waitFor('flight.projectorHitAt>'+start.time+'&&projectorInterference()?.hit>.25',45000,20);
 const impact=await sample('impact');
 assert.ok(impact.fault?.hit>0&&impact.online,'the strike should briefly disrupt the working projector');
 assert.ok(impact.shield<start.shield||impact.hull<start.hull,'missing corresponding damage');
 await play.waitFor('simTime-flight.projectorHitAt>.45',15000,30);
 const after=await sample('recovered');
 assert.ok(!after.fault?.hit&&after.online&&after.light.reticle>0,'the sight did not return');
 play.assertNoErrors();
}
