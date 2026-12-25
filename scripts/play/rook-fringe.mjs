// Rook neutral fitting only. All illumination and viewing directions
// share one static set of lock positions and one baked material.
import {crown,transformSurface} from './studio-volume.mjs';
import {solveFit} from './solve-neutral.mjs';

// Fixed studio swatches. For each angular sector trace the boundary
// against the forehead, temple and ear in the approved 512 px portraits.
// Coordinates run from the fringe towards the nape on each side.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(x,y,t)=>x+(y-x)*t;
function smooth(a,b,x){const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
function boundary(points,value){
 let i=1;
 while(i<points.length-1&&points[i][0]<value)i++;
 const [a,b]=points[i-1],[c,d]=points[i];
 return mix(b,d,clamp((value-a)/(c-a),0,1));
}
const fringe=[
 [[167,167],[189,141],[213,136],[232,124],[248,94],[259,77],[285,70],[324,76],[345,84],[354,103],[364,141],[382,169]],
 [[118,173],[170,166],[192,145],[224,133],[250,122],[266,82],[280,73],[308,64],[355,68],[380,100],[399,170]],
 [[88,169],[112,120],[129,85],[151,79],[182,73],[220,75],[259,88],[288,99],[304,156],[324,168]]
];
const temples=[
 [[34,379],[67,391],[97,377],[121,359],[139,335],[163,309],[176,288],[188,217],[208,204],[243,205],[258,232],[284,218],[314,193]],
 [[30,140],[65,128],[97,185],[130,204],[162,220],[164,210],[177,292],[196,328],[216,334],[249,325],[267,314],[299,337]]
];
// Distance inside the painted hairline, in native portrait pixels.
// Permit a transition band on the hair side of the cut, never across
// the skin. Leave the uncertain transition to the collar unpainted.
export function hairMargin(i,u,v){
 if(i===3)return 300-v;
 if(i===2)return Math.min(284-v,boundary(temples[0],v)-u);
 if(i===4)return Math.min(284-v,u-boundary(temples[1],v));
 return boundary(fringe[i===5?2:i],u)-v;
}
export function fibres(face,cameras){
 const {w,pixels:p}=face;
 const charts=[0,1,2,3,4,5].map(i=>{
  const [yaw,cx,cy,field]=cameras[i],a=yaw*Math.PI/180;
  const cos=Math.cos(a),sin=Math.sin(a),k=512/(1000*field);
  // Use a margin inside the paper. Follow the continuous body of the
  // hair instead of collecting the isolated wisps beyond the silhouette.
  const ox=i%3*512,oy=i>=3?512:0;
  const edge=sign=>{
   const values=[];
   for(let y=0;y<320;y++){
    let run=0;
    for(let x=sign>0?0:511;x>=0&&x<512;x+=sign){
     const j=4*((y+oy)*w+x+ox);
     run=p[j]-p[j+2]>18?run+1:0;
     if(run===10){values.push(x-3*sign);break}
    }
    if(values.length<=y)values.push(sign>0?245:267);
   }
   return values.map((v,j)=>values.slice(Math.max(j-3,0),j+4).reduce((a,b)=>a+b,0)/Math.min(7,4+j,323-j));
  };
  const lo=edge(1),hi=edge(-1);
  return (x,y,z,out)=>{
   const scale=1/(1-(x*sin+z*cos)/8000);
   let u=256+scale*(cx-256-k*(x*cos-z*sin)),v=256+scale*k*(1000*cy-y);
   const bend=(v,limit)=>v>limit?limit-.66*(v-limit):v;
   if(i===0||i===1||i===5){
    const limit=boundary(fringe[i===5?2:i],u);
    v=bend(v,limit);
   }
   if(i===2||i===4){
    const sx=i===2?u:512-u;
    v-=14*smooth(136,202,v)*smooth(269,223,v)*smooth(170,249,sx);
   }
   if(i===2)u=bend(u,boundary(temples[0],v));
   if(i===4)u=-bend(-u,-boundary(temples[1],v));
   v=bend(v,i===3?303:292);
   if(v<21)v=21+.65*(21-v);
   v=clamp(v,21,309);
   const j=v|0;
   const l=mix(lo[j],lo[j+1],v-j),r=mix(hi[j],hi[j+1],v-j);
   u=clamp(-bend(-bend(u,r),-l),l,r);
   const a=u-.5,b=v-.5,f=Math.floor(a),g=Math.floor(b);
   const at=4*(ox+f+w*(oy+g)),under=at+4*w;
   for(let c=0;c<3;c++)out[c]=mix(mix(p[at+c],p[at+c+4],a-f),mix(p[under+c],p[under+c+4],a-f),b-g);
  }
 });
 const first=[],second=[];
 return (x,y,z,pixels,at)=>{
  const angle=Math.atan2(x+5,z+12)*180/Math.PI;
  const t=Math.abs(angle),positive=angle>=0;
  const side=positive?2:4,quarter=positive?1:5;
  // The crown turns to the profile above the temple. Farther down,
  // the swept wave follows the three-quarter view to the sideburn.
  const temple=smooth(1708,1630,y);
  const [i,j,u]=t<35?[0,quarter,smooth(18,34,t)]:
    t<90?[quarter,side,smooth(52+3*temple,76+3*temple,t)]:[side,3,smooth(108,130,t)];
  charts[i](x,y,z,first);
  if(u)charts[j](x,y,z,second);
  for(let c=0;c<3;c++)pixels[at+c]=u?mix(first[c],second[c],u):first[c];
  pixels[at+3]=255;
 };
}

// Orient each island along its longest edge so even a long, narrow
// triangle can carry the variation along the lock. DeckRaster samples
// bilinearly at level zero. All three corners lie on or inside the
// rectangle of texel centres, including the right and bottom edges.
function dye(head,surface,face,cameras,draws){
 const m=head.obj.m,{p,e}=m,{w,h}=surface;
 const base=3*(e.findLastIndex(v=>v!==-10)+1);
 const uv=Float64Array.from(m.panelUV),sample=fibres(face,cameras);
 const items=[],point=i=>[-5+p[i]*836,1484+p[i+1]*836,16+p[i+2]*836];
 const density=.735;
 for(let i=base;i<p.length;i+=9){
  const q=[point(i),point(i+3),point(i+6)];
  const size=q.map((v,k)=>Math.hypot(...v.map((x,l)=>x-q[(k+1)%3][l])));
  const k=size.indexOf(Math.max(...size)),len=size[k]||1;
  const a=q[k],b=q[(k+1)%3],c=q[(k+2)%3];
  const t=clamp(c.reduce((s,v,j)=>s+(v-a[j])*(b[j]-a[j]),0)/(len*len),0,1);
  const rise=Math.hypot(...c.map((v,j)=>v-mix(a[j],b[j],t)));
  const nx=clamp(Math.ceil(len*density),1,14),ny=clamp(Math.ceil(rise*density),1,5);
  items.push({a,b,c,i,k,t,nx,ny});
 }
 let x=0,y=h,stride=0;
 for(const o of items.sort((a,b)=>b.ny-a.ny)){
  if(x+o.nx>=w){x=0;y+=stride;stride=0}
  o.left=x;o.top=y;
  x+=o.nx+1;stride=Math.max(stride,o.ny+1);
 }
 const height=y+stride;
 if(height>8192)throw Error('Hair material too large');
 const pixels=new Uint8ClampedArray(w*height*4);
 pixels.set(surface.pixels);
 for(let i=1;i<base;i+=3)uv[i]*=h/height;
 for(const {a,b,c,i,k,t,nx,ny,left,top} of items){
  for(let l=0;l<3;l++){
   const j=i+3*((k+l)%3);
   uv[j]=(left+.5+(l===1?nx:l===2?t*nx:0))/w;
   uv[j+1]=(top+.5+(l===2?ny:0))/height;
   uv[j+2]=i>=3*m.fineLocks?.89:.99;
  }
  for(let row=0;row<=ny;row++)for(let col=0;col<=nx;col++){
   const v=row/ny,u=col/nx-v*t;
   const coord=j=>a[j]+u*(b[j]-a[j])+v*(c[j]-a[j]);
   sample(coord(0),coord(1),coord(2),pixels,4*((top+row)*w+left+col));
  }
 }
 for(const d of draws){
  if(d===head||d.obj.m.swatch!=='face')continue;
  const coords=Float64Array.from(d.obj.m.panelUV);
  for(let j=1;j<coords.length;j+=3)coords[j]*=h/height;
  d.obj.m={...d.obj.m,panelUV:coords};
 }
 surface.h=height;surface.pixels=pixels;
 m.panelUV=uv;
}

// Rotate the short side of the part back towards the temple, tapering
// the movement to zero on either side and above the brow.
function fringeFit(head){
 const m=head.obj.m,base=3*(m.e.findLastIndex(v=>v!==-10)+1);
 const lock={...head,obj:{m:{p:m.p.slice(base),n:m.n.slice(base)}}};
 transformSurface([lock],(x,y,z,out)=>{
  const dx=x+5,dz=z,angle=Math.atan2(dx,dz);
  const strand=smooth(-.09,-.28,angle)*smooth(-1.2,-.54,angle)*smooth(1697,1630,y)*smooth(1570,1615,y);
  const a=angle-.21*strand;
  const r=Math.hypot(dx,dz)-2.4*strand;
  out[0]=r*Math.sin(a)-5;
  out[1]=y+strand*6;
  out[2]=r*Math.cos(a);
 });
 m.p.set(lock.obj.m.p,base);m.n.set(lock.obj.m.n,base);
}

function calibrate(head,original,cameras,source){
 const m=head.obj.m,base=3*(m.e.findLastIndex(v=>v!==-10)+1);
 const grid=solveFit([head],original,cameras,source,{
   volume:crown,steps:8,stiffness:.013,allAngles:true,band:[1504,1750],
   viewWeights:{'face-1':12,'face-2':14,'face-3':9,'face-4':5,'face-5':12,'face-6':14,
     'rear-1':1.45,'rear-2':1.45,'body-1':2,'body-2':2,'body-3':1,'body-4':2,'body-5':1,'body-6':2},
   hull:{'face-1':2,'face-3':2,'face-2':2,'face-6':2,'face-4':.6,'face-5':1,'rear-1':.05,'rear-2':.06}
 });
 const move=crown.displacement(crown.readGrid(grid));
 // Thin folds on the short side of the part need less displacement
 // than the fuller locks. Ease both position and normal together.
 transformSurface([head],(x,y,z,out)=>{
  move(x,y,z,out);
  const t=1-.70*smooth(1660,1699,y)*smooth(-15,-43,x)*smooth(95,52,Math.abs(z));
  out[0]=mix(x,out[0],t);
  out[1]=mix(y,out[1],t);
  out[2]=mix(z,out[2],t);
 });
 // Restore the protected face including the lip, jaw and ear fits.
 head.obj.m.p.set(m.p.subarray(0,base));head.obj.m.n.set(m.n.subarray(0,base));
}

// Even a smooth field can turn a very thin triangle inside out when
// sampled at its three corners. Reject that fit before writing images.
export function verifyLocks(before,after,start){
 const normal=(p,i,q)=>{
  const ux=p[i+3]-p[i],uy=p[i+4]-p[i+1],uz=p[i+5]-p[i+2];
  const vx=p[i+6]-p[i],vy=p[i+7]-p[i+1],vz=p[i+8]-p[i+2];
  q[0]=uy*vz-uz*vy;q[1]=uz*vx-ux*vz;q[2]=ux*vy-uy*vx;
 };
 const a=[],b=[];
 for(let i=start;i<before.length;i+=9){
  normal(before,i,a);normal(after,i,b);
  if(!(a[0]*b[0]+a[1]*b[1]+a[2]*b[2]>0))throw Error('Reversed hair triangle at '+i/9);
 }
}

// Expose the material pass separately for topology and sampling tests.
export function dressFringe(draws,head,surface,face,cameras,fit){
 const m=head.obj.m,start=m.e.findLastIndex(v=>v!==-10)+1;
 if(!draws.includes(head)||!head.key.includes('arrival head rook')||
    !head.scale.every(s=>s===.836)||!head.pos.every((v,i)=>v===[-.005,1.484,.016][i])||
    !start||start%3||start>=m.e.length||m.e.length%3||
    m.p.length!==3*m.e.length||m.panelUV?.length!==m.p.length||
    surface.w!==2048||surface.h<2048||surface.pixels.length!==4*surface.w*surface.h||
    face.w!==1536||face.h!==1024||face.pixels.length!==4*face.w*face.h||
    cameras.length!==6||cameras.some((v,i)=>v[0]!==[0,35,90,180,-90,-35][i]))
  throw Error('Expected settled Rook and six registered portraits');
 const before=m.p.slice();
 fringeFit(head);
 if(fit)calibrate(head,fit.original,fit.setup,fit.source);
 verifyLocks(before,head.obj.m.p,start*3);
 dye(head,surface,face,cameras,draws);
}

// Share the exact material lookup with the offline construction viewer.
// The six calibrated charts are fixed, independent of the active camera.
export function fibreSource(){
 return `const makeFibres=(()=>{
 const clamp=${clamp},mix=${mix},fringe=${JSON.stringify(fringe)},temples=${JSON.stringify(temples)};
 ${smooth}
 ${boundary}
 return ${fibres};
 })();`;
}
