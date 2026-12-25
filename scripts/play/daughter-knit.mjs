import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';

export const bell=x=>Math.exp(-x*x);
export const ramp=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const tau=Math.PI*2;
const directions=Array.from({length:32},(_,i)=>[Math.cos(i*tau/32),Math.sin(i*tau/32)]);
const union=(a,b,r)=>Math.min(a,b)-Math.max(0,r-Math.abs(a-b))**2/(4*r);

// Gather support lines on the actual child form. Include the adjoining
// arm triangles at the upper shoulder where the area tags change sides.
function supports(skin){
 const rows=new Map();
 for(const t of skin.triangles)for(let k=0;k<3;k++){
  const i=t[k],p=skin.vertices[i],q=skin.vertices[t[(k+1)%3]];
  if(q[1]<=p[1])continue;
  const arm=skin.areas[i].endsWith('arm');
  for(let y=Math.max(784,Math.ceil(p[1]/4)*4);y<=Math.min(q[1],1416);y+=4){
   if(!rows.has(y))rows.set(y,[[],[],[]]);
   const u=(y-p[1])/(q[1]-p[1]),x=p[0]+u*(q[0]-p[0]),z=p[2]+u*(q[2]-p[2]);
   if(!arm||y>=1300)rows.get(y)[0].push([x,z,arm?70*ramp((1340-y)/40):0]);
   if(arm)rows.get(y)[x>0?1:2].push([Math.abs(x),z,0]);
  }
 }
 // The abrupt change in shoulder slope at the 03 support line can
 // fall between two planes. Include that crest in both neighbours.
 for(const [x,h,z] of skin.vertices)if(h>1320&&h<1366){
  for(let y=Math.floor(h/4)*4;y<=h+5;y+=4)rows.get(y)[0].push([x,z,0]);
 }
 return rows;
}

// A common arm and torso construction for the two nested surfaces.
// The second envelope starts from the same measured supports. Its
// separate cutting tables and fold fields set the additional ease.
function radial(points,[u,r,c,f],ease,power){
 const back=(f+c)/2,depth=(f-c)/2;
 const planes=directions.map(([dx,dz])=>{
  let d=dx*u+dz*back+(Math.abs(dx*r)**power+Math.abs(dz*depth)**power)**(1/power);
  for(const [x,z,loss] of points)d=Math.max(d,dx*x+dz*z+ease-loss);
  return d;
 });
 return (x,z)=>{
  let edge=-Infinity;
  for(let i=0;i<directions.length;i++){
   const value=x*directions[i][0]+z*directions[i][1]-planes[i];
   if(value>edge)edge=value;
   if(edge>28)return edge;
  }
  return edge;
 };
}
export function sleeveLine(table,y,side){
 const [a,b,c,d]=patternRow(table,y),drift=side<0?-16*ramp((1030-y)/200)+4*bell((y-1100)/65):0;
 return [(a+b)/2,(b-a)/2,c+drift,d+drift];
}
const inner=[
 [780,190,.29],[803,191,.29],[825,195,.29],[865,193,.29],[890,188.33,.21],
 [902,187.5,.21],[921,180.6,.11],[937,177,.09],[955,171,.04],[977,164,.01],[1030,154,0]
];
export function armDivider(y,z){
 const [base,angle]=patternRow(inner,y);
 return base-angle*z;
}
export function shell(skin,{waist,sleeves,extra,fold,neck,cuff,hem,layer}){
 const supportsByRow=supports(skin),rows=new Map(),coat=layer==='coat';
 for(const [y,points] of supportsByRow){
  const [a,b,c]=patternRow(waist,y);
  const squeeze=bell((y-917)/65),pad=extra+6*bell((y-1342)/31)-(coat?4.6:2.65)*squeeze;
  const core=radial(points[0],[0,a,b,c],pad,coat?1.8:1.98);
  const arms=[1,-1].map((s,j)=>radial(points[1+j],sleeveLine(sleeves,y,s),pad,2));
  rows.set(y,(x,z)=>{
   const h=Math.abs(x);
   let d=h>220?80:core(x,z);
   let w=h<67||y>=1364?80:arms[x>0?0:1](h,z);
   if(Math.min(w,d)>25)return 25;
   // At the wrist the arm passes ahead of the side seam. Keep both
   // sleeve linings clear of the hem even at the close waist tangents.
   const [t,s]=fold(x,y,z);
   d=Math.max(d-t,794-y);
   w=Math.max(w-s,784-y,y-(coat?1352:1342));
   if(y<1152){
    const line=armDivider(y,z);
    const strength=ramp((1152-y)/42);
    d=Math.max(d,h-line+(coat?3.5:4.75)-60*(1-strength));
    w=Math.max(w,line-h+(coat?3.5:4.75)-60*(1-strength));
   }
   return union(d,w,.2+(coat?28:13)*ramp((y-(coat?1152:1196))/94));
  });
 }
 let mesh=skinSurface([[-300,300],[780,1420],[-200,232]],4,(x,y,z)=>{
  const f=rows.get(y);
  return f?Math.max(f(x,z),y-1412):50;
 });
 const near=mesh.vertices.map(()=>[]);
 for(const [a,b,c] of mesh.triangles){near[a].push(b);near[b].push(c);near[c].push(a)}
 for(let j=0;j<6;j++){
  const v=mesh.vertices;
  mesh.vertices=v.map((p,i)=>{
   const t=.36+.34*ramp((p[1]-1230)/125);
   const avg=[0,0,0];
   for(const k of near[i])for(let a=0;a<3;a++)avg[a]+=v[k][a];
   return p.map((x,a)=>x+t*(avg[a]/near[i].length-x));
  });
 }
 mesh=trimPanel(mesh,(x,y,z)=>neck(x,z)-y);
 mesh=trimPanel(mesh,(x,y,z)=>y-(Math.abs(x)>armDivider(y,z)?cuff(x,z):hem(x,z)));
 return {...mesh,layer,kind:layer};
}

// Hidden sleeve and back tangents follow the form with knitting ease.
// The front painting sets the scoop, 13 px rib and 25 px waistband.
const waist=[
 [800,173,-103,125],[928,170,-95,137],[988,154,-84,138],[1076,136,-80,129],
 [1160,133,-94,119],[1244,142,-112,115],[1300,149,-112,101],[1330,150,-105,83],
 [1350,130,-95,71],[1372,100,-82,61],[1395,78,-71,58],[1412,68,-63,56]
];
const sleeves=[
 [823,190,237,39,103],[876,191,239,26,94],[920,190,242,16,85],[982,177,243,0,82],
 [1050,164,240,-18,79],[1110,155,234,-32,72],[1180,148,218,-42,57],
 [1250,142,212,-52,51],[1305,123,206,-65,60],[1332,108,193,-64,54],[1358,75,135,-55,48]
];
export const knitNeck=(x,z)=>1393-13*ramp((z+7)/60)-6*bell(x/49)*ramp(z/35);
export const knitCuff=(x,z)=>854+.09*(z-60)-Math.sign(x)*3;
export const knitHem=(x,z)=>919+2*Math.cos(.044*x)+3*ramp(-z/64);
function fold(x,y,z){
 const a=Math.abs(x),side=ramp((a-109)/50),phase=.048*x+.026*z;
 const tuck=bell((y-1000)/39)*Math.sin(y*.123+.79*Math.cos(phase));
 const sleeve=bell((y-1090)/64)*(1.8*Math.cos(.149*y+.063*z)+1.3*Math.sin(.091*y-.049*x));
 return [(1.6*tuck+1.55*side*Math.cos(.09*y+phase))*ramp((y-986)/48),sleeve];
}
export function daughterKnit(skin){
 return shell(skin,{waist,sleeves,extra:5.7,fold,neck:knitNeck,cuff:knitCuff,hem:knitHem,layer:'knit'});
}

export function ribbing(x,y,z){
 const neck=knitNeck(x,z)-y,arm=y<1010&&Math.abs(x)>armDivider(y,z);
 const bottom=y-(arm?knitCuff(x,z):knitHem(x,z));
 const edge=neck<60?neck-32:bottom-(arm?43:61);
 const angle=arm?Math.atan2(x-Math.sign(x)*214,z-(x>0?64:48)):Math.atan2(x,z+6);
 const wale=angle*(neck<60?52:arm?22:100);
 return {edge,wale};
}
