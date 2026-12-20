import {refineSkin} from './cast-subdivide.mjs';
import {eyes} from './tailor-layers.mjs';

const {abs,exp,min,max}=Math;
const bell=t=>exp(-t*t);
const ramp=(a,b,x)=>{const f=min(1,max(0,(x-a)/(b-a)));return f*f*(3-2*f)};

// The right and left ears span x196–264 and x275–345 in the two
// profile cells, y177–270. Their rims project to x131 and 398 in front.
// Lengthen the outer helix down into a full lobe while retaining
// connectivity to the temporal bone and the original conchal recess.
function structure([x,y,z]){
 if(y<1440)return [x,y,z];
 const s=Math.sign(x),a=abs(x);
 const skull=ramp(1542,1586,y);
 const temple=ramp(40,76,a)*ramp(68,13,z)*skull;
 const ear=ramp(58,76,a)*ramp(47,23,z)*ramp(-33,-4,z)*ramp(1558,1591,y)*ramp(1662,1633,y);
 const helix=ramp(48,67,a)*ramp(-49,-18,z)*ramp(68,19,z)*ramp(1550,1584,y)*ramp(1674,1638,y);
 const tip=ear*bell((y-1635)/8);
 const cheek=ramp(31,59,a)*ramp(7,67,z)*bell((y-1592)/24);
 const jaw=ramp(17,56,a)*ramp(-14,53,z)*bell((y-1558)/34);
 const throat=ramp(1452,1513,y)*ramp(1578,1529,y)*ramp(85,42,z);
 const crown=ramp(1643,1715,y);
 const arch=ramp(88,107,z)*bell((y-1645)/8);
 const chin=ramp(63,111,z)*bell((y-1522)/23);
 const nasal=bell(a/15)*ramp(105,126,z);
 const mouth=bell(a/25)*ramp(94,125,z)*bell((y-1562)/12);
 return [
  x+s*(2.5*jaw+1.55*cheek-3*temple-4.64*ear-2.42*tip+.069*a*throat-3*crown*ramp(21,63,a)),
  y-.18*crown*(y-1651)+ear*(-9.9+.224*(y-1608))-3.46*chin+.88*mouth+1.35*arch,
  z+ramp(-24,-79,z)*(5.42*skull+2.84*crown)+helix*(.43*(z-8)+(s>0?3:-4))+1.03*chin+4.08*arch+1.21*cheek+2.08*jaw+
   .8*nasal-4.6*nasal*bell((y-1587)/3.3)-4.4*crown*ramp(48,97,z)
 ];
}

function plane([x,y,z]){
 if(y<1512||z<64)return [x,y,z];
 const a=abs(x),s=Math.sign(x),u=a-30.24,v=y-1629;
 const eye=ramp(72,94,z)*ramp(24,12,abs(u))*ramp(17,7,abs(v));
 const upper=bell((v-4.6)/3.2),lower=bell((v+4.1)/3.1);
 const corner=bell((u-11)/5),inner=bell((u+11)/4);
 const wing=ramp(95,121,z)*bell((a-16)/6)*bell((y-1592)/6);
 const brow=ramp(83,101,z)*bell((v-13.33+.011*u*u)/6)*ramp(28,17,abs(u));
 const troughs=ramp(91,103,z)*ramp(1552,1568,y)*ramp(1596,1584,y)*bell((a-22-.46*(1589-y))/2.6);
 const lip=ramp(106,123,z)*bell((y-1562)/7);
 return [x+s*(eye*(.88*corner-3.63*inner)+1.28*wing),
  y+eye*(1.5*upper-.63*lower-1.29*corner-.38*inner)+lip*.12*(1562-y),
  z+eye*(.4*upper+.85*lower+1.6*bell((v+8)/3.1)+1.4*corner+.16*inner)+1.9*brow+.74*wing-
    1.16*troughs+lip*(1.68*bell((y-1556)/3.3)-.94*bell((y-1563)/1.22))];
}
export const fitterCut=1484;
export function fitterSkin({body}){
 const raw={...body,vertices:body.vertices.map(structure)};
 const fine=refineSkin(raw,([,y])=>y>1420?.54:null);
 const smooth=refineSkin(fine,([,y,z])=>y>1469&&z>-55?.51:null);
 const skin={...smooth,kind:'skin',layer:'base',name:'Motor pool fitter · head',vertices:smooth.vertices.map(plane)};
 const ocular=eyes(body.eyes.map(([x,y,z])=>[x,y-.71,z+.71]));
 return [skin,...ocular.map(m=>({...m,layer:'base'}))];
}

export function fitterRecess(){
 const vertices=[],triangles=[];
 for(let i=0;i<=52;i++){
  const x=i-26;
  for(const d of [-4.1,4.1])vertices.push([x,1564+d-.0047*x*x,126-.025*x*x]);
  const j=2*i;
  if(i)triangles.push([j-2,j,j+1],[j-2,j+1,j-1]);
 }
 return {vertices,triangles,layer:'base',kind:'recess',name:'Fitter lip shadow'};
}
