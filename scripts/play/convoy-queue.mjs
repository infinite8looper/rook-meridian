// Use convoy-survey-hole-queued.json. Each control starts from the same
// exported order. Reload the game's own autosave after each cancellation.
import assert from 'node:assert/strict';
export default async function review(play){
 const read=play.evaluate;
 for(const [name,code] of [['dock','F3'],['manual','Escape'],['goto','F2'],['cross',null]]){
  await play.loadSave(process.env.AMBER_PILOT);
  await play.waitFor("flight.gateQueued&&currentManeuver()==='dock'&&ui.querySelector('[data-mode=dock]').getAttribute('aria-pressed')==='true'",2500);
  assert.equal(await read("heldDockOrder().target===bellHole()"),true);
  if(code){
   if(code!=='Escape')await play.tap('KeyN');
   await play.tap(code);await play.wait(150);
   const state=await read("JSON.parse(localStorage.getItem(slotKey(p.slot)))");
   assert.ok(!state.loc.queuedDock,'Order saved after '+name);
   await play.loadSave(state);
   assert.ok(await read("!flight.gateQueued&&currentManeuver()!=='dock'&&!transit"),name);
   await play.shot('cancel-'+name);
  }else{
   await play.shot('queued');
   await play.waitFor("!!transit",35000);
   await play.shot('crossing');
   await play.waitFor("p.system==='Leeds'&&!transit&&p.mission.step===6",30000);
   assert.ok(await read("!flight.gateQueued&&!heldDockOrder()"));
   await play.shot('through');
  }
 }
 play.assertNoErrors();
}
