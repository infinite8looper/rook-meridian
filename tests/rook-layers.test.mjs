import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare,mannequin} from '../scripts/play/review-layers.mjs';
import {skeleton,facePoints} from '../scripts/play/rook-skeleton.mjs';
import {dress} from '../scripts/play/tailor-layers.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';

const {data,views,detections,joints}=prepare('docs/art-reference/hearth/rook-01');
test('source contours and landmarks use native sheet cells',()=>{
 assert.equal(Object.keys(views).length,14);
 for(const [key,v] of Object.entries(views)){
  const d=detections[key];
  assert.deepEqual(d.cell,v.cell);
  assert.ok(d.contours.length);
  for(const loop of d.contours)for(const [x,y] of loop)assert.ok(x>=0&&x<v.width&&y>=0&&y<v.height);
  if(d.face)assert.equal(d.face.length,key==='face-4'?0:478);
  else assert.equal(d.body.length,33);
 }
});
test('hidden features, segmentation and held-out cameras cannot drive the skeletal solve',()=>{
 assert.equal(Object.keys(joints).length,54+18);
 for(const point of Object.values(joints)){
  assert.ok(point.xyz.every(Number.isFinite));
  assert.ok(point.used.length>=2);
  assert.ok(point.used.every(key=>!key.startsWith('rear-')&&key!=='face-6'));
 }
 assert.ok(!joints['left-elbow'].used.includes('body-3'));
 assert.ok(!joints['right-elbow'].used.includes('body-5'));
 assert.ok(!joints['face-468'].used.includes('face-5'));
 assert.ok(!joints['face-473'].used.includes('face-3'));
 const rows=structuredClone(detections);
 rows['rear-2'].body=[];
 rows['body-1'].contours=[];
 rows['body-3'].body[13]=[1,1,1];
 rows['face-6'].face[1]=[1,1];
 for(const [k,v] of Object.entries({...skeleton(views,{views:rows}),...facePoints(views,{views:rows})})){
  assert.deepEqual(v.xyz,joints[k].xyz);
 }
 rows['body-1'].body[13][2]=.05;
 assert.ok(!skeleton(views,{views:rows})['left-elbow'].used.includes('body-1'));
});

function connected(mesh){
 const links=mesh.vertices.map(()=>[]);
 for(const [a,b,c] of mesh.triangles){
  assert.ok(a!==b&&b!==c&&c!==a);
  links[a].push(b,c);links[b].push(a,c);links[c].push(a,b);
 }
 const seen=new Set([0]);
 for(const i of seen)for(const id of links[i])seen.add(id);
 assert.equal(seen.size,mesh.vertices.length);
}

test('neutral body stays connected and unchanged when clothed',{skip:!process.env.ROOK_DONOR},()=>{
 const body=mannequin(process.env.ROOK_DONOR,joints);
 assert.equal(body.vertices.length,13380);
 assert.equal(body.triangles.length,26756);
 connected(body);
 const snapshot=JSON.stringify(body);
 const {meshes}=dress(body,data);
 assert.equal(JSON.stringify(body),snapshot);
 assert.equal(meshes[0],body);
 assert.equal(meshes.filter(m=>m.kind==='body').length,1);
 assert.ok(meshes.every(m=>m.vertices.every(p=>p.every(Number.isFinite))));
 assert.ok(meshes.slice(1).every(m=>m.vertices!==body.vertices&&!['skin','hand','proxy'].includes(m.kind)));
 connected(meshes.find(m=>m.name==='Trousers'));
 const samples=[[294,1],[291,4],[164,5],[135,6],[136,168],[237,151],[455,0],[468,13],[496,17],[732,152],[5211,175],[5162,199]];
 for(const [id,baseline] of [[1,5.918],[2,4.994],[3,10.254],[5,6.582],[6,12.225]]){
  const key='face-'+id;
  const errors=samples.map(([v,m])=>{
   const [x,y]=project(views[key],body.vertices[v]),[u,w]=detections[key].face[m];
   return (x-u)**2+(y-w)**2;
  });
  assert.ok(Math.sqrt(errors.reduce((a,b)=>a+b)/errors.length)<baseline,key);
 }
 // Render actual geometry with disjoint channels. Check the shoulders,
 // waist and seat where blue skin broke through the earlier cloth.
 const colors=Object.fromEntries(meshes.map(m=>[m.kind,m===body?'#ff0000':'#0000ff']));
 for(const c of [1,-1]){
  const xy=([x,y,z])=>[275-x*c,1550-y,z*c];
  const pixels=shadeConstruction(meshes,xy,colors,550,900,0,c);
  let leaks=0,covered=0;
  for(let y=110;y<800;y++)for(let x=0;x<550;x++){
   if(Math.abs(x-275)>(y<330?205:158))continue;
   const i=4*(y*550+x);
   if(pixels[i])leaks++;
   if(pixels[i+2])covered++;
  }
  assert.ok(covered>190000);
  assert.equal(leaks,0,'exposed body pixels at '+c);
 }
});
