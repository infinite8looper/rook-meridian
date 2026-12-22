import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Morning Rounds fits the 60 m hull and keeps the roof aerials inside the flight envelope',()=>{
 const {run}=game();
 run(`const hull=Models.morningRounds(),bounds=contactTree(hull);`);
 assert.ok(run('hull===Models.morningRounds()&&bounds.lo[2]===-1&&bounds.hi[2]===1'));
 assert.ok(run('bounds.hi[1]>.32&&bounds.hi[0]===-bounds.lo[0]'));
 assert.ok(run(`hull.p.length===hull.n.length&&hull.p.length===hull.c.length&&hull.e.length*3===hull.p.length&&
  [hull.p,hull.n,hull.c,hull.e].every(list=>list.every(Number.isFinite))`));
 assert.ok(run(`hull.e.every((_,i)=>Math.hypot(...hull.p.slice(i*3,i*3+3))*30<31.5&&
   Math.abs(Math.hypot(...hull.n.slice(i*3,i*3+3))-1)<.0001)`));
 assert.ok(run("hull.canvasDepth&&hull.canvasAssembly&&hull.canvasLitHull&&hull.wearPanelCount>0&&hull.surfaceTexture==='art/material-hull.webp'"));
});

test('Only the two upper nacelles have working sockets, each clear of the exhaust housing',()=>{
 const {run}=game();
 run('const hull=Models.morningRounds(),[a,b]=hull.exhaust');
 assert.ok(run('hull.exhaust.length===2&&a.x===-b.x&&a.x<0&&a.y===b.y&&a.y>0&&a.z===b.z&&a.r===b.r'));
 assert.ok(run(`hull.exhaust.every(({x,y,z,r})=>[-.75,0,.75].every(f=>{
  const seat=[x+r*f,y,z],depth=meshContact(hull,seat,[0,0,1])?.distance;
  return depth>0&&depth<r&&!meshContact(hull,seat,[0,0,-1]);
 }))`));
});

test('The guide’s two ward decks, inset windows, medical panel and transfer hatch are present on both sides',()=>{
 const {run}=game();
 run(`const hull=Models.morningRounds(),skin=(s,y,z)=>1-meshContact(hull,[s,y,z],[-s,0,0])?.distance;`);
 assert.ok(run(`[-1,1].every(s=>{
   // The side panel spans x 463 to 574 in the elevation. The lock axis
   // is at pixel (682,280), thirty metres per hull unit.
   const hatch=skin(s,(264-280)*2/1489,(682-30)*2/1489-1);
   const badge=skin(s,.008,-.312);
   if(!(hatch>.317&&hatch<.322&&badge>.289))return false;
   return [-1,1].every(d=>Array.from({length:13},(_,i)=>-.015+.055*(i+.5)).every(z=>{
    const glass=skin(s,d*.066,z),belt=skin(s,0,z);
    return glass>.277&&belt-glass>.004;
   }));
 })`));
 assert.ok(run(`hull.runningLights.length===2&&hull.runningLights.every(({pos,side})=>
  meshContact(hull,pos,[-side,0,0])?.distance<.006)`));
});
