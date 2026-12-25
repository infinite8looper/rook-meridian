import {patternRow} from './cast-pattern.mjs';
import {tau,mix,ease,bell} from './van-esch-lower.mjs';

// Sections through the front, back and profile boots. Toe rise is
// independent of the instep. The ankle narrows inside the turn-up.
const bootRows=[
 [26,-123,155,0],[35,-125,158,2],[51,-124,157,2.4],[66,-122,154,.4],
 [76,-121,144,-2.5],[85,-120,117,-4],[91,-120,86,-4.4],
 [100,-119,67,-4.4],[113,-117,49,-5],[126,-116,32,-6],
 [138,-114,21,-6.3],[152,-111,13,-6.7],[168,-108,9,-7]
];
const widths=[[-124,45],[-88,45],[-45,46],[0,48],[38,54],[80,58],[122,55],[160,50]];
export function bootPlan(y,z){
 const [b,f,change]=patternRow(bootRows,y);
 const cap=(v,r)=>Math.sqrt(Math.max(0,1-(Math.max(0,1-v/r))**2));
 const factor=cap(z-b,36)*cap(f-z,52);
 const ball=ease((z+41)/86),upper=ease((y-52)/37);
 // Keep the outside ball clear of the quarter's turned seam. Round
 // the painted toe beyond that point without moving the foot.
 const bulge=5*bell((z-30)/24)*bell((y-53)/19);
 const tip=ease((z-58)/58);
 const radius=(patternRow(widths,z)[0]+change-1.25-3*ball-4.8*upper*ball+bulge-4.3*tip)*factor;
 return [128+.14*(z+51)-2*ball+1.7*ease((-z-49)/35),radius];
}
export function bootSection(s,y,a,pad=0){
 const [b,f]=patternRow(bootRows,y),z=mix(b,f,(1+Math.cos(a))/2);
 const [x,r]=bootPlan(y,z),side=Math.sign(Math.sin(a));
 const seam=bell((z-79)/21)*bell((y-71)/19);
 const d=r*(1+.021*pad-.025*seam);
 return [s*(x+side*d),y,z+pad*Math.cos(a)];
}
export function bootRing(name,kind,s,w,h,point){
 const vertices=[],triangles=[];
 for(let j=0;j<=h;j++)for(let i=0;i<w;i++){
  const a=tau*i/w;
  vertices.push(point(a,j/h));
  if(j){
   const a=i+j*w,b=j*w+(i+1)%w;
   triangles.push([a-w,b-w,b],[a-w,b,a]);
  }
 }
 if(s<0)for(const t of triangles)t.reverse();
 return {layer:'boots',name,kind,vertices,triangles};
}
export function vanBoots(){
 return [1,-1].map(s=>bootRing((s>0?'Right':'Left')+' walking boot','leather',s,112,64,(a,v)=>
  bootSection(s,26+140*v,a)));
}

// The heel block and forefoot have separate cleats. The arch rises
// between them. The shaft is open only at its hidden top inside the cuff.
function under(z){return 8+11*ease((z+51)/25)*ease((28-z)/28)}
const toeRoll=z=>2.5*ease((z-108)/48)+6.1*ease((z-126)/36);
function bed(a,y,d,s){
 const [x,,z]=bootSection(s,26,a,d);
 const rise=toeRoll(z);
 return [x,y+rise,z];
}
export function outsole(parts,s,tools){
 const {cloth,piping}=tools;
 const profile=[[.94,7.4],[1,8.4],[1,14],[.97,15],[1,16],[1,21],[.96,22],[1,23],[1,27],[.97,30],[.87,30]];
 const sole=bootRing('Laminated sole','heel',s,120,profile.length-1,(a,t)=>{
  const [fraction,y]=profile[Math.round(t*(profile.length-1))];
  const [x,h,z]=bed(a,y,4,s);
  const arch=(under(z)-8)*ease((26-y)/17);
  return [mix(s*133,x,fraction),h+arch,mix(10,z,fraction)];
 });
 // Join opposite samples across equal longitudinal stations. That
 // keeps the arch hollow even under the centre of the foot.
 const w=120;
 for(const bottom of [true,false]){
  const base=bottom?0:(profile.length-1)*w;
  for(let j=0;j<w/2;j++){
   const ring=[j,j+1,w-j-1,(w-j)%w].map(i=>base+i);
   for(const t of [[ring[0],ring[1],ring[2]],[ring[2],ring[3],ring[0]]]){
    if(new Set(t).size===3)sole.triangles.push(bottom!==(s>0)?t:t.reverse());
   }
  }
 }
 parts.push(sole);
 for(const [h,r,k] of [[16,1,'rubber'],[23,1.4,'rubber'],[28,1.9,'welt'],[30,1.1,'thread']])
  piping('Sole edge',k,120,u=>bed(tau*u,h,4,s),r);
 // Moulded rubber bars with a split centre and a rising toe.
 const tread=[[-119,-102],[-98,-78],[-74,-54],[22,41],[46,66],[71,91],[96,116],[121,137],[141,153]];
 for(const [i,[a,b]] of tread.entries())for(const side of [-1,1]){
  const ledge=(u,v,t)=>{
   const c=side*(.045+.949*u),z=mix(a,b,v)+2*Math.sin(u*Math.PI)*side;
   const [x,r]=bootPlan(26,z);
   return [s*(x+c*(r+3)),mix(0,11,t)+toeRoll(z),z];
  };
  cloth('Lug '+i,'rubber',5,3,(u,v)=>ledge(u,v,0),s!==side);
  for(const e of [0,1]){
   cloth('Lug wall','heel',3,1,(v,t)=>ledge(e,v,t),s===side?!!e:!e);
   cloth('Lug wall','heel',5,1,(u,t)=>ledge(u,e,t),s===side?!e:!!e);
  }
 }
}
