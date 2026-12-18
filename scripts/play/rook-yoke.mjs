// Neutral fitting only. Work in millimetres in the settled jacket's frame.
// A cross-section through the two sleeves and torso gives the shoulder
// panel one continuous supporting surface across all the reference angles.
import {solveFit} from './solve-neutral.mjs';
import {transformSurface,applyVolume,shoulders,modelPoint} from './studio-volume.mjs';
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const mix=(a,b,u)=>a+(b-a)*u;
function step(a,b,v){const u=clamp((v-a)/(b-a),0,1);return u*u*(3-2*u)}
const cross=(a,b)=>a.map((_,k)=>a[(k+1)%3]*b[(k+2)%3]-a[(k+2)%3]*b[(k+1)%3]);
const sub=(a,b)=>a.map((x,k)=>x-b[k]);
const unit=v=>{const len=Math.hypot(...v);return v.map(x=>x/len)};
// Slice each triangle at fixed x, then intersect the resulting segment
// with rays from the armhole axis. Keep the outermost hit on each ray.
function sections(layers,xs,angles){
 const out=xs.map(()=>angles.map(()=>-1));
 const dirs=angles.map(a=>[Math.sin(a*Math.PI/180),Math.cos(a*Math.PI/180)]);
 const [a,b,c]=[[],[],[]];
 for(const draw of layers){
  const m=draw.obj.m;
  for(let i=0;i<m.p.length;i+=9){
   modelPoint(draw,i,a);modelPoint(draw,i+3,b);modelPoint(draw,i+6,c);
   if(Math.max(a[1],b[1],c[1])<1200)continue;
   const lo=Math.min(a[0],b[0],c[0]),hi=Math.max(a[0],b[0],c[0]);
   for(let l=0;l<xs.length;l++){
    const x=xs[l]-5;if(x<lo||x>=hi)continue;
    let y0,z0,seen=false;
    for(const [u,v] of [[a,b],[b,c],[c,a]]){
     if((u[0]<=x)===(v[0]<=x))continue;
     const f=(x-u[0])/(v[0]-u[0]);
     const y=u[1]+(v[1]-u[1])*f-1250,z=u[2]+(v[2]-u[2])*f+10;
     if(!seen){y0=y;z0=z;seen=true;continue}
     for(let k=0;k<dirs.length;k++){
      const [dy,dz]=dirs[k],num=y0*dz-z0*dy,den=num-(y*dz-z*dy);
      const t=num/den;if(!(t>=0&&t<=1))continue;
      out[l][k]=Math.max(out[l][k],(y0+t*(y-y0))*dy+(z0+t*(z-z0))*dz);
     }
    }
   }
  }
 }
 return out;
}

const W=130,H=94;
function pattern(u,v){
 const reach=step(.32,.85,Math.abs(u));
 const angle=mix(114-62*reach,136+2*step(.45,1,Math.abs(u)),v);
 const x=u*(172+8*step(45,90,angle)+15*step(94,116,angle)-24*step(116,139,angle));
 return [x,angle];
}
function cut(layers){
 const span=Array.from({length:219},(_,i)=>(i-109)*2);
 const arcs=Array.from({length:111},(_,i)=>i+40);
 const grid=sections(layers,span,arcs);
 const point=(i,j)=>grid[clamp(i,0,218)][clamp(j,0,110)];
 // Bridge the narrow crease between sleeve cap and torso before cutting.
 const radii=grid.map((col,i)=>col.map((r,j)=>{
  let max=r;
  for(let a=-4;a<=4;a++)for(let b=-3;b<=3;b++)
   max=Math.max(max,point(i+a,j+b)-.65*a*a-.9*b*b);
  return max;
 }));
 for(let k=0;k<4;k++){
  const copy=radii.map(c=>c.slice());
  for(let i=1;i<218;i++)for(let j=1;j<110;j++)
   radii[i][j]=(4*copy[i][j]+copy[i-1][j]+copy[i+1][j]+copy[i][j-1]+copy[i][j+1])/8;
 }
 return (u,v)=>{
  const [x,angle]=pattern(u,v);
  const t=x/2+109,s=angle-40,a=Math.floor(t),b=Math.floor(s);
  const radius=mix(mix(radii[a][b],radii[a+1][b],t-a),mix(radii[a][b+1],radii[a+1][b+1],t-a),s-b);
  const left=(1-Math.abs(u))*200,rear=(1-v)*192;
  const seam=d=>1.55*Math.exp(-(((d-2)/2.8)**2))-.95*Math.exp(-(((d-9)/1.9)**2));
  const yoke=step(95,155,Math.abs(x))*step(48,83,angle)*step(130,102,angle);
  const pad=.3*yoke+seam(left)+seam(rear);
  const extent=radius+1.75+pad-2.4*step(.92,1,Math.abs(u))-step(100,126,angle)*step(128,93,Math.abs(x))-1.9*step(102,126,angle)*step(166,90,Math.abs(x));
  const theta=angle*Math.PI/180;
  return [x-5,1250+Math.sin(theta)*extent,-10+Math.cos(theta)*extent];
 }
}
// Add a padded strip after the existing leather atlas, preserving all
// existing sample centres. Only the sleeves get new islands.
const U=1392,V=620;
function grain(draws,atlas,face){
 const {w,h}=atlas;
 const pixels=new Uint8ClampedArray(w*(h+V+8)*4);
 pixels.set(atlas.pixels);
 for(const d of draws){
  const m=d.obj.m;
  if(m.swatch!=='coat')continue;
  const uv=m.panelUV.slice();
  for(let j=1;j<uv.length;j+=3)uv[j]*=h/(h+V+8);
  d.obj.m={...m,panelUV:uv};
 }
 atlas.pixels=pixels;atlas.h=h+V+8;
 function sample(x,y,c){
  const a=Math.floor(x),b=Math.floor(y),k=4*(a+b*face.w)+c,p=face.pixels,t=k+4*face.w;
  return mix(mix(p[k],p[k+4],x-a),mix(p[t],p[t+4],x-a),y-b);
 }
 const fold=(x,half)=>half-Math.abs(((x+half+half*16)%(4*half))-2*half);
 for(let j=-2;j<=V+2;j++)for(let i=-2;i<=U+2;i++){
  const u=i*2/U-1,v=j/V,[x,angle]=pattern(u,v);
  const border=200*(1-Math.abs(u)),end=200*(1-v);
  const front=step(94,56,angle);
  const sx=270+fold(1.16*x+.45*(angle-112),131);
  const sy=512+451+fold((angle-125)*3.1-13+.08*Math.abs(x),45);
  const ax=245+fold(.96*x+.3*angle,116);
  const ay=512+455+fold((angle-69)*2.85-.1*x,37);
  const at=4*((h+j+3)*w+i+3);
  const dark=1-.39*step(4,0,border)-.3*step(5,0,end)-.18*step(3,0,Math.abs(border-11));
  const thread=(offset,along)=>step(1.05,.27,Math.abs(offset))*step(-.88,-.4,Math.cos(along*1.21));
  const stitch=Math.max(thread(border-5,angle*2.6),thread(border-14,angle*2.6),thread(end-6,x));
  for(let c=0;c<3;c++){
   const a=mix(sample(sx,sy,c),sample(ax,ay,c),front);
   pixels[at+c]=mix(a*dark*.94,[162,123,86][c],stitch*.61);
  }
  pixels[at+3]=255;
 }
 return h;
}
export function tailorYoke(draws,atlas,face,rear){
 if(draws.some(d=>d.key.includes('standing yoke'))||
    !draws.some(d=>d.key.includes('arrival uniform'))||
    !draws.some(d=>d.key.includes('standing folded'))||
    atlas.w!==4096||atlas.h+V+8>8192||face.w!==1536||face.h!==1024||
    rear.w!==1086||rear.h!==1448)throw Error('Expected the settled Rook jacket and studio swatches');
 flex(draws);
 const layers=draws.filter(d=>/arrival (uniform|sleeve)/.test(d.key));
 const position=cut(layers),top=grain(draws,atlas,face);

 sleeves(draws,atlas,top,rear,face);
 const m={p:[],n:[],uv:[],c:[],e:[],panelUV:[],swatch:'coat',openCloth:true};
 function sample(i,j){
  const u=i*2/W-1,v=j/H,p=position(u,v);
  const du=sub(position(u+.001,v),position(u-.001,v)),dv=sub(position(u,v+.001),position(u,v-.001));
  const n=unit(cross(du,dv));
  const theta=pattern(u,v)[1]*Math.PI/180;
  const t=6.3;
  return {u,v,p,n,b:[p[0],p[1]-t*Math.sin(theta),p[2]-t*Math.cos(theta)]};
 }
 function emit(q,inside,n,weight){
  const p=inside?q.b:q.p;
  m.p.push(...p.map(x=>x*.001));m.n.push(...n);m.c.push(.14,.078,.04);
  m.uv.push(.18+p[0]*.00056,.72+(1450-p[1])*.0007);
  m.panelUV.push((3.5+(q.u+1)*.5*U)/atlas.w,(top+3.5+q.v*V)/atlas.h,weight);m.e.push(-5);
 }
 const grid=Array.from({length:H+1},(_,j)=>Array.from({length:W+1},(_,i)=>sample(i,j)));
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const q=[grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]];
  for(const l of [0,1,2,0,2,3])emit(q[l],false,q[l].n,.97);
  const n=unit(cross(sub(q[3].b,q[1].b),sub(q[2].b,q[0].b)));
  for(const l of [0,2,1,0,3,2])emit(q[l],true,n,.5);
  for(let k=0;k<4;k++)if([j===0,i===W-1,j===H-1,i===0][k]){
   const a=q[k],b=q[(k+1)%4];
   const normal=unit(cross(sub(a.b,a.p),sub(b.p,a.p)));
   for(const l of [0,2,1,0,3,2])emit(l===0||l===3?a:b,l>=2,normal,.56);
  }
 }
 draws.push({...layers[0],pos:[0,0,0],scale:[1,1,1],key:'fitting standing yoke rook',obj:{m}});
}

function flex(draws){
 const layers=draws.filter(d=>/arrival (uniform|binding|sleeve)/.test(d.key));
 transformSurface(layers,(x,y,z,q)=>{
  const u=Math.abs(x+5),s=Math.sign(x+5);
  const arm=step(1130,1295,y)*step(1420,1370,y)*step(135,205,u);
  const shoulder=step(1280,1390,y)*step(134,177,u)*step(249,195,u);
  q[0]=x+s*arm*3.5;
  q[1]=y+shoulder*(-4)*step(78,12,z);
  q[2]=z+arm*s*2.5;
 });
}

function sleeves(draws,atlas,top,rear,face){
 const {w,h,pixels}=atlas;
 function tex(x,y,c,map=rear){
  const i=Math.floor(x),j=Math.floor(y),k=(j*map.w+i)*4+c,b=k+4*map.w,p=map.pixels;
  return mix(mix(p[k],p[k+4],x-i),mix(p[b],p[b+4],x-i),y-j);
 }
 const fold=(x,half)=>half-Math.abs((x+33*half)%(4*half)-2*half);
 for(const d of draws){
  if(!d.key.includes('arrival sleeve'))continue;
  const s=d.pos[0]>0?1:-1,m=d.obj.m,uv=m.panelUV;
  const left=s>0?1420:2020;
  for(let j=0;j<=592;j++)for(let i=-5;i<=585;i++){
   const arc=(i-40)*Math.PI/250;
   const y=1450-j/1.5,arm=step(1394,1180,y);
   const level=304+.74*(1388-y);
   const row=level+6*Math.sin(arc*2+.015*y);
   const offset=arc*156/Math.PI+.08*(y-1210)+7*Math.sin(.021*y-arc);
   const a=384+8*arm+.73*fold(offset,26);
   const b=543+180-.123*(clamp(row,310,552)-310)+.75*fold(offset+17,26);
   const ry=fold(row-369,64)+369;
   const longY=clamp(row,304,552);
   const edge=step(.06,.95,Math.sin(arc));
   const line=fold((arc-(s<0?3.92:5.7))*68,Math.PI*68);
   const seam=1-.35*step(3,1,Math.abs(line))-.15*step(2,0,Math.abs(line-6));
   const stitch=step(1.1,.25,Math.abs(line-4))*step(-.65,-.25,Math.sin(.78*y));
   const at=((top+3+j)*w+left+i)*4;
   for(let c=0;c<3;c++){
    const base=tex(a,ry,c),other=tex(b,longY,c);
    const rough=tex(256+fold((i-40)*.84+15*Math.sin(.05*y+arc),105),
      965+fold(j*.94+9*Math.sin(arc*2+.02*y),38),c,face);
    const fiber=mix(mix(base,other,s>0?.04+.56*edge:.93-.51*edge)*.88,rough,step(1230,1355,y)*.84);
    pixels[at+c]=mix(fiber*seam,[164,126,91][c],.45*stitch);
   }
   pixels[at+3]=255;
  }
  // Use the cut of the original rings even where the fitted sleeve
  // folds onto itself. Unwrap the outside before crossing the seam.
  const limit=m.e.indexOf(0);
  if(limit!==85*48*6)throw Error('Unexpected jacket sleeve');
  for(let i=0;i<limit;i+=6){
   const k=i/6%48;
   for(let l=0;l<6;l++){
    const j=(i+l)*3;
    const a=k+Number(l===2||l===4||l===5);
    const row=Math.floor(i/(48*6))+Number(l===1||l===2||l===4);
    const y=1070+row*4.4;
    uv[j]=(left+40.5+a*500/48)/w;
    uv[j+1]=(top+3.5+(1450-y)*1.5)/h;
    uv[j+2]=.96;
   }
  }
 }
}

function fillCaps(draws){
 transformSurface(draws.filter(d=>/arrival (uniform|binding|sleeve)|standing yoke/.test(d.key)),(x,y,z,q)=>{
  const u=Math.abs(x+5),s=Math.sign(x+5);
  const delta=step(1290,1372,y)*step(173,246,u);
  q[0]=x+s*(delta*3-step(150,224,u)*step(1140,1250,y)*step(1345,1290,y)*3);
  q[1]=y+step(1290,1372,y)*step(155,211,u)*step(252,205,u)*6;
  q[2]=z-delta*.26*(z+19);
 });
}

export function fitYoke(draws,coat,face,rear,original,cameras,source){
 tailorYoke(draws,coat,face,rear);
 fillCaps(draws);
 // The head participates in occlusion but never receives the jacket fit.
 const upper=draws.filter(d=>/arrival (head|uniform|binding|sleeve)|standing (placket|folded|yoke)/.test(d.key));
 const rows=solveFit(upper,original,cameras,source,{
  volume:shoulders,steps:12,band:[1160,1509],stiffness:.011,
  hull:{'face-4':6.5,'face-6':2.8,'face-2':1.25,'rear-1':5,'rear-2':3.8},
  viewWeights:{'face-1':7,'face-2':9,'face-3':7,'face-4':10,'face-5':5,'face-6':6,
  'rear-1':3,'rear-2':4,'body-1':10,'body-2':6,'body-3':3,'body-4':8,'body-5':4,'body-6':3}});
 applyVolume(upper.filter(d=>!d.key.includes('head')),rows,shoulders);
}
