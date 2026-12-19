// Olin Marr's head. The neutral viewer stores a winning mesh ID and a
// perspective-correct position. Keep a separate ID per fibre so a pixel
// never picks up a tangent from the tuft behind it.
import {marrSample} from './marr-material.mjs';
import {marrFinish06} from './marr-hands.mjs';

const {abs,sin,cos,PI}=Math;
const bell=x=>Math.exp(-x*x);
function fibres(m){
 const n=m.groom==='shaft'?(m.kind==='brow'?8:11):
  m.name.includes('silver temples')?13:m.name.includes('fringe')?15:12;
 const size=n*3,faces=(n-1)*(m.groom==='shaft'?4:6);
 if(m.vertices.length%size||m.vertices.length/size*faces!==m.triangles.length)
  throw Error('Unexpected fibre sections in '+m.name);
 const part=[];
 for(let i=0;i<m.vertices.length/size;i++){
  const offset=i*size;
  const vertices=m.vertices.slice(offset,offset+size).map(p=>p.slice());
  const triangles=m.triangles.slice(i*faces,i*faces+faces).map(t=>t.map(k=>k-offset));
  if(m.kind==='moustache'){
   // Keep the roots fixed. Curve the tips around the lip corners and
   // overlap fine groups in the shallow V at the centre.
   const x=vertices[1][0]-.55,a=abs(x),side=Math.sign(x);
   const seed=sin(i*5.21+m.tone*1.274+side*3.9);
   const loose=(i+m.tone*3)%11===0;
   for(const [j,p] of vertices.entries()){
    const t=Math.floor(j/3)/(n-1),bend=sin(PI*t);
    const wave=sin(a*1.13+.42*side);
    const splay=(2.2*wave+seed)*bend+.55*seed*t*t;
    const drop=2.7*bell(a/9)+.24*wave+(loose?1.3*seed:0)-.87*bell((a-23)/8);
    p[0]+=.82*side*splay-1.07*side*t*t*bell((a-29)/7);
    p[1]+=-drop*t+.43*seed*bend+1.15*bell((a-7)/7)*bend;
    p[2]+=bend*(-.63+.81*wave)+t*(.35+.68*seed);
   }
  }
  part.push({...m,name:m.name+' · '+i,vertices,triangles,fibre:true});
 }
 return part;
}

export function groom07(meshes){
 const shaped=meshes.map(m=>{
  if(m.kind==='moustache'&&m.groom==='roots'){
   // The centre is opaque above the Cupid's bow. Keep the outer tips
   // separate from the narrow backing so the lip line stays visible.
   return {...m,vertices:m.vertices.map(([x,y,z])=>{
    const a=abs(x-.55),pad=bell(a/18)*bell((y-1556)/5.5);
    return [x,y-1.46*pad,z+1.46*pad];
   })};
  }
  if(m.kind!=='hair')return m;
  const vertices=m.vertices.map(([x,y,z])=>{
   const a=abs(x-.55),sign=Math.sign(x-.55);
   const temple=bell((a-67)/17)*bell((y-1614)/38)*bell((z-48)/26);
   const rim=bell((y-1675)/11)*bell((a-23)/22)*bell((z-104)/18);
   const fringe=m.name.includes('fringe');
   const burn=bell((z-46)/18)*bell((y-1594)/25)*bell((a-66)/14);
   const brush=m.name.includes('silver temples')||m.name.includes('wisps');
   return [x-sign*temple*.78,y+rim*(fringe?2.6:.9)+burn*(brush?5.9:4.3),z-2.8*temple-3.3*burn-.7*rim];
  });
  return {...m,vertices};
 });
 const result=shaped.flatMap(m=>m.groom==='curl'||m.groom==='shaft'?fibres(m):[m]);
 result.push(...guidedLocks(result.find(m=>m.name==='Marr • curl bed')));
 if(result.length>65535)throw Error('Too many surfaces for the review renderer');
 return result;
}

// Reconstruct the centreline of one strand. Interpolate adjacent unit
// tangents in the fitted frame. The renderer supplies xyz after the
// perspective divide, even when multiple curls cross a single pixel.
export function strandAxes(mesh){
 const pts=mesh.vertices.filter((_,i)=>i%3===1);
 const vector=(p,q)=>q.map((v,i)=>v-p[i]);
 const axis=pts.map((p,i)=>{
  const d=vector(pts[Math.max(0,i-1)],pts[Math.min(pts.length-1,i+1)]);
  const length=Math.hypot(...d)||1;
  return d.map(x=>x/length);
 });
 return pts.slice(1).map((end,i)=>{
  const p=pts[i],d=vector(p,end);
  const scale=1/(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]||1);
  return {p,d,scale,start:axis[i],delta:vector(axis[i],axis[i+1])};
 });
}
export function strandLight(axes,x,y,z,S,C,out){
 let best=Infinity,t=0,index=0;
 for(let i=0;i<axes.length;i++){
  const {p,d,scale}=axes[i];
  const dx=x-p[0],dy=y-p[1],dz=z-p[2];
  const u=Math.max(0,Math.min(1,(dx*d[0]+dy*d[1]+dz*d[2])*scale));
  const dist=(dx-u*d[0])**2+(dy-u*d[1])**2+(dz-u*d[2])**2;
  if(dist<best){best=dist;t=u;index=i}
 }
 const {start,delta}=axes[index];
 const a=start[0]+delta[0]*t,b=start[1]+delta[1]*t,c=start[2]+delta[2]*t;
 const len=Math.sqrt(a*a+b*b+c*c)||1;
 // Half-vector of the viewer and the fitting lamp, whose position is
 // fixed in the turntable camera. A wide secondary lobe is warmer.
 const h=(.254*(a*C-c*S)+.343*b+.905*(a*S+c*C))/len;
 out[0]=Math.exp(-42*(h-.085)**2);
 out[1]=Math.exp(-11*(h+.225)**2);
 out[2]=(index+t)/axes.length;
}

// Keep pigment in rest space as the camera turns. Use Marr's eroded
// hair charts only. The two obliques are reserved for checking the fit.
export function curlPigment(maps,views,x,y,z,color){
 const smooth=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)};
 const a=Math.abs(x-.55),d=z-14;
 const axial=smooth((Math.abs(d)-a*.91+20)/49);
 const top=smooth((y-1716)/13);
 color.fill(0);
 function sample(index,mix){
  if(!mix)return;
  const v=views['face-'+(index+1)];
  const k=8000/(8000-x*v.sin-z*v.cos);
  const u=(v.center-256+v.scale*(z*v.sin-x*v.cos))*k;
  const r=(v.level-y)*v.scale*k;
  marrSample(maps['hair'+index],255.5+v.rollCos*u-v.rollSin*r,255.5+v.rollSin*u+v.rollCos*r,color,mix*(1-top));
 }
 sample(d>0?0:3,axial);
 sample(x>0?2:4,1-axial);
 if(top)marrSample(maps.curl,x*.94+.71*z,1.37*z+.53*x,color,top,true);
}

export function marrFinish07(meshes,pixels,surface,xyz,depth,w,h,sheets,views,textured,S,C){
 marrFinish06(meshes,pixels,surface,xyz,depth,w,h,sheets,views,textured);
 if(!textured||!sheets.marr)return;
 if(!Number.isFinite(S+C))throw Error('Missing turntable orientation');
 const {abs,max,min}=Math;
 const channels=[0,0,0],color=[0,0,0];
 const axes=sheets.marrAxes??=new WeakMap();
 const field=[];
 const ease=x=>{const t=max(0,min(1,x));return t*t*(3-2*t)};
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const id=surface[i],m=meshes[id];
  if(m.layer!=='hair')continue;
  const x=xyz[3*i]-.55,y=xyz[3*i+1],z=xyz[3*i+2],a=abs(x),j=4*i;
  const side=ease((a-41)/22)*ease((1685-y)/52)*ease((z+22)/50);
  if(m.kind==='hair')curlPigment(sheets.marr,views,x+.55,y,z,color);
  if(!m.fibre){
   if(m.kind==='hair'){
    const gain=.97-.07*side;
    for(let c=0;c<3;c++)pixels[j+c]=gain*(pixels[j+c]*.38+color[c]*.62);
   }
   continue;
  }
  if(!field[id]){
   if(!axes.has(m))axes.set(m,strandAxes(m));
   field[id]=axes.get(m);
  }
  strandLight(field[id],x+.55,y,z,S,C,channels);
  const [key,fill,t]=channels;
  const facial=m.groom==='shaft',silver=m.tone===(facial?6:7);
  const lift=.42+.58*ease(t*4);
  const base=silver?(facial?82:99):11+5.3*m.tone;
  const peak=facial?.58:1.09;
  const glint=(key*(silver?93:53)+fill*(silver?45:24))*lift*peak;
  const tint=facial?.44:.15;
  const pigment=(base+side*13)*(.76+.24*lift);
  for(let c=0;c<3;c++){
   const tone=pigment*(1-(silver?.047:.098)*c)+glint*(1-.04*c)+ (facial?4-c*2:0);
   pixels[j+c]=facial?pixels[j+c]*tint+tone*(1-tint):
    pixels[j+c]*tint+color[c]*.52+tone*.33;
  }
 }
}

// Guide curves in the fitting frame. The high rolls overlap each other
// above the forehead. The grey fans sweep back from each temple and
// turn down behind the ear. Both ends of a roll tuck into the crop.
const forelock=[
 [[-35,1688,85],[-29,1683,103],[-19,1680,112],[-12,1687,111],[-14,1697,103],[-24,1697,98],[-26,1691,99],[-19,1687,95]],
 [[-25,1690,86],[-20,1699,98],[-10,1703,96],[-4,1695,107],[-10,1687,111],[-17,1690,103],[-10,1693,97]],
 [[-15,1691,96],[-7,1683,109],[7,1680,114],[17,1685,112],[29,1682,109],[37,1674,100],[43,1676,88],[38,1686,78]],
 [[0,1690,90],[7,1692,109],[19,1690,111],[27,1680,113],[34,1673,105],[42,1676,96],[42,1686,89],[35,1691,93],[28,1686,92]],
 [[32,1697,75],[19,1699,90],[12,1707,91],[10,1714,78],[14,1717,66],[20,1710,71],[21,1702,70]],
 [[-11,1698,85],[1,1700,100],[9,1708,88],[3,1718,71],[-8,1720,65],[-12,1715,76],[-7,1710,83],[-2,1712,69]],
 [[-34,1691,77],[-43,1693,83],[-47,1687,86],[-50,1676,86],[-57,1672,78],[-61,1677,65],[-58,1684,54]],
 [[55,1663,60],[57,1670,73],[52,1679,81],[46,1687,88],[45,1693,81],[50,1696,68],[55,1690,60],[53,1686,57]],
 [[-19,1716,57],[-24,1724,51],[-16,1731,38],[-5,1729,30],[-2,1723,37],[-6,1719,43]],
 [[-6,1713,54],[2,1724,59],[8,1730,48],[17,1728,41],[26,1719,35],[27,1715,30]],
 [[22,1707,61],[33,1713,61],[39,1712,53],[39,1704,51],[31,1702,58],[30,1706,53]]
];

const fan=[
 [[57,1651,51],[65,1645,51],[74,1642,40],[79,1646,25],[79,1643,15],[76,1636,20],[73,1638,30],[66,1642,31]],
 [[61,1648,52],[69,1651,49],[75,1659,36],[73,1662,25],[75,1657,17],[80,1652,18],[77,1653,29],[68,1657,32]],
 [[61,1640,51],[71,1637,49],[76,1630,37],[75,1631,21],[77,1623,9],[73,1622,0],[70,1627,-2],[65,1632,5]],
 [[59,1624,42],[69,1626,48],[74,1621,44],[73,1618,33],[76,1610,34],[73,1602,41],[67,1601,46],[62,1605,44]],
 [[62,1610,32],[68,1605,35],[71,1595,44],[67,1584,44],[65,1589,38],[66,1597,38],[62,1601,33]],
 [[65,1668,27],[76,1668,17],[76,1663,3],[75,1652,-6],[76,1656,-16],[70,1664,-15],[70,1663,-4],[68,1659,1]],
 [[59,1651,-31],[66,1647,-27],[75,1642,-17],[78,1630,-10],[75,1622,-15],[72,1626,-24],[71,1636,-25],[63,1636,-21]],
 [[63,1630,-22],[70,1633,-27],[69,1645,-36],[65,1649,-42],[61,1644,-52],[59,1636,-49],[59,1634,-37],[55,1637,-32]],
 [[50,1614,-39],[65,1618,-39],[69,1612,-27],[67,1602,-24],[67,1592,-35],[61,1594,-46],[54,1590,-46]],
 [[49,1591,-40],[62,1584,-42],[59,1574,-47],[54,1570,-54],[53,1577,-61],[54,1583,-55],[47,1586,-45]],
 [[53,1670,46],[64,1678,47],[67,1683,33],[65,1675,27],[71,1668,32],[68,1668,44],[61,1671,49]]
];

function point(curve,u){
 const k=Math.min(curve.length-2,Math.floor(u)),t=u-k;
 const a=curve[Math.max(0,k-1)],b=curve[k],c=curve[k+1],d=curve[Math.min(curve.length-1,k+2)];
 return b.map((x,i)=>x+t*.5*((c[i]-a[i])+t*(2*a[i]-5*x+4*c[i]-d[i]+t*(3*x-a[i]-3*c[i]+d[i]))));
}

function guidedLocks(cap){
 let seed=64135;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const unit=a=>{const m=Math.hypot(...a)||1;return a.map(x=>x/m)};
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const output=[];
 // Project the measured arcs onto the actual fitted bed. A profile
 // tracing alone leaves some loops floating behind the ear in 3/4 view.
 function seated(p,f){
  const normal=unit([p[0]-.55,.76*(p[1]-1620),.62*(p[2]-17)]);
  const local=[];
  let best=Infinity;
  for(let i=181;i<43*181;i++){
   const v=cap.vertices[i],dd=(v[0]-p[0])**2+(v[1]-p[1])**2+(v[2]-p[2])**2;
   best=Math.min(best,dd);
   if(dd<best+200)local.push([v,dd]);
  }
  let total=0;
  const near=[0,0,0];
  for(const [v,dd] of local){
   const w=Math.exp((best-dd)/49);
   for(let j=0;j<3;j++)near[j]+=w*v[j];
   total+=w;
  }
  const root=near.map(x=>x/total);
  const max=Math.min(1,5*f);
  const bias=p[1]>1700?1.15:p[1]<1620?.05:1.85;
  return p.map((x,j)=>root[j]+max*(x-root[j])*.37+normal[j]*((bias+2.7)*max-2.7));
 }
 function bundle(guide,grey,spread,count){
  const steps=(guide.length-1)*3;
  const centres=Array.from({length:steps+1},(_,i)=>seated(point(guide,i/3),sin(PI*i/steps)));
  const sections=centres.map((p,i)=>{
   const next=centres[Math.min(i+1,steps)],prev=centres[Math.max(i-1,0)];
   const along=unit(next.map((x,j)=>x-prev[j]));
   const n=unit([p[0],.76*(p[1]-1620),.62*(p[2]-17)]);
   const lateral=unit(cross(along,n));
   return {p,lateral,n:cross(lateral,along)};
  });
  for(let j=0;j<count;j++){
   const loose=j%9===0;
   const phase=random()*2*PI,radius=(.155+random()*.24)*(loose?.66:1);
   const across=spread*((j+random())/count-.5),lift=(random()-.51)*spread*(loose?1.5:.6);
   const vertices=[],triangles=[];
   for(const [k,{p,lateral,n}] of sections.entries()){
    const t=k/steps,f=sin(PI*t),w=radius*(1-.88*t**3);
    const u=f*(across+sin(phase+8*t)*1.86+.49*cos(phase+23*t));
    const v=f*(lift+.94*sin(phase-12*t))+(loose?1:0)*f;
    for(const lane of [-1,0,1]){
     const i=vertices.length;
     vertices.push(p.map((x,d)=>x+(u+lane*w)*lateral[d]+(v+(lane===0?.81:0)*w)*n[d]));
     if(k&&lane===1)triangles.push([i-5,i-4,i-1],[i-5,i-1,i-2],[i-4,i-3,i],[i-4,i,i-1],
      [i-3,i-5,i-2],[i-3,i-2,i]);
    }
   }
   const tone=random()<grey?7:Math.floor(random()*7);
   output.push({name:'Marr • guided curl '+output.length,kind:'hair',layer:'hair',groom:'curl',tone,fibre:true,vertices,triangles});
  }
 }
 for(const guide of forelock)bundle(guide,.108,7.6,24);
 for(const side of [1,-1])for(const [i,path] of fan.entries()){
  const guide=path.map(([x,y,z],j)=>[side*x+.55,y+(side<0?2.3*sin(i+j*.63):0),z+(side<0?3.1*cos(j*.52-i):0)]);
  bundle(guide,i<5?.33:i<7?.2:.1,i===4?5.6:8.6,22);
 }
 return output;
}
