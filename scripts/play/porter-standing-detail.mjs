import {project} from './reference-tailor.mjs';
import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {depthField,strand} from './cast-strands.mjs';
import {trimPanel,panelEdges} from './cast-pattern.mjs';
import {porterBell as g,porterEase as s} from './porter-head.mjs';
import {collar} from './porter-shirt.mjs';
import {crossings} from './cast-crossings.mjs';

// Store the affected source vertices alongside 08. The new collar has a
// different lower seam, so its three replaced mesh records survive intact.
function revise(m,op){
 const restore=[];
 const vertices=m.vertices.map((p,i)=>{
  const q=op(p,i);
  if(!q||q===p)return p;
  const next=q.map(v=>+v.toFixed(4));
  if(next.every((x,k)=>x===p[k]))return p;
  restore.push([i,p]);
  return next;
 });
 if(restore.length)Object.assign(m,{vertices,restore});
}
export function originalPart(m){
 const {restore,prior,...rest}=m;
 if(prior)return {...rest,...prior};
 if(restore){
  rest.vertices=rest.vertices.slice();
  for(const [i,p] of restore)rest.vertices[i]=p;
 }
 return rest;
}

function ears(head){
 const near=new Map();
 for(const [i,[x,y,z]] of head.vertices.entries()){
  if(Math.abs(x)>63&&Math.abs(z-4)<29&&Math.abs(y-1604)<39)near.set(i,new Set());
 }
 for(const t of head.triangles)for(const i of t)if(near.has(i))for(const j of t)if(i!==j)near.get(i).add(j);
 let p=head.vertices;
 for(let step=0;step<8;step++){
  const q=p.slice();
  for(const [i,neighbors] of near){
   const [x,y,z]=p[i],a=Math.abs(x);
   const strength=.61*s((a-64)/9)*s((29-Math.abs(z-4))/9)*s((39-Math.abs(y-1604))/9);
   const v=[0,0,0];
   for(const j of neighbors)for(let k=0;k<3;k++)v[k]+=p[j][k]/neighbors.size;
   q[i]=p[i].map((u,k)=>u+(v[k]-u)*strength);
  }
  p=q;
 }
 revise(head,(point,i)=>{
  if(!near.has(i))return;
  const [x,y,z]=p[i],a=Math.abs(x);
  const edge=s((a-66)/10)*s((28-Math.abs(z-4))/9)*s((38-Math.abs(y-1604))/7);
  const lower=s((a-63)/7)*s((28-Math.abs(z-4))/9)*s((39-Math.abs(y-1604))/8)*g((y-1582)/8.3);
  return [x+Math.sign(x)*(1.95*lower+edge*(1.46*g((y-1625)/7)-2.4*g((y-1636)/6))),
   y-edge*1.16*g((y-1633)/7)-2.2*lower*g((a-67)/5),z+edge*.74*g((y-1626)/16)];
 });
}

function groom(model){
 const head=model[0];
 const near=depthField(head,([,y,z])=>y>1620&&y<1661&&z>44);
 for(const m of model)if(m.name==='Brow'){
  revise(m,([x,y,z])=>{
   const a=Math.abs(x),u=(a-13)/36;
   const mid=1636.6+6.86*Math.sin(u*2.73)-3.95*s((u-.65)/.44);
   const b=mid+(y-mid)*(.87-.181*s((a-37)/13));
   return [x,b,z+near(x,b)-near(x,y)];
  });
 }
 const back=depthField({vertices:head.vertices.map(([x,y,z])=>[x,y,-z]),triangles:head.triangles},
  ([,y,z])=>y>1510&&y<1615&&z>16);
 let seed=87803;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 for(let i=0;i<440;i++){
  const a=86*(r()-.5),angle=6.28*r(),length=14+24*r(),swing=2+5*r();
  const path=[];
  for(let j=0;j<19;j++){
   const t=j/18,x=a+swing*Math.sin(t*6.7+angle)+t*4*Math.cos(angle),y=1576+5*Math.cos(.15*a)-length*t+3*Math.cos(t*7+angle);
   const z=back(x,y);
   if(!Number.isFinite(z))break;
   path.push([x,y,-z-1.4-(1-t)*16-Math.sin(t*8+angle)*1.3]);
  }
  if(path.length!==19)continue;
  const m=strand('Nape curl','hair',path,.127+.103*r(),.85+.86*r());
  m.vertices=m.vertices.map(p=>p.map(v=>+v.toFixed(3)));
  model.push({...m,addition:true,control:'ends'});
 }
}

// Face-1 has a low notch over the zip stop. Face-4 shows a continuous
// bound edge inset into the olive yoke. Follow the same opening on 05.
function rimShift(x,z){
 const front=s((z-18)/37);
 return front*(2.2-14.3*g(x/43)-16*g(x/11.5))-7.4*s((13-z)/54);
}
function tailor(model){
 const shell=model.find(m=>m.name==='Porter jacket');
 const band=trimPanel(shell,(x,y,z)=>y-collar(x,z)+40.7-Math.max(0,Math.abs(x)-49-15.5*s((-z-8)/37))**2/18);
 function lift([x,y,z]){
  const d=collar(x,z)-y,r=Math.hypot(x,z);
  const extra=2.11+.47*Math.sin(.079*x+.178*y+.051*z)+1.03*g((d-2)/2.4)-1.14*s((d-31)/8);
  return [x+x/r*extra,y+.98*s((Math.abs(x)-61)/10),z+z/r*extra];
 }
 const at=model.find(m=>m.name==='Band collar');
 const replace=(m,vertices,triangles)=>{
  m.prior={vertices:m.vertices,triangles:m.triangles};
  m.vertices=vertices;m.triangles=triangles;
 };
 replace(at,band.vertices.map(lift),band.triangles);
 for(const [i,loop] of panelEdges(band).entries()){
  const vertices=[],triangles=[];
  for(const [j,p] of loop.entries()){
   const a=2*j,b=(a+2)%(2*loop.length);
   vertices.push(p,lift(p));
   triangles.push([a,b,b+1],[a,b+1,a+1]);
  }
  replace(model.find(m=>m.name==='Band collar fold '+i),vertices,triangles);
 }
 for(const m of model)if(m.layer==='coat')revise(m,([x,y,z])=>{
  if(y<1430||Math.abs(x)>111)return;
  const top=s((y-1430)/62)*s((111-Math.abs(x))/37),front=s((z-18)/37);
  return [x,y+top*rimShift(x,z),z+top*front*4.3*g(x/28)];
 });
}
export function refineAssembly(model){
 ears(model[0]);
 groom(model);
 tailor(model);
}
export function arrangementCheck(model){
 const shell=model.filter(m=>m.layer==='coat'&&m.kind!=='lining');
 const vertices=[],triangles=[],owners=[];
 for(const [j,m] of [model[0],...shell].entries()){
  const base=vertices.length;
  for(const p of m.vertices){vertices.push(p);owners.push(j)}
  for(const t of m.triangles){
   if(!t.some(i=>m.vertices[i][1]>1415))continue;
   if(!j&&!t.some(i=>{
    const [x,y,z]=m.vertices[i];
    return y<1550||Math.abs(x)>59&&Math.abs(z)<38&&y<1650;
   }))continue;
   triangles.push(t.map(i=>i+base));
  }
 }
 const cuts={body:0,cloth:0,ears:0},owner=t=>owners[t.t[0]];
 const {count}=crossings({vertices,triangles},()=>true,(a,b)=>!owner(a)||!owner(b)||owner(a)===owner(b),(a,b)=>{
  const j=owner(a),k=owner(b);
  cuts[!j&&!k?'ears':j===k?'cloth':'body']++;
 });
 return {count,cuts};
}

// Fold shade, the two fine lines of collar topstitch and the different
// density at the head and tail of each brow are all tied to rest space.
function earMaps(sheets,views){
 const local=views['face-1'].cell;
 const helix=[[121,193],[128,188],[136,190],[144,206],[153,225],[156,269],[150,273],[143,269],[131,254],[123,232]];
 const patch=shape=>pigmentIsland(sheets.face,local,[shape],[],(r,g,b)=>r-g>12&&g-b>5&&b>25);
 return [patch(helix),patch(helix.map(([x,y])=>[512-x,y]))];
}
export function dressedDetail(meshes,pixels,ids,xyz,depth,w,h,sheets,views){
 const patches=sheets.porterEars??=earMaps(sheets,views),ink=[];
 const arch=meshes.some(m=>m.control==='brows');
 const curls=meshes.some(m=>m.control==='mass');
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],a=Math.abs(x);
  let gain=1,offset=0;
  if(m.name==='Brow'){
   const margin=s((a-35)/15)+s((24-a)/12);
   gain=1.023-.1*margin;offset=2.1+10*margin+.071*(52-a)+4.8*Math.sin(2.95*x+.97*y);
  }else if(m.kind==='skin'){
   if(arch&&a<55&&z>27&&y>1628&&y<1656){
    const t=(a-13)/36,mid=1636.4+6.86*Math.sin(t*2.73)-3.95*s((t-.65)/.44);
    const strength=s((a-10)/11)*s((53-a)/9)*s((z-27)/53);
    gain=(1-.32*strength*g((y-mid)/(2.9-1.5*Math.min(1,t))))/
     (1-.54*strength*g((y-mid)/(3.9-2.1*Math.min(1,t))));
   }else if(curls&&z<0&&y>1530&&y<1598){
    gain=1-.22*g((y-1557)/18)*s((-z-10)/27);
   }else if(y>1555&&y<1646&&a>68&&z<31){
    const rim=s((a-68)/9);
    const blend=(.54+.23*s((a-75)/6))*rim*s((z+27)/12)*s((25-z)/10)*g((y-1607)/28);
    const plane=1-.34*g((y-1609)/9)*g((z-9)/5)+.07*Math.sin(.32*y+.38*z);
    for(let c=0;c<3;c++)pixels[i*4+c]+=blend*([142,92,69][c]*plane-pixels[i*4+c]);
    const [cx,cy]=project(views['face-1'],[x,y,z]);
    const dist=pigmentAt(patches[x>0?0:1],cx-.5,cy-.5,ink);
    const front=s((z+8)/18)*rim*.71*s((5-dist)/5);
    for(let k=0;k<3;k++)pixels[i*4+k]+=front*(ink[k]-pixels[i*4+k]);
    gain=1-.064*rim+.076*rim*g((z+5)/6);
   }else continue;
  }else if(m.layer==='hair'&&m.name==='Nape curl'){
   gain=1.16;
  }else if(m.layer==='coat'){
   const k=m.kind,d=collar(x,z)+rimShift(x,z)-y;
   if(k==='band'){
    const phase=1.78*x+.93*z+.176*y;
    gain=.98-.24*g((d-.3)/1.36)-.49*g((d-39)/1.96)+.1*g((d-2)/1.2);
    gain-=.14*g((d-5)/1.23)+.13*g((d-34)/1.25);
    offset=(12*Math.cos(phase)-21)*(g((d-3.8)/.77)+g((d-35)/.88));
    offset+=8.9*Math.sin(x*.31+y*.09-z*.35)*Math.cos(.39*y-.11*x);
   }else if(k==='olive'){
    const seam=y-1397+30*(a/180)**2-(18+105*g(x/96))*s((z+36)/52);
    const side=a-174-8*g((z+32)/54)+8*g((y-1377)/17);
    const join=Math.min(Math.abs(seam-3),Math.abs(side+3));
    gain=.963-.24*g((d-42)/2.4)*s((128-a)/58)-.25*g(join/1.8);
    const diagonal=a-50- .76*(d-43);
    const trim=s((-z-24)/28)*s((d-34)/9);
    gain-=trim*(.36*g(diagonal/1.17)+.21*g((diagonal-4)/.93)+.25*g((d-64)/1.38));
    offset=4*Math.sin(.64*y+.63*x)*Math.cos(.58*x-.15*y-.46*z)
     +15*g(join/.79)*Math.cos(1.7*(x+y+z));
   }else if(k==='facing'&&y>1440)gain=.62;
   else if(k==='thread'||k==='stitch')gain=.79+.13*Math.cos(1.22*y+.25*z);
   else if(k==='drill'){
    gain=1-.17*g((d-42)/2.7)*s((95-a)/22)-.103*g((a-15)/2.4)*s(z/60);
   }else if(k==='rib'){
    offset=5*Math.sin(.58*x+.4*z+.19*y);
    gain=1-.11*g((y-1046)/3.4);
   }else continue;
  }else continue;
  for(let c=0;c<3;c++)pixels[i*4+c]=gain*pixels[i*4+c]+offset;
 }
}
export function detailSource(){
 return [rimShift,earMaps,dressedDetail].join('\n');
}
