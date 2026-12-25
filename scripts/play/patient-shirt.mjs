// Patient 01, under the open coat. Only the visible shirt front and
// a return inside each lapel are inferred from the waist and chest.
import {grid,cord} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {panelEdges,patternRow,trimPanel} from './cast-pattern.mjs';
import {rounded} from './patient-skin.mjs';
import {patientCoat,opening,section as fabric,hem} from './patient-coat.mjs';

const {abs,sin,cos,PI,min,max}=Math;
const sample=(steps,f)=>Array.from({length:steps+1},(_,i)=>f(i/steps));
const curve=(p,t)=>patternRow(p.map((v,j)=>[j,...v]),t*(p.length-1));
const lerp=(p,q,r)=>p.map((v,k)=>v+(q[k]-v)*r);
const tube=(name,material,path,r)=>cord(name,material,'coat',path,r);
const strip=(name,material,w,h,f,flip=false)=>grid(name,material,'coat',w,h,f,flip);


function button(name,layer,p,r,angle=0){
 const vertices=[],triangles=[],n=20,c=cos(angle),s=sin(angle);
 const rings=[[1,-.42],[1,.12],[.85,.31],[.64,.25],[.5,.135],[.22,.16]];
 for(const [j,[radius,depth]] of rings.entries()){
  for(let i=0;i<n;i++){
   const t=i*2*PI/n,x=r*radius*cos(t),y=r*radius*sin(t),z=r*depth;
   const v=vertices.push([p[0]+x*c+z*s,p[1]+y,p[2]+z*c-x*s])-1;
   if(j){
    const u=i===n-1?v-n+1:v+1;
    triangles.push([v-n,u-n,u],[v-n,u,v]);
   }
  }
 }
 const last=vertices.length-n;
 for(let i=1;i<n-1;i++)triangles.push([last,last+i,last+i+1],[0,i+1,i]);
 return {name,layer,kind:layer==='shirt'?'horn':'brass',vertices,triangles};
}

function cotton(x,y){
 const [z]=patternRow([[979,113],[1050,112],[1170,114],[1240,117],[1300,104],
  [1350,84],[1400,67],[1450,58],[1480,56]],y);
 return z-.00048*x*x+1.1*cos(.16*x+.015*y)+.95*sin(.064*y+.17*x);
}
function inner(){
 const parts=[];
 const add=m=>parts.push({...m,layer:'shirt'});
 const bib=strip('Patterned shirt','calico',52,101,(u,v)=>{
  const x=181*u-90,y=1008+453*v+2*sin(.15*x)*(1-v);
  return [x,y,cotton(x,y)];
 });
 add(trimPanel(bib,(x,y)=>1369+min(90,1.48*abs(x+3))-y));
 add(strip('Shirt placket','placket',6,80,(u,v)=>{
  const x=-15+u*22,y=1009+358*v;
  return [x,y,cotton(x,y)+1.8+sin(PI*u)];
 }));
 for(const y of [1344,1260,1177,1109])add(button('Shirt button '+y,'shirt',[-5,y,cotton(-5,y)+3.3],5.1));
 for(const s of [1,-1])add(strip('Shirt neck fold '+s,'placket',9,28,(u,v)=>{
  const x=-3+s*(8+49*v+u*(9+10*v)),y=1366+72*v-6*u;
  return [x,y,cotton(x,y)+2+2.4*sin(PI*u)];
 },s<0));
 return parts;
}

function collar(add,front){
 const top=[[0,1501,-72],[54,1500,-63],[86,1499,-37],[94,1496,4],
  [85,1473,57],[65,1432,78],[58,1393,99]];
 const edge=[[0,1444,-113],[84,1445,-106],[151,1448,-80],[171,1443,-11],
  [152,1418,61],[129,1394,87],[136,1371,91]];
 const collarPoint=(u,v)=>{
  const p=curve(top,abs(u)),q=curve(edge,abs(u)),[a,y,z]=lerp(p,q,v);
  const t=sin(PI*v);
  return [Math.sign(u)*(a+9*t*abs(u)),y+6*t,z+(abs(u)*2-1)*9*t];
 };
 add(strip('Turned collar','collar',128,15,(u,v)=>collarPoint(2*u-1,v)));
 add(strip('Collar underside','shadow',128,4,(u,v)=>{
  const [x,y,z]=collarPoint(2*u-1,1);
  return [x*(1-.063*v),y-v*(z>0?3.1:8),z*(1-.19*v)];
 }));
 for(const side of [-1,1])add(strip('Collar end '+side,'shadow',15,4,(u,v)=>{
  const [x,y,z]=collarPoint(side,u);
  return [x*(1-.063*v),y-v*(z>0?3.1:8),z*(1-.19*v)];
 },side>0));
 add(tube('Collar rim','welt',sample(150,u=>collarPoint(2*u-1,1)),1.54));
 add(tube('Collar topstitch','thread',sample(150,u=>collarPoint(2*u-1,.9)),.56));
 for(const side of [-1,1]){
  const lapel=(u,v)=>{
   const y=1240+160*v;
   const w=patternRow([[1240,2],[1273,15],[1324,34],[1351,43],[1372,19],[1400,6]],y)[0];
   const x=side*(opening(y)+u*w+1)-2;
   const z=front(x,y);
   return [x,y,z+2+(2+6*u)*sin(PI*v)+2*sin(PI*u)];
  };
  add(strip('Notched lapel '+side,'lapel',16,54,lapel,side<0));
  add(strip('Lapel return '+side,'shadow',4,54,(u,v)=>{
   const [x,y,z]=lapel(1,v);
   return [x,y,z-(z-front(x,y)+.5)*u];
  },side<0));
  add(tube('Lapel edge '+side,'welt',sample(61,v=>lapel(1,v)),1.58));
  add(tube('Lapel thread '+side,'thread',sample(61,v=>lapel(.86,v)),.52));
 }
}

function patch(add,front,side,chest){
 const name=chest?'Breast pocket':'Hip pocket '+side;
 const f=(u,v,lift=0)=>{
  const inset=12*max(0,1-v*7)**2;
  const x=side*((chest?79:89)+inset+u*((chest?69:70)-2*inset));
  const y=(chest?1172:856)+(chest?118:147)*v+2.4*sin(PI*u*1.2+.8)+1.8*side*u;
  const z=front(x,y);
  const sag=sin(PI*u)*(3.6+5.3*sin(PI*v)+2.6*cos(v*7.5+u*9.5)+1.2*sin(23*u+6*v));
  return [x,y,z+1.35+lift+sag];
 };
 add(strip(name,'patch',26,36,(u,v)=>f(u,v),side<0));
 add(strip(name+' binding','band',26,8,(u,v)=>f(u,.765+.235*v,1.2+sin(v*PI)),side<0));
 for(const u of [0,1]){
  add(strip(name+' turn '+u,'shadow',2,36,(t,v)=>{
   const [x,y,z]=f(u,v);
   return [x,y,z-1.5*t];
  },side*(u-.5)<0));
  add(tube(name+' edge '+u,'welt',sample(38,v=>f(u,v)),1.26));
  add(tube(name+' sewing '+u,'thread',sample(38,v=>f(.05+.90*u,v,.34)),.5));
 }
 for(const v of [0,.775,1])add(tube(name+' return '+v,v===.775?'thread':'welt',sample(31,u=>f(u,v,v===0?0:1.44)),v===.775 ? .62 : 1.35));
}

export const studs=[[157,252],[154,286],[154,320],[152,369],[150,414]];
function buttons(add,front){
 for(const [i,[u,v]] of studs.entries()){
  // Native front registration. Correct y and x for the jacket's depth.
  let x=0,y=0,z=125;
  for(let t=0;t<4;t++){
   const k=1-z/8000;
   x=(174-170.5-(u-170.5)*k)/.486483;
   y=860.256-(v-443.5)*k/.486483;
   z=front(x,y);
  }
  add(button('Coat fastener '+(i+1),'coat',[x,y,z+1.35],i===1?7.3:8.6));
  const centre=-x-4;
  add(tube('Buttonhole '+(i+1),'hole',sample(8,t=>{
   const a=centre+13*t-6.5;
   return [a,y+.55*sin(PI*t),front(a,y)+1.2];
  }),1.31));
 }
}
function seams(add,m,front,back){
 const seam=(name,kind,r,n,line)=>add(tube(name,kind,sample(n,t=>{
  const [x,y]=line(t);
  return [x,y,-back(x,y)-.73];
 }),r));
 seam('Back seam','welt',1.68,142,t=>[.6*sin(12*t),837+t*517]);
 seam('Back seam sewing','thread',.61,142,t=>[4+.6*sin(12*t),837+t*517]);
 for(const d of [0,4])seam('Yoke '+d,d?'thread':'welt',d ? .62 : 1.54,120,t=>{
  const x=343*t-171.5;
  return [x,1354+d-.00072*x*x];
 });
 for(const s of [-1,1]){
  for(const d of [0,4]){
   add(tube('Hem line '+s+' '+d,d?'thread':'welt',sample(55,t=>{
    const x=s*(36+123*t)-2;
    const y=hem(x,front(x,836))+23+d;
    return [x,y,front(x,y)+.68];
   }),d ? .59 : 1.51));
  }
  const line=(u,t)=>{
   const y=819+425*t,x=s*(opening(y)+u)-2;
   return [x,y,front(x,y)+.9];
  };
  add(tube('Front seam '+s,'thread',sample(127,t=>line(7,t)),.63));
 }
 for(const d of [0,4])seam('Rear hem '+d,d?'thread':'welt',d ? .62 : 1.5,140,t=>{
  const x=323*t-161.5;
  return [x,hem(x,-back(x,855))+24+d];
 });
 for(const ring of panelEdges(m)){
  if(ring.some(p=>p[1]>1200)){
   for(const side of [-1,1])add(tube('Open front '+side,'welt',sample(95,t=>{
    const y=822+415*t,x=side*(opening(y)+1)-2;
    return [x,y,front(x,y)+.47];
   }),1.36));
   continue;
  }
  const side=ring[0][0]>0?1:-1;
  sleeveDetails(add,m,ring,side,front,back);
 }
}
// Intersect the sleeve with a radial line at the requested height.
// Work from the actual cut mesh to keep sewing on the folds.
function sleeveDetails(add,m,ring,s,front,back){
 const indices=ring.map(p=>Math.atan2(p[0]*s-220,p[2]-36));
 const cuffLoop=ring.map((p,j)=>[indices[j],...p]).sort((a,b)=>a[0]-b[0]);
 cuffLoop.unshift([cuffLoop.at(-1)[0]-2*PI,...cuffLoop.at(-1).slice(1)]);
 cuffLoop.push([cuffLoop[1][0]+2*PI,...cuffLoop[1].slice(1)]);
 const section=(u,v,lift=0)=>{
  const a=(u*2-1)*PI;
  const [,base]=patternRow(cuffLoop,a);
  const sy=sin(a),cz=cos(a),y=base+36*v;
  const z=36-13*v,dist=fabric(y,true);
  let hi=79,lo=0;
  for(let step=0;step<16;step++){
   const r=(lo+hi)*.5;
   if(dist(s*(220+sy*r),z+cz*r)<0)lo=r;
   else hi=r;
  }
  return [s*(220+(hi+2.65+lift)*sy),y,z+(hi+2.65+lift)*cz];
 };
 function band(name,kind,rows,vertex){
  const m=strip(name+' '+s,kind,92,rows,vertex,s<0);
  const id=i=>92*Math.floor(i/93)+(i%93)%92;
  m.triangles=m.triangles.map(t=>t.map(id));
  m.vertices=m.vertices.filter((p,i)=>i%93!==92);
  add(m);
 }
 band('Cuff facing','cuff',8,(u,v)=>section(u,v));
 band('Cuff inside','shadow',2,(u,v)=>section(u,0,-3.6*v));
 for(const v of [0,.87])add(tube('Cuff stitching '+s+' '+v,v?'thread':'welt',sample(96,u=>section(.009+.982*u,v,.27)),v ? .64 : 1.25));
 const p=section(.92,.50,2);
 add(button('Sleeve snap '+s,'coat',p,7.1,s*.84*PI));
 const lateral=depthField({...m,vertices:m.vertices.map(([x,y,z])=>[z,y,s*x])});
 for(const d of [0,5]){
  const path=sample(54,t=>{
   const [y,z]=curve([[1330,-84],[1357,-59],[1368,-24],[1361,11],[1336,36]],t);
   return [s*(lateral(z,y+d)+.75),y+d,z];
  });
  const seamBack=sample(21,t=>{
   const x=171.5*s*(1-t)+(path[0][0]-.78*s)*t;
   const y=1333-3*t+d-2.5*sin(PI*t);
   return [x,y,-back(x,y)-.82];
  });
  const seamFront=sample(39,t=>{
   const x=171*s*t+(path.at(-1)[0]-.78*s)*(1-t);
   const y=1336-105*t+d+12*sin(PI*t);
   return [x,y,front(x,y)+.82];
  });
  add(tube('Shoulder '+s+' '+d,d?'thread':'welt',[
   ...seamBack.slice(0,-1),...path,...seamFront.slice(1)
  ],d ? .75 : 1.65));
 }
 const sleeve=t=>{
  const [y,z]=curve([[852,-10],[1011,-53],[1160,-81],[1250,-80],[1325,-68],[1368,-23]],t);
  return [s*(lateral(z,y)+.66),y,z];
 };
 add(tube('Arm piping '+s,'welt',sample(112,sleeve),1.55));
 add(tube('Arm sewing '+s,'thread',sample(112,t=>{
  const [,y,z]=sleeve(t);
  return [s*(lateral(z+6,y)+.56),y,z+6];
 }),.67));
}
export function patientShirt(){
 const main=patientCoat();
 const front=depthField(main,p=>p[2]>0);
 const back=depthField({...main,vertices:main.vertices.map(([x,y,z])=>[x,y,-z])});
 const items=[main,...inner()];
 const add=m=>items.push(m);
 collar(add,front);
 for(const side of [-1,1])patch(add,front,side,false);
 patch(add,front,-1,true);
 buttons(add,front);
 seams(add,main,front,back);
 return items.map(m=>{
  if(m.vertices.some(p=>!p.every(Number.isFinite)))throw Error('Missing support at '+m.name+' '+m.vertices.find(p=>!p.every(Number.isFinite)));
  return rounded(m);
 });
}
