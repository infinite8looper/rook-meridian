// Start from a live patrol checkpoint with a hostile in range. A radio call must
// not hide the attacker: the order plate names it, and one press marks it.
import assert from 'node:assert/strict';

export default async function review(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor('radio?.time>0&&world.some(e=>!e.dead&&radioThreat(e)&&dist(e.pos,flight.pos)<1500)',20000);
 await play.tap('Delete');
 await play.waitFor(`!target()&&currentTask()?.action.command==='select'&&ui.orderPlate`,8000);
 const state=await read(`(()=>{
  const b=ui.orderPlate.parts.button,r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  return {x,y,hit:b.contains(document.elementFromPoint(x,y)),fit:b.scrollWidth<=b.clientWidth,
   label:ui.orderPlate.innerText,line:radio?.line};
 })()`);
 assert.ok(state.hit&&state.fit,JSON.stringify(state));
 await play.shot('radio');
 if(process.env.TAP)await play.touch(state.x,state.y);
 else await read('ui.orderPlate.parts.button.click()');
 await play.waitFor('target()&&radioThreat(target())',1500);
 assert.ok(state.label.includes(await read('contactName(target())')),state.label);
 assert.equal(await read('radio?.line'),state.line);
 await play.shot('marked');
 play.assertNoErrors();
}
