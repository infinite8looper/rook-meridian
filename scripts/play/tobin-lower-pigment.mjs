import {tobinPanel,panelSampler} from './tobin-denim.mjs';

// Measurements in the local coordinates of each Tobin 01 cell. Keep the
// dust at the knee and the exposed leather on the rounded toes separate
// from the undamaged fibres, shaft, heel and sole.
export function tobinWorkwear(sheets,views){
 const panel=tobinPanel(sheets,views);
 return {
  thigh:panel('rear-1',45,74,[[293,806],[329,780],[340,868],[278,864]]),
  calfR:panel('rear-1',67,102,[[284,1003],[352,992],[350,1086],[285,1107]]),
  calfL:panel('rear-2',67,102,[[190,999],[257,1008],[255,1102],[186,1087]]),
  folded:panel('rear-1',53,34,[[301,1212],[355,1213],[353,1247],[301,1248]]),
  knee:panel('body-1',28,31,[[170,525],[196,524],[198,553],[164,559]]),
  upperR:panel('rear-1',40,35,[[326,1261],[365,1256],[388,1285],[353,1297]]),
  upperL:panel('rear-2',40,35,[[163,1258],[199,1258],[178,1297],[147,1286]]),
  heel:panel('rear-1',36,28,[[302,1274],[329,1286],[343,1311],[302,1312]]),
  soleR:panel('rear-1',62,15,[[286,1324],[349,1325],[348,1339],[286,1338]]),
  soleL:panel('rear-2',56,17,[[350,1318],[406,1318],[406,1335],[350,1335]]),
  toeR:panel('rear-1',18,23,[[424,1282],[440,1281],[447,1301],[432,1309]]),
  toeL:panel('rear-2',18,23,[[102,1282],[116,1281],[107,1306],[94,1300]]),
  tip:panel('body-1',23,12,[[162,684],[179,684],[184,694],[156,694]])
 };
}

export function tobinLowerColour(cloth,kind,x,y,z,light,out,tmp){
 const {abs,sin,cos,min,max,floor,exp}=Math;
 const smooth=q=>{const v=min(1,max(0,q));return v*v*(3-2*v)};
 const bell=v=>exp(-v*v);
 const sample=panelSampler(smooth,out,tmp);
 const r=abs(x),side=x>0?'R':'L',boot=kind.startsWith('boot');
 const noise=sin(48.53*floor(x*2.31)+74.32*floor(y*2.72)+25.22*floor(z*2.47))*7851.3;
 const grain=noise-floor(noise)-.5;
 // Fractal patches in resting coordinates break up regular grain
 // before the dust threshold. A periodic threshold formed a plaid.
 function wear(u,v){
  const i=floor(u),j=floor(v),a=smooth(u-i),b=smooth(v-j);
  const hash=(s,t)=>{const k=sin(s*127.11+t*311.77)*4137.71;return k-floor(k)};
  return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b-.5;
 }
 const u=x-.66*z,v=y+.52*z;
 const worn=1.25*wear(.035*u,.041*v)+.81*wear(.171*u,.21*v)+.57*wear(.413*u,.53*v);
 const fleck=max(0,grain*.88+worn*.42-.34);
 out.fill(0);
 if(boot){
  const sole=kind==='bootSole'||kind==='bootTread',metal=kind==='bootEye';
  const cap=kind==='bootToe',lace=kind==='bootLace',edge=kind==='bootWelt';
  const forward=r-124-28*smooth((z+90)/155);
  const across=x+.17*y+.08*z+1.7*sin(.08*z-.07*y);
  const up=y-1.74*cos(.062*x+.117*z);
  const flank=smooth((abs(forward)-16)/30);
  const shoe=sole?cloth['sole'+side]:kind==='bootCounter'?cloth.heel:cloth['upper'+side];
  const scuff=cap?.23+.45*smooth((z-66)/78):edge?.45:sole?.04:0;
  for(let i=0;i<2;i++){
   const f=i?flank:1-flank;
   if(f<=0)continue;
   const a=i?z+.1*forward:across,b=i?up+.12*x:up+.58*z;
   sample(shoe,.78*a+.07*b,.74*b-.11*a,f*.46);
   sample(cloth['upper'+side],.43*a-.32*b,.39*a+.46*b,f*.32);
   if(scuff)sample(z>121?cloth.tip:cloth['toe'+side],.83*a-.19*b,.74*b+.17*a,f*scuff);
  }
  const contact=.68+.32*smooth((y-2)/17);
  const shade=contact*(.28+.83*light)*(1-.38*smooth((y-104)/32));
  const thread=kind==='bootThread';
  const base=metal?[142,110,65]:thread?[135,99,68]:lace?[84,63,47]:
   kind==='bootTread'?[57,45,39]:shoe.mean;
  const fibre=lace?8*sin(x*2.31+y*1.63+z*.82):0;
  const scratch=fleck*(cap?34:21)+grain*11+worn*2.45+fibre;
  for(let i=0;i<3;i++){
   const raw=base[i]+scuff*(cloth.tip.mean[i]-base[i]);
   out[i]=(raw+out[i]+scratch)*shade+(metal?39*smooth((light-.8)/.26)**3:0);
  }
  return;
 }
 const knee=bell((y-475)/82)*smooth((z+48)/69),fold=kind==='turnUp';
 const cuff=bell((y-194)/26),bias=kind==='drillLap'?22:0;
 const lateral=smooth((abs(r-116)-27)/35);
 const leg=cloth['calf'+side],denim=fold?cloth.folded:leg;
 const t=y+4.41*cos(.019*y+.05*x)+2.11*sin(.065*z+.059*x);
 for(let i=0;i<2;i++){
  const w=i?lateral:1-lateral;
  if(!w)continue;
  const a=(i?z+.12*r:x+.12*z)+bias+3.78*sin(.027*y+.04*z);
  sample(denim,a*.74+t*.055,t*.74-.071*a,w*.51);
  sample(cloth.thigh,a*1.27+.5*t,t*1.24-.41*a,w*.28);
  if(knee>.001)sample(cloth.knee,.46*a-.061*t,.47*t+.079*a,w*knee*.49);
 }
 const fibre=cos(3.45*x+2.71*z-2.8*y)*sin(5.6*y+1.7*x+.62*z);
 const dust=grain*11+worn*3.55+fleck*(29+31*knee)+2.7*fibre;
 const stitch=kind==='drillThread',inside=kind==='drillInside',lap=kind==='drillLap';
 const edge=kind==='drillEdge';
 const shade=(.21+.91*light)*(1-.32*bell(r/65))*(1-.19*cuff)*(1-.28*smooth((y-694)/75));
 const tint=stitch?[100,82,65]:fold?cloth.folded.mean:[62,55,51];
 for(let i=0;i<3;i++){
  const fade=knee*[11,6,2][i]+(edge?16:lap?7:0);
  out[i]=(tint[i]+fade+out[i]+dust)*shade*(inside?.43:1);
 }
}
export function finishTobinLower(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured){
 if(!textured)return;
 const cloth=sheets.drill??=tobinWorkwear(sheets,views);
 const out=[0,0,0],tmp=[0,0,0];
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]];
  if(m.layer!=='lower')continue;
  const p=i*4;
  tobinLowerColour(cloth,m.kind,xyz[3*i],xyz[3*i+1],xyz[3*i+2],pixels[p]/128,out,tmp);
  for(let c=0;c<3;c++)pixels[p+c]=out[c];
 }
}
