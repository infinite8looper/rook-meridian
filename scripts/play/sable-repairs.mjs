// Use a real, damaged pilot at Sable Anchor (the First Water arrival).
import assert from 'node:assert/strict';
export default async function repairs(play){
 const read=play.evaluate;
 const click=async action=>{
  const selector='[data-action="'+action+'"]';
  await read("document.querySelector('"+selector+"').scrollIntoView({block:'center'})");
  await play.wait(220);await play.clickSelector(selector);await play.wait(650);
 };
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("p.port==='Padua Base'&&p.hull<maxHull()"));
 await click('dock:concourse');await play.wait(650);await play.shot('concourse');
 await click('dock:market');await play.shot('market');
 await click('service');await play.shot('damage');
 const checkHull=()=>read("!!counter.view?.extra&&counter.view.el===document.getElementById('modelbox')&&!!document.querySelector('.bay-vessel canvas')");
 assert.ok(await checkHull());
 const [angle,zoom,cost,credits]=await read("[counter.heading,counter.zoom,supplies().repair[1],p.credits]");
 await click('orbit:left');await click('orbit:in');await play.shot('inspection');
 play.note(await read('JSON.stringify([counter.heading,counter.zoom,p.ship,ship().name,p.hull,supplies().repair[1]])'));
 assert.notEqual(await read('counter.heading'),angle);
 assert.notEqual(await read('counter.zoom'),zoom);
 await click('supply:repair');
 assert.deepEqual(await read("[p.hull===maxHull(),p.credits,supplies().repair[1]]"),[true,credits-cost,0]);
 assert.ok(await checkHull());
 await play.shot('repaired');
 await click('dock:bar');await play.shot('lesson');
 await click('swim:0/0');await play.shot('retry');
 await click('swim:0/1');await play.shot('float');
 assert.equal(await read('p.swimSchool.stroke'),1);
 play.assertNoErrors();
}
