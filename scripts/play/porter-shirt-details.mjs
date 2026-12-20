import {grid,cord} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {panelEdges,trimPanel} from './cast-pattern.mjs';
import {porterShell,cuff,hem,collar,armCentre} from './porter-shirt.mjs';
import {porterBell as g,porterEase as s} from './porter-head.mjs';

const line=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const layer='coat';
const move=(a,b,t)=>a.map((c,i)=>c+(b[i]-c)*t);
function surface(parts,base){
 function map(proj,mask=()=>true){
  return depthField({triangles:base.triangles,vertices:base.vertices.map(proj)},mask);
 }
 const front=map(p=>p),back=map(([x,y,z])=>[x,y,-z]);
 const face=(x,y,h=0)=>[x,y,front(x,y)+h],rear=(x,y,h=0)=>[x,y,-back(x,y)-h];
 const flank=[-1,1].map(side=>map(([x,y,z])=>[z,y,x*side],([z,y,a])=>a>85&&a<158&&y>1030&&y<1200));
 function cordon(name,kind,n,at,r){
  const strand=cord(name,kind,layer,line(n,at),r);
  // Close both ends of each thread, pull wire and interlocking tooth.
  for(let i=1;i<6;i++){
   const k=7*n;
   strand.triangles.push([0,i+1,i],[k,k+i,k+i+1]);
  }
  parts.push(strand);
 }
 function plate(name,kind,w,h,at,reverse=false){
  const make=(label,op,m,n,fn,r)=>parts.push(grid(label,op,layer,m,n,fn,r));
  make(name,kind,w,h,(u,v)=>at(u,v,1),reverse);
  for(const edge of [0,1]){
   make(name+' selvage '+edge,'welt',h,1,(v,t)=>at(edge,v,t),reverse===!!edge);
   make(name+' return '+edge,'welt',w,1,(u,t)=>at(u,edge,t),reverse!==!!edge);
  }
 }
 return {face,rear,flank,cordon,plate};
}

// Recut the yoke, shaped side inserts, lap band and both gauntlets
// directly from the continuous outer surface. Carry every perimeter
// inwards so an edge-on view sees a folded return.
function overlaid(parts,shell){
 function overlay(name,kind,where,lift){
  let piece=trimPanel(shell,where);
  // A projection through the underarm can also hit the inner sleeve.
  // Retain the component attached to the waist, on each side separately.
  if(kind==='side'){
   const edges=piece.vertices.map(()=>[]);
   for(const t of piece.triangles)for(const i of t)edges[i].push(...t);
   const keep=new Set([piece.vertices.findIndex(p=>p[1]<1062)]);
   for(const i of keep)for(const j of edges[i])keep.add(j);
   const ids=[...keep],index=new Map(ids.map((i,j)=>[i,j]));
   piece={vertices:ids.map(i=>piece.vertices[i]),
    triangles:piece.triangles.filter(t=>keep.has(t[0])).map(t=>t.map(i=>index.get(i)))};
  }
  const rings=panelEdges(piece);
  parts.push({name,kind,layer,vertices:piece.vertices.map(p=>lift(...p)),triangles:piece.triangles});
  for(const [i,ring] of rings.entries()){
   const vertices=[],triangles=[];
   for(const [j,p] of ring.entries()){
    const a=2*j,b=2*((j+1)%ring.length);
    vertices.push(p,lift(...p));
    triangles.push([a,b,b+1],[a,b+1,a+1]);
   }
   parts.push({name:name+' fold '+i,kind:'welt',layer,vertices,triangles});
  }
 }
 const radial=(x,y,z,h,cx=0,cz=0)=>{
  const r=Math.hypot(x-cx,z-cz);
  return [x+h*(x-cx)/r,y,z+h*(z-cz)/r];
 };
 overlay('Shoulder yoke','olive',(x,y,z)=>{
  const w=Math.abs(x),rear=s((16-z)/52);
  const bottom=1397-30*(w/180)**2+(18+105*g(x/96))*(1-rear);
  const corner=174+8*g((z+32)/54)-8*g((y-1377)/17);
  return Math.min(y-bottom,corner-w,Math.max(w-67,collar(x,z)-y-39));
 },(x,y,z)=>[1.003*x,y+.83,z*1.006]);
 overlay('Gathered waist','rib',(x,y,z)=>Math.min(hem(x,z)+47-y,172+6*s((1490-y)/45)-Math.abs(x)),
  (x,y,z)=>radial(x,y,z,1.9+.43*Math.sin((x+.66*z)*.21)));
 overlay('Band collar','band',(x,y,z)=>Math.min(72+6*s((1490-y)/45)-Math.abs(x),y-collar(x,z)+47),
  (x,y,z)=>radial(x,y,z,2.47+1.27*Math.sin(.064*x+.178*y+.037*z)));
 for(const side of [-1,1]){
  const label=side>0?'Right':'Left';
  overlay(label+' turned cuff','rib',(x,y,z)=>Math.min(x*side-182,cuff(x,z)+47-y),
   (x,y,z)=>{const [u,v]=armCentre(y,side);return radial(x,y,z,2.18,side*u,v)});
  overlay(label+' inset','side',(x,y,z)=>{
   const a=x*side;
   return Math.min(a-74,176-a-32*s((y-1070)/132),y-hem(x,z)-46.5,1310-y,
    87-z-48*s((y-1208)/95),z+37-5*Math.cos(.024*y));
  },(x,y,z)=>radial(x,y,z,1.14));
 }
 // Line each opening on the inside of the turn. Keep the dark fold
 // narrow enough to retain space between the cuff and the hand.
 for(const ring of panelEdges(shell)){
  const [x,y]=ring[0],arm=y<974,side=Math.sign(x),sign=y>1400?-1:1;
  const vertices=[],triangles=[];
  for(const [j,p] of ring.entries()){
   const [a,b,c]=p,[u,v]=arm?armCentre(b,side):[0,0];
   const q=radial(a,b,c,-1.44,side*u,v),r=[q[0],q[1]+sign*3,q[2]];
   vertices.push(p,q,r);
   const i=3*j,k=(i+3)%(3*ring.length);
   for(let t=0;t<2;t++)triangles.push([i+t,k+t+1,k+t],[i+t,i+t+1,k+t+1]);
  }
  parts.push({name:(arm?(side>0?'Right cuff':'Left cuff'):sign>0?'Waist':'Throat')+' inner fold',kind:'facing',layer,vertices,triangles});
 }
}

function stitching({face,rear,flank,cordon,plate}){
 for(const side of [-1,1]){
  const label=side>0?'Right':'Left';
  for(const [place,style] of [[face,'front'],[rear,'back']]){
   for(const d of [-3,3])cordon(label+' '+style+' seam '+d,'thread',115,t=>{
    const y=1056+t*303,x=side*(89+d+14*g((y-1051)/55)+10*s((y-1232)/110));
    return place(x,y,.81);
   },.88);
  }
  // The short vertical hand warmer welt lies just inside the green panel.
  const map=flank[side>0?1:0];
  const slot=(u,v,t=1)=>{
   const y=1080+v*95,z=61+11*u+3*Math.sin(v*Math.PI);
   return [side*(map(z,y)-.45+(3.7+u*2)*t),y,z];
  };
  plate(label+' hand warmer','side',6,48,slot,side>0);
  cordon(label+' pocket slit','facing',54,v=>slot(.12,v),1.52);
  cordon(label+' pocket stitch','stitch',54,v=>slot(.84,v),.76);
 }
 for(const d of [-3,3])cordon('Back join '+d,'thread',142,v=>rear(d,1057+408*v,1.18),.95);
}

function zip({face,plate,cordon}){
 const base=1005.6,top=1492,n=171;
 const tape=(u,v,t=1)=>{
  const y=base+(top-base)*v,x=(u-.5)*14;
  const height=2.3+2.5*(s((1059-y)/5)+s((y-1432)/9));
  return face(x,y,-.53+(height+.53)*t);
 };
 plate('Zip tape','tape',10,n,tape);
 for(const side of [-1,1]){
  for(const d of [10,15])cordon('Zip double stitch '+side+' '+d,'thread',n,v=>{
   const y=1009+473*v;
   return face(side*d,y,.69+2.4*(s((1055-y)/6)+s((y-1431)/12)));
  },.89);
  cordon('Zip rail '+side,'teeth',n,v=>tape(.5+side*.17,v),1.08);
  // Stagger individual right and left teeth down the two tapes.
  for(let j=0;j<100;j++){
   const v0=(j+(side>0?.52:.02))/100;
   cordon('Interlock '+side+' '+j,'metal',2,u=>{
    const p=tape(.5+side*(u*.224-.038),v0+.0013*u);
    return [p[0],p[1],p[2]+.69];
   },.82);
  }
 }
 const block=(name,kind,w,start,end,h)=>{
  plate(name,kind,10,6,(u,v,t)=>face(w*(u-.5),start+v*(end-start),2+h*t));
 };
 block('Box stop','metal',11,1007,1016,4);
 block('Upper stop','metal',9,1470,1479,4.1);
 block('Slider','gunmetal',12,1427,1446,6.1);
 block('Slider crown','metal',6,1434,1440,9);
 const ring=(x,y)=>face(x,y,8.35+(1434-y)*.065);
 for(const sign of [-1,1])cordon('Pull side '+sign,'gunmetal',14,t=>ring(sign*(3.2+t*1.7),1436-t*27),1.97);
 for(const h of [1409,1414,1434])cordon('Pull bar '+h,'metal',8,t=>ring(9*t-4.5,h),1.85);
}

function emblems({face,rear,plate,cordon}){
 const label=(u,v,t=1)=>face(-137+102*u,1348+11*v+5*u-.9*Math.cos(3*u),t*2.8-.4);
 plate('Left chest rust welt','rust',45,6,label);
 for(const v of [.04,.95])cordon('Chest piping '+v,'copper',47,u=>label(u,v),.64);
 const square=(u,v,t=1)=>rear(59*(u-.5)*(1-.043*(2*v-1)**16),1326+59*v,2.74*t-.5);
 plate('Rescue patch','badge',26,24,square,true);
 for(const i of [.04,.96]){
  cordon('Patch border '+i,'copper',28,v=>square(i,v),.63);
  cordon('Patch hem '+i,'copper',28,u=>square(u,i),.63);
 }
 // Three parts avoid a raised square at the centre of the cross.
 for(const [n,x,y,w,h] of [['stem',0,1355.5,14,45],['left',-14.7,1355.5,15.4,14],['right',14.7,1355.5,15.4,14]]){
  plate('Cross '+n,'cross',8,18,(u,v,t)=>rear(x+w*(u-.5),y+h*(v-.5),2.13+1.38*t),true);
 }
}

export function porterJacket(skin){
 const shell=porterShell(skin),parts=[shell],guide=surface(parts,shell);
 overlaid(parts,shell);
 stitching(guide);zip(guide);emblems(guide);
 for(const piece of parts){
  if(piece.vertices.length===0)throw Error('Missing '+piece.name);
  for(const p of piece.vertices)for(let k=0;k<3;k++){
   if(!Number.isFinite(p[k]))throw Error('Outside '+piece.name+' '+p);
   p[k]=+p[k].toFixed(4);
  }
 }
 parts.push({...shell,name:'Jacket lining',kind:'lining',triangles:shell.triangles.map(([a,b,c])=>[b,a,c])});
 return parts;
}
