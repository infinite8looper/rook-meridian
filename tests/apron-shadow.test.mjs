import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('two deck triangles share a seam, clip to the receiver and ignore a vertex behind the eye',()=>{
 const {run}=game();
 run(`const mask=new Uint8ClampedArray(4*4*4),xy=[-1,1,3,1,3,5,-1,5,NaN,0];
 const triangle=(...args)=>apronShadowTriangle(mask,4,4,xy,...args);
 triangle(4,2,0);triangle(0,4,6);triangle(8,0,2);`);
 assert.deepEqual([...run('mask.filter((v,i)=>i%4===3)')],[
  0,0,0,0,
  255,255,255,0,
  255,255,255,0,
  255,255,255,0
 ]);
});

test('the low Ember sun sends a rising ship shadow out of view without flooding the apron',()=>{
 const {run}=game();
 run(`const plate={plan:{frame:'surface',frameScale:1,frameX:.5,mirror:false,face:.42,berthNumber:1},
  surfaceLights:emberRestApronLights};
 const layout=parkedLayout(plate,1.6),{floor,direction,envelope}=layout;
 const light=apronLightAt(plate,floor),sockets=parkedGearSockets(shipMesh(ship().model));
 const layers=[],noop=()=>{},receiver=document.createElement('canvas');
 const shadowPen=new Proxy({createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
  putImageData:({data,width})=>{
   let area=0,sumX=0;
   for(let i=3;i<data.length;i+=4)if(data[i]){area++;sumX+=(i>>2)%width}
   layers.push({area,center:sumX/area});
  },createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
 document.createElement=()=>({getContext:()=>shadowPen});receiver.getContext=()=>shadowPen;
 const eye={canvas:receiver,cam:layout.cam,lens:[1.6*Math.tan(.42),Math.tan(.42)],project:SpaceRenderer.prototype.project};
 const shot=(height,slide)=>{
  layers.length=0;
  const stairPos=mountToWorld(V.add(envelope.steps.at,[slide,0,0]),floor,direction,1);
  drawHangarShadow(receiver,eye,layout,sockets,light,{body:V.add(floor,[0,envelope.clearance+height,0]),heading:direction,stairPos});
  return layers.slice();
 };`);
 const [ground,hull]=run('shot(0,0)');
 assert.ok(ground.area>0&&hull.area>0);
 const [moved]=run('shot(20,2)');
 assert.ok(moved.area>0&&Math.abs(ground.center-moved.center)>1);
 assert.equal(run('layers.length'),1);
 for(const height of [1,3,5,7,9,11,13,15]){
  const [fixed,air]=run('shot('+height+',0)');
  assert.equal(fixed.area,ground.area);
  assert.ok(air.area<=hull.area*2,'unexpected shadow expansion at '+height);
 }
});
