// Use a sortie-open pilot. Observe the real steering and transit on both
// sides of the ring, including the frames between screenshots.
import assert from 'node:assert/strict';

export default async function gateWing(play){
 const capture=process.env.GATE_TIMING_ONLY==='1'?()=>{}:name=>play.shot(name);
 const heap=process.env.ROOK_HEAP_PROFILE==='1'?label=>play.heapCheckpoint(label):()=>{};
 await heap('home');
 await play.loadSave(process.env.AMBER_PILOT);
 await heap('pilot');
 const read=play.evaluate;
 assert.ok(await read("expeditionState().phase==='open'&&!!expeditionState().gateSortie"));
 await read(`(()=>{
  const log=window.wingCheck={samples:0,nearest:Infinity,afterGate:Infinity,pilotGap:Infinity,maxSeatError:0,entry:0};
  // Include screenshot frames. The tail during the crossing matters as
  // much as the final rate after the wing reaches the moon.
  log.intervals={approach:[],transit:[],moon:[]};log.stalls=[];
  const timeline=${process.env.ROOK_CPU_PROFILE==='1'}?(log.timeline=[]):null;
  let previous,phase;
  function sample(now){
   if(previous!==undefined){
    const ms=now-previous;
    log.intervals[phase].push(ms);
    if(ms>80)log.stalls.push([phase,log.intervals[phase].length,Math.round(ms)]);
   }
   previous=now;
   const inbound=p.system==='Omicron Major';
   phase=inbound?'moon':transit?'transit':'approach';
   if(timeline&&now!==undefined)timeline.push([now,performance.now(),phase]);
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
  await capture('joining');
  await play.waitFor('wingCheck.entry>8');
  await heap('transit');
  const ready=await read(`(()=>{
   const sky=Art.panoramas.get('art/sky-frontier.webp');
   const layer=sky&&renderer.canvasSkies?.get(sky);
   const metal='art/material-dyson.webp';
   const plated=renderer.gl?renderer.images.has(metal):!!renderer.mappedMaterials?.has(Art.images.get(metal));
   return {plated,panorama:!!sky,clouds:!!layer,pixels:!!layer&&!!renderer.projectedSkies?.has(layer),
    prepared:renderer.arrivalSky?.skyPixels.length||0};
  })()`);
  play.note('Receiving sky before release '+JSON.stringify(ready));
  if(process.env.CHECK_GATE_METAL==='1')assert.ok(ready.plated);
  if(process.env.CHECK_PREPARED_SKY==='1')assert.ok(ready.prepared>0&&!ready.panorama);
  await capture('ring');
  await play.waitFor('!!wingCheck.inbound');
  await play.wait(650);await capture('clear');
  await heap('released');
  if(process.env.CHECK_PREPARED_SKY==='1')
   assert.ok(await read("renderer.arrivalSky?.used&&!Art.panoramas.has('art/sky-frontier.webp')"));
 }finally{await play.keyUp('KeyV')}
 await play.waitFor('!!wingCheck.moon',30000);
 await capture('moon');
 if(process.env.ROOK_HEAP_PROFILE==='1'){
  await play.wait(3000);
  await heap('wings');
 }
 const {intervals,stalls,timeline,...result}=await read('wingCheck');
 if(timeline)play.log.gateTimeline=timeline;
 play.note('Frames over 80 ms '+JSON.stringify(stalls));
 for(const [leg,dt] of Object.entries(intervals)){
  if(!dt.length)continue;
  dt.sort((a,b)=>a-b);
  const percentile=f=>+dt[Math.ceil(f*dt.length)-1].toFixed(1);
  play.note(JSON.stringify({leg,frames:dt.length,fps:+(1000*dt.length/dt.reduce((a,b)=>a+b)).toFixed(1),
   medianMs:percentile(.5),p95Ms:percentile(.95),maxMs:percentile(1),over50:dt.filter(d=>d>50.5).length}));
 }
 play.note(JSON.stringify(result));
 assert.ok(!result.missing&&!result.inbound.includes('undefined'));
 assert.equal(result.outbound,result.inbound);
 assert.ok(result.entry>10&&result.releaseError<10);
 assert.ok(result.maxSeatError<35&&result.nearest>25&&result.pilotGap>24);
 assert.ok(result.speed>=59&&result.speed<100);
 play.assertNoErrors();
}
