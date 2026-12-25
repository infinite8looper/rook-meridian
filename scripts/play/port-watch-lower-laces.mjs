import {grid} from './tailor-coat.mjs';
import {arch,bootSlice,cylinder,rock} from './port-watch-lower-boots.mjs';
import {mix,tau} from './port-watch-lower.mjs';
import {ease as s} from './port-watch-shirt.mjs';

function tread(parts,side,{plate}){
 for(const [y,r,kind] of [[9.51,1.38,'outsole'],[17.8,1.54,'rand'],[22.3,1.92,'rand'],[25.1,.94,'sewn']]){
  parts.push(cylinder('Raised sole binding '+y,kind,side,128,9,(angle,v)=>{
   const t=tau*v,[x,,z]=arch(side,21,angle,3.17+r*Math.cos(t));
   const rise=(y<13?10.32:y<20?2.32:0)*s((z+49)/18)*s((25-z)/26);
   return [x,y+rise+r*Math.sin(t)+rock(z),z];
  }));
 }
 // Transverse tread spacing follows both profile paintings. Hidden
 // centre grooves are an inference from the edge cuts.
 for(const [k,z0] of [-112,-91,-71,-57,22,44,66,89,111,134,153].entries()){
  for(const sign of [1,-1]){
   const at=(u,v,t)=>{
    const z=z0+v*(k===3?6:k===2?9:15)+(1-u)*4.25;
    const [x,r]=bootSlice(21,z);
    return [side*(x+sign*(.064+.936*u)*(r+2.71)),mix(10.62,0,t)+rock(z),z];
   };
   plate(z0<0?'Heel block':'Forefoot lug','lug',8,5,at,side!==sign);
  }
 }
}

export function bootTrim(parts,side,boot,work){
 const {plate,seam}=work;tread(parts,side,work);
 const cap=(u,v,t=1)=>{
  const a=(u-.5)*1.76;
  return arch(side,mix(25.2+rock(arch(side,32,a)[2]),78.7-54*a*a,v),a,t*2.07-.25);
 };
 plate('Round cap','cap',54,27,cap,side<0);
 for(const v of [.88,.965])seam('Cap stitch','sewn',53,u=>cap(u,v),.69);
 const heel=(u,v,t=1)=>{
  const a=(u-.5)*2.71;
  return arch(side,mix(24.7,116-44.7*a*a,v),Math.PI+a,t*3.21-.27);
 };
 plate('Heel counter','quarter',60,31,heel,side<0);
 for(const v of [.91,.97])seam('Counter stitch','sewn',60,u=>heel(u,v),.77);
 const spine=(u,v,t=1)=>arch(side,26+195*v,Math.PI+.422*(u-.5),4*t-.49);
 plate('Backstay','quarter',15,75,spine,side<0);
 for(const u of [.17,.83])seam('Backstay thread','sewn',36,v=>spine(u,v),.63);
 const tongue=(u,v,t=1)=>arch(side,mix(85,215,v),(u-.5)*1.25,2.6*t-.39);
 plate('Sewn tongue','tongue',32,84,tongue,side<0);
 for(const d of [-1,1]){
  const quarter=(u,v,t=1)=>{
   const a=.865+1.26*u,heel=40+24*Math.sin(Math.PI*u);
   return arch(side,mix(heel,213,v),a*d,2.48*t-.41);
  };
  plate('Vamp return','leather',39,74,quarter,d!==side);
  for(const v of [.037,.066])seam('Vamp stitch','sewn',50,u=>quarter(u,v),.75);
  const eyeStay=(u,v,t=1)=>arch(side,mix(75.3+2.29*u,209,v),d*(.196+.476*u),t*4.25-.38);
  plate('Eyestay','quarter',27,88,eyeStay,d!==side);
  for(const u of [.065,.938])seam('Eyestay border','sewn',45,v=>eyeStay(u,v),.81);
 }
 const levels=[79,85.2,92.4,102.3,115.6,132.3,151.7,173.8,196];
 function anchor(y,d,h){
  return arch(side,y,d*(.331+.19*s((y-80)/71)),h);
 }
 for(const [j,y] of levels.entries())for(const d of [-1,1]){
  const [x,b,z]=anchor(y,d,4.71);
  const pitch=1.27-1.18*s((y-78)/66),roll=.375*d*side;
  parts.push(grid('Eyelet','eyelet','boots',21,9,(u,v)=>{
   const a=u*tau,c=v*tau,r=4.05+1.39*Math.cos(c),height=1.28*Math.sin(c);
   const dx=r*Math.cos(a),dz=height*Math.cos(pitch)-r*Math.sin(a)*Math.sin(pitch);
   return [x+dx*Math.cos(roll)+dz*Math.sin(roll),b+r*Math.sin(a)*Math.cos(pitch)+height*Math.sin(pitch),
    z+dz*Math.cos(roll)-dx*Math.sin(roll)];
  }));
  if(j+1===levels.length)continue;
  seam('Cross lace','lace',28,u=>anchor(mix(y,levels[j+1],u),d*(1-2*u),
   5.31+(d>0?5.6:1.26)*Math.sin(u*Math.PI)),2.07);
 }
 seam('Toe lace','lace',24,u=>anchor(levels[0],2*u-1,5.87),2.08);
 for(const d of [-1,1]){
  seam('Tied cord','lace',34,u=>arch(side,196-25*u,.53*d*(1-u),5.42+6.6*u),2.04);
  seam('Loose end','lace',36,u=>arch(side,171-37*u,d*(.4*Math.sin(3.64*u)+.16*u),12.03+1.45*d*u),1.97);
  seam('Lace loop','lace',48,u=>arch(side,171+10*Math.sin(tau*u)-5*u,d*.39*(1-Math.cos(tau*u)),12.5+1.64*d*u),2.01);
 }
 parts.push(cylinder('Top binding','quarter',side,88,9,(a,v)=>arch(side,201+5.62*Math.sin(v*tau),a,3.86+4.01*Math.cos(v*tau))));
}
