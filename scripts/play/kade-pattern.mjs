import {refineSkin} from './kade-skin.mjs';
// Nami Kade. Measurements in the tailor's 1743 mm working space.
// Each station is [height, half breadth, back, front, lateral centre].
// Keep the inside form, shell, and projecting fittings independently selectable.
import {grid,cord} from './tailor-coat.mjs';
import {drape,soften} from './tailor-layers.mjs';
import {portrait} from './kade-portrait.mjs';
import {serviceTrousers} from './kade-trousers.mjs';
import {equipment} from './kade-equipment.mjs';

const {sin,cos,PI,abs}=Math, tau=2*PI;
const clamp=t=>Math.min(1,Math.max(0,t));
const mix=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x));
const exp=t=>Math.exp(-t*t);
function section(rows,h){
 const i=rows.findIndex(r=>r[0]<=h);
 if(i<=0)return rows[i<0?rows.length-1:0];
 const a=rows[i-1],b=rows[i];
 return mix(a,b,(h-a[0])/(b[0]-a[0]));
}
const tunic=[
 [1482,66,-57,50],[1465,112,-73,57],[1446,146,-95,61],[1405,162,-105,66],
 [1360,157,-109,85],[1320,150,-103,105],[1280,148,-100,118],
 [1240,138,-94,116],[1200,124,-84,107],[1140,114,-72,103],[1100,121,-72,105],
 [1060,132,-79,110],[1020,143,-87,113],[978,151,-99,115],[954,154,-106,114]
];
const arm=[
 [1454,6,-45,-21,139],[1444,32,-68,4,150],[1418,43,-85,25,155],
 [1382,51,-91,32,166],[1330,50,-91,31,176],[1250,48,-86,28,183],
 [1190,45,-75,31,191],[1140,43,-69,35,199],[1110,45,-66,39,204],
 [1050,46,-51,53,210],[1000,39,-39,59,216],[948,36,-19,66,219],
 [911,33,-8,69,222],[880,31,1,67,223]
];
const leg=[
 [936,82,-98,95,76],[858,94,-106,102,83],[808,95,-104,101,87],
 [771,94,-96,95,92],[714,80,-91,91,102],[647,72,-88,80,109],
 [600,67,-85,76,112],[538,60,-83,69,117],[498,60,-91,58,122],
 [457,62,-107,47,124],[393,65,-121,24,129],[322,61,-120,14,133],
 [263,53,-110,8,136],[230,46,-103,6,137],[193,36,-92,0,137]
];
const shoe=[
 [233,43,-105,4,137],[215,42,-104,1,137],[182,37,-99,3,137],
 [139,38,-96,13,138],[104,40,-97,42,139],[80,44,-101,60,142],
 [64,46,-103,81,145],[53,49,-106,107,147],[40,52,-109,132,148],
 [27,54,-111,146,148],[14,53,-111,146,148],[0,52,-109,145,148]
];

// Swing the forearm out a little about the elbow so the fingertips
// clear the loaded pockets. The two hands have different resting curls.
function forearm([x,y,z]){
 const s=Math.sign(x),a=(s<0?.039:.009)*clamp((1160-y)/74);
 const u=abs(x)-204,v=y-1110;
 return [s*(204+u*cos(a)-v*sin(a)),1110+u*sin(a)+v*cos(a),z];
}

// Reconcile the measured shoulder slope, wrist spacing and heel positions
// before cutting clothes. Use the same continuous map on hand landmarks.
function fit([x,y,z],area){
 const a=abs(x),s=Math.sign(x),armWeight=area.endsWith('arm')?clamp((1480-y)/117+.18):0;
 const f=clamp((1535-y)/110),g=clamp((y-850)/100);
 const dy=clamp((a-48)/68)*exp((y-1481)/113)*35;
 const legWeight=area.endsWith('leg')?clamp((910-y)/160):0;
 // Carry the anterior neck forward to the clavicle. The donor
 // tapers away too early and the collar hides it in three-quarter
 // views. Keep this on the body before fitting the tunic over it.
 const throat=exp((y-1466)/34)*clamp((64-a)/17)*clamp((z+21)/54);
 const tendon=exp((a-24-(y-1464)*.39)/10);
 const trunk=[x*(1-.093*f*g)+1.4*s*throat*clamp(a/18),y-dy,throat*(11.2+2.4*tendon)+z*(1-.12*f*g)-f*(13+18*exp((y-1130)/150))*g];
 if(armWeight){
  const [,,,,centre]=section(arm,y-dy);
  const shift=section([[1490,5],[1400,12],[1250,15],[1080,18],[880,13],[756,10]],y)[1];
  const hand=clamp((931-y)/56);
  return mix(trunk,forearm([s*(centre+(a-shift-centre)*(.84+.22*hand)+hand*5.3),y-dy-4*hand,z*(.86+.14*hand)-7*(1-hand)]),armWeight);
 }
 return mix(trunk,[x*.94+s*4*exp((y-674)/146),y,z*.94-5],legWeight);
}

export function buildKade(data){
 if(data.role!=='kade')throw Error('Only fit the Nami Kade reference set');
 const {body,joints,views}=data;
 views['body-1'].center=views['body-1'].camera[1]=244;
 // The midpoint between the rear ear studs is offset from the sheet centre.
 if(views['face-4'])views['face-4'].center=views['face-4'].camera[1]=270;
 body.vertices=body.vertices.map((p,i)=>fit(p,body.areas[i]));
 for(const [k,j] of Object.entries(joints)){
  const area=/wrist|hand|elbow|shoulder/.test(k)?'arm':/ankle|hip|knee/.test(k)?'leg':'core';
  j.rest=fit(j.rest||j.xyz,area);
 }
 for(const [k,row] of Object.entries(body.digits))body.digits[k]=row.map(p=>fit(p,'arm'));
 body.layer='base';body.name='Kade head and hands';
 const parts=[body,...portrait(data)];
 function add(m,finish){m.finish=finish;parts.push(m);return m}
 function seam(name,layer,style,path,r=.96,n=48){
  return add(cord(name,'thread',layer,Array.from({length:n+1},(_,i)=>path(i/n)),r),style);
 }
 function panel(name,layer,style,path,w=32,h=14,flip=false){
  return add(grid(name,'cloth',layer,w,h,path,flip),style);
 }
 // Weld the meridian before measuring body clearance. Return a continuous
 // sampler on the finished garment for welts, bindings and removable gear.
 function shell(name,layer,style,rows,s=1,wrinkle=()=>0,n=64,publish=true){
  const top=rows[0][0],bottom=rows.at(-1)[0],count=Math.ceil((top-bottom)/5);
  const m={name,kind:'cloth',layer,segments:n,vertices:[],triangles:[]};
  const isBoot=style==='boot';
  for(let j=0;j<=count;j++){
   const y=top+(bottom-top)*j/count,[,r,b,f,x=0]=section(rows,y);
   const power=t=>Math.sign(t)*Math.pow(abs(t),isBoot?.64:.91);
   for(let i=0;i<n;i++){
    const a=tau*i/n,t=wrinkle(y,a,s),toe=isBoot?clamp((96-y)/66):0;
    const h=power(sin(a));
    const p=[s*x+power(cos(a))*(r+t+toe*3)+s*toe*h*7,y,(b+f)/2+h*((f-b)/2+t)];
    m.vertices.push(rows===arm?forearm(p):p);
    const k=j*n+i,l=j*n+(i+1)%n;
    if(j)m.triangles.push([k-n,l-n,l],[k-n,l,k]);
   }
  }
  drape(m,{name},body,isBoot?3.8:name==='Outer jacket'?8:5);
  soften(m);if(publish)add(m,style);
  return (a,y,d=0)=>{
   const col=((a/tau)%1+1)%1*n,row=clamp((top-y)/(top-bottom))*count;
   const i=Math.floor(col),j=Math.min(count-1,Math.floor(row));
   const at=k=>mix(m.vertices[k*n+i%n],m.vertices[k*n+(i+1)%n],col-i);
   const p=mix(at(j),at(j+1),row-j);
   return [p[0]+d*cos(a),y,p[2]+d*sin(a)];
  };
 }
 const coat=shell('Outer jacket','jacket','twill',tunic,1,(y,a)=>
  (2.4*sin(y*.112+3*sin(3*a)) +1.7*sin(y*.195-4*a))*exp((y-1100)/94)+
  3*exp((y-1270)/90)*sin(a)**4*(1-2*exp(cos(a)*6)),96);
 // Recess the throat above the slider. Both ends of the front
 // opening follow the dark inner collar down to the same fastening.
 const front=parts.find(m=>m.name==='Outer jacket');
 for(const p of front.vertices)if(p[2]>0&&p[1]>1390){
  const limit=1384+abs(p[0])*1.28;
  if(p[1]>limit){
   const t=clamp((p[1]-limit)/32);
   p[2]-=t*(p[1]-limit)*1.08;
  }
 }
 const calves={};
 for(const s of [1,-1]){
  const side=s>0?'Right':'Left';
  calves[s]=shell(side+' trouser leg','trousers','denim',leg,s,(y,a)=>
   4*s*cos(a)*exp((y-674)/146)+(1.32+4*exp((y-421)/154)+2.4*exp((y-276)/62)+1.4*exp((y-562)/51))*(sin(y*.116+s*2+3*cos(a))+.66*sin(y*.205+4*sin(3*a))),64,false);
 }
 const {mesh,legs}=serviceTrousers({section,calves,seam,panel});
 parts.push(mesh);
 const tools={seam,panel,coat,mix,clamp,section};
 for(const s of [1,-1]){
  const side=s>0?'Right':'Left';
  const sleeve=shell(side+' sleeve','jacket','twill',arm,s,(y,a)=>
   (1.4+3.4*exp((y-1093)/105))*(sin(y*.135+s*2+3*cos(a))+.6*sin(y*.24+5*sin(2*a))));
  const pants=legs[s];
  const boot=shell(side+' boot','boots','boot',shoe,s,(y,a)=>exp((y-130)/46)*1.7*sin(y*.28+4*cos(a)));
  equipment({...tools,s,side,sleeve,pants,boot,wrist:forearm([223*s,883,34])});
 }
 // Keep coverage under the removable garments without dyeing any skin.
 // Partition by anatomy once. At the boundary both pieces use the same
 // positions, including when a fitting correction moves the whole form.
 const liner=[],bare=[],rim=new Map();
 const distances=body.vertices.map(([x,y,z],i)=>body.areas[i].endsWith('arm')?
  920-y:y-1454-.009*x*x+.31*z+14*clamp((z-25)/18));
 for(const tri of body.triangles){
  const skin=[],cloth=[];
  for(let j=0;j<3;j++){
   const i=tri[j],k=tri[(j+1)%3],a=distances[i],b=distances[k];
   (a>0?skin:cloth).push(i);
   if((a>0)===(b>0))continue;
   const key=Math.min(i,k)+'/'+Math.max(i,k);
   if(!rim.has(key)){
    rim.set(key,body.vertices.length);
    body.vertices.push(mix(body.vertices[i],body.vertices[k],a/(a-b)));
   }
   skin.push(rim.get(key));cloth.push(rim.get(key));
  }
  for(let i=2;i<skin.length;i++)bare.push([skin[0],skin[i-1],skin[i]]);
  for(let i=2;i<cloth.length;i++)liner.push([cloth[0],cloth[i-1],cloth[i]]);
 }
 const split=triangles=>{
  const ids=[...new Set(triangles.flat())],index=new Map(ids.map((k,i)=>[k,i]));
  return {vertices:ids.map(i=>body.vertices[i]),triangles:triangles.map(t=>t.map(i=>index.get(i)))};
 };
 const base=split(bare);
 if(liner.length)add({...split(liner),name:'Opaque flight underlayer',kind:'cloth',layer:'base'},'liner');
 Object.assign(body,refineSkin(base));
 return parts.map(({areas,...m})=>({...m,layer:m.layer||'base',vertices:m.vertices.map(p=>p.map(x=>{
  if(!Number.isFinite(x))throw Error('Invalid '+m.name+' vertex');
  return +x.toFixed(3);
 }))}));
}
