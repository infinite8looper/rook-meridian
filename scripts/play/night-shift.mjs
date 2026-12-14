// Use an earned, docked chapter-six export. The driver loads a temporary copy.
import assert from 'node:assert/strict';

export default async function review(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 const press=async action=>{
  const selector='[data-action="'+action+'"]';
  const query='ui.querySelector('+JSON.stringify(selector)+')';
  await play.waitFor('!!'+query+'&&!'+query+'.disabled');
  await read(query+'.scrollIntoView({block:"center",behavior:"instant"});true');
  await play.wait(240);await play.clickSelector(selector);await play.wait(400);
 };
 assert.equal(await read('mode'),'station');
 const lead=await read('nightShiftLead()');
 assert.ok(lead,'Use the breakfast, post-filed, water-paid or shift-filed export');
 await press('dock:dispatch');
 await play.shot('dispatch');
 if(!await read('p.port===pumpPort')){
  await press('shiftchart');
  assert.ok(await read("page==='map'&&world.find(e=>e.name===pumpPort).id===chart.selected&&!p.mission"));
  await play.shot('charted');
 }else if(lead==='recording'){
  await press('recoveryhandoff:listen');
  await play.waitFor('pumpMonitor?.stage>=2');
  await play.shot('crank');
 }else{
  // Use the private note even after the public board changes twice.
  await press('refreshjobs');await press('refreshjobs');
  const shortcut=await read(`Array.from(ui.querySelectorAll('[data-action^="commission:"]'))
    .find(b=>b.textContent.includes(nightShiftLead()==='payroll'?'Bring them back':'Lost consignment'))?.dataset.action`);
  assert.ok(shortcut);
  await press(shortcut);
  await play.shot('brief');
  if(lead==='payroll'){
   assert.ok(await read("ui.innerText.includes('night crew')"));
  }else{
   const index=shortcut.split(':')[1],accept='job:'+index;
   const free=()=>read('holdSize()-load()');
   const required=await read('jobs()['+index+'].steps[0].units');
   const quotes=()=>read(`Array.from(ui.querySelectorAll('[data-action^="clearhold:"]'),b=>({
     action:b.dataset.action,label:b.textContent
   }))`);
   let sales=0;
   while(await free()<required){
    assert.ok(await read(`ui.querySelector('[data-action="${accept}"]').disabled`));
    const choices=await quotes();
    const lot=(sales===0&&choices.find(o=>o.label.includes('Oxygen')))||choices.find(o=>o.label.includes('Food Rations'));
    assert.ok(lot,'Use a pilot carrying rations');
    const [, ,id,qty,total]=lot.action.split(',').map(Number);
    const before=await free(),credits=await read('p.credits');
    assert.ok(qty>0&&qty<=required-before);
    assert.equal(total,await read('counterQuote(U.goods['+id+']).sell')*qty);
    await press(lot.action);
    assert.equal(await free(),before+qty);
    assert.equal(await read('p.credits'),credits+total);
    assert.ok(!await read('p.mission'));
    await play.shot('sale-'+(++sales));
   }
   await press(accept);
   assert.equal(await read("p.mission.def.title"),'Lost consignment');
   await play.shot('ready');
  }
 }
 play.assertNoErrors();
}
