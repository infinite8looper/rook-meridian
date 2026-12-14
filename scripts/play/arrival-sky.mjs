// Compare the optional worker with synchronous rendering on a separate
// flight so the control's readbacks cannot contaminate the timing run.
import assert from 'node:assert/strict';

export default async function arrivalSky(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("renderer.arrivalSky?.path==='art/sky-frontier.webp'",9000);
 await play.waitFor("Art.image(renderer.arrivalSky.path)&&Art.opacity('art/nebula-filaments.webp')===1");
 const check=await play.evaluate(`(()=>{
  const source=renderer.arrivalSky,{path,width,height}=source;
  const normal=paintSkyClouds(Art.panorama(path),skyCloudStamp(width,height,Art.image('art/nebula-filaments.webp')));
  const compare=(a,b)=>{
   if(a.length!==b.length)throw Error('Different raster sizes');
   let total=0,max=0,different=0;
   for(let i=0;i<a.length;i++){
    const d=Math.abs(a[i]-b[i]);total+=d;if(d>max)max=d;if(d)different++;
   }
   return {max,mean:total/a.length,different};
  };
  const pixels=compare(new Uint8Array(source.skyPixels.buffer),normal.getContext('2d').getImageData(0,0,width,height).data);
  const r=Object.create(SpaceRenderer.prototype);
  const canvas=document.createElement('canvas');
  canvas.width=960;canvas.height=540;
  Object.assign(r,{canvas,ctx:canvas.getContext('2d',{willReadFrequently:true}),resize(){this.lens=[.96,.54]},
   images:new Map(),fog:{density:.00002,color:'#3c5050',cloudScatter:true},spaceDust:'#162132'});
  function frame(ready,yaw,pitch,roll){
   r.arrivalSky=ready?{...source}:null;
   r.begin({eye:outerGateFix,basis:V.basis(yaw,pitch,roll),fov:1},path,'#112233',1,null,null,.87);
   if(ready&&!r.arrivalSky.used)throw Error('Prepared sky was bypassed');
   return r.ctx.getImageData(0,0,960,540).data;
  }
  const views=[[0,0,0],[Math.PI,.15,.6],[-2.2,1.45,-.28]].map(angles=>
   compare(frame(false,...angles),frame(true,...angles)));
  return {width,height,pixels,views};
 })()`);
 play.note(JSON.stringify(check));
 assert.ok(check.width*check.height>4000000);
 for(const sample of [check.pixels,...check.views])assert.equal(sample.different,0);
 // Leave the synchronous control readbacks out of the driver's final rate sample.
 await play.wait(500);
 play.assertNoErrors();
}
