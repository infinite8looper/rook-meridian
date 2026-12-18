// AMBER_PILOT points to a Night Ferry pilot on the plasma sortie's launch deck.
import assert from 'node:assert/strict';
export default async function trial(play){
 await play.loadSave(process.env.AMBER_PILOT);
 const read=play.evaluate;
 async function press(selector){
  if(process.env.ROOK_TOUCH!=='1')return play.clickSelector(selector);
  const point=await read(`(()=>{
   const el=document.querySelector(${JSON.stringify(selector)});
   el.scrollIntoView({block:'center'});
   const r=el.getBoundingClientRect();
   return [r.left+r.width/2,r.top+r.height/2];
  })()`);
  await play.touch(...point);
 }
 const action=key=>press('[data-action="'+key+'"]');
 const state='JSON.stringify([p.credits,p.mounts,p.weaponStandby,p.gunStock])';
 const before=await read(state);
 await play.shot('deck');
 await action('armtab:guns');
 const wind=await read("U.guns.findIndex(g=>g.name==='Windrow Mk II')");
 await play.waitFor(`!!ui.querySelector('[data-action="pickware:${wind}"]')`);
 await action('pickware:'+wind);
 await play.waitFor("ui.querySelector('.prodhead h2')?.textContent==='Windrow Mk II'");
 await press('.gun-trial summary');
 await play.waitFor("!!ui.querySelector('.gun-trial[open]')");
 await read("ui.querySelector('.gun-trial').scrollIntoView({block:'center'})");
 await play.shot('trial');
 assert.ok(await read("Array.from(ui.querySelectorAll('.gun-trial, .gun-trial table, .product')).every(e=>e.scrollWidth<=e.clientWidth+1)"));
 assert.match(await read("ui.querySelector('.gun-trial tbody').innerText"),/Fitted[\s\S]+(Replace gun 1|Fill slot)/);
 assert.equal(await read(state),before);
}
