// Use watch-messSlip.json, watch-messSignature.json or plasma-deck.json.
import assert from 'node:assert/strict';

export default async function workOrder(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 const click=async action=>play.clickSelector('[data-action="'+action+'"]');
 if(await read('inLairPocket()')){
  await click('wardOrder');
  await play.waitFor("!!document.querySelector('#ward-order[open]')");
  const [expected,charged,condition,fits]=await read(`(()=>{
   const page=document.querySelector('#ward-order'),slip=page.querySelector('.ward-bill');
   return [p.wardOrder.charges?.reduce((n,l)=>n+l.paid,0)||0,slip?.lastElementChild.innerText||'',
    page.textContent.includes('One of us'),page.scrollWidth<=page.clientWidth+1];
  })()`);
  assert.ok(condition&&fits);
  if(expected)assert.ok(charged.includes(await read('num('+expected+')')));
  await play.shot('order');
  if(charged){
   await read("document.querySelector('.ward-bill').scrollIntoView({block:'end'});true");
   await play.shot('bill');
  }
  await play.tap('Escape');
  await play.waitFor("mode==='station'&&lastPortTab==='concourse'");
 }else{
  await click(await read('wardVisitAvailable()')?'dock:wardVisit':'dock:lair');
  await play.waitFor("lastPortTab==='lair'");
  const line=()=>read("lairLine(lairRoom())");
  if(await line()==='messSlip'){
   assert.ok(await read("!!document.querySelector('.ward-print')&&!ui.querySelector('.ward-back')"));
   await play.wait(260);await play.shot('print');
   await click('lair:next');
   assert.equal(await line(),'messDebt');
   const reduced=await read('matchMedia("(prefers-reduced-motion:reduce)").matches');
   play.note('Reduced motion '+reduced);
   await play.shot('turn');
   await click('lair:next');
   const moving=await read("ui.getAnimations({subtree:true}).filter(a=>a.animationName?.startsWith('ward-')).length");
   assert.equal(moving,reduced?0:2);
   if(!reduced){
    await play.waitFor(`ui.getAnimations({subtree:true}).every(a=>!a.animationName?.startsWith('ward-')||a.currentTime>170)`);
    await play.shot('lift');
   }
   await play.wait(780);
  }
  assert.equal(await line(),'messSignature');
  assert.ok(await read("p.wardOrder.guarantee&&!!ui.querySelector('.ward-back')&&!ui.querySelector('.ward-back').textContent.includes('One of us')"));
  await play.shot('signed');
  assert.ok(await read(`(()=>{
   const paper=ui.querySelector('.ward-back').getBoundingClientRect(),action=ui.querySelector('[data-action="lair:next"]').getBoundingClientRect();
   return paper.left>=0&&paper.right<=innerWidth&&action.bottom<=innerHeight&&
    (paper.bottom<=action.top||paper.right<=action.left);
  })()`),'Slip or controls clipped');
 }
 play.assertNoErrors();
}
