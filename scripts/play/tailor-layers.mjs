// The inner surface is read only. Resolve garment clearance in horizontal
// sections, allowing the outside to expand while retaining measured ease.
import {cutSleeve} from './tailor-sleeve.mjs';
import {finishTwill} from './tailor-twill.mjs';
import {shoeParts} from './tailor-boots.mjs';
import {finishSleeves,jacketDetails} from './tailor-details.mjs';
import {skinSurface} from './tailor-surface.mjs';
import {fronts,shoulderTabs,fasteners,pocketSeams,sleeveFold,shirtSleeve} from './tailor-coat.mjs';
import {loft} from './tailor-shell.mjs';
import {shapeJacket,fastenJacket} from './tailor-features.mjs';

function garment(p){
 const side=p.name.startsWith('Left')?-1:1;
 const ring=(x,y,z,width,depth)=>({center:[side*x,y,z],width,depth});
 const rows=p.rings;
 if(p.name.endsWith(' sleeve')){
  return {...p,rings:[ring(142,1473,-21,18,26),ring(149,1461,-19,69,88),
   ring(160,1440,-22,99,113),ring(179,1411,-26,111,132),...rows.slice(2)]};
 }
 if(p.name.endsWith(' leg'))return {...p,rings:[ring(85,963,1,120,197),ring(88,927,0,152,216),...rows]};
 if(p.name==='Trouser seat')return {...p,rings:[...rows.slice(0,3),ring(0,846,0,339,228),ring(0,810,2,262,206),ring(0,783,4,190,167),ring(0,769,6,143,112),ring(0,763,7,104,77)]};
 if(p.name==='Jacket')return {...p,rings:[ring(0,1490,-12,154,131),ring(0,1475,-11,284,145),ring(0,1455,-18,358,163),ring(0,1434,-20,380,190),...rows.slice(2)]};
 if(p.name==='Turned cuff'||p.name==='Left cuff'){
  return {...p,rings:rows.map(r=>({...r,width:r.width+12,depth:r.depth+12}))};
 }
 return p;
}

function support(body,p){
 const sign=p.name.startsWith('Left')?-1:1;
 const arm=/sleeve|cuff|band/.test(p.name),leg=/ leg|boot/.test(p.name);
 const side=sign>0?'r':'l';
 return body.triangles.filter(tri=>tri.some(i=>{
  const [x,y]=body.vertices[i],area=body.areas[i];
  if(arm)return area===side+'arm'&&sign*x>132;
  if(leg)return area===side+'leg';
  if(p.name==='Trouser seat')return !area.endsWith('arm')&&y>903;
  return area==='core'||(y>1320&&Math.abs(x)<175);
 })).map(tri=>tri.map(i=>body.vertices[i]));
}

export function drape(mesh,p,body,margin){
 const source=support(body,p),n=mesh.segments;
 const {vertices}=mesh,rows=vertices.length/n;
 const [dx,dz]=p.tilt??[0,0];
 const level=([x,y,z])=>y-dx*x-dz*z;
 const layers=source.map(face=>({face,heights:face.map(level)}));
 for(let r=0;r<rows;r++){
  const row=vertices.slice(r*n,r*n+n);
  const [x,z,h]=row.reduce((a,q)=>[a[0]+q[0]/n,a[1]+q[2]/n,a[2]+level(q)/n],[0,0,0]);
  const lines=[];
  for(const {face,heights} of layers){
   const cut=[];
   for(let a=0;a<3;a++){
    const b=(a+1)%3;
    if((heights[a]>h)===(heights[b]>h))continue;
    const s=(h-heights[a])/(heights[b]-heights[a]);
    cut.push([face[a][0]*(1-s)+face[b][0]*s-x,face[a][2]*(1-s)+face[b][2]*s-z]);
   }
   if(cut.length===2)lines.push(cut);
  }
  const radii=row.map(([u,,v])=>Math.hypot(u-x,v-z));
  const demand=row.map(([u,,v],j)=>{
   const X=(u-x)/radii[j],Z=(v-z)/radii[j];
   let required=radii[j];
   for(const [[a,b],[c,d]] of lines){
    const da=a*Z-b*X,db=c*Z-d*X;
    if((da>0)===(db>0))continue;
    const q=da/(da-db);
    required=Math.max(required,(a+q*(c-a))*X+(b+q*(d-b))*Z+margin);
   }
   return required-radii[j];
  });
  for(const [j,q] of row.entries()){
   // Spread a contact to its neighbours without pulling the centre back.
   const extra=Math.max(demand[j],.7*demand[(j+1)%n],.7*demand[(j+n-1)%n]);
   const a=(q[0]-x)*extra/radii[j],b=(q[2]-z)*extra/radii[j];
   q[0]+=a;q[1]+=dx*a+dz*b;q[2]+=b;
  }
 }
}

export function soften(mesh){
 const {vertices:v,segments:n}=mesh;
 for(let i=0;i<5;i++){
  const next=v.map((p,j)=>{
   if(j<n||j>=v.length-n)return p;
   const a=v[j-n],b=v[j+n],l=v[j%n===0?j+n-1:j-1],r=v[j%n===n-1?j-n+1:j+1];
   return p.map((x,k)=>.46*x+.21*(a[k]+b[k])+.06*(l[k]+r[k]));
  });
  v.splice(0,v.length,...next);
 }
}

// Latitude runs out from the pupil, so the iris and limbus remain
// attached to the eye through every view, including true profiles.
export function eyes(centres){
 const segments=48;
 return centres.map(([x,y,z])=>{
  // A single vertex at each pole avoids tiny rings that collapse
  // when the workbook rounds millimetres to three decimal places.
  const vertices=[[x,y,z+16]],triangles=[],strips=[];
  const angles=[.08,.16,.235,.31,.37,.42,...Array.from({length:23},(_,i)=>.42+(Math.PI-.42)*(i+1)/24)];
  for(const [i,a] of angles.entries()){
   strips.push(i<2?'pupil':i===2?'irisCore':i<5?'iris':i===5?'limbus':'eye');
   for(let j=0;j<segments;j++){
    const b=Math.PI*2*j/segments;
    vertices.push([x+14.8*Math.sin(a)*Math.cos(b),
     y+14.2*Math.sin(a)*Math.sin(b),z+16*Math.cos(a)]);
    const k=1+i*segments+j,l=1+i*segments+(j+1)%segments;
    if(i)triangles.push([k-segments,k,l],[k-segments,l,l-segments]);
    else triangles.push([0,k,l]);
   }
  }
  const pole=vertices.length;
  vertices.push([x,y,z-16]);
  for(let j=0;j<segments;j++)triangles.push([pole,pole-segments+(j+1)%segments,pole-segments+j]);
  strips.push('eye');
  return {name:x>0?'Right eye':'Left eye',kind:'eye',vertices,triangles,segments,strips,stripOffset:segments};
 });
}

export function dress(body,data){
 const meshes=[body,...eyes(body.eyes)];
 const caps=[];
 for(const source of data.pieces){
  if(['skin','hand','hair'].includes(source.kind)||source.name==='Collar')continue;
  const p=garment(source),m=loft(p);
  if(p.last)m.strips=p.rings.slice(1).map(r=>r.strip);
  if(p.name==='Jacket')shapeJacket(m,data.marks);
  drape(m,p,body,p.kind==='band'?3:/cuff|hem|Collar/.test(p.name)?10:7);
  if(!p.last&&p.kind!=='band')soften(m);
  if(p.kind==='coat'||p.kind==='cloth'){drape(m,p,body,10);soften(m)}
  if(p.kind==='coat')drape(m,p,body,p.name==='Jacket'?12:9);
  // Keep a measurement copy of the original sleeve block. The added
  // elbow folds and the final tessellation must not move the skeleton.
  if(p.name.endsWith(' sleeve')){
   const cap={...m,vertices:m.vertices.map(q=>q.slice())};
   sleeveFold(cap);
   caps.push(cap,shirtSleeve(cap));
  }
  if(/sleeve|cuff/.test(p.name)){
   cutSleeve(m,data.views);
   drape(m,p,body,7);
  }
  if(p.name==='Turned cuff')sleeveFold(m);
  if(p.name==='Jacket'||p.name==='Jacket hem')for(const q of m.vertices){
   const factor=1+.082*Math.max(0,Math.min(1,(1090-q[1])/88));
   q[0]*=factor;q[2]*=factor;
  }
  meshes.push(m);
 }
 finishSleeves(meshes);
 for(const m of meshes.filter(m=>m.name.endsWith(' sleeve')))meshes.push(shirtSleeve(m));
 const get=name=>meshes.find(m=>m.name===name);
 const details=fastenJacket(get('Jacket'),data,get('Jacket hem'));
 meshes.push(...fasteners(details,get('Jacket hem')),...pocketSeams(details));
 const jacket=get('Jacket');
 const tabs=shoulderTabs(jacket,[get('Right sleeve'),get('Left sleeve')]);
 const referenceTabs=shoulderTabs(jacket,caps.filter(m=>m.kind==='coat'));
 meshes.splice(meshes.indexOf(jacket),1,...fronts(jacket,data.outerwear));
 const boots=[get('Right boot'),get('Left boot')];
 const leather=boots.flatMap(shoeParts);
 const pants=trousers(meshes.filter(m=>m.kind==='cloth'));
 const lower=finishTwill(pants,body,boots,data.views);
 const shoulderPattern=[...meshes.filter(m=>!m.name.endsWith(' sleeve')),...caps,...referenceTabs];
 return {meshes:[...meshes.filter(m=>m.kind!=='cloth'),...tabs,...lower,...leather,...jacketDetails(meshes)],shoulderPattern,guides:[]};
}

// Round the union of the two legs and seat. The internal caps and
// crossing faces of three independent lofts should never be visible.
function trousers(parts){
 function field({vertices,segments:n,name}){
  const rows=[];
  for(let i=0;i<vertices.length;i+=n){
   const row=vertices.slice(i,i+n);
   const bounds=k=>{
    const p=row.map(q=>q[k]),a=Math.min(...p),b=Math.max(...p);
    return [(a+b)/2,(b-a)/2];
   };
   const [x,w]=bounds(0),[z,d]=bounds(2);
   rows.push([bounds(1)[0],x,z,w,d]);
  }
  const seat=name==='Trouser seat',top=rows[0][0],bottom=rows.at(-1)[0];
  let last,section;
  return (x,y,z)=>{
   const cap=Math.max(y-top,bottom-y);
   if(cap>50)return cap;
   if(y!==last){
    last=y;
    let i=1;
    while(i<rows.length-1&&rows[i][0]>y)i++;
    const a=rows[i-1],b=rows[i],t=Math.min(1,Math.max(0,(y-a[0])/(b[0]-a[0])));
    section=a.map((u,j)=>u+t*(b[j]-u));
   }
   const [,cx,cz,w,d]=section;
   const u=(x-cx)/w,v=(z-cz)/d;
   const power=seat?2.5:2+.5*Math.max(0,Math.min(1,(y-600)/160));
   const r=(Math.abs(u)**power+Math.abs(v)**power)**(1/power);
   return Math.max(cap,(r-1)*Math.min(w,d));
  };
 }
 const [seat,a,b]=parts.map(field);
 const union=(u,v,k)=>Math.min(u,v)-Math.max(0,k-Math.abs(u-v))**2/(4*k);
 const surface=skinSurface([[-260,260],[70,1040],[-215,215]],6,(x,y,z)=>
  union(seat(x,y,z),union(a(x,y,z),b(x,y,z),13),26));
 return {name:'Trousers',kind:'cloth',...surface};
}
