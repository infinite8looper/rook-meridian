// Use cedar-shield or cedar-feed-4 with the compiled driver at 1440 by
// 900. Run separately from cedar-canvas so readback cannot bias timing.
import assert from 'node:assert/strict';

export default async function cedarPass(play){
 await play.loadSave(process.env.AMBER_PILOT);
 if(await play.evaluate("p.mission.expeditionState.phase==='berth'")){
  await play.tap('KeyN');
  await play.waitFor("target()?.name===\"Takase's Arch\"");
  await play.shot('berth');
  await play.tap('F3');
  await play.waitFor("mode==='approach'||flight.auto!=null");
  await play.measureRate(1700,'At the shaft');
  await play.shot('ring');
  await play.measureRate(2500,'Under the lamps');
  await play.shot('passage');
  await play.waitFor("mode==='station'&&p.port===\"Takase's Arch\"",60000);
  await play.shot('desk');
  return play.assertNoErrors();
 }
 await play.wait(1720);
 await play.shot('under');
 const scene=await play.evaluate(`(()=>{
  const rock=Landmarks.cedarFoundation();
  return [rock.p.length/9,rock.materialScale,rock.canvasTileScale,flight.view,mode,p.mission.expeditionState.phase];
 })()`);
 play.note(JSON.stringify(scene));
 assert.deepEqual(scene,[37524,.3,.0072,'cockpit','flight','siege']);
 await play.measureRate(2200,'Cliff');await play.shot('arc');
 await play.measureRate(3000,'Turn');await play.shot('turn');
 play.assertNoErrors();
}
