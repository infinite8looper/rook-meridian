import {grid,cord} from './tailor-coat.mjs';
import {patternRow} from './cast-pattern.mjs';
import {radialField,depthField} from './cast-strands.mjs';
const {PI,abs,cos,sin,atan2,min,max,sqrt}=Math;
const curve=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n));
// Latitude from crown to eye shade, raised temple, ear cutout and nape.
const lip=[[0,1.02],[.37,1.045],[.67,1.13],[.83,1.205],[.92,1.32],
 [1.03,1.371],[1.32,1.382],[1.60,1.411],[1.8,1.484],[2.14,1.65],
 [2.4,1.762],[2.87,1.767],[PI,1.764]];
const edge=a=>patternRow(lip,abs(atan2(sin(a),cos(a))))[0];
const radii=[86,112,111],origin=[0,1602,16];
function capPoint(a,t,h=0){
 const r=sin(t);
 const z=cos(a)*r;
 return [(85+h)*sin(a)*r,1602+(112+h)*cos(t),16+(111+h)*z+13.2*min(0,z)**2];
}
export function watchHelmet(head){
 const parts=[];
 const put=(mesh,control='hair')=>parts.push({...mesh,control,layer:'wardrobe'});
 const line=(name,kind,points,radius,control)=>put(cord(name,kind,'wardrobe',points,radius),control);
 const surface=radialField(head,origin,radii);
 const jaw=depthField({...head,vertices:head.vertices.map(([x,y,z])=>[x,z,-y])},
  ([x,z,negY])=>z>47&&negY> -1554);
 const point=(a,b,h=0)=>{
  const p=capPoint(a,b,h);
  const dir=p.map((v,i)=>(v-origin[i])/radii[i]);
  const bump=max(1,surface(dir)+(4.4+h)/105);
  return dir.map((v,i)=>origin[i]+radii[i]*bump*v);
 };
 // Weld the azimuth seam and pole of the shell to avoid a lighting break.
 const vertices=[point(0,0)],triangles=[],segments=144;
 for(let j=1;j<=48;j++)for(let i=0;i<segments;i++){
  const a=2*PI*i/segments,k=vertices.length,l=k+1-(i===segments-1?segments:0);
  vertices.push(point(a,edge(a)*j/48));
  if(j===1)triangles.push([0,k,l]);
  else triangles.push([k-segments,k,l],[k-segments,l,l-segments]);
 }
 put({vertices,triangles,name:'Patrol shell',kind:'shell'});
 put({name:'Shell lining',kind:'rubber',vertices:vertices.map(p=>p.map((q,k)=>q-.012*(q-origin[k]))),
  triangles:triangles.map(([a,b,c])=>[c,b,a])});
 put(grid('Reinforced lower band','band',null,192,10,(u,v)=>{
  const a=u*2*PI;return point(a,edge(a)-v*.20,1.1);
 }));
 line('Rolled edge','rubber',curve(240,u=>point(2*PI*u,edge(2*PI*u))),2.35);
 line('Binding','edge',curve(240,u=>point(2*PI*u,edge(2*PI*u)-.195,1.1)),.48);
 put(grid('Return under shell','rubber',null,192,3,(u,v)=>{
  const a=u*2*PI;return point(a,edge(a)-.02*v,1.15-5*v);
 }));
 // Dark liner runs all the way back to the skull at the ear flares.
 put(grid('Inner padding','rubber',null,192,9,(u,v)=>{
  const a=2*PI*u,b=edge(a)-.026-.16*v;
  const shell=point(a,b,-2.2),d=shell.map((x,j)=>(x-origin[j])/radii[j]);
  const t=surface(d)+.012;
  return shell.map((x,j)=>x+v*(t-1)*(x-origin[j]));
 }));
 for(const s of [-1,1]){
  // A continuous chin sling. The jaw widens below the lobe and
  // narrows quickly toward the throat. Keep both edges seated as the
  // web rotates from under the chin to the side of the head.
  const sling=[
   [0,0,1499,84,0,0],[.1,18,1503,82,0,-.4],[.2,33,1512,78,.4,-1],
   [.3,48,1522,73,.8,-2.3],[.4,56,1535,66,1.7,-2.4],[.5,61,1548,60,1.7,-1.4],
   [.6,65,1562,55,1,-.4],[.7,69,1577,51,.35,0],[.8,71,1590,48,.2,0],
   [.9,74,1604,45,.45,0],[1,79,1626,41,1.8,0]];
  // A single mirrored offset clips the left cheek beneath the buckle.
  // Solve each side of the web against that side of the refined head.
  const cheek=depthField({...head,vertices:head.vertices.map(([x,y,z])=>[z,y,s*x])},p=>p[1]<1635&&p[1]>1518&&p[0]>22);
  const chin=(u,v,h=0)=>{
   const [x,y,z,dx,dy]=patternRow(sling,v);
   const k=2*u-1,theta=min(PI/2,v*3.29);
   const z0=z+8.35*k,x0=x-k*dx;
   const load=Math.max(0,1-(v/.31)**4);
   const underside=load?-jaw(x0*s,z0):0;
   const y0=y-k*dy+load*max(0,underside-2.28-y+k*dy);
   const contact=v<.326?-Infinity:cheek(z0,y0)+2.63;
   const gap=contact-(x-k*dx);
   const shift=gap<=-1?0:gap>=1?gap:.25*(1+gap)**2;
   return [s*(x-k*dx+shift+h*sin(theta)),y0-h*cos(theta),z0];
  };
  put(grid('Chin sling','web',null,14,90,(u,v)=>chin(u,v,.36*sin(PI*u)),s>0),'ends');
  put(grid('Sling reverse','rubber',null,8,78,(u,v)=>chin(u,v,-1.35),s<0),'ends');
  for(const u of [0,1]){
   line('Selvedge','hemp',curve(88,v=>chin(u,v,-.42)),.86,'ends');
   line('Thread','edge',curve(88,v=>chin(.09+.82*u,v,.24)),.19,'ends');
  }
  // Folded web directly underneath the chin.
  put(grid('Under-chin keeper','web',null,11,18,(u,v)=>chin(u,.163*v,1.62+.28*sin(PI*u)),s>0),'ends');
  for(const u of [.09,.91])line('Sling piping','rubber',curve(18,v=>chin(u,.167*v,1.66)),.65,'ends');
  for(const v of [.56,.81,.932]){
   const dh=v===.56?.044:.017;
   for(const d of [-1,1]){
    line('Buckle bar','steel',curve(12,u=>chin(u*1.21-.105,v+dh*d,1.34)),1.35,'ends');
    line('Buckle side','rubber',curve(10,u=>chin(.5+.605*d,v+dh*(2*u-1),1.34)),1.53,'ends');
   }
  }
  // Each strap follows a meridian of the dome at an almost constant
  // lateral distance. A separate welt catches light at either selvedge.
  const web=(u,v,h)=>{
   const a=-1.63+2.52*v;
   const x=s*(.329+u*.174-.044*cos(a)),r=sqrt(1-x*x);
   return point(atan2(x,r*sin(a)),Math.acos(r*cos(a)),h);
  };
  put(grid('Crown web','web',null,12,108,(u,v)=>web(u,v,1.6+.42*sin(PI*u)),s===1),'ends');
  for(const u of [0,1])line('Web selvedge','hemp',curve(105,v=>web(u,v,1.65)),.47,'ends');
  for(const v of [.041,.939]){
   for(const d of [-.004,.004])line('Keeper','steel',curve(17,u=>web(u,v+d,2.7)),.85,'ends');
  }
  // Short raised steel hinge over each temple, with two stand-offs.
  const hinge=(u,v,h)=>point(s*(1.136+.103*u),edge(1.136+.103*u)-.067-.115*v,h);
  put(grid('Temple hinge','steel',null,10,8,(u,v)=>hinge(u,v,4.7+1.2*sin(PI*u)),s<0));
  for(const u of [0,1])line('Hinge wall','rubber',curve(10,v=>hinge(u,v,4.6)),1.02);
  for(const t of [0,1]){
   line('Hinge pin','rubber',curve(12,u=>hinge(u,t,4.6)),1.95);
   line('Hinge wear','steel',curve(12,u=>hinge(u,t,6.37)),.34);
  }
  for(const angle of [.64,.964,1.19,2.17,2.61,PI]){
   if(angle===PI&&s<0)continue;
   const a=angle*s,t=edge(a)-.089;
   const boss=(u,v)=>point(a+cos(2*PI*u)*.032*v,t+sin(2*PI*u)*.028*v,1.18+1.95*(1-v*v));
   put(grid('Domed fastener','steel',null,16,5,(u,v)=>boss(u,.03+.97*v)));
   line('Washer','rubber',curve(26,u=>boss(u,1)),.58);
  }
 }
 return parts;
}
