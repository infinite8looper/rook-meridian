// Volumetric hair bed and independent locks in the fitted Kez frame.
// Elevation along the temple falls towards each sideburn, rises over
// the exposed ear and falls again behind it towards the irregular nape.
import {depthField,radialField,strand} from './cast-strands.mjs';
import {patternRow} from './cast-pattern.mjs';
import {roundPart} from './kez-skin.mjs';

const O=[-.93,1622,12],R=[80,98,96],half=Math.PI/2,tau=2*Math.PI;
const line=[
 [-Math.PI,-1.05],[-2.62,-1.045],[-2.29,-.93],[-2.02,-.72],[-1.86,-.14],
 [-1.58,-.055],[-1.36,-.18],[-1.16,-.37],[-1.01,-.13],[-.94,.22],
 [-.74,.49],[-.44,.62],[-.2,.535],[0,.55],[.27,.47],[.54,.45],
 [.79,.39],[.91,.22],[1.04,-.20],[1.16,-.38],[1.36,-.19],
 [1.56,-.044],[1.86,-.1],[2.05,-.74],[2.32,-.94],[2.81,-1.056],[Math.PI,-1.05]
];
const edge=u=>patternRow(line,Math.atan2(Math.sin(u),Math.cos(u)))[0];
const ray=(u,v)=>[Math.sin(u)*Math.cos(v),Math.sin(v),Math.cos(u)*Math.cos(v)];
const point=(d,r)=>d.map((n,i)=>O[i]+n*R[i]*r);
const clamp=x=>Math.max(0,Math.min(1,x));

export function kezHair(skin){
 const skull=radialField(skin,O,R),front=depthField(skin);
 const result=[];
 let seed=10673823;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const offset=()=>random()-.5;
 function surface(u,v,base=false){
  const d=ray(u,v),r=skull(d);
  const height=.054+.31*d[0]**2+.116*Math.abs(d[2])+.085*clamp(-v*1.9);
  const roll=.034*Math.sin(19*d[0]+9*d[2])*Math.cos(22*d[1]+6*d[0])+.024*Math.cos(36*d[2]+13*d[0]);
  const f=clamp((v-edge(u))/.28);
  return point(d,r+(base?-.024:-.035+(height+roll+.035)*Math.sqrt(f)));
 }
 const cols=192,rows=66,vertices=[],triangles=[];
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  const u=tau*j/cols-Math.PI,v=edge(u)+(half-edge(u))*i/rows;
  vertices.push(surface(u,v));
  const a=i*cols+j,b=i*cols+(j+1)%cols;
  if(i)triangles.push([a-cols,b-cols,a],[a,b-cols,b]);
  if(i===rows-1)triangles.push([a,b,cols*rows]);
 }
 vertices.push(surface(0,half));
// Round sharp folds over both ear returns without moving the seated edge.
 for(let k=0;k<3;k++){
  const src=vertices.slice();
  for(let i=1;i<rows-1;i++)for(let j=0;j<cols;j++){
   const n=i*cols+j;
   const around=[i*cols+(j+1)%cols,i*cols+(j+cols-1)%cols,n+cols,n-cols];
   vertices[n]=src[n].map((x,a)=>(x*3+around.reduce((s,l)=>s+src[l][a],0))/7);
  }
 }
 const mass=roundPart({name:'Kez dark curls',layer:'hair',kind:'hair',control:'bed',vertices,triangles});
 result.push(mass);
 function add(control,path,size,tone){
  if(control==='curls'){
   for(let j=0;j<3;j++){
    const src=path.slice();
    for(let i=1;i+1<path.length;i++)path[i]=src[i].map((x,a)=>(2*x+src[i-1][a]+src[i+1][a])/4);
   }
   for(let i=1;i<path.length;i++){
    const d=path[i].map((x,j)=>x-path[i-1][j]);
    if(Math.hypot(...d)>10)path.splice(i,0,path[i-1].map((x,j)=>x+d[j]/2));
   }
  }
  const part=strand('Kez '+control+' '+result.length,'hair',path,size,tone);
  result.push(roundPart({...part,control}));
 }
 // Each group follows a common curved path over the skull. Vary the
 // phase, width and number of turns across groups and give individual
 // strands a little slack near the end. Place every root inside skin.
 for(let g=0;g<404;g++){
  const u=tau*random()-Math.PI,low=edge(u);
  const v=Math.asin(Math.sin(low)+(1-Math.sin(low))*random());
  const r=.063+.091*random(),phase=tau*random(),cycles=(.55+random()*.95)*(random()<.5?-1:1);
  const sweep=.21*offset(),fall=.035+.18*random();
  const n=5+Math.floor(random()*5);
  for(let k=0;k<n;k++){
   const start=phase+.32*offset(),a=u+.062*offset(),b=v+.071*offset();
   const radius=r*(1+.27*offset()),out=.009+.05*random()+(k===n-1?.056:0);
   const path=[surface(a,b,true)],steps=25;
   for(let j=1;j<=steps;j++){
    const t=j/steps,q=start+tau*cycles*t,f=clamp(t*5),span=radius*f;
    const x=a+(sweep*t+span*Math.cos(q))/Math.max(.29,Math.cos(b));
    const y=b-fall*t+span*Math.sin(q);
    const h=Math.max(edge(x)+.056,y);
    const axis=ray(x,h),p=surface(x,h);
    const lift=out*f*(.7+.3*Math.sin(q+.3))-.024*(1-f);
    const target=p.map((w,i)=>w+R[i]*axis[i]*lift);
    // The last partial loop can continue below the dense hairline.
    target[1]-=(h-y)*56;
    const t0=clamp(j/4);
    path.push(target.map((w,i)=>path[0][i]*(1-t0)+w*t0));
   }
   add('curls',path,.20+.40*random(),.64+random()*.87);
  }
 }
 // Distinct loops hanging over the brow in the front portrait. Trace
 // their horizontal and vertical positions in the local 512 px cell.
 const bangs=[
  [[259,75],[268,94],[283,106],[292,118],[291,134],[283,143],[274,141],[272,135],[280,128]],
  [[244,75],[252,94],[264,109],[269,123],[265,136],[252,141],[244,135],[248,125],[256,122]],
  [[208,80],[209,104],[217,115],[207,127],[194,128],[190,116],[195,112]],
  [[318,57],[315,80],[307,104],[295,115],[278,116],[271,108],[276,100]],
  [[355,70],[373,96],[385,123],[391,143],[387,153],[379,150]]
 ];
 for(const guide of bangs)for(let n=0;n<17;n++){
  const dx=offset()*7,dy=offset()*8,dz=random()*3;
  const points=guide.map(([u,v],i)=>[i,(281-u+dx)/1.52,1608.6+(193.6-v+dy)/1.52]);
  const path=Array.from({length:33},(_,i)=>{
   const t=i/32,[x,y]=patternRow(points,t*(points.length-1));
   return [x,y,front(x,y)+(i?.9+dz+Math.sin(5*t)*1.1:-2)];
  });
  add('curls',path,.14+.34*random(),.77+.58*random());
 }
 for(const sign of [1,-1]){
  // Fan from below the nostrils. Short centre, heavy taper toward the
  // outer corners. Fan length, tilt and spacing follow the front painting.
  for(let i=0;i<540;i++){
   const t=random(),s=random(),x0=-.93+sign*(-1.6+25.3*t);
   const y0=1563-10*t*t-9*s+5*offset(),len=13+1.7*t+8*random()-5*s;
   const path=[];
   for(let j=0;j<=10;j++){
    const u=j/10,x=x0+sign*(.1+9*t+2*s+offset()*.55)*Math.sin(u*1.9),y=y0-u*len;
    const depth=front(x,y);
    const z=front(x0,y0);
    const target=Number.isFinite(depth)?depth:z-5;
    path.push([x,y,j?Math.max(target+1,z-10*t*u)+Math.sin(u*2.2)*(3.5+2*s)-1.9:z-1]);
   }
   add('moustache',path,.18+.31*random(),.59+.72*random());
  }
  for(let i=0;i<54;i++){
   const t=random(),x0=-.93+sign*8*t,y0=1528+offset()*3;
   const path=Array.from({length:6},(_,j)=>{
    const u=j/5,x=x0+sign*t*3*u,y=y0-u*(8-5*t+offset()*4);
    return [x,y,front(x,y)+(j?.5:-.7)];
   });
   add('moustache',path,.072+.11*random(),1.24+.38*random());
  }
  for(let i=0;i<215;i++){
   const t=random(),x0=-.93+sign*(9+39*t),y0=1617+4*Math.sin(t*3.6)+offset()*5;
   const path=Array.from({length:7},(_,j)=>{
    const u=j/6,x=x0+sign*(5+4*t)*u,y=y0+4*Math.sin(u*2)-4*t*u;
    return [x,y,front(x,y)+(j?1.15*Math.sin(u*2.4):-.7)];
   });
   add('brows',path,.18+.32*random(),.51+.66*random());
  }
 }
 // Short broken curls along each temple and the edge of the nape.
 for(const sign of [-1,1])for(let j=0;j<47;j++){
  const start=sign*(1.08+random()*.31+(j>30?.93:0));
  const v0=edge(start)+.13+.14*random(),phase=random()*tau;
  for(let k=0;k<6;k++){
   const a=start+.047*offset(),b=v0+.044*offset();
   const path=[surface(a,b,true)];
   const radius=.038+random()*.032;
   for(let i=1;i<=18;i++){
    const f=i/18,t=phase+tau*f;
    const u=a+radius*Math.sin(t)+sign*.11*f;
    const v=b-.28*f+radius*Math.cos(t);
    const h=Math.max(v,edge(u)+.08);
    const p=surface(u,h);
    p[1]-=(h-v)*82;
    const w=clamp(i/5);
    path.push(p.map((x,r)=>path[0][r]*(1-w)+x*w));
   }
   add('curls',path,.15+.22*random(),.77+.58*random());
  }
 }
 // Feather the whole transition, including the short return behind
 // each ear. The hairline is kept independent of the skin material.
 for(let g=0;g<300;g++){
  const u0=tau*random()-Math.PI,span=.026+.05*random();
  const pitch=.045+.10*random(),tilt=.24*offset();
  const phase=tau*random();
  for(let k=0;k<4;k++){
   const u=u0+.046*offset(),v=edge(u)+.13+.09*random(),a=span+.018*offset();
   const path=[surface(u,v,true)];
   for(let j=1;j<=15;j++){
    const f=j/15,theta=phase+5.4*f;
    const q=u+tilt*f+a*Math.cos(theta),h=Math.max(-1.055,v+(.015-pitch+edge(u)-v)*f+a*Math.sin(theta));
    const d=ray(q,Math.max(h,Math.min(edge(q),-.92)));
    const b=Math.max(edge(q),h);
    const depth=skull(d)+.021+.043*Math.sin(Math.PI*f);
    const p=point(d,depth);
    const target=surface(q,b);
    const strength=clamp((h-edge(q))/.11);
    path.push(p.map((x,i)=>x+strength*(target[i]-x)));
   }
   add('curls',path,.144+.32*random(),.83+.52*random());
  }
 }
 return result;
}
