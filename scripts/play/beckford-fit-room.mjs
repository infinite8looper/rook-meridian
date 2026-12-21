// Chapter 4. Use an isolated gameplay instance for each study.
import {game} from '../game-vm.mjs';
import {studyAssets} from './hearth-study-assets.mjs';
import {resolveHair} from './motor-fibres.mjs';

export function laboratory(overrides={}){
 const run=game(),maps=new Map(),assets=studyAssets('.',{fromSource:true,overrides});
 const texture=id=>{
  if(!id?.startsWith('art/'))return null;
  if(!maps.has(id))maps.set(id,assets.decode(id));
  return maps.get(id);
 };
 const scene=run(`(texture)=>{
  p=newPilot('classic');spawnLocal();p.system='New York';p.port='Beckford Research Station';
  const index=allStory().findIndex(d=>d.steps.some(x=>x.labMeeting));
  p.mission={source:'story',index,step:allStory()[index].steps.findIndex(s=>s.labMeeting)};
  if(!atBeckford())throw Error('Select the Beckford laboratory');
  const i=beckfordTalk.door.length+1,[speaker,line]=beckfordLines()[i];
  beckfordVisit={i,speaker,line,age:0,clock:0};
  const cast=[],joints=new WeakMap(),blocks=new WeakMap();
  Art.cache=()=>{};arrivalActor=a=>cast.push(a);
  const r=renderer;
  Object.assign(r,{mesh:SpaceRenderer.prototype.mesh,project:SpaceRenderer.prototype.project,
    prepareMesh:SpaceRenderer.prototype.prepareMesh,finish(){},glow(){}});
  return (view,width,height,edit,actors)=>{
   cast.length=0;
   r.canvas={width,height,clientWidth:width,clientHeight:height};
   r.begin=(original,horizon)=>{
    r.sky=horizon;r.faces=[];
    const lens=view?lookAt(view.eye,view.at,view.fov):original;
    r.cam={...original,...lens,closeupDetail:true};
    r.lens=[Math.tan(lens.fov/2)*width/height,Math.tan(lens.fov/2)];
   };
   Art.image=()=>null;
   renderBeckfordLab(0);
   const cam=r.cam;
   if(edit)edit(r);
   const room={cast,camera:cam,lamps:cam.workLamps,station:p.port,speaker,line,number:allStory()[index].number};
   if(actors)actors(room,r);
   Art.image=name=>name;
   const f=height/(2*r.lens[1]);
   const raster=Object.assign(Object.create(DeckRaster.prototype),{width,height,sx:f,sy:f,workLights:true,
    frame:{data:new Uint8ClampedArray(width*height*4)},depth:new Float32Array(width*height),
    joints,blocks,texture,vertices:Array.from({length:3},()=>new Float64Array(9))});
   const sky=texture(r.sky)[0],aspect=width/height,photo=sky.w/sky.h;
   const dest=new Uint32Array(raster.frame.data.buffer);
   const plate=new Uint32Array(sky.pixels.buffer,sky.pixels.byteOffset,sky.w*sky.h);
   const u=Math.min(1,aspect/photo),v=u*photo/aspect;
   for(let y=0;y<height;y++){
    const row=Math.floor(((1-v)*.5+(y+.5)*v/height)*sky.h)*sky.w;
    for(let x=0;x<width;x++)dest[y*width+x]=plate[row+Math.floor(((1-u)*.5+(x+.5)*u/width)*sky.w)];
   }
   const strands=[];
   for(const draw of r.faces.sort((a,b)=>a.proj.z-b.proj.z)){
    if(draw.fibres)strands.push(draw);
    else if(draw.specimen){
     const before=raster.depth.slice();
     raster.mesh(draw,cam);
     for(let i=0;i<before.length;i++)if(before[i]===raster.depth[i])before[i]=0;
     else before[i]=raster.depth[i];
     raster.mineral=before;
    }else if(draw.obj)raster.mesh(draw,cam);
   }
   return {room,raster,strands,f,draws:r.faces.length};
  }
 }`)(texture);
 function frame(...args){
  const state=scene(...args);
  for(const draw of state.strands)resolveHair(draw,state.room.camera,state.raster,state.raster.width/1672);
  return state;
 }
 return {run,frame};
}
