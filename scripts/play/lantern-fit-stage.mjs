// Fit in a disposable game. The live press, ice field and window share
// their camera and depth buffer with the three fitted actors.
import {arrange,lamp} from './lantern-fit-set.mjs';
import {game} from '../game-vm.mjs';
import {studyAssets} from './hearth-study-assets.mjs';

export function workshop(width,height,overrides={}){
 const run=game();
 run('const Math=globalThis.Math');
 const textures=new Map(),{decode}=studyAssets('.',{fromSource:true,overrides});
 function texture(file){
  if(!file?.startsWith('art/'))return null;
  if(!textures.has(file))textures.set(file,decode(file));
  return textures.get(file);
 }
 const {dress,taskLight,hardware,crib}=arrange(run);
 const draw=run(`(width,height,texture,dress,lamp,taskLight,hardware,crib)=>{
  p=newPilot('classic');p.system='Magellan';spawnLocal();p.port='Mactan Base';
  p.mission={seatPress:{clock:2,age:2,line:1}};
  outlawRoom=()=>'lantern';lanternWorkshopVisit={speaker:'',spoken:''};
  let fit,shopPoints;
  Object.assign(renderer,{canvas:{width,height,clientWidth:width,clientHeight:height},
   project:SpaceRenderer.prototype.project,prepareMesh:SpaceRenderer.prototype.prepareMesh,
   begin(cam,sky){
    if(fit)Object.assign(cam,lookAt(fit.eye,fit.aim,fit.fov),{closeupDetail:true,workLamps:[[...lamp,.92],[-.08,1.27,.83,.59],cam.workLamps[1]]});
    this.sky=sky;this.cam=cam;this.faces=[];
    const lens=Math.tan(cam.fov/2);this.lens=[lens*width/height,lens];
   },
   mesh(key,build,pos,scale=1,basis=V.basis(),...rest){
    if(fit&&key==='Lantern repair press shop'){
     const shop=dress(build());shopPoints=shop.p;key+=' fitted';build=()=>shop;
    }
    if(fit&&key==='Lantern instrument faces'){
     const dial=build(),p=dial.p.slice();
     for(let j=0;j<p.length;j+=3)if(Math.abs(p[j]+.52)<.056&&Math.abs(p[j+2]-.3034)<.007){
      p[j]+=.136;p[j+1]-=.031;
     }
     key+=' fitted';build=()=>({...dial,p});
    }
    if(fit&&key==='Lantern runner indicator')pos=V.add(pos,[.136,-.031,0]);
    if(fit&&key==='Lantern gauge feeler'){
     const end=V.add(pos,V.mul(basis[1],scale[1]));
     pos=V.add(pos,[.136,0,0]);
     const y=V.unit(V.sub(end,pos)),x=V.unit(V.cross(y,[0,1,0]));
     basis=[x,y,V.cross(x,y)];scale=[1,V.len(V.sub(end,pos)),1];
    }
    if(fit&&key==='Lantern wiping cloth')pos=[.48,0,0];
    if(fit&&key==='Lantern socket wrench')basis=V.basis(fit.lever);
    if(fit&&key==='Lantern portable crew seat'){scale=[.84,.62,.70];basis=V.basis(-.36);pos=[.091,.828,.137];}
    SpaceRenderer.prototype.mesh.call(this,key,build,pos,scale,basis,...rest);
   },
   finish(){},glow(){}
  });
  const native=arrivalActor;
  arrivalActor=(a,t)=>{
   if(!fit||a.role==='lookout')return native(a,t);
   if(a.role==='mair')return;
   fit.pose(a);
   a.eye=renderer.cam.eye;
   return motorCast.draw(a,t,renderer);
  };
  return settings=>{
   fit=settings;
   Art.image=()=>null;
   renderLanternWorkshop(0);
   if(fit)renderer.mesh('Lantern articulated lamp',taskLight,lamp,1,V.basis(0,.164,-.129),27);
   if(fit){
    renderer.mesh('Seat adjusters',hardware,[.091,.828,.137],[.84,.62,.70],V.basis(-.36),27);
    renderer.mesh('Stretcher and tool crib',crib,[0,0,0],1,V.basis(),27);
   }
   const {cam,faces,sky,lens}=renderer,f=height/(2*lens[1]);
   if(fit?.probe)return {cam,f,count:faces.length,shopPoints};
   if(fit)fit.light(cam,faces);
   Art.image=file=>file;
   const pixels=new Uint8ClampedArray(width*height*4),depth=new Float32Array(width*height);
   const raster=Object.assign(Object.create(DeckRaster.prototype),{width,height,sx:f,sy:f,
    frame:{data:pixels},depth,workLights:true,texture,joints:new WeakMap(),blocks:new WeakMap(),
    vertices:Array.from({length:3},()=>new Float64Array(9))});
   const photo=texture(sky)[0],dest=new Uint32Array(pixels.buffer);
   const plate=new Uint32Array(photo.pixels.buffer,photo.pixels.byteOffset,photo.w*photo.h);
   const u=Math.min(1,width/height*photo.h/photo.w),v=u*photo.w/photo.h*height/width;
   for(let y=0;y<height;y++){
    const row=Math.floor(((1-v)*.5+(y+.5)*v/height)*photo.h)*photo.w;
    for(let x=0;x<width;x++)dest[y*width+x]=plate[row+Math.floor(((1-u)*.5+(x+.5)*u/width)*photo.w)];
   }
   for(const face of faces.sort((a,b)=>a.proj.z-b.proj.z))if(face.obj)raster.mesh(face,cam);
   if(fit)fit.hair(cam,raster);
   return {cam,pixels,depth,f,count:faces.length,shopPoints};
  }
 }`)(width,height,texture,dress,lamp,taskLight,hardware,crib);
 return {draw,run};
}
