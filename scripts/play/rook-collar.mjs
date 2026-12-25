import {transformSurface,applyVolume,shoulders} from './studio-volume.mjs';
import {solveFit} from './solve-neutral.mjs';

// Tailor the neutral shirt after the shoulder fit. Coordinates are mm
// relative to the head axis, with height measured from the studio floor.
// Height, two half openings, depth of inner seam, width, outer depth.
const band=[
 [1275,-5,-1,105,58,85],
 [1320,-4,0,131,65,89],
 [1345,-4,6,117,70,91],
 [1358,-4,12,108,71,84],
 [1372,1,22,101,72,81],
 [1386,12,27,94,74,74],
 [1395,22,29,89,76,70],
 [1412,26,38,81,75,62],
 [1422,40,46,71,76,48],
 [1434,48,48,54,78,36],
 [1452,59,59,34,78,13],
 [1470,65,65,17,75,-14],
 [1487,57,57,-21,70,-47]
];
// Taper each turned-down leaf into the shirt stand, above the buttons.
const leaf=[
 [1380,57,52,89,59,85],
 [1384,55,49,95,60,81],
 [1397,52,51,99,65,70],
 [1410,51,54,102,69,65],
 [1419,48,52,99,72,59],
 [1425,45,51,92,75,51],
 [1436,53,57,72,77,38],
 [1447,59,60,53,79,22],
 [1460,64,64,32,80,2],
 [1475,68,68,8,78,-23],
 [1488,64,64,-27,73,-44],
 [1494,51,51,-64,61,-69]
];
const unit=v=>{const n=Math.hypot(...v);return v.map(x=>x/n)};
const sub=(a,b)=>a.map((v,j)=>v-b[j]);
const cross=(a,b)=>a.map((_,k)=>a[(k+1)%3]*b[(k+2)%3]-a[(k+2)%3]*b[(k+1)%3]);
const mix=(a,b,t)=>a+(b-a)*t;
const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
function section(table,t){
 const i=Math.max(0,Math.min(table.length-2,Math.floor(t))),f=t-i;
 return table[i].map((b,j)=>{
  const a=table[Math.max(0,i-1)][j],c=table[i+1][j],d=table[Math.min(table.length-1,i+2)][j];
  return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
 });
}
function shape(table,t,w,s){
 const [y,left,right,z,outer,edge]=section(table,t);
 const lip=table===leaf;
 const x=mix(s>0?left:right,outer,w);
 const crest=ramp(1370,1422,y)*ramp(1494,1452,y);
 const c=Math.sin(w*Math.PI);
 const ridge=1.25*Math.exp(-(((w-.095)/.048)**2));
 const depth=lip?mix(z,edge,Math.abs(w)**1.7)+c*(1+crest*6):mix(z,edge,w*w)-34*ramp(.74,1,w)+c*(3+2*crest)+ridge;
 const trim=ramp(1300,1366,y)*ramp(1472,1432,y);
 const extra=lip?20+5*ramp(1400,1380,y):17+5*ramp(1400,1425,y);
 const lift=trim*extra*ramp(5,69,depth);
 return [s*x,y,depth-lift+(lip?0:s*1.8*ramp(1390,1345,y))];
}
function stand(old,surface){
 const shirt={p:[],n:[],c:[],uv:[],e:[],panelUV:[],openCloth:true,swatch:'face'};
 function emit(pos,n,p,lip,amount){
  const [x,y,z]=p;
  shirt.p.push(.001*(pos[0]-5),.001*pos[1],.001*(pos[2]+16));
  shirt.n.push(...n);
  shirt.uv.push(.165+x*.00038,.745+(1460-y)*.0006-.00016*z);
  shirt.c.push(.49,.37,.26);
  shirt.e.push(-4.25);
  const v=Math.max(347,Math.min(590,256+(1551-y)*1.303*(1+(z+16)/8000)));
  const sign=Math.sign(x);
  const upper=ramp(434,404,v)*ramp(323,352,v);
  const edge=sign>0?64+22*ramp(421,373,v):58+30*ramp(426,369,v);
  const sx=Math.max(edge,Math.abs(x)*1.318);
  const tuck=Math.max(0,z-pos[2]-3);
  const travel=tuck*(lip?.95:1.22);
  const u=Math.max(-99,Math.min(99,mix(x*1.318,sx*sign,upper)+sign*travel));
  shirt.panelUV.push((1792-u)/surface.w,(1024+v)/surface.h,amount);
 }
 function panel(table,s){
  const lip=table===leaf,nx=28,ny=(table.length-1)*5;
  function sample(i,j){
   const t=i/5,w=j/nx;
   const p=shape(table,t,w,s),du=sub(shape(table,t,w+.0001,s),shape(table,t,w-.0001,s));
   const dv=sub(shape(table,t+.0001,w,s),shape(table,t-.0001,w,s));
   const n=unit(cross(du,dv)).map(v=>s*v);
   return {p,n,b:[p[0],p[1],p[2]-(lip?3:4)-(lip?2:11)*ramp(.33,0,w)]};
  }
  closedPanel(ny,nx,sample,s,(q,inside,n,edge)=>{
   emit(inside?q.b:q.p,n,q.p,lip,edge?.66:inside?.65:.98);
  });
 }
 for(const s of [-1,1])for(const t of [band,leaf])panel(t,s);
 old.obj.m=shirt;
 old.pos=[0,0,0];
}

// Sculpt the hollow below the throat. Keep the fitted jaw and hair fixed.
function neck(draws){
 const d=draws.find(d=>d.key.includes('arrival head rook'));
 const old=d.obj.m;
 transformSurface([d],(x,y,z,q)=>{
  const f=ramp(-34,48,z-16)*ramp(88,48,Math.abs(x+5));
  const h=ramp(1477,1446,y)*ramp(1420,1443,y);
  q[0]=x;
  q[1]=y;
  q[2]=z-f*(15*h+12*ramp(1435,1375,y));
 });
 const m=d.obj.m;
 for(let i=0;i<m.p.length;i+=3){
  if(1484+836*old.p[i+1]<1478&&old.e[i/3]!==-10)continue;
  for(let j=i;j<i+3;j++){m.p[j]=old.p[j];m.n[j]=old.n[j]}
 }
}
// The outside and its lining share one perimeter. Mirror the winding
// along with each pattern piece. Give the cut edges their own normals.
function closedPanel(rows,cols,point,side,emit){
 const grid=Array.from({length:rows+1},(_,i)=>Array.from({length:cols+1},(_,j)=>point(i,j)));
 const outside=side>0?[0,1,2,0,2,3]:[0,2,1,0,3,2];
 const inside=side>0?[0,2,1,0,3,2]:[0,1,2,0,2,3];
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  const q=[grid[i][j],grid[i][j+1],grid[i+1][j+1],grid[i+1][j]];
  for(const k of outside)emit(q[k],false,q[k].n,false);
  const n=unit(cross(sub(q[2].b,q[0].b),sub(q[3].b,q[1].b))).map(x=>-side*x);
  for(const k of inside)emit(q[k],true,n,false);
  for(let k=0;k<4;k++){
   if(![i===0,j===cols-1,i===rows-1,j===0][k])continue;
   const a=q[k],b=q[(k+1)%4];
   const normal=unit(cross(sub(a.b,a.p),sub(b.p,a.p))).map(x=>side*x);
   for(const l of inside)emit(l===0||l===3?a:b,l>=2,normal,true);
  }
 }
}

// Recess the sleeve caps under the rim without changing the forearm.
function sink(draws){
 const layers=draws.filter(d=>/arrival (uniform|binding|sleeve)/.test(d.key));
 transformSurface(layers,(x,y,z,q)=>{
  const a=Math.abs(x+5),b=z-16;
  const shoulder=ramp(1260,1392,y)*ramp(1496,1415,y)*ramp(65,139,a)*ramp(240,150,a);
  const lower=shoulder*ramp(-70,-5,b)*ramp(83,11,b);
  q[0]=x;q[1]=y-22*lower*ramp(224,156,a)+4*ramp(26,58,b)*shoulder;
  q[2]=z-5*ramp(1360,1400,y)*ramp(1490,1460,y)*ramp(-56,-115,b);
 });
}
// From the seam at the nape to the tip. Each station carries the roll
// above the lining and the lower edge of the leather panel.
const leather=[
 [0,1511,-95,0,1464,-111],
 [34,1511,-86,40,1462,-105],
 [61,1507,-69,76,1458,-94],
 [74,1503,-45,103,1453,-76],
 [79,1501,-19,118,1443,-47],
 [73,1490,4,132,1428,-22],
 [74,1472,23,145,1415,3],
 [78,1452,41,153,1400,19],
 [79,1429,56,158,1392,34],
 [82,1401,71,161,1385,50],
 [90,1371,85,162,1378,64]
];
function span(t,v){
 const a=section(leather,Math.abs(t));
 const roll=Math.sin(v*Math.PI);
 const front=ramp(5,10,Math.abs(t)),bend=ramp(1,5,Math.abs(t));
 const x=mix(a[0],a[3],v)+bend*roll*(8+5*ramp(3,6,Math.abs(t)));
 const z=6*ramp(3,6,Math.abs(t))*ramp(10,8,Math.abs(t))+mix(a[2],a[5],v)+roll*mix(-4,12,front);
 return [Math.sign(t)*x+2*ramp(2,6,Math.abs(t))*ramp(10,8,Math.abs(t)),mix(a[1],a[4],v)+roll*2,z];
}
// The open strip beside the portrait sheet ends at x=2047.
// Two islands starting at rows 1645 and 1829 hold leather and cut edges.
function emboss(surface){
 const {pixels,w}=surface;
 function sample(px,py){
  const x=Math.floor(px),y=Math.floor(py),a=4*(x+y*w),b=a+4*w;
  return [0,1,2].map(j=>mix(mix(pixels[a+j],pixels[a+j+4],px-x),mix(pixels[b+j],pixels[b+j+4],px-x),py-y));
 }
 // Cut the two halves of the binding from the same leather swatches.
 const sideSeams=[
 [353,315,391,351],[350,315,391,351],[338,319,381,354],[328,323,372,359],
 [310,332,359,369],[289,345,342,383],[265,365,320,401],[244,386,298,421],
 [222,406,276,446],[210,427,255,465],[199,446,235,479]
 ];
 for(let j=-2;j<=172;j++)for(let i=-2;i<=500;i++){
  const t=(i-249)/24.9,v=j/170,[x,y]=span(t,v);
  const turn=Math.abs(t),screen=256+(1551-y)*1.30;
  const back=sample(270+1.21*x,1536+Math.max(325,256+(1563-y)*1.29));
  const [a,b,c,d]=section(sideSeams,turn);
  const side=sample(512+mix(a,c,.15+.78*v),1536+mix(b,d,.15+.78*v));
  const front=sample(283-1.26*x,1024+screen);
  const at=4*((1791+i-249)+(1645+j)*w);
  const welt=1-.48*ramp(.93,.99,v)+.24*Math.exp(-(((v-.94)/.014)**2));
  const thread=ramp(.018,.005,Math.abs(v-.88))*(Math.cos(27*t)>-.32?.38:0);
  for(let k=0;k<3;k++){
   const grain=mix(mix(back[k],side[k],ramp(2,4,turn)),front[k],ramp(6.2,8.7,turn));
   pixels[at+k]=mix(grain*welt,[162,115,73][k],thread);
  }
  pixels[at+3]=255;
  const border=at+184*w*4;
  for(let k=0;k<3;k++)pixels[border+k]=pixels[at+k]*.26+11;
  pixels[border+3]=255;
 }
}
function shell(draws,surface,placket){
 const d=draws.find(d=>d.key.includes('arrival uniform')),m=d.obj.m;
 // Retain the old collar as a lining. Draw the zipper ends under it.
 const coat={...m,p:m.p.slice(),panelUV:m.panelUV.slice()};
 for(let i=0;i<m.e.length;i++){
  const j=3*i;
  const y=1000*(d.pos[1]+m.p[j+1]);
  const x=1000*m.p[j]*d.scale[0]+5,z=1000*m.p[j+2]-16;
  const upper=ramp(1330,1380,y);
  const collar=i>=m.collarStart&&i<m.collarEnd;
  const sleeve=ramp(200,139,Math.abs(x));
  const back=ramp(-22,-76,z);
  const pad=upper*sleeve*(1-back);
  const fold=collar?.075:.032;
  coat.p[j]-=x*fold*pad*.001;
  coat.p[j+2]-=ramp(-26,40,z)*pad*.016;
  if(collar){
   coat.p[j+1]-=.009*pad;
   coat.p[j+2]+=.008*back*ramp(1440,1460,y);
   coat.panelUV[j+2]=.94;
  }
  if(m.e[i]===-6)coat.p[j+2]-=.022*upper;
 }
 d.obj.m=coat;
 emboss(surface);
 const strip={p:[],n:[],uv:[],panelUV:[],c:[],e:[],openCloth:true,swatch:'face'};
 const length=180,width=32;
 function point(i,j){
  const t=20*i/length-10,v=j/width,p=span(t,v);
  const along=sub(span(t+.001,v),span(t-.001,v)),across=sub(span(t,v+.001),span(t,v-.001));
  const n=unit(cross(along,across));
  const h=1.3*Math.exp(-(((v-.94)/.031)**2))+.45*Math.exp(-(((v-.88)/.027)**2))+.95*Math.exp(-(((v-.05)/.04)**2));
  return {t,v,n,p:p.map((x,k)=>x+n[k]*h),b:p.map((x,k)=>x-n[k]*3.6)};
 }
 function emit(q,inside,n,edge){
  const amount=edge?.96:inside?.42:.98;
  const p=inside?q.b:q.p;
  strip.p.push(.001*(p[0]-5),.001*p[1],.001*(p[2]+16));
  strip.n.push(...n);
  strip.c.push(.08,.046,.027);
  strip.uv.push(.18+p[0]*.0006,.72+(1450-p[1])*.0006);
  strip.e.push(-5);
  strip.panelUV.push((1791.5+24.9*q.t)/surface.w,(1645.5+(edge?184:0)+170*q.v)/surface.h,amount);
 }
 closedPanel(width,length,(j,i)=>point(i,j),1,emit);
 draws.push({...placket,pos:[0,0,0],key:'fitting standing folded leather rook',obj:{m:strip}});
}

export function tailorCollar(draws,surface){
 const placket=draws.find(d=>d.key==='fitting standing placket rook');
 const head=draws.find(d=>d.key.includes('arrival head rook'));
 const coat=draws.find(d=>d.key.includes('arrival uniform'));
 if(!placket||!head||!coat||!head.scale.every(s=>s===.836)||
    !placket.scale.every(s=>s===1)||!placket.basis.every((v,i)=>v.every((x,j)=>x===Number(i===j)))||
    !(coat.obj.m.collarStart<coat.obj.m.collarEnd)||draws.some(d=>d.key.includes('standing folded leather'))||
    surface?.w!==2048||surface.h<2048||surface.pixels?.length!==surface.w*surface.h*4)
  throw Error('Expected one settled Rook shirt, jacket and head atlas');
 neck(draws);
 sink(draws);
 shell(draws,surface,placket);
 stand(placket,surface);
}

export function fitCollar(draws,surface,original,setup,source){
 tailorCollar(draws,surface);
 const upper=draws.filter(d=>/arrival (head|uniform|binding|sleeve)|standing (placket|folded)/.test(d.key));
 const rows=solveFit(upper,original,setup,source,{
  volume:shoulders,steps:9,band:[1318,1510],stiffness:.011,
  hull:{'face-1':1.0,'face-2':1.4,'face-3':1.2,'face-4':4,'face-5':1.8,'face-6':3.2},
  viewWeights:{'face-1':11,'face-2':9,'face-3':6,'face-4':6,'face-5':4,'face-6':6,
   'rear-1':3,'rear-2':4,'body-1':2,'body-2':3,'body-3':5,'body-4':3,'body-5':5,'body-6':3}});
 applyVolume(upper.filter(d=>!d.key.includes('head')),rows,shoulders);
}
