import {eyes} from './tailor-layers.mjs';
import {refineSkin} from './cast-subdivide.mjs';
import {trimPanel,patternRow} from './cast-pattern.mjs';

const {abs,sign,exp,max,min}=Math;
const gauss=(x,r)=>exp(-((x/r)**2));
function step(x,a,b){
 const t=min(1,max(0,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
// Match the width across the lower face and reduce pinna flare at
// the same time. Keep the ear bowl connected to its mastoid.
function align([x,y,z],axis){
 if(y<=1400)return [x,y,z];
 const a=abs(x-axis),side=sign(x-axis);
 const level=step(y,1400,1499);
 const rim=step(a,54,79)*step(z,42,8)*step(z,-52,-25)*step(y,1552,1575)*step(y,1658,1627);
 const width=step(a,32,68)*step(y,1440,1510);
 const temple=gauss(y-1616,58);
 const jaw=gauss(y-1565,43);
 const back=step(z,33,-31)*step(y,1475,1550);
 const occipital=step(z,-30,-89)*step(y,1540,1590);
 const lobe=step(a,57,72)*gauss(y-1575,15)*gauss(z,22);
 const throat=step(y,1540,1509)*step(z,-50,32);
 return [x+level*(side*(-width*(2.9+1.8*temple+1.45*jaw)-rim*(4.6+.063*(1595-y))+1.23*lobe-.95*throat*step(a,21,42))+.83*step(y,1530,1480)),
  y+level*(-rim*(4.48-.072*(y-1597))-2.6*lobe-.8*gauss(y-1517,17)*step(z,40,99)),
  z+level*(rim*(.235*z-.65+3.6*step(y,1594,1570))-3*throat-2.2*back+occipital*3.2)];
}
// Adjust the nose bridge, undercut, philtrum, lip and chin separately.
// Width in the third column controls how much of the cheek is moved.
const profile=[
 [1504,0,28],[1520,-1,26],[1532,.42,19],[1540,-1,17],[1549,.86,18],[1556,-1.05,14],
 [1565,-3,12],[1572,-4.25,12],[1579,-1.63,11],[1588,2.34,10],[1597,3.83,9.5],
 [1607,2,9],[1616,1.47,11],[1634,-.77,25],[1650,-1,24],[1676,0,32]
];
function sculpt([x,y,z],axis){
 if(y<1490||y>1690||z<21)return [x,y,z];
 const a=abs(x-axis),side=sign(x-axis),face=step(z,35,78);
 const [d,w]=patternRow(profile,y);
 const brow=gauss(y-1631-.055*a,9)*gauss(a-31,18);
 const cheek=gauss(a-48,19)*gauss(y-1591,16);
 const nose=gauss(y-1579,10)*gauss(a-11,6);
 const chin=gauss(y-1521,14)*step(z,73,91);
 const lip=gauss(a-19,8)*gauss(y-1552,7);
 const iris=gauss(a-29,17)*gauss(y-1615,13)*step(z,62,79);
 const crease=gauss(y-1623,1.7)*gauss(a-31,14);
 const pocket=gauss(y-1603-.018*a,4)*gauss(a-32,14);
 const aperture=step(y,1598,1610)*step(y,1631,1621)*step(a,6,16)*step(a,53,41)*step(z,60,79);
 const dx=.105*(a-29)*aperture+1.50*nose-.8*lip+.76*gauss(y-1528,23)*step(a,11,29);
 const dy=.117*(y-1615)*aperture+.46*iris+1.87*lip;
 const outer=gauss(a-43,8)*gauss(y-1615,8);
 const globe=step(a,8,17)*step(a,48,35)*step(y,1598,1609)*step(y,1632,1621);
 const dz=1.49*globe-1.52*outer+d*gauss(a,w)+1.23*brow+1.9*cheek+1.67*nose-.56*pocket-.44*crease-.74*chin;
 return [x+side*dx*face,y+dy*face,z+dz*face];
}
// The mouth opening is a real gap in the donor's lips.
function mouth(){
 const vertices=[],triangles=[];
 for(let j=0;j<=5;j++)for(let i=0;i<=36;i++){
  const n=vertices.length,x=(i-18)*1.36-.3;
  vertices.push([x,1548+j*1.62,103.6-.028*x*x]);
  if(j&&i)triangles.push([n-38,n-37,n],[n-38,n,n-1]);
 }
 return {name:'Lookout lip lining',kind:'mouth',layer:'base',vertices,triangles};
}

export const neckPlane=1470;
export function lookoutSkin(data){
 const source=data.body;
 const axis=(source.eyes[0][0]+source.eyes[1][0])/2;
 let body={...source,name:'Lookout',kind:'skin',layer:'base',vertices:source.vertices.map(v=>align(v,axis))};
 body=refineSkin(body,([x,y])=>y>1440?.62:null);
 body=refineSkin(body,([x,y,z])=>y>1490&&z>-38?.54:null);
 body.vertices=body.vertices.map(v=>sculpt(v,axis));
 body.eyes=body.eyes.map(([x,y,z])=>[x,y,z+1.49]);
 return [body,...eyes(body.eyes).map((m,j)=>({...m,center:body.eyes[j],layer:'base'})),mouth()];
}
export function lookoutCut({vertices,triangles,kind,name,layer,eyes}){
 return trimPanel({vertices,triangles,kind,name,layer,eyes},(x,y)=>y-neckPlane);
}
