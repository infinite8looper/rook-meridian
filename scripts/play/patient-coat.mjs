// Coat on patient 04. All distances in mm. Right is +X, facing +Z.
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {rounded} from './patient-skin.mjs';

const {sin,cos,abs,max,min,hypot,sign}=Math;
export const clamp=t=>max(0,min(1,t));
const bell=(x,c,d)=>Math.exp(-(((x-c)/d)**2));
// Height, half width, centre back, centre front from profile rows.
// Kept clear of the undershirt at the breast and the sleeve at the hem.
const trunk=[
 [781,172,-153,153],[826,172,-156,154],[895,173,-157,150],
 [963,166,-159,146],[1008,164,-157,142],[1077,157,-152,133],
 [1135,156,-151,132],[1201,161,-148,132],[1252,162,-146,129],
 [1300,166,-143,116],[1350,166,-138,99],[1395,163,-129,81],
 [1420,154,-117,75],[1446,152,-101,73],[1464,139,-89,72],
 [1477,103,-80,68],[1495,81,-66,62],[1517,73,-62,62]
];
// Height, inside, outside, back, front. The cuff band lies on top.
const sleeve=[
 [786,171,261,-15,104],[821,177,264,-20,94],[846,181,266,-27,88],
 [895,180,266,-37,79],[955,178,270,-55,67],[1027,168,267,-76,55],
 [1084,166,261,-93,43],[1144,154,256,-101,39],[1227,137,246,-109,39],
 [1278,127,241,-111,58],[1324,111,238,-111,79],[1361,97,233,-108,72],
 [1387,83,219,-106,61],[1418,70,193,-96,55],[1443,62,174,-82,37],
 [1461,54,151,-69,24],[1475,43,100,-59,20],[1484,23,75,-45,17],
 [1495,16,64,-30,11],[1517,15,60,-28,8]
];
export function hem(x,z){
 return 824-9*Math.tanh(z/76)+1.8*sin(x*.038+z*.065)+2*sin(x*.1-z*.018);
}
export function cuff(x,z){
 return 828-.16*(abs(x)-222)+.145*(z-30)+2.2*cos(z*.044)-sign(x);
}
export function opening(y){
 return patternRow([[790,40],[819,36],[926,26],[1007,18],[1150,17],[1235,21],
  [1295,28],[1350,44],[1415,58],[1470,61],[1515,61]],y)[0];
}

export function section(y,sleeveOnly=false){
 const [radius,back,front]=patternRow(trunk,y);
 const [l,r,b,f]=patternRow(sleeve,y);
 const join=clamp((y-970)/133)*47;
 const elbow=bell(y,1023,120),gather=bell(y,914,60);
 const body=(x,z)=>{
  const a=abs(x),v=(2*z-front-back)/(front-back);
  const fall=1.6*cos(.045*x+1.8*sin(.009*y)+.031*z)+.85*sin(.084*x+.018*y);
  const crease=bell(a,123,41)*sin(y*.065-.075*a+.8*sin(z*.049))*bell(y,1040,148);
  const under=clamp((a-139)/28)*clamp((1150-y)/105);
  return (Math.pow((a/radius)**2.68+abs(v)**2.68,1/2.68)-1)*149-(fall+3.4*crease)*(1-under)+2.4*under;
 };
 const arm=(x,z)=>{
  const a=abs(x),u=(2*a-r-l)/(r-l),v=(2*z-f-b)/(f-b);
  const folds=(1.3*cos(.135*y+.104*a+1.7*sin(.061*z))+
   3.45*sin(.084*y+.061*z-.052*x+1.5*sin(.063*a)))*elbow+2.9*sin(.14*y-.085*z)*gather;
  const under=clamp(-u*1.5)*clamp((1140-y)/115);
  return (hypot(u,v)-1)*(r-l)/2-(folds+1.28*sin(.096*z+.02*y+.043*x))*(1-under);
 };
 if(sleeveOnly)return arm;
 return (x,z)=>{
  const p=body(x,z),q=arm(x,z);
  return min(p,q)-(join?max(0,join-abs(p-q))**2/(4*join):0);
 };
}

// Sample a signed field in horizontal slices. Place a shared vertex at
// the mean of the edge contacts in each cell and link the four cells
// around each crossing. The shell stays connected over both armholes.
function sample(){
 const step=6,nx=105,ny=125,nz=63,o=[-312,776,-186];
 const size=nx*ny*nz,index=new Int32Array(size).fill(-1),field=new Float32Array(size);
 const stride=[1,nx,nx*ny];
 const at=(x,y,z)=>x+nx*y+nx*ny*z;
 for(let y=0;y<ny;y++){
  const scan=section(o[1]+step*y);
  for(let z=0;z<nz;z++)for(let x=0;x<nx;x++)field[at(x,y,z)]=scan(o[0]+step*x,o[2]+step*z);
 }
 const edges=[];
 for(let ax=0;ax<3;ax++){
  const b=(ax+1)%3,c=(ax+2)%3;
  for(let j=0;j<4;j++){
   const corner=[0,0,0];
   corner[b]=j&1;corner[c]=j>>1;
   edges.push([ax,at(...corner),corner]);
  }
 }
 const vertices=[],triangles=[];
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const i=at(x,y,z),sum=[0,0,0];
  let count=0;
  for(const [axis,offset,p] of edges){
   const a=field[i+offset],b=field[i+offset+stride[axis]];
   if((a<0)===(b<0))continue;
   for(let k=0;k<3;k++)sum[k]+=p[k];
   sum[axis]+=a/(a-b);count++;
  }
  if(!count)continue;
  index[i]=vertices.push([x,y,z].map((v,k)=>o[k]+step*(v+sum[k]/count)))-1;
  if(x*y*z===0)continue;
  for(let axis=0;axis<3;axis++){
   if((field[i]<0)===(field[i+stride[axis]]<0))continue;
   const u=stride[(axis+1)%3],v=stride[(axis+2)%3];
   const ring=[index[i],index[i-u],index[i-u-v],index[i-v]];
   if(ring.includes(-1))throw Error('Incomplete coat ring');
   if(field[i]>0)ring.reverse();
   triangles.push([ring[0],ring[1],ring[2]],[ring[0],ring[2],ring[3]]);
  }
 }
 return {name:'Worn coat',kind:'wax',layer:'coat',vertices,triangles};
}
export function patientCoat(){
 let m=trimPanel(sample(),(x,y,z)=>y-(abs(x)>175?cuff(x,z):hem(x,z)));
 m=trimPanel(m,(x,y,z)=>max(abs(x+2)-opening(y),7-z));
 m=trimPanel(m,(x,y,z)=>1493-y-.18*max(z,0));
 // The profile shows gathered diagonal folds low on the back. Preserve
 // the sleeve join and taper the folds before the side seams.
 m.vertices=m.vertices.map(([x,y,z])=>{
  const lap=clamp((-z-61)/74)*bell(y,914,88);
  const ridge=sin((y-828)*.113+.036*abs(x)+.8*cos(.089*x));
  const gather=lap*(4+5.7*ridge+1.6*cos(.193*y+.03*x));
  return [x,y,z-gather];
 });
 return rounded(m);
}
