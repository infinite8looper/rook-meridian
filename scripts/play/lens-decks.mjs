// Close inspection only. The initial launch runs in real time. Each later
// viewpoint places the pilot off an inhabited deck in the same system.
import assert from 'node:assert/strict';
import {placePlayer} from './staging.mjs';

export default async function decks(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.clickSelector('[data-action="launch"]');
 await play.waitFor("mode==='flight'&&!flight.sequence",18000);
 await play.keyDown('KeyV');
 for(const type of ['A','B'])for(const side of [-1,1]){
  const pos=await play.stage((type,side)=>{
   const port=world.find(e=>e.lensDocks===type);
   const b=cobaltDockFrame(port,2,null);
   const block=Landmarks.lensFragment(type).decks.find(d=>d.side===side&&d.k===2);
   focusId=port.id;
   return mountToWorld([block.x,block.y,block.z+95],b.mount,b.basis,1);
  },type,side);
  await placePlayer(play,{pos,speed:0,throttle:0});
  await play.wait(850);
  assert.ok(await play.evaluate("lookingBack()&&flight.view==='cockpit'&&dist(flight.pos,"+JSON.stringify(pos)+")<2"));
  await play.shot(type+(side===1?'-east':'-west'));
  if(type==='A'&&side===-1){
   const lights="Landmarks.lensQuarter('A').rooms.slice(0,5).map(r=>Number(lensRoomLit(r,worldClock))).join('')";
   const initial=await play.evaluate(lights);
   await play.waitFor(lights+"!=='"+initial+"'",50000);
   await play.wait(120);
   play.note('Sable windows '+initial+' → '+await play.evaluate(lights));
   await play.shot('A-shift');
  }
 }
 await play.keyUp('KeyV');
 play.assertNoErrors();
}
