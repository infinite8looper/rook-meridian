import {test} from 'node:test';
import assert from 'node:assert/strict';
import {portrait,skinAtlas} from '../scripts/play/rook-portrait.mjs';
import {crown} from '../scripts/play/studio-volume.mjs';

function head(){
 const m={swatch:'face',fineLocks:9,e:[0,0,0,-7,-7,-7,-8,-8,-8],
   p:new Float64Array(27),n:new Float64Array(27),panelUV:new Float32Array(27),
   c:Array(27).fill(.5),uv:Array(18).fill(0)};
 for(let i=0;i<9;i++){
  m.p.set([(34+i%3)/836,(125-i%2-(i===2?24:0))/836,91/836],i*3);
  m.n[i*3+2]=1;
  if(i>=6){m.uv[2*i]=.92;m.uv[2*i+1]=.61}
 }
 return {key:'fitting arrival head rook booth',obj:{m},basis:[[1,0,0],[0,1,0],[0,0,1]],pos:[0,1.484,0],scale:Array(3).fill(.836)};
}

test('the fitted head rejects other residents and non-rest frames',()=>{
 assert.throws(()=>portrait({...head(),key:'arrival head kade'}),/neutral Rook/);
 assert.throws(()=>portrait({...head(),scale:[.836,1,.836]}),/neutral Rook/);
 assert.throws(()=>skinAtlas(head(),{w:1536,h:1024,pixels:[]}),/portrait sheet/);
});

test('sculpt and locks preserve the source, unit normals, joint materials and crown limits',()=>{
 const draw=head(),source=draw.obj.m,original=structuredClone(source);
 portrait(draw);
 const {m}=draw.obj;
 assert.deepEqual(source,original);
 assert.ok(m.p[1]<source.p[1]);
 assert.equal(m.e.length%3,0);
 assert.ok(m.e.length>9&&m.e.slice(9).every(x=>x===-10));
 assert.deepEqual(m.uv.slice(0,18),source.uv);
 assert.equal(m.p.length,3*m.e.length);
 assert.equal(m.uv.length,2*m.e.length);
 assert.equal(m.panelUV.length,m.p.length);
 assert.equal(m.c.length,m.p.length);
 const {set}=crown.stencil();
 for(let j=0;j<m.p.length;j+=3){
  assert.ok(Math.abs(1-Math.hypot(m.n[j],m.n[j+1],m.n[j+2]))<1e-7);
  set(m.p[j]*836,1484+m.p[j+1]*836,m.p[j+2]*836);
 }
 const pixels=new Uint8Array(1536*1024*4).fill(124);
 const atlas=skinAtlas(draw,{pixels,w:1536,h:1024});
 assert.equal(atlas.pixels.length,4*atlas.w*atlas.h);
 assert.ok(m.panelUV.every(v=>v>=0&&v<=1));
 assert.equal(m.panelUV[2],0); // Iris opening
 assert.ok(m.panelUV[8]>0); // Cheek
 for(let i=3;i<9;i++)assert.equal(m.panelUV[3*i+2],0);
 for(let i=0;i<m.e.length;i++){
  if(!m.panelUV[3*i+2])continue;
  const col=Math.floor(m.panelUV[3*i]*atlas.w),row=Math.floor(m.panelUV[3*i+1]*atlas.h);
  const start=(row*atlas.w+col)*4;
  assert.equal(atlas.pixels[start],124);
  assert.equal(atlas.pixels[start+3],255);
 }
 assert.deepEqual(source,original);
});
