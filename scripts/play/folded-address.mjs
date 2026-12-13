// Start with an earned address-reverse.json from --folded-address.
import assert from 'node:assert/strict';

export default async function foldedAddress(play){
 const read=play.evaluate;
 const click=async action=>{await play.clickSelector('[data-action="'+action+'"]');await play.wait(400)};
 await play.loadSave(process.env.AMBER_PILOT);
 const record='[p.kesselAddress,p.folioCustody,p.ondaAccount,p.cedarTagChoice,p.credits]';
 const saved=await read(record);
 assert.ok(['copy','original'].includes(saved[0]));
 assert.equal(saved[1],'Kade');
 await play.waitFor("!!ui.querySelector('.address-reading .reverse')");
 assert.equal(await read('p.mission.addressBack'),true);
 await play.shot('calls');
 await click('kessel:turn');
 assert.equal(await read('p.mission.addressBack'),false);
 assert.ok(await read("!!ui.querySelector('.pencil-six')"));
 await play.shot('address');
 await click('kessel:next');
 for(let i=0;i<6&&await read("lastPortTab==='kessel'");i++)await click('kessel:next');
 assert.equal(await read('p.mission.step'),1);
 await click('log');
 const pages=await read(`(()=>{
  const pair=ui.querySelector('.address-pages');
  if(!pair)return [];
  pair.closest('details').open=true;
  pair.scrollIntoView({block:'center'});
  return [...pair.children].map(el=>[el.querySelector('strong').textContent,el.classList.contains('carbon')]);
 })()`);
 assert.deepEqual(pages,['Bellfoundry Row','Sunday calls'].map(text=>[text,saved[0]==='copy']));
 await play.wait(350);await play.shot('both');
 assert.deepEqual(await read(record),saved);
 play.assertNoErrors();
}
