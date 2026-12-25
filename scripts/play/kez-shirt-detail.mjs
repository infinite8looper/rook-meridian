import {grid,cord} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {patternRow,panelEdges} from './cast-pattern.mjs';
import {roundPart} from './kez-skin.mjs';
import {kezShirtShell,section,hem,cuff} from './kez-shirt.mjs';

const {sin,cos,PI,abs}=Math;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const path=(steps,at)=>Array.from({length:steps+1},(_,i)=>at(i/steps));
const smooth=(table,t)=>patternRow(table.map((p,i)=>[i,...p]),t*(table.length-1));

// Lift the centre of each disc and turn its rolled rim back toward
// the canvas. Orient the cuff studs along the sleeve rather than +Z.
function stud(name,p,angle,r){
 const c=cos(angle),s=sin(angle),vertices=[],triangles=[];
 const steps=16;
 for(const [size,depth] of [[1,0],[1,.18],[.91,.28],[.75,.23],[.53,.40],[.02,.65]]){
  for(let i=0;i<steps;i++){
   const a=i*2*PI/steps,u=r*size*cos(a),v=r*size*sin(a),w=depth*r;
   const k=vertices.push([p[0]+u*c+w*s,p[1]+v,p[2]-u*s+w*c])-1;
   const next=i===steps-1?k-i:k+1;
   if(k>=steps)triangles.push([k-steps,next-steps,k],[next-steps,next,k]);
  }
 }
 const top=vertices.length-steps;
 for(let i=1;i<steps-1;i++)triangles.push([top,top+i,top+i+1]);
 return {name,kind:'brass',layer:'shirt',vertices,triangles};
}

function collars(add,piping,shell,front){
 const rim=panelEdges(shell).find(r=>r.some(p=>p[1]>1400));
 // Continuous folded collar, centre back to the two pointed front
 // leaves. The lapel below turns in toward the first visible stud.
 const fold=[[0,1490,-76],[64,1489,-67],[89,1490,-20],[85,1484,44],
   [66,1452,80],[58,1417,94],[46,1395,110]];
 const lip=[[0,1443,-101],[80,1455,-97],[133,1471,-36],[139,1464,41],
   [119,1418,80],[107,1395,88],[117,1374,91]];
 for(const side of [1,-1]){
  const anchors=[[0,1465,-76],[80,1465,-69],[122,1465,-21],[107,1465,38],
   [68,1457,69],[46,1416,78],[31,1387,90]];
  const anchor=([x,y,z])=>{
   const score=([a,b,c])=>(side*x-a)**2+(y-b)**2+(z-c)**2;
   return rim.reduce((i,p,j)=>score(p)<score(rim[i])?j:i,0);
  };
  function join(tag,base,lip){
   const ids=base.map(anchor);
   const start=ids[0];
   const steps=ids.map(k=>(rim.length+side*(k-start))%rim.length);
   const edge=(t,u)=>{
    const i=Math.round(t*steps.at(-1));
    const n=steps.findIndex(k=>k>=i);
    const tau=n?((n-1)+(i-steps[n-1])/(steps[n]-steps[n-1]))/(steps.length-1):0;
    return mix(rim[(start+side*i+rim.length)%rim.length],lip(tau),u);
   };
   add(grid(tag+' '+side,'facing','shirt',steps.at(-1),5,edge,side>0));
   add(grid(tag+' facing '+side,'lining','shirt',steps.at(-1),5,(t,u)=>{
    const [x,y,z]=edge(t,u);
    return [x*.993,y-.9,z*.987];
   },side<0));
  }
  const collar=(t,u)=>{
   const a=smooth(fold,t),b=smooth(lip,t);
   const [x,y,z]=mix(a,b,u);
   return [side*(x+3*sin(PI*u)*sin(PI*t)),y+6*sin(PI*u),z-5*sin(PI*u)*cos(PI*t)];
  };
  join('Collar stand',anchors,t=>collar(t,0));
  add(grid('Folded collar '+side,'fold','shirt',60,12,collar,side<0));
  for(const t of [.80,.93])piping('Collar topstitch',path(70,u=>collar(u,t)),.61);
  piping('Turned collar edge',path(70,u=>collar(u,1)),1.65,'welt');
  piping('Collar point',path(24,u=>collar(1,u)),1.6,'welt');
  piping('Inner leaf edge',path(24,u=>collar(.62+.38*u,0)),1.1,'welt');
  // Back-facing underside and a narrow folded edge give the raised leaf
  // some thickness when viewed from the shoulder.
  add(grid('Collar underside '+side,'facing','shirt',60,8,(t,u)=>{
   const [x,y,z]=collar(t,u);
   return [x,y-2.7*u,z+1.8*u*cos(PI*t)];
  },side>0));
  // Fold the wide point back onto the shoulder and cover the raw edge
  // at the arm side. Each return follows the actual front of the shell.
  const support=(p,t)=>{
   const [x,y,z]=p,base=front(x,y);
   const depth=Number.isFinite(base)?base+1.1:z-11;
   return [x,y,z+t*(depth-z)];
  };
  add(grid('Leaf return '+side,'facing','shirt',32,6,
   (t,u)=>support(collar(.65+.35*t,1),u),side>0));
  add(grid('Leaf hem '+side,'facing','shirt',22,6,
   (t,u)=>support(collar(1,t),u),side<0));
  add(grid('Back collar hem '+side,'facing','shirt',25,3,(t,u)=>{
   const [x,y,z]=collar(t*.34,1);
   return [x*(1-.07*u),y-3*u,z+21*u];
  },side<0));
  const seam=[[3,1323,125],[26,1353,119],[51,1385,109],[60,1408,94],[62,1437,75]];
  const peak=[[16,1325,125],[55,1350,120],[76,1362,119],[71,1395,102],[73,1437,75]];
  const lapel=(t,u)=>{
   const [x,y,z]=mix(smooth(seam,t),smooth(peak,t),u);
   return [x*side-3,y,z+3*sin(u*PI)];
  };
  join('Front turn',[anchors.at(-1),[18,1360,101],[0,1326,114]],t=>lapel(.55*(1-t),0));
  add(grid('Revers '+side,'facing','shirt',28,7,lapel,side>0));
  add(grid('Revers facing '+side,'facing','shirt',28,4,
   (t,u)=>support(lapel(t,1),u),side>0));
  piping('Revers edge',path(32,t=>lapel(t,1)),1.3,'welt');
 }
}

// Trace cuff and hem bands on the same implicit sections used by the
// shell. Stop at the first exit to avoid jumping across to the sleeve.
function bandPoint(side,t,offset,lift){
 const dx=cos(2*PI*t),dz=sin(2*PI*t);
 const end=side?cuff:hem;
 const march=(y)=>{
  const x=side*245,z=side?23:0;
  const field=section(y);
  const origin=side?46:155;
  let a=origin-26,b=a+4;
  while(b<origin+54&&field(x+b*dx,z+b*dz)<0){a=b;b+=4}
  for(let j=0;j<9;j++){
   const r=(a+b)/2;
   if(field(x+r*dx,z+r*dz)<0)a=r;else b=r;
  }
  return [x+(b+lift)*dx,y,z+(b+lift)*dz];
 };
 let p=march((side?845:880)+offset);
 for(let i=0;i<2;i++)p=march(end(p[0],p[2])+offset);
 return p;
}

export function kezShirt(){
 const shell=kezShirtShell(),parts=[shell];
 const field=(map,test)=>depthField({vertices:shell.vertices.map(map),triangles:shell.triangles},test);
 const front=field(p=>p,p=>p[2]>0);
 const shoulder=field(([x,y,z])=>[x,z,y],p=>p[2]>1320);
 const back=field(([x,y,z])=>[x,y,-z],p=>p[2]>0);
 function add(m){parts.push(roundPart(m))}
 function piping(name,p,r=.8,kind='thread'){
  const part=cord(name,kind,'shirt',p,r);
  if(Math.hypot(...p.at(-1).map((x,i)=>x-p[0][i]))<.01){
   const stride=part.vertices.length/p.length;
   const final=part.vertices.splice(-stride);
   const distance=q=>Math.hypot(...q.map((x,k)=>x-final[0][k]));
   let shift=0;
   for(let j=1;j<stride;j++)if(distance(part.vertices[j])<distance(part.vertices[shift]))shift=j;
   const n=part.vertices.length;
   part.triangles=part.triangles.map(t=>t.map(i=>i<n?i:(i-n+shift)%stride));
  }
  add(part);
 }
 function face(x,y,h=0){return [x,y,front(x,y)+h]}
 function rear(x,y,h=0){return [x,y,-back(x,y)-h]}
 // Centre closure is slightly left of the visible seam. Five studs
 // at rows 205, 241, 278, 315 and 350 on the front cell.
 const edge=(u,t)=>{
  const y=892+433*t,x=(u-.5)*32-4.2-2*t;
  return face(x,y,2.75+.9*sin(u*PI));
 };
 add(grid('Closure','fold','shirt',7,86,edge));
 for(const x of [.04,.15,.92])piping('Closure seam',path(84,t=>edge(x,t)),.68);
 for(const [i,y] of [1257,1169,1078,988,902].entries()){
  const x=[-6.5,-6.7,-4.1,-1.5,-1.7][i];
  add(stud('Front snap '+(i+1),face(x,y,4.3),0,8.4));
 }
 const pocket=(u,t)=>{
  const x=-162+105*u+(1-t)*4;
  const y=1130+142*t+Math.max(0,1-t*5)*Math.max(0,abs(u-.5)*75-22)-5*(1-u);
  return face(x,y,4.5+4.3*sin(u*PI)*sin(t*PI)+2.5*Math.max(0,(t-.82)/.18));
 };
 add(grid('Left patch pocket','pocket','shirt',26,32,pocket));
 for(const t of [.865,1])piping('Pocket opening',path(28,u=>pocket(u,t)),1.1,'welt');
 for(const o of [.025,.081]){
  for(const x of [o,1-o])piping('Pocket side',path(36,t=>pocket(x,t)),.85);
  piping('Pocket base',path(26,u=>pocket(u,o)),.88);
 }
 const yoke=(t,u)=>{
  const x=(t-.5)*337,y=1361-22*(x/169)**2+u*13;
  return rear(x,y,2+.9*sin(u*PI));
 };
 add(grid('Rear yoke fold','fold','shirt',69,4,yoke,true));
 for(const k of [0,.42,.88])piping('Yoke seam',path(70,t=>yoke(t,k)),.73);
 for(const side of [1,-1]){
  const across=field(([x,y,z])=>[z,y,side*x],q=>q[2]>180);
  const arm=(t,u)=>{
   const y=887+t*455,z=-20-36*t-15*sin(PI*t)+11*u;
   return [side*(across(z,y)+2.3),y,z];
  };
  add(grid('Rear sleeve seam '+side,'fold','shirt',64,3,arm,side<0));
  for(const k of [.1,.87])piping('Sleeve stitching',path(64,t=>arm(t,k)),.76);
  const slit=[arm(0,.5),arm(.06,.5),arm(.15,.5),arm(.19,.5)];
  piping('Sleeve vent',slit,1.75,'facing');
  const ends=[];
  for(const k of [-1,1]){
   const seam=path(45,t=>{
    const x=side*(153+t*30-2*sin(PI*t)),y=1240+137*t;
    return (k>0?face:rear)(x,y,1.3);
   });
   ends.push(seam.at(-1));
   piping('Armscye',seam,1.5,'welt');
  }
  const join=(t,u)=>{
   const x=side*(183-18*sin(PI*t)+7*u);
   const z=ends[0][2]+2+t*(ends[1][2]-ends[0][2]-4);
   return [x,shoulder(x,z)+1.8,z];
  };
  add(grid('Shoulder seam '+side,'fold','shirt',55,3,join,side<0));
  for(const u of [0,.92])piping('Shoulder topstitch',path(60,t=>join(t,u)),.93);

 }
 for(const side of [0,1,-1]){
  const width=side?43:39,steps=side?65:170;
  const band=(t,u)=>bandPoint(side,t,1+u*width,2.35+.6*cos(u*4*PI));
  add(grid(side?'Cuff '+side:'Waistband','band','shirt',steps,9,band,true));
  for(const u of [.09,.77,.9])piping('Band topstitch',path(steps,t=>band(t,u)),.78);
  if(side){
   const t=side===1?.928:.572,p=band(t,.47);
   add(stud('Cuff snap '+side,p,PI/2-2*PI*t,6.6));
  }else for(const t of [.575,.925])add(stud('Back tab',band(t,.43),PI/2-2*PI*t,5.4));
 }
 // Dark inner facing is visible in the shallow V between the two turns.
 const lining=(u,t)=>{
  const q=2*u-1,y=1326+t*(38+78*abs(q)**1.48);
  const x=-3+q*(5+t*62);
  return [x,y,113-32*t+6*t*(1-q*q)];
 };
 add(grid('Inner facing','lining','shirt',36,12,lining));
 piping('Facing edge',path(36,u=>lining(u,1)),1.6,'facing');
 // Turn the front facing inward behind the notch to hide the opposite
 // shoulder when looking diagonally across the opening.
 add(grid('Neck lining','lining','shirt',48,16,(u,t)=>{
  const q=2*u-1;
  return [95*q,1347+(15+88*abs(q)**1.3)*t,86-21*q*q+12*(1-t)];
 }));
 for(const side of [-1,1]){
  // Trace the inner turn over the measured neck. Taper at the back
  // where the shoulder falls away, then continue along the same edge.
  const sideEdge=u=>39-29*u+5*sin(PI*u);
  const neck=(t,u)=>{
   const x=61*t;
   const y=1342+18*t+u*(20+53*t+41*Math.min(1,t/.47));
   const v=Math.max(0,(y-1409)/65);
   const center=47.7+Math.max(0,1408-y)*.56+Math.max(0,y-1425)*.22;
   const far=52-29*t*t+14*(1-v)+3.4*sin(PI*t)+Math.max(0,1409-y)*.87;
   const curve=center+(far-center)*Math.max(0,Math.min(1,(t-.38)/.35));
   return [side*x,y,curve+t**9*(sideEdge(v)-(37-14*v))];
  };
  add(grid('Neck turn '+side,'lining','shirt',20,16,neck,side<0));
  add(grid('Lining fold '+side,'lining','shirt',16,20,(t,u)=>{
   const y=1360+u*(114-18*t*t)-5*t*(1-u);
   const v=Math.max(0,(y-1409)/65);
   return [side*(61+20*t),y,(sideEdge(v)+Math.max(0,1409-y)*.87)*(1-t)+76*t];
  },side<0));
 }
 collars(add,piping,shell,front);
 return parts;
}
