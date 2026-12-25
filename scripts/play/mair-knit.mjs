import {patternRow,trimPanel,panelEdges} from './cast-pattern.mjs';
import {skinSurface} from './tailor-surface.mjs';
import {mairSleevePoint} from './mair-sleeves.mjs';

const {PI,sin,cos,hypot,abs,max,min,atan2}=Math;
export function ramp(a,b,y){
 const u=max(0,min(1,(y-a)/(b-a)));
 return u*u*(3-2*u);
}

// The long side panels hang clear of both knees. Keep the waist under
// the belt. Lower front and rear leather are separate open panels.
export const sections=[
 [465,221,-145,149],[530,218,-138,143],[655,209,-121,136],[760,204,-118,133],
 [818,203,-122,135],[864,197,-124,135],[940,179,-112,137],[1010,160,-87,142],
 [1060,149,-77,144],[1140,144,-74,147],[1190,147,-81,148],
 [1255,157,-94,152],[1320,169,-108,132],[1360,181,-111,116],
 [1405,169,-108,95],[1435,129,-98,80],[1465,85,-78,70],[1499,64,-68,64]
];
const arms=[
 [1105,236,-40,49,62],[1180,217,-29,50,66],[1220,208,-32,51,66],
 [1300,192,-37,57,72],[1350,174,-41,61,73],[1390,153,-43,57,63],
 [1415,136,-45,52,56],[1434,114,-48,44,47],[1452,84,-48,37,38],[1478,56,-37,11,17]
];
const angles=Array.from({length:40},(_,i)=>[cos(i*PI/20),sin(i*PI/20)]);

// Support planes keep each cross section outside Mair's measured
// surface. The arm is an independent section until the underarm join.
function envelope(row,cx,cz,rx,rz,n){
 const h=angles.map(([a,b])=>{
  let d=a*cx+b*cz+(abs(a*rx)**n+abs(b*rz)**n)**(1/n);
  for(const [x,z,ease] of row)d=max(d,a*x+b*z+ease);
  return d;
 });
 return (x,z)=>{
  let d=-1e4;
  for(let i=0;i<h.length;i++){
   const [a,b]=angles[i];
   d=max(d,a*x+b*z-h[i]);
   if(d>31)break;
  }
  return d;
 };
}

function section(y,groups){
 const [r,b,f]=patternRow(sections,y);
 const trunk=envelope(groups[0],0,.5*(f+b),r,.5*(f-b),1.72);
 const [cx,cz,rx,rz]=patternRow(arms,y);
 const sleeves=[1,-1].map((s,i)=>{
  const left=i*ramp(1350,1180,y);
  const u=cx+left*3,v=cz-left*11;
  const bound=envelope(groups[i+1],u,v,rx,rz,2);
  return (x,z)=>{
   const a=(x-u)/rx,c=(z-v)/rz;
   const oval=(hypot(a,c)-1)*rx;
   const mix=ramp(1185,1220,y);
   return oval*(1-mix)+bound(x,z)*mix;
  };
 });
 const amplitude=ramp(1180,1210,y)*ramp(1410,1355,y);
 return (x,z)=>{
  const a=abs(x),s=x>0?0:1;
  let core=trunk(x,z),arm=a<45||y<1168||y>1478?50:sleeves[s](a,z);
  if(min(core,arm)>29)return 29;
  const t=atan2(x,z);
  const weight=ramp(1080,1165,y)*ramp(1410,1270,y);
  core-=(1.08*sin(23*t+.025*y)+1.7*sin(10*t-.006*y))*weight;
  const phase=.088*y+.045*(a-cx)+sin(.084*z+y*.012);
  arm-=amplitude*(2.3*sin(phase)+1.1*cos(2.3*phase)+1.4*sin(.05*z+a*.03));
  const radius=5+18*ramp(1186,1308,y);
  const blend=max(0,radius-abs(core-arm));
  return min(core,arm)-blend*blend/(4*radius);
 };
}

// Bridge the irregular boundary of the sampled armhole to the turned
// sleeve's exact 64-point ring. Stitch in increasing angular order.
function joinSleeve(mesh,ring,s){
 const {vertices,triangles}=mesh;
 const angle=([x,,z])=>{
  const t=atan2(s*x-(s>0?215:218),z+(s>0?29:40));
  return t<0?t+2*PI:t;
 };
 const idx=new Map(vertices.map((p,i)=>[p,i]));
 const a=ring.map(p=>[angle(p),idx.get(p)]).sort((p,q)=>p[0]-q[0]);
 const b=Array.from({length:64},(_,j)=>{
  const t=j*PI/32;
  return [t,vertices.push(mairSleevePoint(s,t,1180))-1];
 });
 let i=0,j=0;
 const rise=(list,k)=>k<list.length?list[k][0]:k===list.length?list[0][0]+PI*2:Infinity;
 while(i<a.length||j<b.length){
  const u=a[i%a.length][1],v=b[j%64][1];
  const face=rise(a,i+1)<rise(b,j+1)?[u,v,a[++i%a.length][1]]:[u,v,b[++j%64][1]];
  triangles.push(s>0?face:face.reverse());
 }
}

export function mairKnit(skin){
 const step=4,rows=new Map(),fields=new Map();
 for(let y=452;y<=1512;y+=step)rows.set(y,[[],[],[]]);
 for(const [i,[x,y,z]] of skin.vertices.entries()){
  if(y<459||y>1480)continue;
  const arm=skin.areas[i].endsWith('arm');
  if(arm&&y<1180)continue;
  const center=step*Math.round(y/step);
  for(let k=-4;k<=4;k++){
   const q=center+k*step,row=rows.get(q);
   if(!row)continue;
   const pad=7.7+.8*ramp(1020,1290,y)-.045*(q-y)**2;
   row[arm?(x>0?1:2):0].push([arm?abs(x):x,z,pad]);
  }
 }
 for(const [y,row] of rows)fields.set(y,section(y,row));
 const mesh=skinSurface([[-308,308],[452,1512],[-192,196]],step,(x,y,z)=>
  max(460-y,y-1500,fields.get(y)(x,z)));
 const ns=mesh.vertices.map(()=>[]);
 for(const [a,b,c] of mesh.triangles){ns[a].push(b);ns[b].push(c);ns[c].push(a)}
 for(let pass=0;pass<4;pass++){
  const old=mesh.vertices;
  mesh.vertices=old.map((p,i)=>p.map((v,k)=>v+.62*ns[i].reduce((d,j)=>d+old[j][k]-v,0)/ns[i].length));
 }
 const keep=trimPanel(mesh,(x,y,z)=>min(y-(abs(x)>161&&y>1150?1188:490+3*cos(.027*x+.014*z)),
  1475-y-93*ramp(0,60,z)*ramp(75,18,abs(x))));
 const loops=panelEdges(keep);
 for(const s of [1,-1]){
  const ring=loops.find(r=>r.every(p=>s*p[0]>158&&abs(p[1]-1188)<.1));
  if(!ring)throw Error('Missing arm join '+JSON.stringify(loops.map(r=>[r.length,r[0]])));
  joinSleeve(keep,ring,s);
 }
 return {...keep,layer:'coat',kind:'wool',name:'Mair · ribbed long cardigan'};
}

// Continue the actual neck opening into a standing rib. Return the
// edge toward the body so the knit has an inside face in oblique views.
export function mairNeck(m){
 const loop=panelEdges(m).find(r=>r.every(p=>p[1]>1370));
 const vertices=[],triangles=[],n=loop.length;
 const steps=[[0,0],[.24,.08],[.69,.19],[1,.45],[.96,.78],[.83,.95],[.42,1],[0,1.04],[-.21,1.1]];
 for(const [j,[h,b]] of steps.entries())for(const [i,[x,y,z]] of loop.entries()){
  const rise=ramp(65,20,z);
  const broad=rise*(.95+.05*cos(.11*x+.08*z));
  const height=5+15*broad;
  const inset=(.05+.072*rise)*b;
  vertices.push([x*(1-inset),y+h*height,z*(1-inset)]);
  if(!j)continue;
  const a=(j-1)*n+i,q=(j-1)*n+(i+1)%n;
  triangles.push([a,a+n,q+n],[a,q+n,q]);
 }
 return {vertices,triangles,kind:'ribStand',layer:'coat',name:'Mair · ribbed neck return'};
}

// The inside of the open V is visible almost edge-on between the
// throat and the far shoulder. Fit a linen yoke inside the thick knit.
// It follows the scapula and slopes inward to the actual neck.
export function mairYoke(skin){
 const m=trimPanel(skin,(x,y,z)=>min(y-1350,173-abs(x),1468-y,
  abs(x)-38,abs(x)-46-.56*max(0,z),82-abs(z)));
 const vertices=m.vertices.map(([x,y,z])=>[x*1.016,y+2.25,z*1.015]);
 // Turn the exposed edges under toward the skin. Leave them 0.1 mm
 // proud to keep the top surfaces distinct when exported to millimetres.
 const triangles=m.triangles.slice();
 const ref=new Map(m.vertices.map((p,i)=>[p,i]));
 for(const ring of panelEdges(m)){
  const base=vertices.length;
  for(const [x,y,z] of ring)vertices.push([x*1.0007,y+.1,z*1.0007]);
  for(let i=0;i<ring.length;i++){
   const j=(i+1)%ring.length,a=ref.get(ring[i]),b=ref.get(ring[j]);
   triangles.push([b,a,base+i],[b,base+i,base+j]);
  }
 }
 return {...m,vertices,triangles,layer:'apron',kind:'buffLinen',name:'Mair · shirt yoke'};
}
