import {grid,cord} from './tailor-coat.mjs';
import {panelEdges} from './cast-pattern.mjs';
import {rounded} from './orderly-stance.mjs';
import {orderlyJacket,draper,splitJacket,yoke,dart,sideLine,hem} from './orderly-shirt.mjs';
const {sin,cos,PI,abs,max,min}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const path=(n,at)=>Array.from({length:n+1},(_,i)=>at(i/n));
const layer='jacket';

// A continuous tube with a periodic frame. Sampling by arc length
// avoids twisting around almost coincident points on a clipped edge.
function binding(name,kind,row,d,r){
 const distance=[0];
 for(const [i,p] of row.entries()){
  const q=row[(i+1)%row.length];
  distance.push(distance[i]+Math.hypot(...q.map((x,k)=>x-p[k])));
 }
 const n=Math.ceil(distance.at(-1)/3.6),m=8,vertices=[],triangles=[];
 const ring=Array.from({length:n},(_,i)=>{
  const x=distance.at(-1)*i/n,j=distance.findIndex(y=>y>x)-1;
  return row[j].map((v,k)=>mix(v,row[(j+1)%row.length][k],(x-distance[j])/(distance[j+1]-distance[j])));
 });
 for(const [i,p] of ring.entries()){
  const q=ring[(i+n-1)%n],b=ring[(i+1)%n];
  const [x,y,z]=b.map((a,k)=>a-q[k]),h=Math.hypot(x,z),l=Math.hypot(x,y,z);
  const u=[z/h,0,-x/h],v=[-x*y/(l*h),h/l,-z*y/(l*h)];
  for(let j=0;j<m;j++){
   const t=2*PI*j/m;
   vertices.push(p.map((a,k)=>a+(k===1?d:0)+r*(u[k]*cos(t)+v[k]*sin(t))));
   const a=i*m+j,b=i*m+(j+1)%m,c=(a+m)%(n*m),e=(b+m)%(n*m);
   triangles.push([a,b,e],[a,e,c]);
  }
 }
 return {name,kind,layer,vertices,triangles};
}
export function orderlyShirt(){
 const shell=orderlyJacket(),parts=splitJacket(shell);
 const {front,back,arm,shoulder}=draper(shell);
 const add=m=>parts.push(rounded(m));
 const cloth=(name,kind,w,h,at,flip)=>add(grid(name,kind,layer,w,h,at,flip));
 const seam=(name,kind,n,at,r)=>{
  const points=path(n,at),m=cord(name,kind,layer,points,r);
  // Cap both open ends so the back face of the tube cannot show in
  // profile. The two centre points stay on the sampled seam line.
  for(const j of [0,n]){
   const c=m.vertices.push(points[j])-1;
   for(let i=0;i<7;i++){
    const a=7*j+i,b=7*j+(i+1)%7;
    m.triangles.push(j?[a,b,c]:[b,a,c]);
   }
  }
  add(m);
 };
 // Both emblems use a faded orange cloth square and separate ivory
 // cross. Only the front one is offset, on his right.
 for(const [name,at,x,y,w,h] of [['Chest',front,76,1354,54,52],['Back',back,1,1361,55,55]]){
  const patch=(u,v,d=0)=>at(x+(u-.5)*(w-2*abs(2*v-1)**9),y+(v-.5)*h,d+.85+.33*sin(u*PI)*sin(v*PI));
  const cross=(suffix,l,b,r,t)=>cloth(name+' cross '+suffix,'cross',8,8,(u,v)=>patch(mix(l,r,u),mix(b,t,v),.49),at===back);
  cloth(name+' square','patch',18,18,patch,at===back);
  cross('centre',.391,.138,.609,.862);
  cross('left',.14,.39,.391,.61);
  cross('right',.609,.39,.86,.61);
  for(const t of [0,1]){
   seam(name+' hem '+t,'burnt',19,u=>patch(u,t,.09),1.28);
   seam(name+' border '+t,'burnt',19,v=>patch(t,v,.09),1.28);
  }
 }
 const slit=(u,v)=>front(-142+101*u,1324+9*v+7.6*u+1.8*sin(u*PI),1.55);
 cloth('Left chest welt','burnt',32,4,slit);
 seam('Chest pocket opening','track',38,u=>slit(u,.2),1.45);
 seam('Orange pocket lip','patch',38,u=>slit(u,.8),3.74);
 seam('Pocket top thread','stitch',38,u=>slit(u,1.24),.74);

 // Front tape, two interlocking rows of teeth and the hanging pull.
 // The last few millimetres of the pull at the hem hang free.
 const zip=(u,v,d=0)=>front((u-.5)*16+1.42*sin(v*8),969+518*v,1.34+d);
 cloth('Centre zipper','track',6,158,zip);
 for(const s of [-1,1]){
  seam('Zipper roll '+s,'welt',133,v=>zip(.5+s*.57,v,.26),1.66);
  seam('Zipper thread '+s,'stitch',133,v=>zip(.5+s*.87,v,.16),.81);
  seam('Interlock '+s,'teeth',153,v=>zip(.5+s*.108,v,1.04),1.74);
 }
 cloth('Slider','slider',9,10,(u,v)=>front((u-.5)*(13.5-3.4*v),1455+17*v,3+3.9*sin(PI*u)));
 for(const [name,y] of [['Pull',1462],['Stop',973]]){
  const p=front(0,y);
  const at=(u,v)=>[(u-.5)*9+1.38*v,y-26*v,p[2]+4.33+(name==='Pull'?14:3)*v];
  for(const [pass,i] of [[0,0],[1,1]]){
   seam(name+' side '+i,'slider',10,t=>at(pass,t),1.56);
   seam(name+' corner '+i,'slider',4,t=>at(t,pass),1.83);
  }
 }
 // Set-in shoulder caps, olive side gussets, twin back darts and
 // vertical inset hand pockets run in the same rest frame as the shell.
 for(const s of [-1,1]){
  for(const [i,offset] of [0,5].entries()){
   const kind=i?'stitch':'welt',r=i?.87:1.84;
   const sew=(name,n,at)=>seam(name+' '+s+' '+i,kind,n,at,r);
   sew('Back princess seam',108,t=>back(s*(dart(1004+396*t)+offset),1004+396*t,.92));
   sew('Back yoke',54,t=>back(s*172*t,yoke(172*t,-1)+offset,.91));
   sew('Front yoke',46,t=>front(s*(40+134*t),yoke(40+134*t,1)+offset,.92));
   sew('Side gusset',77,t=>front(s*(sideLine(1004+289*t,1)-offset),1004+289*t,.89));
   const sleeve=t=>-1.26+.16*sin(t*4.57)+.14*t;
   sew('Sleeve outseam',127,t=>arm(s,948+452*t,sleeve(t)+offset*.017,.94));
   sew('Sleeve inseam',99,t=>arm(s,953+412*t,1.77-.09*t+offset*.015,.91));
   const cap=t=>156+29*t-10*sin(PI*t);
   for(const [name,at] of [['Front',front],['Back',back]]){
    sew(name+' sleeve cap',62,t=>at(s*(cap(t)+offset),1251+178*t,.89));
   }
   sew('Shoulder cap',36,t=>shoulder(s*(184+offset),-59+87*t,.82));
  }
  const pocket=(u,v,d=0)=>front(s*(140-12*v+8*u),1030+140*v+2*u,1.32+d);
  cloth('Side slit '+s,'olive',4,46,pocket,s<0);
  seam('Side pocket opening '+s,'shadow',44,v=>pocket(.97,v),1.79);
  seam('Side pocket lip '+s,'olive',44,v=>pocket(.56,v,1.17),2.76);
 }

 // The band pulls in below the last diagonal wrinkle. Keep its ribs
 // in the main cloth, add real rounded piping at each folded edge.
 for(const [i,m] of parts.slice(1,4).entries()){
  const [lower,upper]=panelEdges(m).sort((a,b)=>a[0][1]-b[0][1]);
  for(const [label,row] of [['low',lower],['high',upper]]){
   add(binding(m.name+' '+label,i?'ribEdge':'welt',row,0,i?1.46:2.18));
  }
 }
 const waist=panelEdges(shell).find(r=>r.some(([x,y])=>abs(x)<42&&y<984));
 add(binding('Waist edge','welt',waist,0,1.73));
 for(const [name,at] of [['Chest',front],['Rear',back]]){
  for(const [j,d] of [37,42].entries()){
   seam(name+' belt '+j,j?'welt':'stitch',121,t=>{
    const x=330*t-165;
    return at(x,hem(x,at(x,994)[2])+d,.8);
   },j?1.47:.89);
  }
 }
 return parts;
}
