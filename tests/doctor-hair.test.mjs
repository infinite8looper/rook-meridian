import test from 'node:test';
import assert from 'node:assert/strict';
import {doctorHair} from '../scripts/play/doctor-hair.mjs';
import {prepareDoctor} from '../scripts/play/doctor-measure.mjs';
import {doctorSkin} from '../scripts/play/doctor-skin.mjs';
import {radialField} from '../scripts/play/cast-strands.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';

const donor=process.env.ROOK_DONOR;
const options={skip:donor?false:'Set ROOK_DONOR for the doctor hair study'};
for(const version of ['03','04']){
const revised=version==='04';
let cache;
function study(){
 if(!cache){
  const data=prepareDoctor(donor);
  const [skin]=doctorSkin(data,revised);
  const [cap,bun,...fibres]=doctorHair(skin,revised);
  for(const m of [skin,cap,bun,...fibres])
   m.vertices=m.vertices.map(p=>p.map(x=>+x.toFixed(3)));
  cache={skin,cap,bun,fibres,views:data.views};
 }
 return cache;
}
function inside(mesh,center,radii){
 const distance=radialField(mesh,center,radii);
 return p=>{
  try{return distance(p.map((v,i)=>(v-center[i])/radii[i]))>=1}
  catch(e){
   if(!e.message.startsWith('Open section'))throw e;
   return false;
  }
 };
}
function center(vertices,i){
 return vertices[i].map((v,j)=>(v+vertices[i+1][j]+vertices[i+2][j])/3);
}

test('Doctor '+version+' rounded fibres start inside her scalp, hair or knot and follow short segments',options,()=>{
 const {skin,cap,bun,fibres}=study();
 const inSkull=inside(skin,[0,1615,20],[88,107,97]);
 const inCap=inside(cap,[0,1615,20],[88,107,97]);
 const inKnot=inside(bun,[-2,1577,-67],[58,58,43]);
 assert.equal(fibres.length,revised?6092:5428);
 assert.equal(new Set(fibres.map(m=>m.name)).size,fibres.length);
 for(const m of fibres){
  assert.ok(m.kind==='hair'&&m.layer==='hair'&&m.fibre&&['hair','ends'].includes(m.control));
  const p=center(m.vertices,0);
  assert.ok(inSkull(p)||inCap(p)||inKnot(p),m.name);
  if(m.name.includes("nape"))assert.ok(m.vertices.every(p=>p[1]>1530),m.name);
  let last=p;
  for(let i=3;i<m.vertices.length;i+=3){
   const next=center(m.vertices,i),length=Math.hypot(...next.map((x,j)=>x-last[j]));
   assert.ok(length>0&&length<8.2,m.name);
   last=next;
  }
 }
});

test('Doctor '+version+' low knot in both doctor profiles stays below the crown and clear of the nape collar',options,()=>{
 const {cap,bun,fibres,views}=study();
 assert.equal(cap.control,'mass');
 assert.equal(bun.control,'mass');
 assert.ok(fibres.some(m=>m.control==='ends'));
 for(const side of ['right','left'])
  assert.ok(fibres.some(m=>m.name.includes(side+' silver')&&m.tone>3));
 for(const id of ['face-3','face-5']){
  const view=views[id];
  const pixels=bun.vertices.map(p=>project(view,p));
  const y=pixels.map(p=>p[1]);
  const rear=id==='face-3'?Math.min(...pixels.map(p=>p[0])):Math.max(...pixels.map(p=>p[0]));
  assert.ok(Math.abs(rear-(id==='face-3'?55:458))<15);
  assert.ok(Math.abs(Math.max(...y)-327)<12);
  assert.ok(Math.abs(Math.min(...y)-144)<17);
 }
});
}
