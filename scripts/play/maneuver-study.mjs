// Exercise the production pilot, input, exhaust and equipment draw paths.
// A fixed chase camera and dark neutral surround isolate the nozzle edges.
import {projectBlast} from './impact-projection.mjs';
import {game} from './seed-chapter.mjs';
import {studyAssets} from './hearth-study-assets.mjs';
import {mkdirSync,writeFileSync,copyFileSync,readFileSync,mkdtempSync,renameSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
const [folder,...flags]=process.argv.slice(2);
const impact=flags.includes('--impact'),dart=flags.includes('--dart')||impact;
const movie=flags.includes('--movie'),oblique=flags.includes('--oblique');
if(!folder)throw Error('Supply a fresh local capture directory');
mkdirSync(folder,{recursive:true});
const {run}=game(),assets=studyAssets('.',{fromSource:true}),cache=new Map();
const w=1280,h=800;
const render=run(`(texture,width,height,oblique,projectile,impact,projectBlast)=>{
 const r=renderer;
 Object.assign(r,{gl:null,canvas:{width,height},mesh:SpaceRenderer.prototype.mesh,
  project:SpaceRenderer.prototype.project,prepareMesh:SpaceRenderer.prototype.prepareMesh,
  glow(){},beam(){},cache:new Map(),jets:[]});
 const fov=impact?.86:projectile?.38:.74,f=height/(2*Math.tan(fov/2));
 const surface=Object.assign(Object.create(DeckRaster.prototype),{width,height,sx:f,sy:f,
   frame:{data:new Uint8ClampedArray(width*height*4)},depth:new Float32Array(width*height),
   joints:new WeakMap(),blocks:new WeakMap(),texture,vertices:Array.from({length:3},()=>new Float64Array(9))});
 world=[];flight.vel=[0,0,0];flight.throttle=0;flight.engineKill=true;
 flight.pos=[0,0,0];flight.direction=V.basis();flight.yaw=flight.pitch=flight.roll=0;
 const hull=shipMesh(ship().model);
 if(!hull.maneuverPorts)throw Error('Expected a hull with lateral thrusters');
 let round,mark,burst;
 if(projectile){
  if(impact)Math.random=seeded('Burst');
  mark=makeEnemy([0,0,510],false,0,impact?{model:0}:null);
  focusId=mark.id;
  secondary();round=bolts.at(-1);
  if(impact){
   for(let i=0;i<850&&!burst;i++){
    simTime+=1/60;updateProjectile(round,1/60);
    burst=eventsFX.find(e=>e.type==='detonation');
   }
   if(!burst)throw Error('No impact');
  }
  if(!round?.missileModel)throw Error('Flight Dart did not leave the rack');
 }
 return (frame,draw)=>{
  worldClock=frame/60;
  r.lens=[width/(2*f),height/(2*f)];
  r.faces=[];r.jets=[];
  Art.image=()=>null;
  if(impact){
   burst.age=frame/60;
   const aim=V.mix(burst.pos,mark.pos,.35);
   r.cam=lookAt(V.add(aim,oblique?[-22,11,-25]:[30,13,-14]),aim,fov);
   r.cam.blastLight=detonationLight([burst],r.cam.eye);
   drawShip(mark.model,mark.pos,mark.scale,V.basis(mark.yaw,mark.pitch,mark.roll),null,0,r);
   r.card=SpaceRenderer.prototype.card;
   Art.image=path=>path;
   renderDetonations(r,[burst]);
  }else if(projectile){
   if(frame){simTime+=1/60;updateProjectile(round,1/60)}
   const aim=V.add(round.pos,[0,0,-.42]);
   r.cam=lookAt(V.add(aim,oblique?[1.4,.7,-2.8]:[3.7,.94,-1.18]),aim,fov);
   drawFlyingRound(r,round);
  }else{
   if(frame===6)keys.add('KeyD');
   if(frame===24)keys.delete('KeyD');
   updateFlight(1/60);
   r.cam=lookAt(V.add(flight.pos,oblique?[6,4,-12]:[0,11,-7]),flight.pos,fov);
   drawPilotHull(r);
  }
  Art.image=x=>x;
  const pixels=surface.frame.data;
  if(draw){
   surface.depth.fill(0);
   new Uint32Array(pixels.buffer).fill(0xff1e130b);
   for(const d of r.faces)if(d.obj)surface.mesh(d,r.cam);
  }
  const jets=[];
  let ports;
  if(impact)ports=[r.project(burst.pos)];
  else if(round){
   const spec=U.secondaries[round.missileIndex],rear=contactTree(Items.projectile(spec)).lo[2];
   ports=[r.project(V.add(round.pos,V.mul(V.unit(round.vel),rear*(round.roundScale??.22))))];
  }else ports=hull.maneuverPorts.map(port=>r.project(mountToWorld(port.pos,flight.pos,flight.direction,pilotHullScale)));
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
  if(impact&&draw)for(const record of r.faces)if(record.card)projectBlast(surface,texture(record.path)[0],record,f);
  return {frame,impactAge:burst?.age,side:flight.sideThrust,round:round?{age:round.age,pos:round.pos.slice(),speed:round.speed}:undefined,ports,jets,pixels:draw?pixels:null};
 };
}`)(file=>{
 if(!file?.startsWith('art/'))return null;
 if(!cache.has(file))cache.set(file,assets.decode(file));
 return cache.get(file);
},w,h,oblique,dart,impact,projectBlast);
const rows=[],stills=impact?[0,2,5,9,12,18,24,32,48,64,76]:dart?[0,3,5,7,9,12,21,82,164,166,168,171,182]:[0,6,12,23,24,28,36,59,71];
// Feed one encoder and preserve lossless samples at the measured frames.
// The raster buffer is shared between ticks, so give the pipe its own copy.
const raw=['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-framerate','60','-i','pipe:0'];
const frames=movie?mkdtempSync(join(folder,'.frames-')):null;
const stream=movie?spawn('ffmpeg',[...raw,'-c:v','libx264','-threads','3','-crf','13',
 '-pix_fmt','yuv420p','-movflags','+faststart',join(frames,'motion.mp4')],{stdio:['pipe','ignore','inherit']}):null;
const closed=stream&&once(stream,'close');
try{
 for(let i=0;i<=stills.at(-1);i++){
  const {pixels,...row}=render(i,movie||stills.includes(i));
  rows.push(row);
  if(!pixels)continue;
  if(stream&&!stream.stdin.write(Buffer.from(pixels)))await once(stream.stdin,'drain');
  if(stills.includes(i))execFileSync('ffmpeg',[...raw,'-frames:v','1',join(frames||folder,i+'.png')],{input:pixels});
 }
 if(movie){
  stream.stdin.end();
  const [code]=await closed;
  if(code!==0)throw Error('Video encoding failed');
  for(const file of ['motion.mp4',...stills.map(i=>i+'.png')])renameSync(join(frames,file),join(folder,file));
  const html=readFileSync(new URL('maneuver-study.html.in',import.meta.url),'utf8');
  if(impact&&!oblique)copyFileSync('docs/reference/dart-impact/flash.png',join(folder,'flash.png'));
  else if(dart&&!oblique)copyFileSync('docs/reference/flight-dart/burn.png',join(folder,'burn.png'));
  if(!dart&&!oblique)for(const name of ['thrust','brake'])copyFileSync('docs/reference/waylark-strafe/'+name+'.png',join(folder,name+'.png'));
  writeFileSync(join(folder,'index.html'),html.replace('{camera}',oblique?'Reverse angle':impact?'Impact':dart?'Ignition':'Overhead')
   .replaceAll('{vehicle}',dart?'Flight Dart':'Waylark').replace('{dart}',String(dart)).replace('{impact}',String(impact))
   .replace('{action}',impact?'This is a shield hit. The ship survives. Follow the first flash, ejected fragments and secondary vents. The profile guide corresponds to frame 12.':dart?'Watch the nozzle from cold release through ignition. The motor runs for 2.75 seconds. The missile coasts once the last gas clears.':'Use frames 12 and 28 for the two thrust directions. At frame 24 the pilot releases D. Jets on the right brake the ship as the old gas disperses.')
   .replace('{registered}',String(!oblique)).replace('{frames}',JSON.stringify(stills)));
 }
}finally{
 if(stream&&stream.exitCode===null)stream.kill();
 if(frames)rmSync(frames,{recursive:true,force:true});
}
writeFileSync(join(folder,'flight.json'),JSON.stringify(rows));
console.log(rows.filter(r=>stills.includes(r.frame)).map(({frame,side,round,jets})=>[frame,round?.speed??side,jets.filter(j=>dart||j.port>=0).map(j=>j.energy)]));
