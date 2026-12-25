import {trimPanel} from './cast-pattern.mjs';
import {grid,cord} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {clothRay} from './tailor-twill.mjs';
import {porterEase as s,porterBell as g} from './porter-head.mjs';
import {legAxis,tau,mix,porterTrousers,finishHem} from './porter-lower.mjs';
import {upper,outsole} from './porter-lower-boots.mjs';
import {bootTrim} from './porter-lower-laces.mjs';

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
function rivet(parts,name,[x,y,z],nx,nz){
 const rows=[[4.8,-1.26],[4.8,.63],[4.1,1.23],[3.3,1.54],[3.1,1],[2.4,.6],[0,.48]];
 parts.push(grid(name,'stud','trousers',18,6,(u,v)=>{
  const [r,h]=rows[Math.round(v*6)],a=u*tau;
  return [x+nx*h+nz*r*Math.cos(a),y+r*Math.sin(a),z+nz*h-nx*r*Math.cos(a)];
 }));
}

export function pockets(parts,shell){
 const {plate,seam}=tools(parts,'trousers');
 const front=depthField(shell),back=depthField({...shell,vertices:shell.vertices.map(([x,y,z])=>[x,y,-z])});
 const radial=clothRay(shell);
 const fly=(u,v,t=1)=>{
  const y=899+v*101,x=20*u-2;
  return [x,y,front(x,y)+t*1.84-.31];
 };
 plate('Covered fly','pocket',6,40,fly);
 for(const u of [.12,.85])seam('Fly seam','seam',42,v=>fly(u,v),1);
 seam('Seat join','seam',58,v=>{const y=835+164*v;return [0,y,-back(0,y)-.48]},1.34);
 for(const side of [-1,1]){
  const word=side>0?'Right':'Left';
  const outside=depthField({...shell,vertices:shell.vertices.map(([x,y,z])=>[z,y,side*x])});
  // Two pleats meet under a broad flap with two small weathered press studs.
  const cargo=(u,v,t=1)=>{
   const z=(u-.5)*137+1.5+6*v,y=620+v*181+6*g((u-.98)/.12)+3*g(u/.07);
   const fold=3.5*s((.18-Math.abs(u-.5))/.04);
   const base=outside(z,y);
   const eased=.4*outside(z,626)+.6*outside(z,779);
   const rise=5.5+Math.sin(Math.PI*v)*3.5+fold+1.52*Math.cos(11*v+u*5);
   return [side*mix(base-.33,Math.max(base+2,base*.53+eased*.47)+rise,t),y,z];
  };
  plate(word+' cargo bellows','pocket',36,46,cargo,side>0);
  const flap=(u,v,t=1)=>{
   const y=758+v*57+4*g(u/.07)+6*g((u-1)/.07),z=8+142*(u-.5)*(1-.055*(1-v)**8);
   const base=outside(z,y),top=outside(z,811);
   const rise=17.9-8*v**3+1.76*Math.sin(u*7);
   return [side*mix(base-.32,Math.max(base,.62*base+.38*top)+rise,t),y,z];
  };
  plate(word+' storm flap','pocket',40,21,flap,side>0);
  for(const u of [.04,.32,.68,.96])seam(word+' pleat','seam',52,v=>cargo(u,.025+v*.73),1.08);
  for(const v of [.07,.9])seam(word+' flap stitching','seam',36,u=>flap(u,v),1.2);
  seam(word+' cargo bottom','seam',35,u=>cargo(u,.023),1.19);
  for(const u of [.13,.87])rivet(parts,word+' cargo snap',flap(u,.26),side,0);
  const panel=(u,v,t=1)=>{
   const x=side*(48+97*u-9*v+9*(1-v)*(1-u));
   const y=869+119*v+18*(1-v)*(2*u-1)**2;
   return [x,y,-back(x,y)+.37-t*(2.86+g((u-.57)/.17))];
  };
  plate(word+' rear pocket','pocket',34,36,panel,side>0);
  const lid=(u,v,t=1)=>{
   const y=962+37*v+4*g(u/.12),x=side*(40+96*u+6*(1-v)**2);
   return [x,y,-back(x,y)+.28-t*(6.9-v*1.3)];
  };
  plate(word+' rear flap','pocket',30,10,lid,side>0);
  for(const u of [.04,.96])seam(word+' seat stitch','seam',30,v=>panel(u,.03+.76*v),1);
  for(const v of [.04,.09])seam(word+' rear base','seam',30,u=>panel(u,v),.9);
  seam(word+' flap edge','seam',32,u=>lid(u,.11),1.15);
  for(const u of [.15,.82])rivet(parts,word+' seat snap',lid(u,.34),0,-1);
  // Inset diagonal at the top of the front scoop.
  for(const d of [0,5])seam(word+' hip opening','seam',34,u=>{
   const y=994-67*u,x=side*(119+d+30*u);
   return [x,y,front(x,y)+1.1];
  },1.17);
  const leg=(angle,y,r)=>{
   const [x,z]=legAxis(y);
   return radial(x*side,y,z,Math.sin(angle)*side,Math.cos(angle),r);
  };
  const reinforcement=(u,v,t=1)=>{
   const angle=(u-.5)*2.58;
   const y=437+176*v+19*angle*angle*(1-v)-11*v*angle**2;
   return leg(angle,y,t*2.28-.37);
  };
  plate(word+' articulated knee','guard',52,66,reinforcement,side<0);
  for(const v of [.034,.071,.5,.94,.97])seam(word+' knee row','seam',64,u=>reinforcement(u,v),.92);
  for(const u of [.028,.97])seam(word+' knee edge','seam',58,v=>reinforcement(u,v),1.04);
  for(const t of [1.61,1.68])seam(word+' outseam','seam',134,v=>leg(t,256+360*v,.68),.94);
  const lip=trimPanel(shell,(x,y,z)=>Math.min(x*side,y>400?-1:finishHem(x,z)+14-y));
  const raised=lip.vertices.map(([x,y,z])=>{
   const [c,d]=legAxis(y),r=Math.hypot(x*side-c,z-d);
   return [x+(x-side*c)*1.4/r,y,z+(z-d)*1.4/r];
  });
  parts.push({...lip,name:word+' cuff edge',kind:'cuff',vertices:raised});
 }
}

// Weld the periodic seam and collapsed pole after rounding. Duplicate
// indices at the same position make adjacent triangles appear unrelated.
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
export function porterUniformLower(skin){
 const shell=porterTrousers(skin);
 const parts=[shell,upper(1),upper(-1),outsole(1),outsole(-1)];
 pockets(parts,shell);
 for(const [i,side] of [1,-1].entries())bootTrim(parts,side,parts[i+1],tools(parts,'boots'));
 for(const m of parts){
  for(const p of m.vertices)for(let k=0;k<3;k++){
   if(!Number.isFinite(p[k]))throw Error('Check '+m.name+' at '+p);
   p[k]=+p[k].toFixed(4);
  }
  if(m.kind==='eyelet'||m.kind==='stud'||m.name.startsWith('Raised sole binding')||m.name.startsWith('Top binding'))closePeriod(m);
 }
 // Include the inside of the returned hem, pocket lips and footwear.
 for(const m of parts.slice())if(m.name!=='Stacked outsole'){
  parts.push({...m,name:m.name+' lining',kind:'underside',triangles:m.triangles.map(([a,b,c])=>[a,c,b])});
 }
 return parts;
}
