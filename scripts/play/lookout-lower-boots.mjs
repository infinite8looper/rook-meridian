// The two feet turn out. The forefoot centre is about 20 mm farther
// from the body axis than the heel, with the peak at the ball of the foot.
import {grid,cord} from './tailor-coat.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {rounded} from './lookout-stance.mjs';
import {ease,bell} from './lookout-lower.mjs';
const {abs,sin,cos,PI,sign}=Math,tau=2*PI;
const curve=(a,p)=>sign(a)*abs(a)**p;
const layer='boots';
// Height, half span, heel, toe, side curvature exponent.
const shape=[
 [23,48,-117,150,.62],[35,48,-117,149,.62],[48,48.7,-116,144,.62],
 [58,48.6,-116,133,.63],[66,47,-115,106,.68],[74,46,-114,83,.71],
 [87,44,-113,67,.76],[98,43,-112,55,.79],[108,42,-111,44,.82],
 [123,41,-109,31,.84],[147,39,-108,17,.87],[171,38,-107,9,.88],
 [196,43,-106,3,.88],[221,43,-106,2,.88]
];
const centre=z=>129+.144*(z+65)+6.8*bell(z-48,58);
export function shoe(s,a,y,lift=0){
 const [w,b,f,p]=patternRow(shape,y),z=(f+b)/2+((f-b)/2+lift)*curve(cos(a),p);
 const heel=ease((-z-14)/74)*ease((109-y)/58);
 const fold=ease((y-76)/23)*ease((180-y)/52)*sin(.17*y+1.04*sin(3*a)+.62*s);
 const x=centre(z)+(w+lift-9*heel+1.64*fold)*curve(sin(a),p);
 return [s*x,y,z+1.32*fold*cos(a)];
}
export function loop(name,kind,s,n,steps,at,caps=''){
 const m=grid(name+' '+s,kind,layer,n,steps,at,s<0);
 // Identify the last column with the first before binding either end.
 const index=i=>Math.floor(i/(n+1))*n+(i%(n+1))%n;
 m.triangles=m.triangles.map(t=>t.map(index));
 m.vertices=m.vertices.filter((_,i)=>i%(n+1)!==n);
 for(const tag of caps){
  const j=tag==='b'?0:n*steps;
  const centre=[0,1,2].map(k=>m.vertices.slice(j,j+n).reduce((t,p)=>t+p[k],0)/n);
  const q=m.vertices.push(centre)-1;
  for(let i=0;i<n;i++){
   const face=[q,j+i,j+(i+1)%n];
   m.triangles.push((tag==='b')===(s>0)?face.reverse():face);
  }
 }
 return m;
}
export function seam(name,kind,layer,n,at,r){
 const points=Array.from({length:n+1},(_,i)=>at(i/n)),m=cord(name,kind,layer,points,r);
 for(const j of [0,n]){
  const q=m.vertices.push(points[j])-1;
  for(let k=0;k<7;k++){
   const a=j*7+k,b=j*7+(k+1)%7;
   m.triangles.push(j?[a,b,q]:[b,a,q]);
  }
 }
 return m;
}
const floor=z=>5.8*ease((z-100)/45);
const arch=z=>14*ease((z+52)/8)*ease((-13-z)/11);
const bed=z=>floor(z)+arch(z)+7.3+5.6*ease((-z-47)/15);

function stack(s,add){
 const sole=(u,y,pad)=>{
  const [x,,z]=shoe(s,u*tau,24,pad);
  return [x,bed(z)+(y-6)/(27-6)*(27-bed(z)),z];
 };
 const rows=[[6,1.7],[7,3.6],[10,4.5],[13,4.7],[15,3.9],[18,4.1],[21,3.5],[24,2.7],[27,-.75]];
 add(loop('Sole wall','outsole',s,96,rows.length-1,(u,v)=>sole(u,...rows[Math.round(v*(rows.length-1))]),'t'));
 const under=loop('Arch','outsole',s,96,15,(u,v)=>{
  const [x,,z]=sole(u,6,1.7),q=1-.96*v,d=z*q;
  return [x*q+s*centre(0)*(1-q),bed(d),d];
 });
 for(const t of under.triangles)t.reverse();
 const c=under.vertices.push([s*centre(0),bed(0),0])-1;
 for(let i=0;i<96;i++){
  const t=[c,1440+i,1440+(i+1)%96];
  under.triangles.push(s>0?t.reverse():t);
 }
 add(under);
 add(loop('Stacked welt','weltBoot',s,96,5,(u,v)=>sole(u,20+7*v,3.1+1.7*sin(v*PI))));
 add(seam('Welt sewing '+s,'shoeThread',layer,128,t=>sole(.003+.994*t,24,4.75),.94));
 add(loop('Heel block','heel',s,52,4,(u,v)=>{
  const z=-85+(30+3*v)*curve(cos(tau*u),.5);
  const w=(35.5+3*v)*curve(sin(tau*u),.54);
  return [s*(centre(z)+w),5.6+10.4*v,z];
 },'bt'));
 // Four rows in the stepped heel. The forefoot has chevrons and a
 // central drainage channel. Keep the sole plane free under the arch.
 for(const [i,z] of [-109,-94,-78,-62,-5,10,26,44,62,80,98,116,133,145].entries()){
  const width=[30,35,37,36,44,46,48,49,49,48,46,42,31,16][i];
  for(const half of [-1,1])add(loop('Lug '+i+' '+half,'lug',s,16,3,(u,v)=>{
   const taper=.89+.11*ease(v*2),a=tau*u;
   const t=.534+.456*half*taper*curve(sin(a),.42);
   const d=z+(i<4||i>11?5.19:6.14)*taper*curve(cos(a),.47)+5.4*(t-.5);
   const y=floor(d)+arch(d)+(i<4?7.46:10.24)*v;
   return [s*(centre(d)+half*width*t),y,d];
  },'bt'));
 }
}

function leather(s,add){
 const rim=(u,v)=>{
  const a=u*tau;
  return shoe(s,a,23+(213-23)*v+6*v*cos(a));
 };
 add(loop('Leather boot','hide',s,96,62,rim));
 const top=(name,kind,n,f,r)=>add(seam(name+' '+s,kind,layer,n,f,r));
 const panel=(name,kind,w,h,at,flip=s<0)=>grid(name+' '+s,kind,layer,w,h,at,flip);
 const heel=(u,v,h=0)=>{
  const a=1.79+u*(tau-3.58),height=32+34*sin(PI*u);
  return shoe(s,a,25+height*v,2.24+h);
 };
 add(panel('Heel counter','heelLeather',44,16,heel));
 for(const [i,v] of [.91,.99].entries())top('Counter seam '+i,i?'shoeEdge':'shoeThread',50,t=>heel(t,v,.38),i?1.39:.73);
 const spine=(u,v,h=0)=>shoe(s,PI+(u-.5)*.51,91+102*v,1.81+h);
 add(panel('Pull strip','strap',8,26,spine));
 for(const u of [.13,.87])top('Heel sewing '+u,'shoeThread',29,t=>spine(u,t,.39),.78);
 top('Counter centre','shoeEdge',28,t=>heel(.5,t,.13),1.13);

 // Turn the separate scuffed cap over the curved forepart at the
 // painted row before the tongue, tracing its actual cut for stitching.
 const cap=trimPanel(panel('Toe cap','toecap',58,29,(u,v)=>{
  const p=shoe(s,(u-.5)*3,25+v*74,1.78);
  p[1]+=1.2*ease((p[2]-50)/66)*ease((p[1]-48)/31);
  return p;
 }),(x,y,z)=>z-81+.002*(x*s-145)**2);
 add(cap);
 const arc=cap.vertices.filter(([x,y,z])=>abs(z-81+.002*(x*s-145)**2)<.12);
 arc.sort((p,q)=>Math.atan2(s*p[0]-146,p[1]-22)-Math.atan2(s*q[0]-146,q[1]-22));
 const seamPoints=[];
 for(const p of arc)if(!seamPoints.length||Math.hypot(...p.map((x,k)=>x-seamPoints.at(-1)[k]))>2.53)seamPoints.push(p);
 for(const j of [0,1])top('Toe seam '+j,j?'shoeThread':'shoeEdge',seamPoints.length-1,t=>{
  const [x,y,z]=seamPoints[Math.round(t*(seamPoints.length-1))];
  return [x+(x-145*s)*.008,y+.38+j*.76,z+3.43*j];
 },j?.89:1.64);

 const tongue=(u,v,h=0)=>shoe(s,(u-.5)*.88,84+v*131,2.1+h);
 add(panel('Tongue','tongue',19,36,tongue));
 top('Tongue rim','shoeEdge',25,t=>tongue(t,.998,.31),1.31);
 for(const d of [-1,1]){
  const flap=(u,v,h=0)=>{
   const a=d*(.26+1.77*u);
   const lower=87-62*ease((u-.27)/.59);
   return shoe(s,a,lower+v*(197-lower),2.01+h);
  };
  add(panel('Quarter '+d,'quarter',46,44,flap,s*d<0));
  for(const [i,v] of [.006,.038].entries())top('Quarter edge '+d+' '+i,i?'shoeThread':'shoeEdge',57,t=>flap(t,v,.55),i?.71:1.32);
  top('Eyelet row '+d,'shoeEdge',38,t=>flap(.005,t,.68),1.56);
 }
}

export function lookoutBoots(){
 const out=[];
 const add=m=>out.push(rounded(m));
 for(const s of [-1,1]){leather(s,add);stack(s,add);lacing(s,add)}
 return out;
}

// Each row follows the pitch of her ankle. Use the surface itself
// for the eyelet rims and lace ends on both sides of the tongue.
function lacing(s,add){
 const rows=[90,103,117,132,149,167,185];
 const angle=y=>.39+.024*sin((y-103)*.068);
 for(const d of [-1,1])for(const [j,y] of rows.entries()){
  const t=d*angle(y);
  const rim=[[5,-.63],[5,.97],[4.5,2.01],[2.8,2.01],[2.1,1.3],[2.1,-1.01]];
  add(loop('Grommet '+j+' '+d,'eyelet',s,20,rim.length-1,(u,v)=>{
   const [r,h]=rim[Math.round(v*(rim.length-1))];
   const a=t+r*cos(u*tau)/44;
   return shoe(s,a,y+sin(u*tau)*r*(.55+.41*ease((y-100)/42)),2.32+h);
  }));
 }
 const lace=(name,n,f)=>add(seam(name+' '+s,'lace',layer,n,f,1.94));
 const cross=(y0,y1,d,t,peak)=>{
  const a=d*((1-t)*angle(y0)-t*angle(y1)),y=y0*(1-t)+y1*t;
  return shoe(s,a,y,3.56+peak*sin(PI*t));
 };
 lace('Bottom tie',30,t=>cross(rows[0],rows[0],1,t,2.33));
 for(let j=1;j<rows.length;j++)for(const d of [-1,1])
  lace('Cross lace '+j+' '+d,27,t=>cross(rows[j-1],rows[j],d,t,d<0?1.59:6.16));
 for(const d of [-1,1]){
  lace('Tie wrap '+d,26,t=>shoe(s,d*(angle(185)*(1-t)-.015*t),185-6.6*t,3.6+5.1*t));
  lace('Free end '+d,37,t=>shoe(s,d*(.022+.52*t),178.4+2*sin(t*PI)-23*t*t,8.58+.3*t));
 }
}
