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

test('a shore lead pays out by length and reaches the same socket as the parked connection',()=>{
 const {run}=game();
 run(`const deck=parkedLayout({plan:{frame:'surface',frameScale:1,frameX:.5,mirror:false,face:.42,berthNumber:1}},1.6);
 const cord=apronPowerLead(deck.service,parkedGearSockets(shipMesh(ship().model)),deck.direction);
 const lengthOf=path=>path.slice(1).reduce((sum,end,i)=>sum+dist(path[i],end),0);`);
 assert.equal(run('apronCablePath(cord,0).length'),0);
 assert.ok(run('apronCablePath(cord,1)===cord'));
 assert.ok(run(`Array.from({length:99},(_,i)=>(i+1)/100).every(paid=>{
  const path=apronCablePath(cord,paid);
  return dist(path[0],cord[0])<1e-8&&Math.abs(dist(path.at(-2),path.at(-1))-.095)<1e-8&&
   Math.abs(lengthOf(path)-(.095+(lengthOf(cord)-.095)*paid))<1e-8&&path.every(q=>q[1]>=.029);
 })`));
});

test('the boarding stair rolls both ways with the same tyre travel as the deck displacement',()=>{
 const {run}=game();
 assert.ok(run(`(()=>{
  const steps=boardingSteps(Models.ship(0),1.45,1);
  const origin=[5,0,2],dir=V.basis(.92),marks=[];
  const r={mesh(key,mesh,pos,size,basis){if(mesh===steps.mesh.treadMark)marks.push({pos,basis})}};
  for(const sign of [-1,1]){
   const travel=sign*Math.PI*.079/2;
   drawBoardingSteps(r,steps,origin,dir,travel);
   if(marks.length!==4)return false;
   for(const {pos,basis} of marks){
    if(Math.abs(pos[1]-.079)>1e-6||dist(basis[0],[0,-sign,0])>1e-6)return false;
   }
   marks.length=0;
  }
  return true;
 })()`));
});
