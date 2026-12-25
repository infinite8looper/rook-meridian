import {depthField} from './cast-strands.mjs';
import {grid} from './tailor-coat.mjs';
import {patternRow} from './cast-pattern.mjs';
import {ramp} from './mair-knit.mjs';
import {seam,snap,folded} from './mair-wrap.mjs';

const {sin,cos,abs,max,min,sqrt,PI}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const panel=(name,kind,w,h,fn,flip)=>grid('Mair · '+name,kind,'apron',w,h,fn,flip);
const reverse=({vertices,triangles})=>({vertices:vertices.map(([x,y,z])=>[x,y,-z]),triangles});
// Unwrap each shoulder around the axis through the upper chest.
// Sample the farthest triangle, including the true shoulder seam.
function shoulder(m){
 const vertices=m.vertices.map(([x,y,z])=>[x,100*(Math.atan2(y-1380,z+18)+(y<1380&&z< -18?2*PI:0)),Math.hypot(y-1380,z+18)]);
 const triangles=m.triangles.filter(t=>t.every(i=>vertices[i][1]>=-14&&vertices[i][1]<340&&abs(vertices[i][0])<=145&&vertices[i][2]>12));
 return depthField({vertices,triangles});
}
export function mairStraps(m){
 const front=depthField(m),rear=depthField(reverse(m)),rise=shoulder(m);
 const out=[],add=(...p)=>out.push(...p);
 const chest=(x,y)=>max(front(x,y),0);
 // Buff linen facing. Copy the real cut of the knit neckline down to
 // the opening of her shirt, then roll an independent collar on top.
 const lip=(x,y)=>max(chest(x,y),110-.51*(y-1380))+4.2+1.45*sin(.26*x+.024*y);
 const linen=(u,v,d=0)=>{
  const x=65*(2*u-1),y=mix(1301,1378+70*ramp(15,65,abs(x)),v);
  return [x,y,lip(x,y)+d];
 };
 add(folded('linen','buffLinen',55,48,linen,1.5),
  seam('linen opening',v=>linen(.51,v,1.5),28,1,'buffLinen'));
 for(const s of [-1,1]){
  const side=s>0?'right':'left';
  // Roll the facing back toward the shoulder and close the collar
  // return. Profile views expose the space under a single planar flap.
  const fold=(u,v,d=0)=>{
   const x=s*(65.15+.93*u+1.6*sin(PI*u)),y=1300+147*v;
   const f=lip(s*65,y),z=mix(f,chest(x,y)+1.55,u);
   return [x+s*d,y,z];
  };
  const stand=(u,v,d=0)=>{
   const y=1447+v*(18+6*u);
   const [base,,at]=fold(u,1),x=base+s*3*u*v;
   const z=at-v*(1+12*u);
   return [x+s*d,y,z];
  };
  add(panel(side+' facing turn','buffLinen',12,74,fold,s<0),
   panel(side+' top return','buffLinen',12,20,stand,s<0));
  const leaf=(u,v,d=0)=>{
   const x=s*mix(48+16*v,79-7*v,u),y=mix(1385+26*(1-u),1468-11*u,v);
   return [x,y,max(115-.51*(y-1380),chest(x,y))+10+4*sin(u*PI)+d];
  };
  const facingTurn=(u,v)=>{
   const [x,y,z]=leaf(1,v);
   return [x+s*(.08+1.9*sin(PI*u)),y,mix(z-.2,chest(x,y)+2.5,u)];
  };
  add(panel(side+' undercollar','buffLinen',22,44,facingTurn,s<0),
   folded(side+' pointed collar','buffLinen',16,28,leaf,2.75,s<0),
   seam(side+' collar stitch',v=>leaf(.91,.05+v*.9,2.28),28,.75,'buffLinen'));
  const line=(u,v,d=0)=>{
   const w=24+8*ramp(.45,.65,v);
   if(v<.22){
    const y=mix(1276,1380,v/.22),x=s*(80+(u-.5)*w+14*ramp(.08,.22,v));
    const z=max(chest(x,y)+7,176-.23*(y-1276)-.016*max(0,y-1300)**2);
    return [x,y,z+d];
   }
   if(v>.76){
    const y=mix(1380,1256,(v-.76)/.24),x=s*(17+(u-.5)*w+53*ramp(1,.76,v));
    return [x,y,-rear(x,y)-5-d];
   }
   const x=s*(94+9*ramp(.22,.44,v)-33*ramp(.52,.76,v)+(u-.5)*w);
   const t=PI*(v-.22)/.54,r=rise(x,100*t)+5+d+2*ramp(.4,.22,v);
   return [x,1380+sin(t)*r,-18+cos(t)*r];
  };
  add(folded(side+' harness','hideBand',12,150,line,2.35,s<0),
   ...[.11,.89].map(i=>seam(side+' harness thread '+i,v=>line(i,v,2.48),204,.85)),
   snap(side+' brass catch',(x,y)=>176.4-.22*(y-1285),s*80,1285,8));
  // The strap continues below a rectangular saddle stitched junction.
  const band=(u,v,d=0)=>{
   const y=1054+190*v,x=s*(53-36*v+(u-.5)*29);
   return [x,y,-max(rear(x,y)+4,102-24*ramp(1074,1111,y))-d];
  };
  add(panel(side+' stay','hideBand',10,70,band,s>0),
   ...[.1,.9].map(i=>seam(side+' stay thread '+i,v=>band(i,v,1.65),80,.85)),
   snap(side+' belt rivet',(x,y)=>-104,s*51,1062,9,-1));
  // The long ribbed placket passes the outer edge of the bib. The
  // fastening side carries all five horn buttons.
  const facing=[[848,162,156,46],[952,144,164,54],[1015,130,175,55],
   [1078,120,174,58],[1140,112,155,45],[1200,103,163,36],
   [1270,96,168,37],[1305,96,151,31],[1360,111,113,26],[1420,128,68,36]];
  const edge=(x,y)=>{
   const [inner,z,k]=patternRow(facing,y),u=(s*x-inner)/39;
   return z-k*u+3.1*sin(PI*u);
  };
  const border=(u,v,d=0)=>{
   const y=848+v*572,x=s*(patternRow(facing,y)[0]+u*39);
   return [x,y,edge(x,y)+d];
  };
  add(panel(side+' knit placket','wool',18,170,border,s<0),
   seam(side+' rib return',v=>border(.05,v,3.7),190,1.35,'wool'));
  if(s<0)for(const y of [874,990,1100,1219,1322]){
   const v=(y-848)/572,[x]=border(.51,v);
   add(snap('horn button '+y,(p,q)=>edge(p,q)+5,x,y,14,1,'brownHorn'));
  }
 }
 const pad=(u,v,d=0)=>{
  const x=68*(u-.5),y=1226+49*v;
  return [x,y,-max(110,rear(x,y)+13)-d];
 };
 add(panel('strap junction','hideBand',25,18,pad,true),
  ...[.1,.9].flatMap(q=>[seam('junction rail '+q,v=>pad(q,.14+.72*v,1.5),10),
   seam('junction welt '+q,u=>pad(.09+.82*u,q,1.5),14),
   seam('cross tack '+q,v=>pad(.18+.64*v,mix(q,.99-q,.14+.72*v),q>.5?3.4:1.5),16,.77)]));
 return out;
}
