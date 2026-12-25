import {solveSurface} from './solve-neutral.mjs';
import {crown} from './studio-volume.mjs';
import {readSweeps} from './rook-sweeps.mjs';
import {game} from './seed-chapter.mjs';
import {hairMargin,verifyLocks} from './rook-fringe.mjs';
import {project} from './reference-tailor.mjs';

// Use the same mesh builder as the neutral game actor. Extract only
// the terminal hair geometry, never the donor's skin or clothing.
export function captureHair(){
 const {run}=game({startFree:false});
 const head=run(`(()=>{
  let result;
  renderer.mesh=(key,build,pos,scale,basis)=>{
   if(key.includes('arrival head')){
    const mesh=typeof build==='function'?build():build;
    result={mesh,pos,scale,basis};
   }
  };
  arrivalActor(hearthRestActor('rook'),0);
  return result;
 })()`);
 const {mesh,scale,basis}=head;
 if(!Number.isFinite(scale)||basis.some((row,i)=>row.some((a,j)=>a!==Number(i===j))))
  throw Error('Check the rest orientation of the hair donor');
 const start=mesh.e.findLastIndex(k=>k!==-10)+1;
 const locks=readSweeps(mesh);
 return {scale,locks,start,p:mesh.p.slice(start*3)};
}

// Convert the source part to the portrait convention and lay the sides
// behind the ears. The subsequent shared fit measures the residuals.
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const bell=x=>Math.exp(-x*x);
function place(x,y,z){
 const front=smooth(-15,79,z),top=smooth(1610,1740,y);
 const above=bell((y-1697)/54),wide=bell((y-1586)/63);
 const ear=wide*smooth(57,85,Math.abs(x))*bell((z-8)/42);
 const lower=smooth(1590,1505,y);
 return [x*(1-.093*above+.037*wide)+top*front*5-3.4*front+ear*Math.sign(x)*3,
  y-5*top*front+8*top*(1-front)+ear*10+4*lower,
  z*(1-.044*above+.022*wide)-top*7-4*wide-ear*21-4*lower+front*12*bell((y-1668)/39)];
}
// Re-index each sweep separately to keep neighbouring curls distinct.
export function groom(body,{scale,locks,start,p},{data}){
 if(!locks.length||locks.at(-1).end!==p.length+start*3)throw Error('Incomplete hair donor');
 const groups=new Map(),original=new Map();
 function append(a,b,kind){
  if(!groups.has(kind))groups.set(kind,{name:kind+' locks',kind,layer:'hair',vertices:[],triangles:[]});
  const {vertices,triangles}=groups.get(kind);
  if(!original.has(kind))original.set(kind,[]);
  const source=original.get(kind);
  const ids=new Map();
  function vertex(i){
   const key=p[i]+','+p[i+1]+','+p[i+2];
   if(ids.has(key))return ids.get(key);
   const id=vertices.length;ids.set(key,id);
   const x=p[i]*scale*1000,y=p[i+1]*scale*1000,z=p[i+2]*scale*1000;
   vertices.push(place(-x-3,y+1484,z+16));
   return id;
  }
  for(let i=a;i<b;i+=9){
   // Reflection changes the winding. Keep original normals in the
   // same frame for verification after the two deformation stages.
   for(const j of [i,i+6,i+3])source.push(-p[j],p[j+1],p[j+2]);
   triangles.push([vertex(i),vertex(i+6),vertex(i+3)]);
  }
 }
 let last=0;
 for(const [i,l] of locks.entries()){
  const a=l.start-start*3,b=l.end-start*3;
  if(a!==last)append(last,a,'under');
  const seed=(i*3613%1009)/1009;
  append(a,b,l.sides===3?(seed<.17?'gold':seed<.62?'bronze':'umber'):(seed<.32?'espresso':seed<.8?'umber':'chestnut'));
  last=b;
 }
 const result=fitGroom(body,data,undercoat(body,data.views),[...groups.values()]);
 for(const m of result){
  for(const v of m.vertices)for(let i=0;i<3;i++)v[i]=+v[i].toFixed(6);
  const packed=new Float64Array(m.triangles.length*9);
  let index=0;
  for(const t of m.triangles)for(const id of t){
   packed.set(m.vertices[id],index);index+=3;
  }
  verifyLocks(groups.get(m.kind)===m?original.get(m.kind):packed,packed,0);
 }
 return result;
}

// Clip the new mannequin's scalp at the traced hairline. The previous
// actor's foundation lies inside this skull in parts of the forehead.
function undercoat(body,views){
 const vertices=[],triangles=[];
 const centre=body.vertices[294][0];
 const points=body.vertices.map(([x,y,z])=>{
  if(y<1480)return {q:[x,y,z],margin:-100};
  const angle=Math.abs(Math.atan2(x-centre,z-13));
  const side=x>centre?2:4;
  const front=hairMargin(0,...project(views['face-1'],[x,y,z]));
  const across=hairMargin(side,...project(views['face-'+(1+side)],[x,y,z]));
  const t=smooth(.65,1.38,angle);
  const ear=145*smooth(69,82,Math.abs(x-centre))*bell((y-1582)/35)*bell((z-18)/32);
  const margin=front*(1-t)+across*t-ear+4;
  const dist=Math.hypot(x-centre,y-1608,z-13)||1;
  const r=(1.4+8*smooth(0,38,margin))/dist;
  const q=[x+(x-centre)*r,y+(y-1608)*r,z+(z-13)*r];
  return {q,margin};
 });
 for(const face of body.triangles){
  const poly=[];
  for(let i=0;i<3;i++){
   const a=points[face[i]],b=points[face[(i+1)%3]];
   if(a.margin>0)poly.push(a.q);
   if((a.margin>0)!==(b.margin>0)){
    const t=a.margin/(a.margin-b.margin);
    poly.push(a.q.map((q,j)=>q+t*(b.q[j]-q)));
   }
  }
  if(!poly.length)continue;
  const first=vertices.length;
  vertices.push(...poly);
  for(let i=2;i<poly.length;i++)triangles.push([first,first+i-1,first+i]);
 }
 return {name:'Hair roots',kind:'under',layer:'hair',vertices,triangles};
}

function fitGroom(body,data,skin,meshes){
 const pts=[],ids=[];
 for(const m of [body,skin,...meshes]){
  const offset=pts.length;
  for(const [x,y,z] of m.vertices)pts.push(Math.max(-140,Math.min(140,x)),Math.max(1450,y),z);
  for(const face of m.triangles)if(m!==body||face.every(i=>m.vertices[i][1]>1470))for(const i of face)ids.push(offset+3*i);
 }
 // Never include the sixth portrait or either rear standing view in the geometry fit.
 const views=[1,2,3,4,5].map(i=>data.views['face-'+i]).concat(data.views['body-6'],data.views['body-2']);
 const grid=solveSurface({points:Float64Array.from(pts),index:Uint32Array.from(ids)},views,{volume:crown,log:()=>{},steps:7,stiffness:.055,viewWeights:{'body-6':4,'body-2':1.3}});
 const move=crown.displacement(crown.readGrid(grid));
 for(const m of meshes)for(const p of m.vertices){
  const [x,y,z]=p;
  const q=move(x,y,z,[]);
  const t=smooth(1504,1550,y)*Math.max(smooth(1625,1675,y),smooth(68,96,Math.abs(x)),smooth(10,-53,z));
  for(let i=0;i<3;i++)p[i]+=(q[i]-p[i])*t;
 }
 return [skin,...meshes,...looseWaves(),...templeWaves()];
}

// Two characteristic waves on the front hairline. Control points
// follow the part and swept tips in face-1. Depth follows the fitted
// lock surface (mm). The first section of each curl lies inside it.
const waves=[
 [[-31,1692,101],[-17,1704,99],[2,1706,102],[17,1694,110],[27,1673,117],
  [32,1659,114],[48,1643,104],[64,1639,92],[76,1644,87],[78,1650,81]],
 [[-33,1697,104],[-51,1684,108],[-60,1671,105],[-65,1653,102],[-71,1638,95],
  [-76,1626,81],[-82,1618,65],[-91,1615,46],[-95,1620,36]]
];

// Coordinates from the two profiles. The three columns are lateral
// distance from the sagittal plane, height and depth in mm. The visible
// helix occupies about 0..28 mm in depth and rises to 1606 mm. Route
// the sweep over that ridge and the shorter tips in front of the ear.
function templeWaves(){
 const locks=[
  ...sweep([[-53,1677,91],[-46,1682,100],[-35,1682,106],[-28,1685,107],
   [-17,1688,108],[-5,1687,110],[5,1684,113],[13,1679,112],[19,1676,104]],
    [0,.3,1],3.6,'Parting'),
  ...sweep([[-48,1683,97],[-57,1671,105],[-61,1657,100],[-64,1642,92],
   [-73,1629,83],[-81,1624,77],[-88,1625,67],[-91,1631,57]],
    [-.55,.1,1],4.5,'Temple wave'),
  ...sweep([[18,1681,112],[27,1669,118],[32,1655,120],[41,1643,118],
   [52,1637,111],[63,1635,103],[75,1641,95],[83,1652,88],[84,1660,75]],
    [.38,.1,1],4.4,'Brow wave')
 ];
 for(const s of [1,-1]){
  const left=s<0;
  const sections=[
   [11,[[79,1651,66],[92,1643,49],[96,1630,38],[96,1621,21],[94,1615,6],[92,1614,-11],[88,1622,-30]]],
   [9,[[76,1640,46],[89,1625,38],[90,1615,27],[88,1609,12],[87,1612,-7],[85,1620,-23]]],
   [6,[[72,1636,60],[86,1628,55],[86,1614,46],[81,1602,36],[77,1590,33],[72,1575,38]]],
   [3,[[78,1624,45],[84,1611,45],[79,1601,42],[75,1591,43],[70,1586,40]]],
   [9,[[80,1648,-23],[93,1634,-14],[98,1618,-9],[97,1600,-14],[92,1589,-23],[87,1593,-39]]],
   [10,[[70,1626,-12],[87,1616,-6],[89,1600,-5],[86,1584,-12],[86,1575,-6],[82,1571,3]]],
   [7,[[67,1618,-20],[83,1603,-12],[86,1588,-11],[82,1574,-14],[78,1563,-7],[71,1558,2]]],
   [8,[[66,1596,-30],[84,1580,-23],[85,1565,-24],[75,1553,-16],[67,1544,-17],[63,1539,-24]]]
  ];
  for(const [j,[width,section]] of sections.entries()){
   const path=section.map(([d,y,z],k)=>[-6.4+s*d,y+(left?2*Math.sin(k+j):0),z+(left?2*Math.cos(k*.8+j):0)]);
   locks.push(...sweep(path,[s,.1,.16],width,(left?'Left':'Right')+' temple '+j,
    {phase:j,tip:j===2||j===3}));
  }
 }
 return locks;
}

function looseWaves(){
 return waves.flatMap((path,side)=>sweep(path,[.35*(side?-1:1),.14,1],
  side?5:7,(side?'Left':'Right')+' fringe',{phase:side,fringe:true}));
}

function sweep(path,normal,width,label,{phase=0,fringe=false,tip=false}={}){
 const unit=q=>{const d=Math.hypot(...q);return q.map(x=>x/d)};
 const cross=(a,b)=>a.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-b[(i+1)%3]*a[(i+2)%3]);
 const result=[];
 const sample=t=>{
  const u=Math.max(0,Math.min(1,t))*(path.length-1),j=Math.floor(u),s=u-j;
  const get=k=>path[Math.max(0,Math.min(path.length-1,j+k))];
  const a=get(-1),b=get(0),c=get(1),d=get(2);
  return b.map((x,k)=>x+.5*s*(c[k]-a[k]+s*(2*a[k]-5*x+4*c[k]-d[k]+s*(3*(x-c[k])+d[k]-a[k]))));
 };
 const count=fringe?6:4,steps=fringe?46:25;
 for(let strand=-count;strand<=count;strand++){
  const vertices=[],triangles=[],core=strand===0,n=core?10:5;
  const kind=core?'chestnut':strand%3?'bronze':'gold';
  for(let i=0;i<=steps;i++){
   const t=i/steps,p=sample(t),a=sample(t-.008),b=sample(t+.008);
   const T=unit(b.map((x,k)=>x-a[k]));
   const W=unit(cross(normal,T)),N=cross(T,W);
   // Break up the edge where the short hairs taper into skin.
   const end=tip?smooth(.49,1,t):0;
   if(tip){
    p[1]+=end*(core?2:5*Math.sin(2*strand+phase)-2);
    p[2]+=end*(core?0:1.35*strand);
   }
   const envelope=Math.sin(t*Math.PI)**.65;
   const drift=strand*((fringe?.8:width/count)+.31*Math.sin(10*t+phase))*envelope;
   const lift=core?0:((fringe?4.8:.64*width)+.72*Math.sin(8*t+strand*3))*envelope+end*1.8;
   const r=(core?width:.32+.16*Math.cos(strand*4))*(.022+envelope)*(1-.68*end);
   for(let j=0;j<n;j++){
    const angle=j*2*Math.PI/n;
    vertices.push(p.map((x,k)=>x+W[k]*(drift+r*Math.cos(angle))+N[k]*(lift+.66*r*Math.sin(angle))));
    if(!i)continue;
    const k=i*n+j,l=i*n+(j+1)%n;
    triangles.push([k-n,l-n,l],[k-n,l,k]);
   }
  }
  result.push({name:label+' '+strand,kind,layer:'hair',vertices,triangles});
 }
 return result;
}
