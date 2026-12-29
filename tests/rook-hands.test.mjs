import {test} from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';
import {hands,clearance} from '../scripts/play/rook-hands.mjs';
import {depths} from '../scripts/play/rook-hand-rest.mjs';

test('the standing hand recovers the thumb pad without changing the supported gesture',()=>{
 const {run}=game({startFree:false});
 const draws=run(`(()=>{
  const captures=[];
  renderer.mesh=(key,build,pos,scale,basis)=>{
   if(!/rolled wrist|resting hand neutral/.test(key))return;
   const m=typeof build==='function'?build():build;
   captures.push({key,pos,scale:Array.isArray(scale)?scale:[scale,scale,scale],basis,obj:{m}});
  };
  arrivalActor(hearthRestActor('rook'),0);
  return captures;
 })()`);
 const src=run('crewHandVertices'),faces=run('crewHandFaces'),nails=run('crewNails');
 assert.equal(src.length,depths.length*6);
 assert.ok(Math.min(...depths)<-450);
 assert.ok(Math.min(...src.filter((v,i)=>i%6===1))>=-250);
 assert.throws(()=>hands(draws,src.slice(6),faces,nails),/geometry/);
 const originals=draws.map(d=>d.obj.m),copy=Array.from(src);
 hands(draws,src,faces,nails);
 assert.deepEqual(Array.from(src),copy);
 assert.equal(draws.length,3);
 for(const [i,{obj:{m},key}] of draws.entries()){
  assert.notEqual(originals[i],m);
  for(const attr of ['n','c','panelUV','p']){
   assert.equal(m[attr].length,m.p.length);
   assert.ok(m[attr].every(Number.isFinite));
  }
  assert.equal(m.e.length*3,m.p.length);
  if(key.includes('wrist')){
   assert.equal(m.e.filter(t=>t===0).length,96*12*6);
   continue;
  }
  assert.equal(m.swatch,'rear');
  assert.equal(m.p.length,faces.length*3);
  assert.ok(m.panelUV.every(u=>u>=0&&u<=1));
  for(let j=0;j<m.n.length;j+=3)
   assert.ok(Math.abs(Math.hypot(m.n[j],m.n[j+1],m.n[j+2])-1)<1e-5);
 }
});

test('wrist checks use both sides and reject contact, penetration and missing surfaces',()=>{
 const piece=(key,x,p)=>({key,pos:[x,0,0],scale:[1,1,1],basis:[[1,0,0],[0,1,0],[0,0,1]],obj:{m:{p}}});
 const pants=piece('trouser seat',0,[-.2,.6,-.2,-.2,.6,.2,-.2,1,0,.2,.6,-.2,.2,.6,.2,.2,1,0]);
 const left=piece('resting hand neutral rook',-.205,[0,.75,0]);
 const right=piece('resting hand neutral rook',.209,[0,.75,0]);
 assert.deepEqual(clearance([pants,left,right]),{left:5,right:9});
 for(const x of [.2,.199]){
  right.pos[0]=x;
  assert.throws(()=>clearance([pants,left,right]),/clearance/);
 }
 left.pos[2]=1;
 assert.throws(()=>clearance([pants,left,right]),/clearance/);
});
