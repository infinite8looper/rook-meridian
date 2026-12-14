// AMBER_PILOT=.../cell-coreExit.json. Sample the actual lock in real time.
// Taking screenshots during the crossing can itself stall the next frame.
import assert from 'node:assert/strict';

export default async function chamberLock(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("inLairCore()&&lairState().phase==='coreExit'&&p.cellCustody==='Rook'"));
 await play.tap('KeyN');
 if(!await read('flight.auto'))await play.tap('F2');
 await play.waitFor('!!lairState().plasmaWatch.lock',30000);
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
 assert.ok(frames.some(([,age,crossed])=>age!==null&&!crossed));
 assert.ok(frames.some(([,age,crossed])=>age!==null&&crossed));
 assert.ok(await read("mode==='flight'&&!inLairCore()&&p.cellCustody==='Rook'"));
 const delays=frames.slice(1).map(([ms,age],i)=>({
  ms:Math.round(ms),from:frames[i][1]?.toFixed(2),to:age?.toFixed(2)
 })).sort((a,b)=>b.ms-a.ms);
 play.note('Longest frame intervals in ms and lock times in seconds '+JSON.stringify(delays.slice(0,5)));
 await play.shot('under-the-keel');
}
