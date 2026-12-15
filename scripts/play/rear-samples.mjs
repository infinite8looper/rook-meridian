// Run separately from timing. Replay the actual tiles submitted on the first
// look back, changing only the subpixel rejection in an isolated view cache.
import assert from 'node:assert/strict';

export default async function rearSamples(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.evaluate(`(()=>{
  const result=window.rearSamples={frames:0,tiles:0,pixels:0,covered:0,changed:0,skipped:0,ships:{}};
  const draw=renderer.drawCanvasMesh,miss=CanvasPatches.missesSamples;
  if(!draw||renderer.gl)throw Error('Use --canvas');
  const frame=renderFlightFrame;
  renderFlightFrame=function(...args){
   if(lookingBack())result.frames++;
   return frame.apply(this,args);
  };
  renderer.drawCanvasMesh=function(o,body){
   if(!lookingBack()||result.frames>3||body?.phase===2)return draw.apply(this,arguments);
   const views=()=>this.canvasMeshViews?.get(o.owner||o.obj)?.get(o.obj);
   const before=views();
   let skipped=0,ret;
   CanvasPatches.missesSamples=(...args)=>{
    if(!miss(...args))return false;
    skipped++;return true;
   };
   try{ret=draw.apply(this,arguments)}finally{CanvasPatches.missesSamples=miss}
   if(!skipped)return ret;
   const after=views();
   if(!after||before===after)throw Error('Skipped outside tile');
   const side=after.image.width;
   const pixels=im=>im.getContext('2d').getImageData(0,0,side,side).data;
   const live=pixels(after.image);
   const scratch=Object.create(this);
   scratch.canvasMeshViews=new WeakMap();scratch.retiredTiles=new Map();
   const reference={phase:1,pictures:[],stale:[]};
   CanvasPatches.missesSamples=()=>false;
   try{draw.call(scratch,o,reference)}finally{CanvasPatches.missesSamples=miss}
   const image=reference.pictures[0]?.[0];
   if(!image||image.width!==side||image.height!==side)throw Error('Missing reference tile');
   const original=pixels(image);
   for(let i=0;i<live.length;i+=4){
    if(original[i+3])result.covered++;
    if(live[i]!==original[i]||live[i+1]!==original[i+1]||live[i+2]!==original[i+2]||live[i+3]!==original[i+3])result.changed++;
   }
   result.skipped+=skipped;result.tiles++;result.pixels+=side*side;
   if(o.owner?.name)result.ships[o.owner.name]=true;
   return ret;
  };
 })()`);
 await play.tap('KeyN');await play.tap('F3');await play.keyDown('KeyV');
 try{
  await play.waitFor('rearSamples.frames>=3');
  const result=await play.evaluate('rearSamples');
  play.note(JSON.stringify({...result,ships:Object.keys(result.ships).length}));
  assert.ok(result.skipped>10000&&result.tiles>10&&result.covered>100&&Object.keys(result.ships).length>=4);
  assert.equal(result.changed,0);
 }finally{await play.keyUp('KeyV')}
 play.assertNoErrors();
}
