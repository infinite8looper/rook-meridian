import {neckCut} from './cast-portrait.mjs';
import {refineSkin} from './cast-subdivide.mjs';
import {grid} from './tailor-coat.mjs';
import {eyes} from './tailor-layers.mjs';

export function clerkEase(t){return t<0?0:t>1?1:t*t*(3-2*t)}
export function clerkBell(t){return Math.exp(-t*t)}
const g=clerkBell,s=clerkEase;
export function shapeClerk([x,y,z]){
 const a=Math.abs(x),dir=Math.sign(x);
 const top=s((y-1645)/102),back=s((10-z)/70)*s((y-1475)/39);
 const temple=s((a-44)/26)*s((y-1594)/50);
 const ear=s((a-65)/10)*s((32-z)/18)*s((z+39)/23)*s((1661-y)/12)*s((y-1587)/18);
 const face=s((z-40)/35);
 const eye=face*g((a-30)/17)*g((y-1646)/12);
 const shelf=face*g((y-1660)/10)*g((a-27)/25);
 const alar=s((z-99)/15)*g((y-1608)/9);
 const tip=s((z-119)/10)*g((y-1607)/10);
 const lip=s((z-93)/19)*g((y-1583)/14);
 const chin=s((z-21)/33)*s((1581-y)/26)*s((y-1513)/23);
 const lobe=ear*g((y-1608)/11);
 return [
  x+dir*(.95*eye*(a-30)/18+.284*alar*a+3.41*lip*g((a-24)/8)+2.55*chin*g((a-23)/20)
   -3.72*temple-4.25*ear-1.09*lobe-2.6*top*g((y-1728)/17)
   +2.8*s((1530-y)/31)*s((a-31)/23)*s((y-1419)/44))+2.13*temple,
  y-12.75*top+eye*(.35+.146*(y-1646))+.143*(y-1650)*ear-1.38*lobe
    +6.16*tip+.68*lip+chin*(-2.46+5.7*s((104-z)/31)),
  z+back*(15.6+4.1*g((y-1703)/27)-6.7*s((y-1716)/33)-16.6*s((1589-y)/50))+ear*(.248*(z-1)-1.74+.161*(1624-y))
   +3.45*shelf+1.56*face*g((y-1690)/26)-1.23*tip+1.43*eye+3.1*g((a-3)/18)*face*g((y-1627)/19)
   +1.65*g((a-12)/8)*face*g((y-1608)/11)+chin*(3.3-4.45*g((y-1564)/9))
   +s((z-85)/18)*g((a-10)/14)*(1.34*g((y-1575)/5)-1.09*g((y-1587)/4))
   +s((80-z)/32)*s((z+12)/40)*s((1548-y)/33)*12.6 ];
}

export function clerkHead({body}){
 const form={...neckCut(body,1360),kind:'skin',layer:'base',name:'Motor pool clerk',eyes:body.eyes};
 form.vertices=form.vertices.map(shapeClerk);
 form.eyes=body.eyes.map(([x,y,z])=>[x,y+.34,z+1.93]);
 const head=refineSkin(refineSkin(form,()=>.89),([x,y,z])=>y>1490&&z>-45?.85:null);
 for(const p of head.vertices){
  const [x,y,z]=p,a=Math.abs(x);
  const edge=s((a-68)/8)*s((30-z)/13)*s((z+19)/10)*s((1659-y)/14)*s((y-1590)/10);
  const lower=g((y-1603)/6),upper=g((y-1646)/6);
  p[0]+=Math.sign(x)*edge*(1.16*lower-.96*upper);
  p[1]-=edge*(1.47*upper+.42*lower);
  // Flatten the angle at the jaw and the underside of the chin.
  const angle=g((y-1543)/16)*g((a-37)/15)*s((z+1)/41);
  p[0]+=Math.sign(x)*2.42*angle;
  p[1]-=1.52*angle;
  const gap=g((y-1582.1)/4)*s((z-99)/15)*s((28-a)/11);
  p[1]-=.353*(y-1582.1)*gap;
  const lids=g((y-1645)/7.2)*s((z-73)/9);
  const lateral=g((a-44)/6.1),duct=g((a-19)/4.2);
  p[1]+=lids*(.46+.85*g((a-31)/10)*s((y-1643)/4)+lateral*(.42-.47*(y-1644.2))+.46*duct);
  p[2]+=lids*(.94*lateral-.48*duct);
  p[2]-=1.55*g((a-40)/7)*g((y-1646)/4.7)*s((z-78)/9);
  p[2]+=2.08*g((y-1589)/3.8)*g((a-6)/8)*s((z-118)/6);
  p[2]+=s((z-106)/11)*g((y-1573)/4)*g(a/19)*1.92;
 }
 // Relax the upper rim and lobes while retaining the curved inner bowl.
 const neighbours=new Map();
 for(const t of head.triangles)for(const i of t){
  const [x,y,z]=head.vertices[i];
  if(Math.abs(x)<67||y<1591||y>1657||z< -28||z>24)continue;
  if(!neighbours.has(i))neighbours.set(i,new Set());
  for(const j of t)if(i!==j)neighbours.get(i).add(j);
 }
 for(let k=0;k<6;k++){
  const updates=[];
  for(const [i,list] of neighbours){
   const p=head.vertices[i],[x,y,z]=p;
   const w=.63*s((Math.abs(x)-67)/6)*Math.max(s((y-1635)/11),s((1617-y)/12),s((-13-z)/8));
   const total=[0,0,0];
   for(const j of list)head.vertices[j].forEach((q,d)=>total[d]+=q);
   updates.push([i,p.map((q,d)=>q+w*(total[d]/list.size-q))]);
  }
  for(const [i,p] of updates)head.vertices[i]=p;
 }
 const seal=grid('Oral cavity','mouth','base',48,24,(u,v)=>{
  const theta=(u-.5)*2*Math.PI,h=(v-.5)*8;
  return [Math.sin(theta)*22,1584+h,103+Math.cos(theta)*6];
 });
 return [head,seal,...eyes(head.eyes).map(m=>({...m,layer:'base'}))];
}
