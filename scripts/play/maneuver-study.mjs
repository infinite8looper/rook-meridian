// Exercise the production pilot, input, exhaust and equipment draw paths.
// A fixed chase camera and dark neutral surround isolate the nozzle edges.
import {game} from './seed-chapter.mjs';
import {studyAssets} from './hearth-study-assets.mjs';
import {mkdirSync,writeFileSync,copyFileSync,readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const [folder,...flags]=process.argv.slice(2);
const movie=flags.includes('--movie'),oblique=flags.includes('--oblique');
if(!folder)throw Error('Supply a fresh local capture directory');
mkdirSync(folder,{recursive:true});
const {run}=game(),assets=studyAssets('.',{fromSource:true}),cache=new Map();
const w=1280,h=800;
const render=run(`(texture,width,height,oblique)=>{
 const r=renderer;
 Object.assign(r,{gl:null,canvas:{width,height},mesh:SpaceRenderer.prototype.mesh,
  project:SpaceRenderer.prototype.project,prepareMesh:SpaceRenderer.prototype.prepareMesh,
  glow(){},beam(){},cache:new Map(),jets:[]});
 const f=height/(2*Math.tan(.74/2));
 const surface=Object.assign(Object.create(DeckRaster.prototype),{width,height,sx:f,sy:f,
   frame:{data:new Uint8ClampedArray(width*height*4)},depth:new Float32Array(width*height),
   joints:new WeakMap(),blocks:new WeakMap(),texture,vertices:Array.from({length:3},()=>new Float64Array(9))});
 world=[];flight.vel=[0,0,0];flight.throttle=0;flight.engineKill=true;
 flight.pos=[0,0,0];flight.direction=V.basis();flight.yaw=flight.pitch=flight.roll=0;
 const hull=shipMesh(ship().model);
 if(!hull.maneuverPorts)throw Error('Expected a hull with lateral thrusters');
 return (frame,draw)=>{
  if(frame===6)keys.add('KeyD');
  if(frame===24)keys.delete('KeyD');
  worldClock=frame/60;
  updateFlight(1/60);
  r.cam=lookAt(V.add(flight.pos,oblique?[6,4,-12]:[0,11,-7]),flight.pos,.74);
  r.lens=[width/(2*f),height/(2*f)];
  r.faces=[];r.jets=[];
  Art.image=()=>null;
  drawPilotHull(r);
  Art.image=x=>x;
  const pixels=surface.frame.data;
  if(draw){
   surface.depth.fill(0);
   new Uint32Array(pixels.buffer).fill(0xff1e130b);
   for(const d of r.faces)if(d.obj)surface.mesh(d,r.cam);
  }
  const jets=[],ports=hull.maneuverPorts.map(port=>r.project(mountToWorld(port.pos,flight.pos,flight.direction,pilotHullScale)));
  for(const {jet} of r.faces)if(jet){
   let energy=0;
   visitDrivePackets(jet,(point,axis,radius,half,tint,alpha)=>{
    energy+=alpha;
    if(!draw||alpha<.001)return;
    const {x,y,z}=r.project(point),[right,up,forward]=r.cam.basis;
    if(z<=.25)return;
    const dx=V.dot(axis,right),dy=-V.dot(axis,up),a=Math.atan2(dy,dx);
    const c=Math.cos(a),s=Math.sin(a),l=Math.max(.42,Math.hypot(half*Math.hypot(dx,dy),radius*V.dot(forward,axis))*f/z);
    const b=Math.max(.42,radius*f/z),u=x*width,v=y*height,pad=Math.ceil(Math.max(b,l));
    for(let j=Math.max(0,Math.floor(v-pad));j<Math.min(height,v+pad);j++){
     for(let i=Math.max(0,Math.floor(u-pad));i<Math.min(width,u+pad);i++){
      const at=j*width+i;
      if(surface.depth[at]>1/z)continue;
      const h=i+.5-u,k=j+.5-v,d=((h*c+k*s)/l)**2+((k*c-h*s)/b)**2;
      if(d>=1)continue;
      const opacity=alpha*Math.exp(-4.5*d)*(1-smoothStep(clamp((d-.7)/.3,0,1)));
      for(let m=0;m<3;m++)pixels[4*at+m]+=tint[m]*opacity*255;
     }
    }
   });
   const origin=r.project(jet.origin);
   const port=ports.findIndex(p=>Math.hypot(p.x-origin.x,p.y-origin.y,p.z-origin.z)<1e-6);
   jets.push({origin,energy,port});
  }
  return {frame,side:flight.sideThrust,ports,jets,pixels:draw?pixels:null};
 };
}`)(file=>{
 if(!file?.startsWith('art/'))return null;
 if(!cache.has(file))cache.set(file,assets.decode(file));
 return cache.get(file);
},w,h,oblique);
const rows=[],stills=[0,6,12,23,24,28,36,59,71];
const frames=movie?mkdtempSync(join(folder,'.frames-')):null;
try{
 for(let i=0;i<72;i++){
  const {pixels,...row}=render(i,movie||stills.includes(i));
  rows.push(row);
  if(!pixels)continue;
  const target=join(frames||folder,i+'.png');
  execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-i','pipe:0','-frames:v','1',target],{input:pixels});
  if(movie&&stills.includes(i))copyFileSync(target,join(folder,i+'.png'));
 }
 if(movie){
  execFileSync('ffmpeg',['-v','error','-y','-framerate','60','-i',join(frames,'%d.png'),'-c:v','libx264','-crf','13',
   '-pix_fmt','yuv420p','-movflags','+faststart',join(folder,'motion.mp4')]);
  const html=readFileSync(new URL('maneuver-study.html.in',import.meta.url),'utf8');
  if(!oblique)for(const name of ['thrust','brake'])copyFileSync('docs/reference/waylark-strafe/'+name+'.png',join(folder,name+'.png'));
  writeFileSync(join(folder,'index.html'),html.replace('{camera}',oblique?'Rear quarter':'Overhead')
   .replace('{registered}',String(!oblique)).replace('{frames}',JSON.stringify(stills)));
 }
}finally{
 if(frames)rmSync(frames,{recursive:true,force:true});
}
writeFileSync(join(folder,'flight.json'),JSON.stringify(rows));
console.log(rows.filter(r=>stills.includes(r.frame)).map(({frame,side,jets})=>[frame,side,jets.filter(j=>j.port>=0).map(j=>j.energy)]));
