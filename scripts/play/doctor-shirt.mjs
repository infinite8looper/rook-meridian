import {patternRow,trimPanel} from './cast-pattern.mjs';
import {skinSurface} from './tailor-surface.mjs';

// Doctor-01. Horizontal workwear tangents in the standing 05 frame.
// Front and rear openings measure 348–354 units across the hem. Both
// profile paintings include pockets, so allow for flap depth separately.
// Columns are height, half width, back and front.
const waist=[
 [896,178,-124,122],[928,176,-120,124],[987,163,-112,125],
 [1050,150,-94,124],[1110,133,-88,123],[1160,133,-97,121],
 [1210,148,-107,121],[1260,151,-113,120],[1320,154,-115,105],
 [1370,158,-110,72],[1410,150,-99,48],[1430,128,-92,41],
 [1450,86,-82,41],[1470,62,-76,44],[1490,61,-73,53],[1516,60,-70,55]
];
// The turned cuff spans rows 416–451 on the front sheet. Its outside
// seam leads up through the elbow folds into the pale shoulder tape.
// Height, inner and outer tangents, back, front. +X is her right arm.
const sleeve=[
 [820,191,255,-11,72],[855,194,252,-10,67],[910,191,253,-21,56],
 [965,182,256,-39,52],[1020,168,255,-51,49],[1080,155,249,-63,42],
 [1130,145,238,-73,39],[1190,138,224,-82,34],[1240,132,219,-87,30],
 [1300,122,209,-94,34],[1360,112,197,-99,49],[1410,98,173,-90,40],
 [1430,78,154,-83,30],[1450,52,126,-76,22],[1468,57,78,-60,12]
];
export function doctorArm(y,side){
 const [a,b,z,f]=patternRow(sleeve,y);
 return [side*(a+b)/2,y,(z+f)/2+(side-1)*4];
}

const tau=2*Math.PI;
const bell=t=>Math.exp(-t*t);
const clip=x=>Math.max(0,Math.min(1,x));
const ease=x=>clip(x)**2*(3-2*clip(x));
const merge=(a,b,r)=>Math.min(a,b)-Math.max(0,r-Math.abs(a-b))**2/(4*r);
const directions=Array.from({length:48},(_,i)=>[Math.cos(i*tau/48),Math.sin(i*tau/48)]);

// Intersect each triangle with the sample rows. Outward support from
// every cut edge constrains the cloth between cardinal tangents too.
function sections(body){
 const rows=new Map();
 for(const tri of body.triangles){
  const pts=tri.map(i=>body.vertices[i]);
  for(let j=0;j<3;j++){
   let p=pts[j],q=pts[(j+1)%3];
   if(p[1]>q[1])[p,q]=[q,p];
   for(let y=Math.ceil(Math.max(813,p[1])/4)*4;y<=Math.min(1496,q[1]);y+=4){
    const t=(y-p[1])/(q[1]-p[1]||1),x=p[0]+(q[0]-p[0])*t,z=p[2]+(q[2]-p[2])*t;
    const area=body.areas[tri[j]];
    const arm=area.endsWith('arm');
    if(!rows.has(y))rows.set(y,[[],[],[]]);
    if(!arm||y>=1376)rows.get(y)[0].push([x,z,arm?36*(1-ease((y-1376)/64)):0]);
    if(arm&&y<=1464)rows.get(y)[x>0?1:2].push([x,z,0]);
   }
  }
 }
 return rows;
}

function section(y,side,skin){
 const [a,b,c,d]=side?patternRow(sleeve,y):[0,...patternRow(waist,y)];
 const u=side?(a+b)/2:0,r=side?(b-a)/2:b;
 const v=(c+d)/2+(side<0?-8:0),s=(d-c)/2;
 const planes=directions.map(([dx,dz])=>{
  const power=side?1.95:1.78-.28*bell((y-1218)/58)*ease((dz+.1)/.5);
  const base=(Math.abs(dx*r)**power+Math.abs(dz*s)**power)**(1/power);
  let radius=base;
  for(const [x,z,falloff] of skin)radius=Math.max(radius,(side?side*x-u:x)*dx+(z-v)*dz+5-falloff);
  return radius;
 });
 return (x,z)=>{
  const X=x-u,Z=z-v;
  let value=-Infinity;
  for(let i=0;i<planes.length;i++){
   const d=X*directions[i][0]+Z*directions[i][1]-planes[i];
   if(d>value)value=d;
  }
  if(value>13)return value;
  if(side){
   const a=Math.atan2(Z,X),t=y-1070;
   // Folds turn away from the elbow and pinch in on the inner seam.
   const pull=bell((t-18)/87)*(3.1*Math.sin(.138*t+Math.sin(.07*t)+3.2*Math.sin(a)+side)+1.8*Math.cos(.22*t-2*a+side));
   return value-ease((y-914)/45)*(pull+1.25*Math.sin(4*a+.015*y+side)*bell(t/222));
  }
  const angle=Math.atan2(Z,X);
  const tuck=bell((y-1080)/84)*(.5-.5*Math.sin(angle));
  const waistFold=bell((y-1048)/78)*bell((Math.abs(x)-108)/43)*Math.sin(.091*y+.076*Math.abs(x)-.03*x);
  return value-2.1*waistFold-3.15*tuck*Math.sin(.121*y+2.25*Math.sin(3*angle)+.9*Math.cos(5*angle))-
   1.4*Math.sin(7*angle+.013*y)*bell((y-1160)/190);
 };
}

function neck(x,z){
 const front=ease((z+30)/80);
 return 1496-13*front-12*front*bell(x/16);
}
function cuff(x,z){return 851+Math.sign(x)*2+.09*(z-25)}
function hem(x,z){return 920+4*(x/180)**2-3*bell(x/52)*ease(z/70)}

export function doctorShell(body){
 const cuts=sections(body),rows=new Map();
 function field(x,y,z){
  if(!rows.has(y)){
   const slices=cuts.get(y)||[[],[],[]];
   rows.set(y,[0,1,-1].map((side,i)=>section(y,side,slices[i])));
  }
  const [core,right,left]=rows.get(y),a=Math.abs(x);
  const trunk=Math.max(core(x,z),887-y,y-1514);
  const arm=Math.max((x>0?right:left)(a,z),815-y,y-1459);
  return merge(trunk,arm,1.5+19*ease((y-1170)/130));
 }
 let shell=skinSurface([[-292,292], [800,1536],[-156,168]],4,field);
 // Ease the support ridges across adjacent rows before cutting the bindings.
 const neighbors=shell.vertices.map(()=>new Set());
 for(const face of shell.triangles)for(const i of face)for(const j of face)if(i!==j)neighbors[i].add(j);
 for(let pass=0;pass<7;pass++){
  shell.vertices=shell.vertices.map((p,i)=>{
   const t=.32+.35*ease((p[1]-1140)/130);
   const avg=[0,0,0];
   for(const j of neighbors[i])for(let k=0;k<3;k++)avg[k]+=shell.vertices[j][k];
   return p.map((x,k)=>x+t*(avg[k]/neighbors[i].size-x));
  });
 }
 shell=trimPanel(shell,(x,y,z)=>neck(x,z)-y);
 shell=trimPanel(shell,(x,y,z)=>y-(Math.abs(x)>188?cuff(x,z):hem(x,z)));
 return {...shell,name:'Service jacket',kind:'cloth',layer:'shell'};
}

// Expose the bound openings to the independently fitted trim.
export {neck,hem,cuff};
