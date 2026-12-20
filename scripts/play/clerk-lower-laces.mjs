import {grid} from './tailor-coat.mjs';
import {arch,bootSlice,cylinder,rock} from './clerk-lower-boots.mjs';
import {mix,tau} from './clerk-lower.mjs';
import {clerkEase as s} from './clerk-head.mjs';

function tread(parts,side,{plate}){
 for(const [y,r,kind] of [[9.9,1.52,'rubber'],[18.6,1.36,'welt'],[22.4,1.8,'welt'],[25.6,.83,'sewn']]){
  parts.push(cylinder('Raised sole binding '+y,kind,side,128,9,(angle,v)=>{
   const t=tau*v,[x,,z]=arch(side,21,angle,3.28+r*Math.cos(t));
   const rise=(y<13?9.64:y<20?1.26:0)*s((z+55)/19)*s((16-z)/27);
   return [x,y+rise+r*Math.sin(t)+rock(z),z];
  }));
 }
 // Transverse tread spacing follows both profile paintings. Hidden
 // centre grooves are an inference from the edge cuts.
 for(const [k,z0] of [-128,-107,-87,-67,13,32,51,71,92,111,130].entries()){
  for(const sign of [1,-1]){
   const at=(u,v,t)=>{
    const z=z0+v*(k===3?11:15)+(1-u)*4.25;
    const [x,r]=bootSlice(21,z);
    return [side*(x+sign*(.064+.936*u)*(r+2.71)),mix(10.92,0,t)+rock(z),z];
   };
   plate(z0<0?'Heel block':'Forefoot lug','lug',8,5,at,side!==sign);
  }
 }
}

export function bootTrim(parts,side,boot,work){
 const {plate,seam}=work;tread(parts,side,work);
 const cap=(u,v,t=1)=>{
  const a=(u-.5)*2.04;
  return arch(side,mix(25.2+rock(arch(side,32,a)[2]),81-45*a*a,v),a,t*2.35-.27);
 };
 plate('Round cap','cap',54,27,cap,side<0);
 for(const v of [.88,.965])seam('Cap stitch','sewn',53,u=>cap(u,v),.69);
 const heel=(u,v,t=1)=>{
  const a=(u-.5)*2.47;
  return arch(side,mix(24.7,110-54.7*a*a,v),Math.PI+a,t*3.21-.27);
 };
 plate('Heel counter','quarter',60,31,heel,side<0);
 for(const v of [.91,.97])seam('Counter stitch','sewn',60,u=>heel(u,v),.77);
 const spine=(u,v,t=1)=>arch(side,26+118*v,Math.PI+.25*(u-.5),4*t-.49);
 plate('Backstay','quarter',12,48,spine,side<0);
 for(const u of [.17,.83])seam('Backstay thread','sewn',36,v=>spine(u,v),.63);
 const tongue=(u,v,t=1)=>arch(side,mix(75,152,v),(u-.5)*1.03,2.6*t-.39);
 plate('Sewn tongue','tongue',24,54,tongue,side<0);
 for(const d of [-1,1]){
  const quarter=(u,v,t=1)=>{
   const a=.926+1.23*u,heel=48+18*Math.sin(Math.PI*u);
   return arch(side,mix(heel,152,v),a*d,2.48*t-.41);
  };
  plate('Vamp return','leather',41,37,quarter,d!==side);
  for(const v of [.037,.066])seam('Vamp stitch','sewn',50,u=>quarter(u,v),.75);
  const eyeStay=(u,v,t=1)=>arch(side,mix(72.8-3*u,129.6,v),d*(.166+.894*u),t*4.25-.38);
  plate('Eyestay','quarter',22,55,eyeStay,d!==side);
  for(const u of [.065,.938])seam('Eyestay border','sewn',45,v=>eyeStay(u,v),.81);
 }
 const levels=[78.2,83.7,90.6,99.8,110.8,123.2];
 function anchor(y,d,h){
  return arch(side,y,d*(.311+.157*s((y-80)/44)),h);
 }
 for(const [j,y] of levels.entries())for(const d of [-1,1]){
  const [x,b,z]=anchor(y,d,4.71);
  const pitch=1.26-1.02*s((y-77)/47),roll=.321*d*side;
  parts.push(grid('Eyelet','eyelet','boots',21,9,(u,v)=>{
   const a=u*tau,c=v*tau,r=3.12+1.14*Math.cos(c),height=1.14*Math.sin(c);
   const dx=r*Math.cos(a),dz=height*Math.cos(pitch)-r*Math.sin(a)*Math.sin(pitch);
   return [x+dx*Math.cos(roll)+dz*Math.sin(roll),b+r*Math.sin(a)*Math.cos(pitch)+height*Math.sin(pitch),
    z+dz*Math.cos(roll)-dx*Math.sin(roll)];
  }));
  if(j+1===levels.length)continue;
  seam('Cross lace','lace',28,u=>anchor(mix(y,levels[j+1],u),d*(1-2*u),
   5.14+(d>0?4.71:1.15)*Math.sin(u*Math.PI)),1.61);
 }
 seam('Toe lace','lace',24,u=>anchor(levels[0],2*u-1,5.87),1.7);
}
