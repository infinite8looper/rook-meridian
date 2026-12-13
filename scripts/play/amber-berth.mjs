// Use amber-berth.json with the five press interceptors returning to the lift.
import assert from 'node:assert/strict';
export default async function amberBerth(play){
 await play.loadSave(process.env.AMBER_PILOT);
 const read=play.evaluate;
 assert.ok(await read("target()?.amberRest"));
 await play.tap('F3');
 await play.waitFor("pilotBerthQueue()?.ship&&pilotBerthQueue().remaining>0&&!radio?.time",60000);
 const first=await read("pilotBerthQueue()");
 play.note(JSON.stringify(first));await play.shot('holding');
 await play.waitFor("pilotBerthQueue()?.ahead<"+first.ahead+"&&pilotBerthQueue()?.ship",35000);
 const second=await read("pilotBerthQueue()");
 play.note(JSON.stringify(second));await play.shot('next');
 assert.notEqual(first.ship,second.ship);
 await play.waitFor("pilotBerthQueue()?.ahead<=2",45000);
 const lock=await read(`(()=>{
  const range=displayDistance(dist(flight.pos,pilotSightFix(target())));
  if(!sensorReadout().includes(range))throw new Error("Target instrument should read "+range);
  const mouth=berthFrame(getE(flight.dockingWait)).mouth;
  const q=renderer.project(mouth),corners=[];
  // At this recording size the two horizontal feet lie on the metal lip,
  // within the narrow unlit gap left around the wireframe image.
  if(overlay.clientWidth===1440&&overlay.clientHeight===900&&projectorLayer.width===1440){
   const ctx=projectorLayer.getContext('2d');
   for(const sign of [-1,1]){
    const data=ctx.getImageData(Math.round(q.x*1440+sign*41)-7,Math.round(q.y*900+47)-2,15,5).data;
    let amber=0;
    for(let i=0;i<data.length;i+=4)if(data[i+3]>60&&data[i]>data[i+2]+60)amber++;
    corners.push(amber);
   }
  }
  return {range,corners,alignment:V.dot(V.unit(V.sub(mouth,flight.pos)),flight.direction[2]),speed:V.len(flight.vel)};
 })()`);
 play.note(JSON.stringify(lock));await play.shot('doors');
 assert.ok(lock.alignment>.99&&lock.speed<1,'Hold position facing the doors');
 assert.ok(lock.corners.every(n=>n>=10),'Both amber feet should cross the window gasket');
 await play.waitFor("mode==='approach'&&flight.sequence?.kind==='dock'",90000);
 await play.shot('released');
 await play.waitFor("mode==='station'&&p.port==='Bruchsal Base'",30000);
 play.assertNoErrors();
}
