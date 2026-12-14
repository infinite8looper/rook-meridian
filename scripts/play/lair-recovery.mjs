// Reuse the campaign's actual hull, supplies, clock and checkpoint.
// Trigger one controlled loss to exercise both recorder controls.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {paperControl} from './kez-ticket.mjs';

export default async function recovery(play){
 const press=paperControl(play),read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 const before=await play.stage(()=>{
  const s=lairState(),record=lairDeckRecord();
  const row={paid:record.credits,bots:record.bots,bats:record.bats,credits:p.credits,seconds:s.timeLeft,
   cup:p.wardOrder?.cup?.route,cell:p.cellCustody,
   core:s.coreCheckpoint&&{credits:s.coreCheckpoint.credits,seconds:s.coreCheckpoint.mission.expeditionState.timeLeft}};
  takeHit(1e6,'pulse');
  return row;
 });
 await play.waitFor("mode==='dead'&&!!ui.querySelector('.lair-recorder')");
 await play.shot('record');
 assert.equal(await read("ui.innerText.includes('Retry from the upper lock')"),!!before.core);
 assert.ok(await read("ui.querySelector('.lair-recorder').scrollWidth<=innerWidth"));
 const deck=!!process.env.DECK;
 await press(deck?'lairdeck':'respawn');
 await play.waitFor(deck?"mode==='station'&&p.port===ferryName":"mode==='flight'&&!flight.sequence");
 await play.shot('return');
 const pilot=await read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
 await writeFile(join(play.output,'return.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 assert.equal(pilot.credits,deck?before.paid:before.core?.credits??Math.max(0,before.credits-250));
 assert.equal(pilot.wardOrder?.cup?.route,before.cup);
 assert.equal(pilot.cellCustody,deck||before.core?undefined:before.cell);
 if(deck){
  assert.equal(pilot.bots,before.bots);assert.equal(pilot.bats,before.bats);
  assert.ok(pilot.mission.deckRetry&&!pilot.mission.apertureLost);
 }else{
  assert.ok(Math.abs((before.core?.seconds??before.seconds)-pilot.mission.expeditionState.timeLeft)<1);
  if(before.core)assert.equal(pilot.mission.expeditionState.phase,'passage');
 }
 await play.loadSave(pilot);
 assert.equal(await read('p.port'),deck?'Battleship Night Ferry':null);
 if(deck){
  await press('launch');await play.waitFor("mode==='flight'&&!flight.sequence",26000);
  assert.ok(await read("lairState().timeLeft>595&&!p.cellCustody&&!p.mission.cellTaken"));
  await play.shot('departure');
 }
 play.assertNoErrors();
}
