// AMBER_PILOT=.../cell-coreExit.json or UPPER_LOCK=1 and cell-lip.json.
// Taking screenshots during the crossing can itself stall the next frame.
import assert from 'node:assert/strict';

export default async function chamberLock(play){
 const read=play.evaluate,upper=!!process.env.UPPER_LOCK;
 const arrived=upper?"mode==='flight'&&inLairCore()&&lairState().phase==='passage'&&!p.cellCustody":
  "mode==='flight'&&!inLairCore()&&p.cellCustody==='Rook'";
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read(upper?"!inLairCore()&&lairState().phase==='lip'":"inLairCore()&&lairState().phase==='coreExit'&&p.cellCustody==='Rook'"));
 const view=process.env.LOCK_VIEW||'cockpit';
 if(view.startsWith('chase'))await play.tap('F5');
 if(view.endsWith('rear'))await play.keyDown('KeyV');
 const checkView=async()=>assert.equal(await read("lookingBack()?(flight.view==='chase'?'chase-rear':'rear'):flight.view"),view);
 await checkView();
 play.note(JSON.stringify({lockView:view}));
 await play.tap('KeyN');
 if(!await read('flight.auto'))await play.tap('F2');
 if(upper){
  // The outer watch can still reach the vent. Fly with the same limited
  // supplies and cooldowns as the campaign driver up to the first latch.
  const start=Date.now();
  let shieldAt=0,hullAt=0;
  while(Date.now()-start<30000){
   const state=await read('({mode,latched:!!lairState().plasmaWatch.lock,shield:p.bats&&p.shield<maxShield()*.3,hull:p.bots&&p.hull<maxHull()*.55})');
   assert.notEqual(state.mode,'dead','lost the ship before the upper lock');
   if(state.latched)break;
   if(state.shield&&Date.now()>=shieldAt){await play.tap('KeyF');shieldAt=Date.now()+5000}
   if(state.hull&&Date.now()>=hullAt){await play.tap('KeyG');hullAt=Date.now()+5000}
   await play.wait(120);
  }
 }
 await play.waitFor('!!lairState().plasmaWatch.lock',upper?1000:30000);
 if(process.env.LOCK_SHOTS){
  // Separate visual checks from the timing run. Check the seal on both
  // sides of the handoff, including loss and restoration of sensor returns.
  for(const [name,t] of [['arrival',1.2],['close',2.08],['sealed',2.78],['crossed',3.16],['open',4.19],['clear',5.05]]){
   await play.waitFor('lairState().plasmaWatch.lock?.age>='+t,4000,15);
   const state=await read(`({age:lairState().plasmaWatch.lock.age,signal:coreLockSignal(),inside:inLairCore(),
    facing:!inLairCore()&&V.dot(flight.direction[2],V.unit(V.sub(expeditionShip('kade').pos,flight.pos)))})`);
   play.note(JSON.stringify({name,...state}));
   if(name==='sealed'||name==='crossed')assert.equal(state.signal,0);
   if(name==='arrival'||name==='clear')assert.equal(state.signal,1);
   if(name==='clear'&&!upper)assert.ok(state.facing>.98);
   await play.shot(name);
  }
  await play.waitFor('!lairState().plasmaWatch.lock');
  await checkView();
  if(view.endsWith('rear'))await play.keyUp('KeyV');
  assert.ok(await read(arrived));
  play.assertNoErrors();
  return;
 }
 await read(`(()=>{
  const samples=window.lockSamples=[];
  let last=performance.now(),after=0;
  function frame(){
   const now=performance.now(),lock=lairState().plasmaWatch.lock;
   samples.push([now-last,lock?.age??null,!!lock?.crossed]);
   last=now;
   if(lock||++after<15)requestAnimationFrame(frame);
   else window.lockSampled=true;
  }
  requestAnimationFrame(frame);
  return true;
 })()`);
 await play.waitFor('window.lockSampled',20000);
 const frames=await read('window.lockSamples');
 await checkView();
 assert.ok(frames.some(([,age,crossed])=>age!==null&&!crossed));
 assert.ok(frames.some(([,age,crossed])=>age!==null&&crossed));
 assert.ok(await read(arrived));
 const delays=frames.slice(1).map(([ms,age],i)=>({
  ms:Math.round(ms),from:frames[i][1]?.toFixed(2),to:age?.toFixed(2)
 })).sort((a,b)=>b.ms-a.ms);
 play.note('Longest frame intervals in ms and lock times in seconds '+JSON.stringify(delays.slice(0,5)));
 await play.shot(upper?'in-the-vault':'under-the-keel');
 play.assertNoErrors();
}
