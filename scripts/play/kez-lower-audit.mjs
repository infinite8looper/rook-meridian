import {crossings} from './cast-crossings.mjs';
import {panelEdges} from './cast-pattern.mjs';
import {distanceSquared} from './kez-shirt-audit.mjs';
import {intervals} from './cast-wardrobe.mjs';

const r=x=>+x.toFixed(3);
export function shellCheck(mesh){
 const {vertices,triangles}=mesh;
 const loops=panelEdges(mesh).map(ring=>ring.length);
 const links=vertices.map(()=>new Map());
 for(const t of triangles)for(const [i,v] of t.entries())links[v].set(t[(i+1)%3],t[(i+2)%3]);
 const seen=new Set([0]);
 for(const i of seen)for(const [j,k] of links[i]){seen.add(j);seen.add(k)}
 let split=0;
 for(const fan of links){
  const start=new Set(fan.values());
  let at=[...fan.keys()].find(i=>!start.has(i))??fan.keys().next().value;
  while(fan.has(at)){
   const next=fan.get(at);
   fan.delete(at);
   at=next;
  }
  if(fan.size)split++;
 }
 const edges=(3*triangles.length+loops.reduce((a,b)=>a+b,0))/2;
 return {name:mesh.name,loops,euler:vertices.length-edges+triangles.length,
  split,connected:seen.size===vertices.length};
}

// Inspect all edge pairs and perpendicular feet for candidate triangles
// from the opposite material. A capped distance is a lower bound.
function gaps({blue,hem,lower}){
 const limit=7,cells=new Map(),result={};
 const cell=x=>Math.floor(x/12);
 const bounds=t=>[0,1,2].map(k=>[Math.min(t[0][k],t[1][k],t[2][k]),Math.max(t[0][k],t[1][k],t[2][k])]);
 function visit([[a,b],[c,d],[e,f]],g,fn){
  for(let i=cell(a-g);i<=cell(b+g);i++)for(let j=cell(c-g);j<=cell(d+g);j++)
   for(let k=cell(e-g);k<=cell(f+g);k++)fn(i+256*(j+256*k));
 }
 function put(m,kind,cut){
  for(const t of m.triangles){
   const p=t.map(i=>m.vertices[i]);
   const box=bounds(p);
   if(box[1][0]>cut)continue;
   const item={p,box,kind,seen:0};
   visit(box,0,k=>{if(!cells.has(k))cells.set(k,[]);cells.get(k).push(item)});
  }
 }
 put(blue[0],'body',932);
 put(blue[1],'hands',932);
 for(const m of hem)put(m,'shirt',932);
 for(const m of lower)if(m.layer==='boots')put(m,'boots',180);
 let index=0;
 for(const [id,m] of lower.entries())for(const t of m.triangles){
  const p=t.map(i=>m.vertices[i]);
  const box=bounds(p),boot=m.layer==='boots',side=p[0][0]>0?'Right':'Left';
  const y=p[0][1],z=p[0][2];
  index++;
  visit(box,limit,key=>{
   for(const a of cells.get(key)||[]){
    if(a.seen===index||boot&&a.kind==='boots')continue;
    a.seen=index;
    const zone=a.kind==='hands'?'hand'+side:a.kind==='boots'?'hemToBoot'+side:
     a.kind==='shirt'?'waistToJacket':boot?
      (z<-52?'heel':z>55?'toe':'instep')+side:
      y>828?'waist':y>537?'seatAndThigh':y>357?'knee':y>192?'calf':'ankle'+side;
    const rec=result[zone]??={d2:limit*limit};
    let min=0;
    for(let k=0;k<3;k++)min+=Math.max(0,box[k][0]-a.box[k][1],a.box[k][0]-box[k][1])**2;
    if(min>=rec.d2)continue;
    const d2=distanceSquared(p,a.p);
    if(d2<rec.d2)Object.assign(rec,{d2,id,name:m.name,point:p[0].map(r)});
   }
  });
 }
 for(const rec of Object.values(result)){
  rec.mm=r(Math.sqrt(rec.d2));
  rec.capped=rec.d2===limit*limit;
  delete rec.d2;
 }
 return result;
}

export function auditLower(s){
 const {lower,blue,hem}=s;
 const vertices=[],triangles=[],parts=[],n=lower.length;
 for(const [index,m] of [...lower,...blue,...hem].entries()){
  const base=vertices.length;
  for(const p of m.vertices){vertices.push(p);parts.push(index)}
  for(const tri of m.triangles)if(tri.some(i=>m.vertices[i][1]<=932))triangles.push(tri.map(i=>base+i));
 }
 const counts={skin:0,hands:0,jacket:0,ankle:0,self:0,trouserJoins:0,bootJoins:0};
 const attached=new Set();
 const check=crossings({vertices,triangles},()=>true,(a,b)=>Math.min(parts[a.t[0]],parts[b.t[0]])<n,
  (a,b)=>{
   const i=Math.min(parts[a.t[0]],parts[b.t[0]]),j=Math.max(parts[a.t[0]],parts[b.t[0]]);
   const kind=j===n?'skin':j===n+1?'hands':j>n?'jacket':i===j?'self':
    lower[i].layer!==lower[j].layer?'ankle':lower[i].layer==='boots'?'bootJoins':'trouserJoins';
   counts[kind]++;
   if(kind.endsWith('Joins')){attached.add(i);attached.add(j)}
  });
 const free=lower.filter((_,i)=>!attached.has(i)).map(m=>m.name);
 const floor={};
 for(const side of [-1,1])for(const heel of [true,false]){
  const p=lower.filter(m=>m.layer==='boots').flatMap(m=>m.vertices)
   .filter(([x,,z])=>side*x>0&&(heel?z<-52:z>0));
  const low=Math.min(...p.map(v=>v[1]));
  floor[(heel?'heel':'forefoot')+(side>0?'Right':'Left')]={y:low,vertices:p.filter(v=>v[1]===low).length};
 }
 return {pieces:n,triangles:lower.reduce((v,m)=>v+m.triangles.length,0),tested:check.count,
  shells:lower.slice(0,9).map(shellCheck),counts,free,floor,clearance:gaps(s)};
}

export function lowerEdges(v,contours,{top,scale,w,visible}){
 const rear=v.height===1448;
 const windows=rear?[[849,1190],[1190,1260],[1260,1351]]:[[447,610],[610,672],[672,703]];
 return Object.fromEntries(windows.map(([start,end],k)=>{
  const values=[];
  for(let y=start;y<end;y++){
   const spans=intervals(contours,y+.5);
   const base=w*Math.floor((y+.5-top)*scale);
   let l=0,r=w;
   while(l<w&&!visible[base+l])l++;
   while(r>0&&!visible[base+r-1])r--;
   if(!spans.length||r<=l)throw Error('Missing lower edge in '+v.name+' at '+y);
   values.push(l/scale-spans[0][0],r/scale-spans.at(-1)[1]);
  }
  const abs=values.map(Math.abs);
  const avg=a=>r(a.reduce((i,j)=>i+j,0)/a.length);
  return [['leg','ankle','boot'][k],{rows:[start,end],samples:values.length,mean:avg(abs),max:r(Math.max(...abs)),centre:avg(values)}];
 }));
}
