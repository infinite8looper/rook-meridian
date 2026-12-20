import {refineSkin} from './cast-subdivide.mjs';
import {eyes} from './tailor-layers.mjs';

const bell=x=>Math.exp(-x*x);
function fade(t){
 const u=Math.max(0,Math.min(1,t));
 return u*u*(3-2*u);
}

// Sagittal depth increments in millimetres from both profile edge
// residuals. The underside of the nose recedes sharply above the lip.
const profile=[
 [1650,-.8],[1636,.7],[1626,1.76],[1614,-1.7],[1608,-.8],
 [1600,2.4],[1591,4.5],[1582,4.2],[1576,2.4],[1572,.4],
 [1568,-2.7],[1564,-7.8],[1561,-5],[1557,0],[1551,.84],
 [1545,-2.85],[1540,1.7],[1536,.31],[1531,-1.7],[1524,1.7],
 [1519,3.6],[1506,3.42],[1500,1.6]
];
function sagittal(y){
 let w=0,d=0;
 for(const [h,amount] of profile){
  const t=bell((y-h)/(h>1580?6.5:h>1529?3.1:6));
  d+=amount*t;w+=t;
 }
 return d/(w+.007);
}

function shape([x,y,z],centres){
 if(y<1390)return [x,y,z];
 const axis=(centres[0][0]+centres[1][0])/2,side=Math.sign(x-axis),a=Math.abs(x-axis);
 // The visible lobes in the front cell reach y=285 and 279. Move
 // their full attachments, taper through the temple and the jaw hinge.
 const ear=fade((a-32)/37)*fade((79-z)/51)*fade((z+70)/56)*fade((y-1477)/80)*fade((1674-y)/62);
 const lobe=bell((y-1565)/10);
 const jaw=bell((y-1533)/23)*fade((z-8)/38);
 const chin=bell((y-1510)/16)*fade((z-38)/47);
 const cheek=bell((y-1580)/20)*bell((a-41)/21)*fade((z-42)/38);
 const nose=bell((y-1570)/12)*bell(a/16)*fade((z-98)/25);
 const mouth=bell((y-1542)/14)*fade((z-74)/28);
 const neck=fade((1513-y)/66)*fade((y-1390)/38)*fade((64-z)/35);
 const fullness=fade((a-30)/23)*bell((y-1545)/41)*fade((z-2)/31);
 const dx=3.65*fullness-ear*(9.6+.6*side-1.6*lobe)+jaw*3.2*fade((a-19)/30)
  +chin*3.5*bell((a-24)/17)+cheek*.6+.17*a*nose+.134*a*mouth*bell(a/30)+1.7*neck;
 const dy=-ear*(16.6+side*1.5+1.2*lobe)+1.05*chin
  +1.7*bell((y-1563)/6)*bell(a/10)*fade((z-108)/18);
 const span=13+1.5*bell((y-1626)/20)+13*bell((y-1512)/19);
 const dz=sagittal(y+dy)*bell(a/span)*fade((z-88)/24)
  +1.6*cheek+.83*jaw-3*neck+ear*(1+3.63*side+2*lobe);
 // Round the underside of each lobe and carry the nape up into
 // the occipital curve. A vertical lobe edge flattens in front view.
 const lobeEnd=ear*fade((a-56)/13)*fade((z+10)/19)*bell((y-1561)/9);
 const nape=fade((-z+9)/50)*bell((y-1557)/30);
 const height=y+dy+lobeEnd*(.109*(a-73)**2-1.33);
 return [x+side*(dx+1.32*lobeEnd),height,z+dz-7*nape];
}
function lids([x,y,z],centres,revised){
 const [cx,cy,cz]=centres[x>0?0:1];
 const u=(x-cx)*Math.sign(cx),v=y-cy,w=z-cz;
 if(Math.abs(u)>25||Math.abs(v)>21||w< -1)return [x,y,z];
 const rim=fade((25-Math.abs(u))/9)*fade((w+1)/11)*bell((v/10)**2);
 const angle=.21*Math.tanh(u/9)*rim;
 const along=(u*Math.cos(angle)+w*.925*Math.sin(angle));
 const depth=w*Math.cos(angle)-u/.925*Math.sin(angle);
 const bag=bell((v+8)/3)*bell(u/14);
 const upper=bell((v-5)/3.4)*bell(u/11);
 const arch=1.71*bell(along/7.4)-1.95*bell((Math.abs(along)-12)/5);
 const corner=1.25*bell((Math.abs(along)-13)/4)*bell((v+.3)/6.1);
 const rise=revised?arch*bell((v-3.4)/3.95)+.25*bell((v+4.8)/2.5)-corner:0;
 return [cx+Math.sign(cx)*along,y+rim*(.05-1.26*upper-.07*u/3+rise),cz+depth+rim*(.9*bag+1.53*upper-.16*rise)];
}
export function doctorSkin({body},revised=false){
 const surface=refineSkin(body,([,y])=>y>1430?.66:null);
 // The upper and lower lip edges are 1.43 mm apart at the midline.
 let vertices=surface.vertices.map(p=>{
  const [x,y,z]=lids(shape(p,surface.eyes),surface.eyes,revised);
  const seam=1541.85+.002*x*x;
  const delta=y-seam;
  const tuck=.54*delta*bell(delta/4)*fade((z-95)/22)*bell(x/24);
  // Taper the mandibular angle earlier than the chin. The outer
  // edge of the cheek continues to narrow below the free ear lobe.
  const angle=fade((Math.abs(x)-34)/19)*fade((z-13)/23)*bell((y-1530)/16);
  return [x-2.01*Math.sign(x)*angle,y-tuck+1.24*angle,z];
 });
 // Ease the transition from the lobe to the angle of the jaw and
 // soften the brow ridge, leaving all lip and eyelid edges in place.
 const ring=new Map();
 for(const t of surface.triangles)for(const i of t){
  const [x,y,z]=vertices[i];
  if(!(Math.abs(x)>33&&y>1495&&y<1590&&z<80||z< -8&&y>1500&&y<1620||y>1615&&y<1644&&z>77))continue;
  if(!ring.has(i))ring.set(i,new Set());
  for(const j of t)if(i!==j)ring.get(i).add(j);
 }
 for(let pass=0;pass<6;pass++){
  const next=vertices.slice();
  for(const [i,set] of ring){
   const [x,y,z]=vertices[i];
   const blend=z< -8?.76*bell((y-1571)/31)*fade((-z-8)/20):y>1600?.54*bell((y-1626)/9):.62*bell((y-1537)/29)*fade((Math.abs(x)-33)/11)*fade((80-z)/16);
   next[i]=vertices[i].map((v,k)=>v+blend*Array.from(set).reduce((s,j)=>s+vertices[j][k]-v,0)/set.size);
  }
  vertices=next;
 }
 return [{...surface,vertices,layer:'base',kind:'skin',name:'Arrivals doctor • anatomical surface'},
 ...eyes(surface.eyes).map(m=>({...m,layer:'base'}))];
}

// Recessed surface behind the lips. The jaw and skin stay connected.
export function doctorMouth(){
 const vertices=[],triangles=[];
 for(let column=0;column<=32;column++){
  const u=column/16-1,i=vertices.length;
  for(const d of [-5,5])vertices.push([-.55+25*u,1541.5+d,113-18*u*u]);
  if(column)triangles.push([i-2,i,i-1],[i-1,i,i+1]);
 }
 return {name:'Arrivals doctor • inside lips',kind:'mouth',layer:'base',vertices,triangles};
}
