import {grid} from './tailor-coat.mjs';
import {arch,bootSlice,cylinder} from './porter-lower-boots.mjs';
import {mix,tau} from './porter-lower.mjs';
import {porterEase as s} from './porter-head.mjs';

function tread(parts,side,{seam,plate}){
 for(const [height,r,kind] of [[13,1.7,'rubber'],[20,1.62,'welt'],[24,1.4,'welt'],[27,1,'sewn']]){
  parts.push(cylinder('Raised sole binding '+height,kind,side,112,8,(a,v)=>{
   const t=v*tau,[x,y,z]=arch(side,24,a,3.13+r*Math.cos(t));
   return [x,height+r*Math.sin(t)+7*s((z-91)/69),z];
  }));
 }
 // Footprint grooves are visible at the edges. Interior chevrons,
 // number of lugs and split down the middle are inferred.
 for(const [a,b] of [[-96,-80],[-76,-62],[-58,-43],[21,35],[40,55],[60,74],[79,94],[99,113],[118,132],[137,149]]){
  for(const q of [-1,1]){
   const lug=(u,v,t)=>{
    const z=mix(a,b,v)+2.7*(1-u),[c,d]=bootSlice(24,z);
    const x=c+q*(.052+.948*u)*(d+1.8);
    return [side*x,mix(11,0,t)+7*s((z-91)/69),z];
   };
   plate(a<0?'Heel lug':'Toe lug','lug',6,4,lug,side!==q);
  }
 }
}
export function bootTrim(parts,side,boot,work){
 const {plate,seam}=work;
 tread(parts,side,work);
 const tie=(name,kind,n,fn,r)=>seam(name,kind,n,fn,r);
 // Wrap the toe and heel as separate faced leather pieces.
 const cap=(u,v,t=1)=>{
  const a=(u-.5)*2.42;
  const y=mix(34,84-32*a*a,v);
  return arch(side,y,a,2.67*t-.37);
 };
 plate('Scuffed cap','cap',60,21,cap,side<0);
 for(const v of [.84,.95])tie('Cap double stitch','sewn',58,u=>cap(u,v),.94);
 const heel=(u,v,t=1)=>{
  const a=(u-.5)*2.55;
  return arch(side,mix(26,109-33*a*a,v),Math.PI+a,t*3.1-.37);
 };
 plate('Heel shield','quarter',56,35,heel,side<0);
 for(const v of [.876,.96])tie('Heel stitch','sewn',55,u=>heel(u,v),.92);
 const strip=(u,v,t=1)=>arch(side,94+153*v,Math.PI+.31*(u-.5),3.41*t-.29);
 plate('Heel spine','quarter',12,46,strip,side<0);
 for(const u of [.15,.85])tie('Spine stitch','sewn',49,v=>strip(u,v),.87);
 const tongue=(u,v,t=1)=>arch(side,mix(84,246,v),(u-.5)*1.14,4.39*t-.45);
 plate('Folded tongue','quarter',27,92,tongue,side<0);
 for(const h of [233,239]){
  parts.push(cylinder('Top binding '+h,'sewn',side,96,8,(t,v)=>arch(side,h+1.33*Math.sin(v*tau),t,3+1.5*Math.cos(v*tau))));
 }
 const throat=(u,v,t=1)=>arch(side,mix(236,248,v),u*tau,2.65*t-.53);
 plate('Boot throat','welt',96,7,throat,side<0);
 for(const d of [-1,1]){
  const quarter=(u,v,t=1)=>{
   const a=mix(1.07,2.15,u),start=49+21*Math.sin((a-1.07)*2.91);
   return arch(side,mix(start,237,v),a*d,t*2.92-.64);
  };
  plate('Leather quarter','leather',44,67,quarter,d!==side);
  for(const v of [.02,.046])tie('Quarter join','sewn',56,u=>quarter(u,v),.92);
  const eyeStay=(u,v,t=1)=>arch(side,mix(85,238,v),d*(.22+.69*u),t*6.51-.41);
  plate('Eyestay','quarter',19,94,eyeStay,d!==side);
  for(const u of [.05,.94])tie('Eyestay join','sewn',80,v=>eyeStay(u,v),.87);
 }
 const levels=[92,103,115,129,145,163,184,206,228];
 function lace(y,k,height){
  return arch(side,y,k*(.367+.045*s((y-111)/49)),height);
 }
 for(const [j,y] of levels.entries())for(const d of [-1,1]){
  const [x,b,z]=lace(y,d,6.6);
  const q=1.06-.99*s((y-91)/62);
  const roll=.37*d*side;
  // Socket plane follows the rise of the metatarsals and the curve
  // into the nearly vertical calf. Give the rings real open centres.
  parts.push(grid('Eyelet','eyelet','boots',20,8,(u,v)=>{
   const a=u*tau,c=v*tau,r=3.82+1.39*Math.cos(c),h=1.39*Math.sin(c);
   const dx=r*Math.cos(a),dz=-r*Math.sin(a)*Math.sin(q)+h*Math.cos(q);
   return [x+dx*Math.cos(roll)+dz*Math.sin(roll),b+r*Math.sin(a)*Math.cos(q)+h*Math.sin(q),
    z+dz*Math.cos(roll)-dx*Math.sin(roll)];
  }));
  if(j===levels.length-1)continue;
  tie('Cross lacing','lace',29,u=>{
   const lift=6.91+(d>0?3.51:.24)*Math.sin(Math.PI*u);
   return lace(mix(y,levels[j+1],u),d*(1-2*u),lift);
  },1.73);
 }
 tie('Bottom lace','lace',20,u=>lace(92,2*u-1,8.55),1.91);
}
