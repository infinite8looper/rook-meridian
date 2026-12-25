import {depthField} from './cast-strands.mjs';

// The child donor already has nail folds. Use their original vertex
// identifiers on the fitted 04 surface so that each finger supplies
// its own inclination, width, length and free edge.
const landmarks={
 thumb:[2766,2767,2771,2772],
 index:[2068,2980,2073,2074],
 middle:[2260,3019,2265,2266],
 ring:[2452,3058,2457,2458],
 pinky:[2644,3097,2649,2650]
};
export const sub=(a,b)=>a.map((x,i)=>x-b[i]);
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const unit=v=>v.map(x=>x/Math.hypot(...v));
export const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const signed=x=>Math.sign(x)*Math.abs(x)**.68;
function measure(skin,digit,side){
 const id=side+'-'+digit;
 const [a,b,left,right]=landmarks[digit].map(k=>skin.vertices[k+(side==='left'?6668:0)]);
 const t=unit(sub(b,a)),width=sub(right,left);
 const centre=a.map((x,i)=>(x+b[i])*.5);
 let n=unit(cross(width,t));
 const finger=skin.digits[id];
 const pad=finger[3].map((x,i)=>x+.3*(finger[2][i]-x));
 if(dot(sub(centre,pad),n)<0)n=n.map(x=>-x);
 const u=unit(cross(t,n));
 if(Math.hypot(...sub(b,finger[3]))>8)throw Error('Check child nail landmark '+id);
 return {id,t,n,u,centre,width:Math.abs(dot(width,u))*.885,length:Math.hypot(...sub(b,a))*.927};
}
export function localPlate({centre,t,u,width,length},x,y,z){
 const X=x-centre[0],Y=y-centre[1],Z=z-centre[2];
 const v=2*(X*t[0]+Y*t[1]+Z*t[2])/length;
 const s=2*(X*u[0]+Y*u[1]+Z*u[2])/(width*(1-.085*v));
 return {v,s,r:(Math.abs(v)**2.94+Math.abs(s)**2.94)**.34};
}
function plate(f,skin){
 const {centre,t,u,n,width,length,id}=f;
 const points=new Map(),vertices=[],triangles=[];
 for(const tri of skin.triangles){
  if(!tri.some(i=>{
   const [x,y,z]=skin.vertices[i];
   return Math.abs(y-centre[1])<11&&Math.abs(x-centre[0])<11&&Math.abs(z-centre[2])<11;
  }))continue;
  const local=tri.map(i=>{
   if(!points.has(i)){
    const p=sub(skin.vertices[i],centre);
    points.set(i,vertices.push([dot(u,p),dot(t,p),dot(n,p)])-1);
   }
   return points.get(i);
  });
  if(local.every(i=>vertices[i][2]<3&&vertices[i][2]>-4.2))triangles.push(local);
 }
 const bed=depthField({vertices,triangles});
 const panel={name:id,kind:'nail',layer:'hands',frame:f,vertices:[],triangles:[]};
 const nEdge=32;
 panel.lift=[Infinity,-Infinity];
 function locate(h,v){
  const x=h*width*.5*(1-.085*v),y=v*length*.5;
  const d=bed(x,y),r=(Math.abs(h)**2.94+Math.abs(v)**2.94)**.34;
  if(!Number.isFinite(d))throw Error('Lost nail surface at '+id+' '+x+' '+y);
  const z=d+.126+.245*(1-r*r)+.035*v;
  panel.lift[0]=Math.min(panel.lift[0],z-d);
  panel.lift[1]=Math.max(panel.lift[1],z-d);
  return centre.map((p,i)=>p+u[i]*x+t[i]*y+n[i]*z);
 }
 panel.vertices.push(locate(0,0));
 for(let j=1;j<=12;j++)for(let i=0;i<nEdge;i++){
  const a=i*2*Math.PI/nEdge,r=j/12;
  const k=panel.vertices.push(locate(r*signed(Math.cos(a)),r*signed(Math.sin(a))))-1;
  const b=i===nEdge-1?k+1-nEdge:k+1;
  if(j===1)panel.triangles.push([0,k,b]);
  else panel.triangles.push([k-nEdge,k,b],[k-nEdge,b,b-nEdge]);
 }
 return panel;
}
export function daughterNails(skin){
 return ['right','left'].flatMap(side=>Object.keys(landmarks).map(digit=>plate(measure(skin,digit,side),skin)));
}
