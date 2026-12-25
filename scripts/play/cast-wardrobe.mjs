// Anatomical donor + free-standing garment panels. All dimensions here
// are in the 1743 mm reference space used by the joint solver.
import {drape,soften} from './tailor-layers.mjs';
import {project} from './reference-tailor.mjs';
import {cord,grid} from './tailor-coat.mjs';
const {sin,cos,abs,PI}=Math;
const tau=PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const bell=x=>Math.exp(-x*x);

function section(table,h){
 let i=0;
 while(i<table.length-2&&table[i+1][0]<h)i++;
 const a=table[i],b=table[i+1],t=clamp((h-a[0])/(b[0]-a[0]),0,1);
 return a.slice(1).map((p,j)=>mix(p,b[j+1],t));
}

// Intersect a horizontal scanline with the observed outline. Ignore
// disconnected small components, keeping both feet and both hands.
export function intervals(contours,y){
 const rows=[],xs=[];
 for(const poly of contours){
  for(let i=0;i<poly.length;i++){
   const [x1,y1]=poly[i],[x2,y2]=poly[(i+1)%poly.length];
   if((y1<=y)===(y2<=y))continue;
   xs.push(mix(x1,x2,(y-y1)/(y2-y1)));
  }
 }
 xs.sort((a,b)=>a-b);
 for(let i=1;i<xs.length;i+=2)if(xs[i]-xs[i-1]>4)rows.push([xs[i-1],xs[i]]);
 return rows.sort((a,b)=>a[0]-b[0]);
}
function measured(data,view,y,at,expected){
 const v=data.views[view],p=project(v,[at,y,0]);
 const runs=intervals(data.detections[view].contours,p[1]);
 const r=runs.find(([a,b])=>p[0]>=a&&p[0]<=b);
 if(!r)return expected;
 const radius=(r[1]-r[0])/(2*v.scale);
 return radius>expected*.66&&radius<expected*1.23?mix(expected,radius,.77):expected;
}

// Triangles and attachment curves use the same parameterisation.
// Angles start at the wearer's right, positive towards the front.
function garment(out,name,layer,kind,table,fit,step=6,n=64){
 const top=table.at(-1)[0],bottom=table[0][0];
 const h=Math.ceil((top-bottom)/step),rows=[];
 for(let j=0;j<=h;j++){
  const y=mix(top,bottom,j/h);
  const row=section(table,y);
  rows.push(fit?fit(y,row):row);
 }
 const at=(a,y,extra=0)=>{
  const t=clamp((top-y)*h/(top-bottom),0,h),j=Math.min(h-1,Math.floor(t));
  const [x,z,w,d,power=1]=rows[j].map((v,k)=>mix(v,rows[j+1][k],t-j));
  const wave=kind==='hair'?1.4*sin(11*a+y*.08)+.9*cos(19*a-y*.053):
   kind==='boot'?.32*sin(4*a+y*.14):1.25*cos(a*5+y*.034)+1.14*sin(7*a-y*.012)
   +(kind==='cloth'?5.2*bell((y-477)/90)+5*bell((y-250)/83):3.9*bell((y-1110)/113))*sin(y*.13+2.2*cos(a*2));
  const pow=v=>Math.sign(v)*abs(v)**power;
  return [x+pow(cos(a))*(w+wave+extra),y,z+pow(sin(a))*(d+wave+extra)];
 };
 const m=grid(name,kind,layer,n,h,(u,v)=>at(tau*u,mix(top,bottom,v)));
 // Weld the periodic seam before computing normals.
 const index=i=>Math.floor(i/(n+1))*n+i%(n+1)%n;
 m.vertices=m.vertices.filter((_,i)=>i%(n+1)!==n);
 m.triangles=m.triangles.map(t=>t.map(index));
 m.segments=n;
 m.sections={top,bottom,rows};
 out.push(m);
 return at;
}
const addCord=(out,name,layer,fn,r=1.35,kind='thread',n=60)=>{
 out.push(cord(name,kind,layer,Array.from({length:n+1},(_,i)=>fn(i/n)),r));
};

export function wardrobe(data){
 const {body,joints,meta,role}=data;
 const out=[],female=meta.sex==='female',small=meta.sex==='child',marr=role==='marr',kade=role==='kade';
 const apron=['marr','mair','tobin'].includes(role);
 const rolled=apron&&role!=='mair';
 const torso=female?155:174;
 const joint=(s,key)=>joints[(s>0?'right':'left')+'-'+key].xyz;
 const line=(label,layer,at,h,r=1)=>addCord(out,label,layer,u=>at(u*tau,h,1),r);
 const tube=(name,layer,kind,table,fit)=>garment(out,name,layer,kind,table,fit);
 // Horizontal measurement bands of the body give a lower bound for
 // the garment. Keep arm, torso and opposite leg samples separate.
 const bins=new Map();
 for(const [i,p] of body.vertices.entries()){
  const key=Math.floor(p[1]/10);
  if(!bins.has(key))bins.set(key,[]);
  bins.get(key).push([...p,body.areas[i]]);
 }
 function clearance(y,row,region){
  let [x,z,w,d]=row;
  const k=Math.floor(y/10),need=region==='core'?6:5;
  for(let j=k-1;j<=k+1;j++)for(const [u,v,t,group] of bins.get(j)||[]){
   if(group!==region||abs(y-v)>10)continue;
   const a=abs(u-x)+need,b=abs(t-z)+need;
   w=Math.max(w,Math.min(a,row[2]*1.18));
   d=Math.max(d,Math.min(b,row[3]*1.22));
  }
  return [x,z,w,d,.89];
 }
 const coat=tube('Outer jacket','jacket','coat',[
  [role==='senet'||small?846:945,0,6,torso+12,124],[1020,0,5,torso,114],[1125,0,10,torso-6,113],
  [1260,0,9,torso+14,131],[1365,0,-6,torso+22,119],[1420,0,-16,torso+32,102],
  [1456,0,-17,142,89],[1482,0,-14,81,73],[1495,0,-9,52,65]],
 (y,r)=>{
  if(y<1390)r[2]=measured(data,'body-1',y,0,r[2]);
  if(y>976&&y<1400)r[3]=measured(data,'body-3',y,0,r[3]);
  return clearance(y,r,'core');
 });
 tube('Collar','shirt','cotton',[[1410,0,-3,100,94],[1464,0,-3,86,78],[1496,0,1,75,69]]);
 const band=out.at(-1);
 const open=apron||['kez','patient','father','daughter','senet'].includes(role);
 // A folded stand collar has a lowered opening at the throat.
 for(const p of band.vertices){
  const front=clamp(p[2]/64,0,1),t=clamp((p[1]-1410)/86,0,1);
  p[1]-=t*(open?35:17)*front*bell(p[0]/50);
 }
 const rim=band.vertices.slice(0,64);
 out.push(cord('Collar piping','thread','shirt',[...rim,rim[0]],1.2));
 out.push(grid('Folded collar lining','lining','shirt',64,5,(u,v)=>{
  const [x,y,z]=rim[Math.round(64*u)%64];
  return [x*(1-v*.17),y-30*v,z*(1-v*.18)];
 },true));
 for(const y of [952,960,1005])line('Waist seam '+y,'jacket',coat,y);
 for(const s of [-1,1]){
  addCord(out,'Front edge '+s,'jacket',t=>coat(PI/2+s*(.027+.45*t**9),mix(952,1466,t),2),1.9,'binding');
  for(const j of [1,-1])addCord(out,'Panel seam '+s+' '+j,'jacket',t=>coat(j*PI/2+s*(.79-.11*sin(PI*t)),mix(968,1420,t),1.5),1);
 }
 tube('Trouser seat','trousers','cloth',[[783,0,6,106,65],[816,0,10,180,113],[887,0,6,188,125],[961,0,9,177,123],[1008,0,4,163,121]]);
 if(apron){
  const bib=tube('Apron','band','denim',[[495,0,3,209,141],[704,0,3,201,142],[899,0,5,194,140],[967,0,7,187,137]]);
  for(const y of [505,923,950])line('Apron seam '+y,'band',bib,y);
 }
 for(const s of [1,-1]){
  const id=s>0?'Right ':'Left ',group=s>0?'r':'l';
  const [ax]=joint(s,'ankle'),[kx,,kz]=joint(s,'knee'),[hx]=joint(s,'hip');
  const ankle=s*clamp(abs(ax),108,160),knee=s*clamp(abs(kx),96,142),hip=s*clamp(abs(hx),78,105);
  const leg=tube(id+'trouser leg','trousers','cloth',[
   [125,ankle,-41,58,75],[212,ankle,-38,65,80],[325,mix(ankle,knee,.55),-33,69,84],
   [495,knee,clamp(kz,-36,11),68,84],[660,mix(knee,hip,.57),7,79,98],
   [799,hip,7,90,112],[870,hip*.91,3,89,111],[918,hip*.83,1,81,102]],
   (y,r)=>{
    if(y<718&&!apron)r[2]=measured(data,'body-1',y,r[0],r[2]);
    return clearance(y,r,group+'leg');
   });
  for(const y of [133,141])line(id+'hem '+y,'trousers',leg,y);
  addCord(out,id+'outseam','trousers',t=>leg(s>0?0:PI,mix(130,848,t),2),1.4,'thread',104);
  const boot=tube(id+'boot','boots','boot',[
    [0,ankle+s*12,9,53,139],[12,ankle+s*12,14,57,148],[23,ankle+s*12,14,57,149],
    [48,ankle+s*12,10,54,142],[66,ankle+s*9,-7,49,118],[98,ankle+s*4,-31,50,78],
    [146,ankle,-44,53,64],[179,ankle,-44,54,61]],(y,r)=>[...r,.68]);
  for(const y of [12,22,114,127])line(id+'boot rim '+y,'boots',boot,y,1.95);
  const [sx,sy,sz]=joint(s,'shoulder'),[ex,ey,ez]=joint(s,'elbow'),[wx,wy,wz]=joint(s,'wrist');
  const cuff=rolled?1040:wy+8;
  const sleeve=tube(id+'sleeve','jacket',rolled?'cotton':'coat',[
   [cuff,mix(wx,ex,(cuff-wy)/(ey-wy)),mix(wz,ez,(cuff-wy)/(ey-wy)),rolled?52:39,rolled?60:47],
   [cuff+29,mix(wx,ex,(cuff+29-wy)/(ey-wy)),mix(wz,ez,(cuff+29-wy)/(ey-wy)),rolled?55:41,rolled?62:50],
   [Math.max(ey,cuff+50),ex,ez,51,63],[mix(sy,ey,.43),mix(sx,ex,.6),mix(sz,ez,.63),57,75],
   [sy,sx+s*6,sz,60,77],[sy+31,sx,sz,46,62],[sy+48,sx*.92,sz,26,42],[sy+56,sx*.84,sz,2,2]],
   (y,r)=>clearance(y,r,group+'arm'));
  for(const y of [cuff+2,cuff+8,cuff+30])line(id+'cuff '+y,'jacket',sleeve,y,1.42);
  if(kade){
   const pad=tube(id+'ceramic plate','band','upper',[[1322,s*197,-17,54,84],[1389,s*183,-17,63,93],[1444,s*179,-17,52,73],[1462,s*162,-17,30,42],[1467,s*151,-17,4,8]]);
   line(id+'plate edge','band',pad,1326,2.4);
  }
  if(kade||role==='senet'||role==='tobin'){
   for(const f of [1,-1]){
    const at=(u,v)=>coat(f*PI/2+s*(1.26-.58*v+(u-.5)*.24),mix(1130,1444,v),5);
    out.push(grid(id+'webbing '+f,'bootTrim','band',8,72,at,s>0));
    for(const u of [.06,.94])addCord(out,id+'webbing seam '+f+' '+u,'band',t=>at(u,t),1.4);
   }
  }
 }
 if(role==='senet'||role==='fitter'||role==='guard'||role==='port-watch'){
  const y=role==='senet'?1081:1014;
  const belt=tube('Utility belt','band','bootTrim',[[y-21,0,5,182,132],[y,0,5,184,133],[y+21,0,5,182,132]]);
  for(const h of [y-17,y+17])line('Belt edge '+h,'band',belt,h);
  const pouch=tube(role==='senet'?'Field notebook case':'Utility case','band','boot',
   [[y-91,-131,112,36,18],[y-87,-131,112,42,25],[y+36,-131,112,41,24],[y+41,-131,112,37,19]],(h,r)=>[...r,.37]);
  line('Case binding','band',pouch,y-81);
  line('Case flap','band',pouch,y-2,2);
 }
 // Drape against plane cuts of the actual body triangles. Separate
 // a shoulder from the back so opposite sleeves cannot merge.
 for(const m of out){
  if(!m.sections||!['Outer jacket','Trouser seat','Right trouser leg','Left trouser leg','Left sleeve','Right sleeve','Right boot','Left boot'].includes(m.name))continue;
  const pattern={name:m.name};
  drape(m,pattern,body,5);
  for(let i=0;i<4;i++)soften(m);
  drape(m,pattern,body,3);
 }
 return out;
}
