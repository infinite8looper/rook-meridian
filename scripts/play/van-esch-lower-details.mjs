import {grid,cord} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {clothRay} from './tailor-twill.mjs';
import {legAxis,mix,turnup,ease,tau} from './van-esch-lower.mjs';

export function tools(parts,layer){
 function cloth(name,kind,w,h,point,flip=false){
  const m=grid(name,kind,layer,w,h,point,flip);
  parts.push(m);
  return m;
 }
 function turn(name,kind,w,h,fn,flip=false){
  cloth(name,kind,w,h,(u,v)=>fn(u,v,1),flip);
  for(const e of [0,1]){
   cloth(name+' return','crease',h,1,(u,v)=>fn(e,u,v),flip===!!e);
   cloth(name+' return','crease',w,1,(u,v)=>fn(u,e,v),flip!==!!e);
  }
 }
 function piping(name,kind,n,fn,r){
  const points=Array.from({length:n+1},(_,i)=>fn(i/n));
  parts.push(cord(name,kind,layer,points,r));
 }
 return {cloth,turn,piping};
}
export function trouserDetails(parts,shell){
 const {turn,piping}=tools(parts,'trousers');
 const back=depthField({...shell,vertices:shell.vertices.map(([x,y,z])=>[x,y,-z])});
 const front=depthField(shell),ray=clothRay(shell);
 const side=(s,y,a,h)=>{
  const [x,z]=legAxis(y);
  return ray(s*x,y,z,s*Math.sin(a),Math.cos(a),h);
 };
 for(const s of [-1,1]){
  // The turned bottom edge slopes across the boot. Iterate the ray
  // height from above so every sample remains within the trouser leg.
  const turnPoint=(u,v,t)=>{
   const a=tau*u;
   let h=164+28*v,p;
   for(let i=0;i<5;i++){
    p=side(s,h,a,t*3.4-.6);
    h=turnup(p[0],p[2])+2+27*v;
   }
   return p;
  };
  turn('Folded cuff','cuff',80,8,turnPoint,s<0);
  for(const v of [.095,.843,.951])piping('Turn-up seam',v===.951?'crease':'thread',80,u=>turnPoint(u,v,1),.89);
  const pocket=(u,v,t)=>{
   const x=s*(50+u*99+2*v);
   const y=mix(731+25*Math.abs(2*u-1),838-4*u,v);
   return [x,y,-back(x,y)-t*3.98+.52];
  };
  turn('Spade pocket','bag',45,32,pocket,s>0);
  for(const v of [.026,.087,.825]){
   piping('Pocket rim','thread',46,u=>pocket(.03+u*.94,v,1),.84);
  }
  for(const u of [.026,.077,.92,.97])piping('Pocket edge','thread',38,v=>pocket(u,v,1),.8);
  piping('Folded pocket corner','welt',44,u=>pocket(u,.01,1),1.3);
  const legSeam=(u,v,t)=>{
   const y=mix(166,815,v),a=1.68+.05*Math.sin(y*.018)+.19*(u-.5);
   return side(s,y,a,1.77*t-.22);
  };
  turn('Felled outseam','tape',4,112,legSeam,s<0);
  for(const u of [.08,.54,.91])piping('Leg stitching',u===.54?'crease':'thread',147,v=>legSeam(u,v,1),u===.54?1:.77);
  for(const i of [-1,1])piping('Inseam','crease',118,v=>side(s,166+v*543,-1.46+i*.042,1),.71);
 }
 turn('Fly shield','drill',6,32,(u,v,t)=>{
  const x=-3+31*u,y=748+v*126+u*7;
  return [x,y,front(x,y)+t*1.8-.3];
 });
 piping('Fly topstitch','thread',26,v=>[24,762+98*v,front(24,762+98*v)+2],.85);
 const band=(u,v,t)=>{
  const a=tau*u;
  return ray(0,852+v*40,3,Math.sin(a),Math.cos(a),1.8*t-.25);
 };
 turn('Internal waistband','drill',118,6,band);
 for(const v of [.12,.88])piping('Waist topstitch','thread',118,u=>band(u,v,1),.75);
}
