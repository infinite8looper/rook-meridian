import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {prepareCast} from '../scripts/play/cast-measure.mjs';
import {marrAnatomy} from '../scripts/play/marr-anatomy.mjs';
import {marrHair} from '../scripts/play/marr-anatomy-hair.mjs';
import {groomMarr} from '../scripts/play/marr-groom.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';

function validate(meshes){
 assert.equal(new Set(meshes.map(m=>m.name)).size,meshes.length);
 for(const {vertices,triangles,name} of meshes){
  const rounded=vertices.map(p=>p.map(x=>+x.toFixed(3)));
  assert.ok(rounded.every(p=>p.length===3&&p.every(Number.isFinite)),name);
  for(const [a,b,c] of triangles){
   const [x,y,z]=rounded[a];
   const [u,v,w]=rounded[b].map((q,k)=>q-rounded[a][k]);
   const [p,q,r]=rounded[c];
   assert.ok(Math.hypot(v*(r-z)-w*(q-y),w*(p-x)-u*(r-z),u*(q-y)-v*(p-x))>1e-7,name);
  }
 }
}

test('Marr facial hair and curls remain separate and valid at workbook precision',()=>{
 // Flat test patch in place of skin for the local depth queries.
 const patch={vertices:[[-60,1530,102],[60,1530,102],[60,1640,102],[-60,1640,102]],
  triangles:[[0,1,2],[2,3,0]]};
 const hair=marrHair(patch);
 assert.ok(hair.every(m=>m.layer==='hair'));
 assert.equal(hair.filter(m=>m.kind==='brow').length,2);
 assert.equal(hair.filter(m=>m.kind==='moustache').length,2);
 const crown=Math.max(...hair.flatMap(m=>m.vertices.map(p=>p[1])));
 assert.ok(crown>1725&&crown<1735);
 validate(hair);
});

// Count detached components of the actual rasterized silhouette. One
// facing of a tightly bent lock can disappear if its underside is open.
function connected(pixels,width){
 const alpha=Uint8Array.from({length:pixels.length/4},(_,i)=>pixels[i*4+3]);
 const seed=alpha.indexOf(255);
 assert.ok(seed>=0);
 const stack=[seed];
 alpha[seed]=0;
 while(stack.length){
  const i=stack.pop(),x=i%width;
  for(let j=i-width;j<=i+width;j+=width){
   for(let k=j-(x>0?1:0);k<=j+(x<width-1?1:0);k++){
    if(alpha[k]){alpha[k]=0;stack.push(k)}
   }
  }
 }
 return !alpha.includes(255);
}

test('Marr donor topology, rest joints, eye openings and a 24-view head turn',
 {skip:!process.env.ROOK_DONOR&&'Requires the local CC0 donor and fitting Python'},
 ()=>{
  const art=fileURLToPath(new URL('../docs/art-reference/hearth/marr-01',import.meta.url));
  const data=prepareCast(art,process.env.ROOK_DONOR);
  const original=structuredClone(data.joints);
  const model=marrAnatomy(data),[body]=model;
  validate(model);
  assert.equal(body.vertices.length,13380);
  assert.equal(body.areas.length,body.vertices.length);
  assert.deepEqual(body.triangles,data.body.triangles);
  assert.equal(model.filter(m=>m.kind==='eye'&&m.layer==='base').length,2);
  for(const [key,j] of Object.entries(data.joints)){
   assert.deepEqual(j.xyz,original[key].xyz);
   assert.ok(j.rest.every(Number.isFinite));
  }
  const before=structuredClone(data.joints);
  marrAnatomy(data);
  assert.deepEqual(before,data.joints);
  for(const [x,y,z] of body.eyes){
   assert.ok(Math.abs(Math.abs(x-.55)-28.2)<.1&&Math.abs(y-1614)<.2&&Math.abs(z-89.5)<.2);
  }
  const colors=Object.fromEntries(model.map(m=>[m.kind,'#bbbbbb']));
  for(let angle=-180;angle<180;angle+=15){
   const sin=Math.sin(angle*Math.PI/180),cos=Math.cos(angle*Math.PI/180);
   const camera={height:640,width:640,level:1610,scale:2.4,center:320-sin*43,sin,cos,rollSin:0,rollCos:1};
   const show=p=>[...project(camera,p),p[0]*sin+p[2]*cos];
   const pixels=shadeConstruction(model,show,colors,640,640,sin,cos,angle===0?(meshes,pixels,ids,xyz,depth)=>{
    // A lateral sliver below the lid can occur if the orbital skin
    // moves straight inwards through the globe when narrowing the eye.
    const visible=[0,0];
    for(let i=0;i<depth.length;i++){
     if(!depth[i]||meshes[ids[i]].kind!=='eye')continue;
     const x=xyz[i*3],y=xyz[i*3+1];
     assert.ok(y>1608&&y<1619,'exposed globe at '+[x,y]);
     visible[Number(x>0)]++;
    }
    assert.ok(visible.every(n=>n>500));
   }:undefined);
   assert.ok(connected(pixels,640),'detached tip at '+angle+' degrees');
  }
 });

test('Marr 04 keeps the earlier study intact, seats both eyes and separates the groom',
 {skip:!process.env.ROOK_DONOR&&'Requires the local CC0 donor and fitting Python'},
 ()=>{
  const art=fileURLToPath(new URL('../docs/art-reference/hearth/marr-01',import.meta.url));
  const old=marrAnatomy(prepareCast(art,process.env.ROOK_DONOR));
  const saved=structuredClone(old);
  const model=groomMarr(old);
  assert.deepEqual(old,saved);
  validate(model);
  assert.equal(model[0].triangles,old[0].triangles);
  for(const [i,v] of old[0].vertices.entries())if(v[1]<1514)assert.deepEqual(model[0].vertices[i],v);
  const groom=model.filter(m=>m.groom);
  assert.ok(groom.length>0&&groom.every(m=>m.layer==='hair'&&m.triangles.length));
  assert.deepEqual(new Set(groom.map(m=>m.kind)),new Set(['hair','brow','moustache']));
  assert.equal(groom.filter(m=>m.groom==='roots').length,4);
  const colors=Object.fromEntries(model.map(m=>[m.kind,'#bbbbbb']));
  for(const yaw of [-90,-60,-32,0,32,60,90,180]){
   const sin=Math.sin(yaw*Math.PI/180),cos=Math.cos(yaw*Math.PI/180);
   const camera={height:640,width:640,level:1610,scale:2.4,center:320-sin*43,sin,cos,rollSin:0,rollCos:1};
   const show=p=>[...project(camera,p),p[0]*sin+p[2]*cos];
   const visible=[0,0],layers=new Set();
   shadeConstruction(model,show,colors,640,640,sin,cos,(meshes,pixels,ids,xyz,depth)=>{
    for(let i=0;i<depth.length;i++)if(depth[i]){
     const m=meshes[ids[i]];
     if(m.groom)layers.add(m.groom);
     if(m.kind!=='eye')continue;
     const x=xyz[i*3],y=xyz[i*3+1];
     assert.ok(y>1608&&y<1619,'exposed globe at '+[yaw,x,y]);
     visible[Number(x>0)]++;
    }
   });
   if(yaw===0)assert.ok(visible.every(n=>n>500));
   if(yaw===180)assert.deepEqual(visible,[0,0]);
   assert.ok(layers.has('curl'));
   if(Math.abs(yaw)<=90)assert.ok(layers.has('shaft'));
  }
 });
