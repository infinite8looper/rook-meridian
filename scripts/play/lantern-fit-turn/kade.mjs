import {auditSkeleton} from '../skeleton-audit.mjs';
import {contact} from '../lantern-fit-contact.mjs';
// Use the working rig's own bind data, not an estimate from the shot.
// The digit set follows the finished, fitted hand surface. The 21 generic
// landmarks predate that fit and sit a centimetre behind her knuckles.
const names=['thumb','index','middle','ring','pinky'];
const {cos,sin,hypot,atan2}=Math;
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const rad=Math.PI/180;
const curl=[
 // Heading of each phalanx away from the long axis of the hand.
 null,[43,95,112],[45,102,124],[49,105,126],[48,104,127]
];
// A digit is an isolated connected component below the interdigital
// web. Use that topology to avoid pulling skin across neighboring bones.
export function groups(m,mair=false){
 const p=m.xyz,idx=m.mesh.castIndex,hand=new Set(m.handPoints);
 function find(height){
  const edges=new Map();
  for(let j=0;j<idx.length;j+=3){
   const i=idx[j];
   if(!hand.has(3*i)||p[3*i]<.175||p[3*i+1]>height)continue;
   for(let k=j;k<j+3;k++){
    const a=idx[k],b=idx[k===j+2?j:k+1];
    if(Math.max(p[3*a+1],p[3*b+1])>height)continue;
    if(!edges.has(a))edges.set(a,[]);
    if(!edges.has(b))edges.set(b,[]);
    edges.get(a).push(b);edges.get(b).push(a);
   }
  }
  const groups=[];
  for(const i of edges.keys()){
   const group=new Set([i]);let z=0;
   for(const u of group){
    for(const v of edges.get(u))group.add(v);
    z+=p[3*u+2];edges.delete(u);
   }
   if(group.size>200)groups.push({group,z:z/group.size});
  }
  return groups.sort((a,b)=>b.z-a.z);
 }
 const fingers=find(mair?.779:.790),[thumb]=find(.810);
 if(mair)fingers.unshift(thumb);
 if(fingers.length!==5||thumb.z<(mair?.075:.09))throw Error('Check hand topology');
 fingers[0]=thumb;
 const result=new Map();
 for(const [d,{group}] of fingers.entries())for(const i of group)result.set(i,d);
 return result;
}
const mul=(a,t)=>a.map(x=>x*t);
const unit=a=>mul(a,1/hypot(...a));
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
function axis(from,to){
 const a=unit(from),b=unit(to),k=cross(a,b),t=1/(1+dot(a,b));
 return p=>{
  const v=cross(k,p);
  return add(add(p,v),mul(cross(k,v),t));
 };
}
export function digit(chain,id,headings=curl,thumb=null){
 const joints=[chain[0]],bones=[];
 // The imported thumb is splayed. Fit its centreline to the separated
 // thumb surface, with each segment constrained to its source length.
 const thumbBind=[[.216,.828,.088],[.214,.803,.103],[.210,.781,.103]];
 const thumbCurl=[[.214,.827,.086],[.19,.819,.096],[.176,.815,.080]];
 let a=chain[0];
 for(let i=0;i<3;i++){
  const orig=sub(chain[i+1],chain[i]),length=hypot(...orig);
  const v=id||thumb?orig:mul(unit(sub(thumbBind[i],a)),length);
  const angle=id?headings[id][i]*rad:0;
  const heading=id?[ -sin(angle),-cos(angle),v[2]/length+(id===3?-.05:0) ]:sub((thumb||thumbCurl)[i],joints[i]);
  const rotate=axis(v,heading);
  const origin=joints[i],end=add(origin,rotate(v));
  bones.push({a,rotate,origin,v,d:dot(v,v)});
  joints.push(end);a=add(a,v);
 }
 return {joints,bones};
}
// Spread skin twist over the saddle and proximal thumb joint. Relative
// rotations use the parent frame. Fractional rotations keep the knuckle
// round where a Euclidean blend can fold the palm into the web.
function thumbSkin(p,{bones}){
 const {a}=bones[0],j=bones[1].a,k=bones[2].a;
 const r=axis(bones[0].v,bones[0].rotate(bones[0].v));
 const s=axis(bones[1].v,bones[1].rotate(bones[1].v));
 const unR=axis(bones[0].rotate(bones[0].v),bones[0].v);
 const unS=axis(bones[1].rotate(bones[1].v),bones[1].v);
 const rotations=[[a,r,.855,.821],[j,v=>unR(s(v)),.838,.813],[k,v=>unS(bones[2].rotate(v)),.811,.793]];
 let q=p;
 for(let i=2;i>=0;i--){
  const [pivot,turn,hi,lo]=rotations[i];
  const f=smooth((hi-p[1])/(hi-lo));
  if(f<=0)continue;
  const l=sub(q,pivot),r=turn(l);
  if(!hypot(...l))continue;
  const blend=add(mul(l,1-f),mul(r,f));
  q=add(pivot,mul(unit(blend),hypot(...l)));
 }
 return q;
}
export function skin(p,pose){
 const locations=pose.bones.map(({a,v,d,rotate,origin})=>{
  const local=sub(p,a),t=dot(local,v)/d;
  const dist=local.map((x,i)=>x-clamp(t)*v[i]);
  return {point:add(origin,rotate(local)),gap:dot(dist,dist),t};
 });
 const distance=Math.min(...locations.map(q=>q.gap));
 if(distance>.0018)return null;
 // Extrapolate each rigid frame a few mm through the neighboring fold.
 // Blend only at the hinge and through the web between adjacent fingers.
 let q=p;
 for(let i=0;i<3;i++){
  const {point,t}=locations[i],width=(i?.006:.011)/Math.sqrt(pose.bones[i].d);
  const f=smooth(.5+.5*t/width);
  if(i&&locations[i-1].t<.5||!f)break;
  q=q.map((x,k)=>x+f*(point[k]-x));
 }
 return {point:q,weight:1/(distance+.000022)**5,distance};
}
export const brace={elbow:[.441,.954,-.222],wrist:[.305,1.082,-.063],angles:[-.5162,.1379,-.3585],clavicle:[.11142810005557215,.06774750521399671]};
export const steel={x:.2407,z:-.020,top:1.06582,r:.025};
export function grip(m){
 const {digits,joints}=m.meta;
 const rest={shoulder:joints['right-shoulder'],elbow:joints['right-elbow'],wrist:joints['right-wrist']};
 const s=rest.shoulder;
 rest.sternum=[.021,s[1]-.022,s[2]+.072];
 // Restore the actual bind joint, not the motor-pool cuff centre.
 m.bones[1].w=rest.wrist.slice();
 const edges=[['sternum','shoulder'],['shoulder','elbow'],['elbow','wrist']];
 const posed={};
 const chains=names.map((name,id)=>{
  const points=digits['right-'+name].map(p=>p.map(v=>v*.001));
  const pose=digit(points,id);
  for(let i=0;i<4;i++){
   const key=name+i;
   rest[key]=points[i];posed[key]=pose.joints[i];
   edges.push([i?name+(i-1):'wrist',key]);
  }
  return pose;
 });
 const p=m.support.rest,classes=groups(m);
 for(const j of m.handPoints){
  if(m.xyz[j]<0)continue;
  const v=Array.from(m.xyz.subarray(j,j+3));
  p.set(v,j);
  if(v[1]>.874)continue;
  let w=0,q=[0,0,0];
  for(const [i,chain] of chains.entries()){
   if(!i)continue;
   if(classes.has(j/3)&&classes.get(j/3)!==i)continue;
   const r=skin(v,chain);
   if(!r)continue;
   w+=r.weight;
   for(let k=0;k<3;k++)q[k]+=r.weight*r.point[k];
  }
  const base=w?q.map(x=>x/w):v;
  const weight=classes.has(j/3)?+(classes.get(j/3)===0):Math.max(smooth((v[2]-.080)/.015)*smooth((.244-v[0])/.019),smooth((v[2]-.071)/.022)*smooth((.227-v[0])/.012))*smooth((v[1]-.793)/.017);
  if(weight){
   const thumb=thumbSkin(v,chains[0]);
   p.set(base.map((x,k)=>x+weight*(thumb[k]-x)),j);
  }else p.set(base,j);

 }
 return {rest,posed,edges,groups:classes};
}
export function kadeJoints(m,world,grip,count){
 const {rest,edges,posed}=grip;
 const at=(i,p)=>world([0,4,8].map(j=>dot(m.frames[i].slice(j,j+3),p)+m.frames[i][j+3]));
 const joints={sternum:at(9,rest.sternum),shoulder:at(8,rest.shoulder),elbow:at(8,rest.elbow),wrist:at(10,rest.wrist)};
 for(const [name,v] of Object.entries(posed))joints[name]=at(10,v);
 const frames=Array.from({length:count},(_,frame)=>({frame,joints}));
 const data={name:'Kade',fps:24,rest,edges,frames};
 return {data,audit:auditSkeleton(data)};
}

export function threadedCap(tools){
 const m=tools.mesh(),{x,z,top,r}=steel;
 const bronze='#c28f5e',iron='#50423c',brass='#ce9f71',alloy='#837870';
 const pin=(a,b,r,R,col=iron,n=48)=>tools.tube(m,[x,a,z],[x,b,z],r,R,col,n);
 const layer=(a,b,r,R,col)=>pin(top+a,top+b,r,R,col,80);
 pin(.818,.875,.046,.046,iron,8);
 pin(.875,.879,.046,.042,bronze,8);
 pin(.879,top-.019,.015,.015,iron);
 for(let y=.886;y<top-.032;y+=.007){
  pin(y,y+.002,.015,.017,bronze);
  pin(y+.002,y+.003,.017,.017,brass);
  pin(y+.003,y+.005,.017,.015,alloy);
 }
 layer(-.025,-.023,.015,.020,bronze);
 layer(-.023,-.021,.020,r-.003,iron);
 layer(-.021,-.019,r-.003,r-.001,brass);
 layer(-.019,-.002,r-.001,r-.001,iron);
 layer(-.002,0,r-.001,r-.003,alloy);
 for(let j=0;j<80;j++){
  const angle=j*Math.PI/40,X=x+(r-.001)*cos(angle),Z=z+(r-.001)*sin(angle);
  tools.tube(m,[X,top-.019,Z],[X,top-.002,Z],.001,.001,j%2?bronze:alloy,6);
 }
 return m;
}

// Compare the finished hand to the actual triangles of the knurled die.
// Test surface crossings separately from the point-to-cap clearance.
export function gripContact(m,world,cap){
 const check=contact(),hand=new Set(m.handPoints);
 check.staticPart(cap,p=>p,p=>p[1]>1.007);
 const {castIndex:idx,p}=m.mesh;
 const position=i=>world(Array.from(p.subarray(i*3,i*3+3)));
 let count=0,pads=0,nearest=Infinity;
 for(let j=0;j<idx.length;j+=3){
  const i=idx[j];
  if(!hand.has(i*3)||m.xyz[3*i]<0)continue;
  check.insert('hand',[i,idx[j+1],idx[j+2]],position,1);
 }
 for(const j of hand)if(m.xyz[j]>0){
  const [x,y,z]=position(j/3);
  const d=1000*Math.hypot(Math.max(0,Math.hypot(x-steel.x,z-steel.z)-(steel.r-.003)),y-steel.top);
  count++;if(d<2)pads++;nearest=Math.min(nearest,d);
 }
 return {clamp:{nearest,count,pads,maxShift:0},contact:check.result()};
}
