// Take a second look from an earned outbound-blockade checkpoint. Keep
// the flight clock and the radio running while each launch comes and goes.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export default async function crossing(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 assert.equal(await read('expeditionState().phase'),'blockade');
 const names=['Dipper','Linnet','Little May'],seen=new Set(await read('expeditionState().evacuated?.map(i=>downriverNames[i])||[]'));
 const answer=process.env.LINNET==='answer';
 const key='document.querySelector(".linnet-key")';
 async function signal(phase){
  await play.waitFor(key+'?.dataset.phase==="'+phase+'"&&!'+key+'.disabled',5000,30);
  const {x,y,hit,label}=await read(`(()=>{
   const b=${key},r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
   return {x,y,hit:document.elementFromPoint(x,y)===b,label:b.textContent};
  })()`);
  play.note(JSON.stringify({phase,hit,x,y,label}));
  await play.shot('lamp-'+phase);
  assert.ok(hit,'Covered signal key · '+phase);
  if(process.env.TAP)await play.touch(x,y);else await play.click(x,y);
 }
 async function guide(){
  if(!await read('expeditionState().prisonEscape.linnet?.count')){
   await signal('first');
   await play.waitFor('expeditionState().prisonEscape.linnet.count===1');
   const pilot=await read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
   assert.equal(pilot.mission.expeditionState.prisonEscape.linnet.count,1);
   await writeFile(join(play.output,'one-flash.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
   if(process.env.RELOAD)await play.loadSave(pilot);
  }
  await signal('second');
  await play.waitFor(key+'?.dataset.phase==="wait"');
  await play.shot('waiting');
  await signal('reply');
  await play.waitFor('expeditionState().prisonEscape.linnet.outcome==="guided"');
 }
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
   const shown=`[...document.querySelectorAll('#comms:not(.hidden) .boat-call,.deck-notice,.linnet-key')].some(e=>e.offsetWidth&&e.textContent.includes('${name}'))`;
   await play.waitFor(shown,3000,25);
   seen.add(name);play.note(JSON.stringify(row));await play.shot('crossing-'+i);
   if(i===1&&answer)await guide();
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
 if(answer)assert.ok(final.escaped.includes(1),'Linnet did not make the crossing');
 assert.deepEqual(final.orders,['Listen to Greyfin’s bridge channel.',final.escaped.length+' of 3 boats clear · '+final.lost.length+' lost']);
 play.assertNoErrors();
}
