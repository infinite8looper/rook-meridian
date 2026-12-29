import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare,mannequin} from '../scripts/play/review-layers.mjs';
import {fitJaw} from '../scripts/play/rook-jaw-fit.mjs';
import {faceRelief} from '../scripts/play/rook-expression-fit.mjs';
import {complexion} from '../scripts/play/rook-complexion.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';
import {clothFinish} from '../scripts/play/tailor-finish.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';

const setup=prepare('docs/art-reference/hearth/rook-01');
const {views,detections,joints}=setup;
const donor=process.env.ROOK_DONOR;
const eyes=[[26,1608,96],[-39,1608,96]];
const sheet={w:1536,pixels:new Uint8ClampedArray(1536*1024*4)};
for(let i=0;i<6;i++){
 for(let j=0;j<512;j++){
  const start=4*(512*(i%3)+1536*(512*Math.floor(i/3)+j));
  sheet.pixels.fill(70+25*i,start,start+4*512);
 }
}

test('five fixed facial charts respect side, nape and chin boundaries',()=>{
 const m={kind:'body',eyes};
 const {skin,eye}=complexion(sheet,views,m);
 const color=(x,y,z)=>{const rgb=[];skin(x,y,z,rgb,.75,.5);return rgb};
 const left=color(-88,1582,16),right=color(75,1582,16);
 assert.ok(left[0]>right[0]);
 assert.deepEqual(color(0,1608,-75),color(0,1110,45));
 assert.notDeepEqual(color(-6,1544,120),color(0,1110,45));
 for(const y of [1470,1505,1550,1613,1700]){
  const a=color(-6,y-.001,112),b=color(-6,y+.001,112);
  assert.ok(a.every((v,i)=>Math.abs(v-b[i])<.05),'material step at '+y);
 }
 const a=[],b=[],c=[];
 eye(26,1608,112,a,1);eye(30,1608,111,b,1);eye(34,1608,109,c,1);
 assert.ok(a[0]<b[0]&&b[0]<c[0]);
 assert.throws(()=>complexion(sheet,{...views,'face-2':views['face-3']},m),/registered/);
});

test('skin remains on its own surface and leaves the blue construction below the neck',()=>{
 const mesh={kind:'body',layer:'base',vertices:[[-5,1400,110],[40,1400,111],[-5,1700,112]],triangles:[[0,1,2]],eyes};
 const tone=complexion(sheet,views,mesh);
 const paint=(dx,skin)=>shadeConstruction([mesh],([x,y,z])=>[x+5+dx,y-1400,z],{body:'#80a7b7'},60,300,0,1,
  (...args)=>clothFinish(...args,null,skin));
 const base=paint(0),a=paint(0,tone),b=paint(8,tone);
 assert.notDeepEqual(a,base);
 assert.deepEqual(a.slice(0,40*60*4),base.slice(0,40*60*4));
 for(let i=0;i<a.length-32;i+=4){
  assert.equal(a[i+3],base[i+3]);
  if(a[i+3])assert.deepEqual(a.subarray(i,i+4),b.subarray(i+32,i+36));
 }
});

test('resting face retains the same anatomy below the head and triangle orientation throughout',{skip:!donor},()=>{
 const {body}=fitJaw(mannequin(donor,joints),setup);
 const copy=structuredClone(body),next=faceRelief(body,setup);
 assert.deepEqual(copy,body);
 assert.deepEqual(next.eyes,body.eyes);
 assert.equal(next.triangles,body.triangles);
 for(const [i,p] of body.vertices.entries()){
  if(p[1]<1480||p[1]>1650)assert.deepEqual(next.vertices[i],p);
 }
 for(const t of body.triangles){
  const normal=m=>{
   const [a,b,c]=t.map(i=>m.vertices[i]);
   const [x,y,z]=b.map((n,i)=>n-a[i]),[u,v,w]=c.map((n,i)=>n-a[i]);
   return [y*w-z*v,z*u-x*w,x*v-y*u];
  };
  const a=normal(body),b=normal(next);
  assert.ok(a.reduce((s,u,i)=>s+u*b[i],0)>0);
 }
 const distance=m=>Math.abs(project(views['face-1'],m.vertices[468])[1]-detections['face-1'].face[13][1]);
 assert.ok(distance(next)<distance(body));
});

test('receding eye corners shade into warm tissue and preserve the pupil on each globe',()=>{
 const {eye}=complexion(sheet,views,{kind:'body',eyes});
 for(const [x,y,z] of eyes){
  const sample=(u,w)=>{const rgb=[];eye(x+u,y-1,z+w,rgb,1);return rgb};
  const pupil=sample(0,16);
  for(const u of [-12,12]){
   const corner=sample(u,9.3);
   assert.ok(corner[0]>60&&corner[0]>corner[1]&&corner[1]>corner[2]);
   assert.ok(corner[2]>pupil[2]);
  }
 }
});
