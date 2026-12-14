import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const {run}=game();
run(`const labPart='Prison laboratory',worksPart='Prison pressure works';
 const labHull=veilSolidMesh(labPart),tankHull=veilSolidMesh(worksPart);
 const acrossYard=(m,y,z)=>orientedMeshContact(m,[0,0,0],V.basis(),1,[-15,y,z],[1,0,0],30);
 function checkFrame(part,maxRadius){
  const m=veilSolidMesh(part),e={veilPart:part,pos:[0,0,0],scale:1,yaw:0},seen=[];
  visitVeilSolid(e,(k,hull)=>seen.push(hull),0);
  const book=notebookModel(e,{mesh:(k,hull)=>seen.push(hull)});
  book.extra();
  return book.mesh===m&&book.depthTest&&seen.length===2&&seen.every(hull=>hull===m)&&
   [m.p,m.n,m.c,m.e].every(a=>a.every(Number.isFinite))&&contactTree(m).radius<=maxRadius;
 }`);

test('Silver Harbor uses the same surfaces in flight and the notebook within its old clearance',()=>{
 assert.ok(run("checkFrame(labPart,27.213)&&labHull!==Landmarks.veilYardModule('lab')"));
 assert.ok(run("checkFrame(worksPart,34.936)&&tankHull!==Landmarks.veilYardModule('works')"));
});

test('the pressure line has six vessels and open space under the raised room',()=>{
 assert.equal(run('acrossYard(tankHull,0,0)'),null);
 assert.ok(run('acrossYard(tankHull,3,0)'));
 for(const z of [-15,15]){
  assert.ok(run(`acrossYard(tankHull,.46,${z}).distance<9`));
  assert.ok(run(`acrossYard(tankHull,2.94,${z}).distance>12`));
  assert.ok(run(`orientedMeshContact(tankHull,[0,0,0],V.basis(),1,[15,.46,${z}],[-1,0,0],9)`));
 }
});

test('three glazed sections, recessed seals, continuous pressure doors and one dome',()=>{
 for(const z of [-11.9,0,11.9])assert.ok(run(`acrossYard(labHull,.08,${z}).distance<10`));
 for(const z of [-5.95,5.95])assert.ok(run(`acrossYard(labHull,.08,${z}).distance>10.4`));
 for(const s of [-1,1])assert.ok(run(`Array.from({length:218},(_,i)=>${s}*(17.09+.01*i)).every(z=>acrossYard(labHull,0,z))`));
 assert.ok(run('acrossYard(labHull,6.8,-11.9)'));
 assert.equal(run('acrossYard(labHull,6.8,11.9)'),null);
});
