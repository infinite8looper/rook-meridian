import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {game} from '../game-vm.mjs';

 // Fit the supporting hand in its own worktop frame once. Uncurl
 // knuckles about the transverse palm axis and fan the fingers from
 // their roots. Work in metres throughout, independently for each hand.
function fitSupport(data,fingers,math){
  const {V,clamp,mountToWorld,smoothStep}=math;
  const ease=(v,lo,hi)=>smoothStep(clamp((v-lo)/(hi-lo),0,1));
  const {xyz,meta,handPoints,press}=data,rook=data.role==='rook',side=-press.side;
  const pitch=rook?-.43:-.45,roll=rook?-.48:.183;
  const basis=V.basis(0,pitch,roll);
  const axes=[V.mul(basis[1],side),V.mul(basis[2],-1),V.mul(basis[0],-side)];
  const wrist=data.bones[+(side>0)].w;
  const bench=q=>mountToWorld(V.sub(q,wrist),[0,0,0],axes,1);
  const chains=['thumb','index','middle','ring','pinky'].map((name,d)=>{
   const landmarks=meta.digits[(side>0?'right-':'left-')+name].map(p=>V.mul(p,.001));
   const joints=landmarks.map(bench);
   const spread=(rook?[.615,.062,.017,-.038,-.111]:[.49,.07,.018,-.048,-.128])[d]*-side;
   const heights=(rook?[[22,13,7],[14,11,8],[15,12,9],[15,12,9],[14,11,8]]:
     [[21,11,7],[14,11,8],[15,12,9],[15,12,9],[14,11,8]])[d];
   const bend=[];
   let previous=0;
   for(let i=0;i<3;i++){
    const [,dy,dz]=V.sub(joints[i+1],joints[i]);
    const length=Math.hypot(dy,dz);
    const drop=(heights[i]*.001-.038)-(i?heights[i-1]*.001-.038:joints[0][1]);
    const angle=Math.asin(clamp(drop/length,-.85,.85))-Math.atan2(dy,dz);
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
  return {guide,pitch,roll,axes,wrist};
}

// Export just the bracing palm. Keep the original coordinates for UVs,
// contact fitting and reuse of the same neutral study in another action.
export function bakeSupport(role,bytes,fingers){
 const math=game()('({V,clamp,mountToWorld,smoothStep,motorCast})');
 const data=math.motorCast.install(role,bytes);
 const {guide,pitch,roll,axes,wrist}=fitSupport(data,fingers,math);
 const {xyz,palm,press,mesh:{castIndex}}=data;
 const ids=[],digits=[],base=[],target=[],tri=[];
 const indices=new Map();
 const q=(p,i)=>wrist.map((_,k)=>wrist.reduce((s,x,t)=>s+1000*(p[3*i+t]-x)*axes[t][k],0));
 for(const [i,ok] of palm.entries())if(ok&&xyz[3*i]*press.side<0){
  indices.set(i,ids.length);ids.push(i);digits.push(fingers[i]);
  base.push(q(xyz,i));target.push(q(guide,i));
 }
 for(let i=0;i<castIndex.length;i+=3){
  const face=[0,1,2].map(k=>indices.get(castIndex[i+k]));
  if(!face.includes(undefined))tri.push(face);
 }
 const script=fileURLToPath(new URL('fit-motor-support.py',import.meta.url));
 const result=execFileSync(process.env.ROOK_PYTHON||'python3',[script],{
  input:JSON.stringify({role,base,target,tri,digits,axes}),encoding:'utf8'
 });
 const points=JSON.parse(result),patch=Buffer.alloc(8*ids.length);
 if(points.length!==ids.length)throw Error('Incomplete palm solve');
 for(const [j,id] of ids.entries()){
  patch.writeUInt16LE(id,8*j);
  for(let k=0;k<3;k++){
   const v=wrist[k]+math.V.dot(axes[k],points[j])*.001;
   if(!Number.isFinite(v))throw Error('Invalid support vertex');
   patch.writeInt16LE(Math.round(v*10000),8*j+2*k+2);
  }
 }
 return {support:{pitch,roll,count:ids.length},patch};
}
