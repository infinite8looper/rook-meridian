import {depthField} from './cast-strands.mjs';
import {refineSkin} from './cast-subdivide.mjs';
import {bell as g,ease as s} from './port-watch-shirt.mjs';
import {cuff} from './port-watch-shirt.mjs';

// Distal fans on the CC0 topology in the 04 pose, ordered from thumb to little finger.
const fingers=['thumb','index','middle','ring','pinky'];
const beds={right:[2776,2078,2270,2462,2654],left:[9444,8746,8938,9130,9322]};
const diff=(p,q)=>p.map((x,i)=>x-q[i]);
const mix=(p,q,a)=>p.map((x,i)=>x+(q[i]-x)*a);
const unit=p=>p.map(x=>x/Math.hypot(...p));
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const dot=([a,b,c],[x,y,z])=>a*x+b*y+c*z;
const round=p=>p.map(x=>+x.toFixed(4));

// The 04 chains fan noticeably toward the index. Follow the measured
// knuckle heights rather than projecting a horizontal row onto the skin.
export function tendons(digits,x,y,z){
 const side=x>0?'right':'left',a=Math.abs(x),wrist=x>0?61:56;
 const delta=a-(x>0?233:226)+.44*(z-wrist);
 const back=s(delta/22)*s((cuff(x,z)-y-2)/12);
 let ridge=0,trough=0,knuckle=0;
 for(let i=1;i<5;i++){
  const [p,q]=digits[side+'-'+fingers[i]],height=y-p[1],gap=z-p[2];
  const span=cuff(x,wrist)-p[1]+33;
  const line=gap-(wrist-p[2])*height/span+1.04*Math.cos(.128*height+1.04*i);
  const visible=s((height+1)/13)*s((56-height)/27);
  ridge+=visible*g(line/3.72);
  trough+=visible*g((line-5.4)/2.6);
  knuckle+=g(height/8.7)*g(gap/7.59)+.55*g((y-q[1])/6.4)*g((z-q[2])/5.34);
 }
 return [ridge*back,trough*back,knuckle*back];
}

function nailFrame(surface,side,i){
 const id=beds[side][i],at=k=>surface.vertices[id+k],key=side+'-'+fingers[i];
 const base=mix(at(-10),at(-3),.5),tip=mix(at(-9),at(-1),.5),span=diff(at(-5),at(-4));
 const along=diff(tip,base),t=unit(along),axis=surface.digits[key];
 const outside=diff(at(0),mix(axis[2],axis[3],.65));
 let n=unit(cross(span,t));
 if(dot(n,outside)<0)n=n.map(v=>-v);
 const u=cross(t,n);
 return {key,n,t,u,centre:mix(base,tip,[.497,.481,.509,.48,.51][i]),width:Math.abs(dot(u,span))*[.963,.947,.969,.937,.944][i],
  length:Math.hypot(...along)*[.969,.964,.944,.98,.943][i]};
}
const taper=v=>1+.042*v-.116*v*v;
export function nailUV(frame,x,y,z){
 const {centre,u,t,width,length}=frame,p=diff([x,y,z],centre);
 const v=2*dot(p,t)/length,h=2*dot(p,u)/(width*taper(v));
 return [h,v,(Math.abs(h)**3.1+Math.abs(v)**3.1)**(1/3.1)];
}
function nail(surface,frame){
 const {centre,n,u,t,key,width,length}=frame;
 const coords=new Map(),local=[],faces=[];
 for(const tri of surface.triangles){
  const [a,b,c]=surface.vertices[tri[0]];
  if(Math.abs(a-centre[0])>14||Math.abs(b-centre[1])>14||Math.abs(c-centre[2])>14)continue;
  const q=tri.map(j=>{
   if(!coords.has(j)){
    const p=diff(surface.vertices[j],centre);
    coords.set(j,local.push([dot(p,u),dot(p,t),dot(p,n)])-1);
   }
   return coords.get(j);
  });
  if(q.every(i=>local[i][2]>-4.5&&local[i][2]<2.94))faces.push(q);
 }
 const zAt=depthField({vertices:local,triangles:faces});
 const vertices=[],triangles=[],rise=[10,0];
 function add(x,y,r){
  const a=x*taper(y)*width*.5,b=y*length*.5,d=zAt(a,b);
  if(!Number.isFinite(d))throw Error('Missing nail bed '+key);
  const relief=.122+.252*(1-r*r)+.093*s((y+.24)/.81)+.018*g((x+.18)/.52);
  rise[0]=Math.min(rise[0],relief);rise[1]=Math.max(rise[1],relief);
  vertices.push(round(centre.map((v,k)=>v+u[k]*a+t[k]*b+n[k]*(d+relief))));
 }
 const count=60,curve=v=>Math.sign(v)*Math.abs(v)**(2/3.1);
 add(0,0,0);
 for(let j=0;j<12;j++)for(let i=0;i<count;i++){
  const r=(j+1)/12,a=i*2*Math.PI/count;
  add(r*curve(Math.cos(a)),r*curve(Math.sin(a)),r);
  const p=1+j*count+i,q=1+j*count+(i+1)%count;
  if(j===0)triangles.push([0,p,q]);
  else triangles.push([p-count,p,q],[p-count,q,q-count]);
 }
 return {name:key,layer:'hands',kind:'nail',vertices,triangles,frame,rise};
}

export function fitHands(skin){
 const surface=refineSkin(skin,([x,y,z],i)=>skin.areas[i].endsWith('arm')&&y<915?.59*s((cuff(x,z)-y)/29):null);
 surface.vertices=surface.vertices.map((p,i)=>{
  const [x,y,z]=p;
  if(!surface.areas[i].endsWith('arm')||y>=cuff(x,z))return p;
  const [r,f,b]=tendons(skin.digits,x,y,z);
  return round([x+Math.sign(x)*(.47*r-.104*f+.78*b),y,z]);
 });
 const nails=Object.keys(beds).flatMap(side=>fingers.map((_,i)=>nail(surface,nailFrame(surface,side,i))));
 return {surface,nails};
}

// The standing viewer embeds precisely these functions in its own scope.
export function handFrameSource(){
 return ['const fingers='+JSON.stringify(fingers)+';', 'const diff='+diff+';', 'const dot='+dot+';',
  'const taper='+taper+';',nailUV,tendons].join('\n');
}
