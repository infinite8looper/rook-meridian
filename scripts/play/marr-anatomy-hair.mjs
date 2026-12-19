// Olin Marr's short curls have no clear part. The dark upper lip,
// brows, sideburns and grey temples are separate from the skin.
import {grid} from './tailor-coat.mjs';
import {frontDepth} from './tailor-features.mjs';
const {abs,cos,sin,PI,exp}=Math;
const rad=PI/180;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.max(0,Math.min(t,1));
const bell=t=>exp(-t*t);
function values(rows,x){
 let i=1;
 while(i<rows.length-1&&rows[i][0]<x)i++;
 const a=rows[i-1],b=rows[i];
 return a.slice(1).map((v,k)=>mix(v,b[k+1],clamp((x-a[0])/(b[0]-a[0]))));
}

// azimuth from nose in degrees, lower edge height in millimetres.
// Front fringe at row 84, temple row 143; sideburns run to row
// 235. Hook over the helix at row 181. Nape at rear row 334.
const hairline=[
 [0,1681],[10,1682],[23,1681],[32,1678],[41,1665],[49,1635],
 [53,1625],[57,1618],[62,1598],[65,1582],[69,1580],[73,1583],
 [77,1598],[84,1612],[91,1616],[98,1613],[102,1605],[106,1575],
 [110,1550],[116,1543],[127,1536],[142,1530],[163,1527],[180,1524]
];
// Sections from the front, both profiles and nape. Outer curls add
// several millimetres above these values.
const sections=[
 [1525,50,-49,84],[1547,57,-57,87],[1570,62,-66,90],[1590,65,-73,95],
 [1615,69,-81,101],[1630,74,-82,106],[1650,77,-80,111],[1668,74,-72,112],
 [1682,69,-62,109],[1694,62,-53,103],[1705,53,-42,93],[1714,42,-30,78],
 [1721,31,-17,65],[1726,18,-3,48],[1728,9,8,35],[1729,0,22,22]
];
function edge(a){
 const at=t=>values(hairline,abs(t))[0];
 return (.5*at(a)+.25*(at(a-2.5)+at(a+2.5)))-3.4*bell((a-21)/12)+2.7*bell((a+18)/10)
  +.81*sin(a*rad*19)+.64*sin(a*rad*29);
}
function surface(a,h,r=0){
 const [width,nape,front]=values(sections,h),t=a*rad;
 const p=sin(t),q=cos(t),s=v=>Math.sign(v)*abs(v)**.89;
 const f=clamp((1729-h)/8);
 const d=f*(r+1.15*sin(14*t+.14*h)+1.18*cos(21*t-.091*h)+.96*sin(28*t+.22*h));
 const temple=bell((h-1611)/31)*bell((abs(a)-63)/10);
 return [.55+(width+d+1.9*temple)*s(p),h-2.3*clamp((h-1700)/24),
  (nape+front)*.5+((front-nape)*.5+d)*s(q)+4*temple];
}
function cap(){
 const mesh=grid('Marr • curl bed','hair','hair',180,42,(u,v)=>{
  const a=u*360-180,t=sin(v*PI/2),y=mix(edge(a),1728,t);
  return surface(a,y,-7*bell(v/.024));
 });
 // Close to a single vertex. The last row deliberately stops short of
 // the pole so rounding at export never collapses a triangle.
 const end=mesh.vertices.length;
 mesh.vertices.push([.55,1726.7,22]);
 for(let i=end-181;i<end-1;i++)mesh.triangles.push([i,i+1,end]);
 // Return the open edge into the skull to seal the negative space
 // behind the ears from below, particularly on rear three-quarter turns.
 const inner=mesh.vertices.length;
 for(let i=0;i<=180;i++){
  const [x,y,z]=mesh.vertices[i];
  mesh.vertices.push([mix(.55,x,.56),y+4,mix(18,z,.55)]);
  if(i)mesh.triangles.push([inner+i-1,inner+i,i],[inner+i-1,i,i-1]);
 }
 return mesh;
}

// Placements from measured inner and outer edges in the front
// portrait. Use the actual fitted skin as the root depth.
function whiskers(skin){
 const meshes=[],head={...skin,triangles:skin.triangles.filter(([i])=>{
  const [x,y,z]=skin.vertices[i];return abs(x)<62&&y>1529&&y<1650&&z>64;
 })};
 for(const side of [-1,1])for(const brow of [false,true]){
  const kind=brow?'brow':'moustache';
  const band=brow?[[0,1624,1625],[.09,1622.4,1626.8],[.23,1623,1628.8],[.52,1625,1631],[.78,1624,1629],[1,1618,1620]]:
   [[0,1554,1568],[.16,1553.5,1570],[.38,1554,1569],[.68,1552,1565],[.91,1548,1560],[1,1546,1554]];
  const mesh=grid('Marr • '+(side===1?'right ':'left ')+kind,kind,'hair',28,8,(u,v)=>{
   const [bottom,top]=values(band,u);
   const x=.55+side*(brow?mix(9+3.5*v,50,u):u*(34-3*v));
   const y=mix(bottom,top,v)+.47*sin(47*u+1.3*v);
   const d=frontDepth(head,x,y);
   const volume=(brow?2.15*(1-(1-u)**10):6.5)*sin(PI*v)**.52*(1-u**9);
   return [x,y,d+volume-.26+.48*sin(49*u+3*v)];
  },side<0);
  // Sparse short fibres start within the band. Use its own edges
  // as anchors so tips follow both the lip and orbital curvature.
  for(let j=0;j<52;j++){
   const u=(j+.5)/52,upper=brow&&j%2===0;
   const i=Math.floor(28*u);
   const at=row=>mesh.vertices[row*29+i].map((v,k)=>mix(v,mesh.vertices[row*29+i+1][k],28*u-i));
   const root=at(upper?6:2),end=at(upper?8:0);
   const dx=side*(1-u**6)*((brow?1.75:.46+1.56*u)+.85*sin(17*j));
   const dy=(upper?1:-1)*(.72+.65*cos(9.2*j));
   const w=.39+.16*sin(j*4.2);
   for(let r=0;r<=3;r++){
    const t=r/3;
    for(const s of [-1,1]){
     const k=mesh.vertices.length;
     const x=mix(root[0],end[0],t)+dx*t+s*w*(1-.87*t);
     const y=mix(root[1],end[1],t)+dy*t;
     const z=mix(root[2],end[2],t)+.23+.21*sin(PI*t);
     mesh.vertices.push([x,y,mix(z,frontDepth(head,x,y)+.19,t)]);
     if(r&&s===1){
      const a=[k-3,k-2,k],b=[k-3,k,k-1];
      if(!upper){a.reverse();b.reverse()}
      mesh.triangles.push(a,b);
     }
    }
   }
  }
  meshes.push(mesh);
 }
 return meshes;
}

// A small coiled lock sweeps a curved ribbon around a local tangent
// plane. Root and tail descend into the underlying scalloped bed. The
// shape is fixed in object space, so all cameras see the same locks.
const unit=p=>p.map(v=>v/(Math.hypot(...p)||1));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
function curls(){
 const vertices=[],triangles=[];
 let seed=71403;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 function lock(a,h,size){
  const origin=surface(a,h),[x,y,z]=origin;
  const n=unit([x-.55,(y-1620)*.42,(z-20)*.67]);
  const e=unit(cross([0,1,0],n)),f=cross(n,e);
  const phase=random()*2*PI,hand=random()<.5?1:-1;
  const run=(1.14+random()*.79)*PI*hand;
  const r=(4.6+random()*4.3)*size,width=(1.75+random()*2.1)*size;
  const rise=.65+random()*1.3;
  const centre=t=>{
   const k=phase+run*t,R=r*(1.24-.66*t)*Math.min(1,t*5,(1-t)*5);
   const dx=R*cos(k),dy=.88*R*sin(k);
   const bump=rise*sin(PI*t)**.7-4.1*bell(t/.2)-3.5*bell((1-t)/.19);
   return origin.map((v,i)=>v+dx*e[i]+dy*f[i]+bump*n[i]);
  };
  const count=11;
  for(let j=0;j<=count;j++){
   const t=j/count,p=centre(t);
   const A=centre(Math.max(0,t-.01)),B=centre(Math.min(1,t+.01));
   const side=unit(cross(B.map((v,i)=>v-A[i]),n));
   const w=width*(1-.85*t**3);
   for(let l=0;l<=3;l++){
    const angle=PI*l/3,across=-w*cos(angle),lift=w*(1.4*sin(angle)-1);
    const k=vertices.length;
    vertices.push(p.map((v,i)=>v+side[i]*across+n[i]*lift));
    if(j&&l)triangles.push([k-5,k-4,k],[k-5,k,k-1]);
    // The reverse side is visible along the silhouette as the lock
    // turns. Join the underside to prevent detached tips in profile.
    if(j&&l===3)triangles.push([k-4,k-7,k-3],[k-4,k-3,k]);
   }
  }
 }
 // Stagger locks and vary their pitch. Use smaller coils at each
 // temple and by the neck, and closely packed arcs above the brow.
 for(const h of [1532,1543,1554,1565,1576,1587,1598,1609,1620,1632,1644,1656,1668,1679,1689,1699,1708,1716,1723,1727]){
  const [radius]=values(sections,h);
  const count=Math.ceil(2*PI*radius/12);
  for(let i=0;i<count;i++){
   const a=360*((i+.11+.78*random())/count)-180;
   if(h<edge(a)+5||h<1619&&abs(a)<109)continue;
   const size=Math.min(1,.56+(h-edge(a))/38);
   lock(a,Math.min(1728,h+Math.min(4,(1729-h)/2)*(random()*2-1)),size);
  }
 }
 return {name:'Marr • overlapping curls',kind:'hair',layer:'hair',vertices,triangles};
}

// Short tapered locks along the boundary break the otherwise hard
// temple line. The roots begin inside the cap near its first full ring.
function wisps(){
 const vertices=[],triangles=[];
 const n=270;
 for(let i=0;i<n;i++){
  const a=360*(i+.5)/n-180;
  const side=abs(a)>43&&abs(a)<82;
  const run=(side?-1:1)*Math.sign(a)*(1.6+1.4*sin(i*4.7));
  const length=(side?2.7:1.3)+1.6*sin(i*3.09+.83);
  const width=.49+.21*sin(i*1.86);
  const y=edge(a);
  const start=Math.min(11,.061*(1728-y));
  for(let j=0;j<=5;j++){
   const t=j/5,q=a+t*run+.94*sin(t*PI)*cos(i*3);
   const center=mix(y+start,mix(y,edge(q),.66)-length,t);
   for(let k=0;k<=2;k++){
    const b=q+(k-1)*width*(1-.92*t);
    const r=.25+.49*sin(t*PI)-2.2*bell(t/.21)-.44*abs(k-1)-3*t*t;
    const p=surface(b,center,r);
    const l=vertices.length;
    vertices.push(p);
    if(j&&k)triangles.push([l-4,l,l-3],[l-4,l-1,l]);
    if(j&&k===2)triangles.push([l-3,l,l-2],[l-3,l-2,l-5]);
   }
  }
 }
 return {name:'Marr • temple and nape wisps',kind:'hair',layer:'hair',vertices,triangles};
}

export function marrHair(skin){
 return [cap(),curls(),wisps(),...whiskers(skin)];
}
