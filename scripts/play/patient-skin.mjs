import {eyes} from './tailor-layers.mjs';
import {refineSkin} from './cast-subdivide.mjs';
import {trimPanel} from './cast-pattern.mjs';

export function rounded(m){
 return {...m,layer:m.layer||'base',vertices:m.vertices.map(p=>p.map(x=>{
  if(!Number.isFinite(x))throw Error('Invalid vertex on '+m.name);
  return +x.toFixed(3);
 }))};
}

function sculpt([x,y,z]){
 if(y<1415)return [x,y,z];
 // Local sculpt coordinates use the original portrait datum. Lower
 // the orbital level 15 mm in standing space to agree with body-1.
 y+=15;
 const a=Math.abs(x+1.225),s=x<-1.225?-1:1;
 const smooth=(q,l,r)=>{
  const u=Math.max(0,Math.min(1,(q-l)/(r-l)));
  return u*u*(3-2*u);
 };
 const bell=(q,o,d)=>Math.exp(-(((q-o)/d)**2));
 // Narrow, high temples. Leave room above the brow for the measured
 // wisps and the volume under the part. The globe pole is 16 mm in
 // front of its centre on this donor.
 const temple=smooth(a,38,74)*smooth(y,1520,1600);
 const pinna=smooth(a,58,72)*smooth(y,1577,1596)*smooth(y,1660,1641)*smooth(z,61,38)*smooth(z,-49,-9);
 const orbit=smooth(a,5,17)*smooth(a,66,46)*smooth(y,1616,1633)*smooth(y,1663,1645)*smooth(z,68,91);
 const ridge=smooth(y,1646,1712);
 const brow=smooth(z,12,100)*ridge;
 const neck=smooth(y,1430,1491)*smooth(y,1570,1516);
 const cheek=smooth(z,26,82)*bell(y,1596,29)*bell(a,46,18);
 const chin=smooth(z,59,102)*bell(y,1541,18);
 const jawline=smooth(z,2,64)*bell(y,1568,29)*smooth(a,24,50);
 const lid=bell(a,28,10)*bell(y,1636,6)*smooth(z,89,107);
 const lower=bell(a,30,10.3)*bell(y,1632,4.6)*smooth(z,90,105);
 const hollow=bell(y,1621,7)*bell(a,30,18)*smooth(z,71,97);
 const furrow=bell(y,1667,11)*smooth(z,79,100);
 const lip=bell(y,1564,6)*smooth(z,97,115);
 const nose=bell(y,1607,9)*bell(a,4,10)*smooth(z,113,131);
 return [x-s*(temple*9.7+3.9*pinna+5.1*jawline+3.2*cheek+neck*a*.153),
  y-15-15*ridge-13.2*pinna+.069*pinna*(y-1624)+.5*nose+1.7*chin+2.9*furrow+2.1*lip+
  lid*.49*Math.tanh((y-1635)/1.1)-1.43*lower,
  z-13*orbit-20*brow+.1*pinna+.36*(z-18)*pinna-.24*(y-1610)*pinna-
  6.1*cheek-1.2*hollow-1.7*chin+3.1*neck];
}

export function patientSkin({body,joints}){
 const iris=[468,473].map(id=>joints['face-'+id].xyz);
 const depth=(iris[0][2]+iris[1][2])/2;
 const centres=iris.map(([x,y])=>[x,y,depth-16]);
 const skin={...body,layer:'base',name:'Patient',vertices:body.vertices.map(sculpt),eyes:centres};
 const face=refineSkin(skin,([,y])=>y>1470?.56:null);
 const mesh=refineSkin(face,([x,y,z])=>z>76&&Math.abs(x)<50&&Math.abs(x)>10&&y>1605&&y<1635?.67:null);
 return [mesh,...eyes(centres)].map(rounded);
}
export function patientPortrait(data){
 const [{areas,digits,...skin},...globes]=patientSkin(data);
 return [rounded(trimPanel(skin,(_,y)=>y-1460)),...globes];
}
