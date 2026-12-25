import {crossings} from './cast-crossings.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {png} from './cast-png.mjs';
import {digest} from './reference-set.mjs';
import {fatherBootFinish} from './father-boot-pigment.mjs';

const mm=x=>+x.toFixed(3);

// Sampled separations are distances between actual vertices. The
// independent triangle intersection test handles crossings in between.
function nearest(a,b){
 if(!b.length)return null;
 const sort=(p,q)=>p[1]-q[1];
 a.sort(sort);b.sort(sort);
 let start=0,d=Infinity;
 for(const [x,y,z] of a){
  while(start<b.length&&b[start][1]<y-d)start++;
  for(let j=start;j<b.length&&b[j][1]<=y+d;j++){
   const [u,v,w]=b[j];
   if(Math.abs(x-u)<d&&Math.abs(z-w)<d)d=Math.min(d,Math.hypot(x-u,y-v,z-w));
  }
 }
 return mm(d);
}

export function checkFatherBoots(skin,boots,trousers=[]){
 const parts=[skin,...boots,...trousers];
 const vertices=[],triangles=[],groups=[],feet=[],leather=[],cuffs=[];
 const isShoe=i=>i>0&&i<=boots.length;
 const result={body:0,self:0,trousers:0,attachment:0,issues:{}};
 for(const [i,m] of parts.entries()){
  const start=vertices.length;
  for(const p of m.vertices){
   if(!p.every(Number.isFinite))throw Error('Invalid shoe audit input '+m.name);
   const v=p.map(mm);
   vertices.push(v);groups.push(i);
   if(isShoe(i))leather.push(v);
   else if(v[1]<=165)(i?cuffs:feet).push(v);
  }
  for(const t of m.triangles)triangles.push(t.map(j=>j+start));
 }
 const {count}=crossings({vertices,triangles},t=>t.lo[1]<=147,
  (a,b)=>isShoe(groups[a.t[0]])||isShoe(groups[b.t[0]]),(a,b)=>{
   const g=groups[a.t[0]],h=groups[b.t[0]];
   const issue=!g||!h?'body':g===h?'self':isShoe(g)&&isShoe(h)?'attachment':'trousers';
   result[issue]++;
   if(issue==='attachment')return;
   const key=[g,h].map(i=>i?parts[i].name:'body').sort().join(' / ');
   result.issues[key]=(result.issues[key]||0)+1;
  });
 const y=leather.map(p=>p[1]);
 return {...result,triangles:count,floorMm:Math.min(...y),topMm:Math.max(...y),
  skinVertexGapMm:nearest(leather,feet),cuffVertexGapMm:nearest(leather,cuffs)};
}

// Inspect the nearer shoe in isolation, including the actual trouser
// hem. Remove the far leg so it cannot hide the inside of the shoe.
function near(mesh){
 const vertices=[],triangles=[],index=new Map();
 for(const t of mesh.triangles){
  if(t.every(i=>mesh.vertices[i][1]>240)||t.every(i=>mesh.vertices[i][0]<0))continue;
  triangles.push(t.map(i=>{
   if(!index.has(i))index.set(i,vertices.push(mesh.vertices[i])-1);
   return index.get(i);
  }));
 }
 if(triangles.length)return {...mesh,vertices,triangles};
}

export function fatherBootDetails(boots,sheets,views,trousers=[],finish=fatherBootFinish){
 const shoe=boots.map(near).filter(Boolean),dressed=shoe.concat(trousers.map(near).filter(Boolean));
 const colors=Object.fromEntries(dressed.map(m=>[m.kind,'#808080']));
 const w=864,h=552,diagnostics=[];
 // Without the jeans the top of the padded collar is also visible.
 const cuff=dressed.length>shoe.length;
 let html='<h2>Shoe construction</h2><p>Right shoe'+(cuff?' and cuff':'')+'. The sole underside and hidden lacing are inferred.</p><section>';
 for(const [label,yaw,pitch,scale,centre] of [
  ['Tongue and lacing',35,28,cuff?2.62:2.08,cuff?55:75],['Outer panel and welt',90,0,2.73,83],
  [cuff?'Heel and cuff':'Heel and collar',141,0,2.71,84],['Tread and arch',90,-76,2.61,41]
 ]){
  const model=pitch<0?shoe:dressed;
  const rad=Math.PI/180,S=Math.sin(yaw*rad),C=Math.cos(yaw*rad);
  const B=Math.cos(pitch*rad),A=Math.sin(pitch*rad);
  // Rotate geometry, including the lighting normals, about the horizontal
  // camera axis. Return samples to standing coordinates for both dyes.
  const tilt=([x,y,z],a)=>{
   const depth=(x-151)*S+(z-55)*C;
   const shift=(B-1)*depth+a*(y-55);
   return [x+S*shift,55+B*(y-55)-a*depth,z+C*shift];
  };
  const rotated=model.map(m=>({...m,vertices:m.vertices.map(p=>tilt(p,A))}));
  const at=([x,y,z])=>[w/2+scale*((z-55)*S-(x-151)*C),h/2+scale*(centre-y),x*S+z*C];
  const check={label,yaw,pitch,shoe:0,clipped:0,lace:0,tread:0};
  const pixels=shadeConstruction(rotated,at,colors,w,h,S,C,(m,p,ids,q,d)=>{
   for(let i=0;i<d.length;i++)if(d[i]){
    if(A)q.set(tilt(q.subarray(3*i,3*i+3),-A),3*i);
    const part=m[ids[i]];
    if(!part.kind.startsWith('shoe'))continue;
    check.shoe++;
    if(part.kind==='shoeLace')check.lace++;
    if(part.name.includes(' tread '))check.tread++;
    if(i<w||i>=w*(h-1)||i%w===0||i%w===w-1)check.clipped++;
   }
   finish(model,p,ids,q,d,w,h,sheets,views,true,S,C);
  });
  const image=png(pixels,w,h);
  diagnostics.push({...check,png:digest(image)});
  html+='<figure><figcaption>'+label+'</figcaption><img style="background:#858385" alt="'+label+
   '" src="data:image/png;base64,'+image.toString('base64')+'"></figure>';
 }
 return {diagnostics,html:html+'</section>'};
}
