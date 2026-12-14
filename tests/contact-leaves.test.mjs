import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('a socket probe only unpacks nearby panels and reuses them for later sweeps',()=>{
 const {run}=game();
 run(`const panels=Array.from({length:128},(_,i)=>{
  const x=2*(i-64);
  return [x,-1,5, x+1,-1,5, x,1,5];
 });
 const mesh={p:panels.flat()},tree=contactTree(mesh);
 function unpacked(t){
  return t.children?t.children.reduce((n,c)=>n+unpacked(c),0):t.triangles?.length||0;
 }
 const probe=x=>meshContact(mesh,[x+.25,0,0],[0,0,1]);`);
 assert.equal(run('unpacked(tree)'),0);
 assert.equal(run('probe(-130)'),null);
 assert.equal(run('unpacked(tree)'),0);
 assert.equal(run('probe(-128).distance'),5);
 assert.ok(run('unpacked(tree)>0&&unpacked(tree)<=14'));
 assert.ok(run(`const n=unpacked(tree),found=[];
 nearbyMeshFaces(tree,[-128,-1,5],[-127,1,5],f=>{found.push(f)});
 nearbyMeshFaces(tree,[-128,-1,5],[-127,1,5],f=>{found.push(f)});
 found.length===2&&found[0]===found[1]&&unpacked(tree)===n`));
 assert.ok(run('panels.every(([x])=>probe(x).distance===5&&!probe(x+1))&&unpacked(tree)===128'));
});

test('repeated centroids and subpixel offsets retain every face and full precision bounds',()=>{
 const {run}=game();
 assert.ok(run(`const z=1+1e-10,points=new Float64Array(Array(65).fill([-1,0,z,0,1,z,1,0,z]).flat());
 const tree=contactTree({p:points}),faces=[];
 nearbyMeshFaces(tree,[0,0,z],[0,0,z],face=>{faces.push(face)});
 tree.lo[2]===z&&tree.hi[2]===z&&faces.length===65&&faces.every(f=>f.lo[2]===z&&f.hi[2]===z)`));
});
