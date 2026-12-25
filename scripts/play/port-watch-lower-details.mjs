import {grid,cord} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {clothRay} from './tailor-twill.mjs';
import {ease as s,bell as g} from './port-watch-shirt.mjs';
import {legAxis,tau,mix,watchTrousers,finishHem} from './port-watch-lower.mjs';
import {upper,outsole} from './port-watch-lower-boots.mjs';
import {bootTrim} from './port-watch-lower-laces.mjs';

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
 const fly=(u,v,h)=>point(-3+38*u,830+129*v+16*u*u,2.85*h-.29);
 plate('Fly fastening','facing',22,41,fly);
 seam('Fly edge','sewn',48,t=>fly(.04,t,1),1.04);
 for(const i of [.81,.954]){
  seam('Fly seam','sewn',43,t=>fly(i,t,1),.79);
  seam('Fly seam','sewn',25,t=>fly(i*t,.03,1),.82);
 }
 seam('Seat join','sewn',59,t=>[0,837+131*t,-back(0,837+131*t)-.6],1.26);
 for(const side of [1,-1]){
  const loop=(u,v,h)=>point(side*(81+14*u),951+24*v,(4.1+1.72*Math.sin(Math.PI*v))*h-.44);
  plate('Waist tab','binding',6,12,loop,side<0);
  for(const u of [.15,.85])seam('Belt thread','sewn',9,t=>loop(u,t,1),.77);
  const flap=(u,v,h=1)=>{
   const x=side*(34+99*u),y=913-10*u+41*v+6*s((u-.85)/.15)*(1-v);
   return [x,y,-back(x,y)-(5.65-2.24*v)*h+.2];
  };
  plate('Back flap','facing',39,19,flap,side>0);
  function edges(name,p){
   for(const u of [.04,.96])seam(name,'sewn',22,t=>p(u,t),.88);
   for(const v of [.07,.92])seam(name,'sewn',46,t=>p(t,v),.88);
  }
  edges('Back flap stitch',flap);
  for(const base of [.105,.897]){
   const stud=(at,u,v)=>at(base+.044*Math.cos(u*tau)*v,.22+.104*Math.sin(u*tau)*v,1.6-.7*v*v);
   parts.push(grid('Back rivet','stud','trousers',16,5,(u,v)=>stud(flap,u,v),side<0));
  }
  const sideCut=(y,theta,lift)=>{
   const [x,z]=y<744?legAxis(y):[91,3];
   return field(x*side,y,z,side*Math.cos(theta),Math.sin(theta),lift);
  };
  for(const a of [-.034,.026])seam('Outseam','sewn',193,t=>sideCut(237+728*t,a,.72),.94);
  const inset=(u,v,h)=>sideCut(808+158*v,.143+.494*v+.099*u,2.63*h-.27);
  plate('Slash pocket','facing',7,52,inset,side>0);
  for(const u of [.12,.9])seam('Hip stitch','sewn',50,t=>inset(u,t,1),.77);
  // Wrap the pocket around the thigh. Reduce the gusset beneath the fingers.
  const bag=(u,v,h=1)=>{
   const y=593+196*v-5*u+4.7*g((u-.02)/.06)*(1-v);
   const theta=-1.054+1.998*u+.117*(v-.5);
   const pleat=5.2*g((u-.547+.072*v)/.054)-3.8*g((u-.49+.072*v)/.047);
   const ease=1-.82*s((y-678)/52)*s((theta+.37)/.77);
   const fullness=9.26+8.11*Math.sin(Math.PI*v)+pleat;
   return sideCut(y,theta,(1.73+fullness*ease)*h-.32);
  };
  plate('Bellows pocket','cargo',61,62,bag,side>0);
  for(const u of [.027,.966])seam('Pocket turn','sewn',52,t=>bag(u,t),1.08);
  seam('Pocket floor','sewn',52,t=>bag(t,.028),1.02);
  const lid=(u,v,h=1)=>bag(.02+.96*u,.694+.337*v+.064*g((u-.006)/.061)*(1-v),
   h*(1.09+.24*(1-v)));
  plate('Pocket lid','facing',63,25,lid,side>0);
  edges('Lid stitch',lid);
  for(const base of [.108,.59]){
   parts.push(grid('Field snap','stud','trousers',16,5,(u,v)=>lid(base+.024*Math.cos(u*tau)*v,.188+.063*Math.sin(u*tau)*v,1.22-.28*v*v),side<0));
  }
  const knee=(u,v,h=1)=>{
   const a=2.12*(u-.5),y=375+29*a*a+v*(202-27*a*a);
   return sideCut(y,Math.PI/2+a,3.58*h-.24);
  };
  plate('Knee overlay','knee',53,68,knee,side>0);
  for(const v of [.022,.047,.694,.722,.981])seam('Knee stitch','sewn',65,u=>knee(u,v),1.12);
  for(const u of [.023,.977])seam('Knee stitch','sewn',54,v=>knee(u,v),.87);
  for(const y of [414,503,510,580])seam('Back reinforcement','sewn',72,t=>sideCut(y+14*Math.cos(5*t),-.27-t*2.92,.85),1.04);
  const end=(u,v,h)=>{
   const a=u*tau,y=222+16*v;
   const p=sideCut(y,a,1.53*h-.23);
   return sideCut(finishHem(p[0],p[2])+3.25+12*v,a,1.53*h-.23);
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
export function watchUniformLower(skin){
 const shell=watchTrousers(skin);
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
