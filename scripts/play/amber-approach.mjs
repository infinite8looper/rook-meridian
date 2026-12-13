// Supply the earned guide.json from campaign-driver --amber-crossing.
import assert from 'node:assert/strict';

export default async function review(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&!flight.sequence");
 assert.ok(await read("expeditionState().phase==='guide'&&expeditionState().margravineSurvey"));
 await play.tap('KeyN');
 await play.waitFor("target()===expeditionPortal('hole','Leeds')");
 const range=()=>read("dist(flight.pos,expeditionPortal('hole','Leeds').pos)");
 const initial=await range();
 await play.tap('F3');
 await play.waitFor("flight.auto===target().id&&flight.autoMode==='goto'");
 await play.shot('approach');
 // A second request during spin-up used to restart the drive.
 await play.waitFor("flight.charge>0");
 await play.tap('F3');
 await play.waitFor("flight.cruise&&flight.speed>400",12000);
 await play.tap('F3');await play.wait(300);
 assert.ok(await read("flight.cruise&&flight.autoMode==='goto'&&!transit"));
 await play.shot('cruise');
 await play.waitFor("expeditionState().phase==='intercept'",65000);
 assert.ok(await read("flight.auto==null&&!transit&&!expeditionCrossing(expeditionPortal('hole','Leeds'))"));
 play.note('Approach '+Math.round(initial)+' m to '+Math.round(await range())+' m');
 await play.shot('hold');
 play.assertNoErrors();
}
