import {depthField,strand} from './cast-strands.mjs';

// Hoop positions come from the lobe on the fitted surface. An elliptical
// wire with a canted plane reads as a narrow gold oval in both profiles.
export function mairHoops(skin){
 return [1,-1].map(s=>{
  const bottom=skin.vertices.filter(([x,y,z])=>x*s>60&&y>1557&&y<1560.7&&z>3&&z<19);
  if(!bottom.length)throw Error('No lobe on side '+s);
  const [cx,cy,cz]=[0,1,2].map(i=>bottom.reduce((a,p)=>a+p[i],0)/bottom.length);
  const vertices=[],triangles=[],n=72,k=14;
  const c=Math.cos(.67),d=Math.sin(.67);
  for(let i=0;i<n;i++){
   const a=i*Math.PI*2/n,co=Math.cos(a),si=Math.sin(a);
   const radius=.76+.15*(1-co)+.18*Math.exp(-((i-6)**2)/6);
   for(let j=0;j<k;j++){
    const t=j*Math.PI*2/k,u=(5.3+radius*Math.cos(t))*si,v=radius*Math.sin(t);
    vertices.push([cx+s*(u*c-v*d+.75*(1-co)),cy-4.45+(6.44+radius*Math.cos(t))*co,
     cz+u*d+v*c+.4*(1-co)]);
    const f=i*k+j,g=i*k+(j+1)%k,l=(f+k)%(n*k),r=(g+k)%(n*k);
    if(s>0)triangles.push([f,l,g],[g,l,r]);
    else triangles.push([f,g,l],[g,r,l]);
   }
  }
  return {vertices,triangles,name:'Mair · '+(s>0?'right':'left')+' hoop',kind:'gold',layer:'jewellery',round:true};
 });
}

function lash(name,path,radius,tone){
 const fibre=strand('Mair · '+name,'lash',path,radius,tone);
 // Taper only the embedded first ring so even the medial root
 // remains completely beneath the steeply sloping upper lid.
 for(const p of fibre.vertices.slice(0,3))for(let i=0;i<3;i++)p[i]=path[0][i]+.18*(p[i]-path[0][i]);
 return {...fibre,control:'brows'};
}

// Distinct low, uneven arches. Grow each hair from the fitted surface,
// then turn the outer hairs down towards the tail.
export function mairBrows(skin){
 const depth=depthField(skin,([,y,z])=>z>56&&y>1580&&y<1643);
 const strands=[];
 let seed=82351;
 function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 for(const s of [1,-1]){
  const arch=t=>1617.35+4.52*Math.sin(2.99*t+.04)-2.38*t**5+.67*s*t;
  for(let i=0;i<245;i++){
   const t=random(),width=(.2+.8*Math.sin(2.2*t+.42))*(1-.58*t);
   const x0=13.4+34*t,y0=arch(t)+(random()-.5)*6.43*width;
   const length=2.3+random()*4.67,tilt=2.9-4.65*t+random()*1.4;
   const path=[];
   for(let j=0;j<=6;j++){
    const u=j/6,x=s*(x0+length*u),y=y0+tilt*u+.75*Math.sin(Math.PI*u);
    path.push([x,y,depth(x,y)-.38+1.18*Math.sin(u*2.26)]);
   }
   if(path.some(p=>!Number.isFinite(p[2])))throw Error('Brow outside forehead');
   strands.push({...strand('Mair · brow','brow',path,.116+.124*random(),random()),control:'brows'});
  }
  // Trace the real lid opening from iris to brow. Reject the cavity
  // behind the sphere when a ray enters the eye socket.
  const [cx,cy,cz]=skin.eyes[s>0?0:1];
  const margin=[];
  for(let i=0;i<=64;i++){
   const t=i/64,u=-11.8+24.4*t,x=cx+s*u;
   let lo=-1.6,hi=9;
   for(let j=0;j<14;j++){
    const v=(lo+hi)/2;
    const pole=cz+1.64+16*Math.sqrt(Math.max(0,1-(u/14.8)**2-((v+.25)/14.2)**2));
    if(depth(x,cy+v)<pole)lo=v;else hi=v;
   }
   const y=cy+hi+.22,z=depth(x,y);
   if(z<82)continue;
   margin.push([x,y,z+(i===0||i===64?-.58:.18)]);
   const length=2.7+2.9*t+random(),path=[];
   for(let j=0;j<=6;j++){
    const u=j/6;
    if(!j)path.push([x,y+.27,depth(x,y+.27)-.71]);
    else path.push([x+s*(t-.23)*3.8*u,y-.19+.38*u+1.75*u*u,z-.52+length*u]);
   }
   strands.push(lash('upper lash',path,.14+.11*random(),random()));
  }
  if(margin.length<45)throw Error('Lost lid margin');
  strands.push(lash('lash roots',margin,.59,.17));
 }
 return strands;
}
