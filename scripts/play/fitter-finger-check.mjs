// Check both sides of every marker along the front-to-back axis. Keep
// the thumb and palm as separate intervals where the line cuts both.
const round=x=>+x.toFixed(3);
function scan(skin){
 const rows=new Map();
 for(const t of skin.triangles){
  const [a,b,c]=t.map(i=>skin.vertices[i]);
  if(Math.min(a[1],b[1],c[1])>1450)continue;
  const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-vx*uy;
  if(det===0)continue;
  const face={a,ux,uy,vx,vy,det,dz:[b[2]-a[2],c[2]-a[2]]};
  const y1=Math.floor(Math.max(a[1],b[1],c[1])/6);
  for(let r=Math.floor(Math.min(a[1],b[1],c[1])/6);r<=y1;r++){
   if(!rows.has(r))rows.set(r,[]);
   rows.get(r).push(face);
  }
 }
 return point=>{
  const [x,y,z]=point,hits=[];
  for(const {a,ux,uy,vx,vy,det,dz} of rows.get(Math.floor(y/6))??[]){
   const u=((x-a[0])*vy-(y-a[1])*vx)/det,v=(ux*(y-a[1])-uy*(x-a[0]))/det;
   if(u>=0&&v>=0&&u+v<=1)hits.push(a[2]+u*dz[0]+v*dz[1]);
  }
  hits.sort((a,b)=>a-b);
  const cuts=hits.filter((d,i)=>!i||d-hits[i-1]>1e-7);
  const gap=Math.min(...cuts.map(d=>Math.abs(d-z)));
  const inside=cuts.length%2===0&&cuts.filter(d=>d<z).length%2===1&&gap>1e-7;
  return {inside,gap:cuts.length?round(gap):null,...inside?{}:{point:point.map(round),intersectionsZ:cuts.map(round)}};
 };
}

export function fitterFingerCheck(skin,joints){
 const probe=scan(skin),result={};
 for(const side of ['left','right']){
  const fingers={},pose={};
  for(const name of ['shoulder','elbow','wrist','hip','knee','ankle']){
   const j=joints[side+'-'+name];
   pose[name]=probe(j.rest??j.xyz);
  }
  const names=['thumb','index','middle','ring','pinky'];
  for(const [index,name] of names.entries()){
   const chain=skin.digits[side+'-'+name],lengthsMm=[],samples=[],failures=[];
   if(chain.length!==4)throw Error('Expected four joints for '+name);
   for(const [i,p] of chain.entries()){
    const q=joints[side+'-hand-'+(1+index*4+i)].rest;
    if(!q||q.some((v,j)=>p[j]!==v))throw Error('Fitter marker drift '+name);
    if(i<3)lengthsMm.push(round(Math.hypot(...p.map((x,j)=>chain[i+1][j]-x))));
    for(let k=0;k<(i<3?4:1);k++){
     const at=k?p.map((x,j)=>x+k*.25*(chain[i+1][j]-x)):p;
     const {inside,...r}=probe(at);
     samples.push(r.gap);
     if(!inside)failures.push({station:i+k*.25,...r});
    }
   }
   fingers[name]={samples:samples.length,outside:failures.length,minZGapMm:samples.includes(null)?null:Math.min(...samples),lengthsMm,failures};
  }
  result[side]={pose,fingers};
 }
 return result;
}
