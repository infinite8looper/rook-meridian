import {panelEdges} from './cast-pattern.mjs';
import {crossings} from './cast-crossings.mjs';

export function topology(mesh){
 const rings=panelEdges(mesh).map(r=>r.length),n=mesh.vertices.length;
 const adj=Array.from({length:n},()=>[]);
 for(const [a,b,c] of mesh.triangles){
  adj[a].push([b,c]);adj[b].push([c,a]);adj[c].push([a,b]);
 }
 const visited=new Set([0]);
 for(const i of visited)for(const [a,b] of adj[i]){visited.add(a);visited.add(b)}
 // Each vertex link must be one open chain or one cycle. Traversing
 // just the outer hem would miss a pinched fan inside a trouser leg.
 let pinches=0;
 for(const fan of adj){
  const next=new Map(fan),end=new Set(fan.map(e=>e[1]));
  let v=fan.find(e=>!end.has(e[0]))?.[0]??fan[0]?.[0],count=0;
  while(next.has(v)){const k=next.get(v);next.delete(v);v=k;count++}
  if(!count||count!==fan.length)pinches++;
 }
 const euler=n-(mesh.triangles.length+rings.reduce((s,a)=>s+a,0))/2;
 return {name:mesh.name,rings,euler,pinches,connected:n===visited.size};
}

const round=x=>+x.toFixed(3);
function gap(points,others){
 let nearest=Infinity;
 for(const [x,y,z] of points)for(const [u,v,w] of others){
  const d=(x-u)**2+(y-v)**2+(z-w)**2;
  nearest=Math.min(nearest,d);
 }
 return round(Math.sqrt(nearest));
}

export function jacketCheck(skin,parts){
 const [shell]=parts,shape=topology(shell);
 if(!shape.connected||shape.pinches||shape.euler!==-2||shape.rings.length!==4)throw Error('Check watch openings');
 const panels=parts.filter(p=>['collar','waist','cuff','loop','carrier','yoke','guard'].includes(p.kind)).map(topology);
 if(panels.some(p=>!p.connected||p.pinches))throw Error('Recheck the shaped panels');
 const openings=panelEdges(shell).map(ring=>{
  const [x,y]=ring[0],name=y>1370?'neck':y>940?'hem':x>0?'right cuff':'left cuff';
  const low=Math.min(...ring.map(p=>p[1])),high=Math.max(...ring.map(p=>p[1]));
  return {name,height:[round(low),round(high)],vertexGapMm:gap(ring,skin.vertices.filter(p=>p[1]>low-30&&p[1]<high+30))};
 });
 const handHem={};
 for(const side of [1,-1]){
  const hand=skin.vertices.filter(([x,y],i)=>side*x>0&&y<890&&skin.areas[i].endsWith('arm'));
  const skirt=shell.vertices.filter(([x,y])=>side*x>0&&side*x<174&&y<1060);
  handHem[side>0?'right':'left']=gap(hand,skirt);
 }
 const vertices=[],triangles=[],owners=[];
 const pieces=[skin,...parts.filter(m=>m.kind!=='lining')];
 for(const [index,part] of pieces.entries()){
  const start=vertices.length;
  for(const p of part.vertices){vertices.push(p);owners.push(index)}
  for(const tri of part.triangles)if(index||tri.some(j=>part.vertices[j][1]>817&&part.vertices[j][1]<1581))
   triangles.push(tri.map(j=>j+start));
 }
 const audit={body:0,shell:0,self:{},hardware:0,joined:0,attachments:0},involved=new Set();
 const {count}=crossings({vertices,triangles},()=>true,(a,b)=>owners[a.t[0]]+owners[b.t[0]]>0,(a,b,p)=>{
  const i=owners[a.t[0]],j=owners[b.t[0]];
  if(!i||!j){audit.body++;involved.add(pieces[i+j].name)}
  else if(i!==j){
   if(i===1||j===1){
    audit.joined++;
    if(['metal','teeth','snap','buckle','patina','antenna'].includes(pieces[Math.max(i,j)].kind))audit.hardware++;
   }else audit.attachments++;
  }
  else if(i===1)audit.shell++;
  else{const key=pieces[i].kind;audit.self[key]=(audit.self[key]||0)+1}
 });
 if(audit.body||audit.shell)throw Error(JSON.stringify({audit,involved:[...involved]}));
 return {shape,panels,openings,handHem,triangles:count,crossings:audit};
}
