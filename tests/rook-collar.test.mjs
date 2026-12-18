import test from 'node:test';
import assert from 'node:assert/strict';
import {tailorCollar} from '../scripts/play/rook-collar.mjs';

const sub=(a,b)=>a.map((v,j)=>v-b[j]);
const cross=(a,b)=>a.map((_,k)=>a[(k+1)%3]*b[(k+2)%3]-a[(k+2)%3]*b[(k+1)%3]);

// Check the orientation of the lining, seam and face independently of
// culling. The review renderer draws both sides of an open cloth mesh.
function verifyCut(m,atlas,cotton){
 const {p,n,panelUV:uv}=m,edges=new Map();
 assert.ok(p.length>9000&&p.length%9===0);
 for(const field of ['p','n','c','panelUV','uv','e']){
  const stride=field==='uv'?2:field==='e'?1:3;
  assert.equal(m[field].length,p.length*stride/3);
  assert.ok(m[field].every(Number.isFinite));
 }
 for(let i=0;i<p.length;i+=9){
  const [a,b,c]=[0,3,6].map(k=>p.slice(i+k,i+k+3));
  const normal=cross(sub(b,a),sub(c,a));
  assert.ok(Math.hypot(...normal)>1e-10);
  assert.ok(normal.reduce((s,x,k)=>s+x*(n[i+k]+n[i+k+3]+n[i+k+6]),0)>0);
  for(let j=i;j<i+9;j+=3){
   assert.ok(Math.abs(Math.hypot(n[j],n[j+1],n[j+2])-1)<1e-7);
   const u=Math.floor(uv[j]*atlas.w),v=Math.floor(uv[j+1]*atlas.h);
   if(cotton)assert.ok(u>=1680&&u<=1904&&v>=1360&&v<=1624);
   else assert.ok(u>=1540&&u<2048&&v>=1643&&v<=2001);
   assert.equal(atlas.pixels[4*(v*atlas.w+u)+3],255);
  }
  for(const [u,v] of [[a,b],[b,c],[c,a]]){
   const from=u.join('/'),to=v.join('/');
   const key=[from,to].sort().join('|');
   const item=edges.get(key)??[0,0];
   item[0]++;item[1]+=from<to?1:-1;
   edges.set(key,item);
  }
 }
 assert.ok([...edges.values()].every(([count,dir])=>count===2&&dir===0));
}

test('Rook neutral shirt and leather are closed, oriented and separate from the portrait atlas',()=>{
 const atlas={w:2048,h:2051,pixels:new Uint8ClampedArray(2048*2051*4).fill(127)};
 for(let y=1360;y<=1624;y++)for(let x=1680;x<=1904;x++)atlas.pixels[(y*2048+x)*4+3]=255;
 const original=atlas.pixels.slice();
 const draw=key=>({key,scale:[1,1,1],pos:[0,0,0],basis:[[1,0,0],[0,1,0],[0,0,1]],
  obj:{m:{p:[0,0,.1,0,.03,.08,.1,0,.1],n:[0,0,1,0,0,1,0,0,1],e:[0,0,-10],panelUV:Array(9).fill(.5)}}});
 const head=draw('arrival head rook'),coat=draw('arrival uniform'),shirt=draw('fitting standing placket rook');
 head.scale.fill(.836);head.pos=[-.005,1.484,.016];
 head.obj.m.p[1]=-.05;
 head.obj.m.p[7]=-.05;
 const initial=structuredClone(head.obj.m);
 coat.obj.m.collarStart=0;coat.obj.m.collarEnd=3;
 const draws=[head,coat,shirt];
 assert.throws(()=>tailorCollar([coat,shirt],atlas),/settled Rook/);
 tailorCollar(draws,atlas);
 assert.notEqual(initial.p[2],head.obj.m.p[2]);
 for(const key of ['p','n'])assert.deepEqual(Array.from(head.obj.m[key].slice(3)),initial[key].slice(3));
 assert.equal(draws.length,4);
 verifyCut(shirt.obj.m,atlas,true);
 verifyCut(draws.at(-1).obj.m,atlas,false);
 for(let y=0;y<atlas.h;y++){
  const start=y*atlas.w*4,end=start+4*(y>=1643&&y<=2001?1540:atlas.w);
  assert.deepEqual(atlas.pixels.subarray(start,end),original.subarray(start,end));
 }
 assert.throws(()=>tailorCollar(draws,atlas),/settled Rook/);
});
