import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const {run}=game();
const patch=run('new CanvasPatches()');

test('the busy-port Canvas path preserves every painted face, fitted part, depth and wear colour',()=>{
 const {run:check}=game();
 check(`
 const ImageData=class {};
 const cv=document.createElement('canvas'),ctx=cv.getContext('2d');
 const r=Object.assign(Object.create(SpaceRenderer.prototype),{
  cam:{eye:[0,0,0],basis:V.basis()},canvas:cv,ctx,lens:[1,.625]
 });
 const submit=projectCanvasMetal;
 let fastCalls=0;
 projectCanvasMetal=(...args)=>{fastCalls++;return submit(...args)};
 function capture(total,order){
  const f=canvasFaces;
  const result=[order.slice(0,total),f.xy.slice(0,f.first[total-1]+2*f.size[total-1])];
  for(const field of ['first','depth','size','ink','part','textureAt','shade','lightInk'])result.push(f[field].slice(0,total));
  r.snapshot=result;
 }
 r.paintCanvasFaces=(ctx,total,order)=>capture(total,order);
 r.patches={paint:(ctx,order,start,total)=>capture(total,order)};
 function plate(model,range,bank,mode,joined){
  const m=shipMesh(model),obj={m,radius:contactTree(m).hi.reduce((n,x)=>n+Math.abs(x),0)+5};
  const o={obj,mode,pos:[range*.2,5,range],scale:[9,7,8],basis:V.basis(1.03,.1,bank),finish:hullFinish(407)};
  r.fog=bank?{density:.00042,color:'#635467'}:null;
  r.snapshot=null;
  if(joined)r.drawCanvasBody([o,{...o,pos:[range*.19,3,range+4],finish:hullFinish(175)}]);
  else r.drawCanvasMesh(o);
  return r.snapshot;
 }
 `);
 for(const shot of [[49,320,0,false],[49,460,.7,true],[1,190,-.43,false],[49,8400,.58,false]]){
  const [model,d,bank,joined]=shot;
  const shoot=mode=>check(`plate(${model},${d},${bank},${mode},${joined})`);
  // Mode 3 uses the general painter with identical light in the absence of bank lamps.
  const previous=check('fastCalls'),reference=shoot(3);
  assert.ok(reference?.[0].length>0);
  assert.equal(check('fastCalls'),previous);
  assert.deepEqual(shoot(0),reference);
  assert.equal(check('fastCalls'),previous+(joined?2:1));
 }
});
function draw(triangles,w,h,left=0,top=0,order=triangles.map((_,i)=>i)){
 const faces={first:triangles.map((_,i)=>6*i),ink:triangles.map(a=>a[0]),xy:triangles.flatMap(a=>a.slice(1))};
 const out=new Uint8ClampedArray(w*h*4);
 patch.raster(faces,order,0,order.length,left,top,w,h,out);
 return out;
}

test('a shared diagonal has no cracks or doubled samples, including black and mirrored faces',()=>{
 const a=[0,0,0,3,0,3,3],b=[0xffffff,0,0,0,3,3,3];
 const result=draw([a,b],3,3);
 assert.deepEqual(result,draw([b,a],3,3));
 assert.deepEqual(result,draw([[0,3,3,3,0,0,0],b],3,3));
 for(let i=3;i<result.length;i+=4)assert.equal(result[i],255);
 assert.deepEqual([...result.slice(8,12)],[0,0,0,255]);
 assert.deepEqual([...result.slice(24,28)],[255,255,255,255]);
});

test('opaque colours, subpixel coverage and clearing between frames',()=>{
 const cover=[0xacf120,-1,-1,4,-1,-1,4],half=[0xb3119c,0,0,.99,0,0,.99];
 assert.deepEqual([...draw([half],1,1)],[179,17,156,64]);
 assert.deepEqual([...draw([cover,half],1,1)],[174,185,63,255]);
 assert.deepEqual([...draw([cover,half],1,1,0,0,[1,0])],[172,241,32,255]);
 assert.deepEqual([...draw([[0xffffff,1,1,2,1,3,1]],1,1)],[0,0,0,0]);
});

test('rejecting empty bounds retains hairlines, translated quarter-pixel ties and the original painter order',()=>{
 const miss=run('CanvasPatches.missesSamples');
 assert.ok(!miss(-1.25,-1.25,.75,.75));
 assert.ok(miss(-1.24,-.76,.75,.76));
 let seed=4396;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(const origin of [-7,0,1141]){
  const input=Array.from({length:3000},(_,i)=>{
   const x=origin+Math.floor(random()*40)/4,y=origin+random()*9;
   return [i*1579,x,y,x+(random()-.5)*1e-6,y+random(),x+random(),y+random()*.25];
  });
  const kept=input.filter(([,a,b,c,d,e,f])=>!miss(Math.min(a,c,e),Math.max(a,c,e),Math.min(b,d,f),Math.max(b,d,f)));
  assert.ok(kept.length<input.length*.8);
  assert.deepEqual(draw(kept,10,10,origin,origin),draw(input,10,10,origin,origin));
 }
});

test('scanlines agree with independent point-in-triangle sampling under translation and clipping',()=>{
 let state=24367;
 const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 for(let trial=0;trial<24;trial++){
  const left=trial-10,top=trial*-3,w=11,h=9;
  const faces=Array.from({length:11},()=>[Math.floor(random()*0x1000000),...Array.from({length:6},(_,i)=>(i%2?top:left)+random()*19-5)]);
  const pixels=draw(faces,w,h,left,top);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const sum=[0,0,0];let n=0;
   for(const u of [x+.25+left,x+.75+left])for(const v of [y+.25+top,y+.75+top]){
    const edge=(a,b,c,d)=>(u-a)*(d-b)-(v-b)*(c-a);
    const hit=faces.findLast(([,a,b,c,d,e,f])=>{
     const s=edge(a,b,c,d),t=edge(c,d,e,f),q=edge(e,f,a,b);
     return Math.min(s,t,q)>0||Math.max(s,t,q)<0;
    });
    if(hit){n++;for(let i=0;i<3;i++)sum[i]+=hit[0]>>(16-i*8)&255}
   }
   const pos=4*(y*w+x);
   const expected=new Uint8ClampedArray([...sum.map(k=>k/(n||1)),255*n/4]);
   assert.deepEqual(pixels.subarray(pos,pos+4),expected);
  }
 }
});

test('opaque cliff spans wrap the atlas, tint the grain and keep lamps in depth order',()=>{
 const parts=[{rockTile:{width:2,data:new Uint8ClampedArray([
   200,0,0,255,0,160,0,255,0,0,120,255,100,100,100,255
 ])},uv:[0,0,2,0,2,2,0,0,2,2,0,2]}];
 const faces={first:[0,6,12],ink:[0,0,0xffa010],part:[0,0,0],textureAt:[0,6,-1],
  lightInk:[0x80ffff,0x80ffff,0],xy:[7,9,11,9,11,13,7,9,11,13,7,13,7,9,9,9,7,11]};
 const out=new Uint8ClampedArray(4*4*4);
 patch.raster(faces,[2,0,1],0,3,7,9,4,4,out,parts);
 for(let y=0;y<4;y++)for(let x=0;x<4;x++){
  const i=4*(4*y+x);
  assert.deepEqual([...out.slice(i,i+4)],[
   [100,0,0,255],[0,160,0,255],[0,0,120,255],[50,100,100,255]
  ][(x%2)+2*(y%2)]);
 }
 patch.raster(faces,[0,1,2],0,3,7,9,4,4,out,parts);
 assert.deepEqual([...out.slice(0,4)],[255,160,16,255]);
 assert.deepEqual([...out.slice(-4)],[50,100,100,255]);
});

test('cliff spans stop at a cached picture, clipped face, blended colour or unsupported material',()=>{
 const checks=run(`(()=>{
  const patches=new CanvasPatches(),ctx={canvas:{width:64,height:64},drawImage(){}};
  const calls=[];
  patches.cliff={width:64,height:64,image:{data:[]},ctx:{putImageData(){}}};
  patches.raster=(_,order,start,end)=>calls.push([start,end]);
  growCanvasFaces(1600);
  const {xy,first,size,ink,textureAt,order,lightInk,part}=canvasFaces;
  for(let i=0;i<1600;i++){
   order[i]=i;first[i]=6*i;size[i]=3;ink[i]=0;textureAt[i]=0;lightInk[i]=0xffffff;part[i]=0;
   xy.set([-5,-3,12,2,10,10],i*6);
  }
  for(const [field,value] of [[size,0],[size,4],[ink,-1],[part,1],[lightInk,-1]]){
   const saved=field[1520];field[1520]=value;
   if(patches.opaque(ctx,order,0,1600,[{rockTile:{}},{}])!==1520)throw Error('skipped barrier');
   field[1520]=saved;
  }
  return calls;
 })()`);
 assert.deepEqual(Array.from(checks,x=>Array.from(x)),Array.from({length:5},()=>[0,1520]));
});

test('a standalone truss keeps the whole draw on paths if even the last face needs a special material',()=>{
 const result=run(`(()=>{
  const patches=new CanvasPatches(),ctx={canvas:{width:920,height:480},drawImage(){}};
  const calls=[];
  patches.cliff={width:512,height:256,image:{data:[]},ctx:{putImageData(){}}};
  patches.raster=(_,order,start,end,x,y,w,h)=>calls.push([end,x,y,h]);
  growCanvasFaces(4300);
  const {order,first,ink,size,textureAt,xy}=canvasFaces;
  for(let i=0;i<4300;i++){
   order[i]=i;first[i]=i*6;ink[i]=0;size[i]=3;textureAt[i]=-1;
   xy.set([208,51,616,90,330,223],i*6);
  }
  for(const [field,fail] of [[size,4],[ink,-1],[textureAt,0]]){
   const prev=field[4299];field[4299]=fail;
   if(patches.opaque(ctx,order,0,4300)!==0)throw Error('partial patch');
   field[4299]=prev;
  }
  if(patches.opaque(ctx,order,0,4300)!==4300)throw Error('missed open frame');
  xy[5]=460;
  if(patches.opaque(ctx,order,0,4300)!==0)throw Error('oversized sparse patch');
  return calls;
 })()`);
 assert.deepEqual(Array.from(result,r=>Array.from(r)),[[4300,208,51,172]]);
});

test('a fitting, projected material, transparent pane or clipped polygon breaks a run before its own record',()=>{
 const stops=run(`(()=>{
  const patches=new CanvasPatches(),result=[];
  growCanvasFaces(500);
  const {xy,first,size,ink,textureAt,order}=canvasFaces;
  for(let i=0;i<500;i++){
   order[i]=i;first[i]=6*i;size[i]=3;ink[i]=0;textureAt[i]=-1;
   xy.set([1,1,10,1,10,10],i*6);
  }
  patches.paint=(g,order,a,b)=>result.push([a,b]);
  for(const [field,value] of [[size,0],[textureAt,6],[ink,-1],[size,4]]){
   const saved=field[245];field[245]=value;
   if(patches.batch(null,order,0,500)!==245)throw Error('skipped barrier');
   field[245]=saved;
  }
  xy[4]=600;
  if(patches.batch(null,order,0,500)!==0)throw Error('large object should take the path renderer');
  return result;
 })()`);
 assert.deepEqual(Array.from(stops,x=>Array.from(x)),Array.from({length:4},()=>[0,245]));
});

test('a distant view follows a bank within a fraction of a pixel and rejects parallax',()=>{
 const {basis,dot}=run('V'),project=run('canvasFootprint'),fit=run('canvasReprojection');
 const center=[415,-89,1600],radius=32,sx=950,sy=900;
 function camera(yaw,pitch,roll,origin=center){
  const axes=basis(yaw,pitch,roll),offset=axes.map(axis=>dot(axis,origin));
  return {footprint:project(axes,offset,sx,sy,radius),point(v){
   const p=axes.map(axis=>dot(axis,v.map((n,i)=>origin[i]+n*radius)));
   return [sx*(p[0]/p[2]-offset[0]/offset[2]),-sy*(p[1]/p[2]-offset[1]/offset[2])];
  }};
 }
 const first=camera(0,0,0);
 for(const pose of [[.05,-.03,.10],[-.06,.01,-.04],[.14,.03,0]]){
  const next=camera(...pose),warp=fit(first.footprint,next.footprint);
  assert.ok(warp);
  const [a,b,c,d]=warp;
  for(let i=0;i<600;i++){
   const v=basis(i*.27,i*.013)[2];
   const [x,y]=first.point(v),[u,w]=next.point(v);
   assert.ok(Math.hypot(a*x+c*y-u,b*x+d*y-w)<.36);
  }
 }
 assert.equal(fit(first.footprint,camera(0,0,0,[720,-89,1600]).footprint),null);
 assert.equal(fit(first.footprint,camera(0,0,0,[415,-89,900]).footprint),null);
 assert.equal(fit(first.footprint,camera(0,0,.7).footprint),null);
});

test('a queued contact applies its turn around the projected centre and restores the context',()=>{
 const paint=run('paintCanvasPicture'),calls=[];
 const ctx=Object.fromEntries(['save','transform','drawImage','restore'].map(name=>[name,(...args)=>calls.push([name,...args])]));
 const transform=[.99,.06,-.06,.99,470.25,302];
 paint(ctx,['boat',-7,-8,2000,transform]);paint(ctx,['lamp',64,36,300]);
 assert.deepEqual(calls,[['save'],['transform',...transform],['drawImage','boat',-7,-8],['restore'],['drawImage','lamp',64,36]]);
});

test('every byte of the rock atlas under every light level agrees with straight RGB, including the extremes',()=>{
 const w=256,pixels=new Uint8ClampedArray(w*w*4),out=new Uint8ClampedArray(pixels.length);
 const faces={first:[],ink:[],part:[],textureAt:[],lightInk:[],xy:[]};
 const uv=[],order=[],parts=[{rockTile:{width:w,data:pixels},uv}];
 for(let y=0;y<w;y++){
  for(let x=0;x<w;x++)pixels.set([x,255-x,x,255],4*(w*y+x));
  const y1=y+1;
  for(const tri of [[0,y,w,y,w,y1],[0,y,w,y1,0,y1]]){
   order.push(order.length);faces.first.push(faces.xy.length);faces.xy.push(...tri);
   faces.ink.push(0);faces.part.push(0);faces.textureAt.push(uv.length);
   faces.lightInk.push((y<<16)|((255-y)<<8)|(255-y));uv.push(...tri.map(q=>q/w));
  }
 }
 patch.raster(faces,order,0,order.length,0,0,w,w,out,parts);
 for(let y=0;y<w;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x);
  assert.equal(out[i],Math.round(x*y/255));
  assert.equal(out[i+1],Math.round((255-x)*(255-y)/255));
  assert.equal(out[i+2],Math.round(x*(255-y)/255));
  assert.equal(out[i+3],255);
 }
 // Reuse the previous full page for two isolated slivers. The intervening
 // blocks must cease to contribute to the window and the open shaft.
 patch.raster(faces,[1,510],0,2,0,0,w,w,out,parts);
 assert.equal(out[3],255);
 assert.equal(out[4*(w*128+128)+3],0);
 assert.equal(out.at(-1),255);
});

test('packed atlas lookups respect slice offsets and preserve byte order on unaligned views',()=>{
 const colors=[183,68,7,255,4,176,120,255,45,90,233,255,109,180,24,255];
 const faces={first:[0,6],xy:[0,0,2,0,2,2,0,0,2,2,0,2],ink:[0,0],part:[0,0],textureAt:[0,6],lightInk:[0xffffff,0xffffff]};
 for(const offset of [1,4]){
  const data=new Uint8ClampedArray(32).fill(93),input=new Uint8ClampedArray(32).fill(13);
  const pixels=input.subarray(offset,offset+16);pixels.set(colors);
  const mesh={uv:[0,0,1,0,1,1,0,0,1,1,0,1],rockTile:{width:2,data:pixels}};
  patch.raster(faces,[0,1],0,2,0,0,2,2,data.subarray(offset,offset+16),[mesh]);
  assert.deepEqual([...data],[...Array(offset).fill(93),...colors,...Array(16-offset).fill(93)]);
 }
});

test('repeated fittings keep distinct cached views and repaint only a moving part',()=>{
 assert.ok(run(`(()=>{
  const r=Object.create(SpaceRenderer.prototype),draws=[];
  r.canvas={width:240,height:160};r.cam={eye:[0,0,0],basis:V.basis()};r.lens=[1,.66];
  r.ctx={drawImage(image){draws.push(image)}};r.fog={density:0};
  const obj={m:Landmarks.alborada(),radius:550},owner={};
  const parts=[.4,1.2,2.1].map(yaw=>({obj,owner,pos:[0,0,3000],scale:[1,1,1],
   basis:V.basis(yaw,.2,.09),mode:21,color:'#ffffff'}));
  r.drawCanvasBody(parts);
  const images=draws.slice();
  if(draws.length!==3||new Set(images).size!==3)return false;
  draws.length=0;r.drawCanvasBody(parts);
  if(draws.length!==3||draws.some((v,i)=>v!==images[i]))return false;
  parts[1].basis=V.basis(-1.3,.2,.09);
  draws.length=0;r.drawCanvasBody(parts);
  return draws.length===3&&draws[0]===images[0]&&draws[1]!==images[1]&&draws[2]===images[2];
 })()`));
});

test('the reserve of retired surfaces stays bounded with crowded and changing views',()=>{
 const r=run('Object.create(SpaceRenderer.prototype)');
 for(let width=6;width<=106;width+=2){
  for(let n=0;n<60;n++)r.retireCanvasTile({width});
  assert.equal(r.retiredTiles.get(width).length,Math.min(24,Math.floor(65536/(width*width))));
 }
});
