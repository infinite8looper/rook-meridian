import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
// Use --canvas at 1440 × 900 with an earned cedar-shield.json pilot.
// Both draws use the same camera, light, transforms and painter's order.
// A moving ship between successive animation frames would spoil this test.
export default async function run(play){
 await play.loadSave(process.env.AMBER_PILOT);await play.wait(1650);
 const root=dirname(await play.shot('approach'));
 await play.evaluate(`(()=>{
  const paint=renderer.paintCanvasFaces;
  renderer.paintCanvasFaces=function(g,n,order,parts,pics){
   if(!pics||n<18000||!parts.some(p=>p.rockTile))return paint.apply(this,arguments);
   this.paintCanvasFaces=paint;
   const crops=[],pixels=[];
   for(const batch of [true,false]){
    const sheet=document.createElement('canvas');sheet.width=g.canvas.width;sheet.height=g.canvas.height;
    const ctx=sheet.getContext('2d',{willReadFrequently:true});
    paint.call(this,ctx,n,order,batch?parts:parts.map(m=>({...m,rockTile:null})),pics);
    crops.push(sheet.toDataURL());pixels.push(ctx.getImageData(0,0,sheet.width,sheet.height).data);
   }
   let coverage=0,different=0,total=0;
   const [a,b]=pixels;
   for(let i=3;i<a.length;i+=4){
    if(b[i]>=128)coverage++;
    if((a[i]>=128)!==(b[i]>=128))different++;
    if(b[i]>=128||a[i]>=128)
     total+=Math.abs(a[i-3]-b[i-3])+Math.abs(a[i-2]-b[i-2])+Math.abs(a[i-1]-b[i-1]);
   }
   window.rocksCompared={crops,coverage,different,change:total/(3*coverage)};
   return paint.apply(this,arguments);
  }
  return true;
 })()`);
 await play.waitFor("window.rocksCompared?.crops.length===2");
 for(const [index,key] of ['mixed','paths'].entries()){
  const data=await play.evaluate("rocksCompared.crops["+index+"].split(',')[1]");
  await writeFile(join(root,key+'.png'),Buffer.from(data,'base64'));
 }
 const [coverage,different,change]=await play.evaluate("[rocksCompared.coverage,rocksCompared.different,rocksCompared.change]");
 play.note(JSON.stringify({coverage,different,change}));
 // Allow subpixel edge changes. Reject a missing span or lost texture.
 assert.ok(coverage>100000&&different/coverage<.01&&change<15);
 await play.evaluate("delete window.rocksCompared");
 play.assertNoErrors();
}
