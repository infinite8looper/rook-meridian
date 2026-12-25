import {refineSkin} from './cast-subdivide.mjs';
import {depthField} from './cast-strands.mjs';

// Centres of the distal beds on Van Esch 04. Derive the free edge,
// matrix, side folds and plate tilt from each finger's own local fan.
const centres={
 right:[2776,2078,2270,2462,2654],left:[9444,8746,8938,9130,9322]
};
const labels=['thumb','index','middle','ring','pinky'];
export const difference=(a,b)=>a.map((x,k)=>x-b[k]);
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const unit=p=>p.map(x=>x/Math.hypot(...p));
const blend=(p,q,t=.5)=>p.map((x,k)=>x*(1-t)+q[k]*t);
export const bell=x=>Math.exp(-x*x);
export const fade=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const round=p=>p.map(x=>+x.toFixed(4));

function frame(skin,key,k){
 const target=skin.digits[key],p=i=>skin.vertices[k+i];
 const base=blend(p(-10),p(-3)),end=blend(p(-9),p(-1));
 const span=difference(p(-5),p(-4)),along=difference(end,base);
 const centre=blend(base,end,.476),t=unit(along);
 let n=unit(cross(span,t));
 const axis=blend(target[2],target[3],.67);
 if(dot(n,difference(p(0),axis))<0)n=n.map(v=>-v);
 const u=cross(t,n);
 return {key,centre,n,t,u,width:Math.abs(dot(u,span))*.91,length:Math.hypot(...along)*.976};
}
export function nailSpace(f,x,y,z){
 const [a,b,c]=f.centre;
 const s=x-a,t=y-b,r=z-c;
 const v=(s*f.t[0]+t*f.t[1]+r*f.t[2])*2/f.length;
 const h=(s*f.u[0]+t*f.u[1]+r*f.u[2])*2/(f.width*(1+.04*v));
 return [h,v,(Math.abs(h)**3.2+Math.abs(v)**3.2)**.3125];
}

function plate(surface,f){
 const {centre,n,t,u,width,length,key}=f;
 const table=new Map(),vertices=[],triangles=[];
 for(const tri of surface.triangles){
  if(!tri.some(i=>{
   const p=surface.vertices[i];
   return Math.abs(p[1]-centre[1])<11&&Math.abs(p[2]-centre[2])<11&&Math.abs(p[0]-centre[0])<11;
  }))continue;
  const face=tri.map(i=>{
   if(!table.has(i)){
    const q=difference(surface.vertices[i],centre);
    table.set(i,vertices.push([dot(u,q),dot(t,q),dot(n,q)])-1);
   }
   return table.get(i);
  });
  if(face.every(i=>vertices[i][2]>-4.7&&vertices[i][2]<2.76))triangles.push(face);
 }
 const depth=depthField({vertices,triangles});
 const m={kind:'nail',layer:'hands',name:key,frame:f,vertices:[],triangles:[],rise:[9,0]};
 const w=48,rings=11;
 function vertex(s,v,d){
  const x=width*s*(1+.04*v)/2,y=length*v/2;
  const z=depth(x,y);
  if(!Number.isFinite(z))throw Error('Nail escaped bed '+key);
  const h=.122+.31*(1-d*d)+.05*fade(v/.82)+.026*bell(s/.5);
  m.rise=[Math.min(h,m.rise[0]),Math.max(h,m.rise[1])];
  m.vertices.push(round(centre.map((c,k)=>c+n[k]*(z+h)+t[k]*y+u[k]*x)));
 }
 vertex(0,0,0);
 const curve=x=>Math.sign(x)*Math.abs(x)**.625;
 for(let j=0;j<rings;j++){
  const d=(j+1)/rings;
  for(let i=0;i<w;i++){
   const a=i*2*Math.PI/w;
   vertex(curve(Math.cos(a))*d,curve(Math.sin(a))*d,d);
   const p=1+j*w+i,q=1+j*w+(i+1)%w;
   if(!j)m.triangles.push([0,p,q]);
   else m.triangles.push([p-w,p,q],[p-w,q,q-w]);
  }
 }
 return m;
}

// Extensors separate towards the four metacarpal heads. Leave the
// thumbnail and curled pads alone. The wrist fades into its 04 ring.
export function dorsum(digits,x,y,z){
 const a=Math.abs(x),s=x>0?'right':'left';
 const back=fade((a-237)/25),wrist=x>0?47:32;
 let cord=0,sulcus=0,joint=0;
 for(let i=1;i<=4;i++){
  const [p,q]=digits[s+'-'+labels[i]],d=y-p[1];
  const path=p[2]+.63*(wrist-p[2])*d/70+1.1*Math.sin(d*.09+i);
  const span=bell((d-31)/31)*fade((d+6)/14);
  cord+=span*bell((z-path)/4.15);
  sulcus+=span*bell((z-path-5.2)/2.16);
  joint+=bell(d/8.2)*bell((z-p[2])/7)+.68*bell((y-q[1])/4.35)*bell((z-q[2])/6);
 }
 return [back*cord,back*sulcus,back*joint];
}
export function fitHands(skin){
 const surface=refineSkin(skin,(p,i)=>p[1]<876&&skin.areas[i].endsWith('arm')?.49*fade((856-p[1])/32):null);
 surface.vertices=surface.vertices.map((p,i)=>{
  if(!surface.areas[i].endsWith('arm')||p[1]>=856)return i<skin.vertices.length?p:round(p);
  const [ridge,dip,bend]=dorsum(skin.digits,...p);
  const r=fade((843-p[1])/24)*(.655*ridge-.082*dip+.91*bend);
  return round([p[0]+Math.sign(p[0])*r,p[1],p[2]]);
 });
 const nails=[];
 for(const [side,ids] of Object.entries(centres))for(const [j,k] of ids.entries()){
  const local=frame(surface,side+'-'+labels[j],k);
  nails.push(plate(surface,local));
 }
 return {surface,nails};
}
