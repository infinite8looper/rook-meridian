import {depthField} from '../cast-strands.mjs';
import {nailSpace,fade,bell} from '../van-esch-hands.mjs';

// Use the last phalanx and the transverse span between fingers to
// identify the dorsal side in the closed grip. Fit the existing nail
// topology to that side of the neutral skin before articulating it.
export function plates(V,study,meshes){
 const surface=meshes.find(m=>m.kind==='hand');
 const {digits}=study.model[0].dyes.hands;
 return meshes.map(m=>{
  if(m.kind!=='nail'||!/^right-(index|middle|ring|pinky)$/.test(m.name))return m;
  const [a,b]=digits[m.name].slice(-2),t=V.unit(V.sub(b,a));
  const n=V.unit(V.cross([0,0,1],t)),u=V.cross(t,n);
  // Measured centre offsets from the distal axis on the 08 skin.
  // Choose beds with continuous support under the full outer ring.
  const [side,along]={
   'right-index':[-3.25,-2],'right-middle':[-2.25,-2],
   'right-ring':[-3,-1.5],'right-pinky':[-3.25,-2]
  }[m.name];
  const centre=V.add(V.mix(a,b,.607),V.add(V.mul(u,side),V.mul(t,along)));
  const frame={...m.frame,centre,t,n,u,width:1.12*m.frame.width,length:1.04*m.frame.length};
  const xyz=p=>[u,t,n].map(axis=>V.dot(axis,V.sub(p,centre)));
  const vertices=[],triangles=[],seen=new Map();
  for(const face of surface.triangles){
   if(!face.some(i=>Math.abs(surface.vertices[i][2]-centre[2])<12&&Math.abs(surface.vertices[i][1]-centre[1])<12&&Math.abs(surface.vertices[i][0]-centre[0])<12))continue;
   const q=face.map(i=>{
    if(!seen.has(i))seen.set(i,vertices.push(xyz(surface.vertices[i]))-1);
    return seen.get(i);
   });
   if(q.every(i=>vertices[i][2]<11.5&&vertices[i][2]>-2.1))triangles.push(q);
  }
  const sample=depthField({vertices,triangles});
  const depth=[];
  const cap=m.vertices.map(p=>{
   const [s,v,r]=nailSpace(m.frame,...p);
   const round=r>0?.2+.8*r/Math.hypot(s,v):1;
   const x=round*s*frame.width*(1+.04*v)/2,y=round*v*frame.length/2,z=sample(x,y);
   if(!Number.isFinite(z))throw Error('Uncovered plate '+m.name+' '+[s,v]);
   depth.push(z);
   const relief=.125+.315*(1-r*r)+.072*fade(v/.8)+.038*bell(s/.52);
   return V.add(centre,V.add(V.mul(u,x),V.add(V.mul(t,y),V.mul(n,z+relief))));
  });
  return {...m,frame,vertices:cap,bed:[Math.min(...depth),Math.max(...depth)]};
 });
}
