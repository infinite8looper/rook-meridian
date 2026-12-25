// Offline reference fit, private game instance. Capture the service room
// without the outgoing cast so the standing model can share its depth test.
import {game} from '../game-vm.mjs';
import {studyAssets} from './hearth-study-assets.mjs';

export function serviceRoom(width,height){
 const run=game(),{decode}=studyAssets('.',{fromSource:true}),maps=new Map();
 function texture(name){
  if(!name?.startsWith('art/'))return null;
  if(!maps.has(name))maps.set(name,decode(name));
  return maps.get(name);
 }
 return run(`(width,height,texture)=>{
  p=newPilot('classic');spawnLocal();p.port='Greyhaven';
  p.mission={quillLine:tobinHomeLines.indexOf('shopClear')};
  Art.cache=()=>{};
  prepareTobinRoom();
  Object.assign(renderer,{canvas:{width,height,clientWidth:width,clientHeight:height},
   mesh:SpaceRenderer.prototype.mesh,project:SpaceRenderer.prototype.project,
   prepareMesh:SpaceRenderer.prototype.prepareMesh,
   begin(cam,horizon){this.cam=cam;this.sky=horizon;
    const lens=Math.tan(cam.fov/2);this.lens=[lens*width/height,lens];this.faces=[]},
   glow(){},finish(){}});
  let senet;
  arrivalActor=actor=>{if(actor.role==='senet')senet=actor;return null};
  const joints=new WeakMap(),blocks=new WeakMap();
  return age=>{
   p.mission.shopVisit={age,clock:age,walk:0,coat:0,rackSlide:0,penTravel:0,signature:0,doorCamera:1};
   Art.image=()=>null;
   renderTobinHome(0);
   Art.image=name=>name;
   const f=height/(2*renderer.lens[1]);
   const cam=renderer.cam;
   const r=Object.assign(Object.create(DeckRaster.prototype),{width,height,sx:f,sy:f,
    workLights:true,frame:{data:new Uint8ClampedArray(width*height*4)},
    depth:new Float32Array(width*height),joints,blocks,texture,
    vertices:Array.from({length:3},()=>new Float64Array(9))});
   const sky=texture(renderer.sky)[0],aspect=width/height,photo=sky.w/sky.h;
   const u=Math.min(1,aspect/photo)*(cam.surfaceZoom||1),v=u*photo/aspect;
   const left=(1-u)*cam.surfacePan,top=(1-v)*(cam.surfaceTilt??.54);
   const dest=new Uint32Array(r.frame.data.buffer);
   const plate=new Uint32Array(sky.pixels.buffer,sky.pixels.byteOffset,sky.w*sky.h);
   for(let y=0;y<height;y++){
    const row=Math.floor((top+(y+.5)*v/height)*sky.h)*sky.w;
    for(let x=0;x<width;x++)dest[y*width+x]=plate[row+Math.floor((left+(x+.5)*u/width)*sky.w)];
   }
   for(const draw of renderer.faces.sort((a,b)=>a.proj.z-b.proj.z))if(draw.obj)r.mesh(draw,cam);
   return {pixels:r.frame.data,depth:r.depth,cam,f,senet,count:renderer.faces.length};
  }
 }`)(width,height,texture);
}
