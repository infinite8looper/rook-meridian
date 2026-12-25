import {fitRing} from './tailor-stance.mjs';

function observed(picks,y){
 if(!picks||y<picks[0][0]||y>picks.at(-1)[0])return;
 const i=picks.findIndex(p=>p[0]>=y);
 if(!i)return picks[0][1];
 const [lo,x]=picks[i-1],[hi,z]=picks[i];
 return x+(z-x)*(y-lo)/(hi-lo);
}

// The rolled and long sleeves require distinct inside seam traces.
// Never substitute the far side of the jacket for an occluded arm.
export function measureArms(pieces,views,arms,project){
 for(const p of pieces){
  if(!/sleeve|cuff|forearm|Admission band/.test(p.name))continue;
  const right=!p.name.startsWith('Left'),side=right?'Right':'Left';
  const traces=arms[side];
  const cameras=['body-1',right?'body-3':'body-5','body-2','body-4','body-6','rear-1'].map(k=>views[k]);
  if(arms.tilt[p.name])p.tilt=arms.tilt[p.name];
  for(const r of p.rings){
   if(r.row<150)continue;
   const pick=(v,y,_,edge)=>{
    if(v.name==='body-1')return r.front.edges[edge];
    if(v.name===r.profile)return r.side.basis[edge]==='estimated'?undefined:r.side.edges[edge];
    const outer=Number(right!==(v.cos>0));
    if(edge!==outer)return observed(traces[v.name],y);
    const row=v.mask.subarray(y*v.width,(y+1)*v.width);
    const x=edge?row.lastIndexOf(1)+1:row.indexOf(1);
    if(x>0&&x<v.width)return x;
   };
   const {params:[x,z,a,b,c],observations}=fitRing(cameras,r,right,project,pick);
   r.center=[x,r.center[1],z];r.width=2*a;r.depth=2*Math.hypot(b,c);
   r.shear=c/Math.hypot(b,c);
   r.observations=observations;
  }
 }
}

// Fit nested material to the same sheared cross-sections that generate
// the cuff. Include a short transition on each side of the overlap.
function seat(p,cover,margin){
 const rows=cover.rings,[dx,dz]=cover.tilt;
 let h=p[1],cx,cz,w,d,shear;
 for(let step=0;step<4;step++){
  let i=1;
  while(i<rows.length-1&&rows[i].center[1]>h)i++;
  const a=rows[i-1],b=rows[i];
  const t=Math.max(0,Math.min(1,(h-a.center[1])/(b.center[1]-a.center[1])));
  const value=(m,n)=>m+(n-m)*t;
  cx=value(a.center[0],b.center[0]);cz=value(a.center[2],b.center[2]);
  w=value(a.width,b.width)/2-margin;d=value(a.depth,b.depth)/2-margin;
  shear=value(a.shear,b.shear);
  h=p[1]-dx*(p[0]-cx)-dz*(p[2]-cz);
 }
 const gap=Math.max(h-rows[0].center[1],rows.at(-1).center[1]-h,0);
 const mix=Math.min(1,Math.max(0,(16-gap)/12));
 if(!mix)return;
 const u=(p[0]-cx)/w,v=(p[2]-cz)/d;
 const r=Math.hypot(u,(v-shear*u)/Math.sqrt(1-shear*shear));
 // A soft limit keeps adjacent skin samples distinct near the lining.
 const begin=.78;
 if(r>begin){
  const radius=begin+(r-begin)/(1+(r-begin)/(1-begin));
  p[0]+=(cx-p[0])*mix*(1-radius/r);
  p[2]+=(cz-p[2])*mix*(1-radius/r);
 }
}

export function seatCuffs(meshes,pieces){
 for(const [name,inside,margin] of [
  ['Admission band',['Right palm','Right forearm'],2.5],
  ['Left cuff',['Left palm','Left sleeve'],5],
  ['Turned cuff',['Right sleeve','Right forearm'],6]
 ]){
  const cover=pieces.find(p=>p.name===name);
  if(!cover?.tilt)continue;
  for(const m of meshes)if(inside.includes(m.name)){
   if(m.name.endsWith(' sleeve')){
    // Tuck the hem into the tilted cuff. Fade the correction along
    // each seam to preserve spacing between the last fabric rows.
    const [x,y,z]=cover.rings.at(-1).center,[dx,dz]=cover.tilt;
    for(let j=m.vertices.length-m.segments;j<m.vertices.length;j++){
     const end=m.vertices[j];
     const delta=Math.max(0,y+dx*(end[0]-x)+dz*(end[2]-z)+9-end[1]);
     const bottom=end[1];
     for(let i=j;i>=0;i-=m.segments){
      const p=m.vertices[i],t=1-(p[1]-bottom)/80;
      if(t<=0)break;
      p[1]+=delta*t*t*(3-2*t);
     }
    }
   }
   for(const p of m.vertices)seat(p,cover,margin);
  }
 }
}
