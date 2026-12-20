// Visible fittings on 01 body-1, body-3/5 and the two rear obliques.
import {grid,cord} from './tailor-coat.mjs';
import {panelEdges} from './cast-pattern.mjs';
import {rounded} from './lookout-stance.mjs';
import {lookoutJacket,draper,splitJacket,waistRing} from './lookout-shirt.mjs';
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

export function lookoutShirt(){
 const shell=lookoutJacket(),parts=splitJacket(shell);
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
 const mount=(name,at,r)=>{
  // Turned lip and a raised, scuffed centre. The underside sits on its tab.
  const vertices=[],triangles=[],n=20;
  for(const [width,h] of [[.91,-.35],[1,1],[.89,2.2],[.71,2.2],[.57,1.81],[.4,2.34]]){
   const k=vertices.length;
   for(let i=0;i<n;i++){
    const t=2*PI*i/n;
    vertices.push(at(r*width*cos(t),r*width*sin(t),h));
    const a=k+i,b=k+(i+1)%n;
    if(k)triangles.push([a-n,b-n,b],[a-n,b,a]);
   }
  }
  const i=vertices.push(at(0,0,2.56))-1;
  for(let j=0;j<n;j++)triangles.push([i-n+j,i-n+(j+1)%n,i]);
  add({name,kind:'stud',layer,vertices,triangles});
 };
 const bound=(name,fn)=>{
  for(const [i,v] of [.055,.945].entries())seam(name+' binding '+i,'welt',36,t=>fn(t,v,.23),1.15);
  for(const [i,v] of [.14,.86].entries())seam(name+' topstitch '+i,'stitch',32,t=>fn(t,v,.66),.62);
 };
 // Front chest has two pen clips on her left. The hand pockets are
 // slanted in opposite directions. Each folded welt has an inset mouth.
 const pocket=(u,v,h=0)=>{
  const x=-92+(u-.5)*(75-19*max(0,1-v*7))-.8*sin(v*5);
  const y=1170+98*v+4*(u-.5);
  return front(x,y,1.4+h+3.9*sin(PI*u)*sin(PI*v));
 };
 cloth('Left chest pocket','pouch',20,24,pocket);
 for(const [i,t] of [.05,.95].entries()){
  seam('Pocket side '+i,'welt',32,v=>pocket(t,v,.6),1.12);
  seam('Pocket thread '+i,'stitch',32,v=>pocket(i?.91:.09,v,1),.71);
 }
 for(const [i,y] of [.04,.83,.96].entries())seam('Pocket seam '+i,'welt',24,t=>pocket(t,y,.65),1.18);
 seam('Pocket opening','shade',26,t=>pocket(t,.989,1.37),1.56);
 for(const [i,x] of [-91,-76].entries()){
  const top=i?1296:1292;
  seam('Pen '+i,i?'ink':'steel',16,t=>front(x+1.9*t,1265+t*(top-1265),5.9),3.41);
  seam('Nib clip '+i,'nickel',12,t=>front(x-1+1.9*t,mix(1249,top-3,t),8.9),1.71);
 }
 for(const s of [-1,1]){
  const cut=(u,v,h=0)=>front(s*(123-36*u+(v-.5)*24),1004+130*u+8*v,h+1.84+sin(PI*v)*2.21);
  cloth('Hand pocket '+s,'pouch',36,8,cut,s>0);
  bound('Hand pocket '+s,cut);
  seam('Hand pocket opening '+s,'shade',36,t=>cut(t,.78,.73),2.52);
  seam('Hand pocket lip '+s,'welt',36,t=>cut(t,.68,1.09),1.27);

  // The front stripe stops at the placket. The rear stripe is continuous.
  const tape=(u,v,h=0)=>{
   const x=s*(11+125*u);
   return front(x,1306+17.4*v-6.3*u*u,1.65+h);
  };
  cloth('Chest reflector '+s,'tape',38,4,tape,s<0);
  for(const v of [0,1])seam('Reflector edge '+s+' '+v,'edge',36,u=>tape(u,v),.96);

  // Trace the sleeve patch round the elbow. Its leading edge stops
  // short of the inside forearm. The rear edge carries visible repairs.
  const patch=(u,v,h=0)=>{
   const t=-1.32+2.59*u+(.06-.12*u)*cos(PI*2*v);
   const y=1072+128*v+9*sin(t)+5*cos(PI*2*u)*(v-.5);
   return arm(s,y,t,2.2+h);
  };
  cloth('Elbow shield '+s,'guard',36,31,patch,s>0);
  for(const [j,v] of [.01,.99].entries()){
   seam('Shield welt '+s+' '+j,'welt',40,u=>patch(u,v,.16),1.76);
   seam('Shield thread '+s+' '+j,'stitch',40,u=>patch(u,j?.955:.045,.45),.91);
   seam('Shield edge '+s+' '+j,'welt',40,u=>patch(v,u,.19),1.49);
  }
  for(let i=0;i<14;i++){
   const v=.065+.067*i;
   seam('Elbow darn '+s+' '+i,'darn',4,t=>patch(.085*t,v+.021*t*sin(i*19),.66),.95);
  }
  for(const [i,[y0,y1]] of [[928,1070],[1201,1398]].entries()){
   seam('Sleeve seam '+s+' '+i,'welt',41,t=>arm(s,mix(y0,y1,t),-.55+.04*cos(t*4),.8),1.47);
   seam('Sleeve thread '+s+' '+i,'stitch',41,t=>arm(s,mix(y0,y1,t),-.48+.04*cos(t*4),1.3),.89);
  }
  // Two rows of topstitch follow each set-in arm from below
  // the armpit, crossing each tape end and winding up to the yoke.
  for(const [pass,at] of [['Front',front],['Rear',back]]){
   const rise=(u,v)=>at(s*(141+18*u-15*sin(PI*u)+v),1212+((s<0&&pass==='Front')?182:199)*u,.98);
   seam(pass+' shoulder join '+s,'welt',62,t=>rise(t,0),1.84);
   seam(pass+' shoulder stitch '+s,'stitch',62,t=>rise(t,5),.79);
  }
  seam('Back dart '+s,'welt',79,t=>back(s*(101-12*sin(t*PI)),951+t*410,.7),1.19);
  seam('Back dart thread '+s,'stitch',75,t=>back(s*(106-12*sin(t*PI)),951+t*410,1),.72);
  const tab=(u,v,h=0)=>back(s*(116+50*u),925+28*v+2*u,3.31+h);
  cloth('Waist adjuster '+s,'flap',19,6,tab,s>0);
  bound('Waist adjuster '+s,tab);
  for(const u of [.01,.98])seam('Tab end '+s+' '+u,'welt',11,t=>tab(u,t,.81),1.36);
  mount('Waist snap '+s,(a,b,h)=>back(133*s-a,940+b,3.55+h),7.65);
  cloth('Strap keeper '+s,'flap',4,10,(u,v)=>tab(.65+.21*u,v,2.4),s>0);
 }
 const rearTape=(u,v)=>back((u-.5)*280,1322+19*v-13*(2*u-1)**2,1.7);
 cloth('Rear reflector','tape',74,5,rearTape,true);
 for(const v of [0,1])seam('Rear reflector edge '+v,'edge',74,u=>rearTape(u,v),1);
 for(const x of [-4.5,4.5])seam('Back spine '+x,'welt',125,t=>back(x,923+526*t,.87),1.48);

 // A rust patch below the right pocket and a small back repair.
 for(const [tag,drape,x,y,w,h] of [['Front',front,68,1022,39,43],['Rear',back,88,1150,38,46]]){
  const part=(u,v,d=0)=>drape(x+w*(u-.5),y+h*(v-.5),1.58+d);
  cloth(tag+' mend','mend',11,12,part,tag==='Rear');
  for(const side of [0,1])for(let i=0;i<6;i++){
   seam(tag+' darn '+side+' '+i,'darn',4,t=>part(side+(t-.5)*.21,(i+.5)/6+.031*t,.94),.89);
  }
 }

 // Single pale shoulder tab. The right shoulder has only a seam in 01.
 for(const s of [-1,1]){
  seam('Yoke '+s,'welt',28,t=>shoulder(s*(105+(s<0?23:58)*t),35-.8*sin(5*t),1),1.63);
  seam('Yoke thread '+s,'stitch',28,t=>shoulder(s*(105+(s<0?23:58)*t),40-.8*sin(5*t),1.4),.87);
 }
 const epaulette=(u,v,h=0)=>shoulder(-127-u*50,45-15*u+(v-.5)*(31-7*max(0,1-6*u)),3.18+h);
 cloth('Left shoulder tab','tab',16,8,epaulette);
 bound('Shoulder tab',epaulette);
 mount('Shoulder snap',(a,b,h)=>shoulder(-140-a,43+b,h+3.4),6.07);
 // The zip and its teeth follow the fall of the front, to the throat.
 const zip=(u,v,h=0)=>front(-3+17*(u-.5)+1.1*sin(v*11),922+467*v,1.52+h);
 cloth('Zipper tape','shade',6,126,zip);
 for(const s of [-1,1]){
  seam('Zipper seam '+s,'welt',141,t=>zip(.5+.45*s,t,.49),2.31);
  seam('Zipper thread '+s,'stitch',141,t=>zip(.5+.59*s,t,.43),.87);
  seam('Zipper teeth '+s,'teeth',141,t=>zip(.5+.107*s,t,1.27),1.41);
 }
 const bail=[[.28,.994],[.24,.951],[.33,.946],[.68,.946],[.76,.951],[.72,.994]];
 seam('Slider loop','nickel',bail.length-1,t=>zip(...bail[Math.round(t*5)],2.74),1.76);
 cloth('Slider','stud',6,6,(u,v)=>zip(.21+.58*u,.975+.025*v,2.71));
 // The knit panels share their cut boundary with the shell. Bind the
 // rims to give a turned edge at the throat, wrists and waistband.
 for(const m of parts.slice(0,4))for(const [j,row] of panelEdges(m).entries()){
  const bottom=m.kind==='flight'&&row[0][1]<950&&abs(row[0][0])<180;
  if(!bottom&&m.kind==='flight')continue;
  const name=m.name+' edge '+j;
  const offset=(d,kind,r)=>add(binding(name+' '+d,kind,row,d,r));
  offset(0,m.kind==='rib'?'ribEdge':'welt',m.name==='Rib neck'? .77:1.96);
  if(bottom)for(const [d,kind,r] of [[6,'stitch',.82],[33,'welt',1.62],[28,'stitch',.91]]){
   const seam=waistRing(row,d);
   add(binding(name+' '+d,kind,seam,0,r));
  }
 }
 return parts;
}
