// From amber-route's inbound Northwake save after the Broken Oath introduction.
import assert from 'node:assert/strict';
export default async function portControl(play){
 const read=play.evaluate;
 const click=async selector=>{await play.clickSelector(selector);await play.wait(320)};
 const act=a=>click('[data-action="'+a+'"]');
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&!flight.sequence&&!transit&&!warp");
 await play.tap('KeyM');await play.waitFor("page==='map'");
 await act('navlevel:local');
 const directory=async open=>{
  if(await read("document.querySelector('#chartDirectory').open")!==open)await click('#chartDirectory summary');
 };
 const visible=()=>read("Array.from(document.querySelectorAll('#chartDirectory .navlist button')).filter(e=>e.offsetWidth>0).map(e=>e.textContent)");
 await directory(true);
 const entries=await visible();
 assert.ok(entries.includes('Indigo Rest Station'));
 await click('#navfilter');await play.insertText('indigo rest s');await play.wait(300);
 assert.deepEqual(await visible(),['Indigo Rest Station']);
 await click('#chartDirectory .navlist button:not([style*="display: none"])');
 await directory(true);
 assert.deepEqual(await visible(),['Indigo Rest Station']);
 await click('#navfilter');
 for(let i=0;i<13;i++)await play.tap('Backspace');
 assert.deepEqual(await visible(),entries);
 await directory(false);
 const info=await read("document.querySelector('.navdata').textContent");
 assert.match(info,/Broken Oath · \+60.*Eligible/);
 await play.shot('indigo-dock');play.assertNoErrors();
}
