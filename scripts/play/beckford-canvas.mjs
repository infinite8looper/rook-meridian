// Run with --canvas and an earned Beckford lab pilot. Draw the same live pose
// separately with all actor spans and full room geometry as a pixel reference.
import assert from 'node:assert/strict';
export default async function beckfordCanvas(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor('!!renderer.deckRaster?.roomFrame',8000);
 await play.wait(1200);
 for(let sample=0;sample<3;sample++){
  const frame=await play.evaluate(`(()=>{
   const live=renderer.deckRaster,ref=new DeckRaster(live.width,live.height);
   const allSpans=deckSpanVisible;
   try{
    deckSpanVisible=()=>true;
    ref.draw({cam:{...renderer.cam,fixedRoomCount:0},canvas:renderer.canvas,ctx:{drawImage(){}},
     faces:renderer.faces.slice(),lens:renderer.lens});
   }finally{deckSpanVisible=allSpans}
   return {room:renderer.cam.fixedRoomCount,actors:renderer.faces.filter(f=>f.mode===24).length,
    pixels:ref.frame.data.reduce((n,v,i)=>n+Number(live.frame.data[i]!==v),0),
    depth:ref.depth.reduce((n,v,i)=>n+Number(live.depth[i]!==v),0)};
  })()`);
  play.note(JSON.stringify(frame));
  assert.ok(frame.room&&frame.actors);
  assert.equal(frame.pixels,0);assert.equal(frame.depth,0);
  await play.wait(480);
 }
 play.assertNoErrors();
}
