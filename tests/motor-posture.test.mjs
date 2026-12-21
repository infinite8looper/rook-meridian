import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {fitPosture,fitSilhouette} from '../scripts/play/motor-posture.mjs';
import {headTravel,headLean} from '../scripts/play/motor-reach.mjs';

const read=(name,folder='docs/reference/motor-pool')=>JSON.parse(readFileSync(join(folder,name+'.json')));

test('seated head turn stays over the collar and brakes into the last frame',()=>{
 const {camera}=read('fit'),keys=read('registered-portraits'),groom=read('groom');
 const {focal}=camera;
 keys.kade.slide=read('push-head');
 const before=keys.kade.slide.slice();
 fitPosture(camera,[[1,0,0],[0,1,0],[0,0,1]],keys,groom);
 assert.ok(camera.focal>focal);
 const {attention,reach,slide}=keys.kade;
 assert.ok(Math.hypot(...slide.slice(3))<.013);
 assert.ok(slide[2]<before[2]&&slide[0]<before[0]);
 const pose=n=>{
  const {angles,offset}=headLean(n/60);
  return reach.map((v,i)=>headTravel(attention[i],v,slide[i],n/60,132/60,159/60,i<3)+
   (i<3?angles[i]:offset[i-3]));
 };
 for(let n=132;n<160;n++){
  const a=pose(n-1),b=pose(n);
  assert.ok(b[0]>=a[0],'yaw reversed at '+n);
  assert.ok(Math.hypot(...b.slice(3))<.024,'lateral reach at '+n);
  assert.ok(Math.hypot(...b.slice(0,3).map((v,i)=>v-a[i]))<(n===159?.0002:.025));
 }
});

test('seated cheek and neck corrections respect paired skin edges and both grip shapes',()=>{
 const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 function fit(part,xyz){
  const press={rest:xyz.slice(),end:xyz.slice()};
  fitSilhouette({role:'kade',xyz,press,meta:{joints:{'face-13':[0,1.548,.092]}}},part,0,ease);
  assert.deepEqual(press.rest,xyz);
  assert.deepEqual(press.end,xyz);
  return xyz;
 }
 const nape=[.042,1.49,-.02];
 const moved=fit('head',nape.slice());
 assert.ok(moved[0]>nape[0]);
 assert.deepEqual(moved,fit('liner',nape.slice()));
 for(const x of [-.047,.047])
  assert.ok(Math.abs(fit('head',[x,1.56,.06])[0])>Math.abs(x));
 for(const [name,p] of [['head',[.013,1.548,.092]],['ear',nape],['stud',nape],['pauldron',nape]])
  assert.deepEqual(fit(name,p.slice()),p);
});
