import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {auditSkeleton} from '../scripts/play/skeleton-audit.mjs';
import {schedule,around} from '../scripts/play/lantern-fit-turn/pose.mjs';
import {underfold} from '../scripts/play/lantern-fit-turn/fold.mjs';

const read=p=>JSON.parse(readFileSync(p));
const press=read('docs/reference/lantern-fit/press.json');
const loaded=read('docs/reference/lantern-fit/turn/loaded.json');
const pivot=[-.54,1.033,.067];
const start=press.mair;
const minus=(a,b)=>a.map((v,k)=>v-b[k]),dist=(a,b)=>Math.hypot(...minus(a,b));
test('The head leads a monotone crank stroke and captive screw descent',()=>{
 const at=schedule(start,loaded,pivot);
 let previous=0;
 for(let i=0;i<=360;i++){
  const {fit,rotation,point,compression}=at(i/360);
  for(const prop of ['chest','belt'])assert.deepEqual(fit[prop],start[prop]);
  assert.ok(rotation>=previous&&compression>=0&&compression<=1/15);
  assert.ok(dist(point,[pivot[0],pivot[1]-.018*compression,pivot[2]])<1e-12);
  previous=rotation;
 }
 assert.equal(at(.1).rotation,0);
 assert.ok(at(.1).fit.head[1]<start.head[1]);
 assert.equal(previous,loaded.stroke);
});
test('The extra cardigan rows share the actual sleeve boundary',()=>{
 const vertices=Array.from({length:48},(_,i)=>[211+i,1173,33]);
 const patch=underfold({vertices});
 for(const [i,v] of vertices.entries())assert.equal(patch.vertices[i],v);
 for(const tri of patch.triangles)for(const j of tri)assert.ok(patch.vertices[j].every(Number.isFinite));
});
const path=process.env.ROOK_LANTERN_TURN;
test('All captured meshes clear their contact surfaces through the pull',{skip:!path},()=>{
 const data=read(join(path,'turn.json'));
 assert.equal(data.results.length,19);
 const check=part=>{
  assert.equal(part.intersections,0);
  assert.ok(part.nearestMm>0&&part.nearestMm<2);
 };
 check(data.contacts.rook);check(data.contacts.kade);
 for(const side of data.contacts.rook.hands)assert.equal(side.intersections,0);
 for(const [i,row] of data.results.entries()){
  assert.equal(row.i,i);
  for(const amount of Object.values(row.drift))assert.ok(amount<.01);
  check(row.contact);check(row.contact.support);
  assert.equal(row.contact.maxShift,0);
  assert.equal(row.contact.selfIntersections,0);
 }
});
test('Independent source bones hold through all 19 frames and the loaded wrist follows the socket',{skip:!path},()=>{
 const data=read(join(path,'turn.json'));
 const kade=read(join(path,'kade-skeleton.json')),mair=read(join(path,'mair-skeleton.json'));
 for(const model of [kade,mair]){
  const audit=auditSkeleton(model);
  assert.equal(audit.frameCount,19);
  assert.ok(audit.maxError<1e-12);
  assert.equal(audit.segments.length,model===kade?23:45);
  const wrists=audit.paths.filter(q=>q.c.endsWith('middle0'));
  assert.equal(wrists.length,model===kade?1:2);
  for(const bend of wrists)assert.ok(bend.maxBend<18);
 }
 const initial=mair.frames[0].joints;
 for(const [i,row] of data.results.entries()){
  assert.deepEqual(kade.frames[i].joints,kade.frames[0].joints);
  for(const [id,p]of Object.entries(mair.frames[i].joints)){
   if(id.startsWith('left'))assert.deepEqual(p,initial[id]);
   if(!id.startsWith('right')||['rightelbow','rightshoulder'].includes(id))continue;
   assert.ok(dist(around(minus(p,row.point),-row.rotation),minus(initial[id],pivot))<1e-12);
  }
 }
});
test('Kade bears on the cap and wraps the knurl without crossing the harness',{skip:!path},()=>{
 const check=read(join(path,'kade-audit.json'));
 assert.equal(check.selfCrossings,0);
 for(const name of ['seat','post','strap'])assert.equal(check[name].intersections,0);
 assert.ok(check.palmGapMm>0&&check.palmGapMm<2&&check.loadedSamples>=2);
 assert.ok(check.depth.overlap>1000&&check.depth.gap>0&&!check.depth.reversed);
 for(const d of check.digits.slice(1,4))assert.ok(d.heightAboveCapMm< -10);
 assert.ok(check.digits[0].lowest[2]<check.digits[2].lowest[2]-.03);
});
test('The palm rests vertically over the padded support, clear of every mug triangle',{skip:!path},()=>{
 const {hand,palm,mug}=read(join(path,'mair-support.json'));
 for(const part of [hand,palm,mug])assert.equal(part.intersections,0);
 for(const part of [hand,palm])assert.ok(part.nearestMm>0&&part.nearestMm<1);
 assert.ok(palm.skin[1]>palm.fixture[1]);
 for(const j of [0,2])assert.ok(Math.abs(palm.skin[j]-palm.fixture[j])<1e-6);
 assert.equal(mug.triangles[1],568);
 assert.ok(mug.nearestMm>90);
});
