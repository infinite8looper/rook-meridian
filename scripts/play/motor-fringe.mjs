// Centre lines in mm, relative to (0, 1600, 0) on each fitted skull.
// The outer sweeps wrap over the temple. The shorter locks break up
// the junction between the scalp cap and the inside of the wave.
const paths={
 rook:[
  [[27,111,75],[45,115,121],[65,91,132],[68,68,136],[59,38,129]],
  [[21,112,79],[34,121,110],[52,115,128],[64,87,134],[64,50,131]],
  [[64,103,78],[82,88,107],[96,64,97],[104,44,75],[102,25,47],[96,21,21]],
  [[70,85,85],[96,67,103],[106,48,84],[108,38,49],[121,33,14],[119,21,-21]],
  [[89,59,32],[110,47,64],[102,33,57],[91,15,45],[82,1,37]],
  [[69,104,23],[90,96,65],[106,67,64],[118,49,33],[121,53,-5],[98,71,-42]],
  [[12,119,55],[51,128,77],[78,116,72],[94,101,46],[105,93,4],[90,107,-13]],
  [[96,56,53],[118,44,31],[128,34,-4],[126,45,-44],[92,38,-84]],
  [[98,88,-21],[121,69,-16],[125,56,-39],[105,66,-66],[78,45,-98]],
  [[-22,95,86],[-30,107,116],[-37,86,129],[-38,63,129],[-34,45,119]]
 ],
 kade:[
  [[-28,92,95],[-17,81,121],[4,68,131],[25,52,131],[44,29,120],[54,13,113]],
  [[-33,91,94],[-10,87,122],[14,62,122],[33,43,117],[51,20,102]],
  [[-39,97,84],[-26,101,119],[0,93,135],[29,73,142],[56,50,133],[82,19,109]],
  [[-27,69,89],[-43,80,110],[-66,65,103],[-83,44,85],[-92,32,59],[-96,35,26]],
  [[-51,85,85],[-71,66,96],[-82,37,79],[-85,29,51],[-94,36,32],[-95,44,0]],
  [[-31,106,86],[-56,114,99],[-80,101,78],[-95,81,43],[-103,74,14],[-85,57,-33]],
  [[-10,93,99],[6,112,117],[41,100,128],[64,77,128],[81,45,113]],
  [[-80,39,53],[-89,30,53],[-81,18,32],[-73,-3,25],[-68,-12,17]]
 ]
};
function sample(path,t){
 const q=t*(path.length-1),i=Math.min(path.length-2,Math.floor(q)),u=q-i;
 const a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],d=path[Math.min(path.length-1,i+2)];
 return b.map((x,k)=>x+.5*u*(c[k]-a[k]+u*(2*a[k]-5*x+4*c[k]-d[k]+u*(3*(x-c[k])+d[k]-a[k]))));
}
const unit=v=>{const len=Math.hypot(...v);return v.map(x=>x/len)};
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
export function makeFringe(role){
 const rook=role==='rook',vertices=[],tints=[],tri=[],steps=27;
 let seed=71221;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(const [g,path] of paths[role].entries()){
  for(let s=0;s<30;s++){
   const length=.77+.23*random();
   const line=Array.from({length:steps+1},(_,i)=>sample(path,length*i/steps));
   const tangents=line.map((p,i)=>unit(line[Math.min(steps,i+1)].map((x,k)=>x-line[Math.max(0,i-1)][k])));
   // Parallel transport prevents a ribbon from reversing halfway
   // around a bend. Taper the root and the tip without zero-area faces.
   let side=unit(cross(tangents[0],line[0]));
   const axes=tangents.map(t=>{
    const n=unit(cross(side,t));
    side=unit(cross(t,n));
    return [side,n];
   });
   const x=(random()-.5)*21,y=(random()-.5)*11,phase=random()*6.28;
   const w=.11+.38*random()**2,shine=.76+.84*random()**2;
   for(let i=0;i<=steps;i++){
    const t=i/steps,[a,b]=axes[i],p=line[i],j=vertices.length/3;
    const spread=.38+.7*Math.sin(Math.PI*t*.79);
    const taper=.08+.92*Math.sin(Math.PI*t)**.65;
    const wave=3.1*Math.sin(phase+t*7.1)*spread;
    const pigment=(rook?(g<2||g===9?.411:.265):.185)*shine*(.62+.38*taper);
    for(const sign of [-1,1]){
     for(let k=0;k<3;k++)vertices.push((p[k]+a[k]*(x*spread+wave+sign*w*taper)+b[k]*y*spread)/1000+(k===1?1.6:0));
     tints.push(pigment);
    }
    if(i)tri.push(j-2,j-1,j,j,j-1,j+1);
   }
  }
 }
 const xyz=Float32Array.from(vertices),p=xyz.slice(),n=p.slice(),c=p.slice();
 const mesh={p,n,c,e:new Float32Array(p.length/3),castLit:true,castRevision:0,castIndex:Uint32Array.from(tri)};
 return {xyz,mesh,tints};
}
const cache=new WeakMap();
export function dressFringe(m,faces,key,eye){
 const draw=faces.find(d=>d.obj?.m===m.mesh);
 if(!draw||!m.groom)return;
 if(!cache.has(m))cache.set(m,makeFringe(m.role));
 const {xyz,mesh,tints}=cache.get(m),{p,n,c}=mesh,A=m.frames[1];
 for(let j=0;j<p.length;j+=3){
  const x=xyz[j],y=xyz[j+1],z=xyz[j+2];
  for(let k=0;k<3;k++){
   const i=k*4;
   p[j+k]=A[i]*x+A[i+1]*y+A[i+2]*z+A[i+3];
   n[j+k]=A[i]*x+A[i+1]*(y-1.6)+A[i+2]*z;
  }
  const len=Math.hypot(n[j],n[j+1],n[j+2]);
  const dx=eye[0]-p[j],dy=eye[1]-p[j+1],dz=eye[2]-p[j+2];
  const lit=Math.max(0,(n[j]*key[0]+n[j+1]*key[1]+n[j+2]*key[2])/len);
  const rim=1-Math.abs((n[j]*dx+n[j+1]*dy+n[j+2]*dz)/len/Math.hypot(dx,dy,dz));
  const l=tints[j/3]*(.9+.4*lit)+.72*rim*rim*lit;
  c[j]=l;c[j+1]=l*.718;c[j+2]=l*.52;
  for(let k=0;k<3;k++)n[j+k]/=len;
 }
 mesh.castRevision++;
 faces.push({...draw,obj:{...draw.obj,m:mesh}});
}
