// Kez 07. Sections in mm from the standing front and back cells and
// both profiles. Inside and outside leg widths share the 05 midline.
import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {roundPart} from './kez-skin.mjs';

const {abs,sin,cos,min,max,exp}=Math;
const bell=(v,c,w)=>exp(-(((v-c)/w)**2));
const leg=[
 // y, medial edge, lateral edge, back, front
 [75,79,196,-138,60],[110,78,196,-137,37],[136,75,196,-136,36],
 [164,61,207,-136,27],[195,60,207,-132,26],[236,61,203,-132,35],
 [278,61,201,-131,43],[310,59,199,-131,48],[363,56,201,-130,61],
 [405,56,199,-128,72],[451,51,193,-123,80],[488,46,189,-116,85],
 [526,41,191,-108,87],[573,29,194,-106,91],[616,21,195,-105,94],
 [664,12,194,-107,99],[694,5,192,-106,103],[715,2,190,-109,105],
 [739,-4,186,-112,108],[764,-14,185,-119,110],[785,-22,185,-129,112],
 [805,-35,184,-132,113],[844,-44,179,-136,116],[875,-60,171,-119,121],
 [910,-72,166,-116,123],[945,-76,164,-115,123]
];

export function trouserEnd(x,z){
 return 96+.09*z+1.8*cos(.062*x+z*.051)+2*sin(.032*x);
}
const clamp=t=>max(0,min(1,t));
function row(y){
 const [a,b,c,d]=patternRow(leg,y),w=(b-a)/2,h=(d-c)/2,x0=(a+b)/2,z0=(c+d)/2;
 const hip=clamp((y-719)/116),crease=bell(y,176,65),knee=bell(y,458,59);
 return (x,z)=>{
  const r=abs(x),s=x>0?1:-1;
  const u=(r-x0)/w,v=(z-z0)/h;
  const p=2.32+.18*hip;
  const limb=((abs(u)**p+abs(v)**p)**(1/p)-1)*w;
  // Gather fabric immediately behind the knee, above each ankle and
  // under the seat. Keep the waistband smooth under the jacket.
  const a=sin(.153*y+.048*z+sin(.057*x+.028*y)+s*.87);
  const fold=crease*(3.7*a+1.65*cos(.214*y-.039*x+.036*z+1.1*sin(.041*y-.074*z)))+
   knee*(1.9+1.6*clamp(-v))*sin(.108*y+.031*x+.5*cos(.056*z)+s*.84);
  const twist=1.55*sin(.092*r-.028*y+.059*z+1.7*cos(.015*y+s))+
   .94*sin(.156*x-.019*y+.052*z+.4*cos(.124*z));
  const waist=clamp((y-840)/44),join=hip*(2-hip);
  const rise=2.1*sin(.088*y-.031*r+.59*sin(z*.048)+s*.25)*bell(y,750,61);
  const body=(((r/b)**2.46+abs(v)**2.46)**(1/2.46)-1)*min(b,h);
  return limb+(body-limb)*join-(fold+twist+rise)*(1-waist*.93)*clamp((y-112)/40);
 };
}
export function kezTrousers(){
 const rows=new Map();
 const base=skinSurface([[-229,229],[62,962],[-163,153]],5.5,(x,y,z)=>{
  if(!rows.has(y))rows.set(y,row(y));
  return max(rows.get(y)(x,z),80-y,y-946);
 });
 // Ease the thigh fronts over the actual 05 quadriceps while
 // maintaining the centre and side edges inside the shirt tails.
 for(const p of base.vertices)
  p[2]+=13.4*bell(abs(p[0]),127,60)*clamp(p[2]/63)*clamp((p[1]-680)/67);
 const bottom=trimPanel(base,(x,y,z)=>y-trouserEnd(x,z));
 const mesh=trimPanel(bottom,(_,y)=>917-y);
 return roundPart({name:'Kez · Trousers',kind:'duck',layer:'trousers',...mesh});
}

// Heel and toe diverge in both front and back cells. Allow for toe-out
// between the tracked heel and toe rather than rotating the stance.
const last=[
 // y, heel, toe, half breadth, centre, toe-out, squareness
 [12,-131,152,58,139,.107,3.2],[19,-131,152,58,139,.107,3.2],
 [24,-127,148,54,139,.107,3.12],[34,-128,146,54,139,.107,3.05],
 [44,-128,143,53,139,.105,3.07],[53,-127,134,51,139,.104,3.05],
 [60,-126,115,50,139,.10,3.02],[67,-126,84,48,139,.093,2.87],
 [76,-125,56,46,139,.087,2.78],[91,-125,30,44,139,.08,2.58],
 [109,-124,12,43,139,.072,2.48],[135,-122,2,42,139,.05,2.32],
 [157,-121,-2,42,139,.04,2.3]
];
export function bootSection(y){return patternRow(last,y)}
export function bootAt(side,y,t,lift=0){
 const [back,front,w,c,angle,p]=bootSection(y);
 const power=x=>Math.sign(x)*abs(x)**(2/p);
 const a=t*Math.PI*2,z=(front+back)*.5+((front-back)*.5+lift)*power(cos(a));
 const x=c+angle*(z+44)+(w+lift)*power(sin(a));
 return [side*x,y,z];
}
function revolve(side,name,kind,rows,fn,bottom,top){
 const vertices=[],triangles=[],n=96;
 for(const y of rows)for(let k=0;k<n;k++){
  const i=vertices.push(fn(y,k/n))-1,j=k===n-1?i-k:i+1;
  if(i>=n)triangles.push([i-n,j-n,j],[i-n,j,i]);
 }
 for(const isTop of [true,false]){
  if(isTop?!top:!bottom)continue;
  const start=isTop?(rows.length-1)*n:0;
  const center=[0,1,2].map(k=>vertices.slice(start,start+n).reduce((s,p)=>s+p[k]/n,0));
  const id=vertices.push(center)-1;
  for(let i=0;i<n;i++){
   const a=start+i,b=start+(i+1)%n;
   triangles.push(isTop?[id,a,b]:[id,b,a]);
  }
 }
 if(side<0)for(const t of triangles)t.reverse();
 return roundPart({name:name+' '+side,kind,layer:'boots',vertices,triangles});
}
const rocker=z=>4*clamp((z-108)/47)**2;
export function bootMain(side){
 const hide=revolve(side,'Work boot','hide',Array.from({length:37},(_,i)=>13+i*4),
  (y,t)=>bootAt(side,y,t),true,false);
 const rim=revolve(side,'Welt sole','rubber',[7,9,13,15,16],(y,t)=>{
  const [x,,z]=bootAt(side,15,t,y===7||y===16?-.6:1.35);
  return [x,y+rocker(z)+(16-y)*.67*bell(z,-35,16),z];
 },true,true);
 const lug=(rear)=>revolve(side,rear?'Heel':'Forefoot','tread',[1.8,3.6,10,12],(y,t)=>{
  const a=Math.PI*2*t,p=rear?5:3.3;
  const power=v=>Math.sign(v)*abs(v)**(2/p);
  const z=rear?-91+39*power(cos(a)):65+85*power(cos(a));
  const width=(rear?48:55)-(y===1.8?2:0)-19*clamp((-z-110)/21)-11*clamp((z-123)/28);
  const x=139+.107*(z+44)+width*power(sin(a));
  return [side*x,y+rocker(z),z];
 },true,true);
 return [hide,rim,lug(true),lug(false)];
}
export function lowerShells(){return [kezTrousers(),...bootMain(1),...bootMain(-1)]}
