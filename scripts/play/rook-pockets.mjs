// Lengthen the centre seam between the two thigh sections without
// moving either hip. Keep the derivative along the rise positive.
export function finishRise(draw){
 const {pos,scale,basis,obj:{m}}=draw;
 if(!draw.key.includes('trouser seat')||scale.some(x=>x!==1)||basis.some((v,i)=>v[i]!==1))throw Error('Expected a standing trouser panel');
 const p=m.p.slice(),n=m.n.slice();
 for(let i=0;i<p.length;i+=3){
  const x=(pos[0]+p[i])*1000,y=(pos[1]+p[i+1])*1000,z=(pos[2]+p[i+2])*1000;
  if(Math.abs(x)>=78||Math.abs(z)>=76||y<=645||y>=904)continue;
  const h=inseam(x,y,z);
  const dx=(inseam(x+.01,y,z)-h)*100,dy=(inseam(x,y+.01,z)-h)*100,dz=(inseam(x,y,z+.01)-h)*100;
  if(!(dy>.37))throw Error('Folded trouser rise');
  p[i+1]=h*.001-pos[1];
  n[i+1]/=dy;n[i]-=dx*n[i+1];n[i+2]-=dz*n[i+1];
  const length=Math.hypot(n[i],n[i+1],n[i+2])||1;
  for(let j=0;j<3;j++)n[i+j]/=length;
 }
 draw.obj.m={...m,p,n};
}
// Extend the narrow centre seam while keeping the front crease
// and side outlines untouched.
function ease(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
function inseam(x,y,z){
 const weight=ease(645,785,y)*ease(904,825,y)*ease(78,0,Math.abs(x))*ease(76,16,Math.abs(z));
 return y-58*weight;
}

// Cut rear pockets on the finished seat. The old patches follow a fixed
// number of angular slices as two leg sections join into a single waist.
// Cut in millimetres and find the actual depth on each triangle instead.
export function trouserPockets(draw){
 const {pos,basis,scale}=draw,m={...draw.obj.m};
 if(!draw.key.includes('trouser seat')||scale.some(x=>x!==1)||basis.some((v,i)=>v[i]!==1))throw Error('Expected a standing trouser panel');
 // Ease the cloth over the seat. Keep a short centre seam below the
 // waistband and let the panel divide progressively above the thigh.
 const ease=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t)};
 const shape=(x,y,z)=>{
  const t=ease(735,838,y)*ease(978,924,y)*ease(-24,-77,z)*ease(180,128,Math.abs(x));
  const mid=7*Math.exp(-((x/10)**2))+9*Math.exp(-((x/28)**2))*ease(871,800,y);
  const cut=-124+.0025*x*x+.00084*(y-874)**2+mid;
  return z+.94*t*Math.min(0,cut-z);
 };
 function trim(x,y,z){
  const side=Math.sign(x),u=Math.abs(x),back=ease(565,250,y);
  const inner=ease(6,36,u)*ease(113,65,u);
  const bias=ease(9,44,z+back*43-8);
  const thigh=ease(514,620,y)*ease(780,693,y);
  const calf=ease(107,185,y)*ease(508,408,y);
  const outside=ease(141,171,x)*ease(18,43,Math.abs(z+back*49-6));
  return x+side*(9*thigh*inner*bias+calf*(2.5*bias*inner-6*outside));
 }
 const p=Float64Array.from(m.p),n=Float64Array.from(m.n);
 for(let i=0;i<p.length;i+=3){
  const x=p[i]*1000,y=(p[i+1]+pos[1])*1000,z=p[i+2]*1000;
  if(y<787){
   const q=trim(x,y,z),a=trim(x+.01,y,z)-q,b=trim(x,y+.01,z)-q,c=trim(x,y,z+.01)-q;
   const nx=.01*n[i],ny=a*n[i+1]-b*n[i],nz=a*n[i+2]-c*n[i];
   const length=Math.hypot(nx,ny,nz)||1;
   n.set([nx/length,ny/length,nz/length],i);
   p[i]=q/1000;
  }
  if(y<735||y>978||z>=-24)continue;
  const q=shape(x,y,z),a=shape(x+.01,y,z)-q,b=shape(x,y+.01,z)-q,c=shape(x,y,z+.01)-q;
  const nx=c*n[i]-a*n[i+2],ny=c*n[i+1]-b*n[i+2],nz=.01*n[i+2];
  const length=Math.hypot(nx,ny,nz)||1;
  n.set([nx/length,ny/length,nz/length],i);
  p[i+2]=q/1000;
 }
 m.p=p;m.n=n;
 const data={p:[],n:[],e:[],uv:[],panelUV:[],c:[]};
 const offsets=pos.map(n=>n*1000),bands=new Map();
 for(let i=0;i<m.p.length;i+=9){
  const j=i/3;
  if(m.e[j]!==-1||m.e[j+1]!==-1||m.e[j+2]!==-1)continue;
  for(const field of Object.keys(data)){
   const stride=field==='e'?1:field==='uv'?2:3;
   for(let k=j*stride;k<(j+3)*stride;k++)data[field].push(m[field][k]);
  }
  const point=n=>offsets.map((v,k)=>v+m.p[i+3*n+k]*1000);
  const [a,b,c]=[point(0),point(1),point(2)];
  if(Math.min(a[2],b[2],c[2])>=0)continue;
  const bottom=Math.max(760,Math.floor(Math.min(a[1],b[1],c[1])));
  const top=Math.min(956,Math.floor(Math.max(a[1],b[1],c[1])));
  const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-ex*dy;
  if(Math.abs(det)<1e-8)continue;
  for(let y=bottom;y<=top;y++){
   if(!bands.has(y))bands.set(y,[]);
   bands.get(y).push({a,b,c,dx,dy,ex,ey,det});
  }
 }
 function depth(x,y){
  let best=0;
  for(const {a,b,c,dx,dy,ex,ey,det} of bands.get(Math.floor(y))||[]){
   const s=x-a[0],t=y-a[1],u=(ey*s-ex*t)/det,v=(dx*t-dy*s)/det;
   if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)best=Math.min(best,a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]));
  }
  if(!best)throw Error('Pocket outside seat at '+x+', '+y);
  return best;
 }
 const minus=(a,b)=>a.map((x,j)=>x-b[j]);
 const unit=v=>v.map(x=>x/(Math.hypot(...v)||1));
 const cross=(a,b)=>a.map((_,k)=>a[(k+1)%3]*b[(k+2)%3]-a[(k+2)%3]*b[(k+1)%3]);
 const bump=(v,at,spread)=>Math.exp(-(((v-at)/spread)**2));
 const turn=t=>Math.sin(t*Math.PI);
 const W=48,H=56;
 for(const side of [-1,1]){
  const grid=Array.from({length:W+1},(_,i)=>Array.from({length:H+1},(_,j)=>{
   const u=i/W,v=j/H;
   // Trim the two lower corners. Turn under the top edge and leave a
   // double row of stitching at the side seams.
   const x=side*(32+118*u+4*v);
   const y=821+126*v+Math.abs(2*u-1)**8*16*(1-v)-6*u+3*turn(u)*v;
   const z=depth(x,y);
   const hem=Math.min(i,W-i,j,H-j);
   const top=bump(j,H-2,1.5);
   const roll=2.1+top*3.5+turn(u)*turn(v)*3.7+1.1*bump(hem,1,1.4);
   const seam=hem===1||hem===3||j===H-5;
   const p=[x,y,z-roll],back=[x,y,z+1.8];
   return {p,back,u,v,seam};
  }));
  for(let i=0;i<=W;i++)for(let j=0;j<=H;j++){
   const a=minus(grid[Math.min(i+1,W)][j].p,grid[Math.max(i-1,0)][j].p);
   const b=minus(grid[i][Math.min(j+1,H)].p,grid[i][Math.max(j-1,0)].p);
   grid[i][j].normal=unit(cross(b,a)).map(v=>v*side);
  }
  function push(q,reverse=false,wall){
   const p=reverse?q.back:q.p;
   data.p.push(...minus(p,offsets).map(v=>v*.001));
   data.n.push(...(wall||q.normal));
   data.c.push(.345,.376,.353);
   data.e.push(q.seam||wall?-3:-2);
   data.uv.push(.62+.0001*p[0],.08+.0001*(930-p[1]));
   const stitch=q.seam&&Math.floor(39*(q.u+q.v))%2;
   data.panelUV.push((279+76*q.u)/1086,(609+91*(1-q.v))/1448,wall?.85:stitch?.73:.99);
  }
  for(let i=0;i<W;i++)for(let j=0;j<H;j++){
   const q=[grid[i][j],grid[i][j+1],grid[i+1][j+1],grid[i+1][j]];
   for(const k of side>0?[0,1,2,0,2,3]:[0,2,1,0,3,2])push(q[k]);
   for(let k=0;k<4;k++){
    if(![i===0,j===H-1,i===W-1,j===0][k])continue;
    const a=q[k],b=q[(k+1)%4],n=unit(cross(minus(a.back,a.p),minus(b.p,a.p))).map(v=>v*side);
    const rim=[[a,false],[a,true],[b,true],[a,false],[b,true],[b,false]];
    for(const [point,back] of side>0?rim:rim.reverse())push(point,back,n);
   }
  }
 }
 draw.obj.m={...m,...Object.fromEntries(Object.entries(data).map(([k,v])=>[k,Float64Array.from(v)]))};
}
