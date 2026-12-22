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
   const uv=lit.uv.filter((n,i)=>n>=0&&i%2===0);
   if(lit.surfaceAtlas!=='art/kez-survey-pair.webp'||!lit.uv.every((v,i)=>v===dim.uv[i]&&(v===-1||(v>0&&v<1))))throw Error('Invalid survey UV');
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
  assert.ok(r.uvMin>.5&&r.uvMax<1,'mineral atlas bounds at detent '+i);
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

test('Kez’s notebook sample is a closed solid with a notch above the gold line',()=>{
 const {run}=game();
 run(`const mineral=Landmarks.kezStone(),planes=new Map(),edges=new Map();
 const entry=notebookModel({type:'artifact',id:'kez-stone'},null);
 for(let i=0;i<mineral.p.length;i+=9){
  const a=[0,3,6].map(k=>mineral.p.slice(i+k,i+k+3));
  const normal=V.unit(V.cross(V.sub(a[1],a[0]),V.sub(a[2],a[0])));
  for(let k=0;k<3;k++){
   if(!(V.dot(normal,mineral.n.slice(i+3*k,i+3*k+3))>.99999))throw Error('bad cleavage normal');
   const u=a[k].join(),v=a[(k+1)%3].join();
   const key=u+'|'+v;
   edges.set(key,(edges.get(key)||0)+1);
   const [x,y,z]=a[k];if(z<.009)continue;
   const row=Math.round(441-y/kezGrain);
   planes.set(row,Math.max(planes.get(row)||0,Math.round(1324-x/kezGrain)));
  }
 }`);
 assert.ok(run('entry.mesh===mineral&&entry.mode===44&&entry.depthTest'));
 assert.ok(run("[...edges].every(([edge,count])=>count===1&&edges.get(edge.split('|').reverse().join('|'))===1)"));
 assert.ok(run('planes.get(296)+30<planes.get(256)&&planes.get(296)+40<planes.get(366)'));
});
