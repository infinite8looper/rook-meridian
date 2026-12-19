// Coarse construction surfaces. Points and rest lengths use mm throughout.
// The front and profile observations refine the facial and clothing surfaces.
import {formHand} from './tailor-hands.mjs';
import {seatCuffs} from './tailor-arms.mjs';
import {sculptHead,shapeJacket,fastenJacket} from './tailor-features.mjs';
const distance=(a,b)=>Math.hypot(...a.map((v,j)=>v-b[j]));
const interpolate=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t);
const duplicate=p=>p.map(v=>v.slice());

function densify(rings,step=12){
 const rows=[];
 for(let i=1;i<rings.length;i++){
  const lo=rings[i-1],hi=rings[i];
  const count=Math.max(1,Math.ceil((lo.center[1]-hi.center[1])/step));
  for(let j=0;j<count;j++){
   const t=j/count;
   rows.push({center:interpolate(lo.center,hi.center,t),
    width:lo.width+(hi.width-lo.width)*t,depth:lo.depth+(hi.depth-lo.depth)*t,
    shear:(lo.shear||0)*(1-t)+(hi.shear||0)*t});
  }
 }
 return [...rows,rings.at(-1)];
}

// Distance constraints for fabric warp, weft, bias and two-row bending.
function settle(rest,links,pinned,project,steps,pull,gravity){
 const p=duplicate(rest),last=duplicate(rest);
 for(let n=0;n<steps;n++){
  for(let i=0;i<p.length;i++){
   if(pinned(i))continue;
   for(let c=0;c<3;c++){
    const v=p[i][c];
    p[i][c]+=.64*(v-last[i][c])+pull*(rest[i][c]-v)-(c===1?gravity:0);
    last[i][c]=v;
   }
  }
  for(let iter=0;iter<4;iter++){
   for(const [i,j,length,strength] of links){
    const a=p[i],b=p[j],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
    const count=+!pinned(i)+ +!pinned(j);
    if(!count)continue;
    const t=strength*(1-length/Math.max(1e-6,Math.hypot(x,y,z)))/count;
    if(!pinned(i)){a[0]+=x*t;a[1]+=y*t;a[2]+=z*t}
    if(!pinned(j)){b[0]-=x*t;b[1]-=y*t;b[2]-=z*t}
   }
   for(let i=0;i<p.length;i++)if(!pinned(i))project(i,p[i]);
  }
 }
 return p;
}

export function loft(piece,inner=false,data){
 const head=piece.name==='Head'&&data;
 const segments=piece.last?piece.rings[0].outline.length:head?80:32;
 const rows=piece.last?piece.rings:densify(piece.rings,head?2:12);
 if(head){
  const [x,y,z]=data.marks.find(m=>m.name==='Chin').xyz;
  if(y<rows.at(-1).center[1])rows.push({center:[x,y,z-8],width:16,depth:16});
 }
 const vertices=[],triangles=[],links=[],pins=new Set();
 const index=(j,k)=>j*segments+(k+segments)%segments;
 const offset=inner?piece.ease:0;
 const fabric=!inner&&['coat','cloth','lining'].includes(piece.kind);
 const link=(a,b,stiffness,slack=0)=>links.push([a,b,distance(vertices[a],vertices[b])*(1+slack),stiffness]);
 for(const [j,row] of rows.entries()){
  const [x,y,z]=row.center;
  for(let k=0;k<segments;k++){
   const angle=k*Math.PI*2/segments;
   const w=Math.max(4,row.width/2-offset),d=Math.max(4,row.depth/2-offset);
   const shear=row.shear||0;
   vertices.push(row.outline?row.outline[k]:[x+w*Math.cos(angle),y,z+d*(Math.sqrt(1-shear*shear)*Math.sin(angle)+shear*Math.cos(angle))]);
   if(!j||k===0||k===segments/2)pins.add(index(j,k));
  }
 }
 if(head)sculptHead(vertices,segments,data.profile);
 for(let j=0;j<rows.length;j++)for(let k=0;k<segments;k++){
  const a=index(j,k),b=index(j,k+1);
  if(fabric)link(a,b,.87,.002);
  if(j){
   const c=index(j-1,k),d=index(j-1,k+1);
   triangles.push([c,d,b],[c,b,a]);
   if(fabric){
    link(c,a,.88,.009);link(c,b,.26);link(d,a,.26);
    if(j>1)link(index(j-2,k),a,.13);
   }
  }
 }
 // Keep pinned seams at their marks, with a collision envelope inside
 // each section. This is a local rest fit, not body-wide self-collision.
 function project(i,p){
  const row=rows[Math.floor(i/segments)],u=p[0]-row.center[0],v=p[2]-row.center[2];
  const allowance=Math.max(0,piece.ease-2);
  const shear=row.shear||0;
  const a=u/Math.max(3,row.width/2-allowance),b=v/Math.max(3,row.depth/2-allowance);
  const r=Math.hypot(a,(b-shear*a)/Math.sqrt(1-shear*shear));
  if(r>0&&r<1){p[0]=row.center[0]+u/r;p[2]=row.center[2]+v/r}
 }
 const points=fabric?settle(vertices,links,i=>pins.has(i),project,14,.045,.48):vertices;
 if(piece.tilt)for(const [i,p] of points.entries()){
  const [x,,z]=rows[Math.floor(i/segments)].center;
  const tilt=piece.tilt[0]*(p[0]-x)+piece.tilt[1]*(p[2]-z);
  p[1]+=tilt;
  if(fabric)vertices[i][1]+=tilt;
 }
 return {name:piece.name,kind:inner?'proxy':piece.kind,vertices:points,triangles,segments,
  displacement:Math.max(...points.map((p,j)=>distance(p,vertices[j])))};
}

// Trace the measured crown in horizontal sections. Guide roots are
// pinned. Their free tips fall over the estimated cranial envelope.
function locks(hair,head){
 const guides=[];
 for(let k=0;k<48;k++){
  const az=2*Math.PI*k/48;
  const rest=[];
  const count=Math.round(8-2.8*Math.sin(az));
  for(let j=0;j<=count;j++){
   const t=j/count,v=t*(hair.rings.length-1)*(1-.38*Math.max(0,Math.sin(az)));
   const h=Math.min(hair.rings.length-2,Math.floor(v));
   const a=hair.rings[h],b=hair.rings[h+1],f=v-h;
   const [x,y,z]=interpolate(a.center,b.center,f);
   const theta=az+.11*Math.sin(.92*j+.42*k)+.18*t;
   rest.push([x+.5*(a.width+(b.width-a.width)*f)*Math.cos(theta),y,z+.5*(a.depth+(b.depth-a.depth)*f)*Math.sin(theta)]);
  }
  const links=[];
  for(let i=1;i<rest.length;i++){
   links.push([i-1,i,distance(rest[i-1],rest[i]),.95]);
   if(i>1)links.push([i-2,i,distance(rest[i-2],rest[i]),.38]);
  }
  const avoid=(i,p)=>{
   const band=head.rings.reduce((a,b)=>Math.abs(a.center[1]-p[1])<Math.abs(b.center[1]-p[1])?a:b);
   const [x,,z]=band.center;
   const r=Math.hypot((p[0]-x)/(band.width*.5+2),(p[2]-z)/(band.depth*.5+2));
   if(r<1&&r>.001){p[0]=x+(p[0]-x)/r;p[2]=z+(p[2]-z)/r}
  };
  guides.push(settle(rest,links,i=>i<2,avoid,18,.075,.7));
 }
 return guides;
}

export function construct(pieces,data){
 const meshes=[];
 for(const p of pieces){
  if(p.ease>0&&['coat','cloth','lining'].includes(p.kind))meshes.push(loft(p,true));
  const m=p.digits?formHand(p):loft(p,false,data);
  if(p.kind==='band'){
   const n=m.vertices.length/m.segments-1;
   m.strips=Array.from({length:n},(_,i)=>i===0||i===n-1?'edging':'band');
  }
  if(p.last)m.strips=p.rings.slice(1).map(r=>r.strip);
  meshes.push(m);
  if(data&&p.name==='Jacket'){
   shapeJacket(m,data.marks);
  }
 }
 if(data){
  const outer=name=>meshes.find(m=>m.name===name&&m.kind!=='proxy');
  meshes.push(...fastenJacket(outer('Jacket'),data,outer('Jacket hem')));
 }
 seatCuffs(meshes,pieces);
 const guides=locks(pieces.find(p=>p.kind==='hair'),pieces.find(p=>p.name==='Head'));
 return {meshes,guides};
}

export function obj({meshes,guides},precision=4){
 const lines=['# Rook Meridian construction surfaces, mm, Y up'];
 let start=1;
 const vertex=p=>lines.push('v '+p.map(x=>x.toFixed(precision)).join(' '));
 for(const m of meshes){
  lines.push('o '+m.kind+'_'+m.name.replaceAll(' ','_'));
  m.vertices.forEach(vertex);
  for(const tri of m.triangles)lines.push('f '+tri.map(i=>i+start).join(' '));
  start+=m.vertices.length;
 }
 lines.push('o Hair_guides');
 for(const path of guides){
  path.forEach(vertex);
  lines.push('l '+path.map((_,j)=>start+j).join(' '));
  start+=path.length;
 }
 return lines.join('\n')+'\n';
}
