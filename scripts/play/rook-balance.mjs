import {transformSurface} from './studio-volume.mjs';
// Neutral study. Pair the original donor positions, before asymmetric
// painting, poses, subdivision or silhouette optimization. UV seams can
// give one anatomical point several indices, all at the same position.
const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export function balanceFace(head,donor,ears=false){
 pairFace(head,donor,(x,y,z,p,i,j)=>{
  const gate=ramp(1462,1490,y)*ramp(1705,1660,y)*ramp(-28,17,z);
  const mouth=ramp(46,28,x)*ramp(73,88,z)*ramp(1510,1529,y)*ramp(1565,1549,y);
  // Extend the paired surface through the helix, easing back into
  // the skull. The preceding fit stops short of the outer ear.
  const ear=ears?ramp(64,82,x)*ramp(-60,-33,z)*ramp(1532,1559,y)*ramp(1640,1610,y):0;
  const strength=Math.max(ear,gate)*(1-mouth);
  const cheek=ramp(46,81,x)*ramp(1660,1604,y)*ramp(1530,1582,y)*ramp(-12,28,z);
  const target=[(p[i]-p[j])*.5*(1-.036*cheek),(p[i+1]+p[j+1])*.5,(p[i+2]+p[j+2])*.5];
  if(ear){
   // The curved lower rim turns back towards the neck. Local offsets
   // here are in mm on the neutral actor, converted to donor units.
   const rim=ear*ramp(77,91,x)*ramp(15,-4,z);
   target[0]+=Math.sign(target[0])*rim*1.2/836;
   const lobe=ear*ramp(71,85,x)*ramp(15,1,z)*ramp(1580,1559,y);
   target[1]-=lobe*(4.4-.068*(x-82)**2-.016*(z+4)**2)/836;
   target[0]+=Math.sign(target[0])*lobe*(.9-.35*(x-82))/836;
   target[2]-=(rim*2.5+lobe*4.8)/836;
  }
  return {target,strength};
 });
}

// Restore bilateral structure after fitting the separate jacket and nape.
// The original pass deliberately eased off around the mouth. In a closed,
// neutral expression, pair the chin, lips and temples too. Preserve width,
// the sculpted ear rim and the cheek reduction already applied above.
export function settleFace(head,donor){
 pairFace(head,donor,(x,y,z,p,i,j)=>{
  const strength=ramp(1468,1490,y)*ramp(1688,1650,y)*ramp(-50,-16,z);
  const target=[(p[i]-p[j])*.5,(p[i+1]+p[j+1])*.5,(p[i+2]+p[j+2])*.5];
  return {target,strength};
 });
}

// Carry the reflection past the helix into the attachment to the skull.
// Taper within the scalp, away from both the lower lobe and the nape.
export function settleEars(head,donor){
 pairFace(head,donor,(x,y,z,p,i,j)=>{
  const strength=ramp(48,66,x)*ramp(-75,-45,z)*ramp(1518,1540,y)*ramp(1640,1610,y)*ramp(44,20,z);
  const target=[(p[i]-p[j])*.5,(p[i+1]+p[j+1])*.5,(p[i+2]+p[j+2])*.5];
  return {target,strength};
 });
}

function pairFace(head,donor,placement){
 const m=head.obj.m,p=m.p.slice(),ids=m.headFaces;
 const slots=new Map(),opposite=new Map(),base=donor.length/8;
 const xyz=(v,s)=>[s*donor[8*v],donor[8*v+1],donor[8*v+2]].join('/');
 for(let j=0;j<ids.length;j++){
  const v=ids[j];if(v>=base)continue;
  const key=xyz(v,1);
  slots.set(key,j*3);
  opposite.set(key,xyz(v,-1));
 }
 const changes=new Map();
 for(const [key,i] of slots){
  const j=slots.get(opposite.get(key));
  if(j===undefined)throw Error('Missing paired face vertex');
  const x=Math.abs(p[i]-p[j])*418,y=(p[i+1]+p[j+1])*418+1484,z=(p[i+2]+p[j+2])*418;
  const {target,strength}=placement(x,y,z,p,i,j);
  const delta=target.map((x,k)=>(x-p[i+k])*strength);
  changes.set(key,delta);
 }
 for(let at=0;at<ids.length;at++){
  const v=ids[at],i=3*at;
  if(v<base){
   const key=xyz(v,1),delta=changes.get(key);
   for(let k=0;k<3;k++)p[i+k]+=delta[k];
  }else{
   const t=(v-base)*2;
   const a=changes.get(xyz(m.faceEdges[t],1)),b=changes.get(xyz(m.faceEdges[t+1],1));
   for(let k=0;k<3;k++)p[i+k]+=(a[k]+b[k])*.5;
  }
 }
 updateNormals(head,p);
}

// The lip refinements use curved interpolation. Pair the new points by
// their donor edge, even across duplicated UV seams and reversed winding.
// Matching the original vertices alone leaves the curve offsets asymmetric.
export function pairLipEdges(head,donor){
 const m=head.obj.m,{headFaces:ids,faceEdges:edges}=m,p=m.p.slice(),base=donor.length/8;
 const point=(v,s)=>[s*donor[8*v],donor[8*v+1],donor[8*v+2]].join('/');
 const edge=(v,s)=>{
  const k=2*(v-base);
  if(k+1>=edges.length||edges[k]>=base||edges[k+1]>=base)throw Error('Invalid lip edge');
  return [point(edges[k],s),point(edges[k+1],s)].sort().join(';');
 };
 const slots=new Map(),pairs=[];
 for(let i=0;i<ids.length;i++)if(ids[i]>=base)slots.set(edge(ids[i],1),3*i);
 for(let k=0;k<ids.length;k++)if(ids[k]>=base){
  const i=3*k,j=slots.get(edge(ids[k],-1));
  if(j===undefined)throw Error('Missing reflected lip edge');
  if(i===slots.get(edge(ids[k],1))&&i>=j)pairs.push([i,j]);
  p[i]=(m.p[i]-m.p[j])*.5;
  p[i+1]=(m.p[i+1]+m.p[j+1])*.5;
  p[i+2]=(m.p[i+2]+m.p[j+2])*.5;
 }
 const peak=q=>pairs.reduce((d,[i,j])=>Math.max(d,836*Math.hypot(q[i]+q[j],q[i+1]-q[j+1],q[i+2]-q[j+2])),0);
 updateNormals(head,p);
 return {pairs:pairs.length,before:peak(m.p),peak};
}

function updateNormals(head,p){
 const m=head.obj.m,ids=m.headFaces,n=m.n.slice();
 // Carry smooth normals through each triangle's deformation. Average
 // the change across incidences, retaining the donor's crease normals.
 const acc=new Map();
 for(let i=0;i<ids.length*3;i+=9){
  const normal=a=>{
   const u=a[i+3]-a[i],v=a[i+4]-a[i+1],w=a[i+5]-a[i+2];
   const r=a[i+6]-a[i],s=a[i+7]-a[i+1],t=a[i+8]-a[i+2];
   return [v*t-w*s,w*r-u*t,u*s-v*r];
  };
  const a=normal(m.p),b=normal(p);
  for(let k=i;k<i+9;k+=3){
   const key=ids[k/3],q=acc.get(key)||[0,0,0,0];
   const len=Math.hypot(...a),size=Math.hypot(...b);
   if(!(size>0&&len>0))continue;
   const sign=Math.sign(a[0]*n[k]+a[1]*n[k+1]+a[2]*n[k+2]);
   for(let c=0;c<3;c++)q[c]+=sign*(b[c]*len/size-a[c]);
   q[3]+=len;acc.set(key,q);
  }
 }
 for(let i=0;i<ids.length;i++){
  const q=acc.get(ids[i]);if(!q)continue;
  for(let j=0;j<3;j++)n[3*i+j]+=q[j]/q[3];
  const len=Math.hypot(n[3*i],n[3*i+1],n[3*i+2])||1;
  for(let j=0;j<3;j++)n[3*i+j]/=len;
 }
 head.obj.m={...m,p,n};
}

// Sweep the exposed forearm along the radius and ulna, with the original
// 16 x 64 topology. Keep every painted seam and the separate printed band.
// Local ring height, X and Z centre, transverse and sagittal radii (mm).
const rings=[
 [-20,236,32,13,13],[-15,237,31,21,22],[-10,237,30,23,26],
 [-6,237.5,29,24,27],[0,238,28,24,27.5],[8,238.7,26,24,27.5],
 [16,239,23,26,29],[30,238,18,27,30],[49,236,11,29,32],
 [70,234,3,32,34],[96,231,-7,36,38],[124,228,-17,41,42],
 [145,226,-25,41,40],[166,224,-33,40,38],[187,223,-41,39,38],[210,222,-48,33,32]
];
function oval(row,i){
 const [t,x,z,w,d]=rings[row],theta=i*Math.PI/32;
 const up=ramp(12,161,t);
 const c=Math.cos(theta),s=Math.sin(theta);
 const relief=1+.027*up*Math.cos(3*theta+.009*t)+.014*Math.sin(theta*2)*ramp(105,30,t);
 const dx=w*c*relief,dz=d*s*relief;
 return [x+dx,882+t+(.22+.1*up)*dz-(.14-.08*up)*dx,z+dz];
}
function sweepArm(arm){
 const m=arm.obj.m,p=m.p.slice(),n=m.n.slice(),last=rings.length-1;
 const originals=new Map();
 const start=m.e.indexOf(0);
 if(start!==last*64*6+2*61*3)throw Error('Unexpected standing wrist');
 const ringsByPoint=new Map();
 for(let row=0;row<=last;row++)for(let i=0;i<64;i++){
  const point=oval(row,i);
  const a=oval(Math.max(0,row-1),i),b=oval(Math.min(last,row+1),i);
  const c=oval(row,(i+63)%64),d=oval(row,(i+1)%64);
  const axis=b.map((v,j)=>v-a[j]),arc=d.map((v,j)=>v-c[j]);
  const raw=axis.map((_,j)=>axis[(j+1)%3]*arc[(j+2)%3]-axis[(j+2)%3]*arc[(j+1)%3]);
  const normal=raw.map(v=>v/Math.hypot(...raw));
  const local=arm.basis.map((u,j)=>u.reduce((v,k,h)=>v+k*(point[h]*.001-arm.pos[h]),0)/arm.scale[j]);
  const light=arm.basis.map(u=>u.reduce((v,k,h)=>v+k*normal[h],0));
  ringsByPoint.set(row*64+i,{local,light});
 }
 const key=i=>[m.p[i],m.p[i+1],m.p[i+2]].join('/');
 function write(j,v){
  p.set(v.local,j);n.set(v.light,j);
 }
 let j=0;
 for(let row=0;row<last;row++)for(let k=0;k<64;k++){
  const a=row*64+k,b=row*64+(k+1)%64;
  for(const at of [a,a+64,b+64,a,b+64,b]){
   const v=ringsByPoint.get(at);
   originals.set(key(j),v);write(j,v);j+=3;
  }
 }
 for(;j<start*3;j+=3)write(j,originals.get(key(j)));
 arm.obj.m={...m,p,n};
}
export function forearm(draws,source){
 const arm=draws.find(d=>d.key.includes('forearm rook1 rolled wrist'));
 sweepArm(arm);
 // Attach the uncompressed turned cuff to the same axis as the lower
 // arm, preserving the sewn welt and broken thread on its original rim.
 const roll=draws.find(d=>d.key.endsWith('rook1 rolled'));
 if(roll.obj.m.e.length!==source.e.length)throw Error('Rolled sleeve topology changed');
 roll.obj.m={...roll.obj.m,p:source.p.slice(),n:source.n.slice()};
 const unit=u=>u.map(x=>x/Math.hypot(...u));
 const cross=(a,b)=>a.map((_,j)=>a[(j+1)%3]*b[(j+2)%3]-a[(j+2)%3]*b[(j+1)%3]);
 const axis=unit([-.065,1,-.338]),right=unit(cross(axis,[0,0,1]));
 roll.basis=[right,axis,cross(right,axis)];
 roll.scale=[1.065,.917,1.124];
 roll.pos=[.223,1.118,-.051];
 const sleeve=draws.filter(d=>d.key.includes('arrival sleeve rook1 '));
 transformSurface(sleeve,(x,y,z,q)=>{
  const band=ramp(1200,1115,y);
  q[0]=x+band*(221+.79*(x-225)-x);
  q[1]=y;
  q[2]=z+band*(-51+.76*(z+60)-z);
  return q;
 });
 // Move the elbow along a common curve. Keep the band on the hand.
 transformSurface([arm,roll,...sleeve],(x,y,z,q)=>{
  const weight=ramp(898,1085,y)*ramp(1240,1145,y);
  q[0]=x-5*weight;q[1]=y;q[2]=z+13*weight;
  return q;
 });
}

export function soles(draws){
 transformSurface(draws.filter(d=>d.key.includes('arrival boot ')),(x,y,z,q)=>{
  const toe=ramp(5,122,z)*ramp(115,53,y),s=Math.sign(x);
  const medial=ramp(224,124,Math.abs(x)),front=ramp(60,130,z);
  q[0]=x-s*(toe*(1+12*medial)+ramp(0,-63,z)*ramp(116,65,y));
  q[1]=y;
  q[2]=z+toe*(3+2*medial)*front;
  return q;
 });
}

// Measure both meshes on exactly the same donor pairs. A painted seam
// contributes one sample regardless of its number of incident faces.
// Values are local mm relative to the neutral head pivot.
export function facialResiduals(before,after,donor,includeEars=false){
 const samples=new Map(),p=before.p,q=after.p;
 const bounds={
  brow:(x,y,z)=>y>1592&&y<=1640&&x<59&&z>38,
  nose:(x,y,z)=>x<36&&y>1545&&y<=1615&&z>85,
  jaw:(x,y,z)=>y>=1490&&y<1540&&x>=28&&z>=17,
  chin:(x,y,z)=>y>=1490&&y<=1520&&x<28&&z>55,
  mouth:(x,y,z)=>y>1520&&y<=1565&&x<=45&&z>73,
  temples:(x,y,z)=>y>=1560&&y<=1640&&x>=57&&z>=-15&&z<17,
  cheeks:(x,y,z)=>x>=49&&z>=17&&y>=1500&&y<=1640
 };
 if(includeEars)bounds.ears=(x,y,z)=>y>=1540&&y<=1610&&z>=-45&&z<17&&x>70;
 if(after.headFaces!==before.headFaces||p.length!==q.length)throw Error('Expected matching face topology');
 const report=Object.fromEntries(Object.keys(bounds).map(key=>[key,{pairs:0,before:0,after:0}]));
 for(let i=0;i<before.headFaces.length;i++){
  const at=before.headFaces[i]*8;
  if(at<donor.length)samples.set([donor[at],donor[at+1],donor[at+2]].join('/'),3*i);
 }
 for(const [key,i] of samples){
  const [a,b,c]=key.split('/').map(Number);
  if(a<=0)continue;
  const j=samples.get([-a,b,c].join('/'));
  if(j===undefined)throw Error('Missing opposite facial vertex');
  const x=Math.abs(p[i]-p[j])*418,y=(p[i+1]+p[j+1])*418+1484,z=(p[i+2]+p[j+2])*418;
  const difference=v=>836*Math.hypot(v[i]+v[j],v[i+1]-v[j+1],v[i+2]-v[j+2]);
  for(const [id,inside] of Object.entries(bounds))if(inside(x,y,z)){
   const row=report[id];
   row.pairs++;
   row.before=Math.max(row.before,difference(p));
   row.after=Math.max(row.after,difference(q));
  }
 }
 return report;
}
