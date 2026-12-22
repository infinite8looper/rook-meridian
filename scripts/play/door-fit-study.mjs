import {neckline,neckPanel,opening} from './door-fit-motion.mjs';
import {intersections} from './door-fit-clearance.mjs';
import {lookAt,tension,eyes as aim,chinCheck} from './door-fit-beat.mjs';
import {wardrobe} from './door-fit-wardrobe.mjs';
import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {readStanding} from './senet-standing-audit.mjs';
import {senetDisplay,finishStanding} from './review-senet-standing.mjs';
import {shirtMaterials} from './senet-shirt-audit.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {serviceRoom} from './door-fit-room.mjs';
import {doorLight} from './door-fit-light.mjs';
import {pose} from './door-fit-pose.mjs';
import {doorSkeleton} from './door-fit-skeleton.mjs';

const [dir,out,file='docs/reference/tobin-door/posture.json',scale='2']=process.argv.slice(2);
if(!dir||!out||!['1','2'].includes(scale))throw Error('Pass SENET_07 OUTPUT [POSE_JSON [1|2]]');
mkdirSync(out,{recursive:true});
const {model,views,palette,joints,page}=readStanding(dir);
const sheets=shirtMaterials(['face','body','rear']);
const original=senetDisplay(model)(()=>true,()=>[0,0],1672,941,false);
for(const lock of original.filter(m=>m.name.includes('cheek tendril 0 /'))){
 // Follow the temple past the outer corner. Leave the root in the bun.
 lock.vertices=lock.vertices.map(([x,y,z])=>{
  const drape=Math.exp(-(((y-1568)/50)**2));
  return [x+7.5*drape,y,z-1.8*drape];
 });
}
const {parts:meshes,record}=wardrobe(original,palette);
const weights=new WeakMap(),mobile=new WeakSet(),collar=new WeakSet(),panel=new WeakSet();
for(const part of meshes){
 if(neckPanel(part.name))for(const p of part.vertices)panel.add(p);
 if(/collar/i.test(part.name))for(const p of part.vertices)collar.add(p);
 if(['skin','brow','throat'].includes(part.kind))for(const p of part.vertices)mobile.add(p);
 if(part.layer!=='base'&&part.layer!=='hair')for(const p of part.vertices)weights.set(p,0);
 if(part.layer==='hair'||part.kind==='eye'||part.kind==='throat')for(const p of part.vertices)weights.set(p,1);
}
const n=+scale,W=1672*n,H=941*n;
const scene=serviceRoom(W,H);
const input=JSON.parse(readFileSync(file));
for(const [name,fit] of Object.entries(input)){
 if(!/^[a-z0-9-]+$/.test(name))throw Error('Invalid frame id');
 const frame=fit.frame??67,age=(frame-.5)/24;
 const {pixels:rgba,depth,cam,f,count,senet}=scene(age);
 const rig=pose(fit,f/n);
 if(fit.clip){
  const check=doorSkeleton(joints,!!fit.fixedNeck);
  check.sample(0,rig);
  check.result();
  if(fit.fixedNeck)for(const part of meshes.filter(m=>m.kind==='skin')){
   for(const p of part.vertices)if(Math.abs(p[0])>=110&&rig.skin(p)!==0)
    throw Error('The neck moved an outer shoulder or limb in '+name);
  }
 }
 if(fit.frame)fit.look=lookAt(fit,cam,senet.look);
 const eyes=meshes.filter(m=>m.kind==='eye').map(m=>m.vertices[0]);
 function cloth(p){
  if(fit.fixedNeck&&panel.has(p))return opening(p,fit.tension);
  return fit.clip&&collar.has(p)?neckline(p,fit.tension,fit.fixedNeck):p;
 }
 const a=-fit.head[1]*Math.PI/180,S=Math.sin(a),C=Math.cos(a);
 function draw(x0,y0,width,height,m){
  const show=p=>{
   const point=fit.tension&&mobile.has(p)?tension(p,fit.tension):cloth(p);
   const [x,y,d]=rig.project(point,weights.get(p)??rig.skin(p));
   return [(x-x0)*m,(y-y0)*m,d];
  };
  const opaque=shadeConstruction(meshes,show,palette,width*m,height*m,S,C,(...args)=>{
   finishStanding(...args,sheets,views,true,S,C);
   doorLight(...args,m,fit);
   const p=args[1],z=args[4];
   for(let i=0;i<z.length;i++){
    const q=m===n?i:(y0*n+Math.floor(i/(width*m)*n/m))*W+x0*n+Math.floor((i%(width*m))*n/m);
    if(1000*z[i]<=depth[q]||!z[i]){
     const j=4*i;p[j]=rgba[4*q];p[j+1]=rgba[4*q+1];p[j+2]=rgba[4*q+2];p[j+3]=255;
    }
   }
  });
  return resolveCoverage(opaque,width,height,m);
 }
 const pixels=draw(0,0,1672,941,n);
 if(n===2){
  // Supersample the fine curl filaments and lashes more densely. Keep
  // the identical camera ray and room depth test across both tiles.
  const x0=492,w=520,h=465;
  const tile=draw(x0,0,w,h,4);
  for(let y=0;y<h-36;y++){
   const a=4*(y*w+36),b=a+4*(w-72);
   pixels.set(tile.subarray(a,b),4*(y*1672+x0+36));
  }
 }
 execFileSync('ffmpeg',['-y','-loglevel','error','-f','rawvideo','-pixel_format','rgba','-video_size','1672x941','-i','pipe:0','-frames:v','1',join(out,name+'.png')],{input:pixels});
 const face=fit.ids.map((id,i)=>{
  const q=joints['face-'+id].rest;
  const target=fit.source[i],actual=rig.project(fit.tension?tension(q,fit.tension):q,1).slice(0,2);
  return {id,target,actual,error:Math.hypot(actual[0]-target[0],actual[1]-target[1])};
 });
 const mean=face.length?face.reduce((sum,p)=>sum+p.error,0)/face.length:null;
 const arms={};
 for(const side of ['left','right']){
  const points=['shoulder','elbow','wrist'].map(k=>joints[side+'-'+k].rest);
  const dist=(a,b)=>Math.hypot(...a.map((x,k)=>x-b[k]));
  const lengths=p=>[dist(p[0],p[1]),dist(p[1],p[2])];
  arms[side]={neutral:lengths(points),posed:lengths(points.map(p=>rig.posed(p,0))),
   projected:points.map(p=>rig.project(p,0).slice(0,2))};
 }
 let chin;
 if(fit.frame){
  const covers=meshes.filter(m=>['shirt','harness'].includes(m.layer));
  shadeConstruction(covers,p=>rig.project(cloth(p),0),palette,1672,941,S,C,(_m,_p,_i,_x,d)=>{
   chin=chinCheck(rig,d,joints);
  });
 }
 const stats={page,chin,intersections:fit.clip?intersections(meshes,fit):undefined,age,sourceFrame:frame,samples:n*n,faceSamples:n===2?16:1,camera:cam,draws:count,performance:senet.performance,
  turnDegrees:rig.turn,face,mean,arms,buckles:record,guide:fit.guide,
  gaze:fit.look&&{...fit.look,anglesDegrees:eyes.map(p=>aim(fit,p).map(x=>x*180/Math.PI)),tension:fit.tension}};
 writeFileSync(join(out,name+'-marks.json'),JSON.stringify(stats,null,2)+'\n');
 console.log(name,mean===null?'intermediate':'face error '+mean+' px','relative head to body angle',rig.turn,'degrees');
}

if(input.senet){
 copyFileSync('assets/art/tobin-back-door.webp',join(out,'reference.webp'));
 copyFileSync(new URL('./door-fit-review.html.in',import.meta.url),join(out,'index.html'));
}

if(input['listen-75']){
 copyFileSync('assets/art/tobin-back-door.webp',join(out,'reference.webp'));
 copyFileSync('docs/reference/tobin-door/listen.webp',join(out,'listen.webp'));
 copyFileSync(new URL('./door-fit-listen.html.in',import.meta.url),join(out,'index.html'));
}
