import test from 'node:test';
import assert from 'node:assert/strict';
import {digest} from '../scripts/play/reference-set.mjs';
import {prepareFatherStance} from '../scripts/play/father-stance-review.mjs';
import {fatherTailoring} from '../scripts/play/father-tailoring.mjs';
import {fatherShirtColors} from '../scripts/play/father-shirt-pigment.mjs';
import {fatherCollar,fatherCollarBase} from '../scripts/play/father-collar.mjs';
import {checkFatherCloth} from '../scripts/play/father-cloth-audit.mjs';
import {panelEdges} from '../scripts/play/cast-pattern.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';

const original=fatherTailoring(),added=fatherCollar();

test('Father 07 keeps the archived 05 build intact and replaces only the neckline trim',()=>{
 const signature=digest(JSON.stringify(original));
 const current=fatherCollarBase(original);
 assert.equal(digest(JSON.stringify(original)),signature);
 assert.notEqual(current,original);
 const removed=[],tucked=[];
 for(const side of ['Right','Left']){
  for(const name of ['checked return','neckband'])for(const end of ['',' inside'])
   removed.push(side+' '+name+end);
  for(const piece of ['storm collar','storm collar inside',
   'lapel edge 0.01','lapel edge 0.063','lapel edge 0.945','lapel edge 0.993'])
   tucked.push(side+' '+piece);
 }
 assert.equal(current.length,original.length-8);
 const byName=new Map(current.map(p=>[p.name,p]));
 for(const m of original){
  const p=byName.get(m.name);
  if(removed.includes(m.name))assert.equal(p,undefined);
  else if(tucked.includes(m.name)){
   assert.ok(p.triangles.length>0&&p.triangles.length<m.triangles.length);
   assert.equal(Math.max(...p.vertices.map(q=>q[1])),1409);
  }else assert.equal(p,m);
 }
 assert.equal(new Set([...current,...added].map(p=>p.name)).size,current.length+added.length);
});

test('Father 07 joins both placket folds to the stand and rolls each storm leaf back under',()=>{
 for(const p of added){
  assert.ok(p.layer==='shirt'||p.layer==='coat');
  assert.ok(Object.hasOwn(fatherShirtColors,p.kind));
  assert.ok(p.vertices.every(v=>v.every(Number.isFinite)));
  if(!p.name.endsWith(' inside'))continue;
  const outside=added.find(m=>m.name+' inside'===p.name);
  assert.equal(p.vertices,outside.vertices);
  assert.deepEqual(p.triangles,outside.triangles.map(([a,b,c])=>[a,c,b]));
  assert.equal(panelEdges(outside).length,1);
 }
 assert.equal(added.filter(m=>m.name.endsWith(' inside')).length,3);
});

test('Father 07 clears the rounded 04 neck and keeps the assembled neckline covered through 24 rotations',
 {skip:!process.env.ROOK_DONOR&&'Set ROOK_DONOR'},()=>{
 const {skin}=prepareFatherStance(process.env.ROOK_DONOR);
 const {body,self}=checkFatherCloth(skin,added);
 assert.equal(body,0);
 assert.equal(self,0);
 const parts=[skin,...fatherCollarBase(original),...added];
 // Crop in height only. Side clipping would remove the true jacket
 // backing at an oblique camera even when the visible crop looks tight.
 const model=[];
 for(const p of parts){
  const triangles=p.triangles.filter(t=>t.some(i=>{
   const y=p.vertices[i][1];
   return y>=1340&&y<=1540;
  }));
  if(triangles.length)model.push({...p,triangles});
 }
 const colors={...fatherShirtColors,skin:'#808080'};
 const seen=new Set();
 for(let angle=0;angle<360;angle+=15){
  const S=Math.sin(angle*Math.PI/180),C=Math.cos(angle*Math.PI/180);
  const at=([x,y,z])=>[133+z*S-x*C,1524-y,x*S+z*C];
  shadeConstruction(model,at,colors,266,160,S,C,(m,p,ids,xyz,depth,w,h)=>{
   for(let i=0;i<depth.length;i++){
    const y=Math.floor(i/w);
    if(y>=34&&y<141&&Math.abs(i%w-133)<35)assert.ok(depth[i],angle+' degrees');
    if(depth[i])seen.add(m[ids[i]].name);
   }
  });
 }
 for(const key of ['Left lapel roll','Right lapel roll','Folded V facing and stand'])
  assert.ok(seen.has(key),key);
});
