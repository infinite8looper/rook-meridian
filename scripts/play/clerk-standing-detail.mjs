import {grid} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {crossings} from './cast-crossings.mjs';
import {clerkBell as g,clerkEase as s} from './clerk-head.mjs';
import {trimPanel,panelEdges} from './cast-pattern.mjs';

// Face cells 1, 3 and 5 resolve a narrow line high on the stand,
// fastened shoulder tabs and an inner return above the zipper.
function liftStand([x,y,z]){
 const a=Math.abs(x),front=s((z+30)/81);
 const rise=s((y-1398)/81)*s((131-a)/59)*s((z+54)/104);
 const narrow=s((y-1424)/87)*s((a-19)/45)*s((114-a)/48);
 return [x*(1-.088*narrow),y+(11+6.2*s((a-24)/54))*rise,z-4.8*narrow*front];
}
function relief(model){
 const shell=model.find(m=>m.kind==='quilt');
 const top=depthField({vertices:shell.vertices.map(([x,y,z])=>[x,z,y]),triangles:shell.triangles},([,,y])=>y>1380);
 function add(name,kind,n,k,at){
  const mesh=grid(name,kind,'coat',n,k,at);
  for(const p of mesh.vertices)for(let j=0;j<3;j++)p[j]=+p[j].toFixed(4);
  if(name.includes('button')){
   const ring=i=>Math.floor(i/(n+1))*n+i%(n+1)%n;
   mesh.triangles=mesh.triangles.map(f=>f.map(ring));
   mesh.vertices=mesh.vertices.filter((_,i)=>i%(n+1)!==n);
  }
  const face={...mesh,addition:true,control:'trim',parent:'coat'};
  model.push(face,{...face,name:name+' reverse',triangles:mesh.triangles.map(([a,b,c])=>[c,b,a])});
 }
 for(const side of [1,-1]){
  const label=side>0?'Right ':'Left ';
  const at=(u,v,t=1)=>{
   const x=side*(93+99*u+8*(1-u)*Math.abs(2*v-1));
   const z=-39+42*v-13*u;
   return [x,top(x,z)-.7+t*(5.1+1.9*Math.sin(Math.PI*v)),z];
  };
  add(label+'shoulder tab','tab',52,24,at);
  for(const k of [0,1]){
   add(label+'tab end '+k,'welt',24,1,(v,h)=>at(k,v,h));
   add(label+'tab edge '+k,'welt',52,1,(u,h)=>at(u,k,h));
   add(label+'tab seam '+k,'seam',62,3,(u,v)=>{
    const p=at(u,.082+k*.836+.025*(v-.5));
    p[1]+=.38;return p;
   });
  }
  const centre=at(.165,.5);
  for(const [kind,r1,r2,h1,h2] of [['patina',8.1,8.1,-4,.7],['alloy',8.1,6.3,.7,1.64],['snap',6.3,.13,1.64,2.2]]){
   add(label+'tab button '+kind,kind,32,4,(u,v)=>{
    const a=2*Math.PI*u,r=r1+(r2-r1)*v;
    const x=centre[0]+Math.cos(a)*r,z=centre[2]+Math.sin(a)*r;
    return [x,centre[1]-.628*side*(x-centre[0])-.229*(z-centre[2])+h1+(h2-h1)*v,z];
   });
  }
  const shirt=(u,v,t=1)=>{
   const a=v*16.4+7.65*u;
   return [side*a,1460+37*v-7*u,68.9-4.5*v-2.9*u+2.4*t];
  };
  add(label+'inner fold','stripe',11,21,shirt);
  for(const k of [0,1])add(label+'fold return '+k,'welt',21,1,(v,t)=>shirt(k,v,t));
 }
}

function braid(model){
 const shell=model.find(m=>m.kind==='quilt');
 const target=(x,z)=>1498.3+.433*(63-z)+.118*Math.abs(x)*s((z+46)/93)-14.1*s((38-Math.abs(x))/21)*s((z-17)/39);
 const low=trimPanel(shell,(x,y,z)=>y-target(x,z)+10.46);
 const high=trimPanel(low,(x,y,z)=>target(x,z)-6.24-y);
 const m=trimPanel(high,(x,y,z)=>Math.abs(x)+119*s((-z+36)/19)-19);
 const up=([x,y,z])=>{
  const r=3.82/Math.hypot(x,z+3);
  return [x*(1+r),y+3.14,z+r*(z+3)];
 };
 const {triangles}=m,vertices=m.vertices.map(up);
 const side={vertices:[],triangles:[]};
 for(const ring of panelEdges(m)){
  const first=side.vertices.length;
  for(const [i,p] of ring.entries()){
   const a=first+i*2,b=first+2*((i+1)%ring.length);
   side.vertices.push(p,up(p));
   side.triangles.push([a,b,b+1],[a,b+1,a+1]);
  }
 }
 for(const strip of model.filter(q=>q.name.startsWith('Cream collar stripe'))){
  const q=strip.name.includes('fold')?side:{vertices,triangles};
  strip.prior={vertices:strip.vertices,triangles:strip.triangles};
  strip.vertices=q.vertices;
  strip.triangles=strip.kind==='lining'?q.triangles.map(([a,b,c])=>[c,b,a]):q.triangles;
 }
}
export function refineAssembly(model){
 for(const m of model){
  if(m.layer!=='coat')continue;
  const restore=[];
  m.vertices=m.vertices.map((p,i)=>{
   const q=liftStand(p).map(v=>+v.toFixed(4));
   if(q.some((v,k)=>v!==p[k]))restore.push([i,p]);
   return q;
  });
  if(restore.length)m.restore=restore;
 }
 braid(model);
 relief(model);
}

export function arrangementCheck(model){
 const shell=model.filter(m=>m.layer==='coat'&&m.kind!=='lining'&&!m.name.endsWith(' reverse'));
 const vertices=[],triangles=[],owners=[];
 for(const [j,m] of [model[0],...shell].entries()){
  const base=vertices.length;
  for(const p of m.vertices){vertices.push(p);owners.push(j)}
  for(const t of m.triangles){
   if(!t.some(i=>m.vertices[i][1]>1395))continue;
   if(!j&&!t.some(i=>m.vertices[i][1]<1580))continue;
   triangles.push(t.map(i=>i+base));
  }
 }
 const cuts={body:0,cloth:0,skin:0},owner=t=>owners[t.t[0]];
 const {count}=crossings({vertices,triangles},()=>true,(a,b)=>!owner(a)||!owner(b)||owner(a)===owner(b),(a,b)=>{
  const j=owner(a),k=owner(b);
  cuts[!j&&!k?'skin':j===k?'cloth':'body']++;
 });
 return {count,cuts};
}
export function dressedDetail(meshes,pixels,ids,xyz,depth){
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],a=Math.abs(x);
  const n=Math.sin(45.7*x+21.18*y+71.3*z)*54423.1;
  let offset=0,gain=1;
  if(m.layer==='coat'){
   const t=y+.3*z-.46*x,noise=n-Math.floor(n)-.5;
   if(m.kind==='stripe'){
    if(m.addition){gain=.68;offset=22*Math.sin(2.32*y+.3*x)}
    else gain=.805;
   }else if(['quilt','tab','collar','yoke','pocket','cuff','band','guard'].includes(m.kind)){
    offset=19.4*noise+2.4*Math.cos(t*2.38)*Math.sin(1.64*x+.91*y);
    const back=s((-z-41)/28);
    offset+=back*(10*g((a-2.5)/1.4)-17*g(a/2.25))*s((y-1422)/14);
    const seam=y-1422+.0008*x*x;
    offset+=back*(14*g((seam-3.6)/.92)-12*g(seam/2.1));
    const folds=3.2*Math.sin(.033*x+.084*y+.085*z+1.6*Math.cos(.071*x-.013*y))*Math.cos(.117*x-.067*y-.033*z);
    offset+=folds*(back+.48);
    gain=.965;
    if(m.kind==='collar'||m.kind==='tab')gain=.857;
   }else if(m.name.includes('tab button')){
    const r=Math.hypot(a-109.335,z+20.145);
    gain=.67+.48*g((r-7.25)/.67)-.26*g((r-5.73)/.69)-.52*g(r/1.67);
    offset=24*g((z+23)/2.6)*g((a-106)/3.74);
   }else if(m.name.includes('tab seam'))gain=.677+.294*s(3*Math.cos(a*1.6));
  }else if(m.kind==='skin'){
   const temple=s((a-46)/14)*s((z+1)/18)*g((y-1629)/54);
   const ear=s((a-62)/9)*s((24-z)/13)*s((y-1590)/18)*s((1656-y)/9);
   offset=8.3*temple+ear*(4+15*g((z+11)/5)-11*g((z+.6)/4.1));
   const rim=s((a-64)/7)*s((-z+3)/10)*g((y-1622)/24);
   offset+=rim*(12*g((a-78)/2.53)-26*g((a-68)/3.19));
   offset+=4.6*g((y-1614)/31)*s((z-39)/31)*s((a-13)/22);
  }else if(m.control==='brows'){
   offset=4.1+9.2*(s((a-34)/15)+s((24-a)/13))+4.6*Math.sin(x*1.71+y*.31);
  }else if(m.layer==='hair'){
   offset=9*s((a-47)/13)*s((z+6)/22)*s((1659-y)/37)+2.4;
  }else continue;
  for(let j=0;j<3;j++)pixels[i*4+j]=gain*pixels[i*4+j]+offset;
 }
}

// Reconstruct 05 for audit. The braid uses a new topology and the
// raised stand also stores pre-lift positions where they changed.
export function originalPiece({prior,restore,control,parent,...part}){
 const vertices=(prior??part).vertices.slice();
 for(const [i,v] of restore??[])vertices[i]=v;
 return {...part,vertices,triangles:(prior??part).triangles};
}
