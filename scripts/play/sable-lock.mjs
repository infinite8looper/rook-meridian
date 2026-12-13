// A framing study. Fly the Sable launch first, then stage the pilot at known
// offsets around the selected berth. No changes to the HUD, scenery or clock.
import assert from 'node:assert/strict';

export default async function sableLock(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.clickSelector('[data-action="launch"]');
 await play.waitFor("mode==='approach'&&flight.sequence?.kind==='launch'");
 await play.waitFor("mode==='flight'&&!flight.sequence",20000);
 const measure=process.env.SABLE_TIMING==='1';
 if(measure){
  await play.wait(350);
  await play.measureRate(6500,'outbound');
 }
 for(const [view,x,y] of [['glass',.46,.34],['sill',.53,.59],['panel',.51,.77],['post',.21,.34]]){
  await play.stage((x,y)=>{
   const {eye,basis:[u,v,n]}=renderer.cam,[a,b]=renderer.lens;
   const ray=V.add(n,V.add(V.mul(u,(2*x-1)*a),V.mul(v,(1-2*y)*b)));
   flight.throttle=flight.speed=0;flight.vel=[0,0,0];
   flight.pos=V.add(V.sub(contactFix(target()),V.mul(ray,2550)),V.sub(flight.pos,eye));
  },x,y);
  await play.wait(1100);
  if(measure&&view==='post')await play.measureRate(5700,'station at pillar');
  const row=await play.evaluate(`(()=>{
   const e=target(),q=renderer.project(contactFix(e)),w=overlay.clientWidth,h=overlay.clientHeight;
   const scale=projectorScale(w,h);
   const r=clamp(e.r*h*scale/(2*renderer.lens[1]*q.z)+7,10,47);
   // Read both output surfaces. A corner crossing the sill can split
   // between the two, while a clear pane should receive only one copy.
   const corners=ctx=>[-1,1].flatMap(dx=>[-1,1].map(dy=>{
    const u=(q.x+dx*(r-6)/(w*scale))*ctx.canvas.width,v=(q.y+dy*(r-6)/(h*scale))*ctx.canvas.height;
    const pixels=ctx.getImageData(u-10,v-10,21,21).data;
    let ink=0;
    for(let i=0;i<pixels.length;i+=4){
     if(pixels[i+3]>40&&pixels[i+1]-pixels[i]>40&&pixels[i+1]-pixels[i+2]>15)ink++;
    }
    return ink;
   }));
   return {name:e.name,q,tag:projectorSample?.glass.split(',').includes(String(e.id)),
    counts:corners(projectorLayer.getContext('2d')),visible:corners(pen)};
  })()`);
  play.note(JSON.stringify([view,row]));
  assert.equal(row.name,'Padua Base');
  assert.ok(Math.abs(row.q.x-x)<.02&&Math.abs(row.q.y-y)<.02);
  await play.shot(view);
  assert.ok(row.tag,'Selected station lost its caption behind '+view);
  assert.ok(row.counts.every((n,i)=>n+row.visible[i]>8),'Incomplete target bracket at '+view);
  if(view==='panel')assert.ok(row.counts.every(n=>n>8),'Four corners over the central instrument');
  if(view==='glass')assert.ok(row.counts.every(n=>n===0),'No double exposure on open glass');
 }
 play.assertNoErrors();
}
