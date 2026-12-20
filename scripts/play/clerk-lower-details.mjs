import {grid,cord} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {clothRay} from './tailor-twill.mjs';
import {clerkEase as s,clerkBell as g} from './clerk-head.mjs';
import {legAxis,tau,mix,clerkTrousers,finishHem} from './clerk-lower.mjs';
import {upper,outsole} from './clerk-lower-boots.mjs';
import {bootTrim} from './clerk-lower-laces.mjs';

const path=(n,at)=>Array.from({length:n+1},(_,i)=>at(i/n));
export function tools(parts,layer){
 function seam(name,kind,n,at,r){
  const m=cord(name,kind,layer,path(n,at),r);
  for(let i=1;i<6;i++){
   const k=7*n;
   m.triangles.push([0,i+1,i],[k,k+i,k+i+1]);
  }
  parts.push(m);
 }
 function plate(label,kind,w,h,at,flip=false){
  parts.push(grid(label,kind,layer,w,h,(u,v)=>at(u,v,1),flip));
  for(const e of [0,1]){
   parts.push(grid(label+' edge '+e,kind,layer,h,1,(v,t)=>at(e,v,t),flip===!!e));
   parts.push(grid(label+' fold '+e,kind,layer,w,1,(u,t)=>at(u,e,t),flip!==!!e));
  }
 }
 return {plate,seam};
}
function pockets(parts,shell){
 const {plate,seam}=tools(parts,'trousers');
 const field=clothRay(shell),front=depthField(shell);
 const back=depthField({...shell,vertices:shell.vertices.map(([x,y,z])=>[x,y,-z])});
 const point=(x,y,h=0)=>[x,y,front(x,y)+h];
 // 01 face-on, a fly and shallow J stitch. Only the very bottom of
 // the rear welts is visible below the jacket in the back painting.
 const fly=(u,v,h)=>point(1+31*u,868+86*v+18*u*u,2.75*h-.44);
 plate('Fly facing','facing',22,31,fly);
 seam('Fly edge','sewn',40,t=>fly(.045,t,1),.84);
 for(const i of [.81,.94]){
  seam('Fly seam','sewn',39,t=>fly(i,t,1),.6);
  seam('Fly seam','sewn',27,t=>fly(i*t,.02,1),.6);
 }
 seam('Seat join','sewn',59,t=>[0,846+114*t,-back(0,846+114*t)-.32],.86);
 for(const side of [1,-1]){
  const welt=(u,v,h)=>{
   const x=side*(64+88*u),y=948-4*u+11*v;
   return [x,y,-back(x,y)-h*2.27+.22];
  };
  plate('Rear welt','facing',27,4,welt,side>0);
  for(const v of [.11,.84])seam('Rear pocket stitch','sewn',30,u=>welt(u,v,1),.53);
  const sideCut=(y,theta,lift)=>{
   const [x,z]=y<812?legAxis(y):[92,-14];
   return field(x*side,y,z,side*Math.cos(theta),Math.sin(theta),lift);
  };
  for(const a of [-.025,.018])seam('Outseam','sewn',163,t=>sideCut(144+803*t,a,.47),.73);
  const inset=(u,v,h)=>sideCut(802+145*v,.117+.52*v+.135*u,1.58*h-.24);
  plate('Slash pocket','facing',7,52,inset,side>0);
  for(const u of [.14,.87])seam('Hip stitch','sewn',47,t=>inset(u,t,1),.54);
  const end=(u,v,h)=>{
   const a=u*tau,y=141+22*v;
   const p=sideCut(y,a,.89*h-.21);
   return sideCut(finishHem(p[0],p[2])+3.4+16*v,a,.89*h-.21);
  };
  parts.push(grid('Turned hem','binding','trousers',96,7,(u,v)=>end(u,v,1),side>0));
  for(const v of [0,1])parts.push(grid('Hem return','binding','trousers',96,1,(u,t)=>end(u,v,t),!!v!==(side>0)));
  for(const v of [.22,.83])seam('Hem thread','sewn',90,u=>end(.001+.998*u,v,1),.59);
 }
}
function closePeriod(piece){
 const keys=new Map(),points=[];
 const indices=piece.vertices.map(p=>{
  const key=p.join(',');
  if(!keys.has(key))keys.set(key,points.push(p)-1);
  return keys.get(key);
 });
 piece.vertices=points;
 piece.triangles=piece.triangles.map(t=>t.map(i=>indices[i])).filter(t=>new Set(t).size===3);
}
export function clerkUniformLower(skin){
 const shell=clerkTrousers(skin);
 const parts=[shell,upper(1),upper(-1),outsole(1),outsole(-1)];
 pockets(parts,shell);
 for(const [i,side] of [1,-1].entries())bootTrim(parts,side,parts[i+1],tools(parts,'boots'));
 for(const m of parts){
  for(const p of m.vertices)for(let k=0;k<3;k++){
   if(!Number.isFinite(p[k]))throw Error('Check '+m.name+' at '+p);
   p[k]=+p[k].toFixed(4);
  }
  if(m.kind==='binding'||m.kind==='eyelet'||m.kind==='stud'||m.name.startsWith('Raised sole binding')||m.name.startsWith('Top binding'))closePeriod(m);
 }
 // Include the inside of the returned hem, pocket lips and footwear.
 for(const m of parts.slice())if(m.name!=='Stacked outsole'){
  parts.push({...m,name:m.name+' lining',kind:'underside',triangles:m.triangles.map(([a,b,c])=>[a,c,b])});
 }
 return parts;
}
