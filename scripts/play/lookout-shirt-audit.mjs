import {panelEdges} from './cast-pattern.mjs';
import {crossings} from './cast-crossings.mjs';
import {project} from './reference-tailor.mjs';

const round=x=>+x.toFixed(3);
export function topology(mesh){
 const {triangles,vertices,name}=mesh,n=vertices.length;
 const fan=vertices.map(()=>new Map());
 let edges=0;
 for(const tri of triangles)for(let i=0;i<3;i++){
  const a=tri[i],b=tri[(i+1)%3],c=tri[(i+2)%3];
  if(a===b||fan[a].has(b))throw Error('Duplicate edge at '+name);
  fan[a].set(b,c);
  if(!fan[b].has(a))edges++;
 }
 const seen=new Set([0]);
 for(const i of seen){
  for(const [b,c] of fan[i]){seen.add(b);seen.add(c)}
  const links=fan[i],ends=new Set(links.values());
  const start=[...links.keys()].find(k=>!ends.has(k))??links.keys().next().value;
  const reached=new Set([start]);
  for(const j of reached)if(links.has(j))reached.add(links.get(j));
  if(reached.size!==new Set([...links.keys(),...ends]).size)throw Error('Pinch at '+name+' '+i);
 }
 if(seen.size!==n||!vertices.every(p=>p.every(Number.isFinite)))throw Error('Invalid panel '+name);
 const loops=panelEdges(mesh).map(row=>row.length),euler=n-edges+triangles.length;
 if(loops.length?euler!==2-loops.length:euler!==0&&euler!==2)throw Error('Check rim topology '+name);
 return {vertices:n,triangles:triangles.length,euler,loops};
}

export function contacts(skin,parts){
 // Weld only exact matches on the four panel cuts. Keep all trim
 // independent. Shared edge neighbours are excluded by crossings().
 const vertices=[],triangles=[],group=new Map(),seams=new Map();
 for(const [index,m] of [skin,...parts].entries()){
  const boundary=index>=1&&index<=4?new Set(panelEdges(m).flat()):null;
  const indices=m.vertices.map(p=>{
   if(boundary?.has(p)){
    const key=p.join(',');
    if(seams.has(key))return seams.get(key);
    seams.set(key,vertices.length);
   }
   return vertices.push(p)-1;
  });
  for(const t of m.triangles){
   const tri=t.map(i=>indices[i]);
   group.set(tri,index);triangles.push(tri);
  }
 }
 const counts={body:0,self:0,shell:0,stitching:0,hardware:0,overlay:0},details={};
 const scan=crossings({vertices,triangles},({lo,hi})=>lo[1]<1515&&hi[1]>835,
  (a,b)=>group.get(a.t)||group.get(b.t),(a,b)=>{
   const i=group.get(a.t),j=group.get(b.t),pair=[parts[i-1],parts[j-1]];
   const kind=!i||!j?'body':i===j?'self':maxShell(i,j)?'shell':
    pair.some(m=>['stud','teeth','ink','steel','nickel'].includes(m.kind))?'hardware':
    pair.some(m=>['stitch','darn','welt','edge','ribEdge'].includes(m.kind))?'stitching':'overlay';
   counts[kind]++;
   if(kind==='stitching')return;
   const key=pair.map(m=>m?.name??'body').sort().join(' / ');
   details[key]=(details[key]??0)+1;
  });
 return {triangles:scan.count,counts,details};
}
const maxShell=(i,j)=>i<=4&&j<=4;
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
const delta=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const clip=x=>Math.max(0,Math.min(1,x));
function offset(w,u,s,v,t){
 const a=w[0]+u[0]*s+v[0]*t,b=w[1]+u[1]*s+v[1]*t,c=w[2]+u[2]*s+v[2]*t;
 return a*a+b*b+c*c;
}
// The closest point on the opposing triangle can lie inside its face
// or on an edge. Strict intersections are counted independently above.
function faceGap(p,tri){
 const w=delta(tri[0],p),u=delta(tri[1],tri[0]),v=delta(tri[2],tri[0]);
 const uu=dot(u,u),vv=dot(v,v),uv=dot(u,v),wu=dot(w,u),wv=dot(w,v);
 const den=uu*vv-uv*uv;
 if(den<=1e-13)return Infinity;
 const s=(wv*uv-wu*vv)/den,t=(wu*uv-wv*uu)/den;
 return s>=0&&t>=0&&s+t<=1?offset(w,u,s,v,t):Infinity;
}
function edgeGap(a,b,c,d){
 const w=delta(a,c),u=delta(b,a),v=delta(c,d);
 const uu=dot(u,u),vv=dot(v,v),uv=dot(u,v),wu=dot(w,u),wv=dot(w,v);
 const den=uu*vv-uv*uv;
 let s=den>1e-13?clip((wv*uv-wu*vv)/den):0;
 const t=vv?clip(-(wv+uv*s)/vv):0;
 s=uu?clip(-(wu+uv*t)/uu):0;
 return offset(w,u,s,v,t);
}
export function panelGap(a,b){
 let best=Infinity;
 for(let i=0;i<3;i++){
  best=Math.min(best,faceGap(a[i],b),faceGap(b[i],a));
  for(let j=0;j<3;j++)best=Math.min(best,edgeGap(a[i],a[(i+1)%3],b[j],b[(j+1)%3]));
 }
 return Math.sqrt(best);
}

function bucket(points,pad,visit){
 const span=k=>points.map(p=>p[k]);
 const low=k=>Math.floor((Math.min(...span(k))-pad)/16),high=k=>Math.floor((Math.max(...span(k))+pad)/16);
 const a=high(0),b=high(1),c=high(2);
 for(let x=low(0);x<=a;x++)for(let y=low(1);y<=b;y++)for(let z=low(2);z<=c;z++)visit(x+256*y+65536*z);
}

// Search triangle pairs in padded spatial bins. Report capped lower
// bounds where no candidate falls within the initial ten millimetres.
function nearby(meshes){
 const bins=new Map();
 for(const m of meshes)for(const t of m.triangles){
  const pts=t.map(i=>m.vertices[i]);
  if(pts.every(p=>p[1]<823)||pts.every(p=>p[1]>1523))continue;
  const r={pts};
  bucket(pts,0,i=>{
   if(!bins.has(i))bins.set(i,[]);
   bins.get(i).push(r);
  });
 }
 return (pts,pad,visit)=>bucket(pts,pad,i=>{
  for(const r of bins.get(i)??[]){
   if(r.last===pts)continue;
   r.last=pts;visit(r.pts);
  }
 });
}
const projected=(p,[a,b])=>{
 const w=delta(p,a),u=delta(b,a);
 return offset(w,u,-clip(dot(w,u)/(dot(u,u)||1)),u,0);
};
function pointGap(p,t){
 return Math.sqrt(Math.min(faceGap(p,t),projected(p,[t[0],t[1]]),projected(p,[t[1],t[2]]),projected(p,[t[2],t[0]])));
}
export function gaps(skin,parts){
 const find=nearby([skin]),shell=nearby(parts.slice(0,4)),body={},attachments={};
 for(const [index,m] of parts.entries()){
  for(const t of m.triangles){
   const pts=t.map(i=>m.vertices[i]),[x,y]=pts[0];
   const region=y>1390?'collarAndYoke':Math.abs(x)>181&&y<956?x>0?'rightCuff':'leftCuff':y<980?'waist':'chestAndSleeves';
   const best=body[region]??={mm:10};
   find(pts,best.mm,q=>{
    const d=panelGap(pts,q);
    if(d<best.mm){best.mm=d;best.name=m.name;best.triangle=t}
   });
  }
  if(index<4)continue;
  const distances=m.vertices.map(p=>{
   let d=14;
   shell([p],d,q=>{d=Math.min(d,pointGap(p,q))});
   return d;
  });
  attachments[m.name]=[round(Math.min(...distances)),round(Math.max(...distances))];
 }
 for(const d of Object.values(body))d.mm=round(d.mm);
 return {body,attachments};
}

export function fasteners(parts,views){
 const marks=[
  ['body-1','Slider',[241,154]],['body-1','Shoulder snap',[297,142]],
  ['body-1','Pen 0',[277,195]],['body-1','Pen 1',[271,194]],
  ['body-4','Waist snap -1',[111,330]],['body-4','Waist snap 1',[218,330]],
  ['rear-1','Waist snap 1',[300,616]],['rear-2','Waist snap -1',[237,620]]
 ];
 return marks.map(([id,name,observed])=>{
  const v=parts.find(m=>m.name===name).vertices;
  const center=[0,1,2].map(j=>v.reduce((a,p)=>a+p[j],0)/v.length);
  const point=project(views[id],center);
  return {id,name,observed,point:point.map(round),error:round(Math.hypot(point[0]-observed[0],point[1]-observed[1]))};
 });
}

// Audit exact boundary matches separately from crossings. Joining the rib
// panels to the shell should restore one neck, two cuffs and the hem.
export function closedSeams(parts){
 const known=new Map(),vertices=[],triangles=[];
 for(const m of parts.slice(0,4)){
  const border=new Set(panelEdges(m).flat());
  const map=m.vertices.map(p=>{
   if(border.has(p)){
    const key=p.join(',');
    if(known.has(key))return known.get(key);
    known.set(key,vertices.length);
   }
   return vertices.push(p)-1;
  });
  for(const t of m.triangles)triangles.push(t.map(i=>map[i]));
 }
 const surface=topology({vertices,triangles,name:'Joined lookout jacket'});
 if(surface.loops.length!==4)throw Error('Check rib seams');
 return surface;
}
