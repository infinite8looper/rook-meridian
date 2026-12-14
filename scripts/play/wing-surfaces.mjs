// Render one live rear view twice. Keep the same owners, camera and draw
// order but give the control a fresh surface on every cache replacement.
import assert from 'node:assert/strict';

export default async function wingSurfaces(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.keyDown('KeyV');
 try{
  await play.waitFor('renderer.faces?.filter(o=>o.body).length>=3');
  const result=await play.evaluate(`(()=>{
   const bodies=renderer.faces.filter(o=>o.body).map(o=>o.body);
   const {width:w,height:h}=renderer.canvas;
   const used=new WeakSet(),modes=new WeakMap();
   let returns=0,reused=0,different=0,visible=0,changed=0;
   function mark(tile,mode){
    if(modes.has(tile)&&modes.get(tile)!==mode)changed++;
    modes.set(tile,mode);
   }
   function make(recycle){
    const r=Object.create(renderer);
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    Object.assign(r,{canvas,ctx:canvas.getContext('2d',{willReadFrequently:true}),
     retiredTiles:null,canvasMeshViews:new WeakMap(),patches:new CanvasPatches()});
    if(recycle){
     r.patches.paint=function(...args){
      if(args[8])mark(args[0].canvas,'patch');
      return CanvasPatches.prototype.paint.apply(this,args);
     };
     r.paintCanvasFaces=function(...args){
      if(args[0]!==this.ctx)mark(args[0].canvas,'path');
      return SpaceRenderer.prototype.paintCanvasFaces.apply(this,args);
     };
    }
    r.retireCanvasTile=tile=>{
     if(!recycle)return;
     returns++;
     if(used.has(tile))reused++;
     used.add(tile);
     SpaceRenderer.prototype.retireCanvasTile.call(r,tile);
    };
    return r;
   }
   const pool=make(true),fresh=make(false);
   function paint(r,take){
    r.ctx.clearRect(0,0,w,h);
    for(const body of bodies){
     // First use the actual formation. Alternate attitudes, then mix
     // opaque and translucent material passes on the same tile sizes.
     const parts=body.filter(o=>o.obj).map(o=>take>=3?{...o,mode:take%2?29:28}:
      take%2?{...o,basis:V.basis(.73,-.22,.51)}:o);
     r.drawCanvasBody(parts);
    }
    return new Uint32Array(r.ctx.getImageData(0,0,w,h).data.buffer);
   }
   for(let i=0;i<7;i++){
    const a=paint(pool,i),b=paint(fresh,i);
    for(let j=0;j<a.length;j++){
     if(a[j]!==b[j])different++;
     if(b[j])visible++;
    }
   }
   return {bodies:bodies.length,returns,reused,changed,visible,different};
  })()`);
  play.note('Wing pictures '+JSON.stringify(result));
  assert.ok(result.reused>20&&result.visible>500);
  assert.ok(result.changed>0);
  assert.equal(result.different,0);
 }finally{await play.keyUp('KeyV')}
 // Keep the readbacks and the turn back to the helm out of the rate sample.
 await play.wait(550);
 play.assertNoErrors();
}
