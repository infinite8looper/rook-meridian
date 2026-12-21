// Centre lines in mm, relative to (0, 1600, 0) on each fitted skull.
// The outer sweeps wrap over the temple. The shorter locks break up
// the junction between the scalp cap and the inside of the wave.
const paths={
 rook:[
  [[24,110,87],[38,120,119],[55,103,132],[66,78,137],[73,57,124],[81,39,102]],
  [[26,112,82],[42,117,110],[59,110,128],[68,87,133],[74,66,125],[92,53,96]],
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
  [[-27,69,89],[-43,80,110],[-66,65,103],[-83,44,85],[-92,38,59],[-90,45,22]],
  [[-51,85,85],[-71,66,96],[-82,37,79],[-85,33,51],[-89,41,32],[-92,48,0]],
  [[-31,106,86],[-56,114,99],[-80,101,78],[-95,81,43],[-103,74,14],[-85,57,-33]],
  [[-10,93,99],[6,112,117],[41,100,128],[64,77,128],[81,45,113]],
  [[-78,44,64],[-84,37,58],[-81,30,43],[-74,32,27],[-68,40,8]]
 ]
};
function sample(path,t){
 const q=t*(path.length-1),i=Math.min(path.length-2,Math.floor(q)),u=q-i;
 const a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],d=path[Math.min(path.length-1,i+2)];
 return b.map((x,k)=>x+.5*u*(c[k]-a[k]+u*(2*a[k]-5*x+4*c[k]-d[k]+u*(3*(x-c[k])+d[k]-a[k]))));
}
const unit=v=>{const len=Math.hypot(...v);return v.map(x=>x/len)};
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
// Short fans at the temple. Bend back from the part toward the
// front edge of the ear and taper against the cheek.
const temple={
 kade:[
  [[-61,61,86],[-74,39,69],[-77,23,49],[-73,19,30],[-64,28,11]],
  [[-76,50,71],[-79,30,57],[-79,14,44],[-78,18,25],[-74,26,8]],
  [[-78,40,65],[-78,24,53],[-72,6,47],[-72,5,32],[-69,17,22]],
  [[-75,32,62],[-75,16,49],[-69,3,50],[-69,-3,39],[-65,7,31]],
  [[-71,22,61],[-69,12,55],[-65,-1,52],[-61,-5,48],[-57,-13,42]]
 ],
 rook:[
  [[82,43,65],[89,24,48],[88,15,29],[86,16,11],[83,22,-8]],
  [[6,94,109],[18,115,126],[42,106,139],[58,79,138],[64,55,125],[59,44,119]],
  [[31,104,98],[52,108,119],[72,95,131],[88,70,115],[105,60,85],[111,76,57]],
  [[94,95,60],[111,72,52],[122,52,22],[119,47,-9],[102,36,-46]],
  [[41,121,78],[62,118,99],[92,81,97],[114,60,53],[121,48,8]],
  [[4,91,107],[23,117,131],[46,112,146],[57,96,146],[58,62,140],[72,35,121]],
  [[-9,99,101],[15,115,128],[33,117,139],[47,93,140],[47,57,138],[55,35,126]],
  [[13,113,101],[36,130,127],[63,122,130],[86,100,116],[112,91,68],[122,101,29]],
  [[37,103,40],[70,131,69],[92,115,64],[117,93,38],[128,86,-3],[115,97,-35],[90,113,-57]],
  [[15,98,65],[43,137,78],[65,148,47],[85,142,19],[106,128,-3],[107,110,-27],[98,87,-59]],
  [[72,38,107],[81,49,94],[92,56,68],[99,49,37],[108,22,4],[102,11,-19]],
  [[76,57,92],[92,37,72],[104,25,39],[109,27,7],[106,38,-28],[89,28,-60]],
  [[74,33,65],[84,17,56],[81,9,43],[77,1,39],[69,-13,43]]
 ]
};
export function makeFringe(role){
 const rook=role==='rook',vertices=[],tints=[],tangentsAt=[],tri=[],steps=27;
 let seed=71221;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(const [g,path] of [...paths[role],...temple[role]].entries()){
  const short=g>=paths[role].length;
  const outer=short&&(g===paths[role].length||g===paths[role].length+temple[role].length-1);
  const count=!short?30:rook?(outer?48:42):g===paths[role].length+4?8:46;
  const blond=rook&&(g<2||g===9||short&&!outer);
  for(let s=0;s<count;s++){
   const length=rook?.61+.39*random():.77+.23*random();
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
   const x=(random()-.5)*(short?(rook?21:11):21),y=(random()-.5)*(short&&!rook?6:12),phase=random()*6.28;
   const w=(short&&!rook?.35:.108)+.33*random()**2;
   const shine=rook?.64+.93*random()**2:.76+.84*random()**2;
   for(let i=0;i<=steps;i++){
    const t=i/steps,[a,b]=axes[i],p=line[i],j=vertices.length/3;
    const spread=.38+.7*Math.sin(Math.PI*t*.79);
    const taper=.08+.92*Math.sin(Math.PI*t)**.65;
    const wave=rook?(3.8*Math.sin(phase+t*7.1)+1.6*Math.sin(.7*x+t*13))*spread:
     (short?1.5:3.1)*Math.sin(phase+t*7.1)*spread;
    const pigment=(rook?(blond?.386:.265):.185)*shine*(rook?.28+.72*taper:.50+.50*taper);
    const tangent=tangents[i];
    for(const sign of [-1,1]){
     for(let k=0;k<3;k++)vertices.push((p[k]+a[k]*(x*spread+wave+sign*w*taper)+b[k]*y*spread)/1000+(k===1?1.6:0));
     tints.push(pigment);tangentsAt.push(...tangent);
    }
    if(i)tri.push(j-2,j-1,j,j,j-1,j+1);
   }
  }
 }
 const xyz=Float32Array.from(vertices),p=xyz.slice(),n=p.slice(),c=p.slice();
 const mesh={p,n,c,e:new Float32Array(p.length/3),castLit:true,castRevision:0,castIndex:Uint32Array.from(tri)};
 return {xyz,mesh,tints,axes:Float32Array.from(tangentsAt)};
}
const cache=new WeakMap();
export function dressFringe(m,faces,key,eye){
 const draw=faces.find(d=>d.obj?.m===m.mesh);
 if(!draw||!m.groom)return;
 if(!cache.has(m))cache.set(m,makeFringe(m.role));
 const {xyz,mesh,tints,axes}=cache.get(m),{p,n,c}=mesh,A=m.frames[1];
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
  // The highlight runs across the lock as the tangent rotates.
  // Shade both sides of a thin ribbon as one cylindrical fibre.
  const tx=A[0]*axes[j]+A[1]*axes[j+1]+A[2]*axes[j+2];
  const ty=A[4]*axes[j]+A[5]*axes[j+1]+A[6]*axes[j+2];
  const tz=A[8]*axes[j]+A[9]*axes[j+1]+A[10]*axes[j+2];
  const glance=tx*key[0]+ty*key[1]+tz*key[2]+(tx*dx+ty*dy+tz*dz)/Math.hypot(dx,dy,dz);
  const sheen=Math.exp(-4*glance*glance);
  const l=tints[j/3]*(.8+.28*lit+.31*sheen)+.68*rim*rim*lit;
  c[j]=l;c[j+1]=l*.718;c[j+2]=l*.52;
  for(let k=0;k<3;k++)n[j+k]/=len;
 }
 mesh.castRevision++;
 faces.push({...draw,obj:{...draw.obj,m:mesh}});
}
