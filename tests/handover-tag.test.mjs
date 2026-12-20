import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {game} from './helpers/legacy-game.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';

const factory=runInNewContext(readFileSync(new URL('../src/handover-tag.js',import.meta.url),'utf8')+';buildHandoverTag');
const create=swing=>factory({mesh:()=>({p:[],n:[],c:[],e:[]})},{swing});
const m=create();
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const point=(m,i)=>m.p.slice(i*3,i*3+3);
const inPlate=([x,y,z])=>[1000*z+4.4,1000*y+1.5,-1000*x-20];
const ids=['plate','paint','sockets','contacts','hinge','swivel','clasp','loop'];

test('registered handover materials, repeatable native arrays and draw budget',()=>{
 assert.deepEqual(m,create(0));
 assert.equal(m.surfaceAtlas,'art/hearth-handover.webp');
 const art=readFileSync(new URL('../assets/'+m.surfaceAtlas,import.meta.url));
 assert.equal(createHash('sha256').update(art).digest('hex'),'9ed687c224e02d4c4047696a4951a96f276d02bf897ddc7d282622e3b04fcf36');
 assert.deepEqual(Object.keys(m.layers),ids);
 let cursor=0;
 for(const id of ids){
  const {start,count}=m.layers[id];
  assert.equal(start,cursor);assert.ok(count>0&&count%3===0);
  cursor+=count;
  for(let i=start;i<cursor;i+=3){
   const mapped=m.uv[i*2]>=0;
   for(let j=i;j<i+3;j++){
    const u=m.uv[2*j],v=m.uv[2*j+1];
    if(!mapped){assert.equal(u,-1);assert.equal(v,0);continue}
    const x=4*(u*1672-733),y=4*(v*941-706);
    if(id==='loop')assert.ok(x>1123&&x<1223&&y>318&&y<363);
    else assert.ok(['plate','paint'].includes(id)&&x>100&&x<740&&y>90&&y<460);
   }
  }
 }
 assert.equal(cursor,m.e.length);
 assert.equal(m.uv.length,2*cursor);
 assert.ok(m.closedSolids&&cursor/3<5000&&m.shadow.e.length/3<700);
 for(const part of [m,m.shadow]){
  assert.equal(part.e.length%3,0);
  assert.ok(part.e.every(e=>e===0));
  assert.ok(part.c.every(x=>x>=0&&x<=1));
  for(const key of ['p','n','c']){
   assert.equal(part[key].length,part.e.length*3);
   assert.ok(part[key].every(Number.isFinite));
  }
 }
});

// Weld only for the audit. The native renderer needs split vertices at
// the pigment boundaries, along the turned edges and at every hard normal.
function solids(m){
 const vertices=[],triangles=[],weld=new Map(),links=[],layer=[],edges=new Map();
 for(const [id,{start,count}] of Object.entries(m.layers))for(let i=start;i<start+count;i+=3){
  const q=[0,1,2].map(j=>{
   const p=inPlate(point(m,i+j)),key=p.map(x=>Math.round(x*1e6)).join();
   if(!weld.has(key)){
    weld.set(key,vertices.push(p)-1);links.push(new Set());layer.push(id);
   }
   return weld.get(key);
  });
  const [a,b,c]=q.map(i=>vertices[i]),n=cross(sub(b,a),sub(c,a));
  assert.ok(Math.hypot(...n)>1e-6);
  for(let j=0;j<3;j++){
   const [x,y,z]=m.n.slice(3*(i+j),3*(i+j+1));
   assert.ok(Math.abs(dot(n,[z,y,-x])/Math.hypot(...n)-1)<1e-8);
   const from=q[j],to=q[(j+1)%3],key=from+','+to;
   links[from].add(to);
   assert.ok(!edges.has(key),id+' repeated directed edge');
   edges.set(key,to+','+from);
  }
  triangles.push(q);
 }
 for(const reverse of edges.values())assert.ok(edges.has(reverse),'open edge '+reverse);
 const part=[],volume=[];
 for(let i=0;i<vertices.length;i++){
  if(part[i]!=null)continue;
  const stack=[i],shell=volume.push(0)-1;
  while(stack.length){
   const p=stack.pop();if(part[p]!=null)continue;
   part[p]=shell;stack.push(...links[p]);
  }
 }
 for(const [a,b,c] of triangles)volume[part[a]]+=dot(vertices[a],cross(vertices[b],vertices[c]))/6;
 assert.ok(volume.every(x=>x>0));
 const joints=volume.map(()=>new Set());
 crossings({vertices,triangles},()=>true,()=>true,({t:[a]},{t:[b]})=>{
  assert.notEqual(part[a],part[b],layer[a]+' self intersection');
  const key=[layer[a],layer[b]].sort().join('/');
  if(layer[a]!==layer[b])assert.ok(['clasp/loop','clasp/swivel','paint/plate','plate/sockets','contacts/plate'].includes(key),key+' collision');
  joints[part[a]].add(part[b]);joints[part[b]].add(part[a]);
 });
 // Exactly three moving assemblies. The ferrule, switch and contact
 // pieces should engage their seats, while the linked eyes must stay clear.
 const seen=new Set(),clusters=[];
 for(let i=0;i<volume.length;i++){
  if(seen.has(i))continue;
  const stack=[i],members=new Set();
  while(stack.length){
   const p=stack.pop();if(seen.has(p))continue;
   seen.add(p);members.add(layer[part.indexOf(p)]);stack.push(...joints[p]);
  }
  clusters.push([...members].sort().join('/'));
 }
 assert.deepEqual(clusters,['contacts/paint/plate/sockets','hinge','clasp/loop/swivel']);
}
test('closed outward shells, joined fasteners and clear articulated parts through both stops',()=>{
 for(const angle of [-.18,-.09,0,.09,.18]){
  const model=create(angle);solids(model);
  assert.deepEqual(model.anchors.swivel,m.anchors.swivel);
  const start=m.layers.clasp.start*3;
  assert.deepEqual(model.p.slice(0,start),m.p.slice(0,start));
  if(angle)assert.notDeepEqual(model.anchors.clasp,m.anchors.clasp);
 }
 for(const angle of [NaN,-.19,.181,Infinity])assert.throws(()=>create(angle),/bench stop/);
});

test('floor contact, bench clearance and raised shadow through the full slide',()=>{
 const c=Math.cos(.22),s=Math.sin(.22);
 for(const swing of [-.18,0,.18]){
  const model=create(swing);
  for(const part of [model,model.shadow])for(let i=0;i<part.e.length;i++){
   const [x,y,z]=point(part,i);
   const roomX=3.91+c*x+s*z,roomZ=3.36-s*x+c*z;
   assert.ok(roomX>3.79&&roomX<4.13&&roomZ<3.65&&roomZ-.39>2.73);
   const h=y*1000+1.5;
   assert.ok(h>=-1e-9&&h<36);
   if(part===model.shadow){
    assert.ok(h>.099&&h<.141);assert.ok(part.n[3*i+1]>.9999999);
   }
  }
  for(const id of ['contacts','hinge','loop']){
   const {start,count}=model.layers[id];
   const lowest=Math.min(...model.p.slice(start*3,(start+count)*3).filter((x,i)=>i%3===1));
   assert.ok(Math.abs(lowest+.0015)<1e-9,id+' is floating');
  }
 }
});

function covers(model,id,[x,,z]){
 const {start,count}=id?model.layers[id]:{start:0,count:model.e.length};
 for(let i=start;i<start+count;i+=3){
  const tri=[0,1,2].map(k=>point(model,i+k));
  const signs=tri.map(([a,,b],j)=>{
   const [c,,d]=tri[(j+1)%3];return (x-a)*(d-b)-(z-b)*(c-a);
  });
  if(signs.every(x=>x>0)||signs.every(x=>x<0))return true;
 }
 return false;
}
test('through aperture, hand targets and painted rim register in the original view',()=>{
 assert.equal(covers(m,null,m.anchors.aperture),false);
 assert.equal(covers(m.shadow,null,m.anchors.aperture),false);
 const c=Math.cos(.22),s=Math.sin(.22);
 for(const z of [.030,-.005])assert.ok(covers(m,'plate',[-.04*c-z*s,0,-.04*s+z*c]));
 const rim=[];
 for(let i=0;i<m.layers.plate.count;i++){
  const [u,h,v]=inPlate(point(m,i));
  rim.push([481.667+5.06818*u+1.8414*v,272.333+.93182*u-4.67*(h-10.3)-2.52372*v]);
 }
 // 4x coordinates in the (733,706) source crop. Allow for rounded
 // edges, asymmetric perspective and manually read pixel centres.
 for(const [x,y] of [[108,303],[703,412],[733,397],[628,93],[597,102],[445,200],[597,119],[630,221]]){
  const err=Math.min(...rim.map(([a,b])=>Math.hypot(a-x,b-y)))/4;
  assert.ok(err<3.25,'rim miss '+err+' px');
 }
});

test('the ring actually links both the plate and the swivel eye',()=>{
 // Centrelines through each band of quads. Each passes through the
 // circular hole bounded by the wire once, then returns on its outside.
 const path=(start,count,quads)=>Array.from({length:count},(_,j)=>{
  const sum=[0,0,0],n=6*quads;
  for(let k=0;k<n;k++){
   const v=point(m,start+n*j+k);
   for(let i=0;i<3;i++)sum[i]+=(v[i]-m.anchors.ring[i])*1000/n;
  }
  return sum;
 });
 const wire=path(m.layers.hinge.start,44,10),normal=cross(wire[0],wire[11]);
 assert.ok(wire.every(p=>Math.abs(dot(normal,p))<1e-7&&Math.abs(Math.hypot(...p)-15.7)<.05));
 const plateTop=m.layers.plate.count-22*6;
 for(const line of [path(plateTop,22,1),path(m.layers.swivel.start,20,8)]){
  const distances=[];
  for(const [i,p] of line.entries()){
   const q=line[(i+1)%line.length],a=dot(normal,p),b=dot(normal,q);
   if(a*b<0)distances.push(Math.hypot(...p.map((x,j)=>x+(q[j]-x)*a/(a-b))));
  }
  assert.equal(distances.length,2);
  assert.ok(Math.min(...distances)<13.6&&Math.max(...distances)>17.8);
 }
});

test('Kade pushes, lifts clear of Rook and leaves the tag within fingertip reach',()=>{
 const sample=game()(`(()=>{
  p=newPilot('classic');spawnLocal();p.hearthConcern='yes';
  p.recruitment={room:'outfit',outfit:hearthMeetings.outfit.length,bayView:'tag'};
  return age=>{
   const room=motorPoolParty(p.recruitment,{clock:6,age}),captures=[];
   renderer.mesh=(name,get,pos,scale,basis)=>{
    if(['motor pool ignition tag','resting hand 1','resting hand -1'].includes(name))
     captures.push({name,pos,scale,basis,p:get().p});
   };
   drawMotorPool(room);
   return [room.tag,captures];
  };
 })()`);
 // Capture the submitted geometry after the arm reach clamp.
 for(const age of [1,1.58,2.15,2.25,2.40,2.55,2.65,2.80,3,3.23,3.55]){
  const [origin,draws]=sample(age),vertices=[],triangles=[],ids=[];
  assert.equal(draws.length,5);
  for(const [id,{pos,scale,basis,p}] of draws.entries()){
   for(let j=0;j<p.length;j+=3){
    const vertex=pos.map((v,k)=>1000*(v-origin[k]+scale*(basis[0][k]*p[j]+basis[1][k]*p[j+1]+basis[2][k]*p[j+2])));
    if(j%9===0)triangles.push([vertices.length,vertices.length+1,vertices.length+2]);
    assert.ok(vertex[1]>=-1.50001,'worktop penetration at '+age);
    vertices.push(vertex);ids.push(id);
   }
  }
  const hits=select=>crossings({vertices,triangles},select,(a,b)=>ids[a.t[0]]!==ids[b.t[0]]).hits;
  assert.equal(hits(()=>true).length,0,'hands or tag intersect at '+age);
  if(age===1.58||age===3.55){
   // A small downward probe should find real contact on the plate.
   const tag=draws.findIndex(d=>d.name==='motor pool ignition tag');
   const active=draws.findIndex(d=>d.name===(age===1.58?'resting hand 1':'resting hand -1')&&Math.abs(d.pos[2]-origin[2])<.2);
   assert.ok(tag>=0&&active>=0);
   for(let i=0;i<vertices.length;i++)if(ids[i]===active)vertices[i][1]-=1.2;
   const plate=ids.indexOf(tag),end=plate+m.layers.plate.count;
   const probe=hits(({t:[i]})=>ids[i]===active||(i>=plate&&i<end));
   assert.ok(probe.length,'floating hand at '+age);
  }
 }
});
