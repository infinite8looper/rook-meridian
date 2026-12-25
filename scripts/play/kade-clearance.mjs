// Project the trouser triangles onto the sagittal plane. For every
// hand vertex, compare x with the outermost cloth at that exact y,z.
// A negative value means the cloth extends past the skin. This is a
// lateral clearance sample, not a general mesh intersection test.
export function handClearance(parts){
 const hands=parts.find(m=>m.name==='Kade head and hands');
 const result={};
 for(const s of [1,-1]){
  const bins=new Map();
  for(const mesh of parts)if(mesh.layer==='trousers'){
   for(const ids of mesh.triangles){
    const [a,b,c]=ids.map(i=>mesh.vertices[i]);
    if(Math.max(a[0]*s,b[0]*s,c[0]*s)<140)continue;
    const low=Math.max(68,Math.floor(Math.min(a[1],b[1],c[1])/10));
    const high=Math.min(88,Math.floor(Math.max(a[1],b[1],c[1])/10));
    if(low>high)continue;
    const u=b[1]-a[1],v=b[2]-a[2],l=c[1]-a[1],r=c[2]-a[2],det=u*r-v*l;
    if(!det)continue;
    const triangle={a,b,c,u,v,l,r,det,name:mesh.name};
    for(let k=low;k<=high;k++){
     if(!bins.has(k))bins.set(k,[]);
     bins.get(k).push(triangle);
    }
   }
  }
  let min=Infinity,inside=0,samples=0,piece;
  for(const [x,y,z] of hands.vertices){
   if(x*s<140||y<680||y>=890)continue;
   let surface=-Infinity,name;
   for(const {a,b,c,u,v,l,r,det,name:key} of bins.get(Math.floor(y/10))||[]){
    const e=((y-a[1])*r-(z-a[2])*l)/det,f=((z-a[2])*u-(y-a[1])*v)/det;
    if(e<0||f<0||e+f>1)continue;
    const q=s*(a[0]+e*(b[0]-a[0])+f*(c[0]-a[0]));
    if(q>surface){surface=q;name=key}
   }
   if(surface===-Infinity)continue;
   const gap=x*s-surface;
   samples++;
   if(gap<0)inside++;
   if(gap<min){min=gap;piece=name}
  }
  if(!samples)throw Error('Missing hand or trouser samples');
  result[s>0?'right':'left']={samples,inside,minMM:+min.toFixed(3),piece};
 }
 return result;
}
