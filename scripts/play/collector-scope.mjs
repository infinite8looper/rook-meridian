// An earned Chapter 11 receiver-challenge save, just as Kade opens her call.
import assert from 'node:assert/strict';
export default async function collectorScope(play){
 await play.loadSave(process.env.AMBER_PILOT);
 const ready="target()?.rescueDish&&$('#sensortarget').dishScope";
 await play.waitFor(ready+"&&collectorDishPose(target()).age!=null",10000);
 for(const [name,age] of [['idle',1],['turn',4],['steady',5.6]]){
  await play.waitFor('collectorDishPose(target()).age>='+age,9000);
  const row=await play.evaluate(`(()=>{
   const panel=$('#sensortarget'),node=panel.rangeNode,screen=panel.closest('.deck-scroll');
   const pose=collectorDishPose(target());
   return {turn:pose.turn,age:pose.age,tick:panel.dishScope?.tick,range:node.textContent,
    projected:displayDistance(dist(target().pos,flight.pos)),
    visible:node.getBoundingClientRect().bottom<=screen.getBoundingClientRect().bottom};
  })()`);
  play.note(JSON.stringify(row));await play.shot(name);
  assert.ok(Number.isFinite(row.tick)&&row.visible,'Live profile and range fit above the bezel');
  assert.equal(row.range,row.projected);
  if(name==='turn')assert.ok(row.turn>0&&row.turn<1);
  else assert.equal(row.turn,name==='idle'?0:1);
 }
 await play.waitFor("expeditionState().phase!=='challenge'&&!$('#sensortarget').dishScope",25000);
 await play.shot('normal');play.assertNoErrors();
}
