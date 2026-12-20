import {depthField,radialField,strand} from './cast-strands.mjs';
import {patternRow} from './cast-pattern.mjs';

export const skull=[0,1629,15],radii=[69,99,95];
const {sin,cos,PI,abs,min,max,hypot}=Math;
const rad=PI/180;
const step=(x,a,b)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const unit=p=>p.map(x=>x/hypot(...p));
const move=(a,b,t)=>a.map((v,j)=>v+t*b[j]);
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const seed=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);

// Front widow's peak at y72. The temple sweeps below the top of the
// ear but exposes the helix. Nape and loose hairs finish below the bun.
export function medicEdge(a){
 const bound=[[0,49],[14,47],[29,49],[43,54],[55,62],[64,72],[69,76],[74,89],
  [77,94],[83,89],[89,85],[98,84],[104,92],[110,107],[119,119],[132,128],[151,139],[180,138]];
 return patternRow(bound,Math.abs(a))[0]+1.04*Math.sin(.21*a)+.63*Math.sin(.37*a+.41)+.48*Math.cos(a*.87);
}
const rise=(a,b)=>1.92+3.49*step(b,92,15)+5.34*step(b,50,21)+2.32*step(abs(a),102,149)
 +2.12*step(b,93,118)+step(b,88,52)*step(b,22,41)*1.5+sin(b*rad)*(.67*sin(.413*a+.54*b)+.87*cos(.33*b-.14*a));
function sweep(mesh,rows,columns,point,flip=false){
 const start=mesh.vertices.length;
 for(let i=0;i<=rows;i++)for(let j=0;j<columns;j++){
  const n=mesh.vertices.length,k=start+i*columns+(j+1)%columns;
  mesh.vertices.push(point(i/rows,j/columns));
  if(i){
   const a=n-columns,b=k-columns;
   mesh.triangles.push(...(flip?[[a,n,b],[b,n,k]]:[[a,b,n],[b,k,n]]));
  }
 }
}
const volume=(name,kind,control='mass')=>({name,kind,layer:'hair',control,vertices:[],triangles:[]});
export function medicGroom(head){
 const field=radialField(head,skull,radii),rand=seed(198763),all=[];
 const surface=(a,b,d)=>{
  const dir=[sin(rad*a)*sin(rad*b),cos(rad*b),cos(rad*a)*sin(rad*b)];
  const delta=dir.map((v,i)=>v*radii[i]);
  return move(skull,delta,field(dir)+d/hypot(...delta));
 };
 const cap=volume('Swept parting','scalp');
 sweep(cap,95,228,(u,v)=>{
  const a=360*v-180,limit=medicEdge(a),b=.31+u*(limit-.31);
  return surface(a,b,-.68+step(limit-b,0,6.4)*(rise(a,b)+.68));
 },true);
 cap.vertices.push(surface(0,0,rise(0,0)));
 for(let i=0;i<228;i++)cap.triangles.push([cap.vertices.length-1,i,(i+1)%228]);
 all.push(cap);
 // Strand groups rise from the forehead, sweep up from the temples and
 // end beneath the braids. The silver hairs are most obvious in profile.
 for(let i=0;i<8360;i++){
  const sign=rand()>.5?1:-1,az=rand()*180,loose=i<2880;
  const limit=medicEdge(sign*az),start=limit-(loose?rand()*10-5.88:rand()*limit*.87);
  const sweep=(13+16*rand())*(1-step(az,136,180));
  const travel=(11+rand()*15)*(1-.68*step(az,112,146)),phase=rand()*PI*2,arch=rand()*(loose?4.6:1.52);
  const path=[];
  for(let j=0;j<=11;j++){
   const t=j/11;
   const a=sign*(az+t*sweep+.8*sin(phase+7*t));
   const b=max(.1,start-travel*t+sin(11*t+phase)*.69-2.7*sin(t*PI));
   const h=rise(a,b)*step(medicEdge(a)-b,-2,4);
   const lift=step(t,0,.27)*(h+arch*sin(t*PI)+.44)+.31*sin(15*t+phase);
   path.push(surface(a,b,j?lift:-.93));
  }
  if(path.some((p,j)=>j&&hypot(...move(p,path[j-1],-1))>9.8))continue;
  if(path.some(p=>abs(p[0])>62&&p[1]<1643&&p[1]>1584&&p[2]<19&&p[2]>-22))continue;
  const grey=rand()<(loose?.029:.158);
  const lock=strand('Sweep '+i,grey?'silver':'stray',path,(loose?.068:.089)+.1*rand(),rand());
  if(lock.vertices.slice(0,3).some(p=>{
   const n=p.map((v,j)=>(v-skull[j])/radii[j]);
   return field(n)<1.001;
  }))continue;
  all.push({...lock,control:loose?'ends':'hair'});
 }

 // Shorter wisps above either ear follow the swept hairline.
 // Their roots sit inside the skin and their tips return into the cap.
 for(const side of [-1,1])for(let j=0;j<419;j++){
  const angle=side*(41+31*rand()),phase=2*PI*rand();
  const start=medicEdge(angle)+rand()*5.52-.56;
  const bend=3.2+3.19*rand(),slope=7+11.69*rand();
  const path=[];
  for(let i=0;i<=14;i++){
   const u=i/14;
   const a=angle+side*(slope*u+.71*sin(9*u+phase));
   const b=start-bend*u+.81*sin(8*u+phase)-2.24*sin(u*PI);
   const lift=.58*sin(7*u+phase)+step(u,0,.28)*(.43+step(u,0,.73)*rise(a,b));
   path.push(surface(a,b,i?lift:-.77));
  }
  if(path.some(([x,y,z])=>abs(x)>64&&y<1643&&z<19))continue;
  const m=strand('Temple '+[side,j],'stray',path,.059+.079*rand(),rand());
  if(m.vertices.slice(0,3).every(p=>field(p.map((v,j)=>(v-skull[j])/radii[j]))>1.001))
   all.push({...m,control:'ends'});
 }
 // Three bundles exchange position on a figure-eight path. Separate
 // continuous volumes and fine filaments run along the same plait.
 function plait(label,line,turns,spread,depth,radius,anchor){
  const rows=Math.ceil(turns*53),axis=Array.from({length:rows+1},(_,i)=>line(i/rows));
  for(let j=0;j<3;j++){
   const part=volume(label+' bundle '+j,'weave','hair');
   const centres=axis.map(({p,u,v,taper},i)=>{
    const theta=2*PI*(i/rows*turns+j/3);
    return move(move(p,u,spread*sin(theta)*taper),v,depth*sin(2*theta)*taper);
   });
   const sections=centres.map((p,i)=>{
    const t=unit(move(centres[min(rows,i+1)],centres[max(0,i-1)],-1));
    const u=unit(cross(axis[i].v,t)),v=cross(t,u);
    return {p,u,v,r:radius*axis[i].taper*(1+.059*sin(.233*i+2.1*j))};
   });
   function at(i,a,r){
    const q=sections[i];
    return move(move(q.p,q.u,q.r*cos(a)*r),q.v,q.r*sin(a)*r);
   }
   sweep(part,rows,14,(u,v)=>at(Math.round(u*rows),v*2*PI,1));
   part.anchor=anchor;all.push(part);
   // The bundle tips return into the cap or the bun. Close the
   // sections before attaching filaments inside each swept tube.
   for(const j of [0,rows]){
    const top=part.vertices.push(centres[j])-1;
    for(let k=0;k<14;k++){
     const a=14*j+k,b=14*j+(k+1)%14;
     part.triangles.push(j?[top,a,b]:[top,b,a]);
    }
   }
   for(let k=0;k<68;k++){
    const a=k/68*2*PI,b=rand(),path=[];
    const start=2+Math.floor(rand()*12),end=rows-Math.floor(rand()*14);
    for(let i=start;i<=end;i+=2)path.push(at(i,a+.58*sin(i*.13+b)+.041*i,i===start?.72:1.027+.087*sin(.32*i+a)));
    const thread=strand(label+' twist '+[j,k],k%13?'stray':'silver',path,.088+.096*rand(),rand());
    all.push({...thread,control:'hair',onBundle:part.name,mount:start});
   }
  }
 }
 const track=[[0,21,43],[.12,43,32],[.28,80,33],[.4,103,38],[.58,132,49],
  [.75,151,67],[.91,162,90],[1,171,105]];
 for(const s of [-1,1])plait('Side '+s,t=>{
  const [a,b]=patternRow(track,t),taper=.11+.89*step(t,0,.14);
  const v=unit([s*sin(a*rad)*sin(b*rad),cos(b*rad),cos(a*rad)*sin(b*rad)]);
  const p=surface(a*s,b,rise(a*s,b)+taper*(-2.82+6.51*step(t,.27,.6))-6*step(t,.82,1)-4*step(t,.1,0));
  const u=unit(cross(v,[0,1,-1]));
  return {p,u,v,taper};
 },2.56,7.88,4.68,6.15,'scalp');
 // The profiles put the bun between x54 and 151, and the rear face
 // gives its centre and diameter independently of the two side views.
 const core=volume('Nape knot','knot');
 sweep(core,40,69,(u,v)=>{
  const a=2*PI*v,b=(u-.5)*PI*.995;
  return [1+28.7*sin(a)*cos(b),1598+26.78*sin(b),-64.7-8.9*sin(b)+22.79*cos(a)*cos(b)];
 });
 all.push(core);
 plait('Wrapped knot',t=>{
  const theta=2*PI*(2.08*t+.032),r=24.4-20.2*t*t;
  const u=[sin(theta),cos(theta),0],v=[0,0,-1];
  const p=[1+u[0]*r,1598+u[1]*r,-61.3-7.6*u[1]-23.8*sin(t*1.7)+9.8*step(t,.91,1)];
  return {p,u,v,taper:1-.61*step(t,.82,1)};
 },3.91,6.25,3.97,6.18,'knot');
 return all;
}

// Follow each native arch to the high, tapered outer edge. Each lash
// starts at the boundary between the fitted globe and the upper lid.
export function medicLids(head,eyes){
 const skin=depthField(head),rand=seed(6589),out=[];
 for(const globe of eyes){
  const [cx,cy]=globe.center,front=depthField(globe),sign=Math.sign(cx);
  function plant(kind,points,r){
   const m=strand('Medic '+kind+' '+out.length,kind,points,r,rand());
   if(m.vertices.slice(0,3).some(([x,y,z])=>!(skin(x,y)-z>.04&&skin(x,y)-z<3.4)))return;
   out.push({...m,control:'brows'});
  }
  for(let j=0;j<465;j++){
   const t=rand();
   const arc=patternRow([[0,10,1641.1],[.21,20,1645],[.58,35,1649],[.8,45,1650.7],[1,51,1644]],t);
   const [x,y]=[sign*arc[0],arc[1]+(rand()-.45)*(6.15-3.19*t)];
   const run=1.39+rand()*4.22,lean=3.81-7.3*t,angle=rand()+.87;
   const p=[];
   for(let i=0;i<8;i++){
    const u=i/7,q=x+sign*run*u,v=y+lean*u+angle*sin(PI*u)-.81;
    p.push([q,v,skin(q,v)+(i?.13+.089*sin(u*PI):-.77)]);
   }
   if(p.every(a=>a[2]>34))plant('brow',p,.085+.133*rand());
  }
  for(let j=0;j<133;j++){
   const t=j/132,x=cx+sign*(t*26.2-12.4);
   let y=cy+8;
   while(y>cy-4&&front(x,y)<=skin(x,y))y-=.08;
   if(y<=cy-4)continue;
   y+=.29;
   const z=skin(x,y),length=2.43+rand()*4.86;
   if(z<63)continue;
   plant('lash',Array.from({length:8},(_,i)=>{
    const u=i/7;
    return [x+sign*(.13+2.14*t)*u,y-.35*sin(PI*u)+u*u*(.42+1.19*t),z-.87+length*u];
   }),.077+.061*rand());
  }
 }
 return out;
}
