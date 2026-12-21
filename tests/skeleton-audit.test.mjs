import test from 'node:test';
import assert from 'node:assert/strict';
import {auditSkeleton} from '../scripts/play/skeleton-audit.mjs';

function take(){
 const rest={elbow:[0,0,0],wrist:[.26,0,0],knuckle:[.35,0,0]};
 return {rest,name:'Forearm',fps:60,edges:[['elbow','wrist'],['wrist','knuckle']],
  frames:[0,.08,0].map((angle,frame)=>({frame,joints:{
   elbow:[frame,5,0],wrist:[frame+.26,5,0],
   knuckle:[frame+.26+.09*Math.cos(angle),5+.09*Math.sin(angle),0]
  }}))};
}
test('translations do not hide joint rotation, and reversals have angular acceleration',()=>{
 const report=auditSkeleton(take());
 assert.equal(report.frameCount,3);
 assert.ok(report.maxError<1e-14);
 assert.ok(report.segments[1].maxAcceleration>30000);
 assert.ok(report.segments[0].maxSpeed===0);
 assert.ok(Math.abs(report.paths[0].maxBend-.08*180/Math.PI)<1e-8);
});
test('reject stretch in a single intervening pose and constant wrong lengths',()=>{
 const move=take();
 move.frames[1].joints.wrist[0]+=.00000001;
 assert.throws(()=>auditSkeleton(move),/frame 1 · elbow to wrist/);
 const wrong=take();
 wrong.rest.knuckle[0]=.346;
 assert.throws(()=>auditSkeleton(wrong),/frame 0 · wrist to knuckle/);
});
test('missing frames or joint centres cannot silently pass a motion review',()=>{
 const sample=take();
 sample.frames.splice(1,1);
 assert.throws(()=>auditSkeleton(sample),/unordered frame/);
 const broken=take();
 delete broken.frames[2].joints.knuckle;
 assert.throws(()=>auditSkeleton(broken),/frame 2 missing or invalid joint knuckle/);
 const duplicate=take();
 duplicate.edges.push(['wrist','elbow']);
 assert.throws(()=>auditSkeleton(duplicate),/duplicate bone/);
});
