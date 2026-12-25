import {crossings} from './cast-crossings.mjs';
import {panelEdges} from './cast-pattern.mjs';
import {project} from './reference-tailor.mjs';
import {studs} from './patient-shirt.mjs';
const round=x=>+x.toFixed(3);

export function garmentTopology(m){
 const n=m.vertices.length;
 const edges=new Map(),links=m.vertices.map(()=>new Map());
 for(const tri of m.triangles)for(let k=0;k<3;k++){
  const a=tri[k],b=tri[(k+1)%3],c=tri[(k+2)%3];
  if(a===b||links[a].has(b))throw Error('Repeated edge '+m.name);
  const id=Math.min(a,b)*n+Math.max(a,b);
  edges.set(id,(edges.get(id)??0)+1);
  links[a].set(b,c);
 }
 const seen=new Set([0]);
 for(const i of seen)for(const [b,c] of links[i]){seen.add(b);seen.add(c)}
 if(seen.size!==n)throw Error('Detached panel '+m.name);
 // At an interior vertex, all faces belong to a cycle. A boundary
 // vertex has a single open fan. Either case rules out pinched joins.
 for(const [i,ring] of links.entries()){
  const ends=new Set(ring.values());
  const start=[...ring.keys()].find(j=>!ends.has(j))??ring.keys().next().value;
  const fan=new Set([start]);
  for(const j of fan)if(ring.has(j))fan.add(ring.get(j));
  for(const [j,k] of ring)if(!fan.has(j)||!fan.has(k))throw Error('Pinch at '+m.name+' '+i);
 }
 const loops=panelEdges(m).map(a=>a.length);
 const euler=n-edges.size+m.triangles.length;
 if(euler!==2-loops.length)throw Error('Check openings '+m.name);
 return {vertices:n,triangles:m.triangles.length,euler,loops};
}

export function garmentContacts(skin,parts){
 const vertices=[],triangles=[],group=[];
 for(const [j,m] of [skin,...parts].entries()){
  const base=vertices.length;
  for(const p of m.vertices){vertices.push(p);group.push(j-1)}
  for(const t of m.triangles)triangles.push(t.map(i=>i+base));
 }
 const counts={body:0,self:0,fastening:0,stitch:0,cloth:0};
 const clothPairs={},buttons={};
 const test=crossings({vertices,triangles},({hi,lo})=>hi[1]>778&&lo[1]<1520,
  (a,b)=>group[a.t[0]]>=0||group[b.t[0]]>=0,(a,b)=>{
   const one=group[a.t[0]],two=group[b.t[0]];
   if(one<0||two<0){counts.body++;return}
   if(one===two){counts.self++;return}
   const [p,q]=[parts[one],parts[two]];
   const metal=[p,q].find(m=>m.kind==='brass'||m.kind==='horn');
   if(metal){
    counts.fastening++;
    buttons[metal.name]=(buttons[metal.name]??0)+1;
   }else if([p,q].some(m=>['welt','thread','hole'].includes(m.kind)))counts.stitch++;
   else{
    counts.cloth++;
    const key=[p.name,q.name].sort().join(' / ');
    clothPairs[key]=(clothPairs[key]??0)+1;
   }
  });
 return {tested:test.count,counts,clothPairs,buttons};
}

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
export function garmentClearance(skin,parts){
 const buckets=new Map(),summary={};
 for(const t of skin.triangles){
  const pts=t.map(i=>skin.vertices[i]);
  if(pts.every(p=>p[1]<767)||pts.every(p=>p[1]>1530))continue;
  const record={pts};
  bucket(pts,0,key=>{
   if(!buckets.has(key))buckets.set(key,[]);
   buckets.get(key).push(record);
  });
 }
 for(const m of parts)for(const tri of m.triangles){
  const pts=tri.map(i=>m.vertices[i]);
  const [x,y]=pts[0];
  const region=m.layer==='shirt'?'shirt':y>1320?'neckAndShoulders':
   y<895&&Math.abs(x)>175?x>0?'rightCuff':'leftCuff':'torsoAndArms';
  const row=summary[region]??={mm:10};
  bucket(pts,row.mm,key=>{
   for(const r of buckets.get(key)??[]){
    if(r.last===tri)continue;
    r.last=tri;
    const dist=panelGap(pts,r.pts);
    if(dist<row.mm){row.mm=dist;row.part=m.name;row.triangle=tri}
   }
  });
 }
 for(const row of Object.values(summary)){
  row.capped=row.mm===10;
  row.mm=round(row.mm);
 }
 return summary;
}
export function frontButtons(v,parts){
 return parts.filter(p=>p.name.startsWith('Coat fastener')).map((m,i)=>{
  const cap=m.vertices.slice(-20);
  const centre=[0,1,2].map(j=>cap.reduce((n,p)=>n+p[j],0)/cap.length);
  const point=project(v,centre),observed=studs[i];
  return {observed,point:point.map(round),error:round(Math.hypot(point[0]-observed[0],point[1]-observed[1]))};
 });
}
