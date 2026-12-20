import {eyes} from './tailor-layers.mjs';
import {grid} from './tailor-coat.mjs';
import {trimPanel,patternRow} from './cast-pattern.mjs';
import {refineSkin} from './cast-subdivide.mjs';
const {exp,abs,sign,min,max}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
function ramp(x,a,b){
 const t=max(0,min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
// The painted 04 back has a close crop, 03 and 05 expose the full lobe.
// Compress only the exposed cartilage. The helmet's flared lower lip
// masks the upper helix, not the whole pinna.
function watchForm([x,y,z]){
 if(y<1420)return [x,y,z];
 const a=abs(x),side=sign(x),back=ramp(z,44,-13),upper=ramp(y,1630,1715);
 const ear=ramp(a,59,83)*ramp(z,48,8)*ramp(z,-47,-15)*ramp(y,1545,1570)*ramp(y,1643,1619);
 const jaw=ramp(a,11,54)*bell(y-1543,51)*ramp(z,-17,64);
 const neck=ramp(y,1440,1505)*ramp(y,1570,1516);
 const cheek=bell(y-1584,30)*bell(a-52,22)*ramp(z,15,64);
 return [x+side*(-10.2*ear+3.5*jaw+1.65*cheek+3.8*neck*ramp(a,24,53)-a*.062*upper),
  y-11.5*upper-10.5*ear+ear*(y-1593)*.197,
  z+ear*(15+(z-3)*.29)+2.3*cheek+back*(9.6-1.1*ramp(y,1535,1600))+1.9*neck*ramp(z,0,46)-4*upper];
}
const line=[[1502,0],[1513,-1.5],[1526,-3],[1536,-1.6],[1545,-1.2],[1553,-2],
 [1561,-2.6],[1569,-1],[1579,-.45],[1589,-1.4],[1603,-.2],[1617,.48],[1637,0]];
function surface([x,y,z]){
 if(y<1500||y>1663||z< -15)return [x,y,z];
 // Round off the two cut corners on the superior helix and
 // return the lobe towards the cheek. Use the same shape either side.
 const ear=ramp(abs(x),58,71)*ramp(z,44,34)*ramp(z,-13,6);
 if(ear){
  const taper=4.8*bell(y-1554,6)+2.9*bell(y-1608,6);
  x-=sign(x)*ear*taper;
  y+=ear*(1.7*bell(y-1553,6)-1.4*bell(y-1610,5));
 }
 const a=abs(x),side=sign(x),f=ramp(z,35,88),orbit=bell(a-28.6,19)*bell(y-1608,10);
 const nostril=bell(y-1575,8)*bell(a-13,9);
 const lip=bell(y-1549,12)*bell(a-20,15);
 const brow=bell(y-1622-.06*a,8)*bell(a-31,21);
 const dz=patternRow(line,y)[0]*bell(a,23)+1.6*brow+1.2*nostril-.75*bell(y-1596,3.8)*bell(a-30,15);
 // Lift the temporal corners. Keep the lower margin lower at
 // the centre of the aperture so the white tapers at both ends.
 const lid=bell(y-1608,6.3)*ramp(z,76,89)*ramp(a,11,20)*ramp(a,51,40);
 const upper=ramp(y,1604,1609);
 const lift=lid*(1.20*bell(a-29,9)*upper+bell(a-40,7)*(1.53-4.5*Math.tanh((y-1607.5)/5.05))+.8*bell(a-23,6)*(1-upper));
 const tuck=lid*(4.52*bell(a-41,5.3)+.49*bell(a-18,4));
 return [x+side*f*(3.4*nostril+1.5*lip+.135*(a-28.6)*orbit),y+lift+f*(.10*(y-1608)*orbit-.55*lip),z+tuck+f*dz];
}
export function watchSkin(data){
 let skin={...data.body,kind:'skin',name:'Port watch',layer:'base',vertices:data.body.vertices.map(watchForm)};
 skin=refineSkin(skin,p=>p[1]>1440?.62:null);
 skin=refineSkin(skin,p=>p[1]>1490&&p[2]>-22?.56:null);
 skin.vertices=skin.vertices.map(surface);
 const mouth=grid('Behind lips','mouth','base',32,5,(u,v)=>{
  const x=(u-.5)*48;
  return [x,1543+v*12,118.5-.029*x*x];
 });
 return [skin,...eyes(skin.eyes).map((eye,i)=>({...eye,center:skin.eyes[i],layer:'base'})),mouth];
}
export function watchCut({kind,name,layer,eyes,vertices,triangles}){
 return trimPanel({kind,name,layer,eyes,vertices,triangles},(x,y)=>y-1496-Math.min(19,Math.max(0,Math.abs(x)-43)*.55));
}
