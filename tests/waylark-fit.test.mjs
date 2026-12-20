import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';
import {objects,pack,views,compare,bowSheet} from '../scripts/play/airframe-review.mjs';
import {studyAssets} from '../scripts/play/hearth-study-assets.mjs';
import {raster} from '../scripts/play/model-fit-raster.mjs';

test('the starter pressure shell, plates and independent running gear follow the registered airframe',()=>{
 const run=game(),m=objects(run).waylark;
 assert.equal(m.surfaceAtlas,'art/waylark-airframe.webp');
 assert.equal(m.exhaust.length,2);
 assert.equal(m.runningLights.length,2);
 assert.equal(m.maneuverPorts.length,4);
 assert.equal(m.hardpoints.length,3);
 assert.ok(m.p.length/9<18000);
 assert.equal(pack(m).length,m.e.length*48);
 const cover=new Uint8Array(m.p.length/9);
 for(const ranges of Object.values(m.layers))for(const [a,b] of ranges){
  for(let i=a;i<b;i++)cover[i]++;
 }
 assert.ok(cover.every(n=>n===1));
 for(let i=0;i<m.uv.length;i+=6){
  const textured=m.uv[i]>=0;
  for(let k=i;k<i+6;k++)assert.ok(textured?m.uv[k]>=0&&m.uv[k]<=1:m.uv[k]===-1);
 }
 const x=m.exhaust[0].x;
 assert.ok(Math.abs(x+.572)<1e-5&&x===-m.exhaust[1].x);
 assert.ok(run(`(()=>{
  const mesh=Models.ship(0);
  return mesh.exhaust.every(({x,y,z,r})=>{
   const throat=meshContact(mesh,[x,y,z-.2],[0,0,1],.7);
   const rim=meshContact(mesh,[x+r*1.68,y,z-.2],[0,0,1],.7);
   return throat&&rim&&throat.distance>rim.distance+.1;
  })
 })()`));
});
test('rotating the airframe preserves shape with the atlas off and supports isolated layers',()=>{
 const {waylark:m}=objects();
 const camera={width:384,height:320,pitch:20,yaw:33,scale:74};
 const a=raster(m,null,camera),b=raster(m,null,camera,'Canopy');
 const all=a.ids.filter(i=>i!==-1).length,glass=b.ids.filter(i=>i!==-1).length;
 assert.ok(glass>200&&glass<all/6);
 assert.ok(a.ids.every((i,j)=>i<0||Number.isFinite(a.depth[j])));
 assert.deepEqual(a.ids,raster(m,null,camera,null,false).ids);
});
test('the fitted views stay aligned and the sheet background does not stain the model',
 {skip:!process.env.ROOK_FIT_ART},()=>{
 const {decode}=studyAssets('.',{fromSource:true});
 const {waylark:m}=objects(),atlas=decode(m.surfaceAtlas)[0];
 for(let j=0;j<m.uv.length;j+=2){
  if(m.uv[j]===-1)continue;
  const x=Math.round(m.uv[j]*atlas.w),y=Math.round(m.uv[j+1]*atlas.h),k=4*(x+atlas.w*y);
  const [r,g,b]=atlas.pixels.subarray(k,k+3);
  assert.ok(!(r>=82&&r<111&&g-r>9&&b-g>12),'blue backing at '+x+','+y);
 }
 const limits={Plan:.95,Keel:.95,Profile:.91,Chase:.89,Bank:.82,Bow:.73,Approach:.77};
 for(const c of views.waylark){
  const ref=c.study?bowSheet():c.source?decode(c.source)[0]:atlas;
  const {iou,rgb}=compare(m,c,ref,atlas);
  assert.ok(iou>=limits[c.name]&&rgb<60,c.name+' '+iou+' '+rgb);
 }
});
