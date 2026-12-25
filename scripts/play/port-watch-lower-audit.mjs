import {depthField} from './cast-strands.mjs';
import {topology} from './port-watch-shirt-audit.mjs';
import {crossings} from './cast-crossings.mjs';
import {clothRay} from './tailor-twill.mjs';
import {legAxis,tau} from './port-watch-lower.mjs';

const mm=x=>+x.toFixed(3);

export function garmentClearance(skin,coat,parts){
 const body=clothRay({...skin,triangles:skin.triangles.filter(t=>t.every(i=>!skin.areas[i].endsWith('arm')))});
 const leg=clothRay(parts[0]),hem=clothRay(coat),samples={};
 const compare=(id,inner,outer,x,y,z)=>{
  for(let j=0;j<40;j++){
   const u=Math.sin(tau*(j+.37)/40),v=Math.cos(tau*(j+.37)/40);
   const a=inner(x,y,z,u,v),b=outer(x,y,z,u,v);
   const d=(b[0]-a[0])*u+(b[2]-a[2])*v;
   samples[id]=Math.min(samples[id]??1e5,mm(d));
  }
 };
 for(let y=983;y<=996;y+=3){
  compare('waist',body,leg,0,y,6);
  compare('waistUnderCoat',leg,hem,0,y,6);
 }
 for(const [i,s] of [1,-1].entries()){
  const boot=clothRay(parts[1+i]);
  for(let y=38;y<234;y+=5)compare(y<85?'heel':'ankle',body,boot,s*155,y,-49);
  for(let y=223;y<234;y+=2)compare('ankleUnderCuff',boot,leg,s*155,y,-49);
  for(let y=247;y<=742;y+=15){
   const [x,z]=legAxis(y);
   compare(y<420?'calf':'kneeThigh',body,leg,s*x,y,z);
  }
  const hand=skin.vertices.filter(([x,y],j)=>s*x>0&&skin.areas[j].endsWith('arm')&&y<880);
  const points=parts.filter(m=>m.layer==='trousers'&&m.kind!=='underside').flatMap(m=>m.vertices.filter(([x,y])=>x*s>131&&y>690));
  let distance=Infinity;
  for(const [a,b,c] of hand)for(const [x,y,z] of points){
   if(Math.abs(y-b)>60)continue;
   distance=Math.min(distance,(x-a)**2+(y-b)**2+(z-c)**2);
  }
  samples[i?'leftHandVertex':'rightHandVertex']=mm(Math.sqrt(distance));
 }
 const outsole=parts.filter(m=>m.name==='Stacked outsole');
 let bottom=Infinity,foot=Infinity;
 for(const m of parts)for(const [,y] of m.vertices)bottom=Math.min(bottom,y);
 const tops=outsole.map(m=>depthField({...m,vertices:m.vertices.map(([x,y,z])=>[x,z,y])}));
 for(const [x,y,z] of skin.vertices)if(y<75){
  const shelf=tops[x>0?0:1](x,z);
  if(!Number.isFinite(shelf))throw Error('Foot outside tread at '+[x,y,z]);
  foot=Math.min(foot,y-shelf);
 }
 const lugs=parts.filter(m=>m.kind==='lug'&&m.vertices.every(p=>p[1]===0));
 const contacts=[1,-1].map(s=>lugs.filter(m=>s*m.vertices[0][0]>0).length);
 return {samples,groundMm:bottom,footAboveSoleMm:mm(foot),contacts};
}
export function lowerCheck(skin,coat,parts){
 const model={vertices:[],triangles:[]},who=[],shell=[],counts={};
 const names=['body','trousers','rightBoot','leftBoot'];
 for(const [j,m] of [skin,...parts,...coat].entries()){
  const offset=model.vertices.length,owner=names[j]||m.layer;
  if(j>0&&j<=parts.length){
   counts[m.kind]=(counts[m.kind]||0)+1;
   if(j<=3||m.name==='Stacked outsole'){
    const shape=topology(m);
    if(!shape.connected||shape.pinches)throw Error('Bad vertex fan '+m.name);
    shell.push(shape);
   }
  }
  if(m.kind==='lining'||m.name.endsWith(' lining'))continue;
  for(const p of m.vertices){
   model.vertices.push(p);who.push({m,owner,base:j<=3||m.name==='Stacked outsole'});
  }
  for(const t of m.triangles)if(t.some(i=>m.vertices[i][1]<1060))model.triangles.push(t.map(i=>i+offset));
 }
 const sewn={shell:0,details:0,self:0};
 const label=t=>who[t.t[0]],kind=x=>x.owner.endsWith('Boot')?'boots':x.owner;
 const cuts={body:0,hands:0,coat:0,self:0,feet:0,cuff:0};
 // Test the four interfaces plus all three main shells and both
 // sole meshes against themselves. Count same-layer seams, applied details and
 // seated outsole joints separately from inter-garment collisions.
 const {count}=crossings(model,()=>true,(p,q)=>{
  const a=label(p),b=label(q),x=kind(a),y=kind(b);
  if(x===y)return x!=='body'&&x!=='coat';
  return x==='boots'||y==='boots'||x==='trousers'||y==='trousers';
 },(p,q)=>{
  const a=label(p),b=label(q);
  const body=a.owner==='body'?p:b.owner==='body'?q:null;
  if(body)cuts[body.t.some(i=>skin.areas[i].endsWith('arm'))?'hands':'body']++;
  else if(a.owner==='coat'||b.owner==='coat')cuts.coat++;
  else if(a.m===b.m){if(a.base)cuts.self++;else sewn.self++}
  else if(a.owner.endsWith('Boot')&&b.owner.endsWith('Boot'))cuts.feet++;
  else if(kind(a)===kind(b)){if(a.base||b.base)sewn.shell++;else sewn.details++}
  else cuts.cuff++;
 });
 if(Object.values(cuts).some(Boolean))throw Error('Garment crossings '+JSON.stringify(cuts));
 return {counts,shell,checked:count,cuts,sewn,...garmentClearance(skin,coat[0],parts)};
}
