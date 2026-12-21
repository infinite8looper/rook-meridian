// Isolated Chapter 1 VM. This is the same model, shot and embedded clock
// used by the trolley preview, with no shared pilot or save storage.
import {game} from '../game-vm.mjs';
import {studyAssets} from './hearth-study-assets.mjs';
export function slateStage({width=1672,height=941,draw=true,modifier}={}){
 const run=game(),textures=new Map(),assets=studyAssets('.',{fromSource:true});
 const texture=file=>{
  if(!file?.startsWith('art/'))return null;
  if(!textures.has(file))textures.set(file,assets.decode(file));
  return textures.get(file);
 };
 const render=run(`(width,height,draw,mod,texture)=>{
  p=newPilot('classic');
  const chapter=1,def=ClassicStory[chapter],step=def.steps.findIndex(s=>s.ashbyHandoff),system=def.steps[step].system||def.system;
  Object.assign(p,{chapter,system,port:null,ashbyQuestion:'windows',ashbyClearance:true,rank:22,
   ship:U.ships.findIndex(h=>h.model===45),mission:{source:'story',index:chapter,step,n:0,system,ashbyRevision:9,prisoner:true,wardRelieved:true}});
  startHomebound();homeboundState().laneMarked=true;
  spawnLocal();enterFlight();
  const port=receivingShip();
  if(!port)throw Error('Missing receiving ship');
  dockAt(port);
  if(!cinema||!p.mission.transferDeck)throw Error('Slate handoff not active');
  const joints=new WeakMap(),blocks=new WeakMap(),cast=[],meshes=[];
  let role;
  const person=renderDeckCrew;
  renderDeckCrew=(actor,cart,walk,t,check)=>{
   role=actor.role;
   cast.push(role);
   mod?.pose?.(actor,cart,walk,t,check);
   person(actor,cart,walk,t,check);
   role=null;
  };
  Object.assign(renderer,{canvas:{width,height},project:SpaceRenderer.prototype.project,
   prepareMesh:SpaceRenderer.prototype.prepareMesh,
   begin(cam,sky){
    mod?.camera?.(cam);
    this.cam=cam;this.sky=sky;this.faces=[];
    const lens=Math.tan(cam.fov/2);this.lens=[lens*width/height,lens];
   },
   mesh(key,build,pos,scale=1,basis=V.basis(),...rest){
    const entry={role,key,build,pos,scale,basis,rest};
    meshes.push(entry);
    mod?.adjust?.(entry);
    if(entry.dynamic)this.cache.delete(key);
    if(draw&&!entry.skip)SpaceRenderer.prototype.mesh.call(this,key,entry.build,entry.pos,entry.scale,entry.basis,...entry.rest);
   }
  });
  return t=>{
   cinema.deckAge=t;meshes.length=cast.length=0;Art.image=()=>null;
   renderCustodyDeck();
   const cam=renderer.cam,cart=custodyDeckPose(t);
   const scene={t,width,height,cart,cam,cast:[...cast],meshes:[...meshes]};
   if(!draw)return scene;
   Art.image=x=>x;
   const f=height/(2*renderer.lens[1]);
   const r=Object.assign(Object.create(DeckRaster.prototype),{width,height,sx:f,sy:f,
    workLights:true,frame:{data:new Uint8ClampedArray(width*height*4)},
    depth:new Float32Array(width*height),joints,blocks,texture,
    vertices:Array.from({length:3},()=>new Float64Array(9))});
   new Uint32Array(r.frame.data.buffer).fill(0xff917d67);
   for(const face of renderer.faces.sort((a,b)=>a.proj.z-b.proj.z))if(face.obj)r.mesh(face,cam);
   return {...scene,pixels:r.frame.data,depth:r.depth};
  };
 }`)(width,height,draw,modifier,texture);
 return {render,run};
}
