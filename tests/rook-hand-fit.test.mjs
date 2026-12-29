import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare,mannequin} from '../scripts/play/review-layers.mjs';
import {dress} from '../scripts/play/tailor-layers.mjs';
import {clothRay} from '../scripts/play/tailor-twill.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';
import {complexion} from '../scripts/play/rook-complexion.mjs';

const donor=process.env.ROOK_DONOR;
const {data,views,joints}=prepare('docs/art-reference/hearth/rook-01');
const body=donor&&mannequin(donor,joints);
const span=(q,p)=>Math.hypot(...q.map((x,i)=>x-p[i]));

test('paired digits have equal segment lengths and follow the multi-view marks',{skip:!donor},()=>{
 let count=0,sum=0;
 assert.equal(Object.keys(body.digits).length,10);
 for(const [name,chain] of Object.entries(body.digits)){
  const [side,digit]=name.split('-'),other=body.digits['left-'+digit];
  const base=4*['thumb','index','middle','ring','pinky'].indexOf(digit)+1;
  assert.equal(chain.length,4);
  for(const [i,p] of chain.entries()){
   if(i)assert.ok(Math.abs(span(p,chain[i-1])-span(other[i],other[i-1]))<1e-6);
   const joint=joints[side+'-hand-'+(base+i)];
   for(const key of joint.used){
    sum+=span(project(views[key],p),joint.marks[key])**2;
    count++;
   }
  }
 }
 assert.equal(count,200);
 assert.ok(Math.sqrt(sum/count)<4.5);
 assert.ok(body.wristAngles.right>0&&body.wristAngles.right<.08);
 assert.ok(body.wristAngles.left===0);
});

test('both neutral hands clear the thigh and the independently fitted trousers',{skip:!donor},()=>{
 const before=structuredClone(body.vertices);
 const {meshes}=dress(body,data);
 assert.deepEqual(body.vertices,before);
 const skin=clothRay({...body,triangles:body.triangles.filter(t=>t.every(i=>!body.areas[i].endsWith('arm')))});
 const cloth=clothRay(meshes.find(m=>m.name==='Trousers'));
 for(const side of ['left','right']){
  const ox=side==='right'?95:-95;
  const selected=i=>body.areas[i]===side[0]+'arm'&&body.vertices[i][1]<joints[side+'-wrist'].xyz[1]-50;
  const points=body.vertices.filter((_,i)=>selected(i));
  assert.ok(points.length>1200);
  const n=points.length;
  for(const tri of body.triangles){
   if(tri.every(selected))points.push([0,1,2].map(k=>tri.reduce((s,i)=>s+body.vertices[i][k],0)/3));
  }
  for(const [i,[x,y,z]] of points.entries()){
   const r=Math.hypot(x-ox,z);
   const gap=ray=>{
    const [a,,b]=ray(ox,y,0,(x-ox)/r,z/r);
    return r-Math.hypot(a-ox,b);
   };
   assert.ok(gap(skin)>=(i<n?11:10),side+' thigh');
   assert.ok(gap(cloth)>2,side+' trouser');
  }
 }
});

test('each fitted nail bed has a separate material at its centre',{skip:!donor},()=>{
 const {skin}=complexion({w:1536,pixels:new Uint8Array(1536*1024*4)},views,body);
 for(const side of [0,6668])for(const index of [2072,2264,2456,2648,2770]){
  const centre=[0,1,2].map(k=>[0,3,4,5].reduce((s,j)=>s+body.vertices[index+side+j][k],0)/4);
  const rgb=[];
  skin(...centre,rgb,1,.5);
  assert.ok(rgb[0]>177&&rgb[1]>120&&rgb[2]>100);
 }
});
