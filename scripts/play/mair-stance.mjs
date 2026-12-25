import {refineSkin} from './cast-subdivide.mjs';

const {abs,max,min,sign,exp,hypot}=Math;
const sub=(p,q)=>p.map((x,i)=>x-q[i]);
const plus=(p,q)=>p.map((x,i)=>x+q[i]);
const dot=(p,q)=>p.reduce((s,x,i)=>s+x*q[i],0);
const bell=t=>exp(-t*t);
const fade=(a,b,t)=>{const u=max(0,min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
const names=['thumb','index','middle','ring','pinky'];

// Use the exposed throat and wrist midpoints as lateral datums.
// The rear paintings have different ground lines from the front row.
export function standingMair(views){
 const table=[
  [0,232.5,715,11],[43,181,716,11],[90,147,716,11],[180,168,714,9],
  [-90,174,716,11],[-33,170,716,10],[141,255,1384,22],[-144,278,1384,23]
 ];
 for(const [i,[angle,center,sole,crown]] of table.entries()){
  const v=views[i<6?'body-'+(1+i):'rear-'+(i-5)];
  const scale=(sole-crown)/1743,level=(sole-v.height/2)/scale,r=angle*Math.PI/180;
  Object.assign(v,{scale,level,center,sin:Math.sin(r),cos:Math.cos(r),camera:[angle,center,level/1000,v.height/scale/1000,0]});
 }
}

function forearm([x,y,z]){
 const s=sign(x),w=fade(1120,892,y),high=fade(1160,1390,y),elbow=bell((y-1097)/106);
 return [x-s*((s>0?1:3)*w-3*elbow+high*6),
  y+w*(s>0?-3:-6)+7*high,z+(s>0?5:13)*elbow+(s>0?-1:7)*w+6*high];
}

function leg([x,y,z]){
 const foot=fade(385,158,y),knee=bell((y-469)/139);
 const calf=bell((y-375)/147),s=sign(x);
 const pivot=119+20*foot;
 return [x+s*(4*knee+1*foot-6*foot*fade(-68,108,z))-.1*calf*(x-s*pivot),y+foot*12,
  z+24*foot+19*knee+6*calf-.095*calf*(z+26)];
}

// Rotate each ray into a relaxed fan, preserving the exact fitted
// phalanx lengths. The painted thumb falls medial to the forefinger.
// Use the measured body-1 offsets, not the occluded rear thumb tips.
function fingers(data,weights){
 const delta=[],digits={};
 for(const [id,points] of Object.entries(data.body.digits)){
  const [side,finger]=id.split('-'),s=side==='right'?1:-1;
  const rays=[points[0]],thumb=finger==='thumb';
  for(let i=0;i<3;i++){
   const axis=sub(points[i+1],points[i]),len=hypot(...axis);
   const dir=thumb?[[-.76*s,-.79,.56],[-.36*s,-.93,.32],[-.16*s,-1,.04]][i]:
    [axis[0]*.85,axis[1],axis[2]*(finger==='index'?.6:.77)];
   const end=plus(rays[i],dir.map(t=>t*len/hypot(...dir)));
   rays.push(end);
   const a=sub(rays[i],points[i]),b=sub(end,points[i+1]);
   for(const [j,w] of weights[finger+'_0'+(i+1)+'_'+side[0]]){
    if(!data.body.vertices[j]||w<=0)continue;
    const t=min(1,max(0,dot(sub(data.body.vertices[j],points[i]),axis)/(len*len)));
    const d=delta[j]??=[0,0,0];
    for(let k=0;k<3;k++)d[k]+=w*(a[k]+t*(b[k]-a[k]));
   }
  }
  // The 01 terminal observations sit on the outer pads. Seat the
  // whole marker chain just inside each finger, preserving all three
  // measured lengths and the bend chosen above for the actual mesh.
  const inset={index:1.1,middle:2.35,ring:1.3}[finger]??0;
  const distal=sub(rays[2],rays[3]);
  const shift=distal.map(t=>inset*t/hypot(...distal));
  // A small tail of the elbow correction reaches the thumb. Apply
  // its base displacement rigidly to avoid changing thumb lengths.
  const translation=plus(shift,sub(forearm(rays[0]),rays[0]));
  digits[id]=rays.map(p=>plus(p,translation));
 }
 return {digits,delta};
}

function relax(mesh){
 const active=new Map();
 for(const [i,[x,y,z]] of mesh.vertices.entries()){
  const toes=bell((y-34)/18)*bell((z-89)/27);
  const web=bell((abs(x)-253)/16)*bell((y-800)/34)*bell((z-(x>0?72:53))/21);
  const pit=bell((abs(x)-148)/11)*bell((y-1300)/19)*bell((z+34)/23);
  const weight=max(toes,web,pit);
  if(weight>.008)active.set(i,{weight,adj:new Set()});
 }
 for(const t of mesh.triangles)for(const i of t)if(active.has(i))
  for(const j of t)if(i!==j)active.get(i).adj.add(j);
 for(let n=0;n<9;n++){
  const prev=mesh.vertices.slice();
  for(const [i,{weight,adj}] of active){
   const p=prev[i];
   mesh.vertices[i]=p.map((v,k)=>{
    let diff=0;
    for(const j of adj)diff+=prev[j][k]-v;
    return v+.67*weight*diff/adj.size;
   });
  }
 }
}

export function mairStance(data,weights,skin){
 if(data.role!=='mair'||data.meta.revision!==1)throw Error('Expected Mair Bell');
 const {digits,delta}=fingers(data,weights);
 const arm=new Float64Array(data.body.vertices.length);
 for(const s of ['l','r'])for(const k of ['upperarm','lowerarm','hand'])
  for(const [i,w] of weights[k+'_'+s])if(i<arm.length)arm[i]+=w;
 const vertices=skin.vertices.map((p,i)=>{
  const [x,y,z]=p;
  if(y>=1460)return p;
  if(y<970&&skin.areas[i].endsWith('arm')){
   const q=forearm(delta[i]?plus(p,delta[i]):p);
   // The two exposed wrist widths cover 22–23 native pixels.
   q[0]+=.15*bell((y-891)/34)*(x-sign(x)*270);
   return q;
  }
  if(y<903)return leg(p);
  const s=sign(x),a=abs(x);
  const w=arm[i]??fade(108,164,a);
  const sleeve=forearm(p);
  // Leave room at the outside of the shoulder for two fabric layers.
  sleeve[0]-=s*fade(167,222,a)*11.5*bell((y-1325)/126);
  const shoulder=fade(74,176,a)*fade(1260,1427,y);
  const ribs=bell((y-1200)/145)*fade(27,129,a);
  const core=[x+4*s*ribs,y,z-6*bell((y-1020)/130)*fade(18,98,z)];
  return core.map((v,k)=>p[k]+fade(1458,1398,y)*(v+(sleeve[k]-v)*w-p[k]-(k===1?47*shoulder:0)));
 });
 for(const [id,j] of Object.entries(data.joints)){
  const [side,part,n]=id.split('-');
  if(side==='face')continue;
  if(part==='hand'&&+n>0)j.rest=digits[side+'-'+names[Math.floor((n-1)/4)]][(n-1)%4];
  else j.rest=(['wrist','hand','elbow','shoulder'].includes(part)?forearm:leg)(j.xyz);
 }
 for(const side of ['left','right']){
  const w=data.joints[side+'-wrist'],p=data.joints[side+'-hand-0'];
  w.rest=p.rest=w.rest.map((v,k)=>.35*v+.65*p.rest[k]);
 }
 standingMair(data.views);
 const mesh={...skin,vertices,digits};
 relax(mesh);
 return refineSkin(mesh,([,y])=>y<1410?.65*fade(1410,1360,y):null);
}
