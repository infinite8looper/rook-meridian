import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {response} from '../scripts/play/bar-listen.mjs';
import {turnGuards} from '../scripts/play/bar-tailor.mjs';
import {boothContact} from '../scripts/play/bar-contact.mjs';
import {boothSkeleton} from '../scripts/play/bar-skeleton.mjs';
import {boneTolerance} from '../scripts/play/skeleton-audit.mjs';

function intersect(role,lift){
 const rook=role==='rook',z=rook?20.438:19.75;
 const left=[-14.26,.82,z,-14.16,.82,z,-14.26,.82,z+.1];
 const right=[-14.23,.80+lift,z+.02,-14.23,.86+lift,z+.02,-14.21,.86+lift,z+.02];
 const mesh={p:Float64Array.from(rook?right:[...left,...right]),castIndex:rook?[0,1,2]:[0,1,2,3,4,5]};
 const xyz=[-.2,1,0,-.2,1,0,-.2,1,0,.2,1,0,.2,1,0,.2,1,0];
 return boothContact({role},{mesh,xyz},v=>v,()=>'hand',{p:left},[0,0,0],{x:-14.237,z,angle:1.246});
}
for(const role of ['kade','rook'])test('Detect '+role+' hand crossings and reject empty targets',()=>{
 const hit=intersect(role,0);
 assert.equal(hit.crossings,1);
 assert.equal(hit.counts[role==='rook'?'mug/hand':'hand/hand'].count,1);
 assert.equal(intersect(role,.04).crossings,0);
 assert.throws(()=>intersect(role,2),/Missing contact surfaces/);
});

test('Shoulder plate and attachments keep fixed distances',()=>{
 const p=Float64Array.from([-.19,1.25,.42,-.18,1.29,.456,.13,1.27,.391,.14,1.35,.36]);
 const span=(i)=>Math.hypot(...p.slice(i,i+3).map((v,k)=>v-p[i+3+k]));
 const before=[span(0),span(6)];
 turnGuards(p,[[0,3],[6,9]]);
 for(const [i,d] of before.entries())assert.ok(Math.abs(span(6*i)-d)<1e-10);
});

const wardrobe=process.env.ROOK_FIT_COSTUME;
test('The fixed limb lengths alone cannot hide a detached sleeve yoke or hip',()=>{
 const bones=[{side:-1,s:[-.2,1.5,0],e:[-.2,1.2,0],w:[-.2,.9,0],h:[-.1,.9,0],k:[-.1,.5,0],a:[-.1,.1,0]}];
 for(const [id,tell]of [[3,/sternum/],[49,/hip/],[68,/elbow/],[100,/elbow/],[7,/ankle/]]){
  const frames=Array.from({length:101},()=>[1,0,0,0,0,1,0,0,0,0,1,0]);
  const body=boothSkeleton({bones,frames,press:true},'test');
  body.sample(0);
  assert.equal(body.result().maxError,0);
  frames[id][3]+=.0001;
  assert.throws(()=>body.sample(1),tell);
 }
});

test('Fitted booth limbs, clavicles and sockets stay joined over the full response',{skip:!wardrobe},()=>{
 const out=mkdtempSync(join(tmpdir(),'bar-bones-'));
 try{
  execFileSync(process.execPath,['scripts/play/bar-booth.mjs',out,wardrobe,'--listen','--bones']);
  for(const role of ['rook','kade']){
   const body=JSON.parse(readFileSync(join(out,role+'-lengths.json')));
   assert.deepEqual([body.firstFrame,body.lastFrame,body.frameCount,body.fps],[0,24,25,24]);
   assert.equal(body.segments.length,10);
   assert.ok(body.maxHeadTurnDeg>0);
   for(const key of ['maxError','maxGap','maxSocketGap'])assert.ok(body[key]<=boneTolerance,role+' '+key);
  }
 }finally{rmSync(out,{recursive:true,force:true})}
});

test('Check seated cast against the painting, table, mug and crossed arms',{skip:!wardrobe},()=>{
 const out=mkdtempSync(join(tmpdir(),'bar-booth-'));
 try{
  execFileSync(process.execPath,['scripts/play/bar-booth.mjs',out,wardrobe,'--probe']);
  const {records,camera}=JSON.parse(readFileSync(join(out,'probe.json')));
  const guide=JSON.parse(readFileSync('docs/reference/hearth-booth/guide.json'));
  for(const id of ['eye','basis','fov'])assert.deepEqual(camera[id],guide.camera[id]);
  for(const role of ['rook','kade']){
   const {pixels,clearance,touch}=records[role];
   assert.ok(Math.hypot(...pixels.nose.map((n,i)=>n-guide.faces[role][0][i]))<8);
   for(const side of clearance){
    assert.ok(Number.isFinite(side.low.hand)&&Number.isFinite(side.low.sleeve));
    assert.ok(Math.min(...Object.values(side.low))>=0);
    assert.ok(side.low.sleeve<1);
   }
   assert.equal(touch.crossings,0);
   assert.ok(touch.reach.near>=10,'Hand lost contact');
   if(role==='rook')assert.ok(touch.reach.through>100,'Grip missed mug opening');
  }
 }finally{rmSync(out,{recursive:true,force:true})}
});

test('The booth response keeps its supports fixed and the eyes lead the nod',()=>{
 const controls=JSON.parse(readFileSync('docs/reference/hearth-booth/seated.json'));
 const end=JSON.parse(readFileSync('docs/reference/hearth-booth/listen.json'));
 for(const role of ['rook','kade']){
  const sample=t=>{
   const marks=structuredClone(controls[role]),actor={role,marks};
   response(actor,end[role],t);
   for(const id of ['belt','chest','left','right'])assert.deepEqual(marks[id],controls[role][id]);
   return actor;
  };
  const first=sample(0),last=sample(1),lead=sample(role==='rook'?.21:.34);
  assert.deepEqual(first.marks.head,controls[role].head);
  assert.deepEqual(last.marks.head,end[role].head);
  assert.deepEqual(lead.look,last.look);
  assert.notDeepEqual(lead.marks.head,last.marks.head);
  assert.equal(last.jaw,0);
  if(role==='rook')assert.ok(last.smile<first.smile);
  else assert.ok(last.brow>first.brow);
 }
});
