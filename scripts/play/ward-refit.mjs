// Second Chapter Eleven loadout. Start from the actual repair-berth
// conversation and pay for the work before the convoy departs.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {paperControl} from './kez-ticket.mjs';

export default async function refit(play){
 const press=paperControl(play),read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 const state='[p.plateQuestion,p.up.armor,p.up.drive,p.credits,p.hull,maxHull(),p.mission.step]';
 const before=await read(state);
 assert.equal(before[0],'aunt');
 assert.equal(before[6],4);
 await press('service');await play.shot('arrival');
 await press('upgrade:armor');await press('upgrade:drive');
 await play.wait(650);await play.shot('refit');
 const after=await read(state);
 assert.deepEqual(after.slice(0,4),['aunt',before[1]+1,before[2]+1,before[3]-900*(before[1]+1)-750*(before[2]+1)]);
 assert.ok(after[4]===after[5]&&after[5]>before[5]);
 const pilot=await read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
 await play.loadSave(pilot);
 assert.deepEqual(await read(state),after);
 await writeFile(join(play.output,'refitted.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 play.note(JSON.stringify({before,after}));play.assertNoErrors();
}
