// Start just inside Meridian on the homeward side of the Ashby crossing.
// Record first contact, then let the attackers reach Ward without interference.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export default async function juniperEscort(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&surveyedCustody()&&!transit&&!warp&&!flight.sequence",20000);
 if(await read("custodyState().phase==='inbound'")){
  await play.tap('KeyN');await play.tap('F4');
  await play.waitFor("homeboundState().laneMarked&&obj()?.kind==='lane'",90000);
  await play.tap('KeyN');await play.tap('F3');
 }
 await play.waitFor("custodyState().phase==='ambush'&&!!p.mission.juniperCheckpoint",80000);
 const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
 assert.equal(pilot.mission.transport.phase,'ambush');
 await writeFile(join(play.output,'junction.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 await play.shot('junction');
 assert.ok(await read('juniperCoverReading()?.pursuer'));
 await play.waitFor("mode==='menu'&&page==='slateDiversion'||mode==='dead'||custodyState().phase==='outbound'",120000);
 await play.shot('result');
 assert.equal(await read("page"),'slateDiversion');
 await play.clickSelector('[data-action="retryslatedock"]');
 await play.waitFor("mode==='flight'&&!!homeboundWing()&&!!juniperCoverReading()?.pursuer");
 assert.equal(await read("world.filter(e=>e.custodyRole&&!e.custodyAlly&&!e.dead).length"),4);
 const saved=pilot.mission.juniperCheckpoint;
 assert.deepEqual(await read('[p.credits,p.bots,p.bats,p.mission.prisoner]'),[saved.credits,saved.bots,saved.bats,true]);
 await play.shot('retry');play.assertNoErrors();
}
