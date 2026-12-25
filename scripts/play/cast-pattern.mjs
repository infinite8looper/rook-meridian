// Independent cross sections in ascending order. Preserve the measured
// values exactly and keep a continuous tangent between adjoining rows.
export function patternRow(table,y){
 let i=0;
 while(i+2<table.length&&y>table[i+1][0])i++;
 const a=table[Math.max(0,i-1)],b=table[i],c=table[i+1],d=table[Math.min(i+2,table.length-1)];
 const h=c[0]-b[0],t=Math.max(0,Math.min(1,(y-b[0])/h));
 return b.slice(1).map((x,j)=>{
  const v=c[j+1],m=h*(v-a[j+1])/(c[0]-a[0]),n=h*(d[j+1]-x)/(d[0]-b[0]);
  return x+(v-x)*t*t*(3-2*t)+t*(1-t)*(m*(1-t)-n*t);
 });
}

// Trim an open garment at its neckline, hems or armholes. Share the cut
// point between neighbouring faces. Retain the positive half of the field.
export function trimPanel(mesh,field){
 const values=mesh.vertices.map(p=>field(...p));
 const vertices=[],triangles=[],index=new Map(),split=new Map();
 function original(i){
  if(!index.has(i))index.set(i,vertices.push(mesh.vertices[i])-1);
  return index.get(i);
 }
 function cut(i,j){
  if(values[i]===0)return original(i);
  if(values[j]===0)return original(j);
  const key=Math.min(i,j)*mesh.vertices.length+Math.max(i,j);
  if(!split.has(key)){
   const t=values[i]/(values[i]-values[j]);
   const v=mesh.vertices[i].map((x,k)=>x+t*(mesh.vertices[j][k]-x));
   split.set(key,vertices.push(v)-1);
  }
  return split.get(key);
 }
 for(const tri of mesh.triangles){
  const p=[];
  for(const [k,i] of tri.entries()){
   const j=tri[(k+1)%3];
   if(values[i]>=0)p.push(original(i));
   if((values[i]<0)!==(values[j]<0))p.push(cut(i,j));
  }
  for(let i=2;i<p.length;i++){
   const t=[p[0],p[i-1],p[i]];
   if(new Set(t).size===3)triangles.push(t);
  }
 }
 return {...mesh,vertices,triangles};
}

// Trace each boundary in the same winding as the cloth. Missing or
// branching links signal a cut that needs fixing before binding or sewing.
export function panelEdges({vertices,triangles}){
 const n=vertices.length,edges=new Set(),next=new Map();
 for(const tri of triangles)for(let i=0;i<3;i++){
  const a=tri[i],b=tri[(i+1)%3];
  if(edges.has(a*n+b))throw Error('Repeated panel edge');
  if(!edges.delete(b*n+a))edges.add(a*n+b);
 }
 for(const edge of edges){
  const a=Math.floor(edge/n);
  if(next.has(a))throw Error('Branch in panel edge');
  next.set(a,edge%n);
 }
 const rings=[];
 while(next.size){
  const start=next.keys().next().value,line=[];
  let i=start;
  do{
   if(!next.has(i))throw Error('Broken panel edge');
   line.push(vertices[i]);
   const j=next.get(i);
   next.delete(i);
   i=j;
  }while(i!==start);
  rings.push(line);
 }
 return rings;
}
