import {eyes} from './tailor-layers.mjs';
import {refineSkin} from './cast-subdivide.mjs';
import {trimPanel,patternRow} from './cast-pattern.mjs';
export const neckPlane=1472;
export function medicCut({vertices,triangles,kind,name,layer,eyes}){
 return trimPanel({vertices,triangles,kind,name,layer,eyes},(_,y)=>y-neckPlane);
}
export function medicSkin({body}){
 let skin={...body,vertices:body.vertices.map(cranium),name:'Slate medic',kind:'skin',layer:'base'};
 skin=refineSkin(skin,([,y])=>y>1450?.59:null);
 skin=refineSkin(skin,([,y,z])=>y>1512&&z>-40?.67:null);
 skin.vertices=skin.vertices.map(shape);
 polish(skin);
 skin.vertices=skin.vertices.map(bridgeProfile);
 return [skin,...eyes(skin.eyes).map((m,i)=>({...m,layer:'base',center:skin.eyes[i]})),innerLip()];
}
const {exp,abs,sign}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
function ramp(x,a,b){
 const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
// Profile and front residuals in fitting mm. Leave room for the two
// braided rows at the back and a swept hairline that wraps the temple.
function cranium([x,y,z]){
 if(y<1393)return [x,y,z];
 const a=abs(x),n=ramp(y,1393,1470);
 const scalp=ramp(y,1626,1705);
 const edge=ramp(z,91,25)*ramp(a,21,63);
 const ear=bell(y-1609,30)*ramp(z,-40,-14)*ramp(z,41,20)*ramp(a,54,78);
 const bowl=ramp(y,1569,1590)*ramp(y,1651,1635)*ramp(z,-29,-6)*ramp(z,37,17)*ramp(a,53,76);
 const jaw=bell(y-1580,23)*ramp(a,26,58);
 const neck=bell(y-1517,58)*ramp(z,95,42);
 const radius=-2.08*edge-3.05*scalp*ramp(a,7,55)-5.75*ear-4.2*bowl*bell(y-1590,9)-2.07*jaw+3.65*neck*ramp(a,13,46);
 const peak=bell(a-81,2.3)*bell(y-1634,5)*ramp(z,13,3);
 return [x+sign(x)*radius*n-1.25*ramp(y,1586,1634)*edge+2.13*ear+2.11*neck,
  y-14.24*ramp(y,1655,1741)+bowl*(.067*(y-1611)-1.14)-2.71*peak,
  z+2.82*scalp*ramp(z,27,-33)+bowl*(-.98+.326*z)+3.45*neck];
}
const bridge=[
 [1516,0,19],[1531,1.13,17],[1542,.95,15],[1554,-.66,12],
 [1564,1.38,15],[1571,-1.87,11],[1577,.81,15],[1585,-4.78,14],
 [1590,-7.95,10],[1596,-3.12,11],[1600,.46,10],[1608,3.31,11],
 [1616,1.21,9],[1628,-.81,16],[1644,2.96,22],[1657,2.46,23],[1673,-.79,27],[1690,-2.39,28],[1725,0,25]
];
function shape([x,y,z]){
 if(y<1516||z<12||y>1725)return [x,y,z];
 const a=abs(x),s=sign(x),face=ramp(z,19,68);
 const [relief,w]=patternRow(bridge,y);
 const lid=ramp(a,8,17)*ramp(a,53,39)*ramp(y,1613,1626)*ramp(y,1648,1636);
 const fold=bell(y-1639+.023*(a-31)**2,1.9)*bell(a-30,18);
 const brow=bell(y-1649+.009*(a-34)**2,6.6)*bell(a-32,15);
 const cheek=bell(y-1604,13)*bell(a-45,19);
 const wing=bell(y-1595,9)*bell(a-13,6);
 const tip=bell(y-1597,11)*bell(a,12);
 const lip=bell(y-1567,12)*bell(a-19,12);
 const chin=bell(y-1536,16)*bell(a,26);
 const dx=3.01*wing+1.35*lip+.096*(a-29.5)*lid+1.89*bell(a-25,18)*bell(y-1538,19);
 const dy=1.27*tip+1.65*wing-.21*lip+.61*chin+(.84+.087*(y-1630)+.046*(a-31))*lid;
 const dz=1.57*bell(y-1596,5.2)*bell(a,16)+relief*bell(a,w)+2.31*brow-1.06*fold+2.92*wing+1.64*cheek-.71*lid*ramp(a,27,43);
 return [x+face*s*dx*ramp(a,0,7),y+face*dy-.93*bell(y-1569,2.1)*bell(a,17)*ramp(z,103,119),z+face*dz];
}
function innerLip(){
 const vertices=[],triangles=[];
 for(let j=0;j<9;j++)for(let i=0;i<=46;i++){
  const I=vertices.length,x=(i-23)*1.09;
  vertices.push([x,1560.4+j*1.49,117.8-.041*x*x]);
  if(i&&j)triangles.push([I-48,I-47,I],[I-48,I,I-1]);
 }
 return {name:'Lip interior',kind:'mouth',layer:'base',vertices,triangles};
}
// Round the transitions between sparsely sampled rim points, especially
// at the outer helix and at the tip between the nasal wings.
function polish(head){
 const edges=head.vertices.map(()=>[]),zone=[];
 for(const t of head.triangles)for(let j=0;j<3;j++)edges[t[j]].push(t[(j+1)%3]);
 head.vertices.forEach(([x,y,z],i)=>{
  if(y<1510||y>1665)return;
  const ear=ramp(abs(x),56,72)*ramp(z,25,16)*ramp(z,-35,-19)*ramp(y,1570,1588)*ramp(y,1656,1634);
  const nose=ramp(z,112,124)*bell(y-1599,9.7)*ramp(abs(x),22,13);
  if(ear+nose>.012)zone.push([i,.78*nose+.68*ear]);
 });
 for(let k=0;k<17;k++){
  const prev=head.vertices.slice();
  for(const [i,t] of zone)head.vertices[i]=prev[i].map((v,j)=>v+t*(edges[i].reduce((s,q)=>s+prev[q][j],0)/edges[i].length-v));
 }
}

// Correct the two central profile ridges after smoothing. The visible
// tip is below the donor landmark in the front and both obliques.
function bridgeProfile([x,y,z]){
 const a=abs(x);
 if(y<1571||y>1656)return [x,y,z];
 if(z<82){
  // Round each lobe toward the jaw without pulling the attachment
  // down with it. The inner and outer tips rise around a small pad.
  const d=abs(x+1)-65.41;
  const lobe=bell(y-1585,6.3)*bell(z-19,11.7)*ramp(a,56,61)*ramp(a,75,68);
  return [x,y+lobe*(2.62-3.73*bell(d,3.62)),z+.73*lobe*bell(d,4.29)];
 }
 const arch=bell(a,13.5)*ramp(z,86,107);
 const shift=-3.9*bell(y-1600,10.4)+1.95*bell(y-1622,5.4)-1.77*bell(y-1635,4.9);
 const tip=bell(y-1594,6.71)*ramp(z,117,129);
 return [x,y+shift*arch,z-2.1*tip+.99*bell(y-1608,7)*arch];
}
