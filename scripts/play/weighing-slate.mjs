// Use either of the two emil-slate.json pilot exports.
import assert from 'node:assert/strict';

export default async function weighingSlate(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.clickSelector('[data-action="dock:kessel"]');
 await play.waitFor("!!ui.querySelector('.emil-writing')");
 const read=play.evaluate;
 const strokes="Array.from(ui.querySelectorAll('.emil-writing path'))";
 const visible=()=>read(strokes+".filter(e=>+getComputedStyle(e).opacity>0).length");
 const count=await read(strokes+".length");
 assert.ok(count>50);
 await play.wait(750);
 const partial=await visible();
 if(!await read("matchMedia('(prefers-reduced-motion: reduce)').matches"))assert.ok(partial>0&&partial<count);
 await play.shot('writing');
 await play.waitFor(strokes+".every(e=>+getComputedStyle(e).opacity>0)");
 await play.shot('written');
 assert.ok(await read("Array.from(ui.querySelectorAll('.emil-writing svg')).every(e=>e.getBoundingClientRect().right<=innerWidth)"));
 await play.clickSelector('.slate-transcript summary');await play.wait(240);
 const words=await read("ui.querySelector('details[open].slate-transcript p').textContent");
 assert.equal(count,words.replace(/\s/g,'').length);
 assert.match(words,await read("p.kesselReading==='stop'")?/I’ve let go/:/won’t put him in the book/);
 await play.shot('text');play.assertNoErrors();
}
