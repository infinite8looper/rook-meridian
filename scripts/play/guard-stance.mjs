import {refineSkin} from './cast-subdivide.mjs';
import {locate} from './reference-tailor.mjs';

const {abs,sign,hypot,max,min,exp,sin,cos}=Math;
const clamp=x=>min(1,max(0,x));
const step=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const g=t=>exp(-t*t);
const plus=(p,q)=>p.map((x,k)=>x+q[k]);
const minus=(p,q)=>p.map((x,k)=>x-q[k]);
const names=['thumb','index','middle','ring','pinky'];
export const guardCrown=1737.692;

// The 01 cells have different horizontal offsets. Anchor the centre
// on the zipper, helmet and heel pair. Rear cells have their own scale.
export function guardCameras(views){
 const rows=[[0,225.8,709,10],[35,202.8,709,11],[90,168,709,10],[180,184.5,708,9],
  [-90,153,709,10],[-33,149.5,709,10],[136,263,1372,28],[-137,278,1373,28]];
 for(const [i,[yaw,center,bottom,top]] of rows.entries()){
  const v=views[i<6?'body-'+(1+i):'rear-'+(i-5)],scale=(bottom-top)/guardCrown;
  const level=(bottom-v.height/2)/scale,t=yaw*Math.PI/180;
  Object.assign(v,{center,scale,level,sin:sin(t),cos:cos(t),camera:[yaw,center,level/1000,v.height/scale/1000,0]});
 }
}

function arm([x,y,z]){
 const s=sign(x),hand=step(1128,942,y),elbow=g((y-1110)/128),shoulder=step(1141,1360,y);
 return [x-s*((s>0?13:9)*hand+10*elbow+2*shoulder),y+4*hand-32*shoulder,
  z+hand*(s>0?18:24)+elbow*8-shoulder*3];
}
function leg([x,y,z]){
 const s=sign(x),ankle=step(326,137,y),calf=g((y-405)/141),foot=step(170,74,y);
 const a=abs(x)-165,c=z+58,turn=.129*foot;
 return [x+s*(a*cos(turn)+c*sin(turn)-a-5.5*ankle-5.1*calf-10.6*g((y-744)/165)*step(92,166,abs(x))),
  y+foot*(8.4+2.2*step(35,-88,z)),z+c*cos(turn)-a*sin(turn)-c+9.2*ankle+12.5*calf];
}

function grip(body,weights){
 const digits={},offsets=[];
 for(const [id,old]of Object.entries(body.digits)){
  const [side,name]=id.split('-'),s=side==='right'?1:-1,k=names.indexOf(name),path=[old[0]];
  // The thumb inclines toward the thigh above the other four fingers.
  // Preserve each actual bone length while fanning the knuckles in depth.
  for(let j=0;j<3;j++){
   const u=minus(old[j+1],old[j]),length=hypot(...u);
   const target=k===0?[[-1.15*s,-.86,.62],[-.43*s,-1,.23],[-.08*s,-1,-.024]][j]:
    [u[0]*(j?.86:.88),u[1],u[2]*.72+(2.6-k)*(j?.79:3.3)];
   const next=plus(path[j],target.map(q=>q*length/hypot(...target)));
   path.push(next);
   const a=minus(path[j],old[j]),b=minus(next,old[j+1]);
   for(const [i,w]of weights[name+'_0'+(j+1)+'_'+side[0]]){
    const p=body.vertices[i];if(!p||w<=0)continue;
    const t=clamp(u.reduce((sum,c,axis)=>sum+c*(p[axis]-old[j][axis]),0)/length**2);
    const d=offsets[i]??=[0,0,0];
    for(let h=0;h<3;h++)d[h]+=w*(a[h]+(b[h]-a[h])*t);
   }
  }
  const v=minus(path[2],path[3]);
  const move=plus(minus(arm(old[0]),old[0]),v.map(u=>1.86*u/hypot(...v)));
  digits[id]=path.map(p=>plus(p,move));
 }
 return {digits,offsets};
}

export function guardStance(data,weights,skin,marks){
 if(data.role!=='guard'||data.meta.revision!==1)throw Error('Expected guard 01');
 const {digits,offsets}=grip(data.body,weights),blend=new Float64Array(data.body.vertices.length);
 for(const s of ['l','r'])for(const label of ['hand','upperarm','lowerarm'])
  for(const [i,w]of weights[label+'_'+s])if(i<blend.length)blend[i]+=w;
 const vertices=skin.vertices.map((p,i)=>{
  const [x,y,z]=p,a=abs(x);
  if(y>=1515||y>=1460&&a<=55)return p;
  if(y<960&&skin.areas[i].endsWith('arm'))return arm(offsets[i]?plus(p,offsets[i]):p);
  if(y<932)return leg(p);
  const chest=g((y-1264)/179),waist=g((y-1047)/119);
  const trunk=[x+sign(x)*step(37,130,a)*(2.6*chest+8.27*waist),y-43*step(50,144,a)*step(1281,1443,y),z+4.8*chest-4.7*waist];
  const outer=arm(p),w=blend[i]??step(112,181,a);
  // Lower only the outer clavicle and sleeve cap where the portrait
  // cut had locked the shoulder line above the painted harness.
  const slope=41*step(55,111,a)*step(239,186,a)*step(1286,1398,y)*step(1515,1480,y);
  const outside=step(55,87,a)*step(1515,1482,y);
  const pull=step(1460,1393,y);
  return trunk.map((v,k)=>p[k]+pull*(v+(outer[k]-v)*w-p[k])-(k===1?slope*(1-.54*pull)+outside*12.6*step(1212,1384,y):0));
 });
 guardCameras(data.views);
 for(const [id,j]of Object.entries(data.joints)){
  const [side,part,k]=id.split('-');
  if(side==='face')continue;
  if(part==='hand'&&+k>0)j.rest=digits[side+'-'+names[Math.floor((k-1)/4)]][(k-1)%4];
  else if(part!=='hand'){
   const observations=Object.fromEntries(Object.entries(marks).filter(([,row])=>row[id]).map(([v,row])=>[v,row[id]]));
   const all=locate(data.views,id,observations).xyz;
   const body=locate(data.views,id,observations,new Set(['rear-1','rear-2'])).xyz;
   j.rest=all.map((x,k)=>.65*x+.35*body[k]);
  }
 }
 for(const s of ['left','right'])data.joints[s+'-hand-0'].rest=data.joints[s+'-wrist'].rest;
 return refineSkin({...skin,vertices,digits},([,y])=>y<1410?.66*step(1410,1360,y):null);
}
