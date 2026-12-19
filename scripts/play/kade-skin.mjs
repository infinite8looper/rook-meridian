// Subdivide only the exposed anatomy. Keep the neckline and wrist
// boundaries fixed where the separate flight layer joins them.
export function refineSkin(mesh){
 const {vertices,triangles}=mesh;
 const neighbours=vertices.map(()=>new Set()),edges=new Map(),border=new Set();
 const key=(a,b)=>Math.min(a,b)*vertices.length+Math.max(a,b);
 function split(a,b,c){
  const id=key(a,b);
  if(!edges.has(id))edges.set(id,{a,b,opposite:[],i:vertices.length+edges.size});
  const e=edges.get(id);
  e.opposite.push(c);neighbours[a].add(b);neighbours[b].add(a);
  return e.i;
 }
 const faces=[];
 for(const [a,b,c] of triangles){
  const p=split(a,b,c),q=split(b,c,a),r=split(c,a,b);
  faces.push([a,p,r],[p,b,q],[r,q,c],[p,q,r]);
 }
 const out=vertices.slice();
 for(const {a,b,opposite,i} of edges.values()){
  const inside=opposite.length===2;
  if(!inside){border.add(a);border.add(b)}
  out[i]=vertices[a].map((v,j)=>inside?
   .375*(v+vertices[b][j])+.125*(vertices[opposite[0]][j]+vertices[opposite[1]][j]):.5*(v+vertices[b][j]));
 }
 for(const [i,set] of neighbours.entries()){
  if(border.has(i)||!set.size)continue;
  const gain=set.size===3?3/16:3/(8*set.size);
  const [x,y,z]=vertices[i];
  const preserve=y>1535&&y<1630&&Math.abs(x)<52&&z>89;
  const step=preserve?.4:1;
  out[i]=vertices[i].map((v,j)=>{
   let sum=0;
   for(const k of set)sum+=vertices[k][j]-v;
   return v+sum*step*gain;
  });
 }
 return {triangles:faces,vertices:out};
}
