// Lookout 04 frame in millimetres. +X is her right, +Z faces forward.
// Across the body cells, 2.5 mm is about one native pixel.
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {rounded} from './lookout-stance.mjs';

const {abs,max,min,cos,sin,pow}=Math;
const clamp=t=>max(0,min(1,t));
const bell=(v,w)=>Math.exp(-((v/w)**2));

// Height, half span, back and front. Combine both profiles with shoulder
// and waist widths on body-1/4. Leave room at the hip for the trousers.
const ribs=[
 [896,176,-131,129],[918,176,-132,130],[955,170,-132,133],
 [981,167,-128,136],[1018,160,-123,139],[1065,153,-116,141],
 [1115,151,-112,138],[1170,151,-112,134],[1222,152,-113,139],
 [1254,154,-114,138],[1296,156,-114,121],[1335,156,-111,108],
 [1372,155,-105,94],[1394,152,-99,86],[1416,149,-92,78],
 [1431,130,-86,72],[1440,114,-81,68],[1450,99,-75,65],
 [1461,86,-70,63],[1471,74,-66,62],[1481,68,-63,61],
 [1497,65,-61,60],[1510,64,-60,60]
];
// Height, inner and outer edge, rear and leading edge. The forearm
// drifts forward, while the elbow angles out towards the sewn patch.
const sleeves=[
 [834,190,261,-6,88],[855,192,262,-7,84],[887,194,262,-12,75],
 [912,192,262,-16,72],[925,183,269,-22,79],[953,181,268,-35,76],
 [998,174,264,-46,68],[1035,166,261,-56,61],[1070,161,256,-63,55],
 [1108,155,251,-77,49],[1145,149,246,-87,45],[1181,140,241,-91,44],
 [1225,131,232,-91,48],[1266,119,223,-87,51],[1305,106,215,-86,60],
 [1340,98,203,-87,64],[1376,94,190,-83,57],[1395,91,180,-80,51],
 [1413,85,167,-77,44],[1426,75,152,-74,35],[1440,65,123,-65,22],
 [1452,53,95,-54,13],[1464,43,67,-37,7],[1475,28,45,-28,4]
];
export const armRow=y=>{
 const [l,r,b,f]=patternRow(sleeves,y);
 // Reconcile the narrower rear forearms with the two side profiles.
 const ease=bell(y-1150,209)*clamp((y-937)/142);
 return [l,r-3.3*ease,b+ease*(7.8-6.2*bell(y-1073,85)),f-7.1*ease];
};
export const trunkRow=y=>patternRow(ribs,y);
export const hem=(x,z)=>918+2*sin(x*.022)+2.4*cos(z*.036+x*.017);
export const wrist=(x,z)=>859-(abs(x)-225)*.13+(z-35)*.06;
export const neck=(x,z)=>1490-.087*z-84*bell(x+3,17)*clamp(z/47);

function field(y){
 const [r,b,f]=trunkRow(y),[l,h,rear,fore]=armRow(y);
 const blend=clamp((y-1058)/139)*41*clamp((1480-y)/48);
 const shell=clamp((1457-y)/58),band=clamp((y-949)/26);
 const elbow=bell(y-1040,104),gather=bell(y-952,51);
 return (x,z)=>{
  const a=abs(x),u=a/r,v=(2*z-b-f)/(f-b);
  const fall=1.75*sin(.071*x+.011*y+1.9*sin(.031*z))+.93*sin(.11*x-.021*y);
  const belt=bell(y-1000,81)*sin(.105*y+.032*a+1.3*sin(.042*x));
  const dart=3.6*bell(a-117,34)*bell(y-1153,118)*sin(.063*y-.082*a+.9*sin(.031*z));
  const pocket=3.8*bell(a-117,27)*bell(y-1120,96)*sin(y*.059+.106*a);
  const ridge=fall+dart+4.32*belt+pocket;
  const ease=shell*band*(1-clamp((u-.79)*5)*clamp((1155-y)/108));
  const n=2.14+.61*shell;
  const yoke=25*bell(y-1460,30)*bell(a-69,38)*clamp(-v*1.56);
  const body=(pow(pow(u,n)+pow(abs(v),n),1/n)-1)*r-ridge*ease-yoke;
  const i=(2*a-l-h)/(h-l),j=(2*z-rear-fore)/(fore-rear);
  const elbowRoll=elbow*(3.8*sin(.115*y+.074*z-.047*x+1.4*sin(.063*a))+
   1.9*sin(.169*y-.094*z+.064*a));
  const squeeze=gather*4.3*sin(.147*y-.108*z+.034*a);
  const weight=clamp((y-915)/16)*clamp((1462-y)/105)*(1-clamp(-i*1.7)*clamp((1190-y)/75));
  const arm=(Math.hypot(i,j)-1)*(h-l)/2-weight*(elbowRoll+squeeze+1.8*cos(.09*z-.018*y+.051*x));
  return min(body,arm)-(blend?max(0,blend-abs(body-arm))**2/(4*blend):0);
 };
}

// Surface nets. A shared crossing between neighbouring cells keeps the
// fitted armhole continuous as the two sleeve rings become one yoke.
function jacketNet(adjustRow){
 const size=5,o=[-295,825,-160],nx=119,ny=139,nz=65;
 const step=[1,nx,nx*ny],n=nx*ny*nz;
 const cells=new Int32Array(n).fill(-1),samples=new Float32Array(n);
 const at=(x,y,z)=>x+nx*y+step[2]*z;
 for(let y=0;y<ny;y++){
  const height=o[1]+size*y,original=field(height);
  const row=adjustRow?adjustRow(height,original):original;
  for(let z=0;z<nz;z++)for(let x=0;x<nx;x++)samples[at(x,y,z)]=row(o[0]+size*x,o[2]+size*z);
 }
 // A checkerboard face would weld two local folds at a single edge.
 // In that case move the least certain sample through zero, then rescan.
 for(let pass=0;pass<6;pass++){
  let fixes=0;
  for(let z=1;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=1;x<nx-1;x++){
   const i=at(x,y,z);
   if(abs(samples[i])>10)continue;
   for(let k=0;k<3;k++){
    const a=i+step[k],b=i+step[(k+1)%3],c=a+b-i;
    if((samples[i]<0)===(samples[c]<0)&&(samples[a]<0)===(samples[b]<0)&&
       (samples[i]<0)!==(samples[a]<0)){
     const j=[i,a,b,c].reduce((u,v)=>abs(samples[u])<abs(samples[v])?u:v);
     samples[j]=samples[j]<0?.05:-.05;fixes++;
    }
   }
  }
  if(!fixes)break;
 }
 const edges=[];
 for(let axis=0;axis<3;axis++)for(let k=0;k<4;k++){
  const p=[0,0,0];
  p[(axis+1)%3]=k&1;p[(axis+2)%3]=k>>1;
  edges.push({axis,p,offset:at(...p)});
 }
 const vertices=[],triangles=[];
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const i=at(x,y,z),sum=[0,0,0];
  let count=0;
  for(const {axis,p,offset} of edges){
   const a=samples[i+offset],b=samples[i+offset+step[axis]];
   if((a<0)===(b<0))continue;
   for(let j=0;j<3;j++)sum[j]+=p[j];
   sum[axis]+=a/(a-b);count++;
  }
  if(!count)continue;
  cells[i]=vertices.push([x,y,z].map((v,k)=>o[k]+size*(v+sum[k]/count)))-1;
  if(!x||!y||!z)continue;
  for(let k=0;k<3;k++){
   if((samples[i]<0)===(samples[i+step[k]]<0))continue;
   const a=step[(k+1)%3],b=step[(k+2)%3];
   const loop=[cells[i],cells[i-a],cells[i-a-b],cells[i-b]];
   if(loop.includes(-1))throw Error('Missing jacket neighbour');
   if(samples[i]>0)loop.reverse();
   const [u,v,w,q]=loop;
   triangles.push([u,v,w],[u,w,q]);
  }
 }
 return {name:'Flight jacket',kind:'flight',layer:'jacket',vertices,triangles};
}

export function lookoutJacket(adjustRow){
 let base=trimPanel(jacketNet(adjustRow),(x,y,z)=>y-(abs(x)>182?wrist(x,z):hem(x,z)));
 base=trimPanel(base,(x,y,z)=>neck(x,z)-y);
 return rounded(base);
}

// Sample the actual rounded shell, including its folds, when attaching
// a pocket or a seam. The returned coordinate is on the nearest triangle.
export function draper(shell){
 const charts=[1,2].map(axis=>{
  const u=(axis+1)%3,v=(axis+2)%3;
  const key=(x,y)=>Math.floor(x/12)+512*Math.floor(y/12),groups=new Map();
  for(const tri of shell.triangles){
   const pts=tri.map(i=>shell.vertices[i]),[p,q,r]=pts;
   const a=q[u]-p[u],b=q[v]-p[v],c=r[u]-p[u],d=r[v]-p[v],den=a*d-c*b;
   if(abs(den)<1e-9)continue;
   const sample=(x,y)=>{
    const s=((x-p[u])*d-(y-p[v])*c)/den,t=((y-p[v])*a-(x-p[u])*b)/den;
    if(s>=-1e-7&&t>=-1e-7&&s+t<1.0000001)return p[axis]+s*(q[axis]-p[axis])+t*(r[axis]-p[axis]);
   };
   const low=k=>Math.floor(min(...pts.map(p=>p[k]))/12),high=k=>Math.floor(max(...pts.map(p=>p[k]))/12);
   for(let x=low(u);x<=high(u);x++)for(let y=low(v);y<=high(v);y++){
    const i=x+512*y;
    if(!groups.has(i))groups.set(i,[]);
    groups.get(i).push(sample);
   }
  }
  return (x,y,side=1)=>{
   let best=-Infinity;
   for(const fn of groups.get(key(x,y))??[]){
    const z=fn(x,y);
    if(z!=null)best=max(best,z*side);
   }
   if(!Number.isFinite(best))throw Error('Outside jacket at '+[axis,x,y,side]);
   return best*side;
  };
 });
 const [top,depth]=charts;
 const front=(x,y,h=0)=>[x,y,depth(x,y)+h];
 const back=(x,y,h=0)=>[x,y,depth(x,y,-1)-h];
 const shoulder=(x,z,h=0)=>[x,top(z,x)+h,z];
 const arm=(s,y,t,h=0)=>{
  const [l,r,b,f]=armRow(y);
  const x=(l+r)/2,z=(b+f)/2;
  const c=cos(t),d=sin(t);
  let lo=0,hi=104;
  const test=field(y);
  for(let i=0;i<16;i++){
   const m=(lo+hi)/2;
   if(test(s*(x+c*m),z+d*m)>0)hi=m;else lo=m;
  }
  return [s*(x+c*(lo+h)),y,z+d*(lo+h)];
 };
 return {front,back,shoulder,arm};
}
export const collarLine=(x,z)=>1449-.165*z-51*bell(x,67)*clamp(z/51);
export function splitJacket(shell){
 const collar=(x,y,z)=>y-collarLine(x,z),arms=(x,y,z)=>abs(x)>181?wrist(x,z)+58-y:-1;
 const panels=[
  trimPanel(trimPanel(shell,(...p)=>-collar(...p)),(...p)=>-arms(...p)),
  {...trimPanel(shell,collar),name:'Rib neck',kind:'rib'},
  ...[-1,1].map(s=>({...trimPanel(shell,(x,y,z)=>s*x>181?arms(x,y,z):-1),name:'Rib cuff '+s,kind:'rib'}))
 ];
 // A cut can round onto an adjacent boundary point. Coalesce it
 // before binding and remove any collapsed triangle at that edge.
 return panels.map(m=>{
  const vertices=[],unique=new Map();
  const map=rounded(m).vertices.map(p=>{
   const key=p.join(',');
   if(!unique.has(key))unique.set(key,vertices.push(p)-1);
   return unique.get(key);
  });
  const triangles=m.triangles.map(t=>t.map(i=>map[i])).filter(t=>new Set(t).size===3);
  return {...m,vertices,triangles};
 });
}

// Carry the bound edge uphill with the changing waist radius so that
// the two rows of stitching cannot bridge an air gap at the hip.
export function waistRing(row,d){
 return row.map(([x,y,z])=>{
  const length=Math.hypot(x,z),u=x/length,v=z/length;
  const scan=field(y+d);
  let lo=length-20,hi=min(length+18,180/abs(u));
  for(let j=0;j<18;j++){
   const k=(lo+hi)*.5;
   if(scan(k*u,k*v)<0)lo=k;else hi=k;
  }
  return [(lo+.61)*u,y+d,(lo+.61)*v];
 });
}
