import test from 'node:test';
import assert from 'node:assert/strict';
import {project} from '../scripts/play/reference-tailor.mjs';
import {prepare,mannequin} from '../scripts/play/review-layers.mjs';
import {fitJaw} from '../scripts/play/rook-jaw-fit.mjs';
import {faceRelief} from '../scripts/play/rook-expression-fit.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';
import {dress} from '../scripts/play/tailor-layers.mjs';
import {fitShoulders,shoulderSections} from '../scripts/play/rook-shoulder-fit.mjs';

test('shoulder sections improve from both sides without tearing the dressed model',{skip:!process.env.ROOK_DONOR},()=>{
 const setup=prepare('docs/art-reference/hearth/rook-01');
 const {data,joints}=setup;
 const body=faceRelief(fitJaw(mannequin(process.env.ROOK_DONOR,joints),setup).body,setup);
 const {meshes,shoulderPattern}=dress(body,data);
 for(const side of ['Left','Right']){
  const name=side+' sleeve';
  const pattern=shoulderPattern.find(m=>m.name===name),sleeve=meshes.find(m=>m.name===name);
  assert.notEqual(pattern,sleeve);
  assert.ok(pattern.vertices.length<sleeve.vertices.length);
  assert.ok(meshes.some(m=>m.name===side+' armhole 0'));
 }
 const piece=name=>meshes.find(m=>m.name===name);
 for(const side of ['Left','Right']){
  for(const name of ['eyelet brass','eyelet espresso','point edge','waist adjustment']){
   assert.ok(piece(side+' '+name).trim);
  }
 }
 const cuff=piece('Turned cuff'),n=cuff.segments;
 for(let i=0;i<n;i++){
  const span=cuff.vertices[i][1]-cuff.vertices.at(i-n)[1];
  assert.ok(span>50&&span<70);
 }
 const before=meshes.map(m=>m.vertices);
 const marks=structuredClone(joints);
 const {rows}=fitShoulders(meshes,data.views,joints,shoulderPattern);
 // The centre of the back yoke sits near row 157 on the full
 // rear painting. Both cord and stitching should reach the join.
 for(const name of ['Back yoke','Back seam']){
  const seam=piece(name);
  assert.ok(seam.trim);
  const middle=seam.vertices.map(p=>project(data.views['body-4'],p)).filter(([x])=>Math.abs(x-190)<2);
  assert.ok(middle.length&&middle.every(([,y])=>Math.abs(y-157)<7));
 }
 const after=shoulderSections(meshes,data.views);
 const untrimmed=meshes.filter(m=>!m.trim);
 assert.ok(untrimmed.length<meshes.length);
 assert.deepEqual(after,shoulderSections(untrimmed,data.views));
 for(const id of ['face-1','face-4','body-1','body-4']){
  const rms=list=>{
   const section=list.filter(r=>r.key===id);
   assert.ok(section.length>=25);
   return Math.sqrt(section.reduce((s,r)=>s+(r.fit-r.ref)**2,0)/section.length);
  };
  assert.ok(rms(after)<.55*rms(rows),id);
 }
 for(const k of ['right-shoulder','left-shoulder']){
  assert.deepEqual(joints[k].xyz,marks[k].xyz);
  assert.ok(joints[k].rest[1]<marks[k].xyz[1]);
 }
 // A visible band of undershirt used to break through the right
 // sleeve behind the elbow. Sample at one pixel per mm after export.
 const dressed=meshes.filter(m=>m.vertices.some(p=>p[1]<1460&&p[1]>800))
  .map(m=>({...m,vertices:m.vertices.map(q=>q.map(x=>+x.toFixed(3)))}));
 const swatches=Object.fromEntries(dressed.map(m=>[m.kind,'#ffffff']));
 for(let angle=0;angle<360;angle+=30){
  const s=Math.sin(angle*Math.PI/180),c=Math.cos(angle*Math.PI/180);
  const show=([x,y,z])=>[350-x*c+z*s,1450-y,x*s+z*c];
  const totals={right:0,left:0,leaks:0};
  shadeConstruction(dressed,show,swatches,700,660,s,c,(parts,pixels,index,xyz,depth)=>{
   for(let i=0;i<depth.length;i++){
    if(!depth[i])continue;
    const m=parts[index[i]],x=xyz[3*i],y=xyz[3*i+1];
    if(m.name==='Right sleeve')totals.right++;
    if(m.name==='Left sleeve')totals.left++;
    if(Math.abs(x)<124||y>1410||y<(x<0?886:1125))continue;
    if(m.kind==='body'||m.name.endsWith('shirt sleeve'))totals.leaks++;
   }
  });
  assert.ok(totals.right+totals.left>20000,'missing sleeves at '+angle);
  assert.equal(totals.leaks,0,'arm or undershirt visible through jacket at '+angle);
 }
 // Shirt coverage must survive export and removal of the jacket.
 const shirt=meshes.filter(m=>m.layer==='shirt'||m===body).map(m=>({...m,
  vertices:m.vertices.map(p=>p.map(x=>+x.toFixed(3)))}));
 const colors=Object.fromEntries(shirt.map(m=>[m.kind,m.kind==='body'?'#ff0000':'#0000ff']));
 for(const sign of [1,-1]){
  const frame=shadeConstruction(shirt,([x,y,z])=>[275-x*sign,1550-y,z*sign],colors,550,300,0,sign);
  let leaks=0;
  for(let y=74;y<300;y++)for(let x=72;x<=478;x++){
   if(Math.abs(x-275)<95)continue;
   if(frame[4*(y*550+x)])leaks++;
  }
  assert.equal(leaks,0,'shoulder skin seen through the shirt, side '+sign);
 }
 for(const [i,m] of meshes.entries()){
  const points=m.vertices.map(p=>p.map(x=>+x.toFixed(3)));
  const normal=(t,v)=>{
   const [a,b,c]=t.map(j=>v[j]);
   const [x,y,z]=b.map((u,k)=>u-a[k]),[l,w,n]=c.map((u,k)=>u-a[k]);
   return [y*n-z*w,z*l-x*n,x*w-y*l];
  };
  for(const t of m.triangles){
   const a=normal(t,before[i]),b=normal(t,points);
   assert.ok(a.reduce((s,u,k)=>s+u*b[k],0)>0,m.name);
  }
  if(m.kind==='eye'){
   const links=new Map();
   for(const t of m.triangles)for(const [j,x] of t.entries()){
    const y=t[(j+1)%3],key=[Math.min(x,y),Math.max(x,y)].join();
    links.set(key,(links.get(key)||0)+1);
   }
   assert.ok([...links.values()].every(n=>n===2));
   assert.equal(points.length-links.size+m.triangles.length,2);
   assert.equal(m.strips.length,1+Math.floor((m.triangles.length-1+m.stripOffset)/(m.segments*2)));
  }
 }
});
