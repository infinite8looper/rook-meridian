// Use an earned Kestrel at Sable Anchor. Fly into the radiation band,
// then click a resolved rock through the actual forward pane.
import assert from 'node:assert/strict';

export default async function sableContact(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("p.port==='Padua Base'&&ship().mooring==='medium'"));
 await play.clickSelector('[data-action="launch"]');
 await play.waitFor("flight.sequence?.kind==='launch'",15000);
 await play.waitFor("mode==='flight'&&!flight.sequence",20000);
 await play.wait(240);
 const q=await read(`[...renderer.projectorContacts.keys()]
  .filter(e=>e.kind==='rock'&&(innerWidth<720||projectorSample.glass.split(',').includes(String(e.id))))
  .map(e=>({id:e.id,name:e.name,...renderer.project(e.pos)}))
  .filter(e=>e.z>0&&e.x>.28&&e.x<.72&&e.y>.2&&e.y<.51)
  .sort((a,b)=>a.z-b.z)[0]`);
 play.note(JSON.stringify(q)||'no selectable rock');
 assert.ok(q);
 const [w,h]=await read('[innerWidth,innerHeight]');
 await play.click(q.x*w,q.y*h);
 await play.waitFor("radiationReading().band>0",5000);
 await play.wait(400);
 await play.shot('selected');
 const state=()=>read("[focusId,target()?.name,projectorSample.glass.split(',').includes(String(focusId)),lookingBack()]");
 assert.deepEqual(await state(),[q.id,'Courier Veil fragment',true,false]);
 await play.keyDown('KeyV');await play.wait(800);await play.shot('behind');
 assert.deepEqual(await state(),[q.id,q.name,true,true]);
 await play.keyUp('KeyV');await play.wait(400);await play.shot('restored');
 assert.deepEqual(await state(),[q.id,q.name,true,false]);
 play.assertNoErrors();
}
