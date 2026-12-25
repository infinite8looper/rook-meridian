import {depthField} from './cast-strands.mjs';
import {bootSection,outsole} from './van-esch-lower-boots.mjs';
import {tools} from './van-esch-lower-details.mjs';
import {tau,mix} from './van-esch-lower.mjs';

export function footwear(parts,boot,s){
 const work=tools(parts,'boots'),{turn,piping,cloth}=work;
 outsole(parts,s,work);
 const top=depthField({vertices:boot.vertices.map(([x,y,z])=>[x,z,y]),triangles:boot.triangles});
 // A broad seam follows the toe box over the curved vamp. Pull the
 // ends down to the welt along the same section of the original last.
 const tip=(u,v,t)=>{
  const y=32+50*v,theta=(u-.5)*(2.48-1.07*v**3);
  return bootSection(s,y,theta,2.85*t-.5);
 };
 turn('Scuffed toe cap','suede',48,24,tip,s<0);
 for(const u of [.015,.985])piping('Cap seam','thread',23,v=>tip(u,v,1),.83);
 const arch=(u,h)=>{
  const x=s*(100+92*u),z=94+7*Math.sin(u*3.14);
  return [x,top(x,z)+h,z];
 };
 for(const d of [-1,1])piping('Cap topstitch','thread',48,u=>{
  const [x,y,z]=arch(u,1);
  return [x,y,z+2.2*d];
 },.74);
 const heel=(u,v,t)=>{
  const y=mix(32,76+32*Math.sin(u*Math.PI),v);
  return bootSection(s,y,Math.PI+.82*(2*u-1),t*2.7-.6);
 };
 turn('Heel counter','suede',42,28,heel,s<0);
 for(const v of [.835,.95])piping('Counter stitch','thread',45,u=>heel(u,v,1),.8);
 for(const u of [.448,.552])piping('Backstay','welt',32,v=>heel(u,v,1),1.04);
 const tongue=(u,v,t)=>bootSection(s,89+48*v,(u-.5)*1.37,t*4-.5);
 turn('Padded tongue','leather',30,28,tongue,s<0);
 for(const e of [-1,1]){
  const quarter=(u,v,t)=>{
   const y=mix(65+21*Math.cos(u*4.4),125+17*Math.cos(u*3),v);
   return bootSection(s,y,e*mix(.39,2.56,u),t*3.6-.65);
  };
  turn('Reinforced quarter','leather',50,32,quarter,s!==e);
  for(const v of [.035,.11])piping('Quarter double stitch','thread',66,u=>quarter(u,v,1),.85);
  const facing=(u,v,t)=>bootSection(s,86+52*v,e*mix(.19,1.13,u),t*6-.6);
  turn('Lace facing','suede',22,40,facing,s!==e);
  for(const u of [.13,.9])piping('Facing lip','welt',40,v=>facing(u,v,1),1.02);
 }
 const point=(u,row,extra)=>bootSection(s,91+row*8,u*.495,extra);
 for(let i=0;i<6;i++)for(const e of [-1,1]){
  const p=point(e,i,6.7);
  // Rolled brass eyelets follow the cant of the instep.
  const socket=(u,v)=>{
   const a=tau*u,b=tau*v,r=4.95+1.32*Math.cos(b),lift=1.32*Math.sin(b);
   return [p[0]+r*Math.cos(a),p[1]+.62*r*Math.sin(a)+.785*lift,p[2]-.785*r*Math.sin(a)+.62*lift];
  };
  cloth('Rolled eyelet','brass',14,7,socket);
  if(i<5)piping('Crossed lace','rope',26,v=>{
   const t=e*(2*v-1),lift=7.1+(e>0?6:2.3)*Math.sin(Math.PI*v);
   return point(t,i+v,lift);
  },1.94);
 }
 piping('Tongue bar','rope',24,v=>point(2*v-1,.02,9.4),1.97);
}
