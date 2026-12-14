// Take a second look from an earned outbound-blockade checkpoint. Keep
// the flight clock and the radio running while each launch comes and goes.
import assert from 'node:assert/strict';

export default async function crossing(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 assert.equal(await read('expeditionState().phase'),'blockade');
 const names=['Dipper','Linnet','Little May'],seen=new Set();
 let final;
 for(let i=0;i<600;i++){
  const row=await read(`(()=>{
   const s=p.mission?.expeditionState;
   if(!s?.prisonEscape||mode!=='flight')return {interrupted:mode};
   return {phase:s.phase,hull:p.hull/maxHull(),shield:p.shield,boats:expeditionShips().filter(e=>e.rescueBoat!=null).map(e=>[e.rescueBoat,e.name]),
    orders:rescueOrders(),escaped:s.evacuated||[],lost:s.lost.filter(q=>/^boat[0-2]$/.test(q))};
  })()`);
  assert.ok(!row.interrupted,'Interrupted during crossing · '+row.interrupted);
  for(const [i,name] of row.boats){
   assert.equal(name,names[i]);
   if(seen.has(name))continue;
   assert.ok(row.orders[1].includes(name));
   const shown=`[...document.querySelectorAll('#comms:not(.hidden) .boat-call,.deck-notice')].some(e=>e.offsetWidth&&e.textContent.includes('${name}'))`;
   await play.waitFor(shown,3000,25);
   seen.add(name);play.note(JSON.stringify(row));await play.shot('crossing-'+i);
  }
  if(row.phase==='evacuate'&&!row.boats.length){final=row;break}
  // Flying straight under fire can destroy even the refitted Lintel.
  // Spend its actual stores with the same keys available to the player.
  if(row.hull<.70)await play.tap('KeyG');
  else if(row.shield<65)await play.tap('KeyF');
  await play.wait(150);
 }
 assert.ok(final,'Greyfin did not take the channel');
 play.note(JSON.stringify(final));await play.shot('bridge');
 assert.equal(seen.size,3);
 assert.equal(final.escaped.length+final.lost.length,3);
 assert.deepEqual(final.orders,['Listen to Greyfin’s bridge channel.',final.escaped.length+' of 3 boats clear · '+final.lost.length+' lost']);
 play.assertNoErrors();
}
