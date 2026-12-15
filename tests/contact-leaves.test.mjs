import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('fractured rocks share every edge and mineral seam while keeping face highlights',()=>{
 const {run}=game();
 for(const [args,faces] of [['',480],[',true',480],[',false,true',896],[',false,false,true',2288],[",false,false,false,'Silver'",1440]]){
  const {p,n,c,e}=run('Models.rock(13'+args+')');
  assert.equal(p.length,faces*9);
  assert.equal(n.length,p.length);
  assert.equal(c.length,p.length);
  assert.equal(e.length,faces*3);
  const colors=new Map(),edges=new Map(),normals=new Set();
  for(let i=0;i<p.length;i+=3){
   const j=i%9===6?i-6:i+3;
   const a=p.slice(i,i+3).join(),b=p.slice(j,j+3).join();
   const edge=[a,b].sort().join('/');
   edges.set(edge,(edges.get(edge)||0)+1);
   const rgb=c.slice(i,i+3).join(),normal=n.slice(i,i+3);
   if(colors.has(a))assert.equal(colors.get(a),rgb);
   colors.set(a,rgb);normals.add(normal.join());
   assert.ok(Math.abs(Math.hypot(...normal)-1)<1e-10);
  }
  assert.equal(colors.size,faces/2+2);
  assert.ok(normals.size>colors.size);
  assert.ok([...edges.values()].every(count=>count===2));
 }
});

test('a socket probe only unpacks nearby panels and reuses them for later sweeps',()=>{
 const {run}=game();
 run(`const panels=Array.from({length:128},(_,i)=>{
  const x=2*(i-64);
  return [x,-1,5, x+1,-1,5, x,1,5];
 });
 const mesh={p:panels.flat()},tree=contactTree(mesh);
 function unpacked(t){
  return t.branches?t.branches.reduce((n,c)=>n+unpacked(c),0):t.triangles?.length||0;
 }
 const probe=x=>meshContact(mesh,[x+.25,0,0],[0,0,1]);`);
 assert.equal(run('unpacked(tree)'),0);
 assert.equal(run('probe(-130)'),null);
 assert.ok(run('tree.radius>128&&!tree.branches'));
 assert.equal(run('unpacked(tree)'),0);
 assert.equal(run('probe(-128).distance'),5);
 assert.ok(run('tree.p===null&&tree.order===null&&tree.children[0].branches&&!tree.children[1].branches'));
 assert.ok(run('unpacked(tree)>0&&unpacked(tree)<=14'));
 assert.ok(run(`const n=unpacked(tree),found=[];
 nearbyMeshFaces(tree,[-128,-1,5],[-127,1,5],f=>{found.push(f)});
 nearbyMeshFaces(tree,[-128,-1,5],[-127,1,5],f=>{found.push(f)});
 found.length===2&&found[0]===found[1]&&unpacked(tree)===n`));
 assert.ok(run('panels.every(([x])=>probe(x).distance===5&&!probe(x+1))&&unpacked(tree)===128'));
});

test('a sloping hull gives the nearest surface normal from either side and respects the sweep limit',()=>{
 const {run}=game();
 // Two parallel panels at z=x+4 and z=x+8, plus a degenerate face.
 run(`const slopedPanels={p:[-2,-2,6, 2,-2,10, 0,2,8, -2,-2,2, 2,-2,6, 0,2,4, ...Array(9).fill(0)]};
 const fromBow=limit=>meshContact(slopedPanels,[0,0,0],[0,0,1],limit);
 const fromStern=meshContact(slopedPanels,[0,0,11],[0,0,-1]);`);
 assert.equal(run('fromBow(3.99)'),null);
 assert.equal(run('fromBow(4).distance'),4);
 assert.equal(run('fromStern.distance'),3);
 assert.ok(run('dist(fromBow().normal,V.unit([1,0,-1]))<1e-12&&dist(fromStern.normal,V.unit([-1,0,1]))<1e-12'));
 assert.equal(run('meshContact(slopedPanels,[1,1,0],[0,0,1])'),null);
});

test('repeated centroids and subpixel offsets retain every face and full precision bounds',()=>{
 const {run}=game();
 assert.ok(run(`const z=1+1e-10,points=new Float64Array(Array(65).fill([-1,0,z,0,1,z,1,0,z]).flat());
 const tree=contactTree({p:points}),faces=[];
 nearbyMeshFaces(tree,[0,0,z],[0,0,z],face=>{faces.push(face)});
 tree.lo[2]===z&&tree.hi[2]===z&&faces.length===65&&faces.every(f=>f.lo[2]===z&&f.hi[2]===z)`));
});
