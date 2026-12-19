import test from 'node:test';
import assert from 'node:assert/strict';
import {fitTurn,turnPoint} from '../scripts/play/rook-turnup.mjs';
import {bandCrossings} from '../scripts/play/rook-band-check.mjs';
import {easeBand,splitBand} from '../scripts/play/rook-turn-materials.mjs';
import {splitBack,backLeather} from '../scripts/play/rook-back-panel.mjs';

function draw(p,name=''){
 const count=p.length/3;
 return {key:'fitting arrival '+name,basis:[[1,0,0],[0,1,0],[0,0,1]],
  pos:[0,0,0],scale:[1,1,1],obj:{m:{
   p:Float64Array.from(p,x=>x*.001),n:Float64Array.from(p,(_,j)=>+(j%3===0)),
   c:new Float32Array(p.length),e:new Float32Array(count).fill(-1),
   panelUV:new Float32Array(p.length),uv:new Float32Array(count*2)
  }}};
}

test('turn lifts the back more than the front while preserving wrist, shoulder and capped skin',()=>{
 const point=(part,...v)=>{const a=[];turnPoint(part,...v,a);return a};
 assert.deepEqual(point('arm',235,899,24),[235,899,24]);
 assert.deepEqual(point('sleeve',238,1300,-46),[238,1300,-46]);
 assert.ok(point('roll',240,1052,-77)[1]>point('roll',240,1052,20)[1]+20);
 for(const [x,y,z] of [[249,1090,-34],[243,1097,-15],[244,1096,-18]])
  assert.deepEqual(point('arm',x,y,z),[x,y+28.7,z]);
 assert.throws(()=>point('hand',235,887,30),/Unknown/);
});

test('a missing or malformed layer rejects the entire refit',()=>{
 const parts=['sleeve rook1 booth','forearm rook1 rolled','forearm rook1 rolled wrist']
  .map(name=>draw([259,1080,-42,259,1085,-42,259,1085,-38],name));
 const before=parts.map(d=>d.obj.m);
 assert.throws(()=>fitTurn(parts.slice(0,2)),/Expected one/);
 assert.throws(()=>fitTurn([...parts,parts[1]]),/Expected one/);
 const bad=draw(Array(9).fill(0),'forearm rook1 rolled wrist');
 assert.throws(()=>fitTurn([parts[0],parts[1],bad]),/compressed/);
 for(const [i,d] of parts.entries())assert.equal(d.obj.m,before[i]);
 const stats=fitTurn(parts);
 assert.equal(stats.arm.triangles,1);
 assert.equal(stats.roll.triangles,1);
 assert.equal(stats.sleeve.triangles,1);
});

test('wrist and loose band test both edge directions including full containment of the crossing',()=>{
 const wrist=draw([0,0,0,20,0,0,0,20,0]);
 const band=draw([2,2,-2,4,2,3,2,4,3]);
 assert.equal(bandCrossings(wrist,band),1);
 assert.equal(bandCrossings(band,wrist),1);
 band.pos=[0,0,.003];
 assert.equal(bandCrossings(wrist,band),0);
 assert.equal(bandCrossings(wrist,wrist),0);
});

test('pressure relief lifts the rear quadrant while the opposite side stays put',()=>{
 const q=[];
 easeBand(250,885,9,q);
 assert.ok(q[0]>252&&q[2]<5);
 assert.equal(q[1],885);
 assert.ok(Math.hypot(q[0]-250,q[2]-9)<=5.50001);
 easeBand(225,885,44,q);
 assert.deepEqual(q,[225,885,44]);
});

test('split the printed band without inventing texture coordinates or losing vertices',()=>{
 const skin=6126,d=draw(new Float32Array((skin+3)*3)),m=d.obj.m;
 assert.throws(()=>splitBand(d),/Unexpected/);
 m.e.fill(-15,0,skin);m.e.fill(0,skin);m.uv=m.uv.slice(0,skin*2);
 m.c[skin*3]=.75;
 const [arm,band]=splitBand(d);
 assert.equal(arm.obj.m.p.length,skin*3);
 assert.equal(band.obj.m.c[0],.75);
 assert.equal(band.obj.m.p.length,9);
 assert.equal(band.obj.m.uv.length,0);
 assert.equal(arm.obj.m.uv.length,m.uv.length);
});

test('all three corners must be below the yoke and behind the front panel',()=>{
 const low=[-3,1230,-120,0,1230,-120,0,1240,-120];
 const high=low.slice();high[7]=1400;
 const front=low.slice();front[2]=40;
 const d=draw([...high,...low,...front]);
 d.obj.m.uv[6]=.75;
 const [rest,back]=splitBack(d);
 assert.deepEqual([...rest.obj.m.p],[...high,...front].map(v=>v*.001));
 assert.deepEqual([...back.obj.m.p],low.map(v=>v*.001));
 assert.equal(back.obj.m.uv[0],.75);
 assert.equal(d.obj.m.p.length,27);
});

test('grain wraps around both sides of a jacket with one deterministic colour at split edges',()=>{
 const art={w:1086,h:1448,pixels:new Uint8ClampedArray(1086*1448*4).fill(64)};
 const data=new Uint8ClampedArray(12);
 for(let i=0;i<3;i++)backLeather(art,i===1?-123:123,1176,-68,data,i*4);
 assert.deepEqual(data.slice(0,4),data.slice(8,12));
 assert.notDeepEqual(data.slice(0,4),data.slice(4,8));
 assert.equal(data[3],255);
});
