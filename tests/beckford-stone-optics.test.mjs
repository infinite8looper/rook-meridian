import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the dark edge holds in the loupe across every detent as the mineral turns and lamp cycles',()=>{
 const {run}=game();
 const rows=run(`(()=>{
  const {stone,inspectEye}=beckfordBench,eye=V.sub(inspectEye,stone);
  const [right,up,forward]=lookAt(inspectEye,stone).basis;
  return Array.from({length:beckfordStoneStops},(_,stop)=>{
   const lit=Landmarks.beckfordStone(stop,true),dim=Landmarks.beckfordStone(stop,false);
   const same=lit.p.length===dim.p.length&&lit.p.every((v,i)=>v===dim.p[i]&&lit.n[i]===dim.n[i]);
   const axis=[],travel=[];
   for(let j=0;j<lit.p.length;j+=3){
    if(lit.c[j]!==16/255||lit.c[j+1]!==14/255||lit.c[j+2]!==22/255)continue;
    const p=V.sub(lit.p.slice(j,j+3),eye);
    // Project the true vertices of the inclusion, excluding hidden faces.
    if(V.dot(p,lit.n.slice(j,j+3))>=0)continue;
    const x=V.dot(p,right),y=V.dot(p,up);
    axis.push((y-1.26*x)/Math.hypot(1,1.26));travel.push(x/V.dot(p,forward));
   }
   const uv=lit.uv.filter(Number.isFinite);
   return {same,count:axis.length,left:Math.min(...travel),right:Math.max(...travel),
    err:Math.max(Math.abs(Math.min(...axis)+.00046),Math.abs(Math.max(...axis)-.00046)),
    glint:Math.max(...lit.e),low:Math.max(...dim.e),uvMin:Math.min(...uv),uvMax:Math.max(...uv),
    front:meshContact(lit,eye,forward).distance};
  });
 })()`);
 assert.equal(rows.length,96);
 for(const [i,r] of rows.entries()){
  assert.ok(r.same&&r.glint>.25&&r.low<=.1,'geometry holds as the lamp dims at detent '+i);
  assert.ok(r.count>12&&r.err<1e-8&&r.left<-.035&&r.right>.035,'edge covers the front at detent '+i);
  assert.ok(r.uvMin>0&&r.uvMax<.5,'mineral atlas bounds at detent '+i);
 }
 const depths=rows.map(r=>r.front);
 assert.ok(Math.max(...depths)-Math.min(...depths)>.003,'different exterior faces cross the fixed sightline');
});

test('all three rubber shoes meet the rotating facets within the gasket travel',()=>{
 const {run}=game();
 const gaps=run(`(()=>{
  const stage=Landmarks.beckfordStage();
  return beckfordJawFaces.flatMap(i=>{
   const {seat,normal}=beckfordJawSeat(i);
   const from=V.sub(seat,V.mul(normal,.006));
   const gasket=meshContact(stage,from,normal).distance-.006;
   return [-.5,0,.5].map(turn=>{
    const axis=V.mul(normal,-1),origin=V.add(seat,V.mul(normal,.006));
    const stone=Landmarks.beckfordStone(0,true);
    const hit=orientedMeshContact(stone,[0,0,0],V.basis(turn*2*Math.PI/beckfordStoneStops),1,origin,axis);
    return gasket+hit.distance-.006;
   });
  });
 })()`);
 assert.equal(gaps.length,9);
 for(const gap of gaps)assert.ok(gap<=0&&gap>-.0015,'shoe compression in mm '+(-1000*gap));
});
