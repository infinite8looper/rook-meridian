import test from 'node:test';
import assert from 'node:assert/strict';
import {twill,fabricTone,fabricViews,fitCanvas} from '../scripts/play/rook-canvas.mjs';

function observation(value,range=8000){
 const w=8,h=8;
 return {w,h,cx:4,cy:830,scale:1,sx:0,sz:1,cs:1,sn:0,
  depth:new Float32Array(4*w*h).fill(1000/range),values:new Float32Array(w*h).fill(value)};
}

test('visible samples inform the same atlas without leaking hidden legs or the paper onto cloth',()=>{
 const bright=observation(53),shadow=observation(39);
 assert.ok(fabricTone([bright],0,830,0)>5);
 assert.equal(fabricTone([bright,shadow],0,830,0),0);
 assert.equal(fabricTone([observation(60,7900)],0,830,0),0);
 assert.equal(fabricTone([bright],15,830,0),0);
 bright.values[27]=0;
 assert.equal(fabricTone([bright],0,830,0),0);
});

test('camera roll rotates the sampling location and preserves the depth check',()=>{
 const frame=observation(46);
 frame.cs=0;frame.sn=1;
 for(const i of [19,20,27,28])frame.values[i]=60;
 assert.ok(fabricTone([frame],1,830,0)>10);
 assert.equal(fabricTone([frame],-1,830,0),0);
 frame.depth[6*16+8]=0;
 assert.equal(fabricTone([frame],1,830,0),0);
});

test('the original eight views reject warm skin tones and neutral paper',()=>{
 const sheet={name:'body',cells:Array.from({length:8},(_,x)=>[x,0,1,1])};
 const camera={body:sheet.cells.map((_,i)=>[i*45,0,.8,1])};
 const pixels=Uint8Array.from([[51,44,43,255],[81,38,31,255],[117,111,107,255],
  [0,0,0,255],[44,54,38,255],[35,46,50,255],[48,42,41,255],[44,45,40,255]].flat());
 const frames=fabricViews([],{images:[sheet]},camera,()=>[{w:8,h:1,pixels}],()=>({depth:new Float32Array(4)}));
 assert.deepEqual(frames.map(f=>f.values[0]>0),[true,false,false,false,false,false,true,true]);
 assert.throws(()=>fabricViews([],{images:[]},camera),/Missing/);
});

test('weave is continuous in rest coordinates and preserves the garment geometry',()=>{
 function color(x){
  const p=new Uint8ClampedArray(4);
  twill(-1,x,562,-78,p,0);
  return p;
 }
 assert.deepEqual(color(-114),color(-114));
 assert.ok(new Set(Array.from({length:80},(_,i)=>color(i+102)[0])).size>12);
 assert.ok(Math.abs(color(104-1e-7)[0]-color(104+1e-7)[0])<=1);
 const p=[.13,.49,.03,.15,.49,.03,.13,.51,.03];
 const m={swatch:'rear',p,panelUV:new Float64Array(9),e:[-1,-1,-1]};
 const draw={key:'fitting arrival trouser seat rook',scale:[1,1,1],pos:[0,0,0],
  basis:[[1,0,0],[0,1,0],[0,0,1]],obj:{m}};
 const {pixels,w,h}=fitCanvas([draw],[]);
 assert.equal(draw.obj.m.p,p);
 assert.equal(draw.obj.m.swatch,'canvas');
 assert.equal(pixels.length,4*w*h);
 assert.ok(draw.obj.m.panelUV.every(v=>v>0&&v<1));
 assert.throws(()=>fitCanvas([draw],[]),/Expected/);
});
