import {eyes} from './tailor-layers.mjs';
import {refineSkin} from './cast-subdivide.mjs';
import {trimPanel,patternRow} from './cast-pattern.mjs';

export const neckPlane=1478;
export function orderlyCut({vertices,triangles,kind,name,layer,eyes}){
 return trimPanel({vertices,triangles,kind,name,layer,eyes},(x,y)=>y-neckPlane);
}

export function orderlySkin({body}){
 const axis=(body.eyes[0][0]+body.eyes[1][0])/2;
 let skin={...body,vertices:body.vertices.map(v=>cranial(v,axis)),kind:'skin',name:'Orderly',layer:'base'};
 skin=refineSkin(skin,([x,y])=>y>1448?.68:null);
 skin=refineSkin(skin,([x,y,z])=>y>1505&&z>-38?.57:null);
 skin.vertices=skin.vertices.map(v=>sculpt(v,axis));
 skin.eyes=skin.eyes.map(([x,y,z])=>[x,y,z+.21]);
 return [skin,...eyes(skin.eyes).map((m,i)=>({...m,center:skin.eyes[i],layer:'base'})),lining(axis)];
}

const bell=(d,w)=>Math.exp(-((d/w)**2));
function fade(n,a,b){
 const t=Math.max(0,Math.min(1,(n-a)/(b-a)));
 return t*t*(3-2*t);
}
// Transfer the measured crown, ear bowls and neckline before subdivision.
// Allow more room at the cheek and at the angle of the mandible.
function cranial([x,y,z],axis){
 if(y<1390)return [x,y,z];
 const a=Math.abs(x-axis),s=Math.sign(x-axis),n=fade(y,1390,1472);
 const dome=fade(y,1654,1747),back=fade(z,32,-75);
 const outer=fade(a,26,70);
 const ear=fade(a,59,77)*fade(z,-45,-12)*fade(z,41,18)*fade(y,1566,1598)*fade(y,1660,1644);
 const base=fade(z,78,39);
 const temple=outer*bell(y-1656,66);
 const jaw=outer*bell(y-1580,26);
 const nape=fade(y,1513,1543)*fade(y,1578,1548)*back;
 const clavicle=fade(y,1567,1519)*n*base*(.55+.45*fade(a,27,66));
 const turn=fade(y,1584,1617)*base;
 const dx=1.3*base*fade(y,1512,1582)+1.8*turn+1.4*dome+.76*ear;
 const width=-1.2*temple-5.2*dome*outer+3.02*jaw-ear*(4.41+3.25*fade(y,1611,1591));
 const dz=back*(4.72+3.4*dome)*fade(y,1595,1654)+2.96*nape;
 return [x+dx+s*width,
  y-11.6*dome-3.8*fade(y,1660,1728)*bell(z+37,41)-27.4*clavicle+ear*(.216*(y-1641)-2.76),
  z+dz+ear*(.366*z-6.3+1.52*fade(y,1610,1594))+fade(y,1693,1746)*fade(z,4,78)*1.22];
}
// Offsets in fitting mm from the two profile traces. Keep the chin
// and philtrum narrower in influence than the raised brow shelf.
const depth=[
 [1513,0,22],[1532,.67,24],[1538,-.39,27],[1554,-2.25,14],
 [1565,1.24,17],[1572,-1.3,16],[1583,2.16,16],[1591,.29,13],
 [1596,-4.14,14],[1601,-1.34,13],[1605,-.63,11],[1610,1.39,11],[1625,1.14,12],
 [1636,2.06,11],[1647,4.45,27],[1659,2.46,31],[1674,.2,40],[1691,0,38]
];
function sculpt([x,y,z],axis){
 if(y<1506||z<20||y>=1700)return [x,y,z];
 const a=Math.abs(x-axis),side=Math.sign(x-axis),front=fade(z,32,75);
 const [push,w]=patternRow(depth,y);
 const orbit=fade(a,6,17)*fade(a,55,40)*fade(y,1619,1632)*fade(y,1655,1643);
 const rim=bell(a-31,16)*bell(y-1653,7.15);
 const lower=bell(y-1628-.06*(a-29),3)*bell(a-32,14);
 const fold=bell(y-1646+.007*(a-31)**2,1.65)*bell(a-32,16);
 const cheek=bell(y-1612,16)*bell(a-45,15);
 const corner=bell(y-1573,9)*bell(a-22,12);
 const bridge=bell(y-1618,17)*bell(a-7,5);
 const wing=bell(y-1601,8)*bell(a-13,7);
 const tip=bell(y-1605,13)*bell(a,14);
 const chin=bell(y-1535,13)*fade(z,64,103);
 const outer=bell(a-42,5)*bell(y-1637,5);
 const dx=.228*(a-30.6)*orbit+1.06*bridge+4.63*wing+4.98*corner+1.4*chin*fade(a,6,22);
 const dy=(.78+.25*(y-1637)+.74*bell(a-30,7)+.033*(a-31)-.43*outer-.065*(y-1637)*outer)*orbit+1.19*corner+1.19*tip-.55*chin;
 const dz=push*bell(a,w)+2.8*rim-.63*lower-.76*fold+1.4*cheek+2.64*wing-1.22*orbit*fade(a,32,47)+1.08*outer;
 return [x+front*dx*side,y+front*dy,z+front*dz];
}
function lining(axis){
 const vertices=[],triangles=[];
 for(let j=0;j<=7;j++)for(let i=0;i<=42;i++){
  const n=vertices.length,d=(i-21)*1.31;
  vertices.push([axis+d,1568+j*1.43,119-.032*d*d]);
  if(j&&i)triangles.push([n-44,n-43,n],[n-44,n,n-1]);
 }
 return {name:'Mouth interior',kind:'mouth',layer:'base',vertices,triangles};
}
