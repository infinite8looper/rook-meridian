import {strand} from './cast-strands.mjs';
import {daughterSeed} from './daughter-brows.mjs';
import {smooth,bell} from './daughter-skin.mjs';

// Starting on the part at image x310, trace sections toward the ears,
// then behind each ear and around to the centre of the nape. Entries
// run from the face edge through the outer curl to the back. The ears
// emerge in the side paintings but mostly hide under curls head-on.
const rows=[
 [[-35,1669,133],[-34,1698,109],[-29,1717,78],[-24,1727,44],[-18,1729,11],[-11,1724,-25],[-7,1718,-48]],
 [[-5,1657,140],[11,1695,121],[31,1717,83],[42,1722,39],[39,1716,-15],[25,1700,-66],[-5,1691,-86]],
 [[43,1658,129],[72,1668,106],[92,1687,71],[100,1688,17],[93,1680,-45],[62,1669,-95],[-2,1656,-114]],
 [[64,1635,111],[89,1642,93],[112,1647,55],[124,1644,-5],[114,1639,-74],[76,1625,-122],[0,1611,-146]],
 [[78,1607,88],[98,1613,74],[125,1608,37],[137,1595,-22],[130,1594,-96],[82,1587,-144],[0,1575,-163]],
 [[83,1584,54],[98,1578,27],[130,1568,-7],[154,1560,-57],[143,1552,-121],[83,1541,-155],[0,1536,-171]],
 [[85,1559,-25],[104,1532,-35],[139,1524,-37],[168,1513,-72],[152,1504,-127],[90,1502,-157],[0,1499,-169]],
 [[78,1500,-15],[106,1490,-13],[139,1480,-36],[156,1476,-69],[144,1471,-120],[87,1464,-145],[0,1465,-151]],
 [[58,1465,-47],[91,1455,-38],[118,1453,-51],[127,1452,-72],[108,1450,-106],[62,1446,-129],[0,1445,-131]]
];

function spline(values,t){
 const v=Math.max(0,Math.min(1,t))*(values.length-1),i=Math.min(Math.floor(v),values.length-2),u=v-i;
 const a=values[Math.max(0,i-1)],b=values[i],c=values[i+1],d=values[Math.min(values.length-1,i+2)];
 return b.map((x,k)=>x+.5*u*(c[k]-a[k]+u*(2*a[k]-5*x+4*c[k]-d[k]+u*(3*(x-c[k])+d[k]-a[k]))));
}
function sideRows(side){
 if(side===1)return rows;
 // The shorter side has a visible diagonal part and a narrow temple.
 return [rows[0],[
  [-51,1660,125],[-58,1686,111],[-64,1701,72],[-68,1710,28],[-62,1704,-24],[-41,1696,-70],[-5,1691,-86]
 ], ...rows.slice(2).map((row,k)=>row.map(([x,y,z],i)=>{
  const near=1-smooth(i/5);
  return [i===6?x:-x-12*near*bell(k/.9),y+near*(8-12*bell(k/1.6)),z-5*near];
 }))];
}

function section(side){
 const shape=sideRows(side);
 const surface=(u,t)=>spline(shape.map(row=>spline(row,u)),t);
 function sample(u,t,r=0,phase=0){
  let [x,y,z]=surface(u,t);
  // The crown tapers above the temples. The lower curls turn
  // inward below their widest point at the line of the lobes.
  const turn=smooth((t-.744)/.256),width=smooth((Math.abs(x)-66)/62);
  const pinch=.095*bell((y-1656)/63)+.033+.137*turn;
  x*=1-width*pinch*(side<0?1.13:.88);
  z+=smooth((-z-29)/74)*(6+13*turn);
  y+=turn*(12*width-4*u-1);
  const sweep=1.1*Math.sin(u*7+side*2.2)+1.2*t;
  const seam=smooth((1-u)/.087);
  const fold=seam*smooth(t/.22)*smooth((1.08-t)/.22);
  const angle=19*t+3.2*u+2.9*Math.sin(u*12+side)+phase;
  const wave=fold*(6.5*Math.sin(angle)+4.03*Math.sin(30*t+12*u+sweep));
  const deep=smooth((t-.72)/.28);
  const lift=r*(1-.4*deep)+fold*(3.2*Math.sin(48*u+2.3*sweep)+2.45*Math.cos(29*u+15*t));
  const crown=1-smooth(t/.42);
  return [x+side*(wave+lift*(u===1?0:Math.sin(u*2.5+.64))*(1-crown)),
   y+lift*(crown-deep*.8)+wave*.25+seam*deep*4.7*Math.sin(21*u+side),
   z+wave*.76+lift*Math.cos(u*2.84+.1)*(1-crown*.64)];
 }
 return sample;
}

function core(side,sample){
 const vertices=[],triangles=[],n=70,m=50;
 for(let j=0;j<=m+7;j++)for(let i=0;i<=n;i++){
  const t=j/m,u=i/n;
  const p=sample(u,t,-1.55);
  if(t>1){
   const q=(j-m)/7;
   p[0]*=1-.67*q;
   p[1]+=52*q*q;
   p[2]*=1-.77*q;
  }
  vertices.push(p);
  if(i&&j){
   const k=vertices.length-1;
   for(const f of [[k-n-2,k-n-1,k],[k-n-2,k,k-1]])triangles.push(side===1?f.reverse():f);
  }
 }
 return {vertices,triangles,name:side>0?'Right curl mass':'Left curl mass',kind:'hair',layer:'hair',control:'mass',tone:.86};
}

// Anchor on the first edge of the actual part, or on a triangle
// near the temple. Smooth only the sampled curve, leaving its root fixed.
function attach(core,path,u,t){
 const i=Math.max(0,Math.min(.99999,u))*70,j=t*50;
 const a=Math.floor(i)+Math.floor(j)*71,x=i%1,y=j%1;
 const root=core.vertices[a].map((v,k)=>
  (1-Math.max(x,y))*v+Math.min(x,y)*core.vertices[a+72][k]+Math.abs(x-y)*core.vertices[a+(x>=y?1:71)][k]);
 path[0]=root;
 let pts=path;
 for(let j=0;j<5;j++)pts=pts.map((p,i)=>!i||i===pts.length-1?p:p.map((x,k)=>.44*x+.28*(pts[i-1][k]+pts[i+1][k])));
 // Round high-curvature wisps without doubling every strand.
 return pts.flatMap((p,j)=>{
  if(j===0||j>=pts.length-2)return [p];
  const a=pts[j-1],b=pts[j+1],d=pts[j+2];
  const k=p.reduce((v,x,i)=>v+(2*x-a[i]-b[i])**2,0);
  return k<12?[p]:[p,p.map((x,i)=>(9*(x+b[i])-a[i]-d[i])/16)];
 });
}

function hairline(side,sample,mass,parts){
 const draw=daughterSeed(72863+side);
 const guides=[
  [.16,.48,[97,1610,61],[99,1590,37],[98,1580,29],[88,1579,41],[86,1562,47],[85,1543,39],[89,1533,30]],
  [.21,.47,[108,1607,59],[102,1595,44],[100,1581,31],[94,1571,34],[91,1552,38],[88,1544,29]],
  [.09,.39,[80,1619,109],[77,1601,89],[82,1587,69],[91,1574,54],[88,1559,53],[84,1551,47]],
  [.07,.31,[70,1633,119],[65,1619,122],[71,1609,113],[79,1596,93],[89,1593,74]],
  [.09,.21,[55,1652,133],[60,1636,128],[58,1623,124],[71,1617,109],[78,1614,101]]
 ];
 if(side===1)guides.push(
  [.046,.105,[28,1659,139],[38,1653,141],[45,1641,136],[50,1634,131],[60,1630,123]],
  [.082,.01,[-31,1675,139],[-26,1665,143],[-14,1655,146],[4,1656,146],[17,1652,143],[37,1653,137]],
  [.035,.012,[-23,1661,143],[-14,1657,144],[-8,1649,145],[6,1648,146],[20,1654,144]]);
 else guides.push([.038,.021,[37,1667,135],[43,1650,139],[55,1642,136],[55,1634,130],[61,1628,124]]);
 for(const [u,t,...guide] of guides){
  for(let i=0;i<39;i++){
   const phase=draw()*6.28,loose=i>=26;
   const spread=loose?5+draw()*5:1+draw()*3.2;
   const a=u+.016*draw(),start=sample(a,t,-1.55);
   const pts=[start,...guide.map(([x,y,z])=>[side*x,y,z])],path=[];
   const span=.75+.23*draw();
   for(let j=0;j<=28;j++){
    const q=span*j/28,p=spline(pts,q),r=spread*smooth(q*7);
    path.push([p[0]+r*Math.sin(5*q+phase),p[1]+r*Math.cos(6*q+phase),p[2]+r*Math.cos(9*q+phase)]);
   }
   const m=strand('Daughter • loose curl '+parts.length,'hair',attach(mass,path,a,t),loose?.24+.14*draw():.54+.46*draw(),.58+.44*draw());
   parts.push({...m,control:loose?'ends':'hair'});
  }
 }
 // Bend little groups over the hem. Each follows one rounded arc
 // across several grid sections, returning toward the nape.
 for(let g=0;g<35;g++){
  const u=.063+g*.027,phase=draw()*6.28,twist=draw()*6+8;
  const t=.38+.32*draw(),reach=.921+.079*draw()-t;
  for(let i=0;i<12;i++){
   const a=u+.016*draw(),turn=phase+draw()*.54,radius=10+draw()*7;
   const path=[],guide=Array.from({length:6},(_,k)=>sample(a,t+reach*k/5,k===0?-1.55:7));
   for(let j=0;j<=30;j++){
    const q=j/30,p=spline(guide,q),s=turn+twist*q,r=radius*smooth(q*4)*(.76+.19*Math.cos(s));
    p[0]+=side*r*(Math.cos(s)+.16);
    p[1]+=r*Math.sin(s);
    p[2]-=r*Math.cos(s*.85+1.4);
    path.push(p);
   }
   const m=strand('Daughter • bob '+parts.length,'hair',attach(mass,path,a,t),i<10?.39+.44*draw():.22,.61+.53*draw());
   parts.push({...m,control:i<10?'hair':'ends'});
  }
 }
}

export function daughterHair(){
 const draw=daughterSeed(82173),parts=[];
 for(const side of [1,-1]){
  const sample=section(side);
  const mass=core(side,sample);
  parts.push(mass);
  for(let group=0;group<85;group++){
   const center=(group+.5)/85,phase=draw()*5.8;
   const span=draw()*.066+.028;
   const shade=.64+.36*draw();
   for(let i=0;i<18;i++){
    const u=center+(draw()-.5)*.033;
    const loose=i>=16,twist=phase+draw()*.43,reach=loose?.52+draw()*.45:.89+draw()*.109;
    const depth=loose?8+draw()*12:1+draw()*7;
    let origin;
    const path=[];
    for(let k=0;k<=54;k++){
     const t=k/54*reach,wind=(.17+t*.59)*Math.sin(19*t+twist)*span+.014*t*Math.sin(32*t+phase);
     const s=Math.max(0,Math.min(1,u+wind+.01*Math.sin(16*t+twist+side)));
     if(k===0)origin=s;
     const lift=-3.1+smooth(k/8)*(4.5+depth*(.57+.46*Math.cos(t*17+phase)));
     const p=sample(s,t,lift,.24*Math.sin(14*t+twist));
     const q=smooth(k/5)*(loose?2.8:1.27);
     path.push([p[0]+q*Math.sin(38*t+twist),p[1]+q*Math.cos(38*t+twist),p[2]+q*Math.sin(41*t+phase)]);
    }
    const m=strand('Daughter • curl '+parts.length,'hair',attach(mass,path,origin,0),loose?.19+.18*draw():.47+.51*draw(),
     shade*(.71+.54*draw())+(loose?.26:0));
    parts.push({...m,control:loose?'ends':'hair'});
   }
  }
  // Short ringlets hang in front of the helix. Longer spring curls
  // break the outline above the nape, then tuck back under the hem.
  for(let g=0;g<42;g++){
   const ear=g<11;
   const u=ear?.015+.067*draw():.16+.78*draw(),t=ear?.548+.052*draw():.38+.27*draw();
   const drop=ear?.144+.041*draw():.93-t+.055*draw(),phase=draw()*6.3;
   const tone=.4+draw()*.65;
   for(let f=0;f<10;f++){
    const path=[],radius=ear?4+draw()*3:6+draw()*5;
    const a=u+.018*draw(),twist=phase+draw()*.77;
    for(let j=0;j<=42;j++){
     const q=j/42,s=t+drop*q;
     const root=smooth(q*6),angle=twist+(ear?6.2:14)*q;
     const r=radius*root*(.82+.29*Math.sin(4*q+twist));
     const p=sample(a,s,1+root*(ear?1:7),.7*root);
     p[0]+=side*r*(Math.cos(angle)+.3);
     p[1]+=r*.87*Math.sin(angle+.4);
     p[2]+=r*(Math.sin(angle)+.16)+root*(ear?40*q:0);
     path.push(p);
    }
    const m=strand('Daughter • loop '+parts.length,'hair',attach(mass,path,a,t),f<8?.46+.4*draw():.21,tone+.18*draw());
    parts.push({...m,control:f<8?'hair':'ends'});
   }
  }
  // Short curls break away from the edge of the part and temple.
  for(let i=0;i<192;i++){
   const a=draw()*.43,b=.11+draw()*.25,phase=draw()*6.28;
   const loose=i>=124,reach=draw()*(loose?14:8)+6;
   const path=[];
   for(let j=0;j<=24;j++){
    const t=j/24,root=smooth(t/.15),s=a+b*t;
    const p=sample(.054*(1-t),s,-5+root*9);
    const q=.78*reach*Math.sin(3*t)*(.64+.48*Math.sin(6*t+phase));
    p[0]+=side*root*(q*(.43-s)-4*Math.sin(9*t+phase));
    p[1]-=q*(1.12-1.1*s);
    p[2]+=q*(.29+1.44*s)+root*2.5*Math.cos(9*t+phase);
    path.push(p);
   }
   const m=strand('Daughter • tendril '+parts.length,'hair',attach(mass,path,.054,a),loose?.16+.15*draw():.42+.33*draw(),.54+.46*draw());
   parts.push({...m,control:loose?'ends':'hair'});
  }
  hairline(side,sample,mass,parts);
 }
 return parts;
}
