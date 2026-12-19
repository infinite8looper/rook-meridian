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
 assert.equal(pieces.flatMap(p=>p.rings).length,146);
 assert.equal(Math.round(dimensions['Crown to sole']),1743);
 const palms=pieces.filter(p=>p.digits);
 assert.equal(palms.length,2);
 for(const palm of palms){
  assert.equal(palm.digits.length,5);
  for(const d of palm.digits){
   assert.ok(d.radius>7&&d.radius<12);
   assert.equal(d.path.length,3);
   for(const m of d.path){
    assert.equal(m.used.length,d.thumb?2:3);
    assert.ok(!m.used.some(k=>['rear-2','face-6'].includes(k)));
    if(d.thumb)assert.ok(!m.used.includes(palm.rings[0].profile));
   }
  }
 }
 const sleeves=pieces.filter(p=>p.name.endsWith(' sleeve'));
 for(const p of sleeves){
  const rays=p.rings.flatMap(r=>r.observations??[]);
  assert.ok(rays.some(r=>r.view==='rear-1')&&!rays.some(r=>r.view==='rear-2'));
 }
 const boots=pieces.filter(p=>p.kind==='boot');
 assert.equal(boots.length,2);
 assert.equal(boots[0].last.ground,boots[1].last.ground);
 for(const {last,rings} of boots){
  assert.ok(Math.abs(last.toe.x)>Math.abs(last.heel.x));
  assert.ok(Math.abs(last.toe.y-last.ground)<1&&Math.abs(last.heel.y-last.ground)<1);
  assert.ok(rings.every(r=>r.outline.length===48&&r.width>0&&r.depth>0));
 }
 const legs=pieces.filter(p=>p.name.endsWith(' leg'));
 const observations=legs.flatMap(p=>p.rings.flatMap(r=>r.observations??[]));
 assert.ok(observations.some(o=>o.view==='rear-1'));
 assert.ok(!observations.some(o=>o.view==='rear-2'));
 assert.ok(legs[0].rings.some((r,i)=>Math.abs(r.depth-legs[1].rings[i].depth)>5));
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
 assert.ok(validation['rear-1'].overlap>.93&&validation['rear-2'].overlap>.885);
 assert.ok(validation['face-3'].overlap>.96&&validation['face-5'].overlap>.95);
 for(const stage of [model,fitted]){
  const at=name=>stage.meshes.find(m=>m.name===name&&m.kind!=='proxy');
  for(const p of palms)checkHand(model.meshes.find(m=>m.name===p.name),at(p.name));
  const errors=stage.meshes.flatMap(m=>m.digits??[]).flatMap(d=>d.path.flatMap(mark=>
   mark.used.map(k=>{
    const [x,y]=project(views[k],mark.xyz),[u,v]=mark.marks[k];
    const gap=Math.hypot(x-u,y-v);
    assert.ok(Math.abs(gap-mark.residual[k])<1e-8);
    return gap;
   })));
  assert.equal(errors.length,84);
  assert.ok(Math.sqrt(errors.reduce((s,x)=>s+x*x,0)/errors.length)<2.4);
  for(const [name,layers] of [['Left cuff',['Left palm','Left sleeve']],
   ['Turned cuff',['Right sleeve','Right forearm']],['Admission band',['Right palm','Right forearm']]]){
   const {tilt}=pieces.find(p=>p.name===name);
   for(const layer of layers)checkCuff(at(name),tilt,at(layer));
  }
  for(const piece of boots){
   const boot=stage.meshes.find(m=>m.name===piece.name);
   assert.ok(Math.abs(Math.min(...boot.vertices.map(p=>p[1]))-piece.last.ground)<.1);
   const leg=stage.meshes.find(m=>m.kind==='cloth'&&m.name===boot.name.replace('boot','leg'));
   checkShaft(boot,leg);
  }
  const face=stage.meshes.find(m=>m.name==='Head');
  for(const name of ['Nose tip','Lip centre','Chin','Right pupil','Left pupil']){
   const [x,y,z]=mark(name).xyz;
   assert.ok(Math.abs(frontDepth(face,x,y)-z)<3,name);
  }
  const view=views['body-1'];
  const screen=p=>[...project(view,p),p[2]];
  const colors=Object.fromEntries(stage.meshes.map(m=>[m.kind,m.kind==='hardware'?'#ff0000':'#0000ff']));
  colors.welt=colors.sole=colors.boot;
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

// A ring can clear the cuff at its vertices and still cut through
// between them. Sample the triangle centres as well as their corners.
function checkShaft(boot,leg){
 const hem=Math.max(...leg.vertices.slice(-leg.segments).map(p=>p[1]));
 for(const angle of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
  const c=Math.cos(angle),s=Math.sin(angle);
  const rotate=([x,y,z])=>[x*c+z*s,y,z*c-x*s];
  const shell={...leg,vertices:leg.vertices.map(rotate)};
  const samples=boot.vertices.filter(p=>p[1]>hem+2);
  for(const [i,j,k] of boot.triangles){
   const centre=boot.vertices[i].map((x,q)=>(x+boot.vertices[j][q]+boot.vertices[k][q])/3);
   if(centre[1]>hem+2)samples.push(centre);
  }
  assert.ok(samples.length>boot.segments);
  for(const [x,y,z] of samples.map(rotate)){
   assert.ok(frontDepth(shell,x,y)>z+1,'Boot shaft outside the trouser cuff');
  }
 }
}

test('depth rejects hidden hardware in either submission order',()=>{
 const tri=(kind,z)=>({kind,vertices:[[0,0,z],[4,0,z],[0,4,z]],triangles:[[0,1,2]]});
 const parts=[tri('brass',8),tri('coat',10)];
 const paint=()=>shadeConstruction(parts,p=>p,{brass:'#ff0000',coat:'#0000ff'},4,4,0,1);
 const a=paint();
 assert.ok(a[2]>0&&a[0]===0&&a[3]===255);
 parts.reverse();
 assert.deepEqual(paint(),a);
});

function checkHand(measured,mesh){
 const {vertices,triangles,nailFaces}=mesh;
 assert.ok(nailFaces.length>200&&nailFaces.every(i=>triangles[i]));
 const edges=new Set(),parent=vertices.map((_,i)=>i);
 function root(i){
  while(i!==parent[i]){parent[i]=parent[parent[i]];i=parent[i]}
  return i;
 }
 const minus=(a,b)=>a.map((x,i)=>x-b[i]);
 const low=Math.min(...measured.vertices.map(p=>p[1]));
 for(const face of triangles){
  const [a,b,c]=face.map(i=>vertices[i]);
  const [x,y,z]=minus(b,a),[u,v,w]=minus(c,a);
  assert.ok(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-5);
  for(let j=0;j<3;j++){
   const i=face[j],k=face[(j+1)%3],key=i*vertices.length+k;
   assert.ok(!edges.has(key));
   edges.add(key);parent[root(i)]=root(k);
   const p=measured.vertices[i],q=measured.vertices[k];
   if(Math.max(p[1],q[1])<low+93){
    const before=Math.hypot(...minus(p,q)),after=Math.hypot(...minus(vertices[i],vertices[k]));
    assert.ok(Math.abs(before-after)<1e-7);
   }
  }
 }
 for(const key of edges)assert.ok(edges.has(key%vertices.length*vertices.length+Math.floor(key/vertices.length)));
 assert.equal(vertices.length-edges.size/2+triangles.length,2);
 assert.equal(new Set(parent.map(root)).size,1);
}

function checkCuff(cover,[dx,dz],inside){
 const flatten=([x,y,z])=>[x,y-dx*x-dz*z,z];
 const patch=cover.vertices.map(flatten);
 const top=Math.min(...patch.slice(0,cover.segments).map(p=>p[1]));
 const bottom=Math.max(...patch.slice(-cover.segments).map(p=>p[1]));
 const samples=inside.vertices.map(flatten).filter(p=>p[1]>bottom+1&&p[1]<top-1);
 assert.ok(samples.length>=32);
 for(let i=0;i<4;i++){
  const c=Math.cos(i*Math.PI/2),s=Math.sin(i*Math.PI/2);
  const rotate=([x,y,z])=>[c*x+s*z,y,c*z-s*x];
  const outer={...cover,vertices:patch.map(rotate)};
  for(const [x,y,z] of samples.map(rotate))assert.ok(frontDepth(outer,x,y)>z+1,inside.name);
 }
}
