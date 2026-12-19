import test from 'node:test';
import assert from 'node:assert/strict';
import {readSweeps,sweepCoverage,combEnds,followBend,alignSweeps} from '../scripts/play/rook-sweeps.mjs';
import {verifyLocks} from '../scripts/play/rook-fringe.mjs';

function strands(){
 const p=Array(9).fill(0),n=Array(9).fill(0);
 for(const sides of [5,3,7]){
  const point=(j,i)=>{
   const a=2*Math.PI*i/sides,c=Math.cos(a),s=Math.sin(a);
   p.push((60+sides+c)/836,(180-14*j)/836,(-51+s)/836);
   n.push(c,0,s);
  };
  for(let j=0;j<12;j++)for(let i=0;i<sides;i++){
   const k=(i+1)%sides;
   point(j,i);point(j,k);point(j+1,k);
   point(j,i);point(j+1,k);point(j+1,i);
  }
 }
 return {p:Float64Array.from(p),n:Float64Array.from(n),e:[0,0,0,...Array(p.length/3-3).fill(-10)]};
}

test('sweeps identify the last seam and reject broken cross sections',()=>{
 const m=strands(),locks=readSweeps(m);
 assert.deepEqual(locks.map(l=>[l.steps,l.sides]),[[12,5],[12,3],[12,7]]);
 assert.equal(locks.at(-1).end,m.p.length);
 m.p[locks[1].start+12]+=.001;
 assert.throws(()=>readSweeps(m),/Broken hair ring/);
 m.e.fill(0);
 assert.throws(()=>readSweeps(m),/terminal hair/);
 assert.throws(()=>alignSweeps({pos:[0,0,0]}),/standing Rook/);
});

test('tapering a low curl preserves its root, all shared edges and neighbouring fine fibres',()=>{
 const m=strands(),locks=readSweeps(m),p=m.p.slice();
 for(const lock of locks)combEnds(lock,p);
 assert.deepEqual(p.slice(0,15),m.p.slice(0,15));
 assert.deepEqual(p.slice(locks[1].start,locks[1].end),m.p.slice(locks[1].start,locks[1].end));
 const radius=(q,j)=>Math.hypot(q[j]-q[j+18],q[j+2]-q[j+20]);
 const tip=locks[0].end-locks[0].stride+15;
 assert.ok(radius(p,tip)<radius(m.p,tip));
 assert.deepEqual(readSweeps({...m,p}),locks);
 verifyLocks(m.p,p,9);
 const normals=followBend(m,p,locks);
 assert.notDeepEqual(normals,m.n);
 for(let i=9;i<p.length;i+=3)assert.ok(Math.abs(Math.hypot(...normals.slice(i,i+3))-1)<1e-10);
});

test('the softened highlight turns with the tangent and rejects a reversal',()=>{
 const m=strands(),locks=readSweeps(m);
 const turn=m.p.slice(),bad=m.p.slice();
 for(let i=9;i<turn.length;i+=3){
  turn[i]+=turn[i+1];bad[i+1]*=-1;
 }
 const n=followBend(m,turn,locks);
 assert.ok(Math.abs(n[9]-Math.SQRT1_2)<1e-10);
 assert.ok(Math.abs(n[10]+Math.SQRT1_2)<1e-10);
 assert.throws(()=>followBend(m,bad,locks),/rotation/);
});

function studio(hit=true){
 const mask=new Uint8Array(16);
 mask[5]=Number(hit);
 const draw=sweepCoverage({width:4,height:4,center:2,level:1600,scale:1,cos:1,sin:0,rollCos:1,rollSin:0,mask});
 const q=(x,y)=>[(5-x+2)/836,(1600+2-y-1484)/836,-16/836];
 const square=[...q(1,1),...q(2,1),...q(1,2),...q(2,1),...q(2,2),...q(1,2)];
 return mode=>draw(square,0,square.length,mode);
}

test('two overlapping locks keep one pixel covered until the last one is removed',()=>{
 const draw=studio();
 const first=draw(0);
 assert.equal(first.area,4);
 assert.ok(Math.abs(first.score-1)<1e-10);
 assert.deepEqual(draw(0),first);
 assert.deepEqual(draw(1),first);
 assert.deepEqual(draw(1),{score:0,area:0});
 assert.deepEqual(draw(-1),{score:0,area:0});
 assert.deepEqual(draw(0),{score:0,area:0});
 const last=draw(-1);
 assert.equal(last.area,4);
 assert.ok(Math.abs(last.score-first.score)<1e-10);
 assert.equal(studio(false)(0).score,-first.score);
 assert.throws(()=>draw(-1),/Unbalanced/);
});

test('coverage scoring follows the half-pixel threshold in the full renderer',()=>{
 const mask=new Uint8Array(16);
 mask[5]=1;
 const draw=sweepCoverage({width:4,height:4,center:2,level:1600,scale:1,cos:1,sin:0,rollCos:1,rollSin:0,mask});
 function corner(x,y,mode){
  const point=(dx,dy)=>[(7-x-dx)/836,(118-y-dy)/836,-16/836];
  return draw([...point(-.1,-.1),...point(.1,-.1),...point(0,.1)],0,9,mode);
 }
 assert.deepEqual(corner(1.25,1.25,1),{area:1,score:.05});
 assert.deepEqual(corner(1.75,1.25,0),{area:1,score:.85});
 assert.deepEqual(corner(1.75,1.25,1),{area:1,score:.85});
 assert.deepEqual(corner(1.25,1.75,1),{area:1,score:.05});
 assert.deepEqual(corner(1.75,1.25,-1),{area:1,score:.05});
 assert.deepEqual(corner(1.25,1.25,-1),{area:1,score:.85});
});
