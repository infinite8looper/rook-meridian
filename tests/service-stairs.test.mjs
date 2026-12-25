import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {game} from '../scripts/game-vm.mjs';

const near=(a,b,t=1e-6)=>Math.abs(a-b)<t;
const run=game(),stairs=run('serviceStairs'),{survey,charts}=stairs.assemble();
const parts=['set','steps','deck','witness','lonner','west','east',...Object.keys(stairs.apronViews)];
const points=material=>survey.filter(f=>f.material===material).flatMap(f=>f.points);

test('ten treads, their nosings and both handrails follow the posing contract',()=>{
 const nose=points('nose');
 for(let k=1;k<=10;k++)for(const x of [-1.2,1.2])
  assert.ok(nose.some(q=>near(q[0],x)&&near(q[1],.19*k)&&near(q[2],-.29*(k-1))),'nosing '+k+' at '+x);
 for(const [x,y,z] of points('tread')){
  const k=Math.round(y/.19);
  assert.ok(near(y,.19*k)&&Math.abs(x)<=1.2+1e-9&&z<-.29*(k-1),'tread '+k);
 }
 // Every ring of the straight run sits on one line, .92 m over the nosings.
 for(const side of [-1.25,1.25]){
  const rings=stairs.handrail(side).filter(q=>q[2]<=.1+1e-9&&q[2]>=-2.60);
  assert.ok(rings.length>5&&near(Math.max(...rings.map(q=>q[2])),.1));
  for(const [x,y,z] of rings)assert.ok(near(x,side)&&near(y,.19-z*.19/.29+.92));
  const skin=points('rail').filter(q=>Math.sign(q[0])===Math.sign(side)&&q[2]>-2.4&&q[2]<=0&&q[1]>.19-q[2]*.19/.29+.86);
  const c=Math.cos(Math.atan(.19/.29));
  for(const [x,y,z] of skin){
   const r=Math.hypot(x-side,(y-(.19-z*.19/.29+.92))*c);
   assert.ok(r<=.0221,'the grip is a .022 m pipe, measured '+r);
  }
  assert.ok(skin.length>60&&points('rail').some(q=>near(q[1],.012,.002)&&Math.sign(q[0])===Math.sign(side)));
 }
});

test('each mesh has finite corners, unit normals and its own place on the light sheet',()=>{
 for(const name of parts){
  const m=stairs.mesh(name),count=m.p.length/3;
  assert.ok(count>30&&count%3===0&&m.n.length===3*count&&m.c.length===3*count&&m.uv.length===2*count&&m.e.length===count,name);
  assert.ok([m.p,m.n,m.c,m.uv].every(a=>a.every(Number.isFinite)),name);
  assert.ok(m.uv.every(v=>v>=0&&v<=1),name);
  for(let i=0;i<m.n.length;i+=3)assert.ok(near(Math.hypot(m.n[i],m.n[i+1],m.n[i+2]),1,1e-5),name);
 }
 const taken=new Uint8Array(2048*2048);
 for(const c of charts){
  assert.ok(c.py>=stairs.wet.tall&&c.px+c.pw<=2048&&c.py+c.ph<=2048);
  for(let y=c.py;y<c.py+c.ph;y++)for(let x=c.px;x<c.px+c.pw;x++){assert.equal(taken[y*2048+x],0);taken[y*2048+x]=1}
 }
 for(const art of [stairs.art,stairs.apronArt])assert.ok(existsSync(new URL('../assets/'+art,import.meta.url)));
});

// Cut a triangle to a slab along one axis and return what is left of it.
const cut=(poly,k,limit,sign)=>poly.flatMap((a,i)=>{
 const b=poly[(i+1)%poly.length],da=sign*(limit-a[k]),db=sign*(limit-b[k]),out=da>=0?[a]:[];
 if(da>=0!==db>=0)out.push(a.map((v,j)=>v+(b[j]-v)*da/(da-db)));
 return out;
});
const inside=(tri,lo,hi)=>[0,1,2].reduce((poly,k)=>cut(cut(poly,k,hi[k],1),k,lo[k],-1),tri);
test('nothing stands where the cast sits, puts its feet or stands beside the rail',()=>{
 for(const f of survey){
  const tri=f.points.map(q=>[...q]);
  assert.equal(inside(tri,[-.75,.002,.002],[.75,1.55,.60]).length,0,f.material+' in the foot space');
  assert.equal(inside(tri,[-.75,.385,-.55],[.75,1.55,.002]).length,0,f.material+' in a seat');
  // The +x handrail itself runs .5 m from this mark, as specified.
  if(f.material==='rail')continue;
  const near=inside(tri,[1.31,.02,-.25],[2.35,2,.95]);
  assert.ok(!near.length||near.every(([x,,z])=>Math.hypot(x-1.75,z-.35)>.6),f.material+' beside the rail');
 }
});

test('the scene frame is right-handed on screen and turns into the port at true scale',()=>{
 const {toWorld,origin}=stairs,V=run('V'),o=toWorld([0,0,0]);
 assert.deepEqual([...o],[...origin]);
 const camera=stairs.camera('witness'),right=V.sub(toWorld([1,0,0]),o);
 assert.ok(V.dot(camera.basis[0],right)>.99&&near(V.len(right),1));
 assert.ok(V.dot(camera.basis[2],V.sub(toWorld([0,0,-1]),o))>.9);
 const a=stairs.facing(1,0);
 assert.ok(V.dot(V.basis(a)[2],right)>.999999);
});

test('one frame reaches both renderers, with the deck view that matches the camera',()=>{
 for(const gl of [true,false])for(const name of ['witness','lonner']){
  const seen=run(`((gl,name)=>{
   const camera=Object.assign(serviceStairs.camera(name),{workLamps:serviceStairs.lamps}),seen=[];
   const r=Object.assign(Object.create(DeckRaster.prototype),{width:320,height:200,texture:()=>null,vertices:Array.from({length:3},()=>new Float64Array(9)),
    frame:{data:new Uint8ClampedArray(320*200*4)},depth:new Float32Array(320*200),workLights:true,materials:new WeakMap(),joints:new WeakMap(),blocks:new WeakMap()});
   r.sy=100/Math.tan(camera.fov/2);r.sx=r.sy;
   serviceStairs.draw({gl,cam:camera,cache:new Map(),glow(){},mesh(key,build,pos,scale,basis,mode,color,texture,deckLight){
    if(!key.startsWith('service stairs')||key.includes('gear'))return;
    const m=build();seen.push(key);
    if(!gl)r.mesh({obj:{m},pos,scale:[scale,scale,scale],basis,mode,color,texture,deckLight},camera);
   }},2,[[.5,.1,.2,.2,.6]]);
   return {seen,filled:gl?null:r.depth.filter(z=>z>0).length/r.depth.length};
  })(${gl},${JSON.stringify(name)})`);
  assert.ok(seen.seen.some(key=>key.includes(' '+name))&&seen.seen.length===4,seen.seen.join());
  if(!gl)assert.ok(seen.filled>.6,name+' covers '+seen.filled);
 }
});

test('the ladder on the apron keeps its rungs, with one of them bent',()=>{
 const m=stairs.ladder(),count=m.p.length/3,low=new Map();
 assert.ok(count%3===0&&m.n.length===3*count&&m.uv.length===2*count&&[m.p,m.n,m.uv].every(a=>a.every(Number.isFinite)));
 assert.ok(m.uv.every(v=>v>=0&&v<=1));
 // Rungs are .285 m apart. The third hangs below its place in the middle.
 for(let i=0;i<m.p.length;i+=3){
  const [,y,z]=[m.p[i],m.p[i+1],m.p[i+2]];
  if(Math.abs(Math.abs(z)-2.89)>.03)continue;
  const k=Math.round((y+.03)/.285);low.set(k,Math.min(low.get(k)??9,y-k*.285));
 }
 assert.equal(low.size,12);
 for(const [k,drop] of low)assert.ok(k===3?drop<-.05:drop>-.03,'rung '+k+' '+drop);
});
