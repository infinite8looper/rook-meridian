import {transformSurface} from './studio-volume.mjs';
// Recess just the sides of the clavicle, keeping the throat intact.
// The triangular Jacobian has positive depth slope throughout the tuck.
function tuck(head){
 const m=head.obj.m,p=m.p.slice(),n=m.n.slice();
 function shift(x,y,z){
  return (22*ramp(1423,1384,y)*ramp(39,74,Math.abs(x))+3*ramp(1420,1380,y))*ramp(-10,65,z);
 }
 for(let i=0;i<p.length;i+=3){
  const y=1000*(head.pos[1]+head.scale[1]*p[i+1]);
  if(y>1424)continue;
  const x=1000*p[i]*head.scale[0],z=1000*p[i+2]*head.scale[2];
  const dz=shift(x,y,z);
  const a=(shift(x+.01,y,z)-dz)*100,b=(shift(x,y+.01,z)-dz)*100,c=1-(shift(x,y,z+.01)-dz)*100;
  if(c<.46)throw Error('Folded neckline');
  const nz=n[i+2]/c;
  n.set(unit([n[i]+a*nz,n[i+1]+b*nz,nz]),i);
  p[i+2]-=dz*.001/head.scale[2];
 }
 head.obj.m={...m,p,n};
}
function adjust(d){
 const m=d.obj.m,p=m.p.slice(),n=m.n.slice();
 const binding=d.key.includes('binding');
 const lapelStart=binding?Infinity:m.e.indexOf(-4);
 const cottonStart=binding?Infinity:m.e.indexOf(-4.25);
 if(!binding&&!(lapelStart>m.collarEnd&&cottonStart>lapelStart))throw Error('Missing jacket layers');
 function place(x,y,z,k){
  const a=Math.abs(x),s=Math.sign(x);
  const front=ramp(5,80,z);
  const crest=ramp(1280,1370,y)*ramp(1512,1450,y);
  const opening=front*crest*ramp(1287,1388,y);
  if(k>=cottonStart){
   // Tuck the original facing under the new one and clear the throat.
   return [x,y,z-38*ramp(1290,1358,y)*front];
  }
  const stand=binding||k>=m.collarStart&&k<m.collarEnd;
  const lapel=k>=lapelStart&&k<cottonStart;
  const fold=stand||lapel;
  const strip=ramp(1312,1400,y)*ramp(1491,1425,y);
  const narrow=strip*ramp(47,105,a)*ramp(211,145,a);
  const back=ramp(23,-87,z)*ramp(1337,1390,y)*ramp(1534,1480,y);
  const gather=back*ramp(25,100,a)*ramp(214,143,a);
  return [x-s*(1.5*gather+narrow*(-3+10*ramp(65,-26,z))-5*ramp(0,40,a)*ramp(1440,1483,y)*ramp(1514,1493,y)),
    y-(fold?2:1)*opening-1.5*strip*ramp(-10,-56,z),
    z-(stand?18:lapel?9:11)*opening-4*strip*ramp(-30,-110,z)-back*(.7+2.2*ramp(-20,55,x))];
 }
 for(let j=0;j<p.length;j+=3){
  const [x,y,z]=d.pos.map((v,k)=>1000*(v+p[j+k]));
  if(y<1279)continue;
  const q=place(x,y,z,j/3);
  const a=sub(place(x+.02,y,z,j/3),q),b=sub(place(x,y+.02,z,j/3),q),c=sub(place(x,y,z+.02,j/3),q);
  const ca=cross(b,c),cb=cross(c,a),cc=cross(a,b);
  const normal=unit(ca.map((v,k)=>v*n[j]+cb[k]*n[j+1]+cc[k]*n[j+2]));
  for(let k=0;k<3;k++){
   p[j+k]=q[k]*.001-d.pos[k];
   n[j+k]=normal[k];
  }
 }
 d.obj.m={...m,p,n};
}
// Rest-space shirt plackets in millimetres. Each horizontal section
// follows the opening down the neck and onto its own side of the chest.
// Height, left/right edge, depth at the fold, width from centre, outer depth.
const cuts=[
 [1279,-4,-1,117,45,108],[1328,-3,-1,122,64,104],
 [1353,-2,1,107,72,93],[1363,4,10,98,74,89],
 [1374,11,21,90,75,85],[1384,19,28,85,77,82],
 [1394,25,30,80,79,79],[1406,28,32,77,80,71],
 [1416,36,37,72,81,63],[1426,47,48,61,79,47],
 [1440,56,57,43,77,29],[1458,62,62,31,77,11],
 [1476,62,62,18,73,-3],[1491,49,49,-12,56,-20]
];
const mix=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>a.map((v,j)=>v-b[j]);
const unit=v=>{const n=Math.hypot(...v);return v.map(x=>x/n)};
const cross=(a,b)=>a.map((_,k)=>a[(k+1)%3]*b[(k+2)%3]-a[(k+2)%3]*b[(k+1)%3]);
const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
function section(t){
 const i=Math.max(0,Math.min(cuts.length-2,Math.floor(t))),f=t-i;
 return cuts[i].map((b,j)=>{
  const a=cuts[Math.max(0,i-1)][j],c=cuts[i+1][j],d=cuts[Math.min(cuts.length-1,i+2)][j];
  return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
 });
}
function shirt(t,w,s){
 const [y,left,right,fold,outer,edge]=section(t);
 const x=mix(s>0?left:right,outer+4*ramp(1360,1420,y)*ramp(1480,1420,y),w);
 const roll=Math.sin(w*Math.PI);
 const yoke=ramp(1385,1445,y);
 const crease=1.1*Math.exp(-(((w-.08)/.037)**2));
 const z=mix(fold,edge,w)-53*ramp(.63,1,w)*ramp(1310,1357,y)*ramp(1480,1430,y)+roll*(4+4*yoke)+crease+3*Math.sin(w*8)*ramp(1330,1390,y)*ramp(1480,1420,y);
 return [s*x,y+roll*2,z+(s>0?1:-1)*ramp(1385,1350,y)];
}
// Keep the whole placket in one spare island beside the portrait swatches.
// Continue the weave below the close crop using the standing shirt.
function weave(surface,body){
 if(surface.w!==2048||surface.h<2048||body.w!==2172||body.h!==724)throw Error('Expected neutral Rook textures');
 const {w,pixels}=surface;
 for(let r=336;r<=600;r++)for(let x=-112;x<=112;x++){
  const y=Math.max(152,Math.min(193,156+(r-490)*.32));
  const u=216.5+x*.303;
  const col=Math.floor(u),row=Math.floor(y);
  const a=4*(col+row*body.w),b=a+4*body.w;
  const target=4*(1792+x+(1024+r)*w),src=4*(283+x+(1024+Math.min(510,r))*w);
  for(let c=0;c<3;c++){
   const p=body.pixels;
   const v=mix(mix(p[a+c],p[a+c+4],u-col),mix(p[b+c],p[b+c+4],u-col),y-row);
   pixels[target+c]=mix(pixels[src+c],v,ramp(501,510,r));
  }
  pixels[target+3]=255;
 }
}
export function facing(draws,surface,body){
 weave(surface,body);
 const d=draws.find(d=>d.key.includes('arrival uniform'));
 tuck(draws.find(d=>d.key.includes('arrival head rook')));
 adjust(d);adjust(draws.find(d=>d.key.includes('arrival binding')));
 const m=d.obj.m;
 const stop=m.e.length-2*(24*26*12+2*(24+26)*6);
 if(m.e[stop-1]!==-5||!m.e.slice(stop).every(e=>e===-4.25))throw Error('Expected cotton insert');
 d.obj.m={...m};
 for(const a of ['p','n','c','e','uv','panelUV']){
  const step=a==='e'?1:a==='uv'?2:3;
  d.obj.m[a]=m[a].slice(0,step*stop);
 }
 // The old jacket has sparse UV slots for the untextured piping.
 // Converting sparse slots to typed arrays gave them NaN. Use the
 // renderer's explicit unmapped sentinel on this private copy.
 const coords=d.obj.m.uv;
 for(let i=0;i<coords.length;i++)if(Number.isNaN(coords[i]))coords[i]=-1;
 const cloth={p:[],n:[],c:[],e:[],uv:[],panelUV:[],openCloth:true,swatch:'face'};
 function emit(p,n,s,amount,t,w){
  const [x,y,z]=p;
  cloth.p.push(.001*x,.001*y-d.pos[1],.001*z);
  cloth.n.push(...n);
  cloth.c.push(.49,.37,.26);
  cloth.uv.push(.165+x*.00038,.745+(1460-y)*.0006-.00016*z);
  cloth.e.push(-4.25);
  // Each half of the open shirt has a different trace. The fourteen
  // knots follow the fold and the outer return as seen in the front art.
  // Move across the fabric with the cut pattern even where it turns back.
  const row=Math.max(347,Math.min(590,256+(1551-y)*1.3));
  const inner=s>0?[10,10,10,12,20,30,37,40,55,74,83,88,88,88]:
    [19,19,19,27,35,43,45,47,57,73,83,87,87,87];
  const outer=82+18*ramp(492,415,row)-5*ramp(385,344,row);
  const k=Math.min(inner.length-2,Math.floor(t));
  const start=mix(inner[k],inner[k+1],t-k);
  const f=mix(start,outer,1-Math.pow(1-w,1.5));
  const u=mix(f,Math.min(95,Math.max(13*ramp(538,490,row),1.3*Math.abs(x))),ramp(436,469,row));
  cloth.panelUV.push((1792-s*u)/surface.w,(1024+row)/surface.h,amount);
 }
 const width=27,height=(cuts.length-1)*4;
 for(const s of [-1,1]){
  const sample=(i,j)=>{
   const t=i/4,w=j/width;
   const q=shirt(t,w,s),u=sub(shirt(t,w+.001,s),shirt(t,w-.001,s));
   const v=sub(shirt(t+.001,w,s),shirt(t-.001,w,s));
   const n=unit(cross(u,v)).map(c=>c*s);
   return {q,n,t,w,back:q.map((v,k)=>v-n[k]*(2+3*ramp(1340,1400,q[1])*ramp(1460,1410,q[1]))-(k===2?7*ramp(.12,0,w):0))};
  };
  const grid=Array.from({length:height+1},(_,i)=>Array.from({length:width+1},(_,j)=>sample(i,j)));
  for(let i=0;i<height;i++)for(let j=0;j<width;j++){
   const q=[grid[i][j],grid[i][j+1],grid[i+1][j+1],grid[i+1][j]];
   for(const k of [0,1,2,0,2,3])emit(q[k].q,q[k].n,s,.99,q[k].t,q[k].w);
   for(const k of [0,2,1,0,3,2])emit(q[k].back,q[k].n.map(x=>-x),s,.55,q[k].t,q[k].w);
   for(let k=0;k<4;k++){
    if(![i===0,j===width-1,i===height-1,j===0][k])continue;
    const a=q[k],b=q[(k+1)%4];
    const n=unit(cross(sub(b.q,a.q),a.n)).map(x=>s*x);
    for(const v of [a.q,b.q,b.back,b.back,a.back,a.q])emit(v,n,s,.61,a.t,a.w);
   }
  }
 }
 draws.push({...d,scale:[1,1,1],key:'fitting standing placket rook',obj:{m:cloth}});
}

// The parallel front, nape and profile pairs put the head centre about
// 5 mm to the side and 16 mm forward of the standing midline. Apply one
// translation to the complete portrait rig, including both obliques.
const side=-5,forward=16;
export function portraitRig(cameras){
 for(const camera of cameras.face){
  const radians=camera[0]*Math.PI/180;
  camera[1]+=(side*Math.cos(radians)-forward*Math.sin(radians))*512/(camera[3]*1000);
 }
 return cameras;
}
export function settle(draws){
 transformSurface(draws.filter(d=>/arrival (head|binding|uniform|sleeve)|standing placket/.test(d.key)),(x,y,z,out)=>{
  const t=ramp(1190,1430,y);
  out[0]=x+side*t;out[1]=y;out[2]=z+forward*t;
  return out;
 });
 // Eye and skin shading are evaluated in the head's local frame.
 // Carry the pivot along with the skull, keeping the world fit intact.
 const head=draws.find(d=>d.key.includes('arrival head rook'));
 const p=head.obj.m.p;
 head.pos=[head.pos[0]+side*.001,head.pos[1],head.pos[2]+forward*.001];
 for(let i=0;i<p.length;i+=3){
  p[i]-=side*.001/head.scale[0];
  p[i+2]-=forward*.001/head.scale[2];
 }
}

// Robust straight-line estimates on the four standing obliques, rounded
// to the nearest pixel and 0.1 degree. No lens or aspect ratio changes.
export function standingRig(cameras){
 portraitRig(cameras);
 for(const [camera,offset,roll] of [[cameras.body[1],-1,-.2],[cameras.body[5],-1,-.2],
   [cameras.rear[0],-1,0],[cameras.rear[1],3,.9]]){
  camera[1]+=offset;
  if(roll){camera[4]=0;camera[5]=roll}
 }
 return cameras;
}
