import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the travelling wall keeps its curve, speed, texture phase and particle births across the map change',()=>{
 const {run}=game();
 run(`const tunnelAt=(phase,seed=173)=>holeTunnelFrame({phase,tunnelSeed:seed});
  const tunnelPose=f=>JSON.stringify([f.far,holeTunnelWall(f,holeTunnelWalls[1]),holeTunnelStreaks(f)]);
  const boundary=tunnelAt(7),original=tunnelPose(boundary);
  const other=tunnelPose(tunnelAt(7,198));`);
 assert.notEqual(run('original'),run('other'));
 assert.equal(run('tunnelPose(tunnelAt(7))'),run('original'));
 assert.equal(run('tunnelAt(0).t'),0);
 assert.ok(run('Math.abs(tunnelAt(5).t-.2075)<1e-10 && Math.abs(tunnelAt(7).t-.3675)<1e-10'));
 assert.ok(run('Math.abs(tunnelAt(7.0001).far.x-boundary.far.x)<.1'));
 assert.ok(run(`holeTunnelWalls.every(layer=>{
   const rings=holeTunnelWall(boundary,layer),data=holeWallVertices(rings);
   return rings.at(-1).r<1e-9&&rings[0].r>40&&rings.every((r,i)=>!i||r.z>rings[i-1].z)&&data.every(Number.isFinite);
  })`));
 assert.ok(run(`const outer=holeTunnelWall(tunnelAt(3),holeTunnelWalls[0])[0],inner=holeTunnelWall(tunnelAt(3),holeTunnelWalls[1])[0];
  outer.u>.29 && inner.u<0 && Math.abs(outer.r/inner.r-1.5)<1e-9`));
 assert.ok(run(`const initial=holeTunnelStreaks(tunnelAt(0)),cruising=holeTunnelStreaks(tunnelAt(8));
  initial.length===20&&initial.every(s=>s.width===0)&&cruising.some(s=>s.layer===0&&s.width>0)&&cruising.some(s=>s.layer===1&&s.width>0)`));
});
