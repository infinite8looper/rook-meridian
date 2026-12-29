import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';
import {fitNeutralRook} from '../scripts/play/rook-neutral-shape.mjs';
import {rookMaterials} from '../scripts/play/rook-neutral-materials.mjs';
import {trouserPockets} from '../scripts/play/rook-pockets.mjs';
import {hems} from '../scripts/play/rook-hems.mjs';
import {modelPoint} from '../scripts/play/studio-volume.mjs';

test('both trouser cuffs turn under, meet at the seam and leave both boots grounded',()=>{
 const {run}=game({startFree:false});
 const draws=run(`(()=>{
  const draws=[];
  renderer.mesh=(key,build,pos,scale,basis)=>{
   if(!/arrival (boot |trouser seat)/.test(key))return;
   const m=typeof build==='function'?build():build;
   draws.push({key,pos,scale:Array.isArray(scale)?scale:[scale,scale,scale],basis,obj:{m}});
  };
  arrivalActor(hearthRestActor('rook'),0);
  return draws;
 })()`);
 assert.equal(draws.length,3);
 rookMaterials(draws);
 fitNeutralRook(draws,true);
 const pants=draws.find(d=>d.key.includes('trouser seat'));
 trouserPockets(pants);
 const boots=draws.filter(d=>d!==pants);
 function ground(d){
  let low=Infinity;
  for(let i=0;i<d.obj.m.p.length;i+=3)low=Math.min(low,modelPoint(d,i,[])[1]);
  return low;
 }
 const levels=boots.map(ground),before=pants.obj.m;
 hems(draws);
 for(const {obj:{m}} of draws){
  assert.ok(m.openCloth);
  for(const field of ['p','n','c','e','panelUV','uv']){
   assert.equal(m[field].length,m.e.length*(field==='uv'?2:field==='e'?1:3));
   assert.ok(m[field].every(Number.isFinite));
  }
 }
 for(const [i,d] of boots.entries()){
  assert.ok(Math.abs(ground(d)-levels[i])<.001);
  assert.equal(d.obj.m.swatch,'rear');
  assert.ok(d.obj.m.e.length>4668);
 }
 const {p,e}=pants.obj.m;
 const count=e.findIndex(t=>t!==-1)/12;
 const point=i=>p.slice(i,i+3);
 for(const start of [0,count]){
  for(let row=0;row<22;row++){
   const j=(start+row*64)*18;
   const coincides=(a,b)=>assert.ok(point(a).every((v,k)=>Math.abs(v-p[b+k])<1e-12));
   coincides(j,j+63*18+(start?15:12));
   coincides(j+64*18,j+(start?3:6));
  }
  const j=start*18;
  assert.ok(p[j+1]>p[j+2*64*18+1]);
  assert.ok(Math.abs(p[j])>Math.abs(p[j+3*64*18]));
 }
 const seat=count*36;
 assert.deepEqual(p.subarray(seat),before.p.subarray(seat));
});
