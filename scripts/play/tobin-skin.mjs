// Bare form. Distances use the same standing registration as the
// feature rays. +X is Tobin's right. Keep age folds on the flesh.
import {eyes} from './tailor-layers.mjs';
import {refineSkin} from './cast-subdivide.mjs';
const {abs,exp,sin,cos,sign}=Math;
const bell=x=>exp(-x*x);
const fade=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};
const ramp=(x,a,b)=>fade((x-a)/(b-a));

// Carry the helix and the concha together. Blend through the root of
// each pinna along the mesh. A purely spatial brush also pulls the
// cranial surface behind each ear, making a second rim.
function earFit(body){
 const {vertices,triangles}=body;
 const mask=vertices.map(([x,y,z],i)=>{
  const range=i>=5412&&i<=5770||i>=12011&&i<=12367;
  return Number(range&&y>1560&&y<1613&&abs(x)>62&&z>=-9&&z<26);
 });
 const near=vertices.map(()=>new Set());
 for(const t of triangles)for(const i of t)for(const j of t)if(i!==j)near[i].add(j);
 let field=mask;
 for(let k=0;k<5;k++)field=field.map((w,i)=>{
  let sum=0;
  for(const j of near[i])sum+=field[j];
  return .42*w+.58*sum/near[i].size;
 });
 return field;
}
function skull([x,y,z],axis,seated=0){
 if(y<1380)return [x,y,z];
 const a=abs(x-axis),side=sign(x-axis);
 // Both ears project outside the temple. The right rim starts higher
 // than the left and the lower lobe is attached farther forward.
 const ear=seated;
 const lobe=bell((y-1563)/5.4)*ear;
 const rim=bell((y-1601)/12)*ear;
 const along=(y-1587)/24;
 const neck=ramp(y,1380,1455)*ramp(y,1540,1504)*ramp(z,89,45);
 const throat=ramp(y,1410,1460)*ramp(y,1512,1487)*ramp(z,2,42);
 const jaw=ramp(z,-4,40)*bell((y-1520)/20)*ramp(a,16,53);
 const skull=ramp(y,1510,1570)*ramp(z,42,-48);
 const cheek=bell((y-1574)/16)*bell((a-46)/18)*ramp(z,31,73);
 const hollow=bell((y-1550)/16)*bell((a-47)/12)*ramp(z,35,69);
 const rise=bell((y-1618)/9)*ramp(z,73,95)*bell(a/38);
 const chin=bell((y-1500)/15)*ramp(z,63,99);
 const dx=ear*(3.38-3.71*ramp(-side,0,1)+2.26*along+2.32*ramp(a,76,88))+1.44*rim-6.29*lobe-1.2*skull*ramp(a,50,76)-5.5*neck*ramp(a,7,54)
  -1.3*jaw+.75*cheek-1.45*hollow+2.4*chin*bell((a-19)/12);
 const dy=ear*(1.4+10.96*along+.42*side)+2.08*rim-3.76*lobe-4*jaw-1.15*chin+4.9*bell((y-1494)/13)*bell((z-65)/20);
 // Back of the head, separated from the pinned ear roots. Measure
 // both rows of the turn at the crown, occiput and the nape.
 const back=ramp(z,4,-75)*(1-ear);
 const occiput=back*ramp(y,1390,1500)*(12.4+7*bell((y-1670)/33)-11*bell((y-1507)/31));
 const dz=occiput+ear*(Math.max(-22,.62*(z-7)-12.7)-1.97*along)
  -6.5*skull+9.8*lobe+5*throat+2.58*cheek-2.39*hollow+6.03*rise+1.39*chin-2.51*bell((y-1496)/5.9)*ramp(z,70,92);
 return [x+side*dx,y+dy-6.8*ramp(y,1658,1717),z+dz];
}

// Adjust the continuous profile rather than displacing the painted
// edges. The nose tip drops above the philtrum. The thin upper lip
// nearly lines up with the bottom lip at the seam.
function muzzle([x,y,z],axis){
 if(y<1472||y>1650||z<68)return [x,y,z];
 const a=abs(x-axis),front=ramp(z,68,100);
 const lobe=bell((y-1562)/10)*bell(a/14)*ramp(z,108,126);
 const nose=bell((y-1588)/8)*bell(a/11)*ramp(z,87,113);
 const sill=bell((y-1551)/5)*bell(a/7)*ramp(z,104,126);
 const lip=bell((y-1537)/6)*bell(a/19);
 const corners=bell((y-1537)/8)*bell((a-23)/8);
 const fold=bell((y-1517)/5)*bell(a/19);
 const dx=.045*(x-axis)*bell((y-1559)/12)*bell(a/19);
 const dy=-1.92*lobe+3.1*sill+.36*corners+.35*lip+2.89*bell((y-1592)/7)*bell(a/7)+1.48*bell((y-1527)/6)*bell(a/19)-1.05*bell((y-1575)/6)*bell(a/7);
 const dz=1.13*nose+3.75*lobe-1.74*sill-2.45*lip+2.88*corners+2.54*fold+.83*bell((y-1530)/8)*bell(a/21);
 return [x+dx*front,y+dy*front,z+dz*front];
}

function sockets([x,y,z],centres){
 const [cx,cy,cz]=centres[x>0?0:1];
 const u=(x-cx)*sign(cx),v=y-cy,w=z-cz;
 if(w<0||abs(v)>23||abs(u)>24)return [x,y,z];
 const zone=ramp(w,0,8)*ramp(abs(v),23,9)*ramp(abs(u),24,14);
 // Orbital rims sweep back at the outer canthi. Bring the lid edges
 // around the fixed ocular inserts and taper the crease outwards.
 const angle=zone*(.024*bell((u-12)/5.9)-.123*bell((u+11)/5.8));
 const dx=u*(cos(angle)-1)+w*14.8/16*sin(angle);
 const dz=w*(cos(angle)-1)-u*16/14.8*sin(angle);
 const dy=zone*(-.76*bell((u+10)/7)+.26*bell((u-11)/6)+
  2.01*bell((v+3.9)/2.35)*bell((u-12)/5.7)+1.64*bell((v+3.9)/3)*bell((u+10)/4.6)+1.84*bell((v-3.54)/4.5)*bell(u/10.9));
 const upper=1.61*bell((v-5)/3.3)*bell(u/10)*zone;
 const bag=2.19*bell((v+8.9+.21*u)/3.6)*bell(u/13)*zone;
 return [x+dx*sign(cx),y+dy,z+dz+upper+bag];
}

// Age planes and soft tissue. The deep fold leaves the wing of the
// nose, bends outside the mouth corner and fades downward. Couple its
// vertical run to the projecting cheek and receding area under the arch.
function features([x,y,z],axis){
 if(y<1400||y>1702)return [x,y,z];
 const dx=x-axis,a=abs(dx),s=sign(dx);
 const frontal=ramp(z,48,82)*ramp(a,63,48);
 const outside=ramp(z,18,66);
 const column=ramp(y,1400,1440)*ramp(y,1540,1500);
 const t=y-1522;
 const cord=bell((a-(41+.31*t))/5.6)*column*outside;
 const throat=bell(a/13)*bell((y-1461)/13)*outside;
 const jaw=bell((y-1512-.44*a)/14)*bell((a-39)/24)*outside;
 const jowl=bell((a-30)/12)*bell((y-1526)/19)*outside;
 const q=y-1540;
 const path=28-.5*q-.011*q*q+.56*s;
 const crease=bell((a-path)/2.7)*bell((q-5)/19)*frontal;
 const pad=bell((a-path-5)/5.7)*bell((q-8)/19)*frontal;
 const midline=bell(a/15)*bell((y-1509)/13);
 const chin=bell((a-11)/16)*bell((y-1504)/10)*frontal;
 const malar=bell((a-41)/19)*bell((y-1578+.24*(a-30))/10)*outside;
 const trough=bell((y-1588+.25*(a-28))/2.9)*bell((a-29)/14)*frontal;
 const brow=bell((y-1614-.13*(a-27))/6.5)*bell((a-30)/21)*frontal;
 const root=bell((a-5-.12*(y-1619))/1.86)*bell((y-1619)/10)*frontal;
 const central=bell((y-1616)/9)*bell((a-8)/6)*frontal;
 const nostril=bell((y-1560)/7.7)*bell((a-14)/5)*ramp(z,88,113);
 const cheek=malar-1.14*trough;
 const side=1.28*jowl+.35*jaw-.19*crease+.63*malar+nostril;
 const lift=1.28*brow-.66*root+.77*central+1.34*cheek+1.24*jowl-1.52*crease+1.36*pad+
  1.32*chin-.52*midline+2.32*cord+2.59*throat+2.53*nostril;
 return [x+side*s,y-3.73*jaw-1.01*jowl,z+lift];
}

export function tobinSkin({body}){
 const axis=(body.eyes[0][0]+body.eyes[1][0])/2;
 const centres=body.eyes.map(p=>skull(p,axis));
 const field=earFit(body);
 const shaped=body.vertices.map((p,i)=>skull(p,axis,field[i]));
 const surface=refineSkin({...body,vertices:shaped},([,y])=>y>=1420?.68:null);
 const vertices=surface.vertices.map(p=>sockets(muzzle(p,axis),centres));
 const skin=refineSkin({...surface,vertices},([,y,z])=>y>=1460&&z>-56?.51:null);
 skin.vertices=skin.vertices.map(p=>features(p,axis));
 return [{...skin,kind:'skin',layer:'base',name:'Tobin • continuous skin',eyes:centres},
  ...eyes(centres).map(m=>({...m,layer:'base',name:'Tobin • '+m.name}))];
}
