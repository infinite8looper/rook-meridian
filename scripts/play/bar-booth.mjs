import {finishMug} from './bar-metal.mjs';
import {apronExposure,cuffShadows} from './bar-light.mjs';
import {cuffs,turnGuards} from './bar-tailor.mjs';
import {grip} from './bar-grip.mjs';
import {boothContact} from './bar-contact.mjs';
// Local study only. The live bar owns the set, cups, clocks, actors and
// dialogue. Substitute only the two seated players in a fresh game VM.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {game} from '../game-vm.mjs';
import {benchRenderer} from './airframe-review.mjs';
import {studyAssets} from './hearth-study-assets.mjs';
import {drape} from './motor-drape.mjs';
import {response,rollEdge} from './bar-listen.mjs';
import {boothSkeleton} from './bar-skeleton.mjs';
import {fitPortrait,lipGap} from './motor-portrait.mjs';
import {sourceSurface} from './motor-surface.mjs';
import {apronLight} from './motor-light.mjs';
import {resolveHair} from './motor-fibres.mjs';


const [out,costume]=process.argv.slice(2);
if(!out||!costume||resolve(out)===resolve(costume))throw Error('Pass a fresh output folder and the fitted close-up wardrobe');
const read=id=>JSON.parse(readFileSync('docs/reference/motor-pool/'+id+'.json'));
const width=1672,height=941;
const run=game(),V=run('V'),motor=run('motorCast');
run('const Math=globalThis.Math');
const wardrobe={},overrides={};
for(const role of ['rook','kade']){
 const file=role+'-'+motor.revisions[role];
 wardrobe[role]=join(costume,file+'.bin');
 overrides['art/motor-'+file+'.webp']=join(costume,'motor-'+file+'.webp');
}
const assets=studyAssets('.',{fromSource:true,overrides}),cache=new Map();
const groom=read('groom'),guards=read('guards');
const surface=sourceSurface(wardrobe.rook);
if(!surface)throw Error('Rebuild Rook’s shading topology before fitting the booth');
const layers=[];
const seats=JSON.parse(readFileSync(process.argv[4]?.endsWith('.json')?process.argv[4]:'docs/reference/hearth-booth/seated.json'));
const listening=process.argv.includes('--listen');
const destination=listening&&JSON.parse(readFileSync('docs/reference/hearth-booth/listen.json'));
const ready=new Map();
function pose(actor,models){
 const {role}=actor,rook=role==='rook',m=models[role],seat=seats[role];
 if(!m.meta.fine?.some(Boolean))throw Error('Expected fitted mesh for '+role);
 const {belt,chest,head,neck}=seat;
 // The booth walk is over. The workshop's cart stride interprets
 // the aisle distance as travel still to do and drops Rook's hips.
 actor.along=undefined;actor.distance=undefined;
 // The rig solves the resting hand at 978.5 mm relative to its
 // origin. The oak stands at 780 mm. Kade's left hand bears on her
 // other sleeve above that. Her right wrist uses a separate target.
 actor.pos=[belt[0],.780-.9785+(seat.support||0),belt[2]];
 actor.yaw=chest[0];
 const arms=[seat.left,seat.right].map(([elbow,wrist,aim,pitch,roll])=>({elbow,wrist:wrist.slice(),aim,pitch,roll,rest:true}));
 if(!rook||seat.grip){
  arms[1].rest=false;
  arms[1].contactPad=m.bones[1].w;
 }
 actor.marks={belt,chest,head,neck,arms};
 actor.speech=actor.performance;actor.smile=actor.performance.smile;
 if(rook){actor.jaw*=.02;actor.speech={...actor.speech,press:.34};}
 actor.brow=actor.performance.brow;actor.pad=arms[1].wrist;
 if(listening){
  response(actor,destination[role],time-4);
  if(ready.has(role)){
   actor.marks.arms=ready.get(role);
   return;
  }
  ready.set(role,arms);
 }
 m.posture=true;
 const sections={[role+'L']:{start:seat.left.slice(5)},[role+'R']:{start:seat.right.slice(5)}};
 drape(actor,models,wardrobe,sections,0,0,0,0,guards,0);
 if(rook&&seat.grip)grip(m,arms[1],run('hearthBoothCups[0]'),run('hearthCupHandle'),V);
 if(!rook&&seat.curl)for(const j of m.handPoints){
  if(m.xyz[j]>0)continue;
  const t=seat.curl*Math.min(1,Math.max(0,(.839-m.xyz[j+1])/.044));
  for(let k=0;k<3;k++)m.support.rest[j+k]+=t*(m.xyz[j+k]-m.support.rest[j+k]);
 }
 // Let a few millimetres of gathered fabric settle against the oak.
 // The body, wristband and shoulder shells retain their rigid transforms.
 const previous=m.flexSleeve,plates=[[],[]],hem=[],data=readFileSync(wardrobe[role]);
 const start=8+data.readUInt32LE(4);
 for(let i=0;i<m.meta.vertices;i++){
  const kind=m.meta.labels[data[start+i*10+9]];
  if(kind.startsWith('pauldron')&&kind!=='pauldron-twill')plates[+(m.xyz[3*i]>0)].push(3*i);
  if(kind==='sleeve'&&m.xyz[3*i+1]<1.36)hem.push(3*i+1);
 }
 m.flexSleeve=(points,frames)=>{
  previous?.(points,frames);
  if(rook){
   cuffs(m,points,frames,hem);
   if(listening)rollEdge(m,points,frames,hem);
  }else turnGuards(points,plates);
  const oak=.78-actor.pos[1];
  for(const j of hem){
   const dy=points[j]-oak;
   if(dy<0||dy>.065)continue;
   const fall=(rook?.005:.0026)*(1-(dy/.065)**2)**2;
   const d=dy-fall-.00015;
   points[j]=oak+.00015+.5*(d+Math.hypot(d,.001));
  }
 };
 fitPortrait(m,groom[role].map(x=>x*.77),rook?surface:null);
}
let room,models,time,legacy;
// Move the complete cup and grip once, after the live comparison has
// been rendered. The underlying cached mesh belongs to this VM alone.
function placeCup(){
 const d=seats.rook.shift;
 if(!d)return;
 const bar=run('Landmarks.hearthBarRoom()'),cup=run('hearthBoothCups[0]'),o=run('hearthBarOrigin');
 for(let i=0;i<bar.p.length;i+=9){
  let keep=true;
  for(let j=i;j<i+9;j+=3)if(bar.p[j+1]+o[1]<.7799||Math.hypot(bar.p[j]+o[0]-cup.x,bar.p[j+2]+o[2]-cup.z)>.121){keep=false;break}
  if(keep)for(let j=i;j<i+9;j+=3){bar.p[j]+=d[0];bar.p[j+2]+=d[1]}
 }
 cup.x+=d[0];cup.z+=d[1];
 const w=seats.rook.right[1];
 w[0]+=d[0];w[2]+=d[1];
 run('hearthFurnitureLight=null');
}
run(`const drawBarPatron=arrivalActor;arrivalActor=(a,t,options)=>{
 if(a.marks&&!options)return motorCast.draw(a,t,renderer);
 return drawBarPatron(a,t,options);
}`);
const party=run("t=>hearthBarParty('booth',t,'','',t,t)");
const frame=benchRenderer(run,file=>{
 if(!cache.has(file))cache.set(file,assets.decode(file));
 return cache.get(file);
},width,height,{wardrobe,adjust(r,m){
 if(!legacy&&!ready.size)placeCup();
 room=r;models=m;Object.assign(r,party(time),{motorPool:false});
 if(!legacy)for(const a of r.cast)if(a.boothPortrait)pose(a,m);
},illuminate(r,m,faces){
 layers.length=0;
 if(legacy)return;

 // The opposite wall supplies the rim. Rotate the light calculation
 // and its local reference frame together, leaving the meshes fixed.
 const rotate=([x,y,z])=>[-x,y,-z];
 const cast=r.cast.filter(a=>a.boothPortrait).map(a=>({...a,pos:rotate(a.pos),yaw:a.yaw+Math.PI}));
 const bar=run('Landmarks.hearthBarRoom()');
 const origin=run('hearthBarOrigin');
 const draw=finishMug(faces,bar,run('hearthBoothCups[0]'),origin,cache,r.camera);
 cuffShadows(draw,r.cast,m,origin,V,run('mountToWorld'));
 apronExposure(faces,cache,assets.decode,run('Landmarks.hearthArrivalHall()'),draw.obj.m);
 apronLight({cast,camera:{eye:rotate(r.camera.eye)},lamps:r.lamps.map(rotate)},m,faces);
 for(let i=faces.length-1;i>=0;i--)if(faces[i].fibres)layers.push(...faces.splice(i,1));
},optics(r,raster){
 for(const draw of layers)resolveHair(draw,r.camera,raster,1);
}});
mkdirSync(out,{recursive:true});
time=4;
const inspecting=process.argv.includes('--bones');
if(inspecting||process.argv.includes('--probe')){
 if(inspecting&&!listening)throw Error('Use --listen --bones to check the booth response');
 placeCup();
 models={};
 const traces={};
 for(let i=0;i<(inspecting?25:1);i++){
  time=4+i/24;
  room=party(time);
  for(const a of room.cast.filter(a=>a.boothPortrait)){
   const m=models[a.role]??=motor.install(a.role,readFileSync(wardrobe[a.role]));
   pose(a,models);
   motor.draw(a,time,{mesh(){}});
   const trace=traces[a.role]??=boothSkeleton(m,a.role);
   trace.sample(i);
  }
 }
 for(const role of ['rook','kade']){
  const body=traces[role],result=body.result();
  if(inspecting){
   if(result.frameCount!==25)throw Error(role+' is missing a response frame');
   if(!(result.maxHeadTurnDeg>0))throw Error(role+' response is frozen');
   writeFileSync(join(out,role+'-skeleton.json'),JSON.stringify(body.trace));
   writeFileSync(join(out,role+'-lengths.json'),JSON.stringify(result,null,2));
   console.log(role,result.frameCount,result.segments.length,result.maxError,result.maxGap,result.maxSocketGap);
  }
 }
 if(!inspecting)writeFileSync(join(out,'probe.json'),JSON.stringify(report(room,models)));
 process.exit(0);
}
const chosen=process.argv.find(x=>x.startsWith('--frames='));
const indices=chosen?chosen.slice(9).split(',').map(Number):Array.from({length:25},(_,i)=>i);
if(listening&&indices.some(i=>!Number.isInteger(i)||i<0||i>24))throw Error('Frame outside 0 to 24');
for(const i of listening?indices:process.argv.includes('--candidate')?[0]:[-1,0]){
 legacy=i<0;
 if(listening)time=4+i/24;
 const stamp='frame-'+String(i).padStart(2,'0');
 const pixels=frame('pair',time,time);
 if(!legacy)for(const role of ['rook','kade']){
  const check=boothSkeleton(models[role],role);
  check.sample(i);
  check.result();
 }
 const id=listening?stamp:legacy?'game':'study';
 execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,'-i','pipe:0','-frames:v','1',join(out,id+'.png')],{input:pixels});
 if(!legacy){
  const data=report(room,models);
  if(listening){
   const actors=Object.values(data.records);
   console.log(stamp,actors.map(r=>[r.touch.crossings,r.touch.reach.nearestMm,r.lipGap]));
  }
  writeFileSync(join(out,listening?stamp+'.json':'pose.json'),JSON.stringify(data));
 }
}
function report({camera,cast},models){
 const {basis,eye,fov}=camera,f=height/(2*Math.tan(fov/2));
 const records={};
 for(const a of cast.filter(a=>a.marks)){
  const {frames,bones,meta,orbits,mesh,xyz}=models[a.role];
  const mount=run('mountToWorld'),axes=V.basis(a.yaw);
  const world=p=>mount(p,a.pos,axes,1);
  function project(q){
   const [x,y,z]=basis.map(b=>V.dot(V.sub(q,eye),b));
   return [Math.round(width/2+x*f/z),Math.round(height/2-y*f/z)];
  }
  const at=(id,p)=>world([0,4,8].map(i=>V.dot(frames[id].slice(i,i+3),p)+frames[id][i+3]));
  const points={};
  for(const {side,s,e,w}of bones){
   const i=side<0?2:8,k=side<0?'L':'R';
   points[k+'shoulder']=at(i,s);points[k+'elbow']=at(i,e);points[k+'wrist']=at(i+2,w);
  }
  for(const [key,n]of Object.entries({chin:152,lip:13,nose:1}))points[key]=at(1,meta.joints['face-'+n]);
  orbits.forEach((o,i)=>points[i?'eyeL':'eyeR']=at(1,o.center));
  const clearance=[];
  const bytes=readFileSync(wardrobe[a.role]),offset=8+bytes.readUInt32LE(4);
  for(const side of [-1,1]){
   const low={},bound={};
   for(let j=0;j<xyz.length;j+=3){
    if(side*xyz[j]<.08||xyz[j+1]>1.28)continue;
    const kind=meta.labels[bytes[offset+10*(j/3)+9]];
    if(!['sleeve','hand','arm','band'].includes(kind))continue;
    const [x,y,z]=world(mesh.p.subarray(j,j+3));
    if(x>-13.88)continue;
    low[kind]=Math.min(low[kind]??Infinity,1000*(y-.78));
    if(kind==='hand')for(const [k,q]of [['x',x],['y',y],['z',z]]){
     bound[k]??=[Infinity,-Infinity];
     bound[k][0]=Math.min(bound[k][0],q);bound[k][1]=Math.max(bound[k][1],q);
    }
   }
   clearance.push({low,bound});
  }
  const touch=boothContact(a,models[a.role],world,i=>meta.labels[bytes[offset+10*i+9]],run('Landmarks.hearthBarRoom()'),run('hearthBarOrigin'),run('hearthBoothCups[0]'));
  records[a.role]={touch,clearance,...(listening?{lipGap:lipGap(models[a.role])}:{}),pixels:Object.fromEntries(Object.entries(points).map(([k,v])=>[k,project(v)])),points};
 }
 return {camera,records};
}
