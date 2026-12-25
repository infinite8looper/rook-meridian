import {refineSkin} from './cast-subdivide.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {eyes} from './tailor-layers.mjs';
import {depthField,strand} from './cast-strands.mjs';
const {abs,exp,min,max,sin,cos,PI}=Math;
const g=t=>exp(-t*t);
const ramp=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};

// Broad gonial angles, compact neck and short temple. The two pinnae
// run from row 192 down to 286. Keep the lower lobe fully visible.
function guardForm([x,y,z]){
 if(y<1430)return [x,y,z];
 const s=Math.sign(x),b=abs(x);
 const ear=ramp(56,77,b)*ramp(49,23,z)*ramp(-43,-9,z)*ramp(1546,1577,y)*ramp(1656,1631,y);
 const jaw=ramp(13,54,b)*ramp(-8,42,z)*g((y-1540)/33);
 const cheek=ramp(25,60,b)*ramp(6,57,z)*g((y-1582)/23);
 const neck=ramp(1442,1507,y)*ramp(1584,1532,y)*ramp(94,32,z);
 const dome=ramp(1640,1721,y);
 const chin=g((y-1521)/18)*ramp(81,116,z);
 return [x+s*(4.38*jaw+4.07*cheek+.086*b*neck-ear*(3.67+2.2*g((y-1629)/9))-.05*b*dome),
  y+ear*(-9.36+.129*(y-1606))+.9*ear-.154*dome*(y-1640)-2.57*chin,
  z+ear*(2.9+.28*(z-11))+1.57*jaw+1.76*cheek+2.41*chin-13.2*dome*ramp(8,109,z)+4.1*dome];
}

function guardFace([x,y,z]){
 if(y<1489||z<43)return [x,y,z];
 const b=abs(x),u=b-30,v=y-1619;
 const socket=ramp(56,83,z)*ramp(23,13,abs(u))*ramp(15,7,abs(v));
 const outside=g((u-12)/4.4),inside=g((u+11)/4);
 const top=g((v-4.44)/3.3),bottom=g((v+4.24)/3.3);
 const brow=ramp(78,96,z)*g((v-13.1-.28*u+.008*u*u)/6.8)*ramp(27,16,abs(u));
 const nostril=g((b-14)/5.8)*g((y-1582)/6.8)*ramp(93,122,z);
 const philtrum=g(b/3.1)*g((y-1571)/6.2)*ramp(107,127,z);
 const fold=g((b-18-.51*(1579-y))/2.1)*ramp(94,111,z)*g((y-1561)/14);
 const lip=ramp(102,127,z)*g((y-1554)/10.2);
 return [x+Math.sign(x)*(socket*(1.52*outside-3.67*inside)+1.92*nostril),
  y+socket*(.66*top-.67*bottom-1.28*outside-.67*inside)-.56*lip,
  z+socket*(1.87*outside+.31*inside+.75*top+1.18*bottom+1.24*g((v+8)/3.55))+3.78*brow+
   1.22*nostril-.86*philtrum-.51*fold+1.48*ramp(123,143,z)*g((y-1587)/9)+lip*(1.5*g((y-1547)/3.42)-2.02*g((y-1554)/1.82))];
}
export const guardCut=1486;
export function guardNeck({kind,name,layer,eyes,vertices,triangles}){
 // Trim the open portrait smoothly across the shoulder slope, leaving
 // the full continuous surface untouched for the measured stance.
 return trimPanel({kind,name,layer,eyes,vertices,triangles},(x,y,z)=>
  y-guardCut-10*ramp(47,89,abs(x))+11*ramp(22,56,z));
}
export function guardSkin({body}){
 const raw={...body,vertices:body.vertices.map(guardForm)};
 const skin=refineSkin(refineSkin(raw,([,y])=>y>1425?.56:null),([,y,z])=>y>1465&&z>-60?.51:null);
 skin.vertices=skin.vertices.map(guardFace);
 skin.eyes=body.eyes.map(([x,y,z])=>[x,y-.83,z+.54]);
 return [{...skin,name:'Guard head',kind:'skin',layer:'base'},...eyes(skin.eyes).map(m=>({...m,layer:'base'}))];
}
export function guardFeatures(skin){
 const vertices=[],triangles=[];
 for(let j=0;j<=54;j++){
  const x=j-27,i=j*2;
  for(const h of [-4.32,4.32])vertices.push([x,1554+h-.0048*x*x,122.45-.029*x*x]);
  if(j)triangles.push([i-2,i,i+1],[i-2,i+1,i-1]);
 }
 const out=[{vertices,triangles,name:'Lip recess',kind:'recess',layer:'base'}];
 const front=depthField(skin,([,y,z])=>y>1594&&y<1659&&z>39);
 let seed=14103;
 const pick=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(const side of [1,-1]){
  // Face-1 inner brow heads near (260,183), (285,182) and outer
  // peaks at (205,168), (336,167). The last hairs arc down sharply.
  for(let k=0;k<458;k++){
   const t=pick()**1.22,x=6.1+44*t;
   const y=1626.85+.241*(x-6)-.017*max(0,x-29)**2+(pick()-.5)*(7.01-4.61*t*t);
   const dx=2.38+3.4*pick()+2.51*t,dy=2.7+1.93*pick()-7.62*t*t;
   const path=Array.from({length:9},(_,j)=>{
    const f=j/8,u=side*(x+dx*f),v=y+dy*f+1.19*sin(PI*f);
    return [u,v,front(u,v)+(j?1.05*sin(2.66*f):-.95)];
   });
   out.push({...strand('Angular brow','brow',path,.089+pick()*.175,pick()),control:'brows'});
  }
  const [cx,cy,cz]=skin.eyes[+(side<0)];
  for(let i=0;i<79;i++){
   const f=i/78,u=-10.1+22.89*f,x=cx+side*u;
   const delta=y=>front(x,y)-cz-16*Math.sqrt(max(0,1-(u/14.8)**2-((y-cy)/14.2)**2));
   let a=cy+8,b=a;
   while(a>cy-3&&delta(a)>0){b=a;a-=.22}
   if(a<=cy-3)continue;
   for(let j=0;j<14;j++){
    const m=(a+b)*.5;
    if(delta(m)<0)a=m;else b=m;
   }
   const y=b+.62,z=front(x,y),curve=pick()*(1+1.6*f),length=2.6+1.68*f+pick()*.91;
   if(z<74)continue;
   const path=Array.from({length:7},(_,j)=>{
    const t=j/6;
    return [x+side*t*curve,y-1.24*t+.91*t*t,z+(j?length*t-.26:-.86)];
   });
   out.push({...strand('Upper lash','lash',path,.086+.117*pick(),pick()),control:'brows'});
  }
 }
 // Short, irregular stubble. Sample the two side fields separately
 // from the chin to retain texture when the cheeks are viewed on edge.
 const chin=depthField(skin,([,y,z])=>y>1490&&y<1600&&z>45);
 for(const side of [1,-1]){
  const cheek=depthField({vertices:skin.vertices.map(([x,y,z])=>[z,y,x*side]),triangles:skin.triangles});
  for(let i=0;i<2200;i++){
   const front=i>=1480;
   const u=front?pick()*36:33+79*pick(),y0=1507+pick()*91;
   if(front){
    if(y0>1536+.29*u||y0<1513+.0041*u*u)continue;
   }else if(y0<1529-.17*(u-43)||y0>1596-.43*(u-39)+2.81*sin(.14*u)-3.9*sin(1079*i))continue;
   const length=1.4+2.51*pick(),angle=(pick()-.47)*1.18+(front?.38:-.12);
   const path=[];
   for(let j=0;j<=3;j++){
    const t=j/3,h=j?.23+.78*t:-.58,a=u+t*length*angle,y=y0-t*length;
    path.push(front?[side*a,y,chin(a*side,y)+h]:[side*(cheek(a,y)+h),y,a]);
   }
   if(path.some(([x,y,z])=>!Number.isFinite(x+z)||(front?z<82:abs(x)<30)))continue;
   out.push({...strand(front?'Chin stubble':'Jaw stubble','beard',path,.098+pick()*.107,pick()),control:'brows',jaw:!front});
  }
 }
 return out;
}
