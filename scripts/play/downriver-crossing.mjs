// Take a second look from an earned outbound-blockade checkpoint. Keep
// the flight clock and the radio running while each launch comes and goes.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {placePlayer} from './staging.mjs';

export default async function crossing(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 assert.equal(await read('expeditionState().phase'),'blockade');
 const names=['Dipper','Linnet','Little May'],seen=new Set(await read('downriverNames.filter((_,i)=>expeditionState().evacuated?.includes(i)||expeditionState().lost.includes("boat"+i))'));
 const answer=process.env.LINNET==='answer';
 const tow=process.env.MAY;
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
 async function pull(){
  if(process.env.APPROACH){
   // Offset this test pilot once, keeping the earned clock and boat positions.
   const retry=!!process.env.RETRY;
   const spot=await play.stage(retry=>{
    const boat=expeditionShip('boat2'),axis=V.unit(V.sub(boat.pos,flight.pos));
    if(retry)return {pos:V.sub(boat.pos,V.mul(axis,1290)),yaw:Math.atan2(-axis[0],-axis[2]),
     pitch:Math.asin(-axis[1]),speed:105,throttle:1};
    return {pos:V.sub(boat.pos,V.mul(axis,1900)),yaw:Math.atan2(axis[0],axis[2]),
     pitch:Math.asin(axis[1]),speed:0,throttle:0};
   },retry);
   await placePlayer(play,spot);
   const start=await play.stage(()=>{save();return JSON.parse(localStorage.getItem(slotKey(p.slot)))});
   await writeFile(join(play.output,'approach.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:start}));
   const helm=()=>read(`(()=>{
    const boat=expeditionShip('boat2'),ship=expeditionShip('tender'),r=expeditionState().prisonEscape;
    return {range:Math.round(dist(tractorOrigin(),boat.pos)),left:r.may.until-r.clock,
     tender:ship&&Math.round(dist(flight.pos,ship.pos)-ship.r),auto:flight.autoMode,
     selected:target()===boat,speed:Math.round(flight.speed)};
   })()`);
   play.note(JSON.stringify(await helm()));
   if(retry){
    const until=await read('expeditionState().prisonEscape.may.until');
    await signal('tow');
    await play.waitFor(key+'?.dataset.phase==="pull"',1300,20);
    await play.waitFor(key+'?.dataset.phase==="approach"',3900,20);
    assert.equal(await read('expeditionState().prisonEscape.may.until'),until);
    assert.ok(await read('expeditionState().prisonEscape.may.fired==null'));
    play.note(JSON.stringify(await helm()));
   }
   await signal('approach');
   await play.waitFor('flight.auto===expeditionShip("boat2").id',2000);
   assert.equal((await helm()).auto,'goto');
   await play.waitFor(key+'?.dataset.phase==="tow"',12000);
   if(process.env.HOLD)await play.waitFor('!flight.auto&&flight.speed<5',9500);
   const arrived=await helm();
   play.note(JSON.stringify(arrived));
   assert.ok(arrived.range>800&&arrived.range<=1500&&arrived.tender>0&&arrived.selected);
  }
  await play.shot('caught');
  const saved='JSON.parse(localStorage.getItem(slotKey(p.slot)))';
  const keep=async name=>{
   const pilot=await read(saved);
   await writeFile(join(play.output,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
   return pilot;
  };
  await keep('cable');
  if(process.env.TRACK_TOW){
   await play.keyDown('KeyV');await play.wait(5500);
   await play.shot('cable-astern');
  }
  if(tow==='miss')return;
  if(tow==='key')await play.tap('KeyB');
  else await signal('tow');
  await play.waitFor(key+'?.dataset.phase==="pull"',2000);
  const pilot=await keep('latched');
  assert.ok(pilot.mission.expeditionState.prisonEscape.may.fired>0);
  if(process.env.RELOAD)await play.loadSave(pilot);
  if(process.env.LOOK_BACK&&!process.env.TRACK_TOW)await play.keyDown('KeyV');
  await play.waitFor('littleMayPull(expeditionState().prisonEscape)>.25',3500,30);
  await play.shot('line');
  if(process.env.LOOK_BACK&&!process.env.TRACK_TOW)await play.keyUp('KeyV');
  await play.waitFor('expeditionState().prisonEscape.may.outcome==="free"',4000);
  if(process.env.APPROACH)assert.ok(await read('!flight.auto&&!flight.cruise&&!flight.charge&&!flight.throttle'));
  await play.shot('parted');
 }
 let final,tried=false;
 for(let i=0;i<900;i++){
  const row=await read(`(()=>{
   const s=p.mission?.expeditionState;
   if(!s?.prisonEscape||mode!=='flight')return {interrupted:mode};
   return {phase:s.phase,hull:p.hull/maxHull(),shield:p.shield,boats:expeditionShips().filter(e=>e.rescueBoat!=null).map(e=>[e.rescueBoat,e.name]),
    orders:rescueOrders(),escaped:s.evacuated||[],lost:s.lost.filter(q=>/^boat[0-2]$/.test(q)),
    tow:!!littleMayRequest(s),may:s.prisonEscape.may,light:s.prisonEscape.linnet};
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
  if(row.tow&&tow&&!tried){tried=true;await pull()}
  if(row.phase==='evacuate'&&!row.boats.length){final=row;break}
  // Flying straight under fire can destroy even the refitted Lintel.
  // Spend its actual stores with the same keys available to the player.
  if(row.hull<.70)await play.tap('KeyG');
  else if(row.shield<65)await play.tap('KeyF');
  await play.wait(150);
 }
 assert.ok(final,'Greyfin did not take the channel');
 play.note(JSON.stringify(final));await play.shot('bridge');
 if(process.env.TRACK_TOW)await play.keyUp('KeyV');
 assert.equal(seen.size,3);
 assert.equal(final.escaped.length+final.lost.length,3);
 if(answer)assert.ok(final.escaped.includes(1),'Linnet did not make the crossing');
 if(tow){
  assert.ok(tried);
  assert.equal(final.may?.outcome,tow==='miss'?'lost':'free');
  assert.equal(final.escaped.includes(2),tow!=='miss');
 }
 const missing=final.light?.outcome==='missing',lost=final.lost.length-Number(missing);
 if(missing)assert.ok(final.light.drift.every(Number.isFinite)&&Math.hypot(...final.light.drift)>90);
 const tally=(missing?' · Linnet missing':'')+(lost||!missing?' · '+lost+' lost':'');
 assert.deepEqual(final.orders,['Listen to Greyfin’s bridge channel.',final.escaped.length+' of 3 boats clear'+tally]);
 play.assertNoErrors();
}
