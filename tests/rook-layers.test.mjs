import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare,mannequin} from '../scripts/play/review-layers.mjs';
import {skeleton,facePoints,standingResiduals} from '../scripts/play/rook-skeleton.mjs';
import {fitJaw} from '../scripts/play/rook-jaw-fit.mjs';
import {clothFinish} from '../scripts/play/tailor-finish.mjs';
import {dress} from '../scripts/play/tailor-layers.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';

const {data,views,detections,joints}=prepare('docs/art-reference/hearth/rook-01');
test('joint comparison uses full reference pixels, confidence, visibility and fitted shoulder centres',()=>{
 const check=(id,pose=joints)=>standingResiduals(views[id],detections[id].body,pose,project);
 const rear=check('rear-1');
 assert.ok(rear.every((p,i)=>!i||p.error<=rear[i-1].error));
 assert.ok(!rear.some(p=>p.name==='left wrist'));
 assert.ok(rear.find(p=>p.name==='right hip').dy>30);
 assert.ok(check('body-3').every(p=>p.name.startsWith('right ')));
 const pose=structuredClone(joints);
 const rest=pose['left-shoulder'].rest=[-178,1355,-34];
 const row=check('rear-2',pose).find(p=>p.name==='left shoulder');
 assert.deepEqual(row.point,project(views['rear-2'],rest));
 assert.equal(row.error,Math.hypot(row.dx,row.dy));
 assert.deepEqual(standingResiduals(views['body-1'],[],pose,project),[]);
});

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
 const donor=mannequin(process.env.ROOK_DONOR,joints);
 const {body,history}=fitJaw(donor,{views,detections});
 for(const id of ['breadth','profile','chin'])assert.ok(history.at(-1)[id]<history[0][id]/2);
 const fitOnly=Object.fromEntries(['face-1','face-3','face-5'].map(k=>[k,detections[k]]));
 assert.deepEqual(fitJaw(donor,{views,detections:fitOnly}).body.vertices,body.vertices);
 for(const [i,p] of body.vertices.entries()){
  const [x,y]=donor.vertices[i];
  if(y<1430||y>1572||Math.abs(x)>105)assert.deepEqual(p,donor.vertices[i]);
 }
 for(const tri of body.triangles){
  const normal=mesh=>{
   const [a,b,c]=tri.map(i=>mesh.vertices[i]);
   const [x,y,z]=b.map((u,k)=>u-a[k]),[l,m,n]=c.map((u,k)=>u-a[k]);
   return [y*n-z*m,z*l-x*n,x*m-y*l];
  };
  const n=normal(donor),m=normal(body);
  const ratio=Math.hypot(...m)/Math.hypot(...n);
  assert.ok(ratio>.8&&ratio<1.4);
  assert.ok(n.reduce((t,x,i)=>t+x*m[i],0)>.9*Math.hypot(...m)*Math.hypot(...n));
 }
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
 // Keep the original point fit as a separate check. The profile
 // estimates for point 152 are inside the visible chin on both sides.
 const samples=[[294,1],[291,4],[164,5],[135,6],[136,168],[237,151],[455,0],[468,13],[496,17],[732,152],[5211,175],[5162,199]];
 for(const [id,baseline] of [[1,5.918],[2,4.994],[3,10.254],[5,6.582],[6,12.225]]){
  const key='face-'+id;
  const errors=samples.map(([v,m])=>{
   const [x,y]=project(views[key],donor.vertices[v]),[u,w]=detections[key].face[m];
   return (x-u)**2+(y-w)**2;
  });
  assert.ok(Math.sqrt(errors.reduce((a,b)=>a+b)/errors.length)<baseline,key);
 }
 // Use the native studio classifier as an independent extraction of
 // the outer edge. Scoring against the fit's own SAM contours is circular.
 for(const i of [2,3,5,6]){
  const v=data.views['face-'+i],w=v.width;
  const show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
  function score(m){
   const pixels=shadeConstruction([m],show,{body:'#ffffff'},w,v.height,v.sin,v.cos);
   let error=0;
   for(let y=244;y<=334;y++){
    const ref=v.mask.subarray(y*w,(y+1)*w);
    const target=i<4?ref.lastIndexOf(1):ref.indexOf(1);
    const row=pixels.subarray(y*w*4,(y+1)*w*4);
    const at=i<4?row.findLastIndex(Boolean):row.findIndex(Boolean);
    assert.ok(target>=0&&at>=0);
    error+=(Math.floor(at/4)-target)**2;
   }
   return Math.sqrt(error/91);
  }
  assert.ok(score(body)<score(donor),'lower face in '+v.name);
 }
 assert.ok(meshes.some(m=>m.name==='Work shirt'&&m.layer==='shirt'));
 assert.ok(meshes.some(m=>m.name==='Zipper pull'));
 assert.ok(meshes.some(m=>m.name==='Zipper teeth'&&m.triangles.length>1000));
 const both=meshes,shirt=both.filter(m=>m===body||m.layer==='shirt');
 const colors=Object.fromEntries(meshes.map(m=>[m.kind,m===body?'#ff0000':'#0000ff']));
 for(const c of [1,-1])for(const look of [both,shirt]){
  const xy=([x,y,z])=>[275-x*c,1550-y,z*c];
  const pixels=shadeConstruction(look,xy,colors,550,900,0,c);
  let leaks=0,covered=0,neck=0;
  for(let y=110;y<(look===both?800:525);y++)for(let x=0;x<550;x++){
   if(Math.abs(x-275)>(y<330?205:158))continue;
   const i=4*(y*550+x);
   // Rook's shirt is unbuttoned above the measured 1377 mm point.
   // Only the V in front may show skin. Check its width as it tapers.
   if(pixels[i]){
    if(c===1&&y<=174&&Math.abs(x-275)<=4+.59*(174-y))neck++;
    else leaks++;
   }
   if(pixels[i+2])covered++;
  }
  assert.ok(covered>(look===both?190000:140000));
  assert.equal(leaks,0,'exposed body pixels at '+c);
  if(c===1)assert.ok(neck>2100&&neck<2700);
 }
});

test('cloth finish follows model coordinates and preserves the silhouette',()=>{
 const mesh={kind:'coat',vertices:[[2,1,0],[100,5,0],[10,90,0]],triangles:[[0,1,2]]};
 const paint=(dx,finish)=>shadeConstruction([mesh],([x,y,z])=>[x+dx,y,z],{coat:'#888888'},120,100,0,1,finish);
 const plain=paint(0),a=paint(0,clothFinish),b=paint(10,clothFinish);
 assert.notDeepEqual(a,plain);
 for(let i=0;i<a.length-40;i+=4){
  assert.equal(plain[i+3],a[i+3]);
  assert.equal(a[i],b[i+40]);
 }
});
