// Offline shoulder fitting. Use the existing 33-section wrist rig and
// measure its deformed surfaces through the same lens as the rehearsal.
import {readFileSync} from 'node:fs';
import {createInterface} from 'node:readline';

const bound=x=>Math.max(0,Math.min(1,x)),ease=x=>bound(x)**2*(3-2*bound(x));
const prepared=new WeakMap();
function register(m,file){
 if(prepared.has(m))return prepared.get(m);
 const {meta,xyz,first,second,weight,role}=m;
 if(role==='kade'&&!meta.labels.includes('arm')||role==='rook'&&!meta.support?.fist)
  throw Error('Rebuild both turned cuffs and the listening fist for the cloth study');
 const bytes=readFileSync(file),offset=8+bytes.readUInt32LE(4);
 const groups=[{},{}];
 for(let i=0;i<meta.vertices;i++){
  const j=3*i,x=xyz[j],y=xyz[j+1],side=+(x>0),arm=side?8:2,slot=arm+1;
  const name=meta.labels[bytes[offset+10*i+9]];
  if(first[i]===slot||second[i]===slot)throw Error('Forearm section not remapped');
  // The upper sleeve is on the rotating yoke. Blend into the clavicle
  // across the shoulder seam. Keep the neck and centre zip on the spine.
  if(first[i]===65&&second[i]===arm)first[i]=slot;
  else if(first[i]===65&&second[i]===65&&/^(body|jacket|shirt|equipment|liner)$/.test(name)){
   second[i]=slot;
   weight[i]=ease((Math.abs(x)-.048)/.091)*ease((y-1.28)/.12);
  }
  const add=k=>(groups[side][k]??=[]).push(j);
  if(name==='sleeve'){
   if(role==='rook'&&y>1.27)add('cap');
   if(y>1.09&&y<1.17)add('elbow');
   if(y<(role==='rook'?(side?1.122:.918):(side?1.035:.921)))add('cuff');
  }
  if(name==='pauldron')add('cap');
  if(name==='hand')add('hand');
  if(name==='band')add('bracelet');
  if(/^(sleeve|band|arm|hand)$/.test(name)&&y<1.27)add('all');
 }
 prepared.set(m,groups);
 return groups;
}

function adjust(arm,controls){
 const [protraction,elevation,swivel,x=0,z=0,pitch=0,roll=0,aim=0]=controls;
 arm.clavicle=[protraction,elevation];arm.swivel=swivel;
 if(arm.wrist){
  arm.wrist[0]+=x;arm.wrist[2]+=z;
  arm.pitch=(arm.pitch??-.45)+pitch;
  arm.roll=(arm.roll??.183)+roll;
  arm.aim+=aim;
 }else{
  // The moving hand has just one extra parameter, its heading.
  arm.aim+=controls[3];
 }
}
export function drape(actor,models,wardrobe,fit,t,blend){
 const {role}=actor;
 register(models[role],wardrobe[role]);
 actor.marks.arms.forEach((arm,i)=>{
  const id=role+(i?'R':'L'),{start,end,reach}=fit[id];
  adjust(arm,end?start.map((v,k)=>v+t*(end[k]-v)+blend*reach[k]):start);
 });
}

// For each trial pose use the real rig to deform the selected vertices.
// No need for the full hall rasterizer and texture pass inside the solver.
export async function probe({cast,models,wardrobe,roomAt,V,width,height,bench,endpoint,edge}){
 const trials=new Map(),device={castRig:true,mesh(){}};
 for(const role of ['rook','kade']){
  const m=models[role],groups=register(m,wardrobe[role]);
  const samples=new Set();
  for(const group of groups)for(const points of Object.values(group))for(const j of points)samples.add(j);
  m.shadowPoints=Uint32Array.from(samples);
 }
 function sample(id,t,params){
  const role=id.slice(0,4),right=id[4]==='R';
  if(!trials.has(t))trials.set(t,roomAt(t));
  const room=trials.get(t),a=room.cast.find(c=>c.role===role);
  const {camera:{basis,eye,fov}}=room,lens=height*.5/Math.tan(fov/2);
  const axes=V.basis(a.yaw),origin=V.sub(a.pos,eye);
  const m=models[role],group=prepared.get(m)[+right],p=m.mesh.p;
  const arms=a.marks.arms.map(arm=>({...arm,wrist:arm.wrist?.slice(),clavicle:[0,0]}));
  const target=arms[+right];
  adjust(target,params);
  cast.draw({...a,marks:{...a.marks,arms}},room.age,device);
  function pixel(q){
   const d=V.dot(basis[2],q);
   return [width*.5+lens*V.dot(basis[0],q)/d,height*.5-lens*V.dot(basis[1],q)/d];
  }
  const marks={keyGap:1000,handLow:1000};
  const rim=[-Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for(const [name,indices] of Object.entries(group)){
   let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,low=Infinity;
   for(const j of indices){
    const x=origin[0]+axes[0][0]*p[j]+axes[2][0]*p[j+2];
    if(name==='all'){
     if(x+eye[0]>bench[0]&&x+eye[0]<bench[1])low=Math.min(low,(p[j+1]-bench[2])*1000);
     continue;
    }
    const z=origin[2]+axes[0][2]*p[j]+axes[2][2]*p[j+2];
    if(name==='hand'){
     const X=x+eye[0],Y=p[j+1]+a.pos[1],Z=z+eye[2];
     if(X>bench[0]&&X<bench[1])marks.handLow=Math.min(marks.handLow,1000*(Y-bench[2]));
     if(Y<endpoint[1]+.042&&X>endpoint[0]-.1)marks.keyGap=Math.min(marks.keyGap,1000*(endpoint[2]+edge-Z));
    }
    const [u,v]=pixel([x,origin[1]+p[j+1],z]);
    if(name==='hand'&&id==='rookR'&&m.xyz[j+1]<m.bones[1].w[1]+.004){
     rim[0]=Math.max(rim[0],u);rim[1]=Math.min(rim[1],v);rim[2]=Math.max(rim[2],v);
     rim[3]=Math.max(rim[3],u-v);rim[4]=Math.max(rim[4],u+v);
    }
    minX=Math.min(minX,u);minY=Math.min(minY,v);maxX=Math.max(maxX,u);maxY=Math.max(maxY,v);
   }
   if(name==='all')marks.low=low;
   else marks[name]=[minX,minY,maxX,maxY];
  }
  if(id==='rookR')marks.rim=rim;
  const {s,e,w}=m.bones[+right],arm=right?8:2;
  function joint(index,q){
   const f=m.frames[index];
   const local=[0,4,8].map(k=>f[k]*q[0]+f[k+1]*q[1]+f[k+2]*q[2]+f[k+3]);
   return V.add(origin,V.add(V.mul(axes[0],local[0]),V.add(V.mul(axes[1],local[1]),V.mul(axes[2],local[2]))));
  }
  const shoulder=joint(arm,s),elbow=joint(arm,e),wrist=joint(arm+2,w);
  marks.shoulder=pixel(shoulder);marks.bend=pixel(elbow);marks.wrist=pixel(wrist);
  const gap=(a,b)=>V.len(V.sub(a,b));
  marks.spare=(gap(s,e)+gap(e,w)-gap(shoulder,wrist))*1000;
  marks.deviation=Math.atan2(wrist[0]-elbow[0],wrist[2]-elbow[2])-target.aim;
  if(marks.deviation< -Math.PI)marks.deviation+=2*Math.PI;
  if(marks.deviation>Math.PI)marks.deviation-=2*Math.PI;
  return marks;
 }
 for await(const row of createInterface({input:process.stdin})){
  const requests=JSON.parse(row);
  process.stdout.write(JSON.stringify(requests.map(q=>sample(...q)))+'\n');
 }
}
