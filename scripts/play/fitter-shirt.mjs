import {grid,cord} from './tailor-coat.mjs';
import {patternRow} from './cast-pattern.mjs';
import {depthField} from './cast-strands.mjs';
import {fitterOverall,fitterSleeve,waistLevel,cuffLevel,twillSection} from './fitter-overall.mjs';

const {PI,abs,min,max,hypot,cos,sin}=Math;
const twice=2*PI;
const sample=(n,at)=>Array.from({length:n+1},(_,j)=>at(j/n));
const blend=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x));
const smooth=(table,v)=>patternRow(table.map((row,i)=>[i,...row]),v*(table.length-1));
function strip(label,kind,w,h,p,flip=false){
 const m=grid(label,kind,'coat',w,h,p,flip);
 if(m.vertices[0].every((v,i)=>abs(v-m.vertices[w][i])<1e-6)&&
    m.vertices.at(-1).every((v,i)=>abs(v-m.vertices.at(-1-w)[i])<1e-6)){
  m.triangles=m.triangles.map(t=>t.map(k=>k-Math.floor(k/(w+1))-(k%(w+1)===w?w:0)));
  m.vertices=m.vertices.filter((_,i)=>i%(w+1)!==w);
 }
 return m;
}
function seam(label,kind,n,p,r){
 const path=sample(n,p),m=cord(label,kind,'coat',path,r);
 if(path[0].every((v,i)=>abs(v-path[n][i])<1e-6)){
  const end=m.vertices.length-7,q=m.vertices[end];
  const distance=j=>hypot(...q.map((x,k)=>m.vertices[j][k]-x));
  let turn=0;
  for(let j=1;j<7;j++)if(distance(j)<distance(turn))turn=j;
  m.vertices.length=end;
  m.triangles=m.triangles.map(t=>t.map(i=>i<end?i:(i-end+turn)%7));
 }else{
  const end=m.vertices.length-7;
  for(let i=1;i<6;i++)m.triangles.push([0,i+1,i],[end,end+i,end+i+1]);
 }
 return m;
}
const reverse=m=>({...m,inner:true,name:m.name+' · reverse',kind:'inner',triangles:m.triangles.map(([a,b,c])=>[a,c,b])});
const lift=(p,h)=>[p[0],p[1],p[2]+h];

// A low rounded head on the top stops and a shallow metal pull.
function stud(name,kind,[x,y,z],a,b,c){
 const vertices=[],triangles=[],n=14;
 for(const [i,[radius,height]] of [[1,-1],[1,.3],[.85,.76],[.63,1]].entries()){
  for(let k=0;k<n;k++){
   const t=k*twice/n;
   const j=vertices.push([x+a*radius*cos(t),y+b*radius*sin(t),z+c*height])-1;
   const next=k===n-1?j+1-n:j+1;
   if(i)triangles.push([j-n,next-n,j],[j,next-n,next]);
  }
 }
 for(let i=1;i<n-1;i++)triangles.push([0,i+1,i],[n*3,n*3+i,n*3+i+1]);
 return {name,kind,layer:'coat',vertices,triangles};
}

function collar(parts,skin){
 const upper=[[0,1528,-71],[49,1529,-62],[78,1530,-36],[89,1528,-2],
  [84,1519,42],[73,1497,70],[59,1468,83],[48,1447,93],[40,1427,105]];
 const flap=[[0,1473,-97],[78,1471,-93],[146,1466,-81],[179,1459,-32],
  [171,1446,53],[139,1425,96],[114,1394,122],[94,1400,123],[51,1419,112]];
 const underside=[[0,1469,-87],[66,1467,-81],[136,1464,-72],[173,1461,-29],
  [160,1446,43],[128,1428,72],[106,1399,91],[78,1407,90],[48,1419,91]];
 const innerRim=[[0,1509,-68],[43,1509,-61],[74,1511,-38],[84,1510,-2],
  [82,1494,37],[65,1479,62],[55,1457,74],[47,1444,86],[41,1425,99]];
 const face=(s,u,v)=>{
  const [x,y,z]=blend(smooth(flap,u),smooth(upper,u),v);
  const q=sin(v*PI);
  return [s*(x+27*q*sin(u*PI)**2),y+10.6*q,z+q*(21.5*u-8.1)];
 };
 for(const s of [1,-1]){
  const side=s>0?'Right':'Left',at=(u,v)=>face(s,u,v);
  // Fold a return from the open lapel to the hidden edge of the
  // jersey. Both join below the neck rib, clear of his throat.
  const border=[[39,1367,113],[34,1390,107],[39,1415,99],[44,1440,89],
   [51,1461,78],[61,1485,71],[75,1496,57],[84,1508,24]];
  const lining=[[47,1367,84],[44,1390,76],[46,1415,63],[52,1440,55],
   [59,1461,48],[72,1485,35],[83,1494,18],[83,1507,-3]];
  const stay=strip(side+' neckline stay','stand',11,46,(u,v)=>{
   const [a,y,z]=blend(smooth(lining,v),smooth(border,v),u);
   return [s*(a-1.42*sin(PI*u)),y,z];
  },s<0);
  parts.push(stay,{...reverse(stay),kind:'stand'});
  // Continue the seam behind the neck where the shoulder surface
  // would otherwise be visible through the far side of the open V.
  const surface=depthField(skin,([x,y])=>s*x>25&&y>1350);
  const guard=strip(side+' undercollar','stand',25,40,(u,v)=>{
   const y=1360+149*v;
   const a=41+13*v+u*(137-98*v**4),x=s*a;
   const z=max(-18,surface(x,y))+3+10*u+14*(1-v)**4;
   return [x,y,z];
  },s<0);
  parts.push(guard,{...reverse(guard),kind:'stand'});
  const leaf=strip(side+' collar leaf','collar',88,20,at,s>0);
  parts.push(leaf,reverse(leaf));
  // Turn both edges back into the stitched stand so that the body
  // supports the overhang even at a grazing rear angle.
  for(const [label,guide,edge] of [['point return',underside,0],['neck stand',innerRim,1]]){
   const folded=(u,v)=>{
    const anchor=smooth(guide,u);anchor[0]*=s;
    const q=blend(at(u,edge),anchor,v);
    q[1]+=(edge?1.31:-2.1)*sin(PI*v);
    return q;
   };
   const turn=strip(side+' '+label,edge?'stand':'fold',88,7,folded,edge?s>0:s<0);
   parts.push(turn,{...reverse(turn),kind:turn.kind});
   if(edge)parts.push(seam(side+' neck piping','piping',88,t=>folded(t,.24),1.42));
  }
  const tuck=strip(side+' lapel edge','fold',12,4,(u,v)=>{
   const anchor=blend(underside.at(-1),innerRim.at(-1),u);anchor[0]*=s;
   return blend(at(1,u),anchor,v);
  });
  parts.push(tuck,{...reverse(tuck),kind:'fold'});
  parts.push(seam(side+' collar fold','piping',100,t=>at(t,0),1.28));
  parts.push(seam(side+' collar stitch','stitches',100,t=>at(t,.081),.55));
  parts.push(seam(side+' collar point','piping',20,t=>at(1,t),1.04));
  const flapEdge=[[0,1351,125],[13,1369,119],[23,1391,108],[33,1416,101],[40,1427,103]];
  const stand=(u,v)=>{
   const [x,y,z]=smooth(flapEdge,v);
   return [s*(x+u*(6+7*v)),y+3*u,z+2.3*sin(u*PI)-2*u];
  };
  const facing=strip(side+' zip facing','band',5,40,stand,s<0);
  parts.push(facing,reverse(facing));
  parts.push(seam(side+' turned zip','tape',48,t=>stand(0,t),1.52));
  parts.push(seam(side+' edge thread','stitches',48,t=>lift(stand(.77,t),.25),.48));
  for(let i=0;i<18;i++)parts.push(stud(side+' open tooth '+i,'tooth',lift(stand(.025,.041+.053*i),1.17),1.37,1.11,.86));
 }
 // Back the visible V with his grey rib-knit undershirt. The top line
 // in face-1 is 467 at the centre and about 449 at the two collar tips.
 const rib=(u,v)=>{
  const x=115*u-57.5,y=1335+v*(54+.007*x*x);
  return [x,y,109-.396*(y-1340)-.0018*x*x+1.41*cos(.17*x)];
 };
 const under=strip('Fitter · knit inset','cotton',42,22,rib);
 parts.push(under,reverse(under));
 parts.push(seam('Inset neck rib','rib',56,t=>rib(t,1),2.63));
 parts.push(seam('Inset topstitch','rib',56,t=>lift(rib(t,.893),.55),1.1));
}

function cuffs(parts){
 for(const s of [1,-1]){
  const name=s>0?'Right':'Left';
  function ring(u,v,d=0){
   const t=u*twice;
   let y=860+v*48,x,z;
   for(let j=0;j<3;j++){
    const [cx,w,c,h]=fitterSleeve(y,s);
    const rise=d+1.73+1.04*sin(PI*v)+1.78*cos(5*t+.6*v)*sin(PI*v);
    x=s*(cx+(w+rise)*sin(t));
    z=c+(h+rise)*cos(t);
    y=cuffLevel(x,z)-3.6+49.1*v;
   }
   return [x,y,z];
  }
  const cuff=strip(name+' cuff','band',80,14,ring,s<0);
  parts.push(cuff,reverse(cuff));
  for(const v of [0,1]){
   parts.push(seam(name+' rolled cuff '+v,'piping',90,u=>ring(u,v),1.32));
   parts.push(seam(name+' cuff seam '+v,'stitches',90,u=>ring(u,.09+.82*v,.54),.61));
  }
  parts.push(strip(name+' cuff turn','inner',80,5,(u,v)=>ring(u,0,-6.5*v),s<0));
  const button=ring(.483,.48,1.71);
  parts.push(stud(name+' cuff ring','tooth',button,6,6,1.87));
  parts.push(stud(name+' snap','antique',lift(button,-1.6),4.4,4.4,1.05));
 }
}

function belt(parts){
 // Trace the actual waist surface so the front remains smooth under
 // the zip while the rear casing bunches into narrow elastic gathers.
 const table=new Map();
 function at(t,v,h=0){
  const angle=twice*t;
  const dx=sin(angle),dz=cos(angle);
  let y=1022+52*v;
  const x=164*dx,z=12+141*dz;
  y=waistLevel(x,z)-4.1+51.3*v;
  const key=+y.toFixed(1);
  if(!table.has(key))table.set(key,twillSection(key));
  const field=table.get(key);
  let lo=104,hi=187;
  for(let k=0;k<13;k++){
   const r=(lo+hi)*.5;
   if(field(dx*r,12+dz*r)<0)lo=r;else hi=r;
  }
  const back=max(0,-dz);
  const tuck=back*(sin(61*angle+1.56*v)+.68*cos(43*angle-1.28*v));
  const r=lo+2.2+h+sin(PI*v)*(1.6+2.92*tuck)+.55*tuck;
  return [dx*r,y,12+dz*r];
 }
 const band=strip('Elastic waist casing','band',240,14,at);
 parts.push(band,reverse(band));
 for(const v of [0,1]){
  parts.push(seam('Waist welt '+v,'piping',240,t=>at(t,v),1.33));
  parts.push(seam('Waist binding '+v,'stitches',240,t=>at(t,.107+.786*v,.42),.58));
 }
 parts.push(seam('Gathering stitch','stitches',240,t=>at(t,.49,.38),.41));
 parts.push(strip('Waist return','inner',240,3,(u,v)=>at(u,0,-8*v)));
}

function breast(parts,front){
 for(const s of [1,-1]){
  const name=s>0?'Right':'Left';
  function at(u,v,h=0){
   const k=1-min(1,v*10.5);
   const a=45+u*(110+15*v)+k*(1-2*u)*14;
   const x=a*s;
   const y=1158+175*v-4.8*u+2.6*sin(PI*u)+s*1.9;
   const z=front(x,y)+3.14+sin(PI*v)*sin(PI*u)*(3.18+2.04*cos(6.89*u+1.8*v));
   return [x,y,z+h];
  }
  const pocket=strip(name+' chest pocket','pocket',33,44,at,s<0);
  parts.push(pocket,reverse(pocket));
  // The patch is sewn through all four sides. Close the displacement
  // between the face and the underlying twill at grazing angles.
  for(const edge of [0,1]){
   parts.push(strip(name+' pocket return '+edge,'inner',33,2,(u,v)=>at(u,edge,-3.5*v),s>0?edge===0:edge===1));
   parts.push(strip(name+' pocket hem '+edge,'inner',44,2,(u,v)=>at(edge,u,-3.5*v),s>0?edge===1:edge===0));
  }
  for(const v of [0,1]){
   parts.push(seam(name+' pocket welt '+v,'piping',48,u=>at(u,v),1.33));
   parts.push(seam(name+' pocket line '+v,'stitches',48,u=>at(.038+.924*u,.031+.938*v,.59),.53));
   parts.push(seam(name+' pocket side '+v,'piping',48,u=>at(v,u),1.19));
   parts.push(seam(name+' pocket stitch '+v,'stitches',48,u=>at(.038+.924*v,.031+.938*u,.63),.54));
  }
  parts.push(strip(name+' horizontal zip','tape',44,4,(u,v)=>at(.058+.884*u,.89+v*.047,.68-1.18*abs(2*v-1)**4),s<0));
  for(let i=0;i<29;i++)parts.push(stud(name+' breast tooth '+i,'tooth',at(.073+i*.0299,.915,1.61),1.72,1.68,1.20));
  parts.push(stud(name+' slider','steel',at(.093,.915,3.74),5.3,3.57,1.57));
  parts.push(stud(name+' pull','tooth',at(.146,.915,5.48),5.4,1.96,1.1));
 }
 const track=(u,v,d=0)=>{
  const x=-13+26*u,y=1019+335*v;
  const z=front(x,max(1027,min(1352,y)))+2.4+4*min(1,max(0,(1086-y)/22))+.82*cos(PI*2*u);
  return [x,y,z+d];
 };
 parts.push(strip('Zip fly','band',10,88,track));
 for(const u of [0,1]){
  parts.push(seam('Front zip stitch '+u,'stitches',76,v=>track(.12+.76*u,v,.29),.53));
  parts.push(seam('Front zip edge '+u,'piping',76,v=>track(u,v),.89));
 }
 parts.push(strip('Central tape','tape',6,81,(u,v)=>track(.31+.38*u,v,1.16)));
 for(const s of [1,-1])for(let i=0;i<81;i++){
  const p=track(.5+s*.064,(i+.55+.18*s)/81,1.66);
  parts.push(stud('Centre tooth '+s+' '+i,'tooth',p,1.64,1.53,1.05));
 }
 parts.push(stud('Main slider','steel',track(.5,.997,4.7),5.2,7.1,3.34));
 const pos=track(.5,.974,9.14);
 parts.push(seam('Ring pull','steel',35,t=>[pos[0]+3.78*sin(t*twice),pos[1]+9.48*cos(t*twice),pos[2]],1.47));
 parts.push(stud('Pull hinge','steel',track(.5,.989,8.4),2.26,5.98,1.37));
}

function tailoring(parts,shell){
 const front=depthField(shell,([x,y,z])=>z>10&&y>1310);
 const back=depthField({...shell,vertices:shell.vertices.map(([x,y,z])=>[x,y,-z])},([,y,z])=>z>12&&y>1030);
 for(const s of [1,-1]){
  const name=s>0?'Right':'Left';
  const outer=depthField({...shell,vertices:shell.vertices.map(([x,y,z])=>[z,y,s*x])},([z,y,x])=>x>130);
  const yoke=(t,v)=>{
   const x=s*(75+137*t),y=1406-48*t-8.31*sin(7.6*t)+v*7;
   return [x,y,front(x,y)+1.12-.89*v];
  };
  const rear=(t,v)=>{
   const x=s*t*214,y=1356-25*t*t+4.3*sin(3.8*t)+v*7;
   return [x,y,-back(x,y)-1.07+.86*v];
  };
  const dart=(t,v)=>{
   const x=s*(106+56*t-7*sin(3.63*t)+v*8);
   const y=1071+269*t;
   return [x,y,-back(x,y)-1.13+.87*v];
  };
  const drop=(t,v)=>{
   const y=903+506*t,[,,c,h]=fitterSleeve(y,s);
   const z=c-h*(.48+.21*sin(4.12*t))+.8+v*7;
   return [s*(outer(z,y)+1.21-.94*v),y,z];
  };
  // Bridge both visible ends of the yoke over the curved sleeve
  // cap. A horizontal section through the shoulder is not circular.
  const head=(t,v)=>{
   const a=rear(1,0),b=yoke(1,0);
   const dir=p=>Math.atan2(abs(p[0])-156,-p[2]-13);
   const angle=dir(a)*(1-t)+dir(b)*t,dx=sin(angle),dz=-cos(angle);
   const y=a[1]*(1-t)+b[1]*t+86*sin(PI*t)+v*6.5;
   const at=twillSection(y);
   let lo=0,hi=197;
   for(let i=0;i<13;i++){
    const mid=(lo+hi)/2;
    if(at(s*(156+mid*dx),-13+mid*dz)<0)lo=mid;else hi=mid;
   }
   return [s*(156+dx*(lo+1.21-.89*v)),y,-13+dz*(lo+1.21-.89*v)];
  };
  for(const [key,line,n] of [['front yoke',yoke,43],['back yoke',rear,63],['back shaping',dart,80],['sleeve seam',drop,131],['sleeve head',head,56]]){
   const seamName=name+' '+key;
   parts.push(seam(seamName+' fold','piping',n,t=>line(t,0),1.72));
   parts.push(seam(seamName+' edge','stitches',n,t=>line(t,.42),.71));
   parts.push(seam(seamName+' stitch','stitches',n,t=>line(t,.92),.51));
  }
 }
}

export function fitterWorkwear(skin,shell=fitterOverall()){
 const parts=[shell,reverse(shell)];
 const front=depthField(shell,([x,y,z])=>z>50&&abs(x)<187&&y<1370);
 collar(parts,skin);cuffs(parts);belt(parts);breast(parts,front);tailoring(parts,shell);
 for(const part of parts)part.vertices=part.vertices.map(p=>p.map(v=>+v.toFixed(3)));
 return parts;
}
