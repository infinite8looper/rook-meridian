// Study-only alteration in Kade 19's rest coordinates (millimetres).
// The wrist rim is shared by the bare hand and the clothed body. Follow
// connectivity so a nearby fold of the jacket never turns into skin.
export function rolledSleeve(model){
 const liner=model.find(m=>m.finish==='liner'),{vertices,triangles}=liner;
 const links=vertices.map(()=>[]);
 for(const t of triangles)for(const i of t)links[i].push(...t);
 const region=new Set();
 for(const [i,[x,y]] of vertices.entries())if(x>200&&y>915&&y<918)region.add(i);
 for(const i of region)for(const j of links[i])if(vertices[j][1]<1090)region.add(j);
 const exposed=[],covered=[];
 for(const t of triangles)(t.every(i=>region.has(i))?exposed:covered).push(t);
 if(!exposed.length||exposed.some(t=>t.some(i=>vertices[i][0]<145)))throw Error('Unregistered forearm');
 liner.triangles=covered;

 // Subdivide the forearm before fitting cross-sections. Preserve both
 // cut rings so the hand and inner lining still meet the original skin.
 const points=vertices.map(p=>p.slice());
 const counts=new Map(),key=(i,j)=>i<j?i+','+j:j+','+i;
 for(const t of exposed)for(let j=0;j<3;j++){
  const k=key(t[j],t[(j+1)%3]);
  counts.set(k,(counts.get(k)||0)+1);
 }
 let faces=exposed;
 for(let n=0;n<3;n++){
  const mid=new Map(),next=[];
  function split(a,b){
   const k=key(a,b);
   if(!mid.has(k)){
    const id=points.push(points[a].map((x,i)=>(x+points[b][i])/2))-1;
    mid.set(k,id);
    if(counts.get(k)===1){counts.set(key(a,id),1);counts.set(key(id,b),1)}
   }
   return mid.get(k);
  }
  for(const [a,b,c] of faces){
   // The hand has 80 rim vertices to the underlayer's 40. Split
   // the wrist only once, then refine inward without T junctions.
   const rim=n&&[[a,b,c],[b,c,a],[c,a,b]].find(([i,j])=>points[i][1]<917&&points[j][1]<917&&counts.get(key(i,j))===1);
   if(rim){
    const [i,j,k]=rim,jk=split(j,k),ki=split(k,i);
    next.push([i,j,jk],[i,jk,ki],[ki,jk,k]);
    continue;
   }
   const ab=split(a,b),bc=split(b,c),ca=split(c,a);
   next.push([a,ab,ca],[b,bc,ab],[c,ca,bc],[ab,bc,ca]);
  }
  faces=next;
 }
 const clamp=x=>Math.min(1,Math.max(0,x)),ease=t=>clamp(t)**2*(3-2*clamp(t));
 const boundary=new Set([...counts].filter(([,n])=>n===1).flatMap(([k])=>k.split(',').map(Number)));
 const hand=model.find(m=>m.name==='Kade head and hands');
 const edges=new Set();
 for(const tri of hand.triangles)for(let j=0;j<3;j++){
  const i=tri[j],b=tri[(j+1)%3];
  if([i,b].some(k=>hand.vertices[k][1]<910||hand.vertices[k][1]>920||hand.vertices[k][0]<180))continue;
  const edge=key(i,b);
  if(!edges.delete(edge))edges.add(edge);
 }
 const rim=new Set([...edges].flatMap(e=>e.split(',').map(i=>hand.vertices[i])).filter(([x,y])=>x>180&&y>910&&y<920));
 const active=new Set(faces.flat());
 const seam=[...boundary].filter(i=>points[i][1]<917&&active.has(i));
 if(seam.length!==80||rim.size!==seam.length)throw Error('Wrist topology changed');
 for(const i of seam){
  const distance=p=>Math.hypot(...p.map((v,j)=>v-points[i][j]));
  const match=[...rim].sort((a,b)=>distance(a)-distance(b))[0];
  if(distance(match)>1)throw Error('Diverging wrist '+points[i]+' / '+match);
  rim.delete(match);
  points[i]=match.slice();
 }
 const arm={name:'Right forearm',layer:'base',kind:'body',vertices:points,triangles:faces};
 for(const i of active){
  if(boundary.has(i))continue;
  const [x,y,z]=points[i],f=ease((y-916)/115),g=ease((y-916)/40)*ease((1085-y)/54);
  const cx=226-10*f,cz=15-.217*(y-916);
  const a=Math.atan2((z-cz)/1.16,x-cx);
  const r=19+18*f+1.4*Math.cos(3*a+.013*y)+.6*Math.sin(5*a+.027*y);
  points[i]=[x+g*(cx+r*Math.cos(a)-x),y,z+g*(cz+1.16*r*Math.sin(a)-z)];
 }
 model.push(arm);
 // Roll the twill, bindings, seam and leather strap together. As the
 // cuff moves past the wrist it has to widen around the forearm.
 for(const m of model){
  if(!/^Right (sleeve|turned cuff|cuff facing|diagonal guard)/.test(m.name))continue;
  for(const p of m.vertices){
   const [x,y,z]=p;
   if(y>=1190)continue;
   const t=clamp((1190-y)/300);
   const h=y+127*t**1.28;
   const dx=x-224,dz=z-(33-.24*(y-890));
   const a=Math.atan2(dz,dx);
   const roll=ease((1030-y)/100),fold=roll*(Math.sin(a*2+.06*y)*2.6+Math.sin(a*5-.11*y)*1.15);
   p[0]=224-4*t+dx*(1+.29*roll+.09*t)+Math.cos(a)*fold;
   p[1]=h+roll*(3*Math.sin(a+.4)+2*Math.sin(3*a));
   p[2]=33-.24*(h-890)-9*t+dz*(1+.23*roll+.06*t)+Math.sin(a)*fold;
  }
 }
 return arm;
}
