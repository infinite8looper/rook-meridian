/* Drops each kind of mine with H: once from a parked ship (does the owner's
   own mine hurt it?) and once at full throttle with an armed hostile closing
   from astern, looking back with V while the mine coasts, arms and bursts.
   Also selects the mine to see its bracket and looks forward again to see its
   off-screen marker.
     node scripts/play-driver.mjs --scenario scripts/play/mines.mjs --output <dir> [--canvas] --max-seconds 600 */
import assert from 'node:assert/strict';
import * as stage from './staging.mjs';
import * as ord from './ordnance-telemetry.mjs';
export const name='mines';

const spot=[0,2600,0];
export default async function mines(play){
 await play.freeFlight();
 await stage.gotoSystem(play,'Dublin');
 await ord.install(play);
 const hulls=await stage.listHulls(play),results=[];
 const hull=hulls.filter(h=>h.role!=='Freighter').sort((a,b)=>b.weaponClass-a.weaponClass||b.turn-a.turn)[0];
 await stage.giveShip(play,hull.id,{gun:'best'});
 const kinds=await play.stage(()=>Hardware.mine.filter(o=>hardwareFits(o)).map(o=>({id:o.id,name:o.cartridge||o.name,cartridge:!!o.cartridge,damage:o.damage,radius:o.radius,arming:o.arming||0,ownerSafe:o.ownerSafe||0,speed:o.speed||0,seek:o.seek||0,lifetime:o.lifetime})));
 play.note('hull '+hull.name+' · mines that fit: '+JSON.stringify(kinds));
 const wanted=['standard','seeker','heavy',kinds.find(k=>k.cartridge&&k.speed===60)?.id,kinds.find(k=>k.cartridge&&k.speed===80)?.id].filter(Boolean);
 const reset=async id=>{
  await play.releaseAll();
  await stage.placePlayer(play,{pos:spot,yaw:0,pitch:0,speed:0,throttle:0});
  await stage.clearShips(play,8000);await stage.setCondition(play,{hull:1,shield:1,energy:1});
  await stage.giveAmmo(play,{mines:5,mine:id});
  await play.wait(1200);await ord.drain(play);
 };
 const digest=(data,foeId)=>{
  const own=data.state.map(s=>s.mines.find(m=>m.owner==='player')).filter(Boolean),first=own[0],last=own[own.length-1];
  const blast=data.events.find(e=>e.type==='cue'&&e.name==='explosion'),drop=data.events.find(e=>e.type==='cue'&&e.name==='mine');
  const foe=data.state.map(s=>s.foes.find(x=>x.id===foeId)).filter(Boolean),atBlast=blast?data.state.find(s=>s.t>=blast.t+.05):null,mineAtBlast=blast?[...data.state].reverse().find(s=>s.t<=blast.t&&s.mines.some(m=>m.owner==='player')):null;
  return {foeLowest:foe.length?{hull:Math.min(...foe.map(x=>x.hull)),shield:Math.min(...foe.map(x=>x.shield))}:null,pilotShieldJustAfterBlast:atBlast?.shield??null,mineSafeAtBlast:mineAtBlast?.mines.find(m=>m.owner==='player').safe??null,dropAt:drop?.t??null,firstRange:first?.fromPilot??null,lastRange:last?.fromPilot??null,blastAt:blast?.t??null,fuse:blast&&drop?Math.round((blast.t-drop.t)*100)/100:null,
   effects:data.events.filter(e=>e.type==='effect').map(e=>e.effect+'@'+e.range+'m')};
 };

 for(const id of wanted){
  const spec=kinds.find(k=>k.id===id);
  // A. Parked owner.
  await reset(id);
  const parkedBefore=await play.sample(id+' parked before H');
  await play.keyDown('KeyV');await play.wait(250);
  await ord.filmStart(play,{count:20,every:120});await play.wait(160);
  await play.tap('KeyH');
  const parkedFrames=await ord.filmEnd(play,id+'-parked');await play.keyUp('KeyV');
  await play.wait(4600);
  const parkedAfter=await play.sample(id+' parked 7 s after H');
  await play.keyDown('KeyV');await play.wait(300);await play.shot(id+'-1-parked-look-back-hud');await play.keyUp('KeyV');
  await play.sheet(id+'-1-parked-look-back-sheet',parkedFrames,{cols:5});
  const parked={kind:id,case:'parked',...digest(await ord.drain(play)),shield:[parkedBefore.shield,parkedAfter.shield],hull:[parkedBefore.hull,parkedAfter.hull],minesLeft:parkedAfter.counts.mines};
  assert.equal(parkedAfter.mines,4,id+': H did not drop a mine');
  results.push(parked);play.note(JSON.stringify(parked));

  // B. At full throttle with a hostile closing from astern.
  await reset(id);
  await play.keyDown('KeyW');await play.wait(2500);
  const foe=await stage.spawnShip(play,{stance:'hostile',ahead:-520,hull:400,shield:150});
  await play.stage(id=>{getE(id).cmStock=0},foe.id);
  const runBefore=await play.sample(id+' running before H');
  await play.keyDown('KeyV');await play.wait(200);
  await ord.filmStart(play,{count:25,every:140});await play.wait(160);
  await play.tap('KeyH');
  await play.wait(700);
  const mine=await play.stage(()=>{const m=world.find(e=>e.kind==='mine'&&!e.dead&&e.owner==='player');return m?{id:m.id,name:m.name}:null});
  let selected='none';
  if(mine){
   for(let i=0;i<6&&selected==='none';i++){await play.tap('KeyT');await play.wait(90);if(await play.evaluate('focusId')===mine.id)selected='T key'}
   if(selected==='none'&&await play.evaluate('!!getE('+mine.id+')')){await stage.setTarget(play,mine.id);selected='staged'}
  }
  const runFrames=await ord.filmEnd(play,id+'-pursued');await play.shot(id+'-2-look-back-hud');await play.keyUp('KeyV');
  await play.sheet(id+'-2-pursued-look-back-sheet',runFrames,{cols:5});
  await play.shot(id+'-3-forward-after-drop');
  await play.wait(2500);await play.keyUp('KeyW');
  const foeAfter=(await stage.listShips(play,9000)).find(s=>s.id===foe.id),runAfter=await play.sample(id+' running after');
  const run={kind:id,case:'pursued',selectedBy:selected,speed:runBefore.speed,...digest(await ord.drain(play),foe.id),foe:foeAfter?{hull:[400,foeAfter.hull],shield:[150,foeAfter.shield]}:'destroyed',shield:[runBefore.shield,runAfter.shield],hull:[runBefore.hull,runAfter.hull]};
  results.push(run);play.note(JSON.stringify(run));
 }
 await play.releaseAll();await stage.clearShips(play,8000);
 await play.measureRate(2000,'after the drops');
 play.note('SUMMARY '+JSON.stringify(results));
 play.assertNoErrors();
}
