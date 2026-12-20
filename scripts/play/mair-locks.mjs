// Mair Bell 01. Polar angles start at the crown and run towards
// the hairline. Azimuth increases towards her right temple.
import {radialField,strand} from './cast-strands.mjs';
import {patternRow} from './cast-pattern.mjs';

const {PI,sin,cos,abs,min,max,hypot}=Math;
const rad=PI/180,origin=[0,1615,10],radii=[82,106,106];
const clamp=x=>min(1,max(0,x));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const unit=p=>{const n=hypot(...p)||1;return p.map(x=>x/n)};
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const add=(a,b,d=1)=>a.map((x,i)=>x+d*b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const ray=(a,b)=>[sin(rad*a)*sin(rad*b),cos(rad*b),cos(rad*a)*sin(rad*b)];
const az=a=>((a+540)%360)-180;

// Two sweeps from the small peak at (276,111) in face-1. The short
// sideburns descend ahead of each ear. Face-4 shows a ragged lower
// edge between rows 300 and 316, well above the collar.
const border=[
 [0,58,58],[7,57,58],[19,56,55],[28,55,55],[35,56,56],
 [41,59,58],[47,65,63],[52,72,69],[56,77,77],[61,86,85],
 [66,97,95],[69,105,101],[72,105,103],[76,99,98],[80,93,92],
 [87,91,90],[94,91,91],[99,95,94],[103,105,106],[106,116,116],
 [113,126,124],[123,135,133],[140,138,140],[156,141,140],[180,141,141]
];
function rim(a){
 a=az(a);
 return patternRow(border,abs(a))[a>0?0:1]+(.55*sin(.53*a)+.32*cos(a*1.44))*ease((180-abs(a))/10);
}

// Measured envelope excluding the free wisps and the tied knot.
// Radius as a percentage of each ray at 30 degree azimuth intervals.
const sections=[
 [0,97,97,97,97,97,97,97],[19,101,102,102,102,103,102,101],
 [33,104,105,105,105,106,106,105],[47,104,106,107,106,108,106,102],
 [59,101,103,105,107,108,106,102],[72,100,101,99,106,108,102,96],
 [82,99,97,92,99,105,102,95],[95,92,91,83,85,100,97,94],
 [109,88,87,83,85,98,95,95],[125,81,80,82,87,95,92,87],
 [141,80,80,82,85,91,88,83]
];

function rootShell(skin){
 const depth=radialField(skin,origin,radii);
 function seat(p,d){
  const v=sub(p,origin),scale=depth(v.map((x,i)=>x/radii[i]));
  return add(origin,v,scale-d/hypot(...v));
 }
 function at(a,b,lift=0){
  a=az(a);
  const v=ray(a,b),dir=v.map((x,i)=>x*radii[i]),n=hypot(...dir);
  const floor=depth(v)*n;
  const table=patternRow(sections,b),k=min(5,Math.floor(abs(a)/30));
  const target=n*.01*mix(table[k],table[k+1],ease(abs(a)/30-k));
  const relief=(.79*sin(.41*b+.17*a)+.88*cos(.22*b-.21*a))*ease(b/24)*ease((180-abs(a))/20);
  const r=mix(floor-1.35,max(floor+1.15,target+relief),ease((rim(a)-b)/9));
  return add(origin,dir,(r+lift)/n);
 }
 const vertices=[at(0,0)],triangles=[],n=360,rows=89;
 for(let i=1;i<=rows;i++)for(let a=-180;a<180;a++){
  const f=i/rows,b=f*57+f*f*(rim(a)-57);
  const j=vertices.push(at(a,b))-1,h=a===179?j+1-n:j+1;
  if(i===1)triangles.push([0,j,h]);
  else triangles.push([j-n,j,h],[j-n,h,h-n]);
 }
 const cap={name:'Mair swept roots',kind:'roots',control:'mass',layer:'hair',vertices,triangles};
 return {seat,at,cap};
}

function spline(nodes,steps){
 const path=[];
 for(let i=1;i<nodes.length;i++){
  const a=nodes[max(0,i-2)],b=nodes[i-1],c=nodes[i],d=nodes[min(nodes.length-1,i+1)];
  for(let j=0;j<steps;j++){
   const t=j/steps;
   path.push(b.map((v,k)=>mix(v,c[k],ease(t))+
    t*(1-t)*.5*((c[k]-a[k])*(1-t)-(d[k]-v)*t)));
  }
 }
 return [...path,nodes.at(-1)];
}

export function mairHair(skin){
 const {seat,at,cap}=rootShell(skin);
 const out=[cap];
 let seed=419271;
 function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 }
 const noise=()=>random()*2-1;
 function lock(name,nodes,width,count,silver=0,twist=0,loose=false){
  const knot=name==='Knot';
  const path=spline(nodes,loose?4:3),across=[],up=[];
  for(let i=0;i<path.length;i++){
   const t=unit(sub(path[min(path.length-1,i+1)],path[max(0,i-1)]));
   const v=sub(path[i],knot?[0,1612,-98]:origin);
   let axis=unit(cross(unit(v),t));
   if(!i&&hypot(...axis)<.5)axis=unit(cross(t,[1,0,0]));
   if(i){
    const transport=unit(cross(up[i-1],t));
    if(hypot(...add(transport,axis))<1.4)axis=axis.map(x=>-x);
    axis=unit(add(transport,axis,knot||loose?.06:.44));
   }
   up.push(unit(cross(t,axis)));across.push(axis);
  }
  const drift=noise(),groupTone=.51+.14*noise();
  for(let j=0;j<count;j++){
   const fill=loose?0:max(1,Math.round(count*.15));
   const core=j<fill,escape=j>=count*.87;
   const size=core?width*(.23+.16*random()):loose?.094+.127*random():escape?.10+.1*random():.16+.25*random();
   const radius=width*(core?.6:.99)*(escape?1.28:1);
   const h=core?-.12:random()*.66+(.09+.38*random())*(escape?1:.56);
   const w=core?(j+.5)/fill*2-1:noise();
   const phase=2*PI*random(),wave=6.6+random()*7,shiver=(escape?.19:.1)*width;
   const fly=escape?random()*(loose?3:6.2):0;
   const length=path.length-1-Math.floor(random()*(loose?5:3));
   let fiber=[];
   for(let i=0;i<=length;i++){
    const t=i/length,angle=twist*t+.3*sin(6*t+drift);
    const scatter=sin(phase+wave*t);
    const s=(w*cos(angle)-h*sin(angle))*radius+shiver*scatter;
    const n=(h*cos(angle)+w*sin(angle))*radius*.75+shiver*cos(wave*t+phase)+fly*sin(PI*t);
    const root=add(add(path[i],across[i],s),up[i],n);
    if(i&&!knot){
     const [x,y,z]=root;
     const height=ease((y-1678)/32);
     const part=ease((z-34)/43)*ease((y-1644)/23);
     const side=ease((abs(x)-34)/37);
     const fade=ease(t*4);
     const wave=sin(.21*x+.096*y+.052*z+drift*2);
     const ripple=cos(.095*x-.13*y+.22*z+drift*2);
     const volume=2*wave+1.1*ripple+drift*2.2;
     const strength=(loose?.42:(name==='Temple'||name==='Break'?.72:1))*fade;
     root[0]+=strength*(side*(volume+1.75*sin(.16*y+phase*.05))+part*(-7+4*sin(.066*y+.023*z)));
     root[1]+=strength*(side*(2.45*wave+1.1*ripple)+part*(-4.8+2.4*drift+1*wave))-
      height*(8.2+(escape?3.9:0));
     root[2]+=strength*((2.1*wave+2*drift)*side+2.2*part*ripple);
     if(loose&&name==='Temple'&&y<1610){
      const r=ease((1610-y)/31);
      root[0]+=r*(2.8*sin(y*.102+phase)+drift*2.1);
      root[2]+=r*(2.6*cos(y*.13+phase)+drift*4);
     }
    }
    if(i&&knot){
     const [x,y,z]=root;
     const shift=2.8*sin(.18*y+.08*x+drift*3);
     root[0]+=shift;root[1]+=shift*.72;root[2]+=2.8*sin(.23*x+.15*y+.13*z+drift*3);
    }
    fiber.push(i?root:seat(root,1.65));
   }
   // Fair the turns while retaining a fixed first ring and free end.
   for(let step=0;step<(loose?2:knot?2:4);step++){
    fiber=fiber.map((p,i)=>i===0||i===length?p:p.map((v,k)=>
     .54*v+.23*(fiber[i-1][k]+fiber[i+1][k])));
   }
   const tone=clamp((core?groupTone-.18:groupTone+.41*noise()+.12)+(escape?.07:0));
   const m=strand(name+' '+out.length,'curl',fiber,size,tone);
   // Keep the entire first section beneath the scalp, even on the
   // broad locks that swell just beyond the root.
   for(let k=0;k<3;k++)m.vertices[k]=add(fiber[0],sub(m.vertices[k],fiber[0]),min(1,.38/size));
   m.control=loose||escape?'ends':'hair';
   m.silver=clamp(silver+.2*noise()+(escape?.16:0));
   if(knot)m.knot=true;
   out.push(m);
  }
 }
 function sweep(name,s,nodes,...args){
  lock(name,nodes.map(([a,b,l])=>at(a*s,b,l)),...args);
 }
 // Fan the part a little left of the centreline. Crest and temple
 // waves change direction independently before being gathered.
 for(const s of [1,-1]){
  const brush=(nodes,w,n,t=0,q=0)=>sweep('Sweep',s,nodes,w,n,t,q);
  const lead=s>0?1:-1;
  brush([[-4,56,1],[7,55,4],[22,49,8],[35,51,8],[44,57,6],[52,61,7],[69,60,4],
   [82,53,8],[100,51,7],[116,58,6],[134,55,5],[153,64,3]],6.6,59,.9,-.62);
  brush([[10,55,1],[20,52,4],[32,54,8],[41,61,6],[53,65,5],[69,66,6],[83,62,7],
   [98,60,6],[119,64,4],[130,68,3],[148,64,3]],5.2,51,.65,.62);
  brush([[34,56,1],[45,63,6],[52,71,5],[62,73,4],[78,74,6],[94,69,8],[104,72,6],
   [122,79,3],[136,77,6],[159,83,2]],6.7,62,.63,.2);
  brush([[53,69,2],[57,76,3],[67,80,4],[76,83,6],[86,80,7],[96,77,7],[110,81,5],
   [122,85,5],[141,81,3]],5.7,58,.95,-.53);
  brush([[60,76,1],[64,86,4],[72,89,2],[81,85,3],[91,85,4],[104,87,7],[116,91,3],
   [129,94,6],[147,92,3]],5,43,.43,-.4);
  brush([[62,82,1],[66,90,2],[67,98,2],[72,101,3],[75,97,3],[79,91,2],[85,89,1]],2.9,36,.68,.14);
  brush([[67,89,0],[70,96,2],[74,97,2],[78,95,3],[79,90,3],[85,87,3],[91,89,1]],2.3,21,.21,.34);
  brush([[-6,53,0],[0,45,6],[9,41,7],[27,41,8],[41,47,6],[61,50,8],[76,47,6],
   [95,39+lead*3,8],[109,42,6],[120,48,3],[141,51,6],[156,60,4]],7.7,56,.18,.83);
  brush([[0,52,0],[2,44,4],[15,39,9],[35,37,7],[53,41,9],[69,44,7],[85,38,4],
   [101,37,6],[124,43,8],[130,53,4],[144,56,2]],5.2,44,.21,-.27);
  brush([[5,46,1],[9,37,7],[25,29,8],[43,30,10],[67,34,5],[84,29,9],[105,24,7],
   [129,31,5],[148,36,6],[155,46,3],[169,53,2]],8.7,61,.03,.47);
  brush([[1,45,0],[4,35,5],[16,29,8],[34,21,10],[59,22,6],[86,17,6],
   [111,14,7],[141,18,7],[152,31,5],[165,37,3],[169,49,3]],7.2,48,.06,-.15);
  brush([[0,36,0],[0,28,5],[12,18,7],[36,11,9],[69,8,5],[109,6,7],
   [138,11,8],[160,17,6],[174,26,5],[179,39,3]],6.8,46,.15,.2);
  // Offset the large pressed rolls at the sides of the crown.
  for(let j=0;j<6;j++){
   const b=22+j*9.7+noise()*2;
   const a=60+18*random();
   brush([[a,b,0],[a+10,b+4,5],[a+19,b+2,7],[a+31,b-5,9],
    [a+42,b-2,6],[a+49,b+7,7],[a+64,b+12,8],[a+83,b+9,6],[a+96,min(82,b+20),4]],
    6+random()*3,39,.045+.12*random(),noise()*.8);
  }
  for(let j=0;j<6;j++){
   const b=27+9*j+noise()*2;
   brush([[109,b,1],[118,b+3,4],[130,b+4,6],[141,b,8],[156,b+3,6],[163,b+10,5],
    [169,b+16,8],[176,b+19,4]],6.8,35,.04,noise());
  }
  // The lower hair is swept upwards into the bun behind the ears.
  for(let j=0;j<7;j++){
   const a=110+j*5.6,b=rim(a*s)-4;
   brush([[a,b,0],[a+4,b-5,3],[a+14,b-10,5],[a+16,b-21,4],[a+26,b-30,6],
    [a+31,b-35,5],[a+36,93,3]],6.1,37,.06,.4*noise());
  }
  brush([[97,85,1],[104,92,5],[111,103,5],[124,108,6],[140,105,4],[151,99,1]],5.4,48,.26,.46);
  brush([[108,115,1],[108,107,4],[116,100,5],[129,100,5],[139,103,6],[154,99,1]],6.3,39,.06,-.51);
  // Soft hairline broken up by short receding hairs and longer strays.
  for(let i=0;i<32;i++){
   const a=i*2.4+noise(),b=rim(a*s);
   sweep('Wisps',s,[[a,b-2,0],[a,b+1,3],[a+3,b+noise()*2,3],[a+7,b-3,3],[a+13,b-6,2]],
    1.6,6,.56+noise()*.35,noise()*.33,true);
  }
  for(let i=0;i<55;i++){
   const a=14+random()*140,b=9+random()*(rim(a*s)-16),l=4+random()*9;
   sweep('Wisps',s,[[a,b,1],[a+7,b-1,7],[a+14,b-7,l],[a+20,b-7,l+6],
    [a+26,b+1,l+3],[a+37,b+3,5]],1.1,3,.24+noise()*.28,noise()*.64,true);
  }
  for(let i=0;i<10;i++){
   const a=109+i*6.7,b=rim(s*a);
   sweep('Nape',s,[[a,b-13,0],[a-1,b-6,6],[a-5,b+1,7],[a,b+4,6],[a+7,b+6,4],
    [a+12,b+10,3]],2.7,10,.03,.46,true);
  }
 }
 // Face-4 knot centred near (271,196) in the rear cell. Its outer
 // petals reach x=191 and 343. Both profiles put its far edge about
 // 127 mm behind the origin of the fitting frame.
 function coil(a,r,z){
  return [2+1.08*r*cos(a),1606+.98*r*sin(a),z];
 }
 for(let j=0;j<11;j++){
  const a=2*PI*j/11+.12*noise();
  const l=3*noise(),w=9+random()*2;
  lock('Knot',[coil(a-1.9,33,-72),coil(a-1.4,38,-83),coil(a-.81,36,-96),
   coil(a-.21,34+l,-107),coil(a+.16,28,-114),coil(a+.41,20,-116),
   coil(a+.66,15,-111),coil(a+1.1,8,-102)],w,47,.01,1.6);
 }
 for(let j=0;j<8;j++){
  const a=2*PI*j/8+.15*noise();
  const d=3*noise(),r=37+4*noise();
  lock('Knot',[coil(a-1.6,19,-70),coil(a-1.12,24,-89),coil(a-.95,36,-95),
   coil(a-.64,r,-101),coil(a-.13,r+4,-109+d),coil(a+.3,r-2,-116+d),
   coil(a+.39,25,-121+d),coil(a+.12,16,-121+d),coil(a-.28,10,-116),
   coil(a-.58,8,-103)],7.9,59,.04,1.1+noise()*.65);
 }
 for(let j=0;j<7;j++){
  const a=2*PI*j/7;
  lock('Knot',[coil(a-1,10,-71),coil(a-.75,19,-93),coil(a-.43,22,-109),
   coil(a-.2,18,-119),coil(a+.32,15,-121),coil(a+.89,8,-118),coil(a+1,4,-113)],6,30,.05,-1.02);
 }
 for(let j=0;j<42;j++){
  const a=2*PI*random(),r=49+6*noise();
  lock('Knot',[coil(a-1.5,24,-71),coil(a-.8,35,-96),coil(a-.6,r,-104),
   coil(a-.22,r+5,-119),coil(a+.17,r-4,-123),coil(a+.63,r-10,-110)],1.8,3,.13,.42,true);
 }

 // The silver S curves at the hairline lie in front of the temples
 // before falling away from the cheek and turning past the lobes.
 for(const s of [1,-1]){
  const r=s>0;
  const drape=(nodes,w,n,silver,q,loose=false)=>lock('Temple',nodes.map(([x,y,z])=>[x*s,y,z]),w,n,silver,q,loose);
  const line=r?[[9,1671,96],[23,1682,100],[39,1687,93],[52,1670,85],[53,1654,80],
   [62,1640,74],[72,1627,67],[71,1610,58],[68,1598,52],[72,1587,44],[78,1584,36]]:
   [[12,1670,96],[23,1682,99],[39,1682,91],[51,1669,86],[55,1655,81],
    [54,1637,77],[61,1628,70],[68,1618,65],[70,1605,56],[67,1596,50],[68,1590,42]];
  drape(line,4.45,61,1,-.56);
  drape(line.map(([x,y,z],i)=>[x+2*sin(i),y+3,z+2*cos(i)]),2.8,34,.61,1.4);
  const end=r?[[86,1576,39],[86,1563,48],[77,1547,53],[76,1532,50],[82,1518,43],[81,1505,40]]:
   [[78,1579,45],[82,1566,48],[78,1552,51],[76,1540,47],[81,1527,43],[87,1517,41]];
  drape([...line.slice(3),...end],2.3,17,.98,.74,true);
  drape([...line.slice(4,9),[68,1585,60],[76,1575,65],[75,1561,70],[67,1547,68],
   [65,1537,66],[68,1522,63]],1.9,8,.71,1.5,true);
  drape([[72,1620,30],[83,1628,28],[96,1625,22],[106,1618,19],[111,1614,14],
   [113,1604,10],[109,1593,12],[107,1585,13]],2.1,12,.74,-.8,true);
  for(let i=0;i<8;i++){
   const x=85+noise()*13,z=4+noise()*42,y=1612+noise()*18;
   const nodes=[[69,y,18],[81,y+9,z],[x+11,y+2,z+2]];
   for(let j=1;j<=9;j++)nodes.push([x+(8+5*sin(i))*cos(i+j*(1.01+.51*sin(4*i)))+6*noise(),y-j*(8.7+4*cos(i))+3*sin(i+j),z+9*sin(i+j*1.4)+5*cos(i*j)]);
   drape(nodes,1.9,4,.1+random()*.38,noise()*2,true);
  }
  drape([[67,1624,29],[77,1618,35],[76,1606,40],[70,1591,35],[67,1581,24],
   [62,1569,18],[63,1557,13],[68,1542,11],[68,1530,16],[60,1514,13],[61,1499,9]],1.6,9,.11,.35,true);
 }

 // Narrow crossed return waves along the front and over the ears.
 for(const s of [1,-1]){
  function flow(nodes,w,n,v,t,free=false){
   lock('Break',nodes.map(([x,y,z])=>[x*s,y,z]),w,n,v,t,free);
  }
  const right=s>0;
  flow([[4,1672,93],[17,1675,99],[32,1681,98],[48,1673,90],[52,1657,79],
   [51,1648,77],[58,1635,75],[63,1626,68],[61,1619,58]],3.2,31,.96,.41);
  flow([[17,1683,86],[28,1680,93],[41,1676,88],[50,1666,80],[56,1648,76],[64,1639,65],
   [68,1627,54],[64,1614,48],[64,1601,38]],4.4,36,.63,-.68);
  flow([[34,1673,82],[45,1664,81],[53,1652,76],[59,1635,67],[64,1623,55],
   [69,1615,49],[65,1602,44],[61,1594,42]],3.8,34,.72,.34);
  flow([[60,1642,68],[67,1632,58],[69,1618,48],[68,1608,39],[65,1599,32],[62,1594,24]],3,23,.27,.15);
  flow([[60,1629,64],[74,1639,45],[80,1637,31],[89,1628,18],[86,1624,3],
   [88,1633,-19],[87,1631,-32],[75,1619,-47],[77,1610,-53]],5,48,.8,1.12);
  flow([[62,1627,51],[74,1627,39],[80,1627,22],[86,1620,11],[84,1618,-5],
   [82,1624,-18],[79,1622,-29],[74,1614,-40],[71,1603,-55]],3,27,.72,-.75);
  flow([[54,1657,84],[64,1647,77],[72,1644,58],[85,1647,46],
   [83,1657,24],[86,1661,9],[82,1651,-9],[72,1649,-23]],4.1,35,.42,1.07);
  // The loose ends cross the sideburns without following the ear rim.
  const x=right?1:-1;
  flow([[44,1670,88],[52,1662,91],[53,1646,86],[64,1634,81],[72,1625,76],
   [69,1610,70],[66,1595,71],[75,1580,72],[74,1564,68],[68,1553,63],
   [69,1537+6*x,61],[75,1528+7*x,53]],1.62,9,.99,-.14,true);
  flow([[60,1640,68],[69,1639,71],[77,1621,58],[75,1607,51],
   [76,1592,57],[85,1577,47],[83,1565,40],[73,1552,43],[71,1536,48],[78,1526,45]],2.5,10,.61,.27,true);
  flow([[55,1634,59],[68,1622,64],[72,1608,50],[68,1597,46],[70,1587,42],[75,1583,34],
   [77,1575,19],[76,1564,17],[70,1554,22],[67,1542,25],[72,1535,21]],1.5,7,.25,1,true);
  for(let j=0;j<10;j++){
   const a=2+j*3;
   sweep('Break',s,[[a,rim(a*s)-5,0],[a+2,rim(a*s)-2,4],[a+6,rim(a*s)+1,4],
    [a+15,rim(a*s)-1,6],[a+22,rim(a*s)-3,4],[a+29,rim(a*s)+2,3]],2.4,8,.58+noise()*.4,noise(),true);
  }
 }
 // Tuck loose loops into the bun from the sides. These turn nearly
 // perpendicular to the longer coil, especially in the two profiles.
 for(let j=0;j<7;j++){
  const a=.44+2*PI*j/7+.12*noise(),k=4*noise();
  lock('Knot',[coil(a-.7,26,-68),coil(a-.4,32,-82),coil(a-.32,43,-88),
   coil(a-.1,47+k,-99),coil(a+.28,42+k,-104),coil(a+.3,36,-114),
   coil(a+.15,30,-122),coil(a-.22,24,-124+k),coil(a-.33,15,-118),
   coil(a-.27,11,-109)],6.7,44,.04,2.1);
 }

 // The front has short hairs in the hollows between the silver
 // sweeps. Their roots rise independently into each of the rolls.
 for(const s of [1,-1]){
  for(let i=0;i<18;i++){
   const a=3+2.37*i,b=rim(s*a),e=s*(a+noise()*2);
   lock('Down',[at(e,b-.6),at(e-1,b+1,2.2),at(e+4*s,b+.6,4.4),
    at(e+8*s,b-2.9,6.4),at(e+10*s,b-6+noise()*2,6.9),
    at(e+16*s,b-6+4*noise(),3)],1.9,6,.28+random()*.56,.25*noise(),true);
  }
  // Short open curls settle on the waves above and behind the ear.
  for(let j=0;j<6;j++){
   const a=65+j*9+5*noise(),b=57+11*noise();
   sweep('Loop',s,[[a-4,b+6,0],[a,b+2,7],[a+6,b-2,9],[a+13,b-.5,10],
    [a+14,b+5,8],[a+10,b+8,7],[a+5,b+8,5],[a+3,b+3,3]],3,13,.18,1.55);
  }
  for(let j=0;j<17;j++){
   const a=71+random()*73,b=50+40*random();
   sweep('Halo',s,[[a,b,0],[a+6,b-3,11],[a+12,b+noise()*6,17],
    [a+16,b+9,20+random()*9],[a+13,b+16,19],[a+3,b+21,8]],1.5,4,.36,.9,true);
  }
 }

 // Cross the part at irregular intervals, keeping the front silver
 // streaks separated rather than forming one continuous band.
 lock('Rosette',[[6,1686,80],[15,1692,81],[24,1702,71],[24,1705,54],[13,1702,39],
  [-1,1709,30],[-5,1717,19],[5,1722,12],[19,1722,10],[25,1717,2]],5.3,38,.05,1.1);
 lock('Rosette',[[-4,1678,90],[-7,1691,96],[-15,1699,88],[-23,1698,82],[-30,1691,83],
  [-43,1687,76],[-52,1689,66],[-55,1695,54],[-56,1692,44]],4.1,40,.12,-.6);
 lock('Rosette',[[-2,1671,96],[5,1680,100],[21,1687,96],[33,1687,93],[48,1677,88],
  [58,1672,81],[71,1675,64],[76,1680,52],[74,1679,44]],3.7,36,.19,1.28);
 lock('Rosette',[[6,1693,51],[3,1700,35],[8,1715,18],[19,1722,1],[16,1723,-16],
  [5,1718,-28],[-8,1707,-34],[-21,1705,-45],[-29,1705,-55],[-28,1701,-66]],5.1,43,.08,.49);
 lock('Rosette',[[33,1692,-39],[27,1696,-56],[19,1692,-67],[0,1687,-73],[-14,1687,-70],
  [-34,1678,-67],[-39,1669,-68],[-33,1657,-72],[-21,1653,-77]],5.9,48,.16,-1.4);
 lock('Rosette',[[-41,1671,-45],[-45,1683,-56],[-30,1687,-68],[-12,1680,-76],
  [3,1675,-85],[20,1676,-86],[33,1680,-78],[46,1675,-64]],4.6,38,.06,.87);
 for(const s of [1,-1]){
  lock('Bend',[[s*22,1672,89],[s*37,1672,91],[s*47,1666,86],[s*48,1651,81],
   [s*53,1639,75],[s*62,1632,70],[s*65,1621,63],[s*62,1606,60]],2.5,20,.47,.94);
  lock('Bend',[[s*44,1669,82],[s*51,1655,88],[s*51,1644,89],[s*57,1635,80],
   [s*68,1623,68],[s*66,1608,65],[s*67,1591,59],[s*77,1578,59],
   [s*76,1564,54],[s*69,1556,53],[s*73,1541,50]],2.1,12,.96,-.42,true);
  lock('Bend',[[s*70,1629,32],[s*78,1625,26],[s*77,1619,9],[s*72,1616,-6],
   [s*70,1611,-17],[s*73,1600,-20],[s*77,1594,-31],[s*73,1598,-41],[s*68,1606,-42]],4,29,.15,-.44);
  lock('Bend',[[s*63,1619,53],[s*70,1614,41],[s*76,1602,29],[s*79,1597,10],
   [s*78,1588,5],[s*72,1578,5],[s*70,1567,2],[s*75,1555,-4],
   [s*78,1547,-14],[s*71,1532,-18],[s*67,1520,-19]],1.65,7,.17,1.83,true);
 }
 return out;
}
