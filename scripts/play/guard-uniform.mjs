import {cord,grid} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {guardJacket,guardSection,guardSleeve,guardNeckline,guardCuff,guardWaist} from './guard-jacket.mjs';

const {PI,sin,cos,abs,min,max,hypot}=Math;
const curve=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const ease=(a,b,x)=>{const f=min(1,max(0,(x-a)/(b-a)));return f*f*(3-2*f)};
const across=(a,b,t)=>a.map((v,k)=>v+t*(b[k]-v));
const tau=2*PI;
const inner=m=>({...m,name:m.name+' lining',kind:'inside',inner:true,triangles:m.triangles.map(([a,b,c])=>[a,c,b])});
function strip(name,kind,w,h,at,reverse=false){
 const m=grid(name,kind,'coat',w,h,at,reverse);
 if(m.vertices[0].every((x,i)=>abs(x-m.vertices[w][i])<1e-6)&&m.vertices.at(-1).every((x,i)=>abs(x-m.vertices.at(-1-w)[i])<1e-6)){
  m.vertices=m.vertices.filter((p,i)=>i%(w+1)!==w);
  m.triangles=m.triangles.map(t=>t.map(i=>i-Math.floor(i/(w+1))-(i%(w+1)===w?w:0)));
 }
 return m;
}
function seam(name,kind,n,fn,r){
 const path=curve(n,fn),m=cord(name,kind,'coat',path,r);
 if(path[0].every((v,i)=>abs(v-path[n][i])<1e-6)){
  const end=m.vertices.length-7;
  const gap=j=>hypot(...m.vertices[end].map((v,k)=>v-m.vertices[j][k]));
  let shift=0;
  for(let j=1;j<7;j++)if(gap(j)<gap(shift))shift=j;
  m.vertices.length=end;
  m.triangles=m.triangles.map(t=>t.map(i=>i<end?i:(i-end+shift)%7));
 }else{
  // Close both ends of the braided trims even where they meet a welt.
  const k=m.vertices.length-7;
  for(let i=1;i<6;i++)m.triangles.push([0,i+1,i],[k,k+i,k+i+1]);
 }
 return m;
}
function stud(name,kind,[x,y,z],w,h,d,side=1){
 const vertices=[],triangles=[],n=14;
 for(const [j,[r,b]] of [[1,-1],[1,.27],[.83,.86],[.52,1]].entries())for(let i=0;i<n;i++){
  const t=tau*i/n,k=vertices.length,l=k+1-(i===n-1?n:0);
  vertices.push([x+w*r*cos(t)*side,y+h*r*sin(t),z+side*b*d]);
  if(j)triangles.push([k-n,l-n,k],[k,l-n,l]);
 }
 for(let i=1;i<n-1;i++)triangles.push([0,i+1,i],[n*3,n*3+i,n*3+i+1]);
 return {name,kind,layer:'coat',vertices,triangles};
}

function bands(out){
 const rows=new Map();
 function ring(u,v,h,neck){
  const a=tau*u,s=sin(a),c=cos(a),origin=neck?0:9;
  let y=neck?1490:1010;
  for(let j=0;j<4;j++){
   const key=+y.toFixed(2);
   if(!rows.has(key))rows.set(key,guardSection(key));
   const field=rows.get(key);
   let l=28,r=neck?167:187;
   for(let k=0;k<14;k++){
    const b=(l+r)/2;
    if(field(s*b,c*b+origin)<0)l=b;else r=b;
   }
   const tuck=neck?1.75*cos(12.6*v+.71*sin(7*a)):1.49*sin(47*a+1.36*v)*sin(v*PI);
   const radius=l+2.18+tuck+h;
   const x=s*radius,z=c*radius+origin;
   if(j===3)return [x,y,z];
   y=neck?guardNeckline(x,z)+1-(40+7*c)*(1-v):guardWaist(x,z)-3+61*v;
  }
 }
 for(const neck of [false,true]){
  const name=neck?'Stand collar':'Waist facing';
  const panel=(u,v,h=0)=>ring(u,v,h,neck);
  const piece=strip(name,neck?'collar':'welt',168,20,panel);
  out.push(piece,inner(piece));
  for(const j of [0,1]){
   out.push(seam(name+' lip '+j,'bound',180,t=>panel(t,j),1.84));
   out.push(seam(name+' stitching '+j,'sewn',180,t=>panel(t,.09+.82*j,.34),.53));
   out.push(strip(name+' return '+j,'bound',168,3,(u,v)=>panel(u,j,-v*3.48),!!j));
  }
 }
 for(const s of [1,-1]){
  const side=s>0?'Right':'Left';
  function cuff(u,v,d=0){
   const t=tau*u;
   let x,y=878+45*v,z;
   for(let j=0;j<4;j++){
    const [cx,w,cz,h]=guardSleeve(y,s);
    x=s*(cx+(w+2.12+d)*sin(t));
    z=cz+(h+2.12+d)*cos(t);
    y=guardCuff(x,z)-2.54+48.8*v;
   }
   return [x,y,z];
  }
  const m=strip(side+' cuff','welt',82,18,cuff,s<0);
  out.push(m,inner(m));
  for(const j of [0,1]){
   out.push(seam(side+' cuff lip '+j,'bound',88,t=>cuff(t,j),1.34));
   out.push(seam(side+' cuff stitch '+j,'sewn',88,t=>cuff(t,.085+.83*j,.37),.64));
   out.push(strip(side+' cuff return '+j,'bound',82,4,(u,v)=>cuff(u,j,-v*3.34),!!j!==(s<0)));
  }
  out.push(strip(side+' wrist tab','loop',27,5,(u,v)=>cuff(.02+.33*u,.26+.47*v,1.04-2*abs(2*u-1)**10),s<0));
  out.push(stud(side+' wrist snap','hardware',cuff(.47,.51,1.77),5.2,5.2,2.16,-1));
 }
}

// A continuous padded insert per side. Each stitched channel compresses
// to the shell along its perimeter, with softer irregular creases inboard.
function protection(out,front,back){
 for(const s of [1,-1,0]){
  const rear=!s,label=rear?'Back':s>0?'Right':'Left',n=rear?5:6,w=rear?80:37,h=n*12;
  function quilt(u,v,d=0){
   const x=rear?(2*u-1)*(133+24*v):s*(13+u*(112+17*v));
   const y=1053+(rear?233:226)*v+.47*sin(11*v+x*.041);
   const height=abs(sin(n*v*PI))**.61*(9.28+.7*cos(.138*x)+.65*sin(14*v+.076*x));
   const loft=d-.84+ease(0,.015,min(v,1-v))*ease(0,rear?.032:.052,min(u,1-u))*(2.21+height);
   return [x,y,rear?-back(x,y)-loft:front(x,y)+loft];
  }
  out.push(strip(label+' quilt','quilt',w,h,quilt,rear||s<0));
  for(let j=0;j<=n;j++){
   const v=j/n;
   out.push(seam(label+' channel '+j,'bound',w,t=>quilt(t,v,j===0||j===n?1.04:0),1.27));
   out.push(seam(label+' channel stitch '+j,'sewn',w,t=>quilt(t,v,j===0||j===n?1.96:1.01),.42));
  }
  for(const j of [0,1]){
   out.push(seam(label+' panel edge '+j,'bound',h,t=>quilt(j,t,1.3),1.98));
   out.push(seam(label+' panel stitch '+j,'sewn',h,t=>quilt(j,t,2.88),.55));
  }
 }
 function zip(u,v,h=0){
  const x=26*(u-.5),y=994+469*v;
  const z=front(x,min(1460,max(999,y)))+1.91+2.15*ease(1064,1046,y)+3.89*ease(1411,1422,y);
  return [x,y,z+h];
 }
 out.push(strip('Centre zip placket','zip',12,105,zip));
 for(const j of [0,1]){
  out.push(seam('Zip binding '+j,'bound',99,t=>zip(j,t),1.92));
  out.push(seam('Zip seam '+j,'sewn',99,t=>zip(.13+.74*j,t,.72),.53));
  for(let i=0;i<106;i++)out.push(stud('Zip tooth '+j+' '+i,'tooth',zip(.439+.122*j,(i+.4+.25*j)/106,1.07),1.79,1.83,1.34));
 }
 out.push(strip('Zipper tape','rubber',3,108,(u,v)=>zip(.29+.42*u,v,.49)));
 out.push(stud('Zipper box','hardware',zip(.5,.015,1.93),6.4,5.92,2.81));
 out.push(stud('Slider','hardware',zip(.5,.95,3.4),6.7,8.82,4.84));
 const [x,y,z]=zip(.5,.932,7.53);
 out.push(seam('Pull','hardware',36,t=>[x+5.26*sin(tau*t),y+10.88*cos(tau*t),z-4.2*cos(tau*t)],1.31));
 out.push(stud('Pull hinge','tooth',zip(.5,.945,7.7),2.42,6.89,2.29));
}


// Trace the web around the waist and crossed shoulder seam in actual
// depth. Rear vertical tapes bridge the channels on the quilt.
function webbing(out,shell,front,back){
 const top=depthField({...shell,vertices:shell.vertices.map(([x,y,z])=>[x,z,y])});
 for(const s of [1,-1]){
  const side=s>0?'Right ':'Left ';
  function shoulder(u,v,h=0){
   const t=min(1,v/.388),f=max(0,(v-.388)/.612);
   const x=s*(105+18*sin(t*PI*.69)-15*f+34*(u-.5));
   const z=87-186*t;
   const attach=top(x,z);
   const y=attach*(1-f)+1054*f;
   const press=ease(0,.052,v)*ease(1,.963,v);
   const d=h+.69+press*(4.15+.64*sin(PI*u)+1.92*ease(.42,.51,v)+8.88*ease(.59,.65,v));
   const a=-.84+1.51*t+.91*ease(0,.137,f);
   return [x,y+cos(a)*d,(f?-back(x,y):z)-sin(a)*d];
  }
  const web=strip(side+'harness','web',15,160,shoulder,s<0);
  out.push(web,inner(web));
  for(const j of [0,1]){
   out.push(strip(side+'anchor '+j,'webEdge',18,4,(u,v)=>shoulder(u,j,-v*4.1),!!j!==(s<0)));
   out.push(seam(side+'anchor welt '+j,'webEdge',17,t=>shoulder(t,j,.63),1.64));
   out.push(seam(side+'anchor thread '+j,'khaki',16,t=>shoulder(t,.012+.976*j,.52),.51));
  }
  // The padded cap is visible below the web in the rear turns.
  const cap=(u,v,h=0)=>{
   const x=s*(141+73*u),z=66-151*v;
   const fall=3.8*max(abs(2*u-1),abs(2*v-1))**12;
   return [x,top(x,z)+h+3.03+2.4*sin(PI*v)-fall,z];
  };
  out.push(strip(side+'shoulder pad','reinforced',17,43,cap,s<0));
  for(const j of [0,1]){
   out.push(seam(side+'pad welt '+j,'bound',44,t=>cap(j,t,.9),2.11));
   out.push(seam(side+'pad stitch '+j,'sewn',44,t=>cap(.073+.854*j,t,.34),.62));
   out.push(seam(side+'pad end '+j,'bound',23,t=>cap(t,j,.91),1.91));
  }
  for(const j of [0,1]){
   out.push(strip(side+'web return '+j,'shade',156,2,(u,v)=>shoulder(j,u,-v*3.81),!!j===(s<0)));
   out.push(seam(side+'strap welt '+j,'webEdge',164,t=>shoulder(j,t),1.61));
   out.push(seam(side+'web stitch '+j,'khaki',156,t=>shoulder(.092+.816*j,t,.43),.58));
  }
  out.push(strip(side+'keeper','webEdge',14,30,(u,v)=>shoulder(u,.034+.452*v,1.95),s<0));
  for(const j of [0,1]){
   out.push(seam(side+'keeper end '+j,'webEdge',24,t=>shoulder(t,.034+.452*j,1.14),1.86));
   out.push(seam(side+'keeper tack '+j,'khaki',24,t=>shoulder(t,.041+.435*j,2.32),.62));
  }
  function sideBelt(u,v,h=0){
   const angle=.796+1.501*u,y=1068+38*v;
   const dx=s*sin(angle),dz=cos(angle),field=guardSection(y);
   let lo=114,hi=189;
   for(let i=0;i<16;i++){
    const b=(lo+hi)/2;
    if(field(dx*b,11+dz*b)<0)lo=b;else hi=b;
   }
   const r=lo+h-1.15+4.5*ease(0,.067,min(u,1-u));
   return [r*dx,y,11+dz*r];
  }
  out.push(strip(side+'belt','web',70,6,sideBelt,s<0));
  for(const j of [0,1]){
   out.push(seam(side+'belt binding '+j,'webEdge',70,u=>sideBelt(u,j),1.76));
   out.push(seam(side+'buckle bar '+j,'brass',18,t=>sideBelt(.215+.158*j,t,5.26),3.83));
   out.push(seam(side+'buckle rail '+j,'brass',18,t=>sideBelt(.215+.158*t,j,5.26),3.39));
   out.push(seam(side+'rear guide '+j,'brass',18,t=>sideBelt(.73+.106*j,t,2.8),3.48));
  }
  out.push(strip(side+'belt fold','webEdge',12,8,(u,v)=>sideBelt(.202+.107*u,v,5.83),s<0));
  out.push(seam(side+'belt bar','webEdge',18,t=>sideBelt(.334,t,4.11),4.26));
  function label(u,v,h=0){
   const x=s*(27+104*u),y=1318+26*v+1.7*u;
   return [x,y,front(x,y)+h+1.8-3.4*abs(u*2-1)**12];
  }
  if(s>0){
   for(const j of [0,1])out.push(seam('Name tape seam '+j,'khaki',32,t=>label(t,.11+.78*j,.24),.58));
   out.push(strip('Blank name tape','webEdge',34,10,label));
   for(let i=0;i<2;i++)out.push(strip('Loop row '+i,'web',54,6,(u,v)=>{
    const [x]=label(u,v),y=1282+14.4*v+15*i;
    return [x,y,front(x,y)+2.82+4.32*ease(1278,1275,y)-4*abs(u*2-1)**10];
   }));
  }
 }
}

function equipment(out,front){
 // The paintings show a closed dark utility pouch, two spare web
 // loops on the inside edge and a short olive flap tab. No insignia.
 const base=([x,y],depth)=>[x,y,151.3-.136*(abs(x)-65)-.142*(y-1227)+depth];
 const face=(u,v,d=0)=>base([-134+76*u,1217+148*v],d+17.44+5.12*sin(PI*u)*sin(PI*v));
 const back=(u,v)=>{
  const [x,y]=face(u,v);return [x,y,front(x,y)-1.28];
 };
 out.push(strip('Utility pouch','packet',28,46,face));
 for(const j of [0,1]){
  out.push(strip('Pouch long gusset '+j,'packetEdge',48,10,(u,v)=>across(back(j,u),face(j,u),v),!j));
  out.push(strip('Pouch short gusset '+j,'packetEdge',29,10,(u,v)=>across(back(u,j),face(u,j),v),!!j));
  out.push(seam('Pouch long edge '+j,'bound',46,t=>face(j,t),2.38));
  out.push(seam('Pouch short edge '+j,'bound',28,t=>face(t,j),2.38));
  out.push(seam('Side pouch stitch '+j,'sewn',46,t=>face(.072+.856*j,t,.39),.57));
  out.push(seam('End pouch stitch '+j,'sewn',28,t=>face(t,.036+.928*j,.39),.57));
 }
 function flap(u,v,d=0){
  const t=.494+.458*v+.038*abs(2*u-1)**8;
  return face(u,t,d+4.1-5.26*v**7);
 }
 out.push(strip('Pouch flap','flap',36,20,flap));
 out.push(seam('Flap edge','bound',32,t=>flap(t,0),1.89));
 out.push(seam('Flap stitch','sewn',32,t=>flap(t,.093,.52),.63));
 for(const j of [0,1])out.push(strip('Flap side '+j,'packetEdge',16,2,(u,v)=>flap(j,u,-5*v),!!j));
 const tab=(u,v,h=0)=>face(.317+.366*u,.349+.377*v,h+5.74-4.27*v**7);
 out.push(seam('Tab binding','webEdge',13,t=>tab(t,0),1.54));
 out.push(strip('Closure tongue','web',14,26,tab));
 for(const j of [0,1]){
  out.push(seam('Closure seam '+j,'khaki',21,t=>tab(.093+.814*j,t,.32),.47));
  out.push(seam('Buckle side '+j,'brass',10,t=>tab(j,.53+.32*t,1.11),2.8));
  out.push(seam('Closure bar '+j,'brass',14,t=>tab(t,.53+.32*j,1.11),2.39));
 }
 out.push(stud('Tab snap','brass',tab(.5,.71,1.7),4.48,4.03,2.33));
 for(let i=0;i<3;i++){
  out.push(strip('Keeper loop '+i,'webEdge',24,5,(u,v)=>{
   const x=-66+35*u,y=1279+22*i+18*v;
   return [x,y,front(x,y)+3.29+13.72*sin(PI*u)**.46-4.91*u**9];
  }));
 }
}

function sleeveDetails(out,shell,front,back){
 for(const s of [1,-1]){
  const side=s>0?'Right ':'Left ';
  const outer=depthField({...shell,vertices:shell.vertices.map(([x,y,z])=>[z,y,s*x])});
  const elbow=(u,v,d=0)=>{
   const y=1007+161*v,[,,c,h]=guardSleeve(y,s);
   const z=c+h*(-.18+(u-.5)*(1.37-.72*(2*v-1)**4));
   const lift=1.86-2.98*max(abs(2*u-1),abs(2*v-1))**14;
   return [s*(outer(z,y)+lift+d),y,z];
  };
  out.push(strip(side+'elbow patch','reinforced',32,60,elbow,s>0));
  for(const j of [0,1]){
   out.push(seam(side+'elbow fold '+j,'bound',59,t=>elbow(j,t,1.28),1.32));
   out.push(seam(side+'elbow edge '+j,'bound',32,t=>elbow(t,j,1.28),1.32));
   out.push(seam(side+'elbow thread '+j,'sewn',59,t=>elbow(.065+.87*j,t,.36),.54));
   out.push(seam(side+'elbow seam '+j,'sewn',32,t=>elbow(t,.037+.926*j,.37),.56));
  }
  out.push(strip(side+'sleeve field','loop',43,17,(u,v)=>{
   const z=-59+123*u,y=1272+43*v+z*.041;
   return [s*(outer(z,y)+2.26-3.78*abs(2*u-1)**14),y,z];
  },s>0));
  const arm=(t,v)=>{
   const y=921+433*t,[,,c,h]=guardSleeve(y,s),z=c+h*(.49-.24*sin(t*3.44))+.87*v;
   return [s*(outer(z,y)+.5),y,z];
  };
  const shoulder=(t,v)=>{
   const x=s*(89+131*t),y=1393-40*t+v;
   return [x,y,front(x,y)+.55];
  };
  const yoke=(t,v)=>{
   const x=s*212*t,y=1384-30*t*t+v;
   return [x,y,-back(x,y)-.58];
  };
  for(const [label,path,n]of [['arm seam',arm,137],['shoulder',shoulder,59],['rear yoke',yoke,69]]){
   out.push(seam(side+label+' fold','bound',n,t=>path(t,0),1.74));
   out.push(seam(side+label+' thread','sewn',n,t=>path(t,4.5),.69));
  }
 }
}

export function guardUniform(shell=guardJacket()){
 const out=[shell,inner(shell)];
 const front=depthField(shell),back=depthField({...shell,vertices:shell.vertices.map(([x,y,z])=>[x,y,-z])});
 bands(out);
 protection(out,front,back);
 webbing(out,shell,front,back);
 equipment(out,front);
 sleeveDetails(out,shell,front,back);
 // Open tape and flap edges can be seen from below in a side turn.
 // Give those pieces a dark interior too. Keep hardware solids single.
 const lined=new Set(out.filter(m=>m.inner).map(m=>m.name));
 for(const m of out.slice()){
  if(m.inner||lined.has(m.name+' lining'))continue;
  const edges=new Set();
  for(const tri of m.triangles)for(let i=0;i<3;i++){
   const a=tri[i],b=tri[(i+1)%3],k=min(a,b)*m.vertices.length+max(a,b);
   if(edges.has(k))edges.delete(k);else edges.add(k);
  }
  if(edges.size)out.push(inner(m));
 }
 for(const m of out)m.vertices=m.vertices.map(p=>p.map(x=>{
  if(!Number.isFinite(x))throw Error('Open panel '+m.name);
  return +x.toFixed(3);
 }));
 return out;
}
