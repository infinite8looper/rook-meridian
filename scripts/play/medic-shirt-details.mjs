import {grid,cord} from './tailor-coat.mjs';
import {panelEdges} from './cast-pattern.mjs';
import {rounded} from './medic-stance.mjs';
import {medicJacket,draper,splitJacket,yoke,dart,sideLine,hem} from './medic-shirt.mjs';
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
 const n=Math.ceil(distance.at(-1)/3.3),m=8,vertices=[],triangles=[];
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
export function medicShirt(){
 const shell=medicJacket(),parts=splitJacket(shell);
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
 // Her only emblem appears on the centre back below the yoke.
 const badge=(u,v,h=0)=>back((u-.5)*(54-3*abs(2*v-1)**7),1312+54*v,1.04+h+.27*sin(u*PI)*sin(v*PI));
 cloth('Back square','patch',16,19,badge,true);
 for(const [id,x,y,w,h] of [['stem',.399,.113,.211,.764],['west',.135,.389,.264,.222],['east',.61,.389,.262,.222]])
  cloth('Cross '+id,'cross',6,id==='stem'?16:5,(u,v)=>badge(x+w*u,y+h*v,.63),true);
 for(const k of [0,1]){
  seam('Badge vertical '+k,'burnt',17,v=>badge(k,v),1.39);
  seam('Badge fold '+k,'burnt',17,u=>badge(u,k),1.32);
 }
 const lip=(u,v,h=0)=>front(-136+98*u,1315+10.5*v+11.2*u+3.26*sin(PI*u),1.24+h);
 cloth('Left chest welt','burnt',41,6,lip);
 seam('Opening','shadow',39,u=>lip(u,.09,.71),1.88);
 seam('Orange piping','patch',39,u=>lip(u,.66,.8),3.45);
 seam('Welt topstitch','stitch',39,u=>lip(u,1.18),.83);
 for(const s of [0,1])seam('Pocket tack '+s,'burnt',8,v=>lip(s,v,1.33),1.53);

 // Front inset of the dark undershirt, exposed where the stand opens.
 const inset=(u,v,d=0)=>front((u-.5)*(20+43*v),1413+57*v,1.04+d);
 cloth('Throat inset','under',15,22,inset);
 for(const s of [0,1]){
  seam('Fold above slider '+s,'welt',27,v=>inset(s,v,.97),2.58);
  seam('Fold thread '+s,'stitch',27,v=>inset(s,v,2.94),.73);
 }
 const zip=(u,v,h=0)=>front((u-.5)*17.2+1.14*sin(9.7*v),980+433.4*v,1.82+h);
 cloth('Zipper facing','track',7,177,zip);
 for(const s of [-1,1]){
  seam('Zipper lip '+s,'welt',144,t=>zip(.5+.59*s,t),1.86);
  seam('Zipper stitch '+s,'stitch',144,t=>zip(.5+.88*s,t),.94);
  seam('Teeth '+s,'teeth',144,t=>zip(.5+.105*s,t,1.18),1.72);
 }
 cloth('Slider','slider',10,8,(u,v)=>zip(.5+(u-.5)*(.61+.146*v),.95+v*.041,-.12+3.91*sin(PI*u)));
 const loop=(u,v)=>zip(.49+(u-.5)*.484+.067*v,.981-.052*v,4.26+3.59*v);
 for(const t of [0,1]){
  seam('Pull bar '+t,'slider',8,u=>loop(u,t),1.87);
  seam('Pull rail '+t,'slider',11,v=>loop(t,v),1.49);
 }
 seam('Bottom stop','slider',7,t=>zip(.22+.57*t,.006,2.47),2.19);
 for(const s of [-1,1]){
  for(const [i,d] of [0,4.4].entries()){
   const sew=(name,n,fn)=>seam(name+' '+s+' '+i,i?'stitch':'welt',n,fn,i?.68:1.55);
   sew('Front dart',103,t=>front(s*(dart(1028+t*322)+d),1028+t*322,.97));
   sew('Back dart',108,t=>back(s*(dart(1028+t*342)+d),1028+t*342,.97));
   sew('Back yoke',59,t=>back(s*159*t,yoke(159*t,-1)+d,.83));
   sew('Shoulder yoke',54,t=>front(s*(43+119*t),yoke(43+119*t,1)+d,1.04));
   sew('Waist inset',89,t=>front(s*(sideLine(1027+t*265,46)-d),1027+t*265,.81));
   sew('Back cuff seam',122,t=>arm(s,938+424*t,-.93+.081*sin(t*6.2)+.017*d,1.07));
   sew('Forward sleeve seam',109,t=>arm(s,937+394*t,1.4+.102*sin(t*6.5)+.015*d,1.1));
   const crown=t=>149+13*t-6.8*sin(PI*t);
   for(const [name,at] of [['Front',front],['Back',back]]){
    sew(name+' cap',57,t=>at(s*(crown(t)+d),1263+t*143,1.06));
   }
   sew('Armhole',32,t=>shoulder(s*(161+d),-64+106*t,.92));
  }
  for(const v of [-.71,.71]){
   seam('Cuff stitching '+s+' '+v,'stitch',71,t=>arm(s,915+v*19,-2.79+5.59*t,.65),.71);
  }
  const pocket=(u,v,d=0)=>front(s*(117-11*v+11*u),1041+121*v+4*u,1.53+d);
  cloth('Waist pocket '+s,'olive',6,37,pocket,s<0);
  seam('Slit '+s,'shadow',33,t=>pocket(.64,t,1.1),1.76);
  seam('Slit border '+s,'olive',33,t=>pocket(.97,t,1.32),2.48);
  const snap=(u,v,h=0)=>arm(s,914+v*12,-.77+u*.357,.61+h);
  cloth('Cuff tab '+s,'rib',12,9,(u,v)=>snap((u-.5)*2,(v-.5)*1.62),s>0);
  const disc=(u,v)=>{
   const a=2*u-1,b=2*v-1;
   return snap(.46*a*Math.sqrt(1-.48*b*b),.416*b*Math.sqrt(1-.48*a*a),-.23+3.63*sin(PI*u)*sin(PI*v));
  };
  cloth('Snap '+s,'slider',8,8,disc,s>0);
 }
 for(const [i,m] of parts.slice(1,4).entries()){
  const [lower,upper]=panelEdges(m).sort((a,b)=>a[0][1]-b[0][1]);
  for(const [name,row] of [['bottom',lower],['rim',upper]]){
   add(binding(m.name+' '+name,i?'ribEdge':'welt',row,0,i?1.58:1.96));
  }
 }
 for(const s of [-1,1]){
  seam('Back centre '+s,'stitch',125,t=>back(2.61*s,1028+285*t,1.03),.94);
 }
 const waist=panelEdges(shell).find(r=>r.some(([x,y])=>abs(x)<40&&y<991));
 add(binding('Waist edge','welt',waist,0,1.97));
 for(const [name,at] of [['Front',front],['Back',back]]){
  for(const [j,d] of [41,46].entries()){
   seam(name+' band '+j,j?'welt':'stitch',129,t=>{
    const x=317*t-158.5;
    return at(x,hem(x,at(x,1019)[2])+d,1.11);
   },j?1.38:.81);
  }
 }
 return parts;
}
