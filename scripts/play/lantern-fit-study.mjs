import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {crouch,grasp,settle,post} from './lantern-fit-reach.mjs';
import {drape} from './motor-drape.mjs';
import {fitPortrait} from './motor-portrait.mjs';
import {sourceSurface} from './motor-surface.mjs';
import {apronLight} from './motor-light.mjs';
import {resolveHair} from './motor-fibres.mjs';
import {supports,folded} from './lantern-fit-contact.mjs';
import {expose,knee} from './lantern-fit-light.mjs';
import {workshop} from './lantern-fit-stage.mjs';
import {outrigger} from './lantern-fit-turn/mair.mjs';
import {brace,grip,gripContact,kadeJoints,threadedCap} from './lantern-fit-turn/kade.mjs';
import {bell} from './lantern-fit-bell.mjs';

const [out,costume,mair]=process.argv.slice(2);
if(!mair||[mair,costume].some(d=>resolve(d)===resolve(out)))throw Error('Pass an output directory, the fitted cast and Mair standing 08.');
mkdirSync(out,{recursive:true});
const read=name=>JSON.parse(readFileSync('docs/reference/'+name+'.json'));
const fit=read('lantern-fit/press'),groom=read('motor-pool/groom'),guards=read('motor-pool/guards');
const wardrobe={},overrides={},models={};
for(const [id,v] of [['rook',17],['kade',19]]){
 const key=id+'-'+v;
 wardrobe[id]=join(costume,key+'.bin');
 overrides['art/motor-'+key+'.webp']=join(costume,'motor-'+key+'.webp');
}
const W=1672,H=941,n=process.argv.includes('--draft')?1:2;
const {run,draw}=workshop(W*n,H*n,overrides),V=run('V'),motor=run('motorCast'),mount=run('mountToWorld');
function save(name,rgba){
 execFileSync('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',W*n+'x'+H*n,'-i','pipe:0','-frames:v','1','-vf','scale=1672:941:flags=lanczos',join(out,name+'.png')],{input:rgba});
}
const probe=process.argv.includes('--probe');
const turn=process.argv.includes('--turn');
if(turn&&probe)throw Error('Use --turn --draft --frames=0 for an opening sample');
if(turn)fit.kade.right=brace;
if(!probe&&!process.argv.includes('--candidate'))save('game',draw(null).pixels);
const surface=sourceSurface(wardrobe.rook),cast=[],layers=[];
function pose(a){
 const key=a.role,m=models[key]=motor.install(key,readFileSync(wardrobe[key]));
 const {belt,chest,head,neck,left,right}=fit[key];
 const arms=[left,right].map(({elbow,wrist,angles:[aim,pitch,roll]},i)=>({elbow,wrist:wrist.slice(),aim,pitch,roll,rest:!i}));
 arms[1].contactPad=m.bones[1].w;
 a.pos=[belt[0],-.034,belt[2]];a.yaw=chest[0];a.pad=arms[1].wrist;
 a.marks={belt,chest,head,neck,arms};a.look=[-.59,1.352,-.11];
 a.speech={press:.25};a.jaw=0;m.posture=true;
 const parts={[key+'L']:{start:left.clavicle.concat(0)},[key+'R']:{start:right.clavicle.concat(0)}};
 drape(a,models,wardrobe,parts,0,0,0,0,guards,0);
 if(key==='rook')crouch(a,m,wardrobe[key],V);
 else if(turn){a.grip=grip(m);arms[1].contactPad=m.bones[1].w}
 else {grasp(m);a.maxShift=settle(a,m,V,mount)}
 fitPortrait(m,groom[key].map(x=>x*.77),key==='rook'?surface:null);
 cast.push(a);
}
function light(camera,faces){
 const flip=([x,y,z])=>[-x,y,-z];
 const people=cast.map(a=>({...a,pos:flip(a.pos),yaw:a.yaw+Math.PI}));
 const lamp=flip(camera.workLamps[0]);
 apronLight({cast:people,camera:{eye:flip(camera.eye)},lamps:[lamp,lamp]},models,faces);
 for(let i=faces.length-1;i>=0;i--)if(faces[i].fibres)layers.push(...faces.splice(i,1));
}
function hair(cam,raster){
 for(const layer of layers)resolveHair(layer,cam,raster,n);
}
const scene=draw({...fit.camera,pose,light,hair,probe,turn,cap:turn?threadedCap:null,outrigger});
const {cam,f}=scene;
function project(p){
 const [x,y,z]=cam.basis.map(b=>V.dot(V.sub(p,cam.eye),b));
 return [836+f*x/z/n,470.5-f*y/z/n,8000-1000*z];
}
const target=read('lantern-fit/faces'),ids=[1,4,6,9,13,152,468,473];
const report={camera:cam,sampling:n,draws:scene.count,actors:{},contacts:{}};
function measure(key,face,arms){
 const points=ids.map((id,i)=>{
  const p=project(face(id)).slice(0,2),q=target[key][i];
  return {id,p,q,error:Math.hypot(p[0]-q[0],p[1]-q[1])};
 });
 const mean=points.reduce((a,v)=>a+v.error,0)/points.length;
 const limb=arms.map(([s,e,w])=>({points:[s,e,w],screen:[s,e,w].map(a=>project(a).slice(0,2)),lengths:[V.len(V.sub(s,e)),V.len(V.sub(e,w))]}));
 console.log(key,'mean',mean.toFixed(2),'arms',limb.map(b=>b.screen.map(p=>p.map(Math.round))));
 report.actors[key]={mean,points,arms:limb};
}
for(const a of cast){
 const {frames,meta,bones}=models[a.role],axes=V.basis(a.yaw);
 if(a.grip){
  const world=p=>mount(p,a.pos,axes,1);
  const {data,audit}=kadeJoints(models.kade,world,a.grip,19);
  writeFileSync(join(out,'kade-skeleton.json'),JSON.stringify(data,null,1));
  report.kade=audit;
  const result=gripContact(models.kade,world,scene.capPoints);
  report.clamp=result.clamp;report.contacts.kade=result.contact;
 }else if(a.role==='kade'){
  const m=models.kade,clear=[];
  for(const j of m.handPoints)if(m.xyz[j]>0)clear.push(post(mount(m.mesh.p.subarray(j,j+3),a.pos,axes,1))*1000);
  report.clamp={nearest:Math.min(...clear),count:clear.length,pads:clear.filter(x=>x<2).length,maxShift:a.maxShift};
  console.log(report.clamp);
 }
 if(!a.grip)report.contacts[a.role]=supports(models[a.role],p=>mount(p,a.pos,axes,1),wardrobe[a.role],scene.shopPoints);
 if(!probe&&a.role==='rook')report.knee=knee(scene,n,models.rook,project,p=>mount(p,a.pos,axes,1),readFileSync(wardrobe.rook));
 if(a.role==='rook')report.contacts.rook.hands=[false,true].map(s=>folded(models.rook,p=>mount(p,a.pos,axes,1),wardrobe.rook,s));
 console.log(a.role,JSON.stringify(report.contacts[a.role]));
 const at=(id,p)=>mount([0,4,8].map(i=>V.dot(frames[id].slice(i,i+3),p)+frames[id][i+3]),a.pos,axes,1);
 measure(a.role,id=>at(1,meta.joints['face-'+id]),bones.map(({side,s,e,w})=>{
  const j=side<0?2:8;
  return [at(j,s),at(j,e),at(j+2,w)];
 }));
}
if(turn){
 const {animate}=await import('./lantern-fit-turn/render.mjs');
 await animate({run,fit,scene,n,mair,measure,project,V,mount,report,out,save});
}else{
 report.contacts.mair=bell(mair,fit.mair,n,scene,project,measure,V,mount,{
  p:run('Landmarks.lanternRatchet().p'),pivot:run('lanternBench.tool'),angle:fit.camera.lever,probe
 });
 console.log('Mair',report.contacts.mair);
 if(probe)process.exit();
 expose(scene,n);
 save('study',scene.pixels);
 writeFileSync(join(out,'marks.json'),JSON.stringify(report,null,1)+'\n');
}
