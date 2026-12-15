// Use the same AMBER_PILOT as gate-wing. Record inclusive costs, so the
// nested mesh and mask times must not be added to the world and HUD totals.
import assert from 'node:assert/strict';

export default async function rearGlass(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.evaluate(`(()=>{
  const im=Art.images.get('art/cockpit-aft-'+cockpitFit(ship()).frame+'.webp');
  const frames=window.rearCheck=[];
  let row=null;
  function time(label,draw){
   return function(...args){
    if(!row)return draw.apply(this,args);
    const start=performance.now(),value=draw.apply(this,args);
    row[label]=(row[label]||0)+performance.now()-start;
    return value;
   };
  }
  const draw=renderFlightFrame;
  renderFlightFrame=function(...args){
   if(!lookingBack()||frames.length>=4)return draw.apply(this,args);
   const start=performance.now();
   row={windshield:windshieldMasks.has(im),holo:projectorMasks.has(im)};
   draw.apply(this,args);row.ms=performance.now()-start;
   frames.push(row);row=null;
  };
  for(const k of ['begin','finish','drawCanvasBody','drawCanvasMesh','drawCanvasPanorama']){
   if(renderer[k])renderer[k]=time(k,renderer[k]);
  }
  for(const k of ['windshieldBox','drawFlightSymbology','drawCockpitProjector','drawProjectorContacts','projectorMask',
                  'renderWorld','overlayFlight','drawContact','hullWireSections','drawCanvasPlanetSurface']){
   if(typeof window[k]==='function')window[k]=time(k,window[k]);
  }
 })()`);
 await play.tap('KeyN');await play.tap('F3');await play.keyDown('KeyV');
 try{
  await play.waitFor('rearCheck.length>=4');
  const frames=await play.evaluate('rearCheck');
  for(const row of frames)play.note(JSON.stringify(row,(_,v)=>typeof v==='number'?Math.round(v*10)/10:v));
  // A cold first glance is allowed when the browser is busy decoding.
  // Continued viewing must reuse both stencils.
  assert.ok(frames.slice(1).every(row=>row.windshield&&row.holo));
 }finally{await play.keyUp('KeyV')}
 play.assertNoErrors();
}
