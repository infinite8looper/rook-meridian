// Compare the actual sorted fragments and station groups against the native
// path painter at the same instant. Do not advance the clock between draws.
import assert from 'node:assert/strict';

export default async function sablePatches(play){
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await play.evaluate("!renderer.gl&&p.port==='Padua Base'"),'Use --canvas and a Sable pilot');
 await play.clickSelector('[data-action="launch"]');
 await play.waitFor("mode==='approach'&&flight.sequence?.kind==='launch'");
 await play.waitFor("mode==='flight'&&!flight.sequence",20000);
 await play.stage(()=>{
  const {eye,basis:[u,v,n]}=renderer.cam,[a,b]=renderer.lens;
  const ray=V.add(n,V.add(V.mul(u,-.08*a),V.mul(v,.32*b)));
  flight.throttle=flight.speed=0;flight.vel=[0,0,0];
  flight.pos=V.add(V.sub(contactFix(target()),V.mul(ray,2550)),V.sub(flight.pos,eye));
 });
 await play.wait(800);
 for(const phase of ['calm','flash']){
  await play.waitFor(phase==='calm'?'renderer.fog.shelfWeather.power<.01':'renderer.fog.shelfWeather.power>.12',8000,20);
  const result=await play.stage(()=>{
   const original=CanvasPatches.prototype.paint;
   const ref=document.createElement('canvas'),g=ref.getContext('2d',{willReadFrequently:true});
   const counts=()=>({calls:0,faces:0,reference:0,actual:0,missing:0,extra:0,deviation:0});
   const rock=counts(),station=counts();
   try{
    CanvasPatches.prototype.paint=function(ctx,order,start,end,left,top,w,h,isolated){
     original.call(this,ctx,order,start,end,left,top,w,h,isolated);
     const stat=isolated?rock:station;
     stat.calls++;stat.faces+=end-start;
     ref.width=w;ref.height=h;g.translate(-left,-top);
     renderer.paintCanvasFaces(g,end-start,order.subarray(start,end),[],null);
     const before=g.getImageData(0,0,w,h).data,after=this.pages.get(w*512+h).image.data;
     for(let i=0;i<before.length;i+=4){
      const a=before[i+3]/255,b=after[i+3]/255;
      stat.reference+=a;stat.actual+=b;
      if(a>.8&&b===0)stat.missing++;
      if(b>.8&&a===0)stat.extra++;
      for(let j=i;j<i+3;j++)stat.deviation+=Math.abs(a*before[j]-b*after[j]);
     }
    };
    renderer.canvasMeshViews=new WeakMap();
    renderFlightFrame(0);
    return {rock,station,power:renderer.fog.shelfWeather.power};
   }finally{
    CanvasPatches.prototype.paint=original;
   }
  });
  play.note(JSON.stringify({phase,...result}));
  await play.shot(phase);
  for(const group of [result.rock,result.station]){
   assert.ok(group.calls&&group.reference>0);
   assert.ok(group.faces>1000);
   assert.ok(group.missing+group.extra<.01*group.reference,'silhouette changed');
   assert.ok(group.deviation/(3*group.reference)<20,'check projected colours');
  }
 }
 play.assertNoErrors();
}
