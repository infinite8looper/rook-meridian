// Use a sortie-open pilot. Observe the real steering and transit on both
// sides of the ring, including the frames between screenshots.
import assert from 'node:assert/strict';

export default async function gateWing(play){
 await play.loadSave(process.env.AMBER_PILOT);
 const read=play.evaluate;
 assert.ok(await read("expeditionState().phase==='open'&&!!expeditionState().gateSortie"));
 await read(`(()=>{
  const log=window.wingCheck={samples:0,nearest:Infinity,afterGate:Infinity,pilotGap:Infinity,maxSeatError:0,entry:0};
  function sample(){
   const inbound=p.system==='Omicron Major';
   const wing=expeditionShips().filter(e=>!e.expeditionFoe&&e.escortFit);
   const ids=wing.map(e=>e.expeditionRole+'@'+e.escortFit.gateSeat).sort().join(';');
   const gate=inbound?expeditionPortal('gate','Omicron Minor'):evacGate();
   if(!gate||!wing.length){log.missing=true;return}
   const axis=inbound?V.unit(V.sub(outerMoonFix,outerGateFix)):
    transit?.axis||gateTravelAxis(gate,V.sub(gate.pos,flight.pos),flight.direction[2]);
   const frame=V.basis(Math.atan2(axis[0],axis[2]),Math.asin(axis[1]));
   let error=0;
   for(const [i,e] of wing.entries()){
    const goal=mountToWorld(e.escortFit.gateSeat||homeGateSeat(e.expeditionRole),flight.pos,frame,1);
    error=Math.max(error,dist(goal,e.pos));
    log.pilotGap=Math.min(log.pilotGap,dist(e.pos,flight.pos));
    for(const other of wing.slice(i+1)){
     const gap=dist(e.pos,other.pos);
     if(inbound)log.afterGate=Math.min(log.afterGate,gap);
     if(gap<log.nearest){log.nearest=gap;log.pair=[e.expeditionRole,other.expeditionRole];log.at=log.samples}
    }
   }
   log.samples++;
   if(!inbound){
    log.outbound=ids;
    if(transit&&transit.age>=transit.align){
     log.entry++;
     log.maxSeatError=Math.max(log.maxSeatError,error);
    }
    requestAnimationFrame(sample);
   }else{
    if(!log.inbound){
     log.inbound=ids;log.releaseError=error;
     log.speed=V.len(wing[0].vel);
    }
    log.moon=expeditionState().outerFlight.wingsAt;
    if(!log.moon)requestAnimationFrame(sample);
   }
  }
  sample();return true;
 })()`);
 await play.tap('KeyN');await play.tap('F3');
 await play.keyDown('KeyV');
 try{
  await play.waitFor("!!transit",22000);
  await play.shot('joining');
  await play.waitFor('wingCheck.entry>8');
  await play.shot('ring');
  await play.waitFor('!!wingCheck.inbound');
  await play.wait(650);await play.shot('clear');
 }finally{await play.keyUp('KeyV')}
 await play.waitFor('!!wingCheck.moon',30000);
 await play.shot('moon');
 const result=await read('wingCheck');
 play.note(JSON.stringify(result));
 assert.ok(!result.missing&&!result.inbound.includes('undefined'));
 assert.equal(result.outbound,result.inbound);
 assert.ok(result.entry>10&&result.releaseError<10);
 assert.ok(result.maxSeatError<35&&result.nearest>25&&result.pilotGap>24);
 assert.ok(result.speed>=59&&result.speed<100);
 play.assertNoErrors();
}
