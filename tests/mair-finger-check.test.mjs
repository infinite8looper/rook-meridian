import test from 'node:test';
import assert from 'node:assert/strict';
import {mairFingerCheck} from '../scripts/play/mair-finger-check.mjs';
import {prepareMairStance} from '../scripts/play/mair-stance-review.mjs';

const names=['thumb','index','middle','ring','pinky'];
function fixture(){
 const vertices=[],triangles=[],areas=[],digits={},joints={};
 function block(side,x,y,z,rx,ry,rz){
  const a=vertices.length;
  for(const d of [-rz,rz])for(const [u,v] of [[-rx,-ry],[rx,-ry],[rx,ry],[-rx,ry]]){
   vertices.push([x+u,y+v,z+d]);
   areas.push(side[0]+'arm');
  }
  for(const t of [[0,2,1],[0,3,2],[4,5,6],[4,6,7]])triangles.push(t.map(i=>i+a));
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   triangles.push([a+i,a+j,a+j+4],[a+i,a+j+4,a+i+4]);
  }
 }
 for(const side of ['left','right']){
  const x=side==='left'?-240:240;
  block(side,x,800,0,20,20,3);
  // Both wrist rays cross exactly on the shared diagonal.
  joints[side+'-wrist']={rest:[x,800,0]};
  for(const [j,name] of names.entries()){
   const chain=digits[side+'-'+name]=[];
   for(let i=0;i<4;i++){
    const rest=[x-8+4*j,812-8*i,0];
    chain.push(rest);
    joints[side+'-hand-'+(j*4+i+1)]={rest};
   }
  }
 }
 return {skin:{vertices,triangles,areas,digits},joints,block};
}

test('Mair 04 counts shared edges once and checks quarter stations between joints',()=>{
 const {skin,joints,block}=fixture();
 const before=mairFingerCheck(skin,joints);
 assert.deepEqual(before.left.wrist,{inside:true,gap:3});
 assert.deepEqual(before.right.fingers.middle,
  {lengthsMm:[8,8,8],samples:13,outside:0,minZGapMm:3,failures:[]});
 // A cavity between two joints cannot be detected by an outermost
 // front/back depth range. A neighbouring arm must have no effect.
 block('right',240,802,0,.5,.5,1);
 block('left',240,802,0,.5,.5,2);
 const after=mairFingerCheck(skin,joints);
 assert.deepEqual(after.left,before.left);
 assert.deepEqual(after.right.fingers.middle.failures,[
  {station:1.25,gap:1,point:[240,802,0],intersectionsZ:[-3,-1,1,3]}
 ]);
});

test('Mair 04 reports missing rays, surface points, protrusion and stale joints',()=>{
 const {skin,joints}=fixture();
 skin.digits['left-thumb'][3][2]=3;
 skin.digits['right-pinky'][3][2]=-4;
 skin.digits['left-ring'][3][1]=770;
 const {left,right}=mairFingerCheck(skin,joints);
 assert.equal(left.fingers.thumb.outside,1);
 assert.equal(left.fingers.thumb.minZGapMm,0);
 assert.equal(right.fingers.pinky.failures.at(-1).gap,1);
 assert.equal(left.fingers.ring.minZGapMm,null);
 assert.deepEqual(left.fingers.ring.failures.at(-1).intersectionsZ,[]);
 joints['left-hand-4'].rest=[-248,788,-2];
 assert.throws(()=>mairFingerCheck(skin,joints),/joint drift left thumb/);
});

test('Mair 04 puts the wrist and all thirteen samples per digit inside the fitted hand',
 {skip:!process.env.ROOK_DONOR&&'Set ROOK_DONOR'},()=>{
 const fit=prepareMairStance(process.env.ROOK_DONOR);
 const initial=mairFingerCheck(fit.baseline,fit.baseJoints);
 const current=mairFingerCheck(fit.skin,fit.joints);
 for(const side of ['left','right']){
  const {wrist,fingers}=current[side];
  assert.ok(wrist.inside&&wrist.gap>15,side+' wrist');
  for(const name of names){
   const was=initial[side].fingers[name],now=fingers[name];
   const outside=['index','middle','ring'].includes(name);
   assert.deepEqual(was.failures.map(p=>p.station),outside?[3]:[],side+' '+name+' baseline');
   assert.equal(now.samples,13);
   assert.equal(now.outside,0,side+' '+name+' '+JSON.stringify(now.failures));
   assert.ok(now.minZGapMm>0);
   assert.equal(now.lengthsMm.length,3);
   for(const [i,length] of now.lengthsMm.entries())
    assert.ok(Math.abs(length-was.lengthsMm[i])<.03,side+' '+name+' segment '+i);
  }
 }
});
