// Offline rehearsal. A fresh game VM owns each set so calibration never
// mutates gameplay geometry, the neutral archives or another review frame.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {game} from '../game-vm.mjs';
import {benchRenderer} from './airframe-review.mjs';
import {studyAssets} from './hearth-study-assets.mjs';
import {execFileSync} from 'node:child_process';

const source='docs/reference/motor-pool',read=name=>JSON.parse(readFileSync(join(source,name)));
const targets=read('targets.json'),width=1672,height=941;
const run=game(),V=run('V'),shift=5.82,origin=[93+shift,0,3],world=p=>V.add(origin,p);
run('const Math=globalThis.Math');
// Travel along the installed cross rail before building the gantry.
// Measure the bottom of the hook, not the overhead pivot.
run('hearthTacklePivot[0]=-2.21;hearthTacklePivot[2]=4.33');
const berth=[0,0,.77];
function measure(){
 const cast=run('motorCast'),skeletons={};
 for(const role of ['rook','kade']){
  const {bones,meta,orbits,xyz}=cast.install(role,readFileSync(cast.path(role)));
  let i=1;
  for(let j=1;j<xyz.length;j+=3)if(xyz[j]>xyz[i])i=j;
  const lip=meta.joints['face-13'];
  skeletons[role]={bones,lip,nose:meta.joints['face-1'],neck:[lip[0],lip[1]-.052,.01],
   eyeR:orbits[0].center,eyeL:orbits[1].center,hair:[...xyz.slice(i-1,i+2)]};
 }
 run("p=newPilot('classic');spawnLocal()");
 const room=run('parkedLoaner()');
 room.pos=V.add(room.pos,berth);
 const marks=background(room);
 for(const v of Object.values(marks))v[0]-=shift;
 return {skeletons,marks};
}
function background(room){
 const hull=run('shipMesh(ship().model)');
 let i=2;
 for(let j=2;j<hull.p.length;j+=3)if(hull.p[j]>hull.p[i])i=j;
 const nose=run('mountToWorld')(hull.p.slice(i-2,i+1),room.pos,room.direction,run('pilotHullScale'));
 return {nose,ladder:run('hearthLadderPose')(hull,room).origin,hook:run('V.add(V.add(motorPoolOrigin,hearthTacklePivot),[0,-1.55,.038])')};
}
// Bench-local pivot, size relative to the study and translation in metres.
// Scale on the seat plane so each base stays on the metal. The guards
// have separate world-space emitters which must follow their bulbs.
const fixtures={
 case:[[4.274,.9785,2.331],.93,[-.135,0,.203]],
 bearing:[[4.301,.9785,2.764],.83,[-.245,0,.06]],
 cup:[[4.019,.9785,3.849],.85,[-.018,0,-.274]],
 tray:[[4.21,.9785,4.027],.68,[-.121,0,-.293]],
 left:[[3.76,1.927,2.137],.68,[0,-.328,.457]],
 right:[[3.76,1.751,4.178],.64,[0,-.21,-.3]]
};
const placed=new WeakSet();
function dress(room){
 const m=run('Landmarks.hearthMotorPool().bench'),keys=Object.keys(m.fixtures);
 room.benchShift=shift;
 room.lamps=room.lamps.map((lamp,i)=>[...V.add([lamp[0]+shift,lamp[1],lamp[2]],fixtures[i?'right':'left'][2]),lamp[3]]);
 if(placed.has(m))return;
 placed.add(m);
 for(const [i,key] of keys.entries()){
  const start=m.fixtures[key],end=m.fixtures[keys[i+1]]??m.p.length;
  const [pivot,scale,delta]=fixtures[key];
  for(let j=start;j<end;j++){
   const axis=j%3;
   m.p[j]+=(1-scale)*(pivot[axis]-m.p[j])+delta[axis];
  }
 }
 for(let j=0;j<m.p.length;j+=3)m.p[j]+=shift;
}
// Interpolate small rotations about the anatomical axes, in radians.
// The eyes precede the neck and Rook follows Kade. Keep the plate,
// camera, feet and four elbow guides locked during this first beat.
function phase(t,a,b){
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return u*u*u*(10+u*(-15+6*u));
}
function pose(room,fit,time){
 const {eye,yaw,pitch,focal}=fit.camera,from=world(eye);
 room.camera=run('lookAt')(from,V.add(from,V.basis(yaw-Math.PI/2,pitch)[2]),2*Math.atan(.5*height/focal));
 room.tag=world(fit.plate);
 room.pos=V.add(room.pos,berth);
 for(const actor of room.cast.filter(a=>a.restHands)){
  const rook=actor.role==='rook',{chest,belt,head,left,right}=fit[actor.role];
  const arms=[
   {aim:rook?3.21:3.15,...(rook?{pitch:.073,roll:.015}:{}),elbow:world(left.elbow),wrist:world(left.wrist)},
   {elbow:world(right.elbow),...(rook?
    {aim:.31,pitch:-.207,roll:-.478,rest:true,wrist:world(right.wrist)}:{aim:2.20})}
  ];
  const turn=phase(time,rook?.41:.21,rook?fit.attention.seconds:.94);
  const eyes=phase(time,rook?.34:.15,rook?.59:.4);
  actor.marks={chest,belt:world(belt),head:V.mix(head,fit.attention[actor.role],turn),arms};
  actor.pos=world([belt[0],0,belt[2]]);
  actor.yaw=chest[0];actor.sight=null;
  actor.look=rook?world([.81,1.423,.536]):world([.883,1.471,-.104]);
  // Kade's hand is controlled by the contact on the plate.
  actor.look=V.mix(actor.look,room.tag,eyes);
  actor.press=rook?0:1;
  if(!rook)actor.pad=V.add(room.tag,[.006,.0096,-.013]);
 }
 dress(room);
}
if(process.argv[2]==='--measure'){
 console.log(JSON.stringify(measure()));
 process.exit(0);
}

function report(room,models,reference){
 const {basis,eye,fov}=room.camera,f=height/(2*Math.tan(fov/2));
 const measured={},contacts={};
 function pin(id,point){
  const [x,y,z]=basis.map(b=>V.dot(V.sub(point,eye),b));
  if(z<=0)throw Error('Behind camera '+id);
  const actual=[Math.round(width/2+x*f/z),Math.round(height/2-y*f/z)];
  const [u,v]=reference[id],error=Math.hypot(actual[0]-u,actual[1]-v);
  if(!Number.isFinite(error))throw Error('Missing coordinate '+id);
  measured[id]={target:[u,v],actual,error:Math.round(error)};
 }
 for(const a of room.cast.filter(a=>a.restHands)){
  const {role}=a,{frames,bones,xyz,mesh:{p},meta,palm,orbits}=models[role];
  const axes=V.basis(a.yaw),toWorld=q=>run('mountToWorld')(q,a.pos,axes,1);
  const at=(id,q)=>toWorld([0,4,8].map(i=>frames[id].slice(i,i+3).reduce((s,b,k)=>s+b*q[k],frames[id][i+3])));
  let top=1;
  for(const {side,s,w,e} of bones){
   const arm=side<0?2:8,key=role+(side<0?'L':'R');
   pin(key+'shoulder',at(arm,s));pin(key+'wrist',at(arm+1,w));pin(key+'elbow',at(arm,e));
   // Surface clearance in mm after IK and skinning. Fit targets alone
   // cannot tell us where the relaxed fingers or a wide cuff will land.
   const low=[Infinity,Infinity];
   for(let j=0;j<p.length;j+=3){
    if(p[j+1]>p[top])top=j+1;
    if(xyz[j]*side<.12||p[j+1]<.84||p[j+1]>1.3)continue;
    const x=a.pos[0]+axes[0][0]*p[j]+axes[2][0]*p[j+2];
    if(x<93.705+shift||x>94.535+shift)continue;
    const i=+palm[j/3];
    low[i]=Math.min(low[i],p[j+1]*1000-978.5);
   }
   contacts[key]=low.map(x=>Math.round(10*x)/10);
  }
  pin(role+'hair',toWorld(p.subarray(top-1,top+2)));
  pin(role+'lip',at(1,meta.joints['face-13']));pin(role+'nose',at(1,meta.joints['face-1']));
  orbits.forEach((o,i)=>pin(role+(i?'eyeL':'eyeR'),at(1,o.center)));
 }
 pin('plate',room.tag);pin('bench',[93.705+shift,.9785,eye[2]]);
 for(const [key,value] of Object.entries(background(room)))pin(key,value);
 room.lamps.forEach((p,i)=>pin('light'+i,p.slice(0,3)));
 for(const [key,id,dy] of [['cup','cup',.1365],['tray','torch',.2355],['case','case',.2115],['bearing','bearing',.0165]]){
  const [p,scale,delta]=fixtures[key];
  // The visible point on the case is the lid strap above the right
  // latch. Its centre is outside the picture. The case turns by .61 rad.
  const mark=V.add(V.add([90+shift,dy*scale,0],p),delta);
  if(id==='case'){
   mark[0]+=scale*(.157*Math.cos(.61)-.113*Math.sin(.61));
   mark[2]+=scale*(.157*Math.sin(.61)+.113*Math.cos(.61));
  }
  pin(id,mark);
 }
 return {measured,contacts};
}
const out=process.argv[2];
if(!out||resolve(out)===resolve(source))throw Error('Specify a separate review directory');
mkdirSync(out,{recursive:true});
let room,models,time;
const costume=process.argv.slice(3).find(v=>!v.startsWith('--'));
const wardrobe=costume?{rook:join(costume,'rook-17.bin')}:undefined;
const overrides=costume?{'art/motor-rook-17.webp':join(costume,'motor-rook-17.webp')}:undefined;
const assets=studyAssets('.',{fromSource:true,overrides}),cache=new Map(),fit=read('fit.json');
const frame=benchRenderer(run,file=>{
 if(!cache.has(file))cache.set(file,assets.decode(file));
 return cache.get(file);
},width,height,{wardrobe,adjust(r,m){room=r;models=m;pose(room,fit,time)}});
const attention=read('attention.json');
function take(t){
 time=t;
 return frame('pair',time,4.2+time);
}
function compare(folder,name,t,reference){
 mkdirSync(folder,{recursive:true});
 const pixels=take(t);
 const png=execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,
  '-i','pipe:0','-frames:v','1','-f','image2pipe','-c:v','png','pipe:1'],{input:pixels,maxBuffer:12e6});
 const result=report(room,models,reference);
 writeFileSync(join(folder,'render.png'),png);
 copyFileSync(join(source,name+'.png'),join(folder,'reference.png'));
 writeFileSync(join(folder,'marks.json'),JSON.stringify({...result,time:t},null,2));
 copyFileSync('scripts/play/motor-blocking.html.in',join(folder,'index.html'));
 console.log(name,'clearance above counter in mm [cloth, hand]',result.contacts);
 return result;
}
const first=compare(out,'opening',0,targets);
const next=compare(join(out,'attention'),'attention',attention.seconds,{...targets,...attention});
for(const id in first.measured){
 if(!Object.hasOwn(attention,id)&&first.measured[id].actual.join()!==next.measured[id].actual.join())
  throw Error(id+' drifted between key poses');
}

if(process.argv.includes('--movie')){
 // Render each sample with the game's rasterizer. The two paintings
 // are used only in the viewer. No screen-space image blending.
 const {spawn}=await import('node:child_process'),{once}=await import('node:events');
 const fps=60,n=Math.ceil(attention.seconds*fps),file=join(out,'turn.mp4');
 const ff=spawn('ffmpeg',['-nostdin','-v','error','-y','-f','rawvideo','-pixel_format','rgba',
  '-video_size',width+'x'+height,'-framerate',String(fps),'-i','pipe:0','-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2',
  '-c:v','libx264','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',file],{stdio:['pipe','ignore','inherit']});
 const done=once(ff,'close');
 try{
  for(let i=0;i<=n;i++){
   const rgba=take(Math.min(attention.seconds,i/fps));
   if(!ff.stdin.write(Buffer.from(rgba)))await once(ff.stdin,'drain');
  }
 }finally{ff.stdin.end()}
 const [code]=await done;
 if(code)throw Error('Video encoder exited with '+code);
 console.log(file,n+1,'frames at',fps,'fps');
}
