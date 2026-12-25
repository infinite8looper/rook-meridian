import {lookoutFinish,lookoutHelpers} from './lookout-pigment.mjs';
import {wrist,neck} from './lookout-shirt.mjs';
import {lining} from './lookout-shirt-review.mjs';
import {lowerLining} from './lookout-lower-details.mjs';
import {clamp} from './lookout-lower.mjs';
import {lookoutSwatches,dyeLookoutShirt} from './lookout-shirt-pigment.mjs';
import {lowerSwatches,dyeLookoutLower} from './lookout-lower-pigment.mjs';
import {lookoutHandMaps,registerHands,finishLookoutHands,finishLookoutNeck} from './lookout-hand-pigment.mjs';

// Keep the measured 05 and 06 fabrics and the 07 wrist and neckline
// functions in the exported page, including their module-local helpers.
const helpers=`const {abs,min,max}=Math;
const clamp=${clamp};
const bell=(v,w)=>Math.exp(-((v/w)**2));
const wrist=${wrist};
const neck=${neck};
const reverse=m=>({...m,name:m.name+' inside',kind:'lining',triangles:m.triangles.map(([a,b,c])=>[a,c,b])});
const lowerLining=${lowerLining};`;

// Split material groups at display time only. The original standing
// surface remains connected at the neck and both wrists in the export.
export function lookoutDisplay([body,...parts]){
 const index=new Set(body.handFaces),hands=[],rest=[];
 body.triangles.forEach((t,i)=>(index.has(i)?hands:rest).push(t));
 const upper=parts.filter(m=>m.layer==='jacket');
 const lower=parts.filter(m=>m.layer==='trousers'||m.layer==='boots');
 const facing=upper.filter(m=>m.roll&&(m.name.startsWith('Fold under')||m.name==='Slider saddle'))
  .map(m=>({...m,triangles:m.triangles.map(([i,j,k])=>[k,j,i])}));
 const pieces=[{...body,triangles:rest},{...body,kind:'hand',triangles:hands},
  ...parts,...facing,...lining(upper),...lowerLining(lower)];
 const groups=pieces.map(m=>{
  const a=[Infinity,Infinity,Infinity],b=[-Infinity,-Infinity,-Infinity];
  for(const p of m.vertices)for(let j=0;j<3;j++){
   a[j]=Math.min(a[j],p[j]);b[j]=Math.max(b[j],p[j]);
  }
  const box=Array.from({length:8},(_,i)=>a.map((v,j)=>i&(1<<j)?b[j]:v));
  return {m,box,pen:m.layer==='jacket'&&/^(Pen|Nib clip) /.test(m.name)};
 });
 return (enabled,show,w,h,drag=false)=>{
  const draw=[];
  for(const [i,{m,box,pen}] of groups.entries()){
   if(!enabled(m.control||m.layer)||pen&&!enabled('pens')||drag&&m.fibre&&i%5)continue;
   const p=box.map(show);
   if(p.every(q=>q[0]<0)||p.every(q=>q[0]>w)||p.every(q=>q[1]<0)||p.every(q=>q[1]>h))continue;
   draw.push(m);
  }
  return draw;
 };
}

export function finishLookoutStanding(parts,pixels,ids,xyz,depth,w,h,sheets,views,on,S,C,ppm,body,stats){
 const jacket=parts.some(m=>m.layer==='jacket');
 const textured=on&&sheets.face&&sheets.rear&&sheets.body;
 const head=new Uint8Array(depth.length),hands=new Uint8Array(depth.length);
 let portrait=false,palms=false;
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const m=parts[ids[i]],k=i*4,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  let covered=false;
  if(m.kind==='hand'||m.kind==='nail'){
   if(y<=wrist(x,z)+(jacket?15:0)){
    hands[i]=1;palms=true;
    if(stats){stats.hand++;if(m.kind==='nail')stats.nails.add(m.bed.key)}
   }else covered=true;
  }else if(m.kind==='skin'){
   if(y>=1470||jacket&&y>=1392&&Math.abs(x)<80){
    head[i]=1;portrait=true;
    if(stats&&y<1530)stats.throat++;
   }else covered=true;
  }else if(m.layer==='base'||m.layer==='hair'){
   head[i]=1;portrait=true;
  }else if(stats&&Object.hasOwn(stats,m.layer))stats[m.layer]++;
  if(covered){
   pixels[k]=65;pixels[k+1]=154;pixels[k+2]=218;pixels[k+3]=255;
   if(stats)stats.blue++;
  }
 }
 if(!textured)return;
 if(jacket)dyeLookoutShirt(parts,pixels,ids,xyz,depth,w,h,sheets,views);
 if(parts.some(m=>m.layer==='trousers'||m.layer==='boots'))
  dyeLookoutLower(parts,pixels,ids,xyz,depth,w,h,sheets,views);
 if(portrait){
  lookoutFinish(parts,pixels,ids,xyz,head,w,h,sheets,views,true,S,C);
  finishLookoutNeck(parts,pixels,ids,xyz,head,w,h,sheets,views);
  shadeLookoutGaze(parts,pixels,ids,xyz,head);
 }
 finishLookoutEdges(parts,pixels,ids,xyz,depth,sheets);
 if(palms){
  sheets.handFrame=registerHands(body,parts.filter(m=>m.kind==='nail'));
  finishLookoutHands(parts,pixels,ids,xyz,hands,w,h,sheets,views);
  // Release the baked 07 cuff falloff when inspecting hands alone.
  if(!jacket)for(let i=0;i<hands.length;i++)if(hands[i]&&xyz[3*i+1]>829){
   const d=xyz[3*i+1]-wrist(xyz[3*i],xyz[3*i+2]);
   const t=Math.min(1,Math.max(0,(d+19)/21)),gain=1-.47*t*t*(3-2*t);
   for(let c=0;c<3;c++)pixels[4*i+c]/=gain;
  }
 }
}
// The rim stands above the sewn rib panel. Carry one gently
// twisting rib direction up over the turn, with wear at the ridge.
export function finishLookoutEdges(parts,pix,ids,xyz,depth,sheets){
 const {abs,cos,sin,max,min,exp,atan2,floor}=Math,thread=[];
 const gate=x=>max(0,min(1,x));
 const hump=(x,d)=>exp(-((x/d)**2));
 const hair=parts.some(m=>m.control==='mass');
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const m=parts[ids[i]],k=4*i;
  const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],r=abs(x);
  if(m.kind==='stitch'||m.kind==='denimThread'||m.kind==='shoeThread'||m.kind==='darn'){
   const stitch=sin(.93*y+1.05*x+.86*z+.21*cos(.41*x-.19*y));
   const edge=m.kind==='stitch'?26:m.kind==='darn'?12:17;
   const warm=(.5+.5*stitch)**1.7*edge;
   for(let c=0;c<3;c++)pix[k+c]+=warm*(1-.15*c);
  }
  if(m.kind==='flight'||m.kind==='guard'||m.kind==='pouch'||m.kind==='cargo'||m.kind==='canvas'){
   const shoulder=hump(y-1401,52)*hump(r-132,61);
   const elbow=hump(y-1148,84)*hump(r-220,36);
   const scuff=hump(y-961,63)+hump(y-475,53)+.72*hump(y-622,38);
   const fleck=sin(21.15*floor(x*1.7)+42.34*floor(y*1.5)+1.26*floor(z*2))*6763;
   const arc=.28*sin(.22*x+.13*y+.17*z)+.24*sin(.41*y+.34*x-.1*z)+.24*sin(.25*z+.5*x);
   const dust=(.69+arc+1.1*(fleck-floor(fleck)-.5))*(17*shoulder+12*elbow+11*scuff);
   for(let c=0;c<3;c++)pix[k+c]+=dust*(1-.105*c);
  }
  if(y<=1370)continue;
  if(m.layer==='jacket'){
   const facing=m.kind==='lining'&&m.name.startsWith('Rib neck');
   if(m.kind==='rib'||m.kind==='ribEdge'||facing){
    const base=1449-.165*z-51*hump(x,67)*gate(z/51);
    const edge=y-base;
    const u=atan2(x,z),h=.07*x+.08*z;
    const q=92*u+.014*y+.36*sin(h)+.13*sin(x*.31+z*.06);
    const value=sin(.24*x+.48*y+.18*z);
    pigmentAt(sheets.lookoutJacket.knit,393+4*sin(.093*y+.1*x),661+9*sin(.33*x+.23*z),thread);
    const shade=facing?.62:m.kind==='ribEdge'?.86:1;
    const taper=gate((y-1438)/48)*.83+.17;
    const crest=neck(x,z)+taper*max(8.7,16.7-.178*z+.73*sin(h));
    const rim=m.roll?22*hump(y-crest+3,6):0;
    const seam=gate((17-edge)/2)*(1-gate((z-71)/12)*gate((40-r)/31));
    const ridge=.31*cos(q)+.128*cos(2*q+.19)+.07*sin(q*.5+.6*y);
    const twist=3.5*sin(q+.7*y)+2.5*sin(1.82*y+.65*q);
    const f=sin(65.71*y+71.55*z+78.19*x)*1561;
    const grain=11*(f-floor(f)-.5);
    for(let c=0;c<3;c++){
     const light=.58+.20*pix[k+c]/65;
     const yarn=(thread[c]*.48+31)*(1+ridge)+twist+rim+11+4*value;
     const fold=thread[c]*.39+[94,60,47][c]+9*cos(edge*.87)-32*hump(edge-14,1.35)
      +24*hump(edge-9.1,.92)*(.76+.53*sin(2.6*x+1.1*z));
     pix[k+c]=shade*light*((1-seam)*yarn+seam*fold)+grain;
    }
   }else if(m.roll&&m.kind==='nickel'){
    for(let c=0;c<3;c++)pix[k+c]=68-9*c+.85*pix[k+c]+14*sin(1.23*x);
   }else if(m.roll&&m.kind==='teeth'){
    const u=gate(2.1*cos(2.07*y+.21*x)+.33);
    for(let c=0;c<3;c++)pix[k+c]=pix[k+c]*.52+u*[129,105,72][c]+11;
   }else if(m.roll&&m.kind==='shade'){
    for(let c=0;c<3;c++)pix[k+c]=13+pix[k+c]*.44;
   }
  }else if(m.kind==='skin'){
   const under=hump(y-1511-.14*(z-59),10)*gate((z-16)/23)*gate((92-z)/22);
   const rim=hair?gate((r-48)/19)*hump(y-1588,37)*hump(z+18,17):0;
   const arch=hump(y-1518-.11*z,18)*hump(z-33,22)*gate((r-16)/29);
   for(let c=0;c<3;c++)pix[k+c]=pix[k+c]*(1-.138*under-.25*rim)+arch*(8-c*1.5);
  }else if(m.outer){
   for(let c=0;c<3;c++)pix[k+c]=.93*pix[k+c]+5;
  }
 }
}
// Angular iris texture remains attached to the globe. The upper
// arc darkens approaching the lid. A reflected edge breaks the
// lower arc and the strongest highlight stays on the iris.
export function shadeLookoutGaze(parts,pix,ids,xyz,depth){
 const {abs,sin,cos,hypot,atan2,exp,min,max}=Math;
 const bell=(d,r)=>exp(-((d/r)**2));
 const ramp=(x,a,b)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
 for(let i=0;i<depth.length;i++)if(depth[i]&&xyz[3*i+1]>1593&&xyz[3*i+1]<1631){
  const m=parts[ids[i]],k=4*i,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(m.kind==='eye'){
   const [cx,cy,cz]=m.center,u=x-cx,v=y-cy-.78,c=u*(cx>0?1:-1),tip=z-cz;
   const radius=hypot(u,v),a=atan2(v,u);
   const rim=ramp(radius,5.95,6.56),ring=bell(radius-5.74,.55);
   const pupil=ramp(radius,2.1,2.86),edge=ramp(abs(u),6.4,12);
   const top=ramp(v+.018*c*c-.055*c,-1.8,3.83);
   const bottom=ramp(v-.015*c*c,-2.78,-5.77);
   const fold=bell(v+5.53-.014*c*c,.48)*ramp(abs(u),11,6);
   const grain=sin(47*a+radius*1.5)+.68*cos(59*a+radius)+.71*sin(38*a-2*radius);
   const shine=(dx,dy,w,h)=>bell(u-dx,w)*bell(v-dy,h);
   const glint=190*shine(1.82,1.95,.98,.82)+80*shine(.79,2.35,.42,.49)+23*shine(-1.61,-4.22,.48,.25);
   const red=bell(u+.46*v+7.9,.31)*bell(v+1,2)*6+2*sin(2.72*u+.6*v);
   const tear=bell(v+.06*c+1.56,.67)*ramp(abs(c),7,10);
   const foldEdge=bell(v+.014*c*c-3.22,.93);
   for(let j=0;j<3;j++){
    const iris=([16,11,10][j]+([69,43,31][j]+5.1*grain-19*ring-[16,11,10][j])*pupil)*(1-.48*top);
    const white=([139,120,114][j]-edge*[49,63,57][j]+red*(j?-.42:1))*(1-.64*top-.24*bottom);
    const light=(1-.51*top**3-.068*foldEdge)*(1-.27*bottom);
    pix[k+j]=light*(iris+(white-iris)*rim)+(j===0?12:4)*tear+(j===0?33:22)*fold+glint*ramp(tip,12,14);
   }
  }else if(m.kind==='skin'&&z>58){
   const c=abs(x+.2)-29.45;
   const upper=y-1620.05+.026*c*c-.086*c,lower=y-1609.7-.017*c*c;
   const span=ramp(abs(c),17,10)*ramp(z,58,76);
   const crease=bell(upper-.08,1.22)*span;
   const under=bell(lower+.77,1.14)*span,water=bell(lower,.53)*span;
   const hood=bell(upper-2.32,1.74)*span;
   for(let j=0;j<3;j++){
    const lift=crease*[29,18,13][j]+under*[14,8,7][j];
    pix[k+j]=pix[k+j]*(1-.16*water-.11*hood)+lift;
   }
  }else if(m.kind==='lash'){
   for(let j=0;j<3;j++)pix[k+j]+=j===0?9:6;
  }
 }
}

export const standingHelpers=[...lookoutHelpers,lookoutFinish,helpers,lining,
 lookoutSwatches,dyeLookoutShirt,lowerSwatches,dyeLookoutLower,
 lookoutHandMaps,registerHands,finishLookoutHands,finishLookoutNeck,finishLookoutEdges,shadeLookoutGaze,lookoutDisplay];
