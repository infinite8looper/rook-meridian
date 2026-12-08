import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the launch projects a solid, water-clipped hull when viewed broadside and on its turn',()=>{
 const {run}=game();
 for(const t of [6,34,95]){
  const [bounds,covered,submerged,repeat]=run(`(()=>{
   const w={survey:portWaterSurveys.industrial,phase:0,wake:null},mesh=copperfieldLaunchMesh();
   const view=warehouseProjection(mesh,warehouseLaunchPose(${t},w),warehousePhotoScale);
   const b=warehouseFrameBounds(view),r=warehouseRaster(view,mesh,b,null);
   const again=warehouseRaster(view,mesh,b,null);
   const submerged=warehouseRaster(view,{faces:mesh.faces.filter(f=>f.ids.every(i=>view[i][3]<0))},b,null);
   return [b,r.depth.filter(Number.isFinite).length,submerged.depth.some(Number.isFinite),r.depth.every((z,i)=>z===again.depth[i])];
  })()`);
  assert.ok(bounds.width>10&&bounds.height>10&&covered>100);
  assert.equal(submerged,false);assert.equal(repeat,true);
 }
});
test('the warehouse launch emits a localized, repeatable wash after turning',()=>{
 const {run}=game();
 const result=run(`(()=>{
  const w={x:0,y:145,width:1040,height:150,sx:1,sy:1},width=520,height=150;
  const wake=w.wake={width,height,data:new Uint8Array(2*width*height).fill(128),elevation:new Float32Array(width*height)};
  function step(time){wake.data.fill(128);wake.elevation.fill(0);addWarehouseWash(w,time);return [...wake.data]}
  const at=step(34),old=warehouseWakeBank(copperfieldLaunchTrack(30),1,4);
  const samples=[];
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   const i=(Math.floor(old[1]-145)+dy)*width+Math.floor(old[0]/2)+dx;
   samples.push(wake.elevation[i]);
  }
  const later=step(37),again=step(34);
  return [Math.max(...samples),at.filter(n=>n!==128).length,at.some((v,i)=>v!==later[i]),at.every((v,i)=>v===again[i])];
 })()`);
 assert.ok(result[0]>.005&&result[1]>10&&result[1]<1000);
 assert.ok(result[2]&&result[3]);
});
