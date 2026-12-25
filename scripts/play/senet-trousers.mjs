// Mara Senet's trousers. Fit in the standing camera frame, +X on her
// right. Leave the pocket profile out of the thigh and gather each leg
// separately above the boot. The skin and shirt stay fixed.
import {skinSurface} from './tailor-surface.mjs';
import {grid} from './tailor-coat.mjs';
import {seam,rigidRing} from './senet-stitch.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
const {abs,min,max,sin,cos,atan2,hypot,PI,exp}=Math;
const clamp=x=>min(1,max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(a,b,t)=>a+(b-a)*t;
const bell=x=>exp(-x*x);

// Height, centre, half-width, back and front. The downturned knee
// patches end near 410. The shirt ends well below the trouser waist.
const leg=[
 [157,138,31,-87,-6],[183,138,32,-88,-5],[194,138,34,-90,-3],
 [206,138,45,-100,5],[223,137,54,-105,10],[246,136,60,-109,16],
 [265,134,62,-114,17],[287,131,62,-115,19],[311,129,66,-117,24],
 [345,129,65,-116,24],[382,126,65,-114,31],[411,123,63,-110,39],
 [446,119,64,-103,52],[486,113,64.5,-91,64],[516,109,65,-89,71],
 [554,105,68,-85,80],[594,101,72,-82,89],[625,99,75,-82,94],
 [676,97,81,-84,104],[716,95,85,-85,110],[751,93,87,-85,112],
 [780,92,89,-86,114],[810,90,94,-99,115],[850,86,96,-113,116]
];

// Radial sections from the placket to the back seam at 15° intervals.
// Keep the waistband between the fitted pelvis and the shirttail.
const seat=[
 [812,98,110,133,156,175,180,182,176,159,143,118,98,86],
 [850,112,116,128,152,171,178,181,171,161,149,132,118,114],
 [875,114,117,128,149,166,175,178,170,159,148,133,117,114],
 [900,118,119,128,149,162,170,174,164,151,144,134,119,114],
 [920,118,121,129,146,160,166,168,161,153,144,134,118,111],
 [950,119,123,131,144,156,160,161,154,148,137,123,112,105],
 [975,121,124,129,141,150,155,155,149,140,127,115,105,99],
 [1002,120,124,129,137,141,147,148,143,134,118,105,98,94]
];

function trouserLevel(y){
 const [axis,w,b,f]=patternRow(leg,y),mid=(b+f)/2,d=(f-b)/2;
 const hip=patternRow(seat,y).map((v,i)=>[i,v]);
 const shin=smooth((y-193)/49)*smooth((428-y)/102);
 const knee=bell((y-493)/72),thigh=bell((y-678)/116);
 return (x,z)=>{
  const u=abs(x),theta=atan2(u-axis,z-mid);
  const phase=x<0?1.5:-.61;
  const ripples=.85*sin(9*theta+.041*y+phase)+1.12*cos(.029*y-5*theta);
  const bunch=shin*(5.6*sin(2*theta+.089*y+phase+1.71*sin(y*.04+theta+phase))
   +3.47*sin(.124*y-3*theta+1.19*cos(.059*y+phase))+1.49*cos(7*theta+.058*y));
  const bend=knee*(4.04*sin(.081*y+theta*2+phase+sin(.057*y-theta))+1.52*cos(.142*y+theta*4));
  const fall=thigh*(1.87*sin(theta*4+y*.048)+1.66*cos(theta*8-.018*y+phase));
  const drape=(ripples+bunch+bend+fall)*smooth((y-187)/37);
  const gap=min(w,d)*(hypot((u-axis)/w,(z-mid)/d)-1)-drape;
  if(y<=757)return gap;
  const t=atan2(u,z)*12/PI;
  const radius=patternRow(hip,t)[0];
  const body=hypot(x,z)-radius;
  // Raise the crotch in the centre before spreading the hip section
  // around the outer thighs. No internal caps between the legs.
  const join=abs(z-9)/98;
  const crotch=max(body,771-y+36*join*join+53*smooth(u/112));
  if(y>=850)return body;
  const k=15,a=clamp(.5+.5*(crotch-gap)/k);
  return mix(mix(crotch,gap,a)-k*a*(1-a),body,smooth((y-812)/38));
 };
}

export function senetTrousers(){
 const rows=new Map();
 const m=skinSurface([[-220,220],[140,1016],[-148,144]],4,(x,y,z)=>{
  if(!rows.has(y))rows.set(y,trouserLevel(y));
  return max(152-y,y-1004,rows.get(y)(x,z));
 });
 const p=trimPanel(m,(x,y,z)=>min(y-168,990-y));
 return {...p,name:'Senet • work trousers',kind:'drill',layer:'trousers'};
}

// Follow the creases in the cutting surface. The flaps are free at the
// bottom. Set their root into the leg and let the bellows open below it.
function clothPoint(s,a,y,lift){
 const [axis,w,b,f]=patternRow(leg,y),mid=(b+f)/2;
 const x=w*sin(a),z=(f-b)*.5*cos(a),at=trouserLevel(y);
 let lo=.62,hi=1.44;
 for(let i=0;i<14;i++){
  const r=(lo+hi)/2;
  if(at(s*(axis+x*r),mid+z*r)>0)hi=r;
  else lo=r;
 }
 const t=hi+lift/hypot(x,z);
 return [s*(axis+x*t),y,mid+z*t];
}
export function senetLegwear(){
 const out=[senetTrousers()];
 for(const s of [1,-1]){
  const name=(s>0?'Right':'Left')+' leg • ';
  const line=(id,kind,n,f,r)=>out.push(seam(name+id,kind,'trousers',n,f,r));
  const cut=(id,kind,w,h,fn,flip=s<0)=>out.push(grid(name+id,kind,'trousers',w,h,fn,flip));
  const knee=(u,v,h)=>{
   const t=2*u-1;
   return clothPoint(s,t*(1.22-.06*cos(PI*v)),mix(408-10*t+6*t*t,599+8*t*t,v),
    h+1.55*smooth((1-abs(t))*7)*smooth(min(v,1-v)*18));
  };
  cut('double knee','panel',38,58,(u,v)=>knee(u,v,.62));
  for(const k of [0,1]){
   line('knee hem '+k,'welt',52,u=>knee(u,k,1),1.34);
   line('knee stitch '+k,'piping',52,u=>knee(u,.025+.95*k,.93),.62);
   line('knee return '+k,'welt',70,v=>knee(k,v,.9),1.2);
  }
  for(const a of [1.34,1.42])line('felled seam '+a,'welt',176,t=>
   clothPoint(s,a+.11*cos(PI*t),211+413*t,1),1.24);
  const pocket=(u,v,h)=>{
   const a=mix(.6,2.51,u)+.045*sin(v*PI);
   const y=mix(615+9*u+3*sin(u*PI),784+11*u,v);
   const fold=1.6*sin(24*u+.7*sin(6*v)+s)+1.1*sin(10*v+u*5);
   const clearance=7.2+fold+1.55*cos(PI*v);
   return clothPoint(s,a,y,h+clearance);
  };
  cut('cargo pocket','panel',38,30,(u,v)=>pocket(u,v,0));
  for(const k of [0,1]){
   cut('gusset '+k,'welt',5,30,(u,v)=>pocket(k,v,11*(u-1)-sin(u*PI)*1.2),k?s>0:s<0);
   line('side cord '+k,'welt',46,v=>pocket(k,v,0),1.44);
   line('pocket stitch '+k,'piping',38,v=>pocket(.033+.934*k,v,.44),.6);
  }
  cut('bottom fold','welt',38,4,(u,v)=>pocket(u,0,(v-1)*12));
  line('bag hem','welt',52,t=>pocket(t,0,0),1.47);
  line('bag stitching','piping',52,t=>pocket(t,.032,.5),.68);
  const pleat=(u,v)=>pocket(.336+u*.33+.012*sin(7*v),v,1.1+1.91*sin(PI*u));
  cut('centre pleat','panel',12,27,pleat);
  for(const k of [0,1])line('crease '+k,'welt',38,t=>pleat(k,t),1.56);
  const flap=(u,v,h)=>{
   const corner=smooth((abs(u-.5)-.43)*15);
   return pocket(u,.71+.3*v+.048*corner*(1-v),h+5.8+1.3*sin(PI*u)-13*v**8);
  };
  cut('pocket flap','flap',40,18,(u,v)=>flap(u,v,0));
  for(const edge of [0,1]){
   line('lid margin '+edge,'welt',44,t=>flap(t,edge,0),1.6);
   line('lid stitch '+edge,'piping',44,t=>flap(t,.11+.78*edge,.56),.73);
   line('lid edge '+edge,'welt',18,v=>flap(edge,v,0),1.5);
   const u=.081+.838*edge;
   const rim=rigidRing(flap(u,.215,.95),flap(u+.01,.215,.95),flap(u,.25,.95),2.16);
   line('rivet '+edge,'rivets',16,rim,1.22);
  }
 }
 return out;
}
