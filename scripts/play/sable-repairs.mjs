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
 const checkShadow=async room=>{
  const bounds=await read(`(()=>{
   const {shadows,parked}=dockVista,{width:w,height:h}=shadows;
   const data=shadows.getContext('2d').getImageData(0,0,w,h).data;
   let top=h,bottom=-1;
   for(let i=3;i<data.length;i+=4){
    if(!data[i])continue;
    const y=Math.floor(i/(4*w));top=Math.min(top,y);bottom=y;
   }
   return {top,bottom,height:h,deck:Math.floor(parked.pad.back*h)};
  })()`);
  play.note(JSON.stringify({room,...bounds}));
  assert.ok(bounds.top<=bounds.bottom&&bounds.top>=bounds.deck,'shadow must remain on the deck');
  // Isolate the cast shadow from the rock lining and the moving sky.
  // Keep the actual model in place so its silhouette cannot confound the pair.
  if(process.env.SHADOW_PAIR==='1'){
   try{
    await read("dockVista.shadows.style.visibility='hidden'");
    await play.wait(80);
    await play.shot(room+'-unshadowed');
   }finally{
    await read("dockVista.shadows.style.removeProperty('visibility')");
   }
  }
 };
 await click('dock:concourse');await play.wait(650);await play.shot('concourse');
 await checkShadow('concourse');
 await click('dock:market');await play.shot('market');
 await click('service');await play.shot('damage');
 await checkShadow('repairs');
 const checkHull=()=>read("!!counter.view?.extra&&counter.view.el===document.getElementById('modelbox')&&!!document.querySelector('.bay-vessel canvas')");
 const checkPin=()=>read(`(()=>{
  const v=counter.view,pin=v.pin,worn=weakestFitting();
  if(!worn)return !pin&&!document.querySelector('.service-pin');
  if(!pin||pin.socket!==worn.socket||pin.tag.hidden||!pin.tag.textContent.includes(worn.name))return false;
  const hit=modelRenderer.project(pin.pos),value=k=>parseFloat(pin.tag.style.getPropertyValue(k));
  return Math.abs(value('--dx')+22-hit.x*v.el.clientWidth)<1&&
   Math.abs(value('--dy')+v.el.clientHeight-36-hit.y*v.el.clientHeight)<1;
 })()`);
 assert.ok(await checkHull());
 assert.ok(await checkPin());
 const [angle,zoom,cost,credits]=await read("[counter.heading,counter.zoom,supplies().repair[1],p.credits]");
 await click('orbit:left');await click('orbit:in');await play.shot('inspection');
 assert.ok(await checkPin());
 play.note(await read('JSON.stringify([counter.heading,counter.zoom,p.ship,ship().name,p.hull,supplies().repair[1]])'));
 assert.notEqual(await read('counter.heading'),angle);
 assert.notEqual(await read('counter.zoom'),zoom);
 await click('supply:repair');
 assert.deepEqual(await read("[p.hull===maxHull(),p.credits,supplies().repair[1]]"),[true,credits-cost,0]);
 assert.ok(await checkHull());
 await play.shot('repaired');
 if(await read("weakestFitting()?.socket==='launcher'")){
  const index=await read('p.launcherOwned.indexOf(p.secondary)');
  await click('repairlauncher:'+index);
  assert.ok(await read('weakestFitting()?.socket!=="launcher"'));
  assert.ok(await checkPin());
  await play.shot('fitting-serviced');
 }
 await click('dock:bar');await play.shot('lesson');
 await click('swim:0/0');await play.shot('retry');
 await click('swim:0/1');await play.shot('float');
 assert.equal(await read('p.swimSchool.stroke'),1);
 play.assertNoErrors();
}
