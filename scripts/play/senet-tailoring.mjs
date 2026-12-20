import {senetSpan} from './senet-fit.mjs';
import {grid,cord} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {panelEdges,patternRow,trimPanel} from './cast-pattern.mjs';
import {senetShirt,cuffPoint,sleevePoint,senetHem} from './senet-shirt.mjs';
const {abs,PI,hypot,sin,cos,exp}=Math;
const bell=t=>exp(-t*t);
const mix=(a,b,t)=>a+(b-a)*t;
const between=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const minus=(a,b)=>a.map((x,i)=>x-b[i]);
const add=(p,q,t=1)=>p.map((x,i)=>x+t*q[i]);
const unit=p=>p.map(x=>x/hypot(...p));
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const sides=[[1,'Right'],[-1,'Left']];
const tau=2*PI;
// Weld the cut line of every closed strip, including the face of a
// fastener. Coplanar, separately indexed ends split the normal at the cut.
function shell(name,kind,w,h,fn,flip=false){
 const mesh=grid(name,kind,'shirt',w,h,fn,flip);
 if(kind!=='brass'&&!name.endsWith('cuff band'))return mesh;
 const vertices=[],triangles=[],index=[];
 for(const [i,p] of mesh.vertices.entries()){
  if(i%(w+1)===w)index.push(index[i-w]);
  else if(kind==='brass'&&i>h*(w+1))index.push(index[h*(w+1)]);
  else index.push(vertices.push(p)-1);
 }
 for(const face of mesh.triangles){
  const t=face.map(i=>index[i]);
  if(new Set(t).size===3)triangles.push(t);
 }
 return {...mesh,vertices,triangles};
}

function binding(name,kind,points,r){
 const mesh=cord(name,kind,'shirt',points,r);
 if(hypot(...minus(points[0],points.at(-1)))>.001)return mesh;
 // A transported frame can return rotated. Join to the closest
 // orientation on the first ring, sharing its actual vertices.
 const n=mesh.vertices.length/points.length,end=mesh.vertices.length-n;
 const cost=Array.from({length:n},(_,i)=>hypot(...minus(mesh.vertices[i],mesh.vertices[end])));
 const turn=cost.indexOf(Math.min(...cost));
 mesh.triangles=mesh.triangles.map(t=>t.map(i=>i<end?i:(i-end+turn)%n));
 mesh.vertices.length=end;
 return mesh;
}
function seam(name,kind,n,fn,r){
 return binding(name,kind,Array.from({length:n+1},(_,i)=>fn(i/n)),r);
}

// Dished brass snaps, attached to a backing ring. Each projection is
// evaluated on the panel with the button in place, including cuff tilt.
function snap(out,name,p,normal,size){
 const n=unit(normal),u=unit(cross([0,1,0],n)),v=cross(n,u);
 function at(theta,r,h){
  return add(add(add(p,n,h),u,size*r*cos(theta)),v,size*r*sin(theta));
 }
 const rows=[[.36,-1.6],[.84,-.7],[1,.45],[.98,1.32],[.83,1.79],[.76,1.58],
  [.67,.84],[.56,.69],[.4,.81],[.22,1.35],[0,1.38]];
 out.push(shell(name,'brass',28,rows.length-1,(a,b)=>{
  const [r,h]=rows[Math.round(b*(rows.length-1))];
  return at(tau*a,r,h);
 }));
 out.push(seam(name+' rim','rim',32,t=>at(tau*t,.89,1.7),.28));
}

function bindEdges(out,shirt){
 const edges=panelEdges(shirt);
 if(edges.length!==4)throw Error('Field shirt needs a neck, two wrists and hem');
 for(const ring of edges){
  const [x,y]=ring[0],neck=y>1300;
  const label=neck?'Open neck':abs(x)>188?(x>0?'Right':'Left')+' wrist':'Curved hem';
  const points=[ring[0]];
  for(const p of ring.slice(1))if(hypot(...minus(p,points.at(-1)))>.76)points.push(p);
  points.push(points[0]);
  out.push(binding(label+' binding','welt',points,neck?1.48:1.21));
 }
}

// Trace the open placket, with a small asymmetry at the fold. Fit the
// flapped pocket only to her left. There is no pocket under the right strap.
function fronts(out,front){
 const on=(x,y,h=0)=>{
  const z=front(x,y);
  if(!(z>0))throw Error('Front pattern outside shirt at '+[x,y]);
  return [x,y,z+h];
 };
 const opening=t=>mix(857,1357,t);
 const facing=(u,t,h=0)=>{
  const y=opening(t),x=28*(u-.5)+1.3*sin(.025*y)+1.08*sin(.041*y);
  return on(x,y,1.28+.66*sin(u*PI)+h);
 };
 out.push(shell('Folded placket','facing',10,161,facing));
 for(const [u,label] of [[.04,'Left'],[.96,'Right']]){
  out.push(seam(label+' placket fold','welt',160,t=>facing(u,t,.16),.87));
  out.push(seam(label+' placket stitch','thread',160,t=>facing(.15+.7*u,t,.55),.33));
 }
 for(const [i,y] of [1344,1272,1194,1116,1038,961,883].entries()){
  const t=(y-857)/500;
  const p=facing(.48,t);
  out.push(seam('Buttonhole '+i,'shadow',12,q=>facing(.49,t+(q-.5)*.031,.4),1));
  snap(out,'Front snap '+i,p,cross(minus(facing(.55,t),p),minus(facing(.48,t+.006),p)),6.15);
 }
 const panel=(u,v,extra=0)=>{
  const x=-108+77*u+1.32*sin(PI*v),point=15*(1-abs(2*u-1));
  const y=mix(1216-point,1320,v);
  const roll=sin(u*PI)**.71*sin(v*PI)**.62;
  return on(x,y,1.94+5.9*roll+extra);
 };
 const flap=(u,v,extra=0)=>{
  const x=-110+81*u,y=mix(1290-12*(1-abs(2*u-1)),1321,v);
  return on(x,y,3.2+(1-v)*(2.71+5.14*sin(u*PI))+.87*sin(PI*v)+extra);
 };
 out.push(shell('Notebook shirt pocket','pocket',36,38,panel));
 out.push(shell('Chest pocket flap','facing',36,12,flap));
 for(const [fn,label] of [[panel,'Pocket'],[flap,'Flap']]){
  out.push(seam(label+' piping','welt',48,t=>fn(t,0,.3),1.08));
  out.push(seam(label+' lower stitching','thread',48,t=>fn(t,.084,.45),.35));
  for(const [i,u] of [.018,.982].entries())
   out.push(seam(label+' side '+i,'welt',48,t=>fn(u,t,.39),.71));
 }
 out.push(seam('Flap hinge','thread',48,t=>flap(t,.96,.25),.56));
 snap(out,'Pocket snap',flap(.48,.38),[-.05,.08,1],5.3);
}

function cuffs(out){
 for(const [s,label] of sides){
  const band=(t,v,h=0)=>cuffPoint(s,t*tau,v,h+1.86+.93*sin(v*PI));
  out.push(shell(label+' cuff band','facing',64,14,band,s<0));
  for(const [i,v] of [.01,.99].entries()){
   out.push(seam(label+' cuff edge '+i,'welt',80,t=>band(t,v),1.18));
   out.push(seam(label+' cuff stitch '+i,'thread',80,t=>band(t,.075+.85*v,.63),.38));
  }
  out.push(seam(label+' cuff return','welt',20,v=>band(.14-.016*v,v,.34),.86));
  const a=.191,p=band(a,.51);
  snap(out,label+' cuff snap',p,[s*sin(a*tau),.08,cos(a*tau)],5.53);
 }
}

export function senetTailoring(){
 const shirt=senetShirt(),out=[shirt,insideHem(shirt)];
 const front=depthField(shirt);
 bindEdges(out,shirt);
 collar(out,shirt);
 fronts(out,front);
 cuffs(out);
 backSeams(out,shirt);
 sleeveSeams(out);
 return out.map(m=>({...m,vertices:m.vertices.map(senetSpan)}));
}

// Unroll the neck binding in two halves. The standing edge and the
// folded point take different paths round the back of Senet's neck.
// Columns give progress, then x/y/z at the roll and at the outside edge.
const collarPath=[
 [0,39,1436,62,87,1370,92],
 [.08,47,1452,56,91,1399,72],
 [.18,58,1467,43,93,1422,54],
 [.31,67,1477,22,91,1437,36],
 [.46,71,1480,-10,91,1445,9],
 [.62,65,1481,-41,84,1447,-48],
 [.76,49,1482,-61,66,1448,-77],
 [.9,22,1482,-69,32,1448,-87],
 [1,0,1482,-71,0,1448,-90]
];
function collar(out,shirt){
 const shoulder=depthField({vertices:shirt.vertices.map(([x,y,z])=>[x,z,y]),triangles:shirt.triangles},p=>p[2]>1330);
 const opening=panelEdges(shirt).find(r=>r[0][1]>1300);
 for(const [s,name] of sides){
  const samples=opening.filter(p=>p[0]*s>=0).map(([x,y,z])=>[Math.atan2(abs(x),z+16),x,y,z]).sort((a,b)=>a[0]-b[0]);
  const at=(a)=>{
   // Interpolate only between adjacent cut vertices.
   let j=1;
   while(j<samples.length-1&&samples[j][0]<a)j++;
   const lo=samples[j-1],hi=samples[j];
   return between(lo,hi,Math.min(1,Math.max(0,(a-lo[0])/(hi[0]-lo[0])))).slice(1);
  };
  const half=(u,v)=>{
   const row=patternRow(collarPath,u);
   const roll=[s*row[0],row[1],row[2]],hem=[s*row[3],row[4],row[5]];
   const a=patternRow([[0,.238],[.14,.543],[.32,.989],[.46,1.47],[.76,2.4],[1,PI]],u)[0];
   const start=at(a);
   const n=[s*sin(a),0,cos(a)];
   const ripple=sin(v*PI)*sin(8*u+1.5*v)*2.4;
   if(v<.5){
    const t=v*2;
    return add(between(start,roll,t),n,sin(t*PI)*1.92);
   }
   const t=(v-.5)*2;
   const p=between(roll,hem,t);
   p[1]+=sin(PI*t)*6;
   const q=add(p,n,2.2+(6+ripple)*sin(t*PI));
   // Rest the turned edge on the top of the worn shoulder. The point
   // at the front still hangs free of the sleeve seam.
   const floor=shoulder(q[0],q[2]);
   if(Number.isFinite(floor))q[1]=Math.max(q[1],floor+2.65);
   return q;
  };
  // Join the two faces across a rounded roll. A lining is visible through
  // the open front and beneath the turn at each collar point.
  function shellPoint(u,v){
   if(v<.47)return half(u,.5*v/.47);
   if(v>.53)return half(u,.5+.5*(v-.53)/.47);
   const p=between(half(u,.49999),half(u,.5),(v-.47)/.06);
   p[1]+=1.33*sin(PI*(v-.47)/.06);
   return p;
  }
  const face=shell(name+' folded collar','facing',68,36,shellPoint,s>0);
  const lining=shell(name+' collar lining','lining',68,36,(u,v)=>{
   const p=shellPoint(u,v),a=mix(.35,PI,u);
   const r=.87*cos(v*PI);
   return add(p,[s*sin(a)*r,-.73*sin(v*PI),cos(a)*r]);
  },s<0);
  out.push(face,lining);
  out.push(seam(name+' collar tip','welt',64,t=>shellPoint(0,t),.72));
  out.push(seam(name+' collar return','welt',82,u=>shellPoint(u,1),1.4));
  out.push(seam(name+' collar topstitch','thread',82,u=>shellPoint(u,.955),.53));
  out.push(seam(name+' collar point stitch','thread',40,t=>shellPoint(.018,.54+.41*t),.44));
 }
}

// The rear paintings expose a two-row yoke, a centre-back felled seam
// and the second small button above each cuff, behind the outside line.
function backSeams(out,shirt){
 const rear=depthField({vertices:shirt.vertices.map(([x,y,z])=>[x,y,-z]),triangles:shirt.triangles});
 const back=(x,y,h)=>{
  const z=rear(x,y);
  if(!Number.isFinite(z))throw Error('Back outside shirt');
  return [x,y,-z-h];
 };
 const centre=(u,v,h=0)=>{
  const y=851+522*v,x=(u-.5)*14+2*sin(.017*y)+1.36*sin(.032*y);
  return back(x,y,1.15+.7*sin(PI*u)+h);
 };
 out.push(shell('Felled back seam','facing',8,160,centre,true));
 for(const [i,u] of [.12,.88].entries())
  out.push(seam('Back stitch '+i,'thread',160,t=>centre(u,t,.38),.4));
 const yoke=(u,v,h=0)=>{
  const x=(u-.5)*275,y=1375-24*(x/138)**2+v*10;
  return back(x,y,1.44+h+.54*sin(PI*v));
 };
 out.push(shell('Shoulder yoke','facing',104,5,yoke,true));
 for(const [i,v] of [.13,.87].entries())
  out.push(seam('Yoke stitch '+i,'thread',105,t=>yoke(t,v,.51),.39));
 for(const s of [1,-1]){
  const depth=s<0?rear:depthField(shirt);
  for(const [i,lift] of [6.5,11].entries()){
   out.push(seam((s<0?'Back':'Front')+' hem stitch '+i,'thread',160,t=>{
    const x=332*(t-.5),y=senetHem(x,s*90)+lift;
    const z=depth(x,y);
    if(!Number.isFinite(z))throw Error('Unseated hem');
    return [x,y,s*(z+.66)];
   },.46));
  }
 }
}
function sleeveSeams(out){
 for(const [s,label] of sides){
  const tab=(u,v,h=0)=>{
   const y=907+102*v-9*abs(2*u-1)*v;
   return sleevePoint(s,2.34+.59*(u-.5)+.087*sin(v*3),y,2.1+.6*sin(PI*u)+h);
  };
  out.push(shell(label+' gauntlet strip','facing',12,54,tab,s<0));
  for(const [i,u] of [.12,.88].entries())
   out.push(seam(label+' gauntlet stitch '+i,'thread',60,t=>tab(u,t,.44),.41));
  out.push(seam(label+' gauntlet tip','welt',34,u=>tab(u,1,.17),.8));
  snap(out,label+' sleeve snap',tab(.5,.33),[s*.66,.2,-.72],4.58);
  for(const [i,theta] of [2.66,2.74].entries())
   out.push(seam(label+' sleeve join '+i,'welt',145,t=>{
    const y=mix(915,1391,t);
    return sleevePoint(s,theta+.22*sin(t*PI),y,1.27);
   },.74));
 }
}

// The raised side vents reveal the underside of the tail in a rear turn.
// Fold the material back inside the waist instead of leaving the piping
// silhouetted on its own. Keep the return separate from the sleeves.
function insideHem(shirt){
 const cut=trimPanel(shirt,(x,y)=>Math.min(991-y,188-abs(x)));
 // Above the side vent the inner forearm also crosses x=188. Keep the
 // connected panel that extends across the centre back.
 const touch=cut.vertices.map(()=>[]);
 for(const t of cut.triangles)for(const i of t)touch[i].push(...t);
 const first=cut.vertices.findIndex(([x])=>abs(x)<15);
 const connected=new Set([first]);
 for(const i of connected)for(const j of touch[i])connected.add(j);
 const index=new Map(),vertices=[];
 for(const i of connected){
  const [x,y,z]=cut.vertices[i],r=hypot(x,z);
  index.set(i,vertices.push([x-.85*x/r,y,z-.85*z/r])-1);
 }
 const triangles=cut.triangles.filter(t=>connected.has(t[0])).map(t=>t.map(i=>index.get(i)).reverse());
 return {name:'Inside shirttail',kind:'lining',layer:'shirt',vertices,triangles};
}
