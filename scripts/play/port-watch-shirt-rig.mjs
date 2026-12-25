import {depthField} from './cast-strands.mjs';
import {ease as s,bell as g} from './port-watch-shirt.mjs';

// Webbing direction is continuous from the rear fastening across the
// arch of each shoulder to the short tabs on the front yoke.
function braces(shell,side,label,{plate,line}){
 const back=depthField({vertices:shell.vertices.map(([x,y,z])=>[x,y,-z]),triangles:shell.triangles});
 const polar=depthField({vertices:shell.vertices.map(([x,y,z])=>
  [x,150*Math.atan2(z+16,y-1250),Math.hypot(y-1250,z+16)]),triangles:shell.triangles},
  ([,a,r])=>a>-261&&a<166&&r>65);
 function arch(x,t){
  if(t<0)return [x,1250+t,-back(x,1250+t)];
  const theta=t/168-Math.PI/2;
  const r=polar(x,theta*150);
  return [x,1250+r*Math.cos(theta),r*Math.sin(theta)-16];
 }
 function at(u,v,t=1,extra=0){
  const d=-176+540*v;
  const x=side*(99+31*s((v-.014)/.65)-14*s((v-.81)/.16)+35*(u-.5));
  const a=Math.max(0,d)/168-Math.PI/2;
  const p=arch(x,d),cy=Math.cos(a),cz=Math.sin(a);
  let offset=0;
  for(let j=1;j<=5;j++){
   const q=arch(x,d+j*4.2),r=arch(x,d-j*4.2);
   offset+=((q[2]+r[2]-2*p[2])*cz+(q[1]+r[1]-2*p[1])*cy)/11;
  }
  offset*=1-.72*s((d+34)/84);
  const rise=t*(6.15+offset+extra+2.3*s((v-.55)/.22))-.51;
  return [x,p[1]+cy*rise,p[2]+cz*rise];
 }
 plate(label+'harness strap','weave',16,172,at,side>0);
 for(const u of [.09,.91])line(label+'strap edge','thread',176,t=>at(u,t,1,.37),.57);
 for(const v of [.73,.942]){
  plate(label+'strap return','weave',21,14,(u,r,h)=>at(u*1.07-.035,v+.038*r,h,3.45),side>0);
  for(const edge of [.002,.036])line(label+'bar stitch','thread',19,u=>at(u,v+edge,1,3.59),.68);
 }
}

function belt(shell,side,label,{plate,line}){
 const edge=depthField({vertices:shell.vertices.map(([x,y,z])=>[z,y,x*side]),triangles:shell.triangles},([z,y,a])=>a>82&&a<169);
 const beltPoint=(u,v,h=1,extra=0)=>{
  const z=-89+209*u,y=1080+38*v-2.4*Math.sin(Math.PI*u);
  const x=edge(z,y);
  return [side*(x-.32+h*(5.03+extra)),y,z];
 };
 plate(label+'side cinch','weave',75,14,beltPoint,side>0);
 for(const v of [.092,.917])line(label+'cinch edge','thread',81,u=>beltPoint(u,v,1,.23),.51);
 // One folded keeper above the side band. Let the woven tail turn
 // around the transverse axle, inside the buckle frame.
 const keeper=(u,v,t)=>beltPoint(.558+.327*u,.073+.854*v,t,3.12);
 plate(label+'cinch tail','weave',24,12,keeper,side>0);
 plate(label+'buckle catch','buckle',5,11,(u,v,h)=>beltPoint(.733+.043*u,.017+.966*v,h,8.12),side>0);
 for(const u of [.635,.813]){
  line(label+'buckle roller','buckle',17,v=>beltPoint(u,-.04+1.08*v,1,7.04),4.2);
 }
 // The rear camera also resolves a second retaining loop.
 plate(label+'rear loop','weave',14,15,(u,v,h)=>beltPoint(.176+.123*u,.032+.936*v,h,3.23),side>0);
 for(const u of [.179,.294])line(label+'rear stay','buckle',15,v=>beltPoint(u,.01+.98*v,1,4.64),2.54);
 for(const v of [.022,.978])line(label+'loop return','buckle',11,u=>beltPoint(.178+.118*u,v,1,4.64),2.19);
 for(const v of [-.032,1.032])line(label+'buckle side','buckle',18,u=>beltPoint(.628+.192*u,v,1,7.04),3.45);
}

function chest({face,plate,line,badge}){
 for(const side of [1,-1]){
  const rail=(u,v,t=1)=>{
   const y=1021+359*v,a=110+30*s((y-1201)/156)+10*u;
   const z=face(side*a,y,0)[2];
   let bound=z;
   for(let i=-3;i<=3;i++)bound=Math.max(bound,face(side*a,y+i*4.8,0)[2]-.24*i*i);
   return [side*a,y,z-.34+t*(bound-z+3.4)];
  };
  const label=side<0?'Left ':'Right ';
  plate(label+'vest binding','tape',7,105,rail,side<0);
  for(const u of [.18,.83])line(label+'vest stitch','seam',121,v=>rail(u,v),.71);
 }

 for(const [k,y] of [1302,1337].entries()){
  const at=(u,v,h=1)=>face(23+116*u,y+v*(k?18:13)-3*u,h*3.38-.22);
  plate('Chest tape '+k,'weave',56,6,at);
  for(const v of [.09,.91])line('Tape stitch','thread',43,u=>at(u,v),.53);
 }
 for(const y of [1299,1322,1345]){
  plate('Radio mounting strap','weave',34,6,(u,v,h)=>face(-31-89*u,y+v*17,6.2*h-.57),true);
 }
 // The antenna and carrier sit on his left chest. The art has
 // two snaps, a short khaki pull and a rounded shield flap.
 const pack=(u,v,h=1)=>{
  const y=1238+149*v;
  const a=90+(u-.5)*(69-11*g(v/.052)-9*g((1-v)/.056));
  const z=face(-a,y,0)[2];
  const outer=152-.336*(a-90)-.221*(y-1310)-.0014*(y-1307)**2;
  return [-a,y,z-.47+h*(Math.max(z+9,outer)-z+5.75+3*Math.sin(Math.PI*u))];
 };
 plate('Radio case','pocket',28,48,pack,true);
 for(const u of [.06,.94])line('Case welt','welt',52,t=>pack(u,t),1.19);
 for(const v of [.034,.957])line('Case return','welt',29,t=>pack(t,v),1.17);
 const flap=(u,v,h=1)=>{
  const t=.514+.406*v+(.48-u)**2*.135;
  const [a,b,z]=pack(.5+(u-.5)*(.914-.196*g(v/.13)),t);
  return [a,b,z-.31+6.83*h];
 };
 plate('Radio flap','flap',33,20,flap,true);
 for(const v of [.054,.925])line('Flap stitch','seam',33,u=>flap(u,v),.77);
 for(const end of [.074,.918])badge('Radio rivet',flap(end,.4),3.14,[-.32,.95]);
 plate('Radio pull','weave',14,25,(u,v,h)=>{
  const [x,y,z]=pack(.33+.34*u,.348+.373*v+.092*(1-v)*(.5-u)**2);
  return [x,y,z-.46+h*(12+3*s((.38-v)/.26))];
 },true);
 for(const v of [.356,.702])line('Radio pull seam','thread',14,u=>{
  const [x,y,z]=pack(.34+.32*u,v);
  return [x,y,z+11.87+3*g((v-.356)/.035)];
 },.67);
 const [a,b,c]=pack(.82,.976);
 line('Short antenna','antenna',19,t=>[a-t*4.53,b-12+59*t,c-10.5-14.3*t],3.71);
 line('Antenna sleeve','buckle',9,t=>[a-1.09*t,b-9+t*17,c-10.5-t*4.03],5.42);
}
export function watchHarness(parts,shell,tools){
 for(const side of [1,-1]){
  const label=side>0?'Right ':'Left ';
  braces(shell,side,label,tools);
  belt(shell,side,label,tools);
 }
 chest(tools);
}
