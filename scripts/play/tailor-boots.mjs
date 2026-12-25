// Construction follows each foot's own fitted last. The coordinates are
// fractional stations around the 48-point sole and down the twelve rows.
// Use the same coordinates on the turned feet, including the hidden side.
import {cord,grid} from './tailor-coat.mjs';
const tau=2*Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const bell=t=>Math.exp(-t*t);
const ramp=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};

// Close the sole across pairs of stations at equal depth. A fan about
// the centre would bridge the hollow underneath the instep.
function outsole(shoe){
 const {name,segments:n}=shoe,vertices=shoe.vertices.slice(-n);
 const triangles=[];
 for(let i=0;i<n/2;i++){
  const a=(3*n/4+i)%n,b=(3*n/4-i)%n,c=(a+1)%n,d=b-1;
  if(a!==b)triangles.push([a,d,b]);
  if(c!==d)triangles.push([a,c,d]);
 }
 return {name:name+' outsole',kind:'sole',layer:'boots',vertices,triangles};
}

// Cut a heel from the fitted back of the sole. Keep its breast square
// under the ankle and bevel the rubber at the ground contact.
function heelBlock(shoe,rim){
 const edge=[];
 for(const [i,a] of rim.entries()){
  const b=rim[(i+1)%rim.length],cut=-41;
  if(a[2]<=cut)edge.push(a);
  if((a[2]-cut)*(b[2]-cut)<0)edge.push(a.map((x,j)=>mix(x,b[j],(cut-a[2])/(b[2]-a[2]))));
 }
 const n=edge.length,x=edge.reduce((s,p)=>s+p[0],0)/n;
 const vertices=[],triangles=[];
 for(const [row,[y,scale]] of [[15,.96],[12,1],[4,1],[1,.982],[0,.94]].entries()){
  for(const [u,,z] of edge)vertices.push([mix(x,u,scale),y,mix(-88,z,scale)]);
  if(!row)continue;
  for(let i=0;i<n;i++){
   const a=n*(row-1)+i,b=n*(row-1)+(i+1)%n;
   triangles.push([a,b,b+n],[a,b+n,a+n]);
  }
 }
 const bottom=vertices.length-n;
 for(let i=2;i<n;i++)triangles.push([0,i,i-1],[bottom,bottom+i-1,bottom+i]);
 return {name:shoe.name+' heel block',kind:'sole',layer:'boots',vertices,triangles};
}

export function shoeParts(shoe){
 const {vertices,segments:n,name}=shoe;
 if(n!==48||vertices.length!==12*n)throw Error('Expected fitted twelve-row boot');
 const out=[],layer='boots';
 for(const [i,p] of vertices.entries()){
  const j=Math.floor(i/n),angle=tau*(i%n)/n;
  // Add room on both sides of the lower quarter, over the ball of
  // the foot. The metatarsals sit just above the lower welt.
  const flare=2.25*bell((p[1]-33)/16)*bell((p[2]-36)/68);
  p[0]+=flare*Math.cos(angle);
  // Slight flex at the toe and a recessed waist under the arch.
  if(j>=3&&j<=6){
   const crest=bell((p[2]-114)/74);
   p[1]+=crest*(1.8*Math.cos(angle*5+.7)-[4,7,4,1][j-3]);
  }
  const z=p[2],side=Math.sign(p[0]),across=side*Math.cos(angle);
  // Support the inside under the ankle, then roll the outside towards
  // the little toe. Leave the full width over the ball of the foot.
  if(j>=3){
   const waist=3*bell((z+41)/63)*Math.max(0,-across);
   const toe=2*ramp((z-91)/53)*Math.max(0,across);
   p[0]-=side*(waist+toe);
  }
  if(j>=6){
   const arch=1-ramp((z+41)/88),spring=ramp((z-99)/65);
   const y=[41,26,21,14,8,0][j-6];
   p[1]=(j===6?p[1]:y)+[2,5,6,7,9,12][j-6]*arch+[2,3,4,5,5,5][j-6]*spring;
  }
 }
 function surface(u,v,d=0){
  const s=((u%n)+n)%n,i=Math.floor(s),j=Math.min(10,Math.floor(v)),t=s-i,r=v-j;
  const k=j*n+i,l=j*n+(i+1)%n;
  const p=vertices[k].map((a,m)=>mix(mix(a,vertices[l][m],t),mix(vertices[k+n][m],vertices[l+n][m],t),r));
  const angle=tau*s/n;
  const slope=Math.max(0,Math.sin(angle))**3*Math.min(1,Math.max(0,(6.5-v)/1.5))*1.65;
  const f=d/Math.hypot(1,slope);
  return [p[0]+f*Math.cos(angle),p[1]+slope*f,p[2]+f*Math.sin(angle)];
 }
 const path=(id,kind,count,fn,r)=>out.push(cord(name+' '+id,kind,layer,
  Array.from({length:count+1},(_,i)=>fn(i/count)),r));
 const panel=(id,kind,w,h,fn,flip=false)=>out.push(grid(name+' '+id,kind,layer,w,h,fn,flip));
 const arch=t=>4.88+2.18*(2*t-1)**4;
 panel('toe cap','upper',36,12,(u,v)=>surface(5+14*u,mix(arch(u),7.15,v),1.6));
 path('cap roll','binding',36,t=>surface(5+14*t,arch(t),1.8),1.3);
 path('cap stitch','shoeThread',36,t=>surface(5+14*t,arch(t)+.13,2.2),.65);
 const heel=(u,t,d)=>surface(36+(u-.5)*(13+5*t),2.12+5.06*t+.5*(2*u-1)**2*(1-t),d);
 panel('heel counter','upper',28,14,(u,t)=>heel(u,t,1.6));
 path('heel border','binding',32,u=>heel(u,0,2),1.55);
 path('heel stitch','shoeThread',32,u=>heel(u,.05,2.3),.75);
 panel('pull tab','bootTrim',5,16,(u,t)=>surface(35+2*u,1.85+5.25*t,3.1));
 panel('tongue','bootTrim',14,12,(u,t)=>surface(8.3+7.4*u,1.7+2.59*t,2.2));
 const lacing=[2.43,2.94,3.44,3.95];
 for(const sign of [-1,1]){
  const side=sign<0?' near':' far';
  const facing=(u,v,d)=>surface(12+sign*(2.55+3.2*u+.32*v),1.81+(2.58-.19*u)*v,d);
  panel('lace facing'+side,'upper',8,14,(u,v)=>facing(u,v,3.8),sign<0);
  for(const u of [.06,.94])path('facing'+side+u,'shoeThread',25,t=>facing(u,t,4.2),.65);
  for(const u of [.02,.98])path('counter'+side+u,u===.02?'binding':'shoeThread',24,
    t=>heel(sign>0?u:1-u,t,2),u===.02?1.42:.67);
  path('pull stitch'+side,'shoeThread',20,t=>surface(36+.73*sign,1.88+5.16*t,3.65),.65);
  // The vamp seam runs from the bottom of each facing to the welt.
  // Bend the seam around the flex point just behind the toe cap.
  const seam=(t,offset)=>surface(12+sign*(6.07+5.7*t+offset),
    4.2+2.9*t-.68*Math.sin(t*Math.PI),1.35);
  path('vamp edge'+side,'bootTrim',40,t=>seam(t,0),1.65);
  for(const offset of [.27,.52])path('vamp stitch'+side+offset,'shoeThread',40,t=>seam(t,offset),.48);
  panel('facing return'+side,'bootTrim',15,4,(u,t)=>facing(u,1,3.8-4.5*t),sign<0);
  for(const [i,v] of lacing.entries()){
   const station=12+sign*3.68;
   // Raised eyelet rim and a dark centre. The lace ends enter the
   // eyelets. Alternate the crossing heights above the leather tongue.
   const point=(u,t,d)=>surface(station+.67*t*Math.sin(tau*u),v+.126*t*Math.cos(tau*u),d);
   panel('grommet'+side+i,'brass',16,4,(u,t)=>point(u,.46+.54*t,4.9+1.1*Math.sin(Math.PI*t)));
   panel('socket'+side+i,'binding',16,1,(u,t)=>point(u,.02+.48*t,4.75));
   if(i===3)continue;
   path('lace'+side+i,'lace',30,t=>{
    const hump=Math.sin(Math.PI*t);
    return surface(12+sign*3.68*(1-2*t),mix(v,lacing[i+1],t),5+hump*(2.1+sign*2));
   },1.84);
  }
 }
 path('bottom lace','lace',24,u=>surface(8.32+7.36*u,lacing.at(-1)+.095*Math.sin(Math.PI*u),6.25),1.9);
 // Separate edge treatment for leather, welt and dark rubber.
 for(const [i,v] of [7.04,7.65,8.14,9.12].entries()){
  path('sole bead '+i,['binding','shoeThread','bootTrim','sole'][i],96,t=>surface(48*t,v,1.1),i===1?.87:1.6);
 }
 const base=outsole(shoe);
 out.push(base,heelBlock(shoe,base.vertices));
 for(let i=0;i<n;i++){
  if(surface(i+.5,11)[2]<12)continue;
  panel('tread '+i,'sole',5,4,(u,t)=>surface(i+.12+.76*u,9.47+1.5*t,
    3.4*Math.sin(Math.PI*u)**.45*Math.sin(Math.PI*t)**.35));
 }
 return out;
}
