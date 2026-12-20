import {grid,cord} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {panelEdges,trimPanel} from './cast-pattern.mjs';
import {watchShell,cuff,hem,collar,sleeveAxis,bell as g,ease as s} from './port-watch-shirt.mjs';
import {watchHarness} from './port-watch-shirt-rig.mjs';
const layer='coat';
const samples=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
function radial(x,y,z,r,cx=0,cz=0){
 const t=r/Math.hypot(x-cx,z-cz);
 return [x+t*(x-cx),y,z+t*(z-cz)];
}
function jacketTools(parts,shell){
 const depth=depthField(shell);
 const face=(x,y,e)=>[x,y,depth(x,y)+e];
 function line(name,kind,n,path,r){
  const m=cord(name,kind,layer,samples(n,path),r);
  for(let i=1;i<6;i++)m.triangles.push([0,i+1,i],[7*n,7*n+i,7*n+i+1]);
  parts.push(m);
 }
 // Fold the four free edges into the support to cover grazing angles.
 function plate(name,kind,w,h,at,flip=false){
  parts.push(grid(name,kind,layer,w,h,(u,v)=>at(u,v,1),flip));
  for(const t of [0,1]){
   parts.push(grid(name+' end '+t,'welt',layer,h,1,(v,d)=>at(t,v,d),!!t===flip));
   parts.push(grid(name+' turn '+t,'welt',layer,w,1,(u,d)=>at(u,t,d),!!t!==flip));
  }
 }
 function badge(name,p,r,dir){
  const [a,b,c]=p,[u,v]=dir;
  const at=(t,R,z)=>[a+r*v*R*Math.cos(t)+z*u,b+r*R*Math.sin(t),c-r*u*R*Math.cos(t)+z*v];
  const geometry=(tag,kind,q,inner,outer,back,front)=>{
   const m=grid(name+' '+tag,kind,layer,28,q,(t,h)=>at(t*2*Math.PI,inner+h*(outer-inner),back+(front-back)*h),outer>inner);
   const ring=i=>Math.floor(i/29)*28+(i%29)%28;
   m.triangles=m.triangles.map(t=>t.map(ring));
   m.vertices=m.vertices.filter((_,i)=>i%29!==28);
   parts.push(m);
  };
  geometry('base','patina',1,.97,1,-2.16,.58);
  geometry('lip','metal',3,1,.71,.58,1.43);
  geometry('face','snap',4,.71,.004,1.43,1.86);
  line(name+' centre','patina',2,t=>at(0,.01,1.35+t*.71),.13*r);
 }
 function applique(name,kind,where,lift){
  const m=trimPanel(shell,where);
  const rings=panelEdges(m);
  const raised=m.vertices.map(p=>lift(...p));
  parts.push({name,kind,layer,vertices:raised,triangles:m.triangles});
  for(const [i,ring] of rings.entries()){
   const vertices=[],triangles=[];
   for(const [j,p] of ring.entries()){
    const a=2*j,b=(a+2)%(ring.length*2);
    vertices.push(p,lift(...p));triangles.push([a,b,b+1],[a,b+1,a+1]);
   }
   parts.push({name:name+' fold '+i,kind:'welt',layer,vertices,triangles});
  }
 }
 return {face,line,plate,badge,applique};
}

function pads({applique}){
 const level=(x,y,z)=>collar(x,z)-y;
 applique('Raised storm collar','collar',(x,y,z)=>Math.min(y-1416,37-level(x,y,z),Math.abs(x)-11+93*s((33-z)/26)),
  (x,y,z)=>{
   const r=3.3+.81*g((level(x,y,z)-3)/3)+1.24*g((level(x,y,z)-19)/6);
   const p=radial(x,y,z,r);
   p[1]+=.64*r;return p;
  });
 applique('Hem tape','waist',(x,y,z)=>Math.min(184-Math.abs(x),hem(x,z)+34-y),
  (x,y,z)=>radial(x,y,z,2.65,0,9));
 for(const side of [1,-1]){
  const label=side>0?'Right ':'Left ';
  const lift=(x,y,z,r)=>{
   const [cx,cz]=sleeveAxis(y,side);
   return radial(x,y,z,r,cx*side,cz);
  };
  const sweep=(x,y,z)=>{
   const [cx,cz]=sleeveAxis(y,side);
   return Math.atan2(z-cz,side*x-cx);
  };
  applique(label+'shirt cuff','cuff',(x,y,z)=>Math.min(side*x-190,49-y+cuff(x,z)),
   (x,y,z)=>lift(x,y,z,3.19+.95*g((y-cuff(x,z)-44)/3)));
  applique(label+'elbow reinforcement','guard',(x,y,z)=>{
   const t=(sweep(x,y,z)+.86)/1.04;
   return 66*(1-t*t-((y-1094+6*t)/92)**2);
  },(x,y,z)=>lift(x,y,z,2.07));
  // Two rectangular velcro pads sewn to the raised arm patch.
  const patch=(x,y,z)=>sweep(x,y,z)-.073;
  applique(label+'sleeve carrier','carrier',(x,y,z)=>{
   const t=patch(x,y,z);return Math.min(61*(.97-Math.abs(t)),y-1196-3.1*t,1370-y-6.2*t);
  },(x,y,z)=>lift(x,y,z,2.45));
  for(const [i,lo,hi,half] of [[0,1209,1293,.553],[1,1311,1365,.62]]){
   applique(label+'loop patch '+i,'loop',(x,y,z)=>{
    const t=patch(x,y,z);return Math.min(56*(half-Math.abs(t)),y-lo-3.1*t,hi-y-3.05*t);
   },(x,y,z)=>lift(x,y,z,4.72));
  }
  applique(label+'shoulder cap','yoke',(x,y,z)=>{
   const a=side*x;return Math.min(a-99,208-a,y-1422+.47*(a-129),z+117,86-z,level(x,y,z)-19);
  },(x,y,z)=>[x+side*1.15,y+2.59,z+1.75*Math.tanh(.065*z)]);
 }
}
function zip({face,plate,line,badge},shell){
 plate('Zipper facing','tape',18,178,(u,v,h)=>face(32*u-16,979+461*v,2.8*h-.49));
 for(const side of [-1,1]){
  const label=side>0?'Right ':'Left ';
  line(label+'zip piping','welt',162,t=>face(14.77*side,980+457*t,3.33),1.07);
  line(label+'zip thread','seam',152,t=>face(18.19*side,984+453*t,1.52),.75);
  for(let i=0;i<88;i++){
   const y=985+4.88*i+1.22*side;
   line(label+'tooth '+i,'teeth',3,u=>face(side*(4.72*u-.35),y+.96*u,3.81),1.37);
  }
  const flank=depthField({vertices:shell.vertices.map(([x,y,z])=>[z,y,side*x]),triangles:shell.triangles});
  for(const [i,z] of [22,53].entries()){
   const y=cuff(side*233,z)+23;
   const slope=(flank(z-2,y)-flank(z+2,y))/4,n=1/Math.hypot(1,slope);
   badge(label+'cuff snap '+i,[side*(flank(z,y)+n*5.05),y,z+n*slope*5.05],6.18,[side*n,n*slope]);
  }
 }
 plate('Sweater neck','inner',16,12,(u,v,h)=>face((u-.5)*(24-6*v),1427+14*v,3.11*h-.13));
 plate('Zip stop','metal',7,6,(u,v,h)=>face((u-.5)*10.3,981+10*v,h*5.8));
 plate('Slider','metal',10,8,(u,v,h)=>face((u-.5)*(16-v*5),1408+25*v,h*8.25));
 for(const side of [1,-1])line('Pull loop','metal',11,u=>face(side*5.1,1399+20*u,14-6.3*u),1.73);
 line('Pull foot','metal',12,u=>face(5.1*Math.cos(u*Math.PI),1399-5.1*Math.sin(u*Math.PI),14),1.73);
}
export function watchJacket(skin){
 const shell=watchShell(skin),parts=[shell],tools=jacketTools(parts,shell);
 pads(tools);
 zip(tools,shell);
 watchHarness(parts,shell,tools);
 for(const m of parts){
  if(!m.vertices.length)throw Error('Empty '+m.name);
  for(const p of m.vertices)for(let k=0;k<3;k++){
   if(!Number.isFinite(p[k]))throw Error('Outside '+m.name+' '+p);
   p[k]=+p[k].toFixed(4);
  }
 }
 for(const m of parts.slice())if(!['teeth','seam','antenna'].includes(m.kind))
  parts.push({...m,name:m.name+' lining',kind:'lining',triangles:m.triangles.map(([a,b,c])=>[b,a,c])});
 return parts;
}
