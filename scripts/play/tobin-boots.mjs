// Tobin 01. The right boot follows the near foot of rear-1, the left
// rear-2. Z increases towards the toes. All dimensions in millimetres.
import {patternRow} from './cast-pattern.mjs';
import {tobinCord as seam} from './tobin-binding.mjs';
import {strip,rigidRing} from './senet-stitch.mjs';
import {grid} from './tailor-coat.mjs';

const {PI,sin,cos,abs,sign,max,min,exp}=Math;
const tau=2*PI;
const mix=(a,b,t)=>a+t*(b-a);
const sat=x=>max(0,min(1,x));
const smooth=x=>sat(x)**2*(3-2*sat(x));
const bell=x=>exp(-x*x);
const arc=x=>sign(x)*abs(x)**.76;

// Height, heel, toe, half widths across the heel and ball. At ankle
// height the last narrows under the turned trouser hem.
const last=[
 [16,-134,143,44,55],[29,-134,143,44,55],[44,-132,139,45,55],
 [54,-131,133,45,54],[61,-130,123,44,54],[67,-130,106,44,53],
 [72,-130,84,43,51],[80,-130,57,43,49],[91,-129,35,42,46],
 [103,-128,18,41,44],[116,-124,7,40,42],[130,-122,-4,39,40],
 [141,-121,-8,39,40],[150,-121,-10,39,40]
];
const axis=(s,z)=>120+(s-1)+36*smooth((z+111)/190);
const width=(z,w,r)=>mix(w,r,smooth((z+74)/114));
const spring=z=>10*sat((z-72)/76)**2;
function upper(s,a,h,lift=0){
 const [heel,toe,w,r]=patternRow(last,h);
 const c=arc(cos(a)),u=arc(sin(a)),z=mix(heel,toe,.5+.5*c);
 const y=h+spring(z)*(1-smooth((h-24)/43));
 const wave=h+3*sin(3*a+.6*s)+2.8*cos(2*a-.17*h);
 const fold=bell((h-110)/24)*(1.78*sin(.19*wave+3*a)+1.14*cos(.31*wave-2*a));
 const pinch=bell((h-68)/10)*bell((z-63)/28)*1.6*cos(.21*z+.35*s+u);
 const d=lift+fold+pinch;
 const zz=z+c*d;
 return [s*(mix(axis(s,zz),123+2*(s-1),smooth((h-86)/49))+u*(width(z,w,r)+d)),y,zz];
}

function sole(s,ring,line){
 // A continuous stitched welt rides above a layered sole. The heel
 // is deeper than the forefoot with a short relieved arch in between.
 const bottom=z=>7+spring(z)+10*bell((z+34)/32);
 const rim=(a,h,d)=>{
  const z=4.5+arc(cos(a))*(138.5+d);
  return [s*(axis(s,z)+arc(sin(a))*(width(z,44,55)+d)),h+spring(z)+6*smooth(-z/78),z];
 };
 const layers=[[0,3],[.08,4.6],[.22,5],[.72,5.2],[.93,5],[1,4.4]];
 ring('sole edge','bootSole',96,layers.length-1,(u,v)=>{
  const [t,d]=layers[Math.round(v*(layers.length-1))],p=rim(tau*u,20,d);
  p[1]=mix(bottom(p[2]),p[1],t);
  return p;
 });
 ring('sole underside','bootSole',96,24,(u,v)=>{
  const [x,,z]=rim(tau*u,0,3);
  const q=mix(z,0,v);
  return [mix(x,s*axis(s,0),v),bottom(q),q];
 },s>0,true);
 const welt=[[19.6,4.4],[20,5.5],[21,6],[23.2,5.8],[24,4.6],[24.3,1],[23.7,-1]];
 ring('welt','bootWelt',96,welt.length-1,(u,v)=>rim(tau*u,...welt[Math.round(v*(welt.length-1))]));
 line('welt stitching','bootThread',136,t=>rim(tau*t,24.22,3.8),.66);

 // Broad transverse lugs divided at the centre. Follow the taper of
 // the last so the toe and heel scallops stay inside the outsole.
 for(const [label,start,end,count] of [['heel',-136,-54,4],['ball',-6,145,7]]){
  const pitch=(end-start)/count;
  for(let i=0;i<count;i++)for(const k of [-1,1]){
   const name=label+' lug '+(i+1)+' '+k;
   const centre=start+(i+.5)*pitch;
   const round=t=>sign(t)*abs(t)**.38;
   const block=(u,v)=>{
    const scale=.9+.1*sin(v*PI*.55);
    const z=centre+round(cos(tau*u))*scale*(pitch-3)/2;
    const extent=(width(z,44,55)+3.1)*(1-abs((z-4.5)/142.5)**(2/.76))**.38;
    const x=axis(s,z)+k*(extent+1.6)/2+round(sin(tau*u))*scale*(extent-1.6)/2;
    return [s*x,mix(spring(z),bottom(z)+1.2,v),z];
   };
   const centreX=mix(block(.25,0)[0],block(.75,0)[0],.5);
   ring(name,'bootTread',20,4,(u,v)=>v===1?[centreX,spring(centre),centre]:
    block(u,1-4*v/3),s>0,true);
  }
 }
}

function panels(at,leather,line){
 // An added cap crosses the vamp and rolls down both flanks to the
 // welt. Its upper edge follows one transverse section of the last.
 const crown=73;
 const stop=h=>patternRow(last,h)[1]-15;
 const cap=(t,h,d,peak=crown)=>{
  const [heel,toe]=patternRow(last,h);
  const z=stop(peak)+15*smooth((h-38)/(peak-38));
  const angle=Math.acos(sat(2*(z-heel)/(toe-heel)-1)**(1/.76));
  const p=at(t*angle,h,d);
  p[1]+=d*smooth((h-47)/25);
  return p;
 };
 // Round over the crest without leaving a row of collapsed triangles.
 const dome=(u,v,d)=>{
  const t=2*u-1;
  const r=Math.sqrt(1-v+v*t*t);
  return cap(r?t/r:0,mix(22,crown-10*t*t,v),d);
 };
 leather('toe cap','bootToe',48,24,(u,v,t)=>dome(u,v,1.53*t));
 const hem=(u,peak,d)=>{
  const t=2*u-1;
  return cap(sign(t),mix(peak,22,t*t),d,peak);
 };
 line('cap piping','bootWelt',92,t=>hem(t,crown,1.45),1.03);
 line('cap stitching','bootThread',92,t=>hem(t,crown-1.08,1.99),.49);

 const heel=(u,v,d)=>{
  const t=2*u-1;
  return at(PI+1.32*t,mix(22,88-42*t*t-21*t**6,v),d);
 };
 leather('heel counter','bootCounter',54,24,(u,v,t)=>heel(u,v,1.62*t));
 line('counter piping','bootWelt',84,u=>heel(u,1,1.66),1.14);
 line('counter stitching','bootThread',84,u=>heel(u,.929,2.12),.53);
 const tape=(u,v,t)=>{
  const h=mix(22,140,v);
  return at(PI+.274*(u-.5),h,t*(1.56+1.78*(1-smooth((h-87)/7))));
 };
 leather('heel tape','bootCounter',10,54,tape);
 for(const u of [.1,.9])line('heel tape row '+u,'bootThread',60,v=>tape(u,v,1.12),.55);
}

function lacing(s,at,leather,line){
 // The tongue lies under two stitched facings. Carry the outer ends
 // of the facings down to the welt behind the ball of the foot.
 const rows=[79,89,102,117];
 const hole=h=>.399-.065*smooth((h-78)/37);
 const top=(a,h,d)=>{
  const p=at(a,h,d);
  p[1]+=d*(1-smooth((h-73)/49))*.82;
  return p;
 };
 const tongue=(u,v,t)=>top(.83*(u-.5),mix(73,125,v),t*(1.19+2.8*sin(PI*u)**1.2*smooth(v*9)));
 leather('tongue','bootUpper',18,34,tongue);
 for(const k of [-1,1]){
  const stay=(u,v,d)=>{
   const h=mix(75-4*u,125,v);
   return top(k*(hole(h)-.148+.456*u),h,d);
  };
  leather('eyestay '+k,'bootCounter',12,32,(u,v,t)=>stay(u,v,2.63*t),s*k<0);
  for(const edge of [.06,.926])line('facing row '+k+' '+edge,'bootThread',44,
   t=>stay(edge,t,3.17),.55);
  line('facing edge '+k,'bootWelt',24,t=>stay(t,0,2.61),1.03);
  const join=(t,offset)=>{
   const a=.707+.975*t+offset*.031;
   const h=71-49*t**3-1.77*sin(t*PI)+offset*1.29;
   return top(k*a,h,2.63-1.66*smooth(t/.35));
  };
  line('quarter piping '+k,'bootWelt',56,t=>join(t,0),1.23);
  line('quarter stitching '+k,'bootThread',56,t=>join(t,1),.57);
  for(const h of rows){
   const a=k*hole(h),p=top(a,h,3.6);
   const eye=rigidRing(p,top(a+.01,h,3.6),top(a,h+.3,3.6),3.22);
   line('eyelet '+k+' '+h,'bootEye',18,eye,1.03);
  }
  for(let i=0;i<rows.length-1;i++){
   const a=rows[i],b=rows[i+1];
   line('cross lace '+k+' '+i,'bootLace',24,t=>{
    const h=mix(a,b,t);
    return top(k*mix(hole(a),-hole(b),t),h,3.57+(k>0?5.6:.82)*sin(PI*t)**.55);
   },1.58);
  }
 }
 line('lace bar','bootLace',24,t=>top((2*t-1)*hole(rows[0]),rows[0]-.86*sin(t*PI),
  3.57+1.8*sin(PI*t)**.55),1.6);
}

export function tobinBoots(){
 const parts=[];
 for(const s of [1,-1]){
  const label=(s>0?'Right':'Left')+' boot • ';
  const ring=(name,kind,w,h,fn,flip=s<0,pole=false)=>
   parts.push(strip(label+name,kind,'lower',w,h,fn,flip,pole));
  const line=(name,kind,n,fn,r)=>parts.push(seam(label+name,kind,'lower',n,fn,r));
  // Return the cut edges to the underlying leather. Use each actual
  // boundary vertex so a profile view cannot see behind the patch.
  const leather=(name,kind,w,h,fn,flip=s<0)=>{
   parts.push(grid(label+name,kind,'lower',w,h,(u,v)=>fn(u,v,1),flip));
   const n=2*(w+h);
   ring(name+' edge',kind,n,1,(u,v)=>{
    const j=Math.round(u*n);
    const [x,y]=j<h?[0,j/h]:j<h+w?[(j-h)/w,1]:
     j<h*2+w?[1,(h*2+w-j)/h]:[(n-j)/w,0];
    return fn(x,y,1-1.15*v);
   },flip);
  };
  const at=(a,h,d)=>upper(s,a,h,d);
  ring('upper','bootUpper',96,68,(u,v)=>at(tau*u,mix(20,150,v)));
  sole(s,ring,line);
  panels(at,leather,line);
  lacing(s,at,leather,line);
 }
 return parts;
}
