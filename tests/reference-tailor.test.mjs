import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {measure,project,locate,section,fitConstruction} from '../scripts/play/reference-tailor.mjs';
import {construct,obj} from '../scripts/play/tailor-shell.mjs';

function camera(yaw,roll=0){
 return {sin:Math.sin(yaw),cos:Math.cos(yaw),rollSin:Math.sin(roll),rollCos:Math.cos(roll),
  width:480,height:720,center:224,level:870,scale:.397};
}
test('ray constraints recover the same point across roll, off-centre framing and unequal depths',()=>{
 const cameras={front:camera(0),side:camera(-Math.PI/2),back:camera(2.5,.03)};
 const p=[153,1270,89];
 const marks=Object.fromEntries(Object.entries(cameras).map(([k,v])=>[k,project(v,p)]));
 const point=locate(cameras,'stud',marks);
 assert.ok(point.rms<1e-8);
 point.xyz.forEach((x,i)=>assert.ok(Math.abs(x-p[i])<1e-8));
 assert.throws(()=>locate(cameras,'one',{side:marks.side}),/independent/);
 assert.throws(()=>locate({...cameras,side:cameras.front},'parallel',{front:marks.front,side:marks.front}),/independent/);
 assert.throws(()=>locate(cameras,'off',{...marks,front:[-1,23]}),/Bad mark/);
});
test('partial occlusion preserves interior and estimated edges',()=>{
 const a=camera(0),b=camera(Math.PI/2);
 a.mask=b.mask=new Uint8Array(a.width*a.height).fill(1,480*200+30,480*200+430);
 const r=section(a,b,[200,31,120,-170,429]);
 assert.deepEqual(r.front,{edges:[30,120],basis:['edge','picked']});
 assert.deepEqual(r.side,{edges:[170,430],basis:['estimated','edge']});
 assert.throws(()=>section(a,b,[200,170,140,30,140]),/Invalid span/);
 assert.throws(()=>section(a,b,[-1]),/Invalid section/);
});
test('marked Rook sheets produce bounded rest surfaces, guides and a shared contour fit',t=>{
 if(spawnSync('ffmpeg',['-version']).error)return t.skip('ffmpeg not installed');
 const {marks,pieces,views,dimensions}=measure('docs/art-reference/hearth/rook-01');
 assert.equal(marks.length,17);
 assert.equal(pieces.flatMap(p=>p.rings).length,139);
 assert.equal(Math.round(dimensions['Crown to sole']),1758);
 assert.equal(Math.round(dimensions['Pupil spacing']),69);
 assert.ok(marks.find(m=>m.name==='Lip centre').rms>10);
 const model=construct(pieces),coat=model.meshes.find(m=>m.kind==='coat');
 const top=pieces.find(p=>p.name===coat.name).rings[0];
 assert.equal(coat.vertices[0][0],top.center[0]+top.width/2);
 assert.ok(coat.displacement>0&&coat.displacement<12);
 assert.equal(model.meshes.filter(m=>m.kind==='proxy').length,7);
 assert.equal(model.guides.length,48);
 assert.equal(obj(model),obj(construct(pieces)));
 const {fitted,validation}=fitConstruction(views,model);
 assert.equal(Object.values(validation).filter(v=>v.fit).length,12);
 for(const name of ['rear-2','face-6']){
  const v=validation[name];
  assert.ok(!v.fit&&!v.sections&&v.overlap>v.traced);
 }
 assert.ok(validation['body-1'].traced>.97);
 assert.ok(validation['body-1'].overlap>.97);
 assert.ok(validation['rear-1'].overlap>.9);
 for(const mesh of fitted.meshes){
  assert.ok(mesh.vertices.every(p=>p.length===3&&p.every(Number.isFinite)));
  assert.ok(mesh.triangles.every(tri=>new Set(tri).size===3&&tri.every(i=>mesh.vertices[i])));
 }
 let n=0;
 for(const line of obj(fitted).split('\n')){
  if(line.startsWith('v '))n++;
  if(/^[fl] /.test(line))assert.ok(line.split(' ').slice(1).every(i=>i>=1&&i<=n));
 }
});
