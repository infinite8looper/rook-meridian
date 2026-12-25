import {fatherJeans,jeanHem,waistHeight} from './father-jeans.mjs';
import {depthField} from './cast-strands.mjs';
import {panelEdges,trimPanel} from './cast-pattern.mjs';
import {grid} from './tailor-coat.mjs';
import {pow} from './portable-pow.mjs';
import {binding,seam} from './senet-stitch.mjs';

const {abs,sin,cos,hypot,PI}=Math;
const mix=(a,b,t)=>a+t*(b-a);
const sides=[[1,'Right'],[-1,'Left']];
const piece=(label,kind,n,m,at,flip=false)=>grid(label,kind,'lower',n,m,at,flip);
const stitch=(label,n,at,r=.45,kind='indigoThread')=>seam(label,kind,'lower',n,at,r);
const distance=(p,q)=>hypot(...p.map((x,i)=>x-q[i]));

function welts(parts,base){
 // Rerun the hem cuts at the two stitch heights, so the seams follow
 // the actual folded, slanted leg rather than a horizontal circle.
 for(const d of [0,6.5,11.5]){
  const cloth=d?trimPanel(base,(x,y,z)=>y-jeanHem(x,z)-d):base;
  for(const edge of panelEdges(cloth)){
   const [x,y]=edge[0],belt=y>850;
   if(d&&belt)continue;
   const ring=[edge[0]];
   for(const p of edge.slice(1))if(distance(p,ring.at(-1))>1.65)ring.push(p);
   if(distance(ring[0],ring.at(-1))<1.56)ring.pop();
   const label=belt?'Waistband':(x>0?'Right':'Left')+' hem '+d;
   const path=ring.map(([x,y,z])=>belt?[x,y,z]:
    [x+.006*(x-(x>0?137:-139)),y,z+.006*(z+8)]);
   parts.push(binding(label,d?'indigoThread':'denimFold','lower',[...path,path[0]],d?.45:.97));
  }
 }
 const inner=trimPanel(base,(x,y)=>174-y);
 parts.push({...inner,name:'Turned denim inside both cuffs',kind:'denimBack',triangles:inner.triangles.map(([a,b,c])=>[a,c,b])});
}

function backPanels(parts,base){
 const back=depthField({...base,vertices:base.vertices.map(([x,y,z])=>[x,y,-z])});
 for(const [s,label] of sides){
  // The photographed pocket runs under the coat and has a shallow
  // point at the lower edge. Carry it up to a separate double welt.
  const pocket=(u,v,r=0)=>{
   const x=s*(37+106*u+3.2*v);
   const y=mix(758+38*abs(u-.515)-3.2*s+5*u,842-7*u,v);
   return [x,y,-back(x,y)-1.47-1.32*sin(u*PI)*sin(v*PI)-r];
  };
  parts.push(piece(label+' patch pocket','denimPocket',43,29,pocket,s>0));
  for(const [i,t] of [.047,.102].entries()){
   parts.push(stitch(label+' pocket point '+i,54,u=>pocket(u,t,.67),.59,'ochreThread'));
   for(const a of [t,1-t])parts.push(stitch(label+' pocket side '+a,36,v=>pocket(a,v,.57),.51,'ochreThread'));
  }
  for(const t of [.92,.98])parts.push(stitch(label+' pocket top '+t,52,u=>pocket(u,t,.62),.52));
 }
 const seat=(u,v,r=0)=>{
  const x=9*(u-.5),y=760+111*v;
  return [x,y,-back(x,y)-.95-.45*sin(u*PI)-r];
 };
 parts.push(piece('Seat join','denimFold',6,60,seat,true));
 for(const u of [.26,.78])parts.push(stitch('Seat row '+u,72,v=>seat(u,v,.43),.4,'ochreThread'));
}

function fronts(parts,base){
 const front=depthField(base);
 const fly=(u,v,h=0)=>{
  const x=-36*u*(1-.57*pow(1-v,6))+4,y=798+68*v+14*u**2*(1-v);
  return [x,y,front(x,y)+1.13+.67*sin(u*PI)+h];
 };
 parts.push(piece('Fly facing','denimFold',14,45,fly,true));
 for(const u of [.078,.89,.97])parts.push(stitch('Fly topstitch '+u,43,v=>fly(u,v,.52),.52,u>.5?'ochreThread':'denimBack'));
 for(const v of [.061,.129])parts.push(stitch('Fly curve '+v,23,u=>fly(u,v,.63),.49,'ochreThread'));
 for(const [s,label] of sides){
  const belt=(u,v)=>{
   const x=s*(56+12*u+3*v),y=waistHeight(x,80)-7-41*v;
   return [x,y,front(x,y)+1.71+.72*sin(v*PI)];
  };
  parts.push(piece(label+' belt loop','denimPocket',9,24,belt,s>0));
 }
}

function sidePanels(parts,base){
 for(const [s,label] of sides){
  const side=depthField({...base,vertices:base.vertices.map(([x,y,z])=>[z,y,x*s])});
  const outseam=(u,v,h=0)=>{
   const y=106+740*v;
   const z=-19-19*sin(PI*v*1.37)+2.6*sin(17*v)+8*(u-.5);
   return [s*(side(z,y)+1.04+.45*sin(u*PI)+h),y,z];
  };
  parts.push(piece(label+' felled seam','denimFold',5,346,outseam,s>0));
  for(const u of [.2,.81])parts.push(stitch(label+' side stitching '+u,360,t=>outseam(u,t,.46)));
 }
}

export function fatherDenim(base=fatherJeans()){
 const parts=[base];
 welts(parts,base);
 backPanels(parts,base);
 fronts(parts,base);
 sidePanels(parts,base);
 for(const m of parts)for(const p of m.vertices)
  if(!p.every(Number.isFinite))throw Error('Unseated detail '+m.name);
 return parts;
}
