import assert from 'node:assert/strict';
import test from 'node:test';
import { game } from '../scripts/play/seed-chapter.mjs';

const {run}=game();
const project=run('projectCanvasPanorama'),basis=run('V.basis');
const sw=256,sh=128,image=new Uint32Array(sw*sh);
// Smooth, periodic longitude encodes sine and cosine independently. Latitude is blue.
for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
 const angle=((x+.5)/sw-.5)*2*Math.PI;
 image[y*sw+x]=(0xff000000|Math.round(255*(y+.5)/sh)<<16|Math.round(127+120*Math.cos(angle))<<8|Math.round(127+120*Math.sin(angle)))>>>0;
}
function view(w,h,axes){
 const lens=[w/h*.8,.8],output=new Uint32Array(w*h);
 project(image,sw,sh,output,w,h,axes,lens);
 return {output,lens};
}
test('orbital panorama projects the shader sightline across banked, wide and polar viewports',()=>{
 for(const [w,h] of [[96,64],[54,112],[143,41]])for(const pitch of [0,.37,1.54,Math.PI/2,1.63,-Math.PI/2]){
  const axes=basis(Math.PI-.005,pitch,1.27),{output,lens}=view(w,h,axes);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const sx=((x+.5)*2/w-1)*lens[0],sy=(1-(y+.5)*2/h)*lens[1];
   const dir=axes[2].map((v,i)=>v+axes[0][i]*sx+axes[1][i]*sy);
   const angle=Math.atan2(dir[0],dir[2]),lat=Math.asin(dir[1]/Math.hypot(...dir));
   const expected=[127+120*Math.sin(angle),127+120*Math.cos(angle),255*(.5-lat/Math.PI)];
   const pixel=output[y*w+x];assert.equal(pixel>>>24,255);
   expected.forEach((value,i)=>assert.ok(Math.abs(((pixel>>>(i*8))&255)-value)<3.5,`pixel ${x},${y} on ${w}×${h} at pitch ${pitch}`));
  }
 }
});
test('a quarter roll rotates the whole panorama clockwise, including the longitude seam and both poles',()=>{
 const n=74;
 for(const pitch of [0,.81,-Math.PI/2,Math.PI/2]){
  const flat=view(n,n,basis(Math.PI,pitch,0)).output,rolled=view(n,n,basis(Math.PI,pitch,Math.PI/2)).output;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const a=flat[(n-1-x)*n+y],b=rolled[y*n+x];
   for(const shift of [0,8,16])assert.ok(Math.abs(((a>>>shift)&255)-((b>>>shift)&255))<3);
  }
 }
});

test('the Canvas aperture clips its own orbital source and authored camera plates use their original crop',()=>{
 const {run}=game();
 const paths=run(`(()=>{
  const calls=[],ctx={
   fillRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},save(){},restore(){},
   clip(){calls.push('clip')},drawImage(image){calls.push('plate '+image.path)}
  };
  const r=Object.create(SpaceRenderer.prototype);
  r.canvas={clientWidth:400,clientHeight:300,width:400,height:300};r.ctx=ctx;
  r.drawCanvasPanorama=image=>calls.push('orbital '+image.path);
  r.tex=path=>path?.startsWith('art/sky-')?{path,width:256,height:128}:null;
  const cam={eye:[0,0,-730],basis:V.basis(0,0,.6),fov:1};
  r.begin(cam,'art/sky-omicron.webp','#111',1,{radius:275,z:120,sky:'art/sky-dyson.webp'});
  Art.image=path=>({path,width:256,height:128});
  cam.surfacePan=.35;r.begin(cam,'art/sky-golden-canyon.webp','#fff');
  return calls;
 })()`);
 assert.deepEqual(Array.from(paths),['orbital art/sky-omicron.webp','clip','orbital art/sky-dyson.webp','plate art/sky-golden-canyon.webp']);
});
