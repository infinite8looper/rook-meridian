import {refineSkin} from './cast-subdivide.mjs';
const {min,max,sign,abs,hypot,exp}=Math;
const bell=(x,r)=>exp(-((x/r)**2));
const clamp=x=>max(0,min(1,x));
const step=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const names=['thumb','index','middle','ring','pinky'];

// Optical axes from helmet and suit midlines. The rear sheet includes
// a different ground line, wider stance and heel foreshortening.
function register(views){
 const rows=[[0,239.8,711,11],[35,234,712,11],[90,161,711,7],
  [180,183.5,710,7],[-90,150,711,8],[-36.5,132,712,11],
  [140,281,1401,25],[-141,260,1401,25]];
 for(const [i,[yaw,center,bottom,top]] of rows.entries()){
  const view=views[i<6?'body-'+(1+i):'rear-'+(i-5)];
  const scale=(bottom-top)/1718,level=(bottom-view.height/2)/scale;
  const a=yaw*Math.PI/180;
  Object.assign(view,{scale,center,level,sin:Math.sin(a),cos:Math.cos(a),camera:[yaw,center,level/1000,view.height/scale/1000,0]});
 }
}

function arm([x,y,z]){
 const s=sign(x),hand=step(1130,917,y),shoulder=step(1120,1396,y),elbow=bell(y-1120,118);
 return [x+s*((s>0?-23:-8)*hand+-1.7*elbow-12*shoulder),y+2.2*hand-19*shoulder,
  z+(s>0?6:8)*hand-1.5*elbow];
}
function leg([x,y,z]){
 const s=sign(x),shoe=step(260,108,y),ankle=step(711,173,y);
 const a=abs(x);
 return [x+s*(-11.5*step(95,160,a)*bell(y-764,108)-3*ankle-.023*shoe*(a-166)+.045*shoe*(z-20)),y+shoe*(11-1.1*bell(z-71,54)),
  z+ankle*(12+.055*(z-8)*shoe)];
}
// The thumb in the automatic fit cuts the first web and the curled
// index. Swing it across the palm, then use each finger's own bone
// lengths to open the grip. Keep the terminal points inside the pads.
function digits(data,weights){
 const delta=[],chains={};
 for(const [id,chain] of Object.entries(data.body.digits)){
  const [side,name]=id.split('-'),s=side==='right'?1:-1;
  const next=[chain[0]],thumb=name==='thumb';
  for(let j=0;j<3;j++){
   const from=chain[j],dir=chain[j+1].map((q,k)=>q-from[k]),len=hypot(...dir);
   const ray=thumb?[[-.85*s,-.78,.59],[-.55*s,-.94,.21],[-.21*s,-1,-.14]][j]:
    [dir[0]*(j===0?.85:.68),dir[1],dir[2]*(name==='index'?.62:.76)];
   next.push(ray.map((u,k)=>next[j][k]+u*len/hypot(...ray)));
   for(const [i,w] of weights[name+'_0'+(j+1)+'_'+side[0]]){
    const p=data.body.vertices[i];if(!p||w<=0)continue;
    const t=clamp(dir.reduce((a,b,k)=>a+b*(p[k]-from[k]),0)/len**2);
    const shift=delta[i]??=[0,0,0];
    for(let k=0;k<3;k++)shift[k]+=w*((1-t)*(next[j][k]-from[k])+t*(next[j+1][k]-chain[j+1][k]));
   }
  }
  // The rigid finger fit must keep its exact measured bone lengths.
  // The subsequent soft wrist blend is measured separately in the audit.
  for(let j=0;j<3;j++){
   const length=points=>hypot(...points[j].map((v,k)=>v-points[j+1][k]));
   if(abs(length(chain)-length(next))>1e-9)throw Error('Changed digit length at '+id);
  }
  const terminal=next[2].map((q,k)=>q-next[3][k]);
  const inset=({index:1.6,middle:1.9,ring:1.5,pinky:.6}[name]||0)/hypot(...terminal);
  chains[id]=next.map(p=>arm(p.map((q,k)=>q+terminal[k]*inset)));
 }
 return {delta,chains};
}
function smooth(mesh){
 const table=new Map();
 for(const [i,[x,y,z]] of mesh.vertices.entries()){
  const a=abs(x);
  const weight=max(bell(a-146,17)*bell(y-1284,34)*bell(z+28,47),
   bell(a-223,17)*bell(y-803,32)*bell(z-92,21),bell(y-37,18)*bell(z-111,29));
  if(weight>.005)table.set(i,{weight,near:new Set()});
 }
 for(const t of mesh.triangles)for(const i of t)if(table.has(i))for(const j of t)if(i!==j)table.get(i).near.add(j);
 for(let pass=0;pass<7;pass++){
  const last=mesh.vertices.slice();
  for(const [i,{near,weight}] of table)mesh.vertices[i]=last[i].map((q,k)=>{
   let d=0;
   for(const j of near)d+=last[j][k]-q;
   return q+.61*weight*d/near.size;
  });
 }
}
export function watchStance(data,weights,skin){
 if(data.role!=='port-watch')throw Error('Expected port watch');
 register(data.views);
 const {delta,chains}=digits(data,weights);
 const influence=new Float64Array(data.body.vertices.length);
 for(const s of ['l','r'])for(const id of ['upperarm','lowerarm','hand'])
  for(const [i,w] of weights[id+'_'+s])if(i<influence.length)influence[i]+=w;
 const locked=new Set();
 for(const t of skin.triangles)if(t.some(i=>{
  const [x,y]=skin.vertices[i];
  return y>=1496+min(19,max(0,abs(x)-43)*.55);
 }))for(const i of t)locked.add(i);
 const vertices=skin.vertices.map((p,i)=>{
  const [x,y,z]=p,a=abs(x);
  // Match the sloping neck cut of study 03, keeping every
  // vertex that contributes to its clipped triangles fixed.
  const protect=1494+min(19,max(0,a-43)*.55);
  if(y>=protect||locked.has(i))return p;
  if(y<960&&skin.areas[i].endsWith('arm'))return arm(delta[i]?p.map((t,k)=>t+delta[i][k]):p);
  if(y<930)return leg(p);
  const w=influence[i]??step(115,180,a),sleeve=arm(p);
  sleeve[0]+=sign(x)*9.6*bell(y-1347,82)*bell(a-150,48);
  const shoulder=step(58,162,a)*step(1190,1405,y);
  const trunk=[x+sign(x)*3*step(65,133,a)*bell(y-1134,148),y,z-6*step(37,99,z)*bell(y-1028,84)];
  return p.map((q,k)=>q+step(protect,1479,y)*(trunk[k]+w*(sleeve[k]-trunk[k])-q-(k===1?(37+18*step(1338,1442,y))*shoulder:0)));
 });
 for(const [id,j] of Object.entries(data.joints)){
  const [side,part,n]=id.split('-');
  if(side==='face')continue;
  j.rest=part==='hand'&&+n?chains[side+'-'+names[Math.floor((n-1)/4)]][(n-1)%4]:
   (['shoulder','elbow','wrist','hand'].includes(part)?arm:leg)(j.xyz);
 }
 const body={...skin,digits:chains,vertices};
 smooth(body);
 return refineSkin(body,([,y])=>y<1405?.55*step(1405,1360,y):null);
}
