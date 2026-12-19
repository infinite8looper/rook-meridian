// Kade's ears in millimetres before the shared head fit. Trace from the
// cheek over the helix, around the free lobe and back up to the tragus.
// The two profile paintings disagree on the tilt. Use a single mirrored
// outline with the back of the ear higher than the front.
import {grid,cord} from './tailor-coat.mjs';

export const earSegments=96;
const outline=[
 [1593,16],[1601,14],[1610,11],[1619,5],[1624,-3],[1625,-11],
 [1622,-17],[1617,-20],[1610,-22],[1602,-22],[1593,-20],[1584,-16],
 [1576,-11],[1568,-5],[1563,1],[1562,8],[1564,14],[1571,17],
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
 const rim=curve*bell((v-.61)/.115);
 const fork=ridge(y,z,[[1579,3],[1583,-4],[1588,-8],[1595,-11],[1602,-11],[1611,-8]],3);
 const branch=ridge(y,z,[[1598,-11],[1601,-5],[1603,1]],2.3);
 const root=ridge(y,z,[[1597,1],[1599,5],[1603,8],[1610,7],[1615,3]],2.5);
 const bowl=bell((y-1592)/8.1)*bell((z-1)/8.3);
 const tragus=bell((y-1589)/5.4)*bell((z-11)/4.6);
 const lower=bell((y-1579)/4)*bell((z-3)/4.8);
 const lobe=bell((y-1570)/11)*bell((z-3)/11);
 const x=62.4+.042*(y-1590)-.29*z+3.1*rim+2.9*Math.hypot(fork,branch)+2.7*root
  -3.5*bowl+4.9*tragus+.7*lower+6.6*lobe-0.6*bell((v-.41)/.086)*curve
  -5*limit((z-10)/7)-31*wrap**2-2.6*limit((v-.62)/.2);
 const drop=limit((1587-y)/23);
 const slope=drop*drop*(3-2*drop);
 const contour=2.65*bell((y-1572)/12)*bell((z+2)/6)
  -2.6*bell((y-1579)/5)*bell((z-4)/4.5);
 return [1.687+s*(x-3.5*slope+contour),y+2.25*slope,z-6.6*slope];
}

export function earParts(side,s){
 // Place the mirrored cartilage at each ear's own attachment. Fit
 // the upper rim and piercing separately. Move the whole setting
 // with the piercing and preserve its circular cross section.
 function seat(u,v){
  const [x,y,z]=kadeEar(s,u,v);
  const l=limit((1594-y)/21),low=l*l*(3-2*l);
  const shift=s>0?-2.2*low:2.25+3.5*limit((y-1582)/30);
  const forward=s>0?-.62+.15*low:-1.55-2.85*low;
  // Roll the back of the lobe up into the helix. Sink its
  // attachment gradually into the cheek below the tragus.
  const rear=limit((6-z)/12)*low,front=limit((z-8)/9)*low;
  const free=limit((18-z)/12)*limit((Math.abs(x-1.687)-41)/15);
  const inward=(s>0?1.8+1.6*low:.75+low*.35)*free;
  const root=limit((z-6)/11)*limit((y-1579)/14);
  // Let the free rim flare outward near mid-height. The upper
  // attachment stays close to the temple and the stud stays on skin.
  const flare=limit((12-z)/12)*limit((1626-y)/18)*limit((y-1562)/11);
  const relief=(s>0?2.38:3.42)*flare+low*(s>0?1.12:.42);
  return [x-s*(inward-relief+.55*rear+2.65*front+2.4*root),
   y+shift+(s>0?1.8:3.5)*rear+1.25*front,
   z+forward+(s>0?2.35:5.25)*rear-1.25*front-2*root];
 }
 const auricle=grid(side+' auricle','body','base',earSegments,60,seat,s<0);
 const [x,y,z]=seat(.785,.486);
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

// The crop in front of the left ear needs to clear the rim in
// front view as well as in profile. Bend the entire tuft together.
export function liftTemple([x,y,z]){
 if(x>=-51||z<10||z>78||y<1560||y>1650)return [x,y,z];
 const t=limit((-x-51)/19)*limit((z-10)/21)*limit((78-z)/22);
 const lift=t*bell((y-1610)/24)*limit((1650-y)/14)*limit((y-1560)/14);
 return [x+2*lift,y+11*lift,z-4*lift];
}

// Lay the hair back into the depression around each ear. Keep the
// nape full behind the rim and leave the temple in front of the tragus.
export function clearPinna([x,y,z]){
 // Keep the lower crop inside the rear outline of the ear. Taper
 // the full depth of the nape so the ear stays visible from behind.
 const fall=limit((-z-12)/17)*limit((1612-y)/29)*limit((y-1526)/43);
 const span=55+.40*(y-1570);
 x-=Math.sign(x-1.687)*.72*fall*Math.max(0,Math.abs(x-1.687)-span);
 const q=x-1.687,a=Math.abs(q);
 if(a<42||y<1540||y>1643||z< -55||z>38)return [x,y,z];
 const h=y-1593;
 const radial=Math.hypot((h+3)/30,(z+5+.32*h)/20);
 const k=limit((1.46-radial)/.53)*limit((38-z)/22);
 const target=51+.18*(y-1570);
 const tuck=q<0?limit((a-42)/13)*limit((1643-y)/15)*limit((38-z)/18)*
  limit((z+55)/15)*limit((y-1588)/14)*bell((y-1617)/17)*bell((z+4)/25):0;
 return [x-Math.sign(q)*Math.max(0,a-target)*Math.max(k,tuck),y+12*tuck,z];
}

// Short locks on the exposed side run back over the top of the ear.
// The longer side of the part falls farther forward. Stop a few loose
// ends along the cheek rather than cutting a straight sideburn.
export function templeLocks(s){
 const locks=[];
 const {sin,cos,PI}=Math;
 // A continuous, tapered undercut carries the hair down behind the
 // ear. Tuck the ends inside the cap and neck, under the loose tips.
 const undercut=grid('Undercut '+s,'hair','hair',50,40,(u,t)=>{
  const a=2*PI*u;
  const r=(.86+.19*sin(PI*t))*(1-.78*t**5);
  const y=1620-t*(86+7*cos(a)+5*sin(4*a));
  const x=49-12*t+12*sin(PI*t)+r*(14+1.15*sin(8*a+4*t))*cos(a);
  const z=-46+30*t+23*r*sin(a);
  return [1.687+s*x,y,z];
 },s<0);
 undercut.finish='shade';
 locks.push(undercut);
 // Short overlapping locks, starting under the cap. The tips cross
 // the top of the pinna or turn behind the free edge toward the neck.
 for(let j=0;j<116;j++){
  const f=(j*.618034)%1,p=j*3.85+s,n=sin(p),wave=cos(2.39*j);
  const back=j>=52,sideburn=j<18;
  const lock=grid('Temporal lock '+s+' '+j,'hair','hair',3,25,(u,t)=>{
   const arch=sin(PI*t),bend=sin(p+7*t),spread=2*u-1;
   const width=(1-t**2)*(.44+(j%3)*.72)*spread;
   let x,y,z;
   if(back){
    x=54+12*arch+5*f-16*t*t+3*n+2.6*bend+width*.7;
    y=1619-25*f+9*n-(58+10*wave+7*f)*t+3*bend;
    z=-36-21*f+13*arch+26*t+4*wave+3*bend+width;
   }else if(sideburn){
    x=62+4*arch+3*n-7*t+width*.3;
    y=1628+12*f-(47+12*wave)*t+2*bend;
    z=38-11*arch-9*t+9*f+3*bend+width*.63;
   }else{
    x=66+12*arch+3*n+2*bend-13*t*t;
    y=1641+17*f-(s>0?30:10)*arch-6*t+5*bend+width;
    z=68-100*t+4*wave+2*bend;
   }
   return [1.687+s*(x+.56*(1-spread**2)),y,z];
  },back||sideburn?s<0:s>0);
  lock.finish=sideburn?'temple':j%13===0?'glint':j%9===0?'silk':j%4===0?'shade':'fringe';
  locks.push(lock);
 }
 for(let j=0;j<55;j++){
  const f=(j*.618034)%1,n=sin(2.39*j),p=j*.92;
  const points=Array.from({length:21},(_,i)=>{
   const t=i/20,a=sin(PI*t);
   const u=.17+f*.61;
   if(j<20){
    return [1.687+s*(63+3*n+2*a-8*t*t+1.9*sin(8*t+p)),
     1623+12*f-(40+13*n+11*f)*t+1.6*sin(9*t+p),
     38+f*9-(10+4*n)*t-11*a+3*cos(p+7*t)];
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
 // Separate nape hairs behind the free edge. Fade into the neck
 // below the lobe, keeping the outer edge within the ear silhouette.
 for(let j=0;j<48;j++){
  const f=(j*.618034)%1,p=j*1.87+s,n=sin(p),wave=cos(2.39*j);
  const lock=grid('Nape curl '+s+' '+j,'hair','hair',3,24,(u,t)=>{
   const bend=sin(t*7+p),arch=sin(t*PI),width=(u*2-1)*(1-t**3);
   const x=65-4*f+5*arch+3*n-25*t**3+2*bend+width;
   const y=1628+8*n-(77-10*wave)*t;
   const z=-47-10*f+10*arch+24*t+2*bend+width*2.5;
   return [1.687+s*x,y,z];
  },s<0);
  lock.finish=j%8===0?'silk':j%3===0?'shade':'fringe';
  locks.push(lock);
 }
 // Sweep loose strands along the folded rim toward the nape.
 for(let j=0;j<42;j++){
  const f=(j*.618034)%1,p=j*2.3+s,n=sin(p);
  const lock=grid('Ear sweep '+s+' '+j,'hair','hair',3,25,(u,t)=>{
   const bend=sin(6*t+p),arch=sin(t*PI),width=(2*u-1)*(1-t**2);
   const x=74+4*arch+3*n+2*bend-4*t*t+.45*width;
   const y=1627+14*f+6*n+6*bend-(s>0?21:-6)*arch+2*t+width;
   const z=40-90*t+6*bend+6*n;
   return [1.687+s*x,y,z];
  },s>0);
  lock.finish=j%8===0?'glint':j%3===0?'silk':'fringe';
  locks.push(lock);
 }
 // Short curls from the overlying temple cover the upper root.
 for(let j=0;j<38;j++){
  const f=(j*.618034)%1,p=j*3.91+s,n=sin(p);
  const lock=grid('Root curl '+s+' '+j,'hair','hair',3,21,(u,t)=>{
   const arch=sin(t*PI),w=(2*u-1)*(1-t**3);
   const x=67+7*arch+1.5*n+1.8*sin(p+7*t)+w-7*t**3;
   const y=1636+12*f-22*t-(s>0?18:14)*t+5*sin(6*t+p)+w;
   const z=31-16*t+4*n+6*sin(p+4*t)+w;
   return [1.687+s*x,y,z];
  },s>0);
  lock.finish=j%7===0?'glint':'fringe';
  locks.push(lock);
 }
 // Soft roots under the temple curls. Form the line in front of
 // each root with an overlapping fan of locks, tapered to fine ends.
 for(let j=0;j<52;j++){
  const f=(j*.618034)%1,p=j*3.85+s,n=sin(p),wave=cos(2.39*j);
  const lock=grid('Side curl '+s+' '+j,'hair','hair',3,20,(u,t)=>{
   const spread=u*2-1,bend=sin(t*7+p),arch=sin(t*PI);
   const width=(.84+.61*wave)*(1-t**2)*spread;
   const x=71+3*n+3*arch+2.1*bend-11*t**2+width;
   const y=1632+6*n-(39+18*f+7*wave)*t+2.2*bend;
   const z=31+6*f-11*arch-14*t+4*bend+width+3*n;
   return [1.687+s*x,y,z];
  },s<0);
  lock.finish='temple';
  locks.push(lock);
 }
 // The nape must clear the back of the lobe. Ease the mass inward
 // from the mastoid to the neck, including the loose outer strands.
 for(const m of locks)if(m===undercut||m.name.startsWith('Temporal lock ')){
  for(const point of m.vertices){
   const [x,y,z]=point;
   const weight=limit((12-z)/13)*limit((1613-y)/34);
   const edge=42+.30*(y-1544);
   const excess=Math.abs(x-1.687)-edge;
   point[0]-=s*weight*.88*Math.max(0,excess);
   point[1]+=weight*Math.max(0,1556-y)*.54;
  }
 }
 return locks;
}
