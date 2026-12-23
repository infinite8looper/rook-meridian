// Start from a live patrol checkpoint with a damaged projector and a hostile in range.
import assert from 'node:assert/strict';

export default async function review(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor('ui.deck?.threat?.contact&&!ui.deck.threat.hidden',8000);
 assert.ok(await read('!projectorOnline()'));
 await play.tap('Delete');
 await play.waitFor('!target()');
 const state=await read(`(()=>{
  const b=ui.deck.threat,r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  return {x,y,hit:document.elementFromPoint(x,y)===b,fit:b.scrollWidth<=b.clientWidth,
   id:b.contact.id,label:b.textContent,line:radio.line};
 })()`);
 assert.ok(state.hit&&state.fit,JSON.stringify(state));
 assert.match(state.label,/HOSTILES? · (LEFT|RIGHT|UP|DOWN|AFT|FWD) · .*TARGET/);
 await play.shot('radio');
 if(process.env.TAP)await play.touch(state.x,state.y);
 else await play.clickSelector('.deck-threat');
 await play.waitFor('!!target()',1500);
 assert.equal(await read('target().id'),state.id);
 assert.equal(await read('radio?.line'),state.line);
 await play.waitFor(`Array.from(ui.querySelectorAll('canvas')).some(c=>c.title.includes('hostile'))`,1800);
 await play.shot('marked');
 play.assertNoErrors();
}
