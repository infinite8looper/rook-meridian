import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleBuffer,samplesForView,solvePigment,handColour} from '../scripts/play/rook-pigment.mjs';
import {armPigment,handPigment} from '../scripts/play/motor-complexion.mjs';

test('skin detail stays within the four hand and forearm charts and repeats across bakes',()=>{
 function bake(){
  const rgb=Buffer.alloc(2048*2048*3,128);
  armPigment(rgb);
  handPigment(rgb);
  return rgb;
 }
 const rgb=bake();
 assert.ok(rgb.equals(bake()));
 const counts=[0,0,0,0];
 for(let i=0;i<rgb.length;i+=3){
  if(rgb[i]===128&&rgb[i+1]===128&&rgb[i+2]===128)continue;
  const x=i/3%2048,y=Math.floor(i/3/2048);
  if(y>=646&&y<1194&&x<1024&&x%512>=6&&x%512<506)counts[+(x>=512)]++;
  else if(y>=1542&&y<2042&&x>=1536&&x%256>=6&&x%256<250)counts[2+(x>=1792)]++;
  else assert.fail('Pigment outside skin at '+[x,y]);
 }
 for(const n of counts)assert.ok(n>50000);
});

function tile(w,h,red=112,green=86,blue=74){
 const pixels=new Uint8ClampedArray(4*w*h);
 for(let i=0;i<pixels.length;i+=4)pixels.set([red,green,blue,255],i);
 return {w,h,pixels};
}

function example(diff,change=()=>{}){
 const surface=tile(4,4);
 const sheet=tile(3,3,112+diff,86+diff,74+diff);
 const frames=samplesForView([surface],sheet,[0,0,3,3],record=>{
  const {pixels}=tile(6,6),depth=new Float32Array(36).fill(.122);
  for(let i=0;i<36;i++)record(surface,i,.122,20,.5,.5,1);
  change({depth,record});
  return {pixels,depth};
 });
 return {surface,frames};
}

test('sample buffer excludes overlay materials, low confidence and invalid lookup borders',()=>{
 const a=tile(3,3),s=sampleBuffer([a],6);
 s.record(a,0,.121,4,.1,.2,.88);
 s.record(tile(3,3),1,.121,4,.1,.2,.88);
 s.record(a,2,.121,4,.1,.2,.01);
 s.record(a,3,.121,8,.1,.2,1);
 s.record(a,4,.121,24,.1,.2,1);
 s.record(a,5,.121,5,.1,.2,1);
 assert.deepEqual([...s.id],[1,0,0,0,0,0]);
 assert.equal(s.depth[0],Math.fround(.121));
});

test('a hidden subpixel or an unrelated material at one corner invalidates the entire observation',()=>{
 const hidden=example(13,({depth})=>{depth[14]=.19});
 const overlap=example(13,({record})=>record(tile(3,3),21,.122,4,.5,.5,1));
 assert.equal(hidden.frames[0].size,0);
 assert.equal(overlap.frames[0].size,0);
 assert.throws(()=>solvePigment(hidden.surface,hidden.frames),/never visible/);
});

test('one native residual is shared across four bilinear samples and preserves alpha',()=>{
 const {surface,frames}=example(16);
 assert.equal(frames[0].size,1);
 assert.deepEqual([...frames[0].target],[16,16,16,1]);
 assert.equal(solvePigment(surface,frames),4);
 for(const i of [20,24,36,40]){
  assert.ok(surface.pixels[i]>119&&surface.pixels[i]<=128);
  assert.equal(surface.pixels[i]-surface.pixels[i+2],38);
 }
 for(let i=3;i<surface.pixels.length;i+=4)assert.equal(surface.pixels[i],255);
 assert.equal(surface.pixels[0],112);
});

test('competing cameras average their residuals instead of overwriting one another',()=>{
 const a=example(18),b=example(-18),original=a.surface.pixels.slice();
 solvePigment(a.surface,[...a.frames,...b.frames]);
 solvePigment(b.surface,[...b.frames,...a.frames]);
 assert.deepEqual(a.surface.pixels,b.surface.pixels);
 assert.deepEqual(a.surface.pixels,original);
});

test('extreme residuals are downweighted and bounded in texture space',()=>{
 const {surface,frames}=example(140);
 assert.ok(frames[0].target[3]<.1);
 solvePigment(surface,frames,{cap:9});
 assert.ok(surface.pixels[20]<=121&&surface.pixels[20]>112);
});

test('hand atlases keep nail masks and geometry intact and use separate islands',()=>{
 const hands=[1,-1].map(x=>({
  key:'fitting resting hand neutral rook'+x,basis:[[1,0,0],[0,1,0],[0,0,1]],
  scale:[1,1,1],pos:[x*.22,.8,0],
  obj:{m:{swatch:'rear',p:[0,0,0,.01,0,0,0,.01,0],e:[0,0,0],
   panelUV:new Float32Array([0,0,.47,0,0,.094,0,0,.47])}}
 }));
 const saved=hands.map(d=>d.obj.m.p.slice());
 const atlas=handColour(hands);
 assert.equal(atlas.w,4096);
 assert.notEqual(hands[0].obj.m.panelUV[0],hands[1].obj.m.panelUV[0]);
 for(const [i,d] of hands.entries()){
  assert.deepEqual(d.obj.m.p,saved[i]);
  assert.ok(d.obj.m.panelUV[5]<.18);
  assert.equal(d.obj.m.swatch,'palms');
 }
 assert.throws(()=>handColour(hands),/unpainted/);
});

test('the DeckRaster diagnostic reports actual bilinear gain and leaves colour and depth unchanged',async()=>{
 const {game}=await import('./helpers/legacy-game.mjs');
 const run=game();
 const render=run(`(panel,studioSample)=>{
  const r=Object.assign(Object.create(DeckRaster.prototype),{width:6,height:6,sx:6,sy:6,
   frame:{data:new Uint8ClampedArray(144)},depth:new Float32Array(36),studioSample});
  const a=(x,y)=>[x,y,1,0,0,1,0,0,0,.5,.5,.8];
  r.triangle(a(-.8,.8),a(.8,.8),a(.05,-.8),[0,0,0],0,null,false,null,false,1,false,0,null,[panel]);
  return [r.frame.data,r.depth];
 }`);
 const first=tile(4,4),trace=sampleBuffer([first],36);
 const a=render(first),b=render(first,trace.record);
 assert.deepEqual(a,b);
 assert.equal(trace.id[14],1);
 assert.equal(trace.depth[14],1);
 assert.equal(trace.texel[14],20);
 assert.equal(trace.fx[14],.5);
 assert.equal(trace.fy[14],.5);
 assert.equal(Math.round(trace.gain[14]*112),a[0][14*4]);
});
