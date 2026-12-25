import {crosses} from './door-fit-clearance.mjs';
import {cameraPoint} from './beckford-fit-van.mjs';
import {glass,stone,lamp} from './beckford-fit-set.mjs';

const mm=p=>p.map(x=>1000*x);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function box([a,b,c]){
 return [0,1,2].flatMap(k=>[Math.min(a[k],b[k],c[k]),Math.max(a[k],b[k],c[k])]);
}
function visit([x,X,y,Y,z,Z],fn){
 for(let u=Math.floor(x/9);u<=Math.floor(X/9);u++)
  for(let v=Math.floor(y/9);v<=Math.floor(Y/9);v++)
   for(let w=Math.floor(z/9);w<=Math.floor(Z/9);w++)fn(u+512*(v+512*w));
}
export function inspect(triangles){
 const cells=new Map();
 const keys=new Set(),samples=[];
 for(const tri of triangles){
  visit(box(tri),k=>{
   if(!cells.has(k))cells.set(k,[]);
   cells.get(k).push(tri);
  });
 }
 return {
  add(name,face){
   const checked=new Set();
   const bounds=box(face);
   let hit=false;
   visit(bounds,k=>{
    const list=cells.get(k);
    if(!list||hit)return;
    for(const tri of list){
     if(checked.has(tri))continue;
     checked.add(tri);
     if(crosses(...face,...tri)){
      hit=true;keys.add(name);
      if(samples.length<5)samples.push(face[0].map(Math.round));
      break;
     }
    }
   });
   return +hit;
  },
  result:()=>({parts:[...keys],samples})
 };
}
export function geometry(run,g){
 const V=run('V'),lab=run('Landmarks.beckfordLab()').p;
 const slice=(p,start=0,end=p.length,project=q=>q)=>{
  if(!p.length||!(end>start))throw Error('Missing bench geometry');
  const out=[];
  for(let i=start;i<end;i+=9)out.push([i,i+3,i+6].map(j=>mm(project(p.slice(j,j+3)))));
  return out;
 };
 const roll=V.basis(-1.58);
 return {
  glass:slice(lab,g.glass,g.tray),
  stone:slice(run('Landmarks.beckfordStone().p'),0,undefined,p=>runMount(roll,p)),
  cup:slice(lab,g.cup,g.jars),jars:slice(lab,g.jars,g.tools),
  tray:slice(lab,g.tray,g.cup),tins:slice(lab,g.tins,g.monitor),
  tools:slice(lab,g.tools,g.tins)
 };
 function runMount(b,p){return b.reduce((q,v,k)=>V.add(q,V.mul(v,p[k])),stone)}
}
export function contact(solids,van){
 const meshes=van.meshes,points=van.points;
 const prop=Object.fromEntries(Object.entries(solids).map(([k,t])=>[k,inspect(t)]));
 const hits=Object.fromEntries(Object.keys(prop).map(k=>[k,0]));
 const deck={sleeve:0,finger:0};
 for(const m of meshes){
  if(!['skin','hand','canvas','silk','nail'].includes(m.kind))continue;
  const t=m.vertices.map(p=>mm(points.get(p)));
  for(const tri of m.triangles){
   const face=tri.map(i=>t[i]),a=face[0];
   if(a[1]<724||a[1]>1200||a[2]<-272||a[0]>310)continue;
   if(a[1]<819.99&&a[2]>-190&&a[1]>744)deck[m.kind==='hand'?'finger':'sleeve']++;
   for(const [k,s] of Object.entries(prop))hits[k]+=s.add(m.name||m.kind,face);
  }
 }
 return {hits,deck,notes:Object.fromEntries(Object.entries(prop).filter(([k])=>hits[k]).map(([k,s])=>[k,s.result()]))};
}
export function registration(guide,state,study,van,n=1){
 const {room,f}=state;
 const project=cameraPoint(room.camera,f/n,1672,941);
 const fit=(observed,target)=>{
  const xy=project(observed).slice(0,2);
  return {target,xy,error:Math.hypot(xy[0]-target[0],xy[1]-target[1])};
 };
 const points={van:van.joints};
 for(const actor of room.cast)if(actor.points)points[actor.role]=actor.points;
 const results={};
 for(const [role,map] of Object.entries(points)){
  const marks=Object.fromEntries(Object.entries(guide[role].anchors).map(([k,target])=>[k,fit(map['face-'+k],target)]));
  const errors=Object.values(marks).map(m=>m.error);
  results[role]={marks,rms:Math.sqrt(errors.reduce((a,x)=>a+x*x,0)/errors.length),max:Math.max(...errors)};
 }
 for(const side of ['left','right']){
  const keys=['shoulder','elbow','wrist'].map(k=>side+'-'+k);
  const arm=fn=>keys.slice(1).map((key,i)=>dist(fn(keys[i]),fn(key)));
  const neutral=arm(k=>study.joints[k].rest),posed=arm(k=>mm(van.joints[k]));
  results[side]={neutral,posed};
 }
 const props={glass,stone,lamp};
 results.props=Object.fromEntries(Object.entries(props).map(([k,p])=>[k,fit(p,guide.props[k])]));
 return results;
}

// Compare the deformed triangles from the game rigs against the posed
// survey coat. Millimetres keep the parallel-edge tolerance consistent.
export function actors(room,van,solids){
 const areas={};
 function pilot(p,fn,filter){
  const {verts:v,index:ix}=p.surface;
  const point=i=>[v[i],v[i+1],v[i+2]];
  for(let i=0;i<ix.length;i+=3){
   const a=3*ix[i];
   if(v[a+1]<722||!filter(v[a],v[a+1],v[a+2]))continue;
   fn([point(a),point(ix[i+1]*3),point(ix[i+2]*3)]);
  }
 }
 const rook=room.cast.find(a=>a.role==='rook'),kade=room.cast.find(a=>a.role==='kade');
 const collect=(actor,filter)=>{
  const list=[];
  pilot(actor,t=>list.push(t),filter);
  return list;
 };
 function check(name,a,fn){
  const grid=inspect(a);let hits=0;
  fn((t,label=name)=>hits+=grid.add(label,t));
  areas[name]={hits,...grid.result()};
 }
 check('pilots',collect(rook,(x,y,z)=>z<0),fn=>pilot(kade,t=>fn(t),(_x,_y,z)=>z>-397));
 for(const actor of [rook,kade]){
  const r=actor===rook;
  const list=collect(actor,(x,y,z)=>x<269&&z>-548&&y<1240);
  check(actor.role,list,fn=>{
   for(const m of van.meshes){
    if(m.layer==='hair'||m.kind==='form'||m.layer==='boots'||m.layer==='trousers')continue;
    const posed=m.vertices.map(p=>van.points.get(p));
    for(const t of m.triangles){
     const [x,y,z]=posed[t[0]];
     if(y<.71||x<(r?.031:-.2)||z<(r?-.31:-.69))continue;
     fn(t.map(i=>mm(posed[i])),m.name||m.kind);
    }
   }
  });
  check(actor.role+'-props',Object.values(solids).flat(),fn=>pilot(actor,t=>fn(t),(x,y,z)=>z>-228&&y<1140&&x<384));
 }
 return areas;
}

// An empty collision report cannot distinguish a grip from a floating
// object. Measure from the hand's actual vertices to prop triangle
// interiors and edges, rather than from the hand joints to a sphere.
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function separation(point,[a,b,c]){
 const v=sub(point,a),u=sub(b,a),w=sub(c,a);
 const uu=dot(u,u),uw=dot(u,w),ww=dot(w,w),vu=dot(v,u),vw=dot(v,w);
 const det=uu*ww-uw*uw;
 if(det>1e-12){
  const s=(vu*ww-vw*uw)/det,t=(vw*uu-vu*uw)/det;
  if(s>=0&&t>=0&&s+t<=1)return Math.sqrt(Math.max(0,dot(v,v)-s*vu-t*vw));
 }
 const segment=(x,y)=>{
  const r=sub(y,x),v=sub(point,x);
  const f=Math.min(1,Math.max(0,dot(v,r)/(dot(r,r)||1)));
  return Math.sqrt(Math.max(0,dot(v,v)-2*f*dot(v,r)+f*f*dot(r,r)));
 };
 return Math.min(segment(a,b),segment(b,c),segment(c,a));
}
export function grip(solids,van){
 const result={};
 const hands=van.meshes.find(m=>m.kind==='hand');
 const vertices=[...new Set(hands.triangles.flat())].map(i=>hands.vertices[i]);
 for(const id of ['stone','glass']){
  const cells=new Map();
  for(const tri of solids[id]){
   const padded=box(tri).map((q,k)=>q+(k%2?8:-8));
   visit(padded,k=>{
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(tri);
   });
  }
  let min=Infinity,count=0,normal=null;
  for(const vertex of vertices){
   if((id==='stone')!==(vertex[0]<0))continue;
   const p=mm(van.points.get(vertex)),[x,y,z]=p.map(q=>Math.floor(q/9));
   const options=cells.get(x+512*(y+512*z));
   if(!options)continue;
   let d=Infinity;
   for(const tri of options){
    const s=separation(p,tri);
    if(s<min&&s<d){
     // Finite difference normal also works when the closest point lies
     // on a facet edge instead of its interior.
     normal=p.map((_,i)=>(separation(p.map((x,j)=>i===j?x+.0001:x),tri)-s)*1e4);
    }
    d=Math.min(d,s);
   }
   if(d<2)count++;
   min=Math.min(min,d);
  }
  result[id]={closestMM:Number.isFinite(min)?min:null,withinTwoMM:count,normal};
 }
 return result;
}
