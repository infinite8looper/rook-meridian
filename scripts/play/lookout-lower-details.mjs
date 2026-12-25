import {grid} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {rounded} from './lookout-stance.mjs';
import {lookoutTrousers,trouserPoint,ease} from './lookout-lower.mjs';
import {seam,loop,lookoutBoots} from './lookout-lower-boots.mjs';

const {abs,sin,cos,PI,max}=Math;
const layer='trousers';

export function cargoDetails(pants=lookoutTrousers()){
 const out=[];
 const add=m=>{
  if(!m.vertices.every(p=>p.every(Number.isFinite)))throw Error('Panel overhang '+m.name);
  out.push(rounded(m));
 };
 const face=(name,kind,w,h,at,flip=false)=>add(grid(name,kind,layer,w,h,at,flip));
 const pipe=(name,kind,n,at,r)=>add(seam(name,kind,layer,n,at,r));
 const f=depthField(pants),b=depthField({...pants,vertices:pants.vertices.map(([x,y,z])=>[x,y,-z])});
 const front=(x,y,pad=0)=>[x,y,f(x,y)+pad],back=(x,y,pad=0)=>[x,y,-b(x,y)-pad];
 const snap=(name,s,at)=>{
  const rows=[[6.2,-1.1],[6.6,.9],[5.7,2.1],[4.5,2.35],[3.4,1.83],[1.2,2]];
  const m=loop(name,'snap',s,18,5,(u,v)=>{
   const [r,h]=rows[Math.round(v*5)];
   return at(r*cos(u*PI*2),r*sin(u*PI*2),h);
  },'t');
  add({...m,layer});
 };
 // Mostly hidden by the zipped jacket. The narrow overlap lets the
 // fly close inside the jacket without passing through its lining.
 face('Fly','facing',9,37,(u,v)=>front(-26+30*u,805+105*v+6*(1-u)**2,1.31));
 face('Fly fold','facing',2,33,(u,v)=>front(4,805+105*v,1.33-2.11*u));
 pipe('Fly lip','denimEdge',43,t=>front(4,806+104*t,1.3),1.72);
 pipe('Buttonhole stitch','denimThread',32,t=>front(1-25*sin(t*PI*.5),808+96*t*t,1.6),.76);
 face('Waist facing','facing',60,7,(u,v)=>front(278*u-139,904+24*v,1.35));
 for(const y of [906,926])pipe('Waist sewing '+y,'denimThread',78,t=>front(-137+t*274,y,1.61),.81);
 pipe('Waist lip','denimEdge',75,t=>front(-139+t*278,904,1.15),1.84);
 snap('Waist stud',1,(x,y,pad)=>front(-6+x,916+y,1.38+pad));
 pipe('Seat seam','denimEdge',60,t=>back(0,743+t*167,.75),1.33);
 for(const s of [-1,1]){
  const at=(u,y,h=0)=>trouserPoint(s,u,y,h);
  const cut=(u,v,pad=0)=>{
   const x=s*(55+88*u+2.5*(1-v));
   const y=818+17*abs(2*u-1)+v*(89-17*abs(2*u-1));
   return back(x,y,1.92+pad+2.3*sin(PI*u)*sin(PI*v));
  };
  face('Seat pocket '+s,'seat',20,22,cut,s>0);
  for(const [i,k] of [.02,.98].entries()){
   pipe('Seat welt '+s+' '+i,'denimEdge',24,t=>cut(k,t,.36),1.16);
   pipe('Seat topstitch '+s+' '+i,'denimThread',24,t=>cut(i?.92:.08,t,.59),.87);
   pipe('Seat lip '+s+' '+i,'denimEdge',24,t=>cut(t,k,.25),1.15);
   face('Seat return '+s+' '+i,'seat',25,2,(u,v)=>cut(i,u,v*-3),(s>0)===!!i);
  }
  pipe('Seat thread '+s,'denimThread',28,t=>cut(t,.067,.62),.84);
  // Outer cargo box, folded flap, pleat and two dull corner snaps.
  // Reduce the stand-off under the relaxed thumb in the upper rows.
  const box=(u,v,lift=0,returnFold=0)=>{
   const corner=ease((abs(u-.5)-.32)/.18);
   const taper=1-.071*(1-ease(v/.09))-.029*ease((v-.91)/.09);
   const a=(u-.5)*(.74+.08*v)*taper+.057+.011*sin(v*4+s);
   const liftCorner=7*corner*(1-ease(v/.091));
   const fall=(1-v)*(8.2*s+13.1*(.5-u)+4.9*sin(4*u+s));
   const height=602+194*v+2.4*sin(u*PI)+liftCorner+fall-2.4*corner*ease((v-.9)/.1);
   const swell=(13.5-9.8*ease((v-.47)/.47))*(.45+.55*sin(PI*u));
   const crease=1.9*cos((u-.5)*23)*Math.exp(-(((u-.5)/.144)**2));
   return at(a,height,(2.26+swell+crease+lift)*(1-returnFold)-.72*returnFold);
  };
  face('Cargo box '+s,'cargo',30,42,box,s<0);
  for(const i of [0,1]){
   face('Gusset '+s+' '+i,'cargoFold',6,42,(u,v)=>box(i,v,0,u),i===0?s>0:s<0);
   face('Cargo return '+s+' '+i,'cargoFold',28,7,(u,v)=>box(u,i,0,v),i===0?s<0:s>0);
   pipe('Cargo side '+s+' '+i,'denimEdge',49,t=>box(i,t,.58),1.68);
   pipe('Cargo thread '+s+' '+i,'denimThread',49,t=>box(i?.967:.033,t,.73),.89);
  }
  pipe('Cargo pleat '+s,'denimEdge',44,t=>box(.5,t,1.03),1.51);
  pipe('Cargo bottom '+s,'denimEdge',40,t=>box(t,0,.31),1.56);
  pipe('Cargo hem sewing '+s,'denimThread',48,t=>box(t,.028,.61),.83);
  const flap=(u,v,h=0)=>box(.002+.996*u,.714+.265*v+.021*(u-.5)+.016*(1-v)*ease((abs(u-.5)-.37)/.13),3.51+sin(v*PI)*1.23+h);
  face('Pocket flap '+s,'flapCargo',34,14,flap,s<0);
  for(const i of [0,1]){
   face('Flap fold '+s+' '+i,'cargoFold',32,3,(u,v)=>flap(u,i,-4.4*v),i===0?s<0:s>0);
   face('Flap corner '+s+' '+i,'cargoFold',4,14,(u,v)=>flap(i,v,-4.11*u),i===0?s>0:s<0);
   pipe('Flap lip '+s+' '+i,'denimEdge',40,t=>flap(t,i,.42),1.64);
   pipe('Flap stitch '+s+' '+i,'denimThread',40,t=>flap(t,i?.9:.1,.65),.79);
   snap('Pocket rivet '+i,s,(a,b,h)=>flap((i?.92:.08)+a/131,.24+b/53,.34+h));
  }
  // Reinforcement wraps under the knee. The lower seam dips near
  // the kneecap and stops at the outside and inside leg seams.
  const kneeLine=t=>{
   const a=.75*PI*t;
   return 584+6.3*cos(a*2+.4*s)+4.5*sin(a*3+.57*s)+2.95*cos(a*5-.74*s);
  };
  const brace=(u,v,pad=0)=>{
   const a=-1.15+u*1.15;
   const start=469-30*sin(PI*u)+4*sin(2*PI*u+s);
   return at(a,start+(kneeLine(a)-start)*v,1.72+pad);
  };
  face('Knee panel '+s,'knee',52,35,brace,s<0);
  for(const i of [0,1]){
   pipe('Knee welt '+s+' '+i,'denimEdge',65,t=>brace(t,i,.22),1.69);
   pipe('Knee stitch '+s+' '+i,'denimThread',65,t=>brace(t,i?.96:.04,.65),.87);
   face('Knee fold '+s+' '+i,'cargoFold',52,3,(u,v)=>brace(u,i,-2.86*v),i===0?s<0:s>0);
  }
  for(const [i,a] of [-.023,.009,.047].entries()){
   const furrow=t=>at(a+.016*sin(t*6),207+t*406,i===1?.8:1.17);
   pipe('Outseam '+s+' '+i,i===1?'denimEdge':'denimThread',125,furrow,i===1?1.68:.81);
  }
  pipe('Inseam '+s,'denimEdge',108,t=>at(1.333,211+405*t,.6),1.58);
  for(const [i,h] of [194.6,201,584,590].entries()){
   pipe('Cuff and knee '+s+' '+i,i%2?'denimThread':'denimEdge',130,
    t=>{
     const a=-1+.009+t*(8/3-.018);
     return at(a,h<300?h:kneeLine(a)+h-584,.89);
    },i%2?.88:1.38);
  }
 }
 return out;
}
export function lookoutLower(){
 const pants=lookoutTrousers();
 return [pants,...cargoDetails(pants),...lookoutBoots()];
}
export const lowerLining=parts=>parts.filter(m=>!['lug','heel','lace','shoeThread','shoeEdge','denimEdge','denimThread'].includes(m.kind))
 .map(m=>({...m,name:m.name+' reverse',kind:'reverse',triangles:m.triangles.map(([a,b,c])=>[a,c,b])}));
