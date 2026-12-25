import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mkdtempSync,writeFileSync,openSync,closeSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {game} from '../game-vm.mjs';

 // Fit the supporting hand in its own worktop frame once. Uncurl
 // knuckles about the transverse palm axis and fan the fingers from
 // their roots. Work in metres throughout, independently for each hand.
function fitSupport(data,fingers,math,pose){
  const {V,clamp,mountToWorld,smoothStep}=math;
  const ease=(v,lo,hi)=>smoothStep(clamp((v-lo)/(hi-lo),0,1));
  const {xyz,meta,handPoints}=data,rook=data.role==='rook';
  const working=pose!=='support',side=working?1:-1;
  // Solve the listening fist in palm space. The pinky edge will
  // bear the weight when the whole wrist turns onto the bench.
  const fist=pose==='fist',slide=pose==='slide';
  const pitch=fist||slide?0:working?-.24:rook?-.43:-.45,roll=fist||slide?0:working?-.56:rook?.48:.183;
  const basis=V.basis(0,pitch,roll);
  const axes=[V.mul(basis[1],side),V.mul(basis[2],-1),V.mul(basis[0],-side)];
  const wrist=data.bones[+(side>0)].w;
  const bench=q=>mountToWorld(V.sub(q,wrist),[0,0,0],axes,1);
  const chains=['thumb','index','middle','ring','pinky'].map((name,d)=>{
   const landmarks=meta.digits[(side>0?'right-':'left-')+name].map(p=>V.mul(p,.001));
   const joints=landmarks.map(bench);
   const spread=(slide?[.32,.05,0,-.03,-.07]:fist?[.32,.054,.022,-.058,-.092]:working?[.61,.03,-.025,-.06,-.13]:rook?[.615,.062,.017,-.038,-.111]:[.49,.07,.018,-.048,-.128])[d]*-side;
   const heights=(rook?[[22,13,7],[14,11,8],[15,12,9],[15,12,9],[14,11,8]]:
     [[21,11,7],[14,11,8],[15,12,9],[15,12,9],[14,11,8]])[d];
   // Angles of the three links relative to the worktop. The thumb
   // rests outside the fist and the index straightens before contact.
   const aims=fist?
    [[-.53,-1.01,-1.45],[-.59,-1.41,-2.48],[-.66,-1.55,-2.61],[-.74,-1.66,-2.73],[-.85,-1.81,-2.8]]:
    pose==='point'?
    [[-.31,-.43,-.53],[-.39,-.64,-.77],[-.74,-2.04,-2.95],[-.82,-2.18,-3.02],[-.91,-2.25,-3.07]]:
    [[-.27,-.39,-.48],[-.51,-1.22,-1.83],[-.59,-1.31,-1.89],[-.63,-1.38,-1.94],[-.68,-1.44,-2.04]];
   const bend=[];
   let previous=0;
   for(let i=0;i<3;i++){
    const [,dy,dz]=V.sub(joints[i+1],joints[i]);
    const length=Math.hypot(dy,dz);
    const drop=(heights[i]*.001-.038)-(i?heights[i-1]*.001-.038:joints[0][1]);
    // Let the index bear on the enamel. Keep the thumb alongside
    // the hand, clear of both the index and the leather loop.
    const neutral=Math.atan2(dy,dz);
    const angle=slide?(d===0?-.18-neutral:d===1?-.11:0):
     (working?aims[d][i]:Math.asin(clamp(drop/length,-.85,.85)))-neutral;
    bend.push(angle-previous);previous=angle;
   }
   return {joints,landmarks,bend,spread,id:d+1};
  });
  const guide=xyz.slice();
  for(const j of handPoints){
   if(xyz[j]*side<0)continue;
   const pt=[xyz[j],xyz[j+1],xyz[j+2]],position=bench(pt);
   let sum=[0,0,0],total=0;
   for(const {joints,landmarks,bend,spread,id} of chains){
    const digit=fingers[j/3];
    if(digit&&digit!==id)continue;
    if(!digit&&id===1&&pt[1]<(rook?.800:.815))continue;
    let near=Infinity;
    for(let i=0;i<3;i++){
     const a=V.sub(pt,landmarks[i]),b=V.sub(landmarks[i+1],landmarks[i]);
     const d=V.sub(a,V.mul(b,clamp(V.dot(a,b)/V.dot(b,b),0,1)));
     near=Math.min(near,V.dot(d,d));
    }
    if(near>.0016)continue;
    let [x,y,z]=position;
    for(let i=2;i>=0;i--){
     const [u,v,w]=joints[i],f=1-ease(pt[1],landmarks[i][1]-.012,landmarks[i][1]+.012);
     const a=y-v,b=z-w,c=Math.cos(bend[i]*f),s=Math.sin(bend[i]*f);
     y=v+c*a+s*b;z=w+c*b-s*a;
     if(!i){
      const dx=x-u,dz=z-w,c=Math.cos(f*spread),s=Math.sin(f*spread);
      x=u+dx*c+dz*s;z=w+dz*c-dx*s;
     }
    }
    const web=digit?1:id===1?ease(pt[1],rook?.800:.815,rook?.815:.830):1;
    const weight=web/(near+.000024)**3;
    if(id===1){
     const load=1-ease(pt[1],rook?.799:.814,rook?.863:.880);
     x-=side*load*.008;
     y-=load*.001;
     z-=load*.002;
    }
    sum=V.add(sum,V.mul([x,y,z],weight));total+=weight;
   }
   if(!total)continue;
   for(let k=0;k<3;k++)guide[j+k]=wrist[k]+V.dot(axes[k],sum)/total;
  }
  return {guide,pitch,roll,axes,wrist,side};
}

// The tip of Kade's thumb starts inside the index. Open the web
// before fitting the index to the key, and bake the pigment afterwards.
// Only the separate hand chart participates. Leave its wrist rim fixed.
export function fitKadeThumb(bytes,fingers,verts,hand){
 const math=game()('({V,clamp,mountToWorld,smoothStep,motorCast})');
 const data=math.motorCast.install('kade',bytes);
 for(let i=0;i<data.palm.length;i++)if(verts[i*10+9]!==hand)data.palm[i]=0;
 const {patch}=fitPose(data,fingers,math,'slide');
 for(let j=0;j<patch.length;j+=8)patch.copy(verts,10*patch.readUInt16LE(j),j+2,j+8);
}

// Export just the bracing palm. Keep the original coordinates for UVs,
// contact fitting and reuse of the same neutral study in another action.
export function bakeSupport(role,bytes,fingers){
 const math=game()('({V,clamp,mountToWorld,smoothStep,motorCast})');
 const data=math.motorCast.install(role,bytes);
 const support=fitPose(data,fingers,math,'support');
 if(role!=='rook')return support;
 const fist=process.env.ROOK_LISTENING_FIST==='1';
 if(fist)support.support.fist=true;
 const open=fitPose(data,fingers,math,fist?'fist':'open'),point=fitPose(data,fingers,math,'point');
 if(open.patch.length!==point.patch.length)throw Error('Inconsistent pointing hand');
 support.support.working=open.patch.length/8;
 support.patch=Buffer.concat([support.patch,open.patch,point.patch]);
 return support;
}
// On the source-resolution hands, the support and fist solves fold
// adjacent rings into each other at three small patches. Locate them
// in neutral mm, independent of packed vertex ordering. Relax along
// triangle edges only, so touching but separate fingers stay separate.
function relaxCreases(points,tri,ids,xyz,centres){
 const neighbours=new Map();
 for(const [i,id] of ids.entries()){
  const d=Math.min(...centres.map(c=>Math.hypot(...c.map((x,k)=>1000*xyz[3*id+k]-x))));
  if(d<12)neighbours.set(i,{weight:.55*(1-(d/12)**2)**2,ring:new Set()});
 }
 for(const t of tri)for(let k=0;k<3;k++)neighbours.get(t[k])?.ring.add(t[(k+1)%3]);
 for(let pass=0;pass<2;pass++){
  const before=points.slice();
  for(const [i,{weight,ring}] of neighbours)if(ring.size){
   points[i]=before[i].map((x,k)=>{
    let sum=0;
    for(const j of ring)sum+=before[j][k]-x;
    return x+weight*sum/ring.size;
   });
  }
 }
}
function fitPose(data,fingers,math,pose){
 const {guide,pitch,roll,axes,wrist,side}=fitSupport(data,fingers,math,pose);
 const {role}=data;
 const {xyz,palm,mesh:{castIndex}}=data;
 const ids=[],digits=[],base=[],target=[],tri=[];
 const indices=new Map();
 const q=(p,i)=>wrist.map((_,k)=>wrist.reduce((s,x,t)=>s+1000*(p[3*i+t]-x)*axes[t][k],0));
 for(const [i,ok] of palm.entries())if(ok&&xyz[3*i]*side>0){
  indices.set(i,ids.length);ids.push(i);digits.push(fingers[i]);
  base.push(q(xyz,i));target.push(q(guide,i));
 }
 for(let i=0;i<castIndex.length;i+=3){
  const face=[0,1,2].map(k=>indices.get(castIndex[i+k]));
  if(!face.includes(undefined))tri.push(face);
 }
 const script=fileURLToPath(new URL('fit-motor-support.py',import.meta.url));
 // Large hand fits can stall in the synchronous stdin pipe on macOS.
 // Give the solver a seekable input and always discard the fitting data.
 const dir=mkdtempSync(join(tmpdir(),'rook-hand-')),path=join(dir,'input.json');
 let fd,result;
 try{
  writeFileSync(path,JSON.stringify({role,base,target,tri,digits,axes,side,pose}));
  fd=openSync(path,'r');
  result=execFileSync(process.env.ROOK_PYTHON||'python3',[script],{
   stdio:[fd,'pipe','pipe'],encoding:'utf8',maxBuffer:8*1024*1024
  });
 }finally{
  if(fd!==undefined)closeSync(fd);
  rmSync(dir,{recursive:true,force:true});
 }
 const points=JSON.parse(result),patch=Buffer.alloc(8*ids.length);
 if(points.length!==ids.length)throw Error('Incomplete palm solve');
 if(data.meta.fine){
  if(pose==='fist')relaxCreases(points,tri,ids,xyz,[[187,746,90],[210,817,65]]);
  if(role==='kade'&&pose==='support')relaxCreases(points,tri,ids,xyz,[[-224,817,62]]);
 }
 for(const [j,id] of ids.entries()){
  patch.writeUInt16LE(id,8*j);
  for(let k=0;k<3;k++){
   const v=wrist[k]+math.V.dot(axes[k],points[j])*.001;
   if(!Number.isFinite(v))throw Error('Invalid support vertex');
   patch.writeInt16LE(Math.round(v*10000),8*j+2*k+2);
  }
 }
 return {support:{pitch,roll,count:ids.length,side:role==='rook'?side:undefined},patch};
}
