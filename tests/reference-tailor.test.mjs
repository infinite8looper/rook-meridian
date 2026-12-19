import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {measure,project,locate,section,fitConstruction} from '../scripts/play/reference-tailor.mjs';
import {construct,obj} from '../scripts/play/tailor-shell.mjs';
import {frontDepth} from '../scripts/play/tailor-features.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';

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
 const check=locate(cameras,'stud',{...marks,back:[marks.back[0]+28,marks.back[1]]},new Set(['back']));
 assert.deepEqual(check.used,['front','side']);
 assert.ok(Math.abs(check.residual.back-28)<1e-8);
 check.xyz.forEach((x,i)=>assert.ok(Math.abs(x-p[i])<1e-8));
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
 const data=measure('docs/art-reference/hearth/rook-01');
 const {marks,pieces,views,dimensions}=data;
 assert.equal(marks.length,17);
 assert.equal(pieces.flatMap(p=>p.rings).length,139);
 assert.equal(Math.round(dimensions['Crown to sole']),1758);
 assert.equal(Math.round(dimensions['Pupil spacing']),67);
 const mark=name=>marks.find(m=>m.name===name);
 assert.ok(mark('Lip centre').rms<6&&mark('Lip centre').residual['face-6']>12);
 assert.ok(mark('Right pocket stud').rms<1&&mark('Chin').rms<2.5);
 assert.ok(marks.every(m=>m.used.every(k=>k!=='face-6'&&k!=='rear-2')));
 assert.equal(data.profile.samples.length,188);
 const model=construct(pieces,data),coat=model.meshes.find(m=>m.kind==='coat');
 const top=pieces.find(p=>p.name===coat.name).rings[0];
 assert.equal(coat.vertices[0][0],top.center[0]+top.width/2);
 assert.ok(coat.displacement>0&&coat.displacement<12);
 assert.equal(model.meshes.filter(m=>m.kind==='proxy').length,7);
 assert.equal(model.guides.length,48);
 assert.equal(obj(model),obj(construct(pieces,data)));
 const {fitted,validation}=fitConstruction(views,model);
 assert.equal(Object.values(validation).filter(v=>v.fit).length,12);
 for(const name of ['rear-2','face-6']){
  const v=validation[name];
  assert.ok(!v.fit&&!v.sections&&v.overlap>v.traced);
 }
 assert.ok(validation['body-1'].traced>.97);
 assert.ok(validation['body-1'].overlap>.97);
 assert.ok(validation['rear-1'].overlap>.9);
 assert.ok(validation['face-3'].overlap>.96&&validation['face-5'].overlap>.95);
 for(const stage of [model,fitted]){
  const face=stage.meshes.find(m=>m.name==='Head');
  for(const name of ['Nose tip','Lip centre','Chin','Right pupil','Left pupil']){
   const [x,y,z]=mark(name).xyz;
   assert.ok(Math.abs(frontDepth(face,x,y)-z)<3,name);
  }
  const view=views['body-1'];
  const screen=p=>[...project(view,p),p[2]];
  const colors=Object.fromEntries(stage.meshes.map(m=>[m.kind,m.kind==='hardware'?'#ff0000':'#0000ff']));
  const paint=meshes=>shadeConstruction(meshes,screen,colors,view.width,view.height,0,1);
  const pixels=paint(stage.meshes);
  const red=(x,y)=>pixels[4*(view.width*y+x)]>0;
  for(const x of [172,262]){
   assert.ok(Array.from({length:9},(_,i)=>i+x-4).some(j=>red(j,201)||red(j,202)));
  }
  for(let y=206;y<316;y++){
   assert.ok(Array.from({length:14},(_,i)=>i+207).some(x=>red(x,y)),'zipper row '+y);
  }
 }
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

test('depth rejects hidden hardware in either submission order',()=>{
 const tri=(kind,z)=>({kind,vertices:[[0,0,z],[4,0,z],[0,4,z]],triangles:[[0,1,2]]});
 const parts=[tri('brass',8),tri('coat',10)];
 const paint=()=>shadeConstruction(parts,p=>p,{brass:'#ff0000',coat:'#0000ff'},4,4,0,1);
 const a=paint();
 assert.ok(a[2]>0&&a[0]===0&&a[3]===255);
 parts.reverse();
 assert.deepEqual(paint(),a);
});
