import {grid,cord} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {trouserPoint} from './patient-trouser.mjs';
import {rounded} from './patient-skin.mjs';
const {PI,abs,sin,cos}=Math;
const layer='trousers';
const sample=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));

export function details([pants]){
 const out=[];
 const add=m=>{
  if(m.vertices.some(p=>!p.every(Number.isFinite)))throw Error('No support on '+m.name);
  out.push(rounded(m));
 };
 const strip=(n,k,w,h,f,flip)=>add(grid(n,k,layer,w,h,f,flip));
 const line=(n,k,count,f,r)=>add(cord(n,k,layer,sample(count,f),r));
 const back=depthField({...pants,vertices:pants.vertices.map(([x,y,z])=>[x,y,-z])});
 const front=depthField(pants);
 const fly=(x,y,lift)=>[x,y,front(x,y)+lift];
 strip('Fly','facingDenim',14,52,(u,v)=>fly(-34+u*40,821+195*v+(1-v)*8*(u-1)**2,1.55));
 for(const x of [-34,6])strip('Fly fold '+x,'facingDenim',3,49,(u,v)=>
  fly(x,821+195*v+(x<0?8:0)*(1-v),1.55-2.4*u),x<0);
 strip('Waist facing','facingDenim',48,8,(u,v)=>fly(146*u-73,984+33*v,3.2));
 strip('Waist return','facingDenim',48,4,(u,v)=>fly(146*u-73,984,3.2-4.1*v));
 for(const [i,x] of [5,-1].entries())line('Fly edge '+i,i?'stitch':'piping',52,t=>fly(x,815+169*t,1.93),i?.89:1.76);
 line('Fly return','stitch',25,t=>fly(2-32*sin(t*PI*.5),824+151*t**3,2.1),.97);
 for(const y of [987,1013])line('Belt seam '+y,'stitch',32,t=>fly(140*t-70,y,3.65),.82);
 // The painted closure sits just under the patterned shirt at (176,374).
 const button=grid('Trouser button','fastener',layer,24,5, (u,v)=>{
  const k=Math.round(v*5),r=[10,10,9,6,4,.3][k],a=2*PI*u;
  return [-4+r*cos(a),999+r*sin(a),front(-4,999)+[1,5,6,5.8,5.4,5.7][k]];
 });
 close(button,24);
 add(button);
 for(const s of [-1,1]){
  const onLeg=(t,h,offset)=>{
   const [x,y,z]=trouserPoint(s,t,h),a=.75*PI*t;
   return [x+s*offset*cos(a),y,z-offset*sin(a)];
  };
  // Two returning hems use exactly the phase and drape of the corresponding leg.
  const band=grid('Turned hem '+s,'trouserBand',layer,96,7,layerPoint,s<0);
  function layerPoint(u,v){return onLeg(u*8/3-1,94+26*v,1.54)}
  close(band,96);
  add(band);
  for(const h of [95,116])line('Hem thread '+s+' '+h,h<100?'piping':'stitch',116,
   t=>onLeg((t*.994+.003)*8/3-1,h,1.95),h<100?1.32:.81);
  for(const [i,a] of [-.014,.025,.054].entries()){
   line('Leg seam '+s+' '+i,i===1?'piping':'stitch',150,t=>{
    const h=96+t*716;
    return onLeg(a+.032*sin(.018*h+s*.72)+.042*cos(.007*h),h,h<121?2:.69);
   },i===1?1.72:.75);
  }
  const pocket=(u,v,d=2.25)=>{
   const x=s*(54+91*u+7*v),y=774+18*abs(2*u-1)+v*(104-18*abs(2*u-1));
   return [x,y,-back(x,y)-d-1.8*sin(PI*u)*sin(PI*v)];
  };
  strip('Back pocket '+s,'seatPatch',26,26,(u,v)=>pocket(u,v),s>0);
  for(const d of [0,1]){
   strip('Pocket return '+s+' '+d,'seatPatch',4,26,(u,v)=>pocket(d,v,2.25-3.62*u),(s>0)===(d===1));
   line('Pocket side '+s+' '+d,'stitch',34,t=>pocket(.039+.922*d,t,2.69),.82);
  }
  strip('Pocket base '+s,'seatPatch',28,3,(u,v)=>pocket(u,0,2.25-3.62*v),s>0);
  for(const v of [.025,.095,.89])line('Pocket thread '+s+' '+v,'stitch',28,t=>pocket(t,v,2.84),.87);
 }
 // The rip belongs on his left. Keep dark backing behind the worn threads.
 const rip=(u,v)=>{
  const x=-136+31*u,y=545+3*u+(.5-v)*(1.2+5*sin(PI*u)+1.1*cos(31*u));
  return fly(x,y,1.22);
 };
 strip('Knee nick','rip',34,3,rip,true);
 for(const v of [0,1])line('Fray '+v,'fray',28,u=>rip(u,v),1.17);
 for(const i of [1,2,5,8])line('Loose end '+i,'fray',5,v=>rip(i*.1+.028*v,v*.79),.51);
 return out;
}
function close(m,n){
 const remap=j=>n*Math.floor(j/(n+1))+(j%(n+1))%n;
 m.triangles=m.triangles.map(t=>t.map(remap));
 m.vertices=m.vertices.filter((_,j)=>j%(n+1)!==n);
}
