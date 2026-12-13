// Load an earned cedar-supper export. Both accounts keep the original roll.
import assert from 'node:assert/strict';

export default async function liftDesk(play){
 const read=play.evaluate;
 const click=async key=>{await play.clickSelector('[data-action="'+key+'"]');await play.wait(350)};
 await play.loadSave(process.env.AMBER_PILOT);
 const report='[p.folioCustody,p.ondaAccount,p.cedarTagChoice,p.notebook[ondaBookKey].silverRoll,p.notebook[ondaBookKey].silverWire,p.credits,p.log]';
 const saved=await read(report);
 assert.equal(saved[0],'Kade');
 assert.match(saved[4],/Kaoru Imai[\s\S]*Aki’s set is still quiet/);
 await click('log');
 await click('silverroll');
 await play.shot('reply');
 assert.ok(await read("page==='notebook'&&notebookChoice===ondaBookKey&&ui.querySelector('.silver-roll')?.open"));
 assert.ok(await read(`(()=>{
  const el=ui.querySelector('.lift-reply'),r=el.getBoundingClientRect();
  return r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.left+12,r.top+16));
 })()`));
 const names=await read("Array.from(ui.querySelectorAll('.silver-roll li'),li=>[li.firstChild.textContent.trim(),!!li.querySelector('strong')])");
 assert.deepEqual(names,saved[3].map(([name])=>[name,name==='Kaoru Imai']));
 await read("ui.querySelector('.silver-roll summary').scrollIntoView({block:'start'})");
 await play.wait(300);await play.shot('roll');
 await click('back');
 assert.equal(await read('page'),'log');
 assert.deepEqual(await read(report),saved);
 play.assertNoErrors();
}
