// A real Willow Reach save at the six-passenger decision, before the reply.
// The port jump at the end isolates the mail check from the campaign flight.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';

export default async function smallChange(play){
 const read=play.evaluate,press=paperControl(play),choice=process.env.TAP?'return':'supper';
 const snapshot=async name=>{
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  await writeFile(play.output+'/'+name+'.json',JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  return pilot;
 };
 await play.loadSave(process.env.AMBER_PILOT);
 const credits=await read('p.credits');
 await press('dock:bar');
 await press('weigh:desk');
 await snapshot('rack');await play.shot('rack');
 await press('brass:lift-3');await press('brass:lift-2');
 await press('brass:open');await play.wait(500);await play.shot('start');
 assert.ok(await read('counter.view.rig.angle>.15'));
 await press('brass:mass-0');await press('brass:mass-1');
 await play.wait(960);await play.shot('over');
 assert.ok(await read('counter.view.rig.angle<-.08'));
 await play.loadSave(await snapshot('half'));
 await press('dock:bar');await press('brass:open');
 assert.equal(await read('willowMass(p.weighHouse.bits)'),150);
 await press('brass:mass-1');await press('brass:mass-2');await press('brass:mass-3');
 await play.wait(1050);await play.shot('balanced');
 assert.ok(await read('Math.abs(counter.view.rig.angle)<.001'));
 await press('brass:count-14');await play.shot('paper');
 await press('brass:count-13');await play.shot('choice');
 await press('brass:'+choice);await play.shot('paid');
 assert.equal(await read('p.weighHouse.ticket'),choice);
 assert.equal(await read('p.credits'),credits);
 const pilot=await snapshot('paid');
 Object.assign(pilot,{port:'Manhattan',system:'New York',mission:null,chapter:13,loc:null});
 await play.loadSave(pilot);
 await press('dock:bar');await snapshot('envelope');await press('brass:post');await play.shot('post');
 assert.ok(await read('p.weighHouse.post&&!p.weighHouse.collected'));
 play.assertNoErrors();
}
