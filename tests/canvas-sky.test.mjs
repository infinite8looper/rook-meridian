import assert from 'node:assert/strict';
import test from 'node:test';
import { game } from '../scripts/play/seed-chapter.mjs';

const {run}=game();
const project=run('projectCanvasPanorama'),basis=run('V.basis');
test('WebGL samples the original sky with the Canvas seam width and allocates no intermediate canvas',()=>{
 const {run}=game();
 run(`
 const path='art/sky-frontier.webp',reads=[];
 Art.image=()=>({width:2000,height:1000});
 document.createElement=()=>({getContext(type,options){
  reads.push(options.willReadFrequently);
  return {drawImage(){},fillRect(){},createLinearGradient:()=>({addColorStop(){}})};
 }});
 const gl={createTexture:()=>({}),bindTexture(){},texImage2D(){},texParameteri(){}};
 const gpu=Object.assign(Object.create(SpaceRenderer.prototype),{gl,images:new Map()});
 `);
 assert.ok(run('gpu.tex(path)===gpu.tex(path)&&!Art.panoramas.has(path)'));
 assert.equal(run('gpu.skyOverlaps.get(path)'),170/2000);
 assert.equal(run('reads.length'),0);
 assert.ok(run('Art.panorama(path).width===1830&&Art.panoramas.has(path)'));
 assert.deepEqual(Array.from(run('reads')),[true,true]);
});

function arrival(){
 const {run}=game();
 run(`
 const skyJobs=[],seen=[],path='art/sky-frontier.webp',other='art/sky-rim.webp';
 const viewer=Object.assign(Object.create(SpaceRenderer.prototype),{
  canvas:{width:800,height:600},ctx:{fillRect(){}},resize(){},tex(){return null},
  projectedSkies:new Map(),drawCanvasPanorama(image){seen.push(image);this.projectedSkies.set(image,1)}
 });
 const begin=sky=>viewer.begin({eye:[0,0,0],basis:V.basis(),fov:1},sky,'#fff');
 const delivered={width:2,height:1,pixels:new ArrayBuffer(8)};
 Art.cache=name=>Art.images.set(name,{width:80,height:40,decode:async()=>{}});
 globalThis.OffscreenCanvas=class{};
 const decoded=[];
 globalThis.createImageBitmap=async source=>{decoded.push(source);return source};
 globalThis.Worker=class{
  constructor(url){this.url=url;skyJobs.push(this)}
  postMessage(data,transfer){this.sent=data;this.transfer=transfer}
  terminate(){this.closed=true}
  deliver(data=delivered){return this.onmessage({data})}
 };
 `);
 return run;
}
test('the WebGL sky worker transfers unjoined pixels once and releases its full-size buffer',()=>{
 const run=arrival();
 run(`const uploads=[],gpu=Object.assign(Object.create(SpaceRenderer.prototype),{
  gl:{createTexture:()=>({}),bindTexture(){},texImage2D(...args){uploads.push(args)},texParameteri(){}},images:new Map()});
  gpu.prepareSkyTexture(path);gpu.prepareSkyTexture(path);`);
 assert.ok(run("skyJobs.length===1&&skyJobs[0].sent.raw&&skyJobs[0].sent.url.endsWith('/sky-frontier.webp')"));
 assert.ok(run("!gpu.tex(path)&&!Art.images.has(path)&&!uploads.length"));
 assert.ok(run(`const data={width:20,height:10,pixels:new ArrayBuffer(800)};
  skyJobs[0].deliver(data);gpu.tex(path)===gpu.tex(path)&&uploads.length===1&&
  uploads[0][3]===20&&uploads[0][4]===10&&uploads[0][8].buffer===data.pixels&&
  !gpu.skyJob&&gpu.skyOverlaps.get(path)===.1&&skyJobs[0].closed`));
 assert.ok(run('gpu.prepareSkyTexture(path);skyJobs.length===1'));
});
test('a flight change discards stale GPU pixels and a failed or timed-out worker restores ordinary loading',()=>{
 const run=arrival();
 run(`const gpu=Object.assign(Object.create(SpaceRenderer.prototype),{gl:{},images:new Map()});
  let timeout;globalThis.setTimeout=fn=>{timeout=fn};
  gpu.prepareSkyTexture(path);const stale=timeout;gpu.prepareSkyTexture(other);
  stale();skyJobs[0].deliver();`);
 assert.ok(run('skyJobs[0].closed&&gpu.skyJob.path===other&&!gpu.skyJob.ready&&!Art.images.has(path)'));
 assert.ok(run('skyJobs[1].deliver({...delivered,width:7});!gpu.skyJob&&Art.images.has(other)'));
 assert.ok(run('gpu.prepareSkyTexture(path);timeout();skyJobs[2].deliver();!gpu.skyJob&&Art.images.has(path)'));
});
test('the receiving sky is prepared once, used on arrival and released at departure',async()=>{
 const run=arrival();
 await run('viewer.prepareArrivalSky(path)');
 await run('viewer.prepareArrivalSky(path)');
 assert.equal(run('skyJobs.length'),1);
 assert.ok(run("skyJobs[0].sent.endsWith('/sky-frontier.webp')&&!Art.images.has(path)&&!decoded.length"));
 await run('skyJobs[0].deliver({stamp:true,width:2811,height:1536})');
 assert.ok(run(`decoded.length===1&&decoded[0].width===201&&decoded[0].height===220&&
  skyJobs[0].transfer.length===1&&skyJobs[0].transfer[0]===decoded[0]&&skyJobs[0].sent===decoded[0]`));
 run('skyJobs[0].deliver();begin(other);begin(path);begin(path)');
 assert.ok(run('skyJobs[0].closed&&seen.length===2&&seen.every(i=>i===viewer.arrivalSky)&&viewer.arrivalSky.used'));
 run('begin(other)');
 assert.ok(run('!viewer.arrivalSky&&!viewer.projectedSkies.size'));
});
test('a superseded job or a slow reply cannot replace the sky mid-flight',async()=>{
 const run=arrival();
 await run('viewer.prepareArrivalSky(other)');
 await run('viewer.prepareArrivalSky(path)');
 run('skyJobs[0].deliver()');
 assert.ok(run('skyJobs[0].closed&&viewer.arrivalJob.worker===skyJobs[1]&&!viewer.arrivalSky'));
 run('begin(path);skyJobs[1].deliver();begin(path)');
 assert.ok(run('skyJobs[1].closed&&!viewer.arrivalJob&&!viewer.arrivalSky&&!seen.length'));
});
test('a flight change during cloud filtering closes the stamp without posting it to another worker',async()=>{
 const run=arrival();
 await run('viewer.prepareArrivalSky(path)');
 run(`
 let release,closed=0;
 globalThis.createImageBitmap=()=>new Promise(resolve=>{release=()=>resolve({close(){closed++}})});
 const pending=skyJobs[0].deliver({stamp:true,width:2811,height:1536});
 `);
 await run('viewer.prepareArrivalSky(other)');
 await run('release();pending');
 assert.ok(run('closed===1&&skyJobs[0].closed&&!skyJobs[0].transfer&&viewer.arrivalJob.worker===skyJobs[1]'));
 run('skyJobs[1].deliver(null)');
 assert.ok(run('!viewer.arrivalJob&&!Art.images.has(path)&&Art.images.has(other)'));
});
test('missing workers, decode failure and invalid pixels fall back to the ordinary sky',async()=>{
 const run=arrival();
 await run('viewer.prepareArrivalSky(path)');
 run('skyJobs[0].deliver({...delivered,width:3});begin(path)');
 assert.ok(run('skyJobs[0].closed&&!viewer.arrivalSky&&!viewer.arrivalJob&&Art.images.has(path)'));
 await run('Art.cache=name=>Art.images.set(name,{decode:async()=>{throw Error("bad image")}});viewer.prepareArrivalSky(path)');
 assert.ok(run('skyJobs[1].closed&&!viewer.arrivalJob'));
 await run('globalThis.Worker=undefined;viewer.prepareArrivalSky(path)');
 assert.ok(run('skyJobs.length===2&&!viewer.arrivalJob&&!viewer.arrivalSky'));
});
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

test('the Canvas nebula captures one aligned sky pattern and drops it on leaving the bank',()=>{
 const {run}=game();
 const result=run(`(()=>{
  const r=Object.create(SpaceRenderer.prototype),calls=[],sky={};
  r.canvas={clientWidth:400,clientHeight:300,width:400,height:300};
  r.ctx={fillRect(){},save(){},restore(){},createPattern(canvas,repeat){calls.push(canvas===r.canvas,repeat);return sky}};
  r.tex=()=>null;
  const cam={eye:[0,0,0],basis:V.basis(),fov:1};
  for(const fog of [{density:.002277},{density:.0046,voidRadius:520,voidOffset:[0,0,0]},{density:.002277,orbitalColumn:150},null]){
   r.fog=fog;
   r.begin(cam,'art/sky-omicron.webp','#111');
   calls.push(r.orbitalFogSky===sky);
  }
  return calls;
 })()`);
 assert.deepEqual(Array.from(result),[true,'no-repeat',true,true,'no-repeat',true,false,false]);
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

test('a gate in the hangar window decodes alongside the sky and releases its bytes on upload',()=>{
 const run=arrival();
 run(`const gate='art/built-gate-cladding.webp',uploads=[];
 const gpu=Object.assign(Object.create(SpaceRenderer.prototype),{
  gl:{createTexture:()=>({}),bindTexture(){},texImage2D(...args){uploads.push(args)},texParameteri(){},generateMipmap(){}},images:new Map()});
 gpu.prepareSkyTexture(path);
 gpu.tex(gate);gpu.tex(gate);`);
 assert.ok(run("skyJobs.length===2&&skyJobs[1].sent.raw&&!Art.images.has(gate)"));
 run("skyJobs[1].deliver();gpu.tex(gate);gpu.tex(gate)");
 assert.ok(run('!gpu.gateJob&&gpu.skyJob.path===path&&!skyJobs[0].closed&&uploads.length===1&&uploads[0][8].buffer===delivered.pixels'));
 run("skyJobs[0].deliver();gpu.tex(path)");
 assert.ok(run('uploads.length===2&&!gpu.skyJob&&gpu.images.size===2'));
});

test('failed gate texture decoding returns to the image loader without repeated workers',()=>{
 const run=arrival();
 run(`const gate='art/built-gate-cladding.webp',gpu=Object.assign(Object.create(SpaceRenderer.prototype),{
  gl:{createTexture:()=>({}),bindTexture(){},texImage2D(){},texParameteri(){}},images:new Map()});
 gpu.tex(gate);skyJobs[0].deliver(null);
  if(gpu.tex(gate))throw Error('Used an incomplete fallback image');
  Object.assign(Art.images.get(gate),{complete:true,naturalWidth:80});gpu.tex(gate);`);
 assert.ok(run('skyJobs.length===1&&!gpu.gateJob&&gpu.images.has(gate)&&Art.images.has(gate)'));
});
