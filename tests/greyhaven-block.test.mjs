import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('Block 14 has a single district mesh, with connected valve, pressure gauge and frost jacket',()=>{
 const run=game(),m=run("const block=Landmarks.greyhavenBlock('body');block");
 assert.equal(run("Landmarks.greyhavenBlock('body')"),m);
 assert.equal(m.surfaceAtlas,'paper/greyhaven-block');
 assert.ok(m.canvasAssembly&&m.canvasDepth&&m.closedSolids);
 assert.equal(m.n.length,m.p.length);
 assert.equal(m.c.length,m.p.length);
 assert.equal(m.e.length*3,m.p.length);
 assert.equal(m.uv.length,m.e.length*2);
 for(const v of [m.p,m.n,m.c,m.e])assert.ok(v.every(Number.isFinite));
 assert.ok(m.uv.every(u=>u===-1||u>=0&&u<=1));
 for(let i=0;i<m.n.length;i+=3)assert.ok(Math.abs(Math.hypot(m.n[i],m.n[i+1],m.n[i+2])-1)<1e-6);
 // The top of the handwheel, its spindle and flanking pipe sections all
 // stay in the same place in both shots. The dial rises above the wheel.
 run('const topAt=x=>9-meshContact(block,[x,9,-30],[0,-1,0])?.distance');
 for(const x of [-20,-20.666,-19.334])assert.ok(Math.abs(run('topAt('+x+')')-7.51)<.021);
 assert.ok(run('topAt(-18.02)')>7.93);
 for(let x=-31.7;x<-15.1;x+=.24)assert.ok(run('topAt('+x+')')>=6.81);
});

test('the circuits go dark in sequence while the same three terraces remain in both renderers',()=>{
 const run=game();
 run(`function districtFrame(gl,t,shot){
  const meshes=[],smoke=[],lamps=[];
  const r={gl,canvasBody:'prior',mesh(key,get,p,s,b,m){meshes.push({key,geo:get(),owner:r.canvasBody,mode:m})},
   glow(q){lamps.push(q)},card(path,q){smoke.push(q)}};
  drawGreyhavenBlock(r,t,shot);
  return {meshes,smoke,lamps,restored:r.canvasBody};
 }`);
 for(const gl of [true,false]){
  const [start,half,end,cut]=[[.3,0],[2.4,0],[3.7,0],[0,1]].map(([t,i])=>run('districtFrame('+[gl,t,i]+')'));
  const panes=f=>f.meshes[1].geo;
  for(const f of [start,half,end,cut]){
   assert.equal(f.restored,'prior');
   assert.equal(f.meshes.length,2);
   assert.equal(f.meshes[0].owner,f.meshes[1].owner);
   assert.equal(f.meshes[0].mode,gl?0:8);
   assert.equal(f.meshes[0].geo,start.meshes[0].geo);
   assert.equal(panes(f).p.length,3*8*6*18);
   assert.deepEqual(panes(f).p,panes(start).p);
  }
  assert.equal(panes(end),panes(cut));
  const lit=f=>panes(f).e.filter(v=>v>0).length/6;
  assert.ok(lit(start)>lit(half)&&lit(half)>lit(end)&&lit(end)>0);
  assert.ok(panes(end).e.every((v,i)=>v<=panes(half).e[i]&&panes(half).e[i]<=panes(start).e[i]));
  assert.ok(start.smoke.length>0&&start.smoke.every(q=>q[1]>=33&&q[0]>125));
  assert.notDeepEqual(start.smoke,end.smoke);
  assert.deepEqual(start.lamps,end.lamps);
 }
});
