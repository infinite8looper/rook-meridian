// Kade's ears in millimetres before the shared head fit. Trace from the
// cheek over the helix, around the free lobe and back up to the tragus.
// The two profile paintings disagree on the tilt. Use a single mirrored
// outline with the back of the ear higher than the front.
import {grid,cord} from './tailor-coat.mjs';

const outline=[
 [1593,16],[1601,14],[1610,10],[1619,5],[1625,-3],[1627,-11],
 [1625,-18],[1620,-22],[1612,-24],[1603,-23],[1593,-20],[1584,-16],
 [1576,-10],[1568,-3],[1563,3],[1562,9],[1565,14],[1572,17],
 [1580,18],[1586,17]
];
const limit=x=>Math.max(0,Math.min(1,x));
const bell=x=>Math.exp(-x*x);
function border(u){
 const n=outline.length,k=u*n,j=Math.floor(k),t=k-j;
 const a=outline[(j+n-1)%n],b=outline[j%n],c=outline[(j+1)%n],d=outline[(j+2)%n];
 return b.map((p,i)=>p+(c[i]-p)*t*t*(3-2*t)+.5*t*(1-t)*((1-t)*(c[i]-a[i])-t*(d[i]-p)));
}

// Keep the relief of the underlying form below the ear. Preserve the
// cheekbone anterior to the attachment and the jaw below the lobe.
export function earBed([x,y,z]){
 if(y<1550||y>1630||z< -30||z>39)return [x,y,z];
 const u=x-1.687,a=Math.abs(u);
 const t=limit((y-1550)/12)*limit((1630-y)/17)*limit((z+30)/15)*limit((39-z)/15);
 const socket=51+.20*(y-1580)+.21*(z-10)-6*bell((y-1591)/15)*bell((z-3)/12);
 return [x-Math.sign(u)*t*Math.max(0,a-socket),y,z];
}

// A ridge is a softly rounded section of cartilage on the same surface,
// avoiding detached rings or a dark seam where two primitives intersect.
function ridge(y,z,points,width){
 let d=Infinity;
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],dy=points[i][0]-a,dz=points[i][1]-b;
  const t=limit(((y-a)*dy+(z-b)*dz)/(dy*dy+dz*dz));
  d=Math.min(d,(y-a-dy*t)**2+(z-b-dz*t)**2);
 }
 return Math.exp(-d/(width*width));
}
export function kadeEar(s,u,v){
 const [top,edge]=border(u);
 const r=Math.sin(Math.min(1,v/.82)*Math.PI/2)**1.45;
 const wrap=limit((v-.82)/.18);
 const y=1592+(top-1592)*r+wrap*wrap*(1597-top)*.40;
 const z=-4+(edge+4)*r+wrap*wrap*(7-edge)*.42;
 const curve=limit((y-1570)/13)*limit((18-z)/10);
 const rim=curve*bell((v-.56)/.115);
 const fork=ridge(y,z,[[1580,1],[1585,-8],[1594,-13],[1603,-13],[1613,-9]],3.5);
 const branch=ridge(y,z,[[1600,-12],[1602,-6],[1603,1]],2.6);
 const root=ridge(y,z,[[1597,4],[1601,8],[1610,7],[1615,3]],2.5);
 const bowl=bell((y-1592)/8.1)*bell((z-1)/8.3);
 const tragus=bell((y-1589)/5.2)*bell((z-10)/3.9);
 const lower=bell((y-1579)/4)*bell((z-3)/4.8);
 const lobe=bell((y-1570)/10)*bell((z-5)/10);
 const x=62.4+.042*(y-1590)-.31*z+3.64*rim+3.55*Math.max(fork,branch)+3.15*root
  -3.66*bowl+3.1*tragus+1.75*lower+5.7*lobe-1.26*bell((v-.39)/.087)*curve
  -5*limit((z-10)/7)-31*wrap**2;
 const drop=limit((1587-y)/23);
 const slope=drop*drop*(3-2*drop);
 return [1.687+s*(x-2.8*slope),y+2.25*slope,z-6.6*slope];
}

export function earParts(side,s){
 const auricle=grid(side+' auricle','body','base',96,60,(u,v)=>kadeEar(s,u,v),s<0);
 const [x,y,z]=kadeEar(s,.763,.504);
 function setting(name,radius,offset,depth,finish){
  const part=grid(side+name,'hardware','band',24,14,(u,v)=>{
   const a=2*Math.PI*u,b=Math.PI*v;
   const outward=offset+depth*Math.cos(b),along=radius*Math.cos(a)*Math.sin(b);
   return [x+s*(.815*outward-.58*along),y+radius*Math.sin(a)*Math.sin(b),z+.58*outward+.815*along];
  },s<0);
  return {...part,finish};
 }
 return [{...auricle,finish:'ear'},setting(' silver stud',2.17,.42,1.17,'stud'),setting(' stud centre',1.19,1.42,.42,'stud inset')];
}

// Lay the hair back into the depression around each ear. Keep the
// nape full behind the rim and leave the temple in front of the tragus.
export function clearPinna([x,y,z]){
 const q=x-1.687,a=Math.abs(q);
 if(a<42||y<1540||y>1643||z< -55||z>38)return [x,y,z];
 const h=y-1593;
 const radial=Math.hypot((h+3)/30,(z+5+.32*h)/20);
 const k=limit((1.46-radial)/.53)*limit((38-z)/22);
 const target=51+.18*(y-1570);
 return [x-Math.sign(q)*Math.max(0,a-target)*k,y,z];
}

// Short locks on the exposed side run back over the top of the ear.
// The longer side of the part falls farther forward. Stop a few loose
// ends along the cheek rather than cutting a straight sideburn.
export function templeLocks(s){
 const locks=[];
 const {sin,cos,PI}=Math;
 for(let j=0;j<55;j++){
  const f=(j*.618034)%1,n=sin(2.39*j),p=j*.92;
  const points=Array.from({length:21},(_,i)=>{
   const t=i/20,a=sin(PI*t);
   const u=.17+f*.61;
   if(j<20){
    return [1.687+s*(68+3*n+3*a-12*t*t+1.9*sin(8*t+p)),
     1623+12*f-(29+13*n+11*f)*t+1.6*sin(9*t+p),
     38+f*9-(8+4*n)*t-5*a+3*cos(p+7*t)];
   }
   return [1.687+s*(70+10*a+2*n+3*sin(5*t+p)-9*t*t),
    1634+u*13-11*a+(s>0?-10:-6)*a+3*sin(6*t+p)+3*n,
    56-87*t+3*n+4*cos(t*5+p)];
  });
  const strand=cord('Temple curl '+s+' '+j,'hair','hair',points,.13+.16*f);
  for(const [i,q] of strand.vertices.entries()){
   const k=Math.floor(i/7),t=k/20;
   for(let a=0;a<3;a++)q[a]+=(points[k][a]-q[a])*.91*t**3;
  }
  strand.finish='temple';
  locks.push(strand);
 }
 return locks;
}
