import assert from 'node:assert/strict';

// Exercise the actual browser compositor in both seats. The reference
// always exposes the band, including when the clip is completely empty.
function compareBands(){
 const w=overlay.clientWidth,h=overlay.clientHeight;
 const optics=cockpitOptics(w,h,{aft:lookingBack()});
 const surface=()=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;
  return c.getContext('2d',{willReadFrequently:true});
 };
 const src=surface(),a=surface(),b=surface();
 src.drawImage(canopyProjection.layer,0,0,w,h);
 // The sparse reticle alone may leave the affected row empty.
 src.fillStyle='rgba(115,251,222,.64)';
 for(let x=0;x<w;x+=13)src.fillRect(x,0,4,h);
 const hit=.44,strength=.68,shift=2.4;
 let copies=0,different=0;
 const draw=b.drawImage.bind(b);
 b.drawImage=(image,...args)=>{
  if(image===b.canvas)copies++;
  draw(image,...args);
 };
 for(let start=0;start<128;start++){
  for(const ctx of [a,b]){
   ctx.clearRect(0,0,w,h);ctx.drawImage(src.canvas,0,0);
  }
  a.save();a.globalCompositeOperation='destination-out';
  a.strokeStyle='rgba(0,0,0,'+(.28+.67*strength)+')';a.lineWidth=1.5+5*strength;
  for(const n of [0,3,6])strokeProjectorArc(a,projectorRasterRow(start+n),optics);
  const lower=projectorRasterRow(start),upper=projectorRasterRow(start+1);
  a.save();a.beginPath();
  for(let i=1;i<lower.length;i++){
   const quad=[lower[i-1],lower[i],upper[i],upper[i-1]].map(optics.field);
   if(quad.some(v=>!v))continue;
   a.moveTo(...quad[0]);for(let j=1;j<4;j++)a.lineTo(...quad[j]);a.closePath();
  }
  a.clip();a.globalCompositeOperation='source-over';a.globalAlpha=.34+.31*strength;
  a.drawImage(a.canvas,shift,0,w,h);a.restore();
  a.fillStyle='rgba(0,0,0,'+(.30*hit)+')';a.fillRect(0,0,w,h);a.restore();
  disturbProjectorInk(b,b.canvas,w,h,optics,1,{hit,strength,start,shift});
  const x=new Uint32Array(a.getImageData(0,0,w,h).data.buffer);
  const y=new Uint32Array(b.getImageData(0,0,w,h).data.buffer);
  for(let i=0;i<x.length;i++)if(x[i]!==y[i])different++;
 }
 return {w,h,copies,different};
}

export default async function projectorBands(play){
 await play.freeFlight();
 for(const aft of [false,true]){
  if(aft)await play.keyDown('KeyV');
  await play.wait(820);
  assert.equal(await play.evaluate('!!lookingBack()'),aft);
  await play.shot(aft?'rear':'forward');
  const result=await play.evaluate('('+compareBands.toString()+')()');
  play.note(JSON.stringify({aft,...result}));
  assert.equal(result.different,0);
  assert.ok(result.copies>0&&result.copies<128);
 }
 await play.keyUp('KeyV');play.assertNoErrors();
}
