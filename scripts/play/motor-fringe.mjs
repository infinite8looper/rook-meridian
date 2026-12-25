import {locks} from './motor-kade-hair.mjs';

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
function ribbons(vertices,tri,tints,tangentsAt){
 const xyz=Float32Array.from(vertices),p=xyz.slice(),n=p.slice(),c=p.slice();
 const mesh={p,n,c,e:new Float32Array(p.length/3),castLit:true,castRevision:0,castIndex:Uint32Array.from(tri)};
 return {xyz,mesh,tints,axes:Float32Array.from(tangentsAt)};
}

function wave(){
 const vertices=[],tints=[],tangentsAt=[],tri=[],volume=[],steps=42;
 let seed=39831;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(const {name,density,light,split,paths} of locks)for(const [r,...path] of paths){
  const loose=name==='loose',down=name==='temple',sideburn=down||name==='hairline';
  // As in the paintings, measure the mass of the hair and the
  // outer flyaways separately. Keep both in the same depth pass.
  const body=name!=='loose'&&name!=='highlights';
  const count=Math.round(density*r);
  for(let s=0;s<count;s++){
   const stray=s<2&&split;
   const fraction=stray?1:random();
   const length=loose||stray?1:down?.47+.52*fraction:.77+.23*fraction;
   const line=Array.from({length:steps+1},(_,i)=>sample(path,length*i/steps));
   const tangents=line.map((p,i)=>unit(line[Math.min(steps,i+1)].map((x,k)=>x-line[Math.max(0,i-1)][k])));
   const phase=random()*2*Math.PI,fall=random(),v=2*random()-1;
   const offset=v*r,layer=r*(fall-.8)*.77;
   const tint=(.72+.53*random()**2)*(.80+fall*.27);
   const width=(loose?.79:down?.38:1)*(stray?.44:.36+.35*random());
   const strand=sideburn?.67:1;
   // Transport the ribbon across the part without flipping sides
   // when its tangent becomes parallel to the scalp normal.
   let prev;
   for(let i=0;i<=steps;i++){
    const t=i/steps,p=line[i],j=vertices.length/3;
    // Bring the shorter hairs in against the cheek above the ear.
    if(down){
     p[0]+=7*t;p[1]+=4*t;p[2]-=2.5*t;
    }
    const taper=Math.sin(Math.PI*t)**.58;
    const spread=.12+.87*Math.sin(Math.PI*t*.82);
    const tangent=tangents[i],radial=unit([p[0]*1.5,p[1]-.8,p[2]*.9]);
    let a=unit(cross(tangent,radial));
    if(prev){
     if(a[0]*prev[0]+a[1]*prev[1]+a[2]*prev[2]<0)a=a.map(x=>-x);
     a=unit(a.map((x,k)=>.24*x+.76*prev[k]));
    }
    const b=unit(cross(a,tangent));
    prev=a=unit(cross(tangent,b));
    const sweep=(offset+strand*(stray?10:2.0)*Math.sin(phase+t*6.8))*spread;
    const lift=(layer+strand*(stray?5:1.7)*Math.cos(phase+t*5.3))*spread;
    const pigment=tint*(.44+.56*taper)*light;
    for(const sign of [-1,1]){
     for(let k=0;k<3;k++)vertices.push((p[k]+a[k]*(sweep+sign*width*(.04+taper))+b[k]*lift)/1000+(k===1?1.6:0));
     tints.push(pigment);tangentsAt.push(...tangent);volume.push(body);
    }
    if(i)tri.push(j-2,j-1,j,j,j-1,j+1);
   }
  }
 }
 return {...ribbons(vertices,tri,tints,tangentsAt),volume:Uint8Array.from(volume)};
}
export function makeFringe(role){
 if(role==='kade')return wave();
 const vertices=[],tints=[],tangentsAt=[],tri=[],steps=27;
 let seed=71221;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(const [g,path] of [...paths[role],...temple[role]].entries()){
  const short=g>=paths[role].length;
  const outer=short&&(g===paths[role].length||g===paths[role].length+temple[role].length-1);
  const count=!short?30:outer?48:42;
  const blond=g<2||g===9||!outer&&short;
  for(let s=0;s<count;s++){
   const length=.61+.39*random();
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
   const x=(random()-.5)*21,y=(random()-.5)*12,phase=random()*6.28;
   const w=.108+.33*random()**2;
   const shine=.64+.93*random()**2;
   for(let i=0;i<=steps;i++){
    const t=i/steps,[a,b]=axes[i],p=line[i],j=vertices.length/3;
    const spread=.38+.7*Math.sin(Math.PI*t*.79);
    const taper=.08+.92*Math.sin(Math.PI*t)**.65;
    const wave=(3.8*Math.sin(phase+t*7.1)+1.6*Math.sin(.7*x+t*13))*spread;
    const pigment=(blond?.386:.265)*shine*(.28+.72*taper);
    const tangent=tangents[i];
    for(const sign of [-1,1]){
     for(let k=0;k<3;k++)vertices.push((p[k]+a[k]*(x*spread+wave+sign*w*taper)+b[k]*y*spread)/1000+(k===1?1.6:0));
     tints.push(pigment);tangentsAt.push(...tangent);
    }
    if(i)tri.push(j-2,j-1,j,j,j-1,j+1);
   }
  }
 }
 return ribbons(vertices,tri,tints,tangentsAt);
}
const cache=new WeakMap();
export function fittedHair(actor){
 return cache.get(actor);
}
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
  const light=(n[j]*key[0]+n[j+1]*key[1]+n[j+2]*key[2])/len;
  const rim=1-Math.abs((n[j]*dx+n[j+1]*dy+n[j+2]*dz)/len/Math.hypot(dx,dy,dz));
  // The highlight runs across the lock as the tangent rotates.
  // Shade both sides of a thin ribbon as one cylindrical fibre.
  const tx=A[0]*axes[j]+A[1]*axes[j+1]+A[2]*axes[j+2];
  const ty=A[4]*axes[j]+A[5]*axes[j+1]+A[6]*axes[j+2];
  const tz=A[8]*axes[j]+A[9]*axes[j+1]+A[10]*axes[j+2];
  const glance=tx*key[0]+ty*key[1]+tz*key[2]+(tx*dx+ty*dy+tz*dz)/Math.hypot(dx,dy,dz);
  const sheen=Math.exp(-4*glance*glance);
  if(m.role==='rook'){
   const lit=Math.max(0,light);
   const l=tints[j/3]*(.8+.28*lit+.31*sheen)+.68*rim*rim*lit;
   c[j]=l;c[j+1]=l*.718;c[j+2]=l*.52;
  }else{
   // A broad cool reflection from above and narrow backlit edges.
   // Compress the brightest fibres before converting to byte colour.
   const tint=tints[j/3],top=Math.max(0,n[j+1]/len);
   const sky=top**2*Math.exp(-4*(ty+.73*(tx*dx+ty*dy+tz*dz)/Math.hypot(dx,dy,dz))**2);
   const edge=Math.max(0,light+.17)**1.7*(.96+2.0*rim)*(.36+.62*sheen);
   const transmit=edge*(1-.44*top**3);
   const forward=Math.min(1,Math.max(0,(z-.095)/.04));
   const tone=tint*(.064+.026*sheen+1.13*transmit+.02*forward*Math.sqrt(Math.max(0,1-top**2)));
   const cool=tint*(sky*.145+.035+.07*Math.max(0,-light)*sheen);
   const fill=Math.max(0,(-n[j]*key[0]+n[j+1]*key[1]-n[j+2]*key[2])/len);
   const kick=fill**2*rim**2*tint*.48;
   const reduce=1/(1+.66*Math.max(0,tone+kick+cool-.6));
   c[j]=tone+cool+kick;c[j+1]=tone*.66+cool*.90+kick*.51;c[j+2]=tone*.42+cool+kick*.21;
   for(let k=0;k<3;k++)c[j+k]*=reduce;
  }
  for(let k=0;k<3;k++)n[j+k]/=len;
 }
 mesh.castRevision++;
 const layer={...draw,obj:{...draw.obj,m:mesh}};
 faces.push(layer);
 return layer;
}
