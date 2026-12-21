// A private game VM for each review. The review calls the same cast, placement,
// camera, rig and mesh functions as the visit. No save or browser required.
import {game} from '../game-vm.mjs';
import {studyAssets} from './hearth-study-assets.mjs';

export function apronStage({width=1672,height=941,adjust,camera,pose,draw=true}={}){
 const run=game(),assets=studyAssets('.',{fromSource:true}),textures=new Map();
 const texture=file=>{
  if(!file?.startsWith('art/'))return null;
  if(!textures.has(file))textures.set(file,assets.decode(file));
  return textures.get(file);
 };
 const render=run(`(width,height,texture,draw,adjust,camera,pose)=>{
  p=newPilot('classic');spawnLocal();
  const joints=new WeakMap(),blocks=new WeakMap(),meshes=[],actors=[];
  let role;
  const actor=arrivalActor;
  arrivalActor=(a,t)=>{
   role=a.role;
   if(pose)pose(a);
   const result=actor(a,t);
   actors.push({role,pos:a.pos,yaw:a.yaw,aim:result});
   role=null;
   return result;
  };
  Object.assign(renderer,{canvas:{width,height},project:SpaceRenderer.prototype.project,
   prepareMesh:SpaceRenderer.prototype.prepareMesh,
   begin(cam,horizon){
    if(camera)camera(cam);
    this.cam=cam;this.sky=horizon;this.faces=[];
    const lens=Math.tan(cam.fov/2);
    this.lens=[lens*width/height,lens];
   },
   mesh(key,build,pos,scale=1,basis=V.basis(),...rest){
    const who=role||(key==='arrival head patient'?'patient':null);
    const entry={role:who,key,build,pos,scale,basis,rest};
    if(who||key==='Hearth ambulance trolley'||key==='Hearth rescue blankets')meshes.push(entry);
    if(adjust)adjust(entry,this.cam);
    if(entry.dynamic)this.cache.delete(key);
    if(draw&&!entry.skip)SpaceRenderer.prototype.mesh.call(this,key,entry.build,entry.pos,entry.scale,entry.basis,...entry.rest);
   }
  });
  return t=>{
   meshes.length=actors.length=0;
   Art.image=()=>null;
   renderHearthArrival(t);
   const cam=renderer.cam;
   const scene={cam,actors:[...actors],meshes:[...meshes],cart:hearthStretcherPose(t)};
   if(!draw)return scene;
   Art.image=x=>x;
   const f=height/(2*renderer.lens[1]);
   const r=Object.assign(Object.create(DeckRaster.prototype),{width,height,sx:f,sy:f,
    workLights:true,frame:{data:new Uint8ClampedArray(width*height*4)},
    depth:new Float32Array(width*height),joints,blocks,texture,
    vertices:Array.from({length:3},()=>new Float64Array(9))});
   // Sample the same capital horizon crop used for the still handover.
   const sky=texture(renderer.sky)[0],aspect=width/height,photo=sky.w/sky.h;
   const u=Math.min(1,aspect/photo)*(cam.surfaceZoom||1),v=u*photo/aspect;
   const left=(1-u)*cam.surfacePan,top=(1-v)*(cam.surfaceTilt??.54);
   const dest=new Uint32Array(r.frame.data.buffer);
   const plate=new Uint32Array(sky.pixels.buffer,sky.pixels.byteOffset,sky.w*sky.h);
   for(let y=0;y<height;y++){
    const row=Math.floor((top+(y+.5)*v/height)*sky.h)*sky.w;
    for(let x=0;x<width;x++)dest[y*width+x]=plate[row+Math.floor((left+(x+.5)*u/width)*sky.w)];
   }
   for(const face of renderer.faces.sort((a,b)=>a.proj.z-b.proj.z))if(face.obj)r.mesh(face,cam);
   return {...scene,pixels:r.frame.data,width,height};
  };
 }`)(width,height,texture,draw,adjust,camera,pose);
 return {run,render};
}
