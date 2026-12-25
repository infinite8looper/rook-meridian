// Mair 06. Body-1 calf width 69–71 px at row 588, tapering into
// 45–46 px turned hems at 654. Profile depth comes from body-3/5.
// Fit the unseen rise between the fixed body and the long cardigan.
import {skinSurface} from './tailor-surface.mjs';
import {panelEdges,trimPanel,patternRow} from './cast-pattern.mjs';
import {grid} from './tailor-coat.mjs';
const {PI,cos,sin,abs,atan2,max,min,hypot,exp}=Math;
const n=72;
const stem=[
 // height, absolute x, z, two radii
 [130,146,-23,54,69],[165,146,-26,55,69],[182,146,-27,59,72],
 [206,146,-29,66,76],[241,146,-30,71,83],[288,145,-29,77,88],
 [332,141,-25,83,92],[406,135,-15,82,95],[441,132,-11,81,94],
 [480,124,-10,71,76],[502,120,-6,69,73],[555,112,2,71,81],
 [595,109,5,73,84],[620,107,6,74,85]
];
export function mairTrouserRow(y){return patternRow(stem,y)}
function leg(s,a,y,pad=0){
 const [x,z,r,w]=mairTrouserRow(y);
 const side=s*.42;
 let slack=0;
 for(const [level,size,width,k] of [[184,6,10,.64],[213,11,14,2.25],[261,8,18,3.67],[303,5,24,5.3]]){
  const q=(y-level-12*sin(a*2+k+side)-6*cos(a-s*k))/width;
  slack+=size*(exp(-q*q)-.71*exp(-2.3*(q-.93)**2))*(.73+.4*sin(3*a-.3*k+side));
 }
 const wave=2.1*sin(5*a+y*.013+s)+1.4*cos(7*a-y*.019)+.92*sin(a*11+y*.014);
 const d=pad+(slack+wave)*max(0,min(1,(y-165)/18,(480-y)/34));
 const turn=max(0,min(1,(205-y)/40));
 return [s*(x+(r+d+2.6*turn)*sin(a)*(1+.25*turn*cos(a)**2)),y,z+(w+d+3.1*turn)*cos(a)];
}
const crease=(s,a)=>141+5.25*cos(a)+2.2*sin(2*a+s);
const lip=[[9,-4.8],[2,-4.8],[-.3,-3.4],[-1,-1.4],[0,.6],[2,1.4],[5,.84],[21,1.16],
 [24.6,1.69],[26,.52],[27,-2.47],[28,-3.61],[30,-1.6]];
const axes=Array.from({length:44},(_,i)=>[sin(2*PI*i/44),cos(2*PI*i/44)]);
function hipRow(skin,y){
 const rows=[];
 for(const [i,[x,h,z]] of skin.vertices.entries()){
  if(abs(h-y)>16||skin.areas[i].endsWith('arm'))continue;
  rows.push([abs(x),z,3.65-.023*(y-h)**2]);
 }
 const fit=max(0,min(1,(668-y)/48));
 const limits=axes.map(([a,b])=>{
  let d=107*a+6*b+hypot(a*(53+21*fit),b*(51+34*fit));
  for(const [x,z,pad] of rows)d=max(d,a*x+b*z+pad);
  return d+max(0,-a)*max(0,min(25,(y-716)*.86));
 });
 return (x,z)=>{
  let d=-1e5;
  for(let i=0;i<limits.length;i++)d=max(d,x*axes[i][0]+z*axes[i][1]-limits[i]);
  return d;
 };
}
function seat(skin){
 const fields=new Map();
 for(let y=592;y<=880;y+=4)fields.set(y,hipRow(skin,y));
 const m=skinSurface([[-216,216],[592,880],[-132,132]],4,
  (x,y,z)=>max(596-y,y-874,fields.get(y)(abs(x),z)));
 const clipped=trimPanel(m,(_,y)=>min(y-614,861-y));
 return {...clipped,name:'Fitted work trousers',kind:'trouser',layer:'lower'};
}

function join(m,line,s){
 const {vertices,triangles}=m,map=new Map(vertices.map((p,i)=>[p,i]));
 const thigh=line.map(p=>{
  const t=atan2((s*p[0]-107)/74,(p[2]-6)/85);
  return [t<0?t+2*PI:t,map.get(p)];
 }).sort((a,b)=>a[0]-b[0]);
 const rows=lip.length+101,ankle=vertices.length;
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
  const a=PI*2*i/n,bottom=crease(s,a);
  const y=j<lip.length?bottom+lip[j][0]:bottom+30+(604-bottom-30)*(j-lip.length+1)/101;
  const k=vertices.push(leg(s,a,y,lip[j]?.[1]))-1,l=ankle+j*n+(i+1)%n;
  if(j){
   const pair=[[k-n,l-n,l],[k-n,l,k]];
   for(const t of pair)triangles.push(s>0?t:t.reverse());
  }
 }
 const calf=Array.from({length:n},(_,i)=>[i*PI*2/n,vertices.length-n+i]);
 const next=(loop,i)=>i<loop.length?loop[i][0]:i===loop.length?loop[0][0]+2*PI:Infinity;
 let i=0,j=0;
 while(i<n||j<thigh.length){
  const a=calf[i%n][1],b=thigh[j%thigh.length][1];
  const t=next(calf,i+1)<next(thigh,j+1)?[a,calf[++i%n][1],b]:[a,thigh[++j%thigh.length][1],b];
  triangles.push(s>0?t:t.reverse());
 }
}

export function mairTrousers(skin){
 const core=seat(skin),rings=panelEdges(core),parts=[core];
 for(const s of [1,-1]){
  const line=rings.find(r=>r.every(([x,y])=>x*s>0&&abs(y-614)<.01));
  if(!line)throw Error('Missing knee loop');
  join(core,line,s);
  // Narrow raised side seam. Keep it on the leg below the apron.
  parts.push(grid((s>0?'Right':'Left')+' trouser seam','baste','lower',4,100,(u,v)=>{
   const y=179+v*282,a=1.478+.071*sin(.023*y+s)+(u-.5)*.054;
   return leg(s,a,y,.87+.63*sin(PI*u));
  },s<0));
 }
 return parts;
}
