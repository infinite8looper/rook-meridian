// Subdivide edges where both endpoints are selected. Null excludes a
// vertex, zero splits without smoothing. Propagate the matching split
// across the border and keep the original vertex numbers for rig weights.
const plus=(a,b)=>a.map((x,i)=>x+b[i]);
const times=(a,s)=>a.map(x=>x*s);

export function refineSkin(body,weight){
 const {vertices:v,triangles,areas}=body,n=v.length;
 const edges=new Map(),neighbors=Array.from({length:n},()=>new Set());
 const key=(i,j)=>Math.min(i,j)*n+Math.max(i,j);
 const weights=v.map(weight),active=weights.map(t=>t!=null);
 const out=v.slice(),tags=areas?.slice(),faces=[];
 for(const t of triangles)for(let k=0;k<3;k++){
  const i=t[k],j=t[(k+1)%3];
  if(!active[i]&&!active[j])continue;
  neighbors[i].add(j);neighbors[j].add(i);
  if(!active[i]||!active[j])continue;
  const id=key(i,j);
  if(!edges.has(id))edges.set(id,{i,j,other:[]});
  edges.get(id).other.push(t[(k+2)%3]);
 }
 const strength=i=>weights[i];
 for(const {i,j,other} of edges.values()){
  const r=other.length===2?Math.min(strength(i),strength(j))/8:0;
  const sum=plus(v[i],v[j]);
  const p=r?plus(times(sum,.5-r),times(plus(v[other[0]],v[other[1]]),r)):times(sum,.5);
  edges.get(key(i,j)).index=out.push(p)-1;
  tags?.push(areas[i]);
 }
 for(let i=0;i<n;i++)if(active[i]){
  const m=neighbors[i].size;
  if(m<3)continue;
  const beta=strength(i)*(m===3?3/16:3/(8*m));
  out[i]=plus(times(v[i],1-m*beta),times([...neighbors[i]].reduce((a,k)=>plus(a,v[k]),[0,0,0]),beta));
 }
 for(const t of triangles){
  const k=t.findIndex((i,r)=>active[i]&&active[t[(r+1)%3]]);
  if(k<0){faces.push(t);continue}
  const i=t[k],j=t[(k+1)%3],l=t[(k+2)%3],a=edges.get(key(i,j)).index;
  if(!active[l]){faces.push([i,a,l],[a,j,l]);continue}
  const b=edges.get(key(j,l)).index,c=edges.get(key(l,i)).index;
  faces.push([i,a,c],[a,j,b],[c,b,l],[a,b,c]);
 }
 return {...body,vertices:out,triangles:faces,areas:tags};
}
