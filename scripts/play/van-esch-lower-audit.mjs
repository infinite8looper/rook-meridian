import {depthField} from './cast-strands.mjs';
import {panelEdges} from './cast-pattern.mjs';
import {crossings} from './cast-crossings.mjs';
import {clothRay} from './tailor-twill.mjs';
import {legAxis,tau} from './van-esch-lower.mjs';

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
 for(let y=856;y<=900;y+=7){
  compare('waist',body,leg,0,y,6);
  compare('waistUnderCoat',leg,hem,0,y,6);
 }
 for(const [i,s] of [1,-1].entries()){
  const boot=clothRay(parts[1+i]);
  for(let y=53;y<164;y+=6)compare(y<85?'heel':'ankle',body,boot,s*126,y,-52);
  for(let y=155;y<166;y+=2)compare('ankleUnderCuff',boot,leg,s*126,y,-52);
  for(let y=295;y<=682;y+=21){
   const [x,z]=legAxis(y);
   compare(y<420?'calf':'kneeThigh',body,leg,s*x,y,z);
  }
  const hand=skin.vertices.filter(([x,y],j)=>s*x>0&&skin.areas[j].endsWith('arm')&&y<880);
  const points=parts[0].vertices.filter(([x,y])=>x*s>120&&y>660);
  let distance=Infinity;
  for(const [a,b,c] of hand)for(const [x,y,z] of points){
   if(Math.abs(y-b)>60)continue;
   distance=Math.min(distance,(x-a)**2+(y-b)**2+(z-c)**2);
  }
  samples[i?'leftHandVertex':'rightHandVertex']=mm(Math.sqrt(distance));
 }
 const outsole=parts.filter(m=>m.name==='Laminated sole');
 let bottom=Infinity,foot=Infinity;
 for(const m of parts)for(const [,y] of m.vertices)bottom=Math.min(bottom,y);
 const tops=outsole.map(m=>depthField({...m,vertices:m.vertices.map(([x,y,z])=>[x,z,y])}));
 for(const [x,y,z] of skin.vertices)if(y<75){
  const shelf=tops[x>0?0:1](x,z);
  if(!Number.isFinite(shelf))throw Error('Foot outside tread at '+[x,y,z]);
  foot=Math.min(foot,y-shelf);
 }
 const lugs=parts.filter(m=>/^Lug \d/.test(m.name)&&m.vertices.every(p=>p[1]===0));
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
   if(j<=3||m.name==='Laminated sole'){
    const loops=panelEdges(m).map(t=>t.length);
    shell.push({name:m.name,loops,euler:m.vertices.length-(m.triangles.length+loops.reduce((a,b)=>a+b,0))/2});
   }
  }
  if(m.name.endsWith(' lining'))continue;
  for(const p of m.vertices){
   model.vertices.push(p);who.push({m,owner,base:j<=3||m.name==='Laminated sole'});
  }
  for(const t of m.triangles)if(t.some(i=>m.vertices[i][1]<925))model.triangles.push(t.map(i=>i+offset));
 }
 const label=t=>who[t.t[0]],kind=x=>x.owner.endsWith('Boot')?'boots':x.owner;
 const cuts={body:0,hands:0,coat:0,self:0,feet:0,cuff:0};
 // Test the four interfaces plus all three main shells and both
 // sole meshes against themselves. Leave sewn relief within a layer
 // and the intentionally inset sole-to-upper join out of the count.
 const {count}=crossings(model,()=>true,(p,q)=>{
  const a=label(p),b=label(q),x=kind(a),y=kind(b);
  if(x===y)return x!=='body'&&x!=='coat'&&a.base&&b.base&&
    (a.m===b.m||a.owner.endsWith('Boot')&&b.owner.endsWith('Boot'));
  return x==='boots'||y==='boots'||x==='trousers'||y==='trousers';
 },(p,q)=>{
  const a=label(p),b=label(q);
  const body=a.owner==='body'?p:b.owner==='body'?q:null;
  if(body)cuts[body.t.some(i=>skin.areas[i].endsWith('arm'))?'hands':'body']++;
  else if(a.owner==='coat'||b.owner==='coat')cuts.coat++;
  else if(a.m===b.m)cuts.self++;
  else if(kind(a)===kind(b))cuts.feet++;
  else cuts.cuff++;
 });
 if(Object.values(cuts).some(Boolean))throw Error('Garment crossings '+JSON.stringify(cuts));
 return {counts,shell,checked:count,cuts,...garmentClearance(skin,coat[0],parts)};
}
