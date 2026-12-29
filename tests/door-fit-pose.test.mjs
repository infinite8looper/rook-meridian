import {lookAt,eyes,tension} from '../scripts/play/door-fit-beat.mjs';
import {buckleContact} from '../scripts/play/door-fit-wardrobe.mjs';
import {grid} from '../scripts/play/tailor-coat.mjs';
import {binding} from '../scripts/play/senet-stitch.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pose,neckPoint,supportNeck} from '../scripts/play/door-fit-pose.mjs';
import {doorSkeleton} from '../scripts/play/door-fit-skeleton.mjs';
import {readStanding} from '../scripts/play/senet-standing-audit.mjs';
import {senetDisplay} from '../scripts/play/review-senet-standing.mjs';
import {boneTolerance} from '../scripts/play/skeleton-audit.mjs';
import {tailor} from '../scripts/play/door-fit-light.mjs';
import {reactionFrame,neckline,opening,withHandles} from '../scripts/play/door-fit-motion.mjs';
import {crosses} from '../scripts/play/door-fit-clearance.mjs';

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


test('door film samples exactly one third of a second plus a separate endpoint',()=>{
 const book=Object.fromEntries(track.map(f=>['listen-'+f.frame,f]));
 const frames=Array.from({length:21},(_,k)=>reactionFrame(book,k));
 assert.equal(frames[20].frame,75);
 assert.equal(frames[0].frame,67);
 for(const [j,f] of frames.entries()){
  assert.ok(pose(f,focal).turn<85.2);
  if(j)assert.ok(Math.abs((f.frame-frames[j-1].frame)/24-1/60)<1e-12);
  assert.equal(f.ids.length,j%20?0:17);
  if(j===10)assert.ok(f.gaze>.94&&f.gaze<.95);
  if(j>=13)assert.equal(f.gaze,1);
 }
 assert.ok(frames[4].gaze>frames[4].tension);
 assert.throws(()=>reactionFrame(book,21));
});

test('service collar folds away from jaw while the shoulder and lower seam stay fixed',()=>{
 const high=[72,1493,-42],low=[175,1400,18];
 assert.deepEqual(neckline(low,.72),low);
 assert.ok(neckline(high,0)[1]>neckline(high,1)[1]);
 assert.ok(neckline(high,1)[2]<high[2]);
});

test('door contact test catches crossing faces even when their vertices remain separate',()=>{
 const triangle=[[0,0,0],[3,0,0],[0,3,0]];
 assert.equal(crosses(...triangle,[1,1,1],[1,1,-1],[3,3,0]),true);
 assert.equal(crosses(...triangle,[1,1,1],[1,1,.01],[3,3,1]),false);
 assert.equal(crosses(...triangle,[2,2,1],[2,2,-1],[3,3,0]),false);
});

test('doorway 60 Hz turn has held poses immediately before and after and convergent eyes',()=>{
 const book=Object.fromEntries(track.map(f=>['listen-'+f.frame,f]));
 for(const [a,b] of [[-1,0],[20,21]]){
  const left=withHandles(book,a),right=withHandles(book,b);
  for(const key of ['head','body','gaze','tension'])assert.deepEqual(left[key],right[key]);
  assert.ok(Math.abs((right.frame-left.frame)/24-1/60)<1e-12);
 }
 const cam={eye:[-3.12,1.53,.81],basis:[[-.789255,0,.614066],[-.127474,.978216,-.163842],[-.600689,-.207591,-.772062]]};
 let last;
 for(let k=-1;k<=21;k++){
  const f=withHandles(book,k);
  f.look=lookAt(f,cam,[-2.61,1.52,.65]);
  const [a,b]=[[29.2,1579.897,107.275],[-31.949,1579.897,107.275]].map(p=>eyes(f,p));
  assert.ok(b[0]>a[0]&&b[0]-a[0]<.07);
  assert.ok(Math.abs(b[1]-a[1])<.01);
  if(last)assert.ok(span(a,last)<.055);
  last=a;
 }
});

const reaction=Object.fromEntries(track.map(f=>['listen-'+f.frame,f]));
test('the new support keeps every neck section at rest length without moving the fitted face',()=>{
 for(let k=-1;k<=21;k++){
  const original=withHandles(reaction,k),adjusted=supportNeck(original);
  assert.deepEqual(adjusted.head,original.head);
  const rig=pose(adjusted,focal),a=neckPoint(0),b=neckPoint(1);
  const start=rig.posed(a,0),end=rig.posed(b,1);
  assert.ok(Math.abs(span(start,end)-span(a,b))/1000<boneTolerance);
  for(let j=0;j<=32;j++){
   const t=j/32,q=neckPoint(t),w=rig.skin(q);
   const actual=rig.posed(q,w),expected=start.map((x,i)=>x+t*(end[i]-x));
   assert.ok(span(actual,expected)/1000<boneTolerance);
   const ring=rig.posed([q[0]+30,q[1],q[2]],w);
   assert.ok(Math.abs(span(actual,ring)-30)/1000<boneTolerance);
  }
  for(const x of [-188,188])assert.equal(rig.skin([x,1387,-6]),0);
  assert.ok(rig.turn<85.2);
 }
});

test('the binding follows the far opening without pulling the sleeve or sling',()=>{
 for(const t of [0,.5,1]){
  const seam=[-49,1461,41];
  assert.deepEqual(opening(seam,t),neckline(seam,t,true));
  const near=[55,1460,-64];
  assert.ok(opening(near,t)[1]<near[1]);
  for(const q of [[115,1430,-43],[-155,1445,0],[65,1330,0]])
   assert.deepEqual(opening(q,t),q);
 }
});

const site=process.env.ROOK_SENET_STUDY;
test('the twenty-frame turn and all three held samples preserve Senet’s actual limbs, hands and neck',{skip:!site},()=>{
 const {joints,model}=readStanding(site);
 const skin=senetDisplay(model)(()=>true,()=>[0,0],1672,941,false)
  .filter(m=>m.kind==='skin').flatMap(m=>m.vertices).filter(p=>Math.abs(p[0])>=110);
 assert.ok(skin.length>15000);
 const body=doorSkeleton(joints,true),legacy=doorSkeleton(joints,false);
 for(let k=-1;k<=21;k++){
  const entry=withHandles(reaction,k);
  const rig=pose(supportNeck(entry),focal);
  assert.ok(skin.every(p=>rig.skin(p)===0),'Neck blend moved outer shoulder tissue');
  body.sample(k+1,rig);
  legacy.sample(k+1,pose(entry,focal));
 }
 const fixed=body.result(),old=legacy.result();
 assert.equal(fixed.frameCount,23);
 assert.equal(old.segments.length,50);
 assert.equal(fixed.segments.length,58);
 assert.ok(old.maxNeckDeviation>.021);
 for(const key of ['maxError','maxNeckDeviation','maxJoinGap'])assert.ok(fixed[key]<=boneTolerance);
 const wrong=doorSkeleton(joints,true);
 assert.throws(()=>wrong.sample(0,pose(reaction['listen-67'],focal)),/neck-.*detached/);
 body.trace.frames[9].joints['right-hand-4'][0]+=.0002;
 assert.throws(()=>body.result(),/right-hand-4/);
});
