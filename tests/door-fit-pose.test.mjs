import {lookAt,eyes,tension} from "../scripts/play/door-fit-beat.mjs";
import {buckleContact} from '../scripts/play/door-fit-wardrobe.mjs';
import {grid} from '../scripts/play/tailor-coat.mjs';
import {binding} from '../scripts/play/senet-stitch.mjs';

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pose} from '../scripts/play/door-fit-pose.mjs';
import {tailor} from '../scripts/play/door-fit-light.mjs';

const {senet}=JSON.parse(readFileSync(new URL('../docs/reference/tobin-door/posture.json',import.meta.url)));
const focal=470.5/Math.tan(.69/2);
const rig=pose(senet,focal);
const span=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));

test('Senet service-door fit preserves length on each neck cross-section and rigid strap',()=>{
 const rear=[63,1394,-102],shoulder=[131,1446,12];
 for(const weight of [0,.2,.4,.5,.6,.8,1]){
  assert.ok(Math.abs(span(rear,shoulder)-span(rig.posed(rear,weight),rig.posed(shoulder,weight)))<1e-9);
 }
 assert.ok(rig.turn>0&&rig.turn<90);
 assert.equal(rig.skin([42,1367,-12]),0);
 assert.equal(rig.skin([-1.3,1511,124]),1);
});

test('service-door camera projects the painted face anchors with correct parity',()=>{
 const nose=rig.project([-1.81,1540.04,138.06],1);
 assert.ok(span(nose.slice(0,2),senet.source[senet.ids.indexOf(1)])<5);
 assert.ok(rig.project([35,1580,100],1)[0]<rig.project([-35,1580,100],1)[0]);
 assert.ok(nose[2]<8000);
});

test('sleeve pleats leave wrist and shoulder stationary',()=>{
 for(const p of [[235,988,-25],[150,1403,12]])assert.deepEqual(tailor(p),p);
 const sleeve=[187,1172,49];
 assert.ok(span(sleeve,tailor(sleeve))>0&&span(sleeve,tailor(sleeve))<10);
});

test('door buckle test distinguishes leather contact, open air and missing support',()=>{
 const pad=grid('keeper','saddle','harness',4,4,(u,v)=>[40*u-20,24*v-12,0]);
 const measure=(lift,shift=0)=>{
  const bar=binding('roller','iron','harness',[[-21,shift,lift],[21,shift,lift]],2.8);
  return buckleContact(bar,pad,[1,0,0],[0,1,0],[0,0,1]);
 };
 assert.ok(Math.abs(measure(1.84).minGap+.96)<1e-9);
 assert.ok(Math.abs(measure(4.05).maxGap-1.25)<1e-9);
 assert.throws(()=>measure(1.84,18),/missing backing/);
});

const track=Object.values(JSON.parse(readFileSync(new URL('../docs/reference/tobin-door/reaction.json',import.meta.url))));
test('reaction keeps frame 67 fixed, with no body scaling or synthetic targets between guide frames',()=>{
 assert.deepEqual(track[0].head,senet.head);
 assert.deepEqual(track[0].body,senet.body);
 assert.deepEqual(track.map(t=>t.frame),[67,69,71,73,75]);
 const start=[157,1360,0],end=[196,1124,-2];
 for(const f of track){
  const model=pose(f,focal);
  assert.ok(model.turn<85.2);
  assert.ok(Math.abs(span(start,end)-span(model.posed(start,0),model.posed(end,0)))<1e-8);
  assert.deepEqual(tension(start,f.tension),start);
  if(f.frame>67&&f.frame<75)assert.deepEqual(f.ids,[]);
 }
});

test('reaction gaze reaches the same Rook mark through both corneas before the final head turn',()=>{
 const cam={eye:[-3.12,1.53,.81],basis:[[-.789255,0,.614066],[-.127474,.978216,-.163842],[-.600689,-.207591,-.772062]]};
 const mark=[-2.61,1.52,.65];
 for(const f of track.slice(2)){
  const look=lookAt(f,cam,mark);
  assert.ok(look.camera[0]>490);
  for(const eye of [[29.2,1579.897,107.275],[-31.949,1579.897,107.275]]){
   const [yaw,pitch]=eyes({...f,look},eye);
   const [x,y,z]=eye;
   const dz=look.listener[2]-z+16;
   const dx=Math.tan(yaw)*dz,dy=Math.hypot(dx,dz)*Math.tan(pitch);
   assert.ok(span([x+dx,y+dy,z-16+dz],look.listener)<1e-7);
  }
 }
});
