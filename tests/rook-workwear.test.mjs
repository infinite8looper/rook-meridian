import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare,mannequin} from '../scripts/play/review-layers.mjs';
import {dress} from '../scripts/play/tailor-layers.mjs';
import {clothRay} from '../scripts/play/tailor-twill.mjs';
import {shoeParts} from '../scripts/play/tailor-boots.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';
import {standingBands} from '../scripts/play/standing-audit.mjs';

test('a horizontal ray stops at the first cloth layer at the requested height',()=>{
 const tiles=[10,4].map(d=>[[d,0,-1],[d,0,2],[d+3,6,-1],[d+3,6,2]]);
 const point=clothRay({name:'test',vertices:tiles.flat(),triangles:[[0,1,2],[1,3,2],[4,5,6],[5,7,6]]});
 assert.deepEqual(point(0,4,0,1,0,1),[7,4,0]);
 assert.deepEqual(point(0,1,0,1,0),[4.5,1,0]);
 assert.throws(()=>point(0,4,0,-1,0),/Missed test/);
 assert.throws(()=>shoeParts({vertices:[],segments:0}),/twelve-row/);
});

test('boots and folded trousers cover the legs after rounding, with removable trim',{skip:!process.env.ROOK_DONOR},()=>{
 const {data,joints}=prepare('docs/art-reference/hearth/rook-01');
 const body=mannequin(process.env.ROOK_DONOR,joints),copy=structuredClone(body);
 const {meshes}=dress(body,data);
 assert.deepEqual(body,copy);
 const get=name=>meshes.find(m=>m.name===name);
 for(const side of ['Left','Right']){
  const pocket=get(side+' back pocket'),back=data.views['body-4'];
  assert.equal(pocket.layer,'trousers');
  const sign=side==='Left'?-1:1;
  for(const [index,offset,row] of [[0,20,330],[24,64,331],[-25,22,384],[-13,43,394],[-1,65,384]]){
   const [x,y]=project(back,pocket.vertices.at(index));
   assert.ok(Math.hypot(x-back.center-sign*offset,y-row)<1,side+' pocket '+index);
  }
  assert.equal(get(side+' twill hem').layer,'trousers');
  assert.equal(get(side+' waist adjustment').layer,'jacket');
  assert.equal(get(side+' boot toe cap').layer,'boots');
  assert.equal(meshes.filter(m=>m.name.startsWith(side+' boot grommet')).length,8);
  const boot=get(side+' boot'),base=get(side+' boot outsole'),heel=get(side+' boot heel block');
  assert.deepEqual(base.vertices,boot.vertices.slice(-boot.segments));
  assert.equal(base.triangles.length,boot.segments-2);
  for(const part of [heel,base]){
   assert.equal(part.layer,'boots');
   assert.ok(part.vertices.every(([,y])=>y>=0));
  }
  // The rubber rests at both ends of an open arch, with a lifted toe.
  assert.ok(heel.vertices.some(([,y,z])=>y===0&&z< -90));
  assert.ok(base.vertices.some(([,y,z])=>y===0&&z>55));
  assert.ok(base.vertices.every(([,y,z])=>z<136||y>2));
  assert.ok(base.vertices.every(([,y,z])=>Math.abs(z+24)>14||y>7));
  const edges=new Map();
  for(const tri of heel.triangles)for(const [i,a] of tri.entries()){
   const b=tri[(i+1)%3],key=[Math.min(a,b),Math.max(a,b)].join();
   edges.set(key,(edges.get(key)||0)+(a>b?1:-1));
  }
  assert.ok([...edges.values()].every(v=>v===0),'open or reversed heel face');
 }
 assert.equal(get('Band clip rim').layer,'band');
 // Exclude the arms, since the fingers are supposed to show below the
 // waist. Test the main garments alone. A pocket must not hide a hole.
 const lower={...body,triangles:body.triangles.filter(t=>t.some(i=>
  body.vertices[i][1]<1020&&!body.areas[i].endsWith('arm')))};
 const parts=[lower,get('Trousers'),get('Right boot'),get('Left boot')].map(m=>({
  ...m,vertices:m.vertices.map(p=>p.map(v=>+v.toFixed(3)))}));
 // Check the main trouser shell without the hands or details covering
 // its contour. The second rear view is excluded from the fitting pass.
 for(const id of ['rear-1','rear-2']){
  const v=data.views[id],show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
  const px=shadeConstruction([parts[1]],show,{cloth:'#ffffff'},v.width,v.height,v.sin,v.cos);
  const {shins,thighs}=standingBands(v,px);
  assert.ok(thighs.extra<9000&&shins.extra<6100,id+' excess material');
  assert.ok(shins.missing<900,id+' insufficient calf coverage');
 }
 for(let angle=0;angle<360;angle+=30){
  const s=Math.sin(angle*Math.PI/180),c=Math.cos(angle*Math.PI/180);
  const show=([x,y,z])=>[275+z*s-x*c,1000-y,x*s+z*c];
  const px=shadeConstruction(parts,show,{body:'#ff0000',cloth:'#0000ff',boot:'#00ff00'},550,1050,s,c);
  let skin=0,shaft=0,cloth=0;
  for(let i=0;i<px.length;i+=4){
   const h=1000-Math.floor(i/2200);
   if(h>=950||h<=0)continue;
   if(px[i])skin++;
   if(px[i+1]&&h>120)shaft++;
   if(px[i+2])cloth++;
  }
  assert.ok(cloth>110000,'missing cloth at '+angle);
  assert.equal(skin,0,'skin at '+angle);
  assert.equal(shaft,0,'boot above turn-up at '+angle);
 }
});
