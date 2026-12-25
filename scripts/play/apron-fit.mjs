import {readFileSync} from 'node:fs';
export const guide=JSON.parse(readFileSync(new URL('../../docs/reference/hearth-apron/footboard.json',import.meta.url)));

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const mount=({pos,basis,scale},p)=>pos.map((v,i)=>v+scale*(p[0]*basis[0][i]+p[1]*basis[1][i]+p[2]*basis[2][i]));

export function project(cam,p){
 const d=p.map((x,i)=>x-cam.eye[i]),f=.5*guide.height/Math.tan(cam.fov/2)/dot(cam.basis[2],d);
 return [.5*guide.width+f*dot(cam.basis[0],d),.5*guide.height-f*dot(cam.basis[1],d)];
}

export function landmarks({cart:{z},meshes}){
 const marks={
  headFarWheel:[-.338,.138,z-.83],headNearWheel:[.338,.138,z-.83],footNearWheel:[.338,.138,z+.83],
  headRail:[.338,1.036,z-.53],footRail:[.338,1.036,z+.48]
 };
 for(const role of ['porter','orderly','patient','rook']){
  const head=meshes.find(m=>m.key==='arrival head '+role);
  marks[role+'Head']=mount(head,head.centre||[0,.16,0]);
 }
 for(const [role,end] of [['porter',-1],['orderly',1]]){
  for(const side of [-1,1])marks[role+(side<0?'Far':'Near')]=[side*.18,.98,z+end*1.07];
 }
 return marks;
}

// Distance from a rendered glove vertex to a finite 34 mm radius grip.
// Axial overhang beyond its 162 mm length cannot count as contact.
export function gripDistance([x,y,z],[cx,cy,cz]){
 const radial=Math.hypot(y-cy,z-cz)-.034,axial=Math.abs(x-cx)-.081;
 return 1000*(Math.min(0,Math.max(radial,axial))+Math.hypot(Math.max(0,radial),Math.max(0,axial)));
}

export function grips(scene){
 const output={},marks=landmarks(scene);
 for(const role of ['porter','orderly'])for(const side of [-1,1]){
  const name=role+(side<0?'Far':'Near'),goal=marks[name];
  const arm=scene.meshes.find(m=>m.key==='arrival forearm '+role+side);
  const {p,palmStart,thumbStart,fingers}=arm.build();
  if(!(palmStart>0&&thumbStart>palmStart))throw Error('No glove groups for '+name);
  const minimum=[Infinity,Infinity],digits=[];
  for(let i=palmStart;i<p.length;i+=3){
   const q=mount(arm,[p[i],p[i+1],p[i+2]]),part=+(i>=thumbStart);
   const gap=gripDistance(q,goal);
   minimum[part]=Math.min(minimum[part],gap);
   if(fingers&&i>=fingers[0]){
    const digit=fingers.findLastIndex(v=>v<=i);
    digits[digit]=Math.min(digits[digit]??Infinity,gap);
   }
  }
  output[name]={fingersMm:minimum[0],thumbMm:minimum[1],digits};
 }
 return output;
}

export function compare(cam,marks){
 const rows={};
 for(const [id,goal] of Object.entries(guide.marks)){
  const seen=project(cam,marks[id]),delta=seen.map((x,k)=>x-goal[k]);
  rows[id]={goal,seen,error:Math.hypot(...delta)};
 }
 const rms=Math.sqrt(Object.values(rows).reduce((s,r)=>s+r.error**2,0)/Object.keys(rows).length);
 return {rms,rows};
}

// Weighted three-dimensional camera registration. Constrain focal length
// and translation so the keys can share one camera on the cart's dolly.
export function lens(run,cart,params){
 const [x,y,z,yaw,pitch,fov]=params;
 return run('lookAt')([x,y,cart.z+z],[x- Math.cos(yaw),y+Math.tan(pitch),cart.z+z+Math.sin(yaw)],fov);
}
export function fitLens(run,scene){
 const marks=landmarks(scene),f=scene.cam.basis[2];
 const start=[...scene.cam.eye,Math.atan2(f[2],-f[0]),Math.asin(f[1]),scene.cam.fov];
 start[2]-=scene.cart.z;
 const prior=[.32,.15,.38,.21,.15,.13];
 const loss=p=>{
  const camera=lens(run,scene.cart,p);
  const values=Object.entries(marks).flatMap(([name,q])=>project(camera,q).map((x,i)=>x-guide.marks[name][i]));
  return values.concat(p.map((x,i)=>25*(x-start[i])/prior[i]));
 };
 let pose=start;
 for(let k=0;k<10;k++){
  const y=loss(pose);
  const jac=pose.map((_,i)=>loss(pose.map((x,j)=>x+(i===j?.00001:0))).map((v,j)=>(v-y[j])/.00001));
  const mul=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  const a=jac.map(c=>[...jac.map(d=>mul(c,d)),-mul(c,y)]);
  for(let i=0;i<a.length;i++){
   a[i]=a[i].map(x=>x/a[i][i]);
   for(let j=0;j<a.length;j++)if(i!==j)a[j]=a[j].map((x,l)=>x-a[j][i]*a[i][l]);
  }
  pose=pose.map((x,i)=>x+a[i].at(-1));
 }
 return pose;
}
