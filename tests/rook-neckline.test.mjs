import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare,mannequin} from '../scripts/play/review-layers.mjs';
import {fitJaw} from '../scripts/play/rook-jaw-fit.mjs';
import {faceRelief} from '../scripts/play/rook-expression-fit.mjs';
import {dress} from '../scripts/play/tailor-layers.mjs';
import {fitShoulders} from '../scripts/play/rook-shoulder-fit.mjs';
import {frontDepth} from '../scripts/play/tailor-features.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';

const donor=process.env.ROOK_DONOR;
const setup=prepare('docs/art-reference/hearth/rook-01');
const {data,joints}=setup;
function study(){
 const body=faceRelief(fitJaw(mannequin(donor,joints),setup).body,setup);
 const {meshes,shoulderPattern}=dress(body,data);
 fitShoulders(meshes,data.views,joints,shoulderPattern);
 for(const m of meshes)m.vertices=m.vertices.map(p=>p.map(x=>+x.toFixed(3)));
 return meshes;
}
const meshes=donor&&study();

test('both collars reach their rear stands and sit above the cut cloth and button strips',{skip:!donor},()=>{
 const piece=name=>meshes.find(m=>m.name===name);
 for(const layer of ['shirt','jacket'])for(const side of ['Left','Right']){
  const fold=piece(side+' '+layer+' turn'),stand=piece(layer+' collar stand');
  const shell=piece(layer==='jacket'?'Jacket':'Work shirt');
  const strip=piece(side+' open placket');
  // Both resolutions share thirteen vertices along the join.
  for(let i=0;i<=12;i++){
   const edge=stand.vertices[i*49+(side==='Left'?48:0)];
   assert.ok(Math.hypot(...edge.map((v,k)=>v-fold.vertices[2*i][k]))<.002);
  }
  for(const [x,y,z] of fold.vertices){
   assert.ok(z>=frontDepth(shell,x,y)-.1,fold.name+' cuts through '+shell.name);
   if(layer==='shirt')assert.ok(z>=frontDepth(strip,x,y)-.1,fold.name+' cuts through '+strip.name);
  }
  const normals=fold.triangles.map(t=>{
   const [a,b,c]=t.map(i=>fold.vertices[i]);
   const [x,y,z]=b.map((q,k)=>q-a[k]),[u,v,w]=c.map((q,k)=>q-a[k]);
   return [y*w-z*v,z*u-x*w,x*v-y*u];
  });
  for(let i=0;i<normals.length;i+=2){
   assert.ok(normals[i].reduce((s,x,k)=>s+x*normals[i+1][k],0)>0,fold.name+' folded quad');
  }
 }
});

test('the exposed throat and dressed neckline agree with both profile masks',{skip:!donor},()=>{
 const upper=meshes.filter(m=>m.vertices.some(p=>p[1]>1310));
 const colors=Object.fromEntries(upper.map(m=>[m.kind,'#ffffff']));
 for(const key of ['face-3','face-5']){
  const v=data.views[key],w=v.width;
  const show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
  const px=shadeConstruction(upper,show,colors,w,v.height,v.sin,v.cos);
  const edge=row=>v.sin>0?row.findLastIndex(Boolean):row.findIndex(Boolean);
  function rms(first,last){
   let sum=0;
   for(let j=first;j<=last;j++){
    const target=edge(v.mask.subarray(w*j,w*(j+1)));
    const actual=Math.floor(edge(px.subarray(w*j*4,w*(j+1)*4))/4);
    assert.ok(target>=0&&actual>=0);
    sum+=(actual-target)**2;
   }
   return Math.sqrt(sum/(last-first+1));
  }
  assert.ok(rms(344,366)<3,key+' throat');
  assert.ok(rms(367,470)<10,key+' collar');
 }
});
