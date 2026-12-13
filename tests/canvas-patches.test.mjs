import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const {run}=game();
const patch=run('new CanvasPatches()');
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
