// The arrivals father. Coordinates in mm on his measured standing form.
import {refineSkin} from './cast-subdivide.mjs';
import {eyes} from './tailor-layers.mjs';
import {patternRow} from './cast-pattern.mjs';

const {abs,sign,exp}=Math;
const bell=x=>exp(-x*x);
function ramp(x,a,b){
 const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
 return t*t*(3-2*t);
}

// The ear rim runs from y=182 to 280 on face-3 and y=180 to
// 280 on face-5. Carry the recessed bowl and the overhanging
// rim together, feathering into the skull around the attachment.
function pinna(body){
 const neighbours=body.vertices.map(()=>new Set());
 for(const f of body.triangles)for(const i of f)for(const j of f)if(i!==j)neighbours[i].add(j);
 let w=body.vertices.map((_,i)=>+(i>=5412&&i<5544||i>=5564&&i<=5770||
   i>=12011&&i<12143||i>=12161&&i<=12367));
 for(let pass=0;pass<8;pass++)w=w.map((value,i)=>{
  let d=0;
  for(const j of neighbours[i])d+=w[j]-value;
  return value+.62*d/(neighbours[i].size||1);
 });
 return w;
}
function foundation([x,y,z],axis,pin){
 if(y<1400)return [x,y,z];
 const a=abs(x-axis),side=sign(x-axis);

 const h=(y-1599)/23;
 const lobe=bell((y-1578)/11);
 const rear=ramp(z,-5,-73)*ramp(y,1440,1545);
 const neck=ramp(y,1400,1460)*ramp(y,1540,1494);
 const throat=neck*ramp(z,-25,45)*ramp(z,105,63);
 const mandible=bell((y-1529)/34)*ramp(a,10,55)*ramp(z,6,56);
 const cheek=ramp(z,17,55)*ramp(a,48,69)*bell((y-1576)/40);
 const lower=ramp(y,1611,1580);
 const rim=ramp(a,67,83);
 const jowl=bell((y-1553)/27)*ramp(a,25,58)*ramp(z,-6,54);
 const dx=pin*(-1.18-3*h-5.85*lobe-.32*side-5.43*lower*rim-.21*bell((y-1619)/5))+2.14*mandible+2.15*cheek+4.54*jowl+
  2.7*neck*ramp(a,20,54);
 const dy=pin*(-14.54+9.88*h+2.64*ramp(a,72,82)*lobe)-2.1*mandible-2.42*cheek-2.36*jowl;
 const dz=pin*(.51*(z-11)-7.15+4.4*lobe)+15.1*throat+5.1*rear;
 return [x+side*dx,y+dy,z+dz];
}

// Depth correction along the central facial ridge. Share each
// section between profiles. Narrow the field across the bridge
// so the eyelids remain on the globes.
const projection=[
 [1485,0,28],[1503,3.7,24],[1518,2.04,22],[1530,.8,22],
 [1540,-.6,21],[1548,2.12,19],[1553,-1.82,18],[1561,.31,18],
 [1569,-2.07,14],[1574.1,-6.52,13],[1580,-1.18,12],[1587,2.1,12],[1595,2.36,10],
 [1604,1.49,9],[1612,3.35,9],[1620,.1,11],[1631,3.5,21],
 [1644,1.21,28],[1658,-2,31],[1681,0,33]
];
function relief([x,y,z],axis){
 if(z<45||y<1440||y>1695)return [x,y,z];
 const a=abs(x-axis),s=sign(x-axis),front=ramp(z,45,103);
 const [delta,width]=patternRow(projection,y);
 const arch=bell((y-1631+.07*a)/7.2)*bell((a-29)/19);
 const pad=bell((y-1592)/19)*bell((a-43)/18);
 const jaw=bell((y-1524)/17)*bell((a-26)/24);
 const fold=bell((a-(27-.48*(y-1550)))/3.1)*bell((y-1561)/19);
 const muzzle=bell((a-16)/12)*bell((y-1563)/19);
 const cheek=bell((a-41)/19)*bell((y-1553)/24);
 const ala=bell((a-13)/5.8)*bell((y-1579)/4.6);
 const philtrum=bell((a-4)/2.6)*bell((y-1564)/5.7);
 const d=delta*bell(a/width)+2.4*arch+3.62*pad+3.26*jaw-1.43*fold+2.87*muzzle+7.28*cheek+2.31*ala+.67*philtrum;
 // Under the chin the reflected edge rises from the throat to the
 // point of the jaw. Give this transition its own curved surface.
 const submental=bell((z-89)/22)*bell(a/41)*bell((y-1503)/14);
 const throat=bell((z-71)/14)*bell(a/36)*bell((y-1489)/24);
 const tip=bell((z-116)/14)*bell((y-1509)/10)*bell(a/23);
 return [x+s*(1.16*pad+1.4*jaw+1.61*ala)*front,
  y-2.33*jaw*front-3.03*submental+.66*tip,
  z+front*d+5.2*throat-1.32*tip];
}
// Match the lower edge of the lobe to the tip beside the jaw.
// Use local radii on the subdivided surface to soften the tapered point.
function earlobe([x,y,z],axis){
 const a=abs(x-axis),s=sign(x-axis);
 if(a<50||z>55||z<-47||y<1515||y>1610)return [x,y,z];
 const lower=bell((y-1560)/10)*bell((z-7)/19)*ramp(a,54,68);
 const notch=bell((y-1557)/10)*bell((z-14)/15)*ramp(a,50,66);
 const helix=bell((y-1589)/17)*bell((z+14)/13)*ramp(a,58,77);
 const pad=bell((y-1563)/8.1)*bell((z-13)/13)*ramp(a,55,66);
 const heel=bell((y-1557)/5)*bell((z-14)/10)*ramp(a,55,65);
 const root=bell((y-1563)/12)*bell((z-14)/17)*ramp(a,51,68);
 const foot=bell((y-1562)/9)*bell((z-15)/10)*ramp(a,51,65);
 const round=bell((y-1558)/5)*bell((z-14)/12)*ramp(a,53,61);
 return [x+s*(2.67*lower+.92*pad-.58*helix-2.75*root*ramp(a,74,66)*ramp(z,26,16)),
  y+.6*notch-.9*pad+1.05*heel-3.77*root-1.36*foot+1.49*round,
  z+2.57*lower+.52*notch-2.23*helix];
}

function lids([x,y,z],eyes){
 if(z<78||y<1588||y>1642)return [x,y,z];
 const [cx,cy,cz]=eyes[x>0?0:1];
 const u=(x-cx)*sign(cx),v=y-cy,w=z-cz;
 const t=ramp(w,0,7)*ramp(abs(u),23,14)*ramp(abs(v),21,11);
 const arc=bell((v-3.87)/4.51)*bell((u-.84)/11.2);
 const bag=bell((v+8.5+.16*u)/3.45)*bell(u/13);
 const corner=bell((u-13)/4)*bell(v/5.2);
 const inside=bell((u+12)/5.1)*bell(v/5.8);
 const lower=bell((v+4)/3.73);
 const lip=bell((v+4.86)/2.5)*bell(u/11);
 const cornerLift=lower*(1.7*bell((u-12)/7.4)-.53*bell((u+10)/3.7));
 return [x+sign(cx)*t*(1.01*corner-2.08*inside),
  y+t*(3.29*arc-.55*corner+.64*inside+cornerLift-.72*lip),
  z+t*(1.48*arc+1.63*bag+1.28*lip+1.02*corner-.26*inside)];
}
export function fatherSkin({body}){
 const axis=(body.eyes[0][0]+body.eyes[1][0])/2;
 const ears=pinna(body);
 const vertices=body.vertices.map((p,i)=>foundation(p,axis,ears[i]));
 const shell=refineSkin({...body,vertices},([,y])=>y>1430?.7:null);
 const skin=refineSkin(shell,([,y,z])=>y>1470&&z>-40?.52:null);
 skin.vertices=skin.vertices.map(p=>lids(earlobe(relief(p,axis),axis),body.eyes));
 return [{...skin,kind:'skin',layer:'base',name:'Father · head and body'},
  ...eyes(body.eyes).map(m=>({...m,layer:'base',name:'Father · '+m.name}))];
}

// Curved inner oral surface behind the closed lip edges. Keep it
// separate from the continuous skin and occlude the rear of the mouth.
export function fatherMouth(){
 const vertices=[],triangles=[];
 for(let i=0;i<=24;i++){
  const x=1.99*(i-12);
  for(const h of [-3.74,3.74])vertices.push([x-.51,1551.5+h,113-.023*x*x]);
  const a=i*2;
  if(i)triangles.push([a-2,a,a-1],[a-1,a,a+1]);
 }
 return {kind:'mouth',layer:'base',name:'Father · oral lining',vertices,triangles};
}
