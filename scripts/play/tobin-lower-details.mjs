import {tobinTrousers,tobinTurnUp} from './tobin-lower.mjs';
import {tobinCord as seam} from './tobin-binding.mjs';
import {strip} from './senet-stitch.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {depthField} from './cast-strands.mjs';
import {grid} from './tailor-coat.mjs';

const sides=[[1,'Right'],[-1,'Left']];
const {sin,cos,PI}=Math;
const sew=(label,n,p,r=.52,kind='drillThread')=>seam(label,kind,'lower',n,p,r);

// Both profiles show a pair of worn lines running across the folds.
// Locate the outseam on each side of the completed garment, rather
// than drawing it over the underlying leg.
const course=[
 [174,-65],[215,-67],[290,-67],[374,-56],[448,-43],[512,-26],
 [590,-21],[690,-15],[750,-13],[820,-5]
];
function sideFinish(parts,base,s,label){
 const depth=depthField({vertices:base.vertices.map(([x,y,z])=>[z,y,s*x]),triangles:base.triangles},
  p=>p[2]>94);
 const face=(u,v,h=0)=>{
  const y=178+613*v;
  const [along]=patternRow(course,y);
  const z=along-(s<0?5:0)+1.92*cos(.036*y)+1.48*sin(.077*y+s)+12*(u-.5);
  const wear=1.17+.89*sin(PI*u)+.19*cos(.131*y+u*4);
  return [s*(depth(z,y)+wear+h),y,z];
 };
 parts.push(grid(label+' lap seam','drillLap','lower',8,258,face,s>0));
 // The two edges turn back down to the leg. Without the returns
 // a bright slit is visible behind the raised seam in front view.
 for(const edge of [0,1]){
  parts.push(grid(label+' lap edge '+edge,'drillEdge','lower',2,258,(u,v)=>{
   const [x,y,z]=face(edge,v);
   return [x+u*(s*depth(z,y)-x),y,z];
  },(s>0)===(edge===1)));
 }
 for(const [i,u] of [.17,.83].entries()){
  parts.push(sew(label+' outer seam '+i,272,v=>face(u,v,.53)));
 }
 const roll=(u,v,lift)=>tobinTurnUp(s,u,v,lift);
 parts.push(strip(label+' ankle turn','turnUp','lower',104,31,roll,s<0));
 for(const [i,v] of [.156,.785,.87].entries()){
  parts.push(sew(label+' turn edge '+i,128,u=>roll(u,v,.53),i===2?.83:.51,i===2?'drillEdge':'drillThread'));
 }
 const cuff=(u,v,h=0)=>roll(.26+.029*(u-.5)+.006*v,.12+.75*v,.88+.73*sin(PI*u)+h);
 parts.push(grid(label+' turn seam','drillLap','lower',8,32,cuff,s<0));
 for(const edge of [0,1]){
  parts.push(grid(label+' turn side '+edge,'drillEdge','lower',2,32,
   (u,v)=>cuff(edge,v,-.91*u),(s>0)!==(edge===1)));
 }
 for(const [i,v] of [0,1].entries()){
  parts.push(strip(label+' inside fold '+i,'drillInside','lower',104,1,
   (u,t)=>roll(u,v,-t*(v?1.6:.4)),(s>0)===(v===0)));
 }
 for(const [i,u] of [.17,.83].entries()){
  parts.push(sew(label+' turned row '+i,37,v=>cuff(u,v,.49)));
 }
}

export function tobinLegwear(){
 const base=tobinTrousers(),parts=[base];
 const lining=trimPanel(base,(_,y)=>277-y);
 parts.push({name:'Trouser lining',kind:'drillInside',layer:'lower',
  vertices:lining.vertices,triangles:lining.triangles.map(([a,b,c])=>[a,c,b])});
 for(const [s,label] of sides)sideFinish(parts,base,s,label);
 for(const p of parts)if(!p.vertices.every(v=>v.every(Number.isFinite)))throw Error('Open seam on '+p.name);
 return parts;
}
