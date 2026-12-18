import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';
import {balanceFace,forearm,soles} from '../scripts/play/rook-balance.mjs';
import {modelPoint} from '../scripts/play/studio-volume.mjs';
import {fitNeutralRook} from '../scripts/play/rook-neutral-shape.mjs';
import {rookMaterials} from '../scripts/play/rook-neutral-materials.mjs';

test('neutral fit reflects anatomy without mirroring scars, hair or the wristband',()=>{
 const {run}=game({startFree:false});
 const draws=run(`(()=>{
  const draws=[];
  renderer.mesh=(key,build,pos,scale,basis)=>{
   if(!/arrival (head|sleeve rook1 |forearm rook1 rolled|boot )/.test(key))return;
   const m=typeof build==='function'?build():build;
   draws.push({key,pos,scale:Array.isArray(scale)?scale:[scale,scale,scale],basis,obj:{m}});
  };
  arrivalActor(hearthRestActor('rook'),0);
  return draws;
 })()`);
 const donor=run('hearthHeadVertices');
 const initial=draws.find(d=>d.key.endsWith('rook1 rolled')).obj.m;
 rookMaterials(draws);
 fitNeutralRook(draws,true);
 const head=draws.find(d=>d.key.includes('arrival head')),original=head.obj.m;
 const at=new Map(),slots=original.headFaces;
 for(let k=0;k<slots.length;k++){
  const j=slots[k]*8;
  if(j>=donor.length)continue;
  at.set([donor[j],donor[j+1],donor[j+2]].join('/'),k*3);
  // Simulate a lateral pull on the right cheek, at every shared corner.
  if(donor[j]>550&&donor[j+2]>230)original.p[3*k]+=.006;
 }
 balanceFace(head,donor);
 const {p,n,panelUV,uv}=head.obj.m;
 assert.notEqual(p,original.p);
 assert.equal(panelUV,original.panelUV);
 assert.equal(uv,original.uv);
 const end=slots.length*3;
 assert.ok(p.subarray(end).every((v,i)=>v===original.p[end+i]));
 assert.ok(n.subarray(end).every((v,i)=>v===original.n[end+i]));
 let count=0,largest=0;
 for(const [key,i] of at){
  const [x,y,z]=key.split('/').map(Number);
  if(x<=0)continue;
  const j=at.get([-x,y,z].join('/'));
  const a=modelPoint(head,i,[]),b=modelPoint(head,j,[]);
  if((a[0]-b[0])*.5<49||(a[2]+b[2])*.5<17||a[1]+b[1]<3000||a[1]+b[1]>3280)continue;
  count++;
  largest=Math.max(largest,Math.abs(original.p[i]+original.p[j])*836);
  assert.ok(Math.hypot(a[0]+b[0],a[1]-b[1],a[2]-b[2])<1e-8);
 }
 assert.ok(count>100&&largest>4);
 const arm=draws.find(d=>d.key.includes('rolled wrist')),old={...arm,obj:{m:arm.obj.m}};
 forearm(draws,initial);
 const m=arm.obj.m;
 // The band follows the common elbow displacement, independently
 // of the new skin rings. Everything below the bend stays put.
 const start=3*m.e.indexOf(0);
 assert.ok(start>0&&m.e===old.obj.m.e);
 for(let i=start;i<m.p.length;i+=3){
  const [x,y,z]=modelPoint(old,i,[]),q=modelPoint(arm,i,[]);
  const t=Math.max(0,Math.min(1,(y-898)/187)),bend=t*t*(3-2*t);
  assert.ok(Math.hypot(q[0]-x+5*bend,q[1]-y,q[2]-z-13*bend)<1e-8);
 }
 // The six samples on each quad agree at shared corners. The centre
 // of each ring progresses steadily from the cuff to the elbow.
 let last;
 for(let r=0;r<15;r++){
  const center=[0,0,0];
  for(let i=0;i<64;i++){
   const j=18*(r*64+i),k=18*(r*64+(i+1)%64);
   const a=modelPoint(arm,j,[]);
   for(let c=0;c<3;c++){
    center[c]+=a[c]/64;
    assert.equal(m.p[j+15+c],m.p[k+c]);
   }
   assert.ok(Math.abs(Math.hypot(...m.n.slice(j,j+3))-1)<1e-7);
  }
  if(last)assert.ok(center[1]>last[1]&&center[2]<last[2]);
  last=center;
 }
 const feet=draws.filter(d=>d.key.includes('arrival boot '));
 assert.equal(feet.length,2);
 const bottom=d=>{
  let lowest=Infinity;
  for(let j=0;j<d.obj.m.p.length;j+=3)lowest=Math.min(lowest,modelPoint(d,j,[])[1]);
  return lowest;
 };
 const ground=feet.map(bottom);
 soles(draws);
 for(const [i,d] of feet.entries())assert.ok(Math.abs(bottom(d)-ground[i])<1e-8);
});
