import {grasp} from './beckford-fit-turn/grasp.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {vanStandingFinish} from './van-esch-standing.mjs';
import {rise} from './van-esch-shirt.mjs';

const mul=(a,b)=>a.map(x=>x*b),sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.hypot(...a),norm=a=>mul(a,1/len(a));
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const mix=(a,b,t)=>t<=0?a:t>=1?b:add(a,mul(sub(b,a),t));
const basis=(v,up)=>{
 const x=norm(v),z=norm(cross(x,up));
 return [x,cross(z,x),z];
};
const rotate=(v,b)=>[0,1,2].map(i=>b[0][i]*v[0]+b[1][i]*v[1]+b[2][i]*v[2]);
function span(a,b){
 const x=norm(a),y=norm(b),axis=cross(x,y);
 return v=>add(add(v,cross(axis,v)),mul(cross(axis,cross(axis,v)),1/(1+dot(x,y))));
}
export function solveElbow(shoulder,wrist,pole,l1,l2){
 const x=sub(wrist,shoulder),d=len(x),u=norm(x);
 if(d>l1+l2||d<Math.abs(l1-l2))throw Error('Joint out of reach');
 const a=(d*d+l1*l1-l2*l2)/(2*d),radius=Math.sqrt(l1*l1-a*a);
 const v=norm(sub(pole,mul(u,dot(u,pole))));
 return add(add(shoulder,mul(u,a)),mul(v,radius));
}
export function rig(axes,study,posture){
 const {neck,origin,chest,head}=posture;
 const place=angles=>{
  const b=axes(...angles);
  return p=>add(origin,rotate(sub(p,neck),b));
 };
 const torso=place(chest),skull=place(head);
 const joints={},arms={},frames={torso,skull};
 const orbit=study.model[0].eyes.map(o=>{
  const center=skull(mul(o,.001));
  const aim=sub([-.132,.982,-.05],center);
  const straight=rotate([0,0,1],axes(...head));
  const turn=span(straight,mix(norm(straight),norm(aim),.74));
  return p=>add(center,turn(sub(skull(p),center)));
 });
 const joint=k=>mul(study.joints[k].rest??study.joints[k].xyz,.001);
 for(const k of Object.keys(study.joints))if(k.startsWith('face-'))joints[k]=skull(joint(k));
 for(const side of ['left','right']){
  const left=side==='left',get=k=>joint(side+'-'+k),s=get('shoulder'),e=get('elbow'),w=get('wrist');
  const target=posture[side],S=torso(s),W=target.wrist;
  const E=solveElbow(S,W,target.pole,len(sub(e,s)),len(sub(w,e)));
  const upper=span(sub(e,s),sub(E,S)),lower=span(sub(w,e),sub(W,E));
  const rest=basis(sub(get('hand-9'),w),sub(get('hand-5'),get('hand-17')));
  const palm=basis(target.aim,target.thumb);
  const curl=target.curl&&grasp(get,target.curl);
  // Keep the skin fullness correction out of the skeletal transform.
  // The same rigid palm frame drives all twenty finger segments.
  const palmAt=offset=>add(W,rotate(rest.map(v=>dot(v,offset)),palm));
  const bones=frames[side]={
   upper:p=>add(E,upper(sub(p,e))),lower:p=>add(E,lower(sub(p,e))),
   hand:p=>palmAt(sub(p,w))
  };
  const hand=p=>{
   const offset=sub(p,w);
   const filled=add(offset,mul([offset[0],0,offset[2]],.14*rise((.068-Math.abs(offset[1]))/.055)));
   return palmAt(filled);
  };
  joints[side+'-shoulder']=bones.upper(s);joints[side+'-elbow']=bones.lower(e);joints[side+'-wrist']=bones.hand(w);
  for(let i=0;i<=20;i++)joints[side+'-hand-'+i]=bones.hand(curl?curl.pivot(i):get('hand-'+i));
  arms[left?-1:1]=(p,skin)=>{
   const t=rise(((e[1]-p[1])+.052)/.104);
   // The cut on the survey coat slants along the back of the wrist.
   // Ease that bias into the forearm. Keep buttons and the wrist tab
   // on the same surface as the coat, with a gently rounded opening.
   const opening=!skin?rise((.957-p[1])/.075):0;
   const bind=opening?add(w,[(p[0]-w[0])*(1-.065*opening),
     p[1]-w[1]+(.008-.18*(p[2]-w[2]))*opening,(p[2]-w[2])*(1-.109*opening)]):p;
   const q=mix(bones.upper(bind),bones.lower(bind),t);
   return skin?mix(q,hand(curl?curl.skin(p):p),rise((w[1]+.038-p[1])/.067)):q;
  };
 }
 const lift=(q,low)=>q[1]<low+.003?[q[0],low+.003*Math.exp((q[1]-low-.003)/.003),q[2]]:q;
 function pose(m,point,i){
  const [x,y]=point,a=Math.abs(x),p=mul(point,.001);
  if(m.layer==='hair')return skull(p);
  if(m.kind==='eye')return orbit[x>0?0:1](p);
  const skin=m.layer==='base'||m.layer==='hands';
  if(skin&&y>1410){
   const q=mix(torso(p),skull(p),rise((y-1440)/74));
   return q;
  }
  if(m.group==='nail')return arms[x<0?-1:1](p,true);
  const b=torso(p);
  if(!skin&&m.layer!=='coat')return b;
  let weight=0;
  if(skin)weight=study.model[0].areas[i]?.endsWith('arm')?1:0;
  else if(/sleeve|cuff|tab hem|wrist band/i.test(m.name))weight=1;
  else if(m.name.startsWith('Waxed survey coat')){
   const seam=199-27*rise((y-889)/232);
   const fade=4+56*rise((y-1095)/182);
   weight=rise(.5+(a-seam)/(2*fade));
  }
  if(!weight)return b;
  const q=arms[x<0?-1:1](p,skin);
  const support=rise((q[2]+.245)/.055)*rise((1250-y)/110);
  const seated=mix(q,lift(q,.821),support);
  return mix(b,seated,weight*rise((1440-y)/169));
 }
 return {pose,joints,frames};
}
export function cameraPoint(camera,f,width,height){
 return point=>{
  const v=sub(point,camera.eye);
  const [x,y,z]=camera.basis.map(b=>dot(b,v));
  return [width*.5+f*x/z,height*.5-f*y/z,8000-z*1000];
 };
}
export function scientist(axes,study,posture,state,n=1){
 const W=1672*n,H=941*n,{room,raster,f}=state;
 const meshes=study.display(()=>true,()=>[1,1],W,H);
 const rigged=rig(axes,study,posture);
 // Van's neutral form is the colour-coded fitting shell under the clothes.
 // Keep the exposed neck, sharing its skin material with the jaw.
 const [skin,form]=meshes;
 skin.triangles=skin.triangles.concat(form.triangles.filter(t=>t.some(i=>skin.vertices[i][1]>1435)));
 form.triangles=[];
 const project=cameraPoint(room.camera,f,W,H),points=new WeakMap();
 for(const m of meshes)for(const [i,p] of m.vertices.entries())if(!points.has(p))points.set(p,rigged.pose(m,p,i));
 const S=Math.sin(posture.head[0]),C=Math.cos(posture.head[0]);
 const pixels=shadeConstruction(meshes,p=>project(points.get(p)),study.colors,W,H,S,C,(...args)=>{
  vanStandingFinish(...args,study.sheets,study.views,true,S,C,1.2*n,study.model[0]);
  const [,p,ids,xyz,d]=args,rgba=raster.frame.data;
  for(let i=0;i<d.length;i++){
   const j=4*i;
   if(!d[i]||1000*d[i]<=raster.depth[i]){
    p[j]=rgba[j];p[j+1]=rgba[j+1];p[j+2]=rgba[j+2];
   }
   else{
    raster.depth[i]=d[i]*1000;
    const m=meshes[ids[i]],coat=m.layer==='coat',f=coat?.78:m.kind==='skin'?.79:.96;
    p[j]*=f;p[j+1]*=f*.93;p[j+2]*=f*.88;
   }
   p[j+3]=255;
  }
 });
 return {pixels,joints:rigged.joints,points,meshes};
}
