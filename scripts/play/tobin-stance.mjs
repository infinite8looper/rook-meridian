// Body fit under Tobin's rolled sleeves, apron, belt and boots.
// Geometry stays in the 1743 mm fit. The portrait cameras never move.
import {tobinSkin} from './tobin-skin.mjs';
import {refineSkin} from './cast-subdivide.mjs';

const {abs,sign,exp,hypot}=Math;
const clip=v=>Math.max(0,Math.min(1,v));
const mix=(a,b,t)=>a+(b-a)*t;
const ramp=(v,a,b)=>{const t=clip((v-a)/(b-a));return t*t*(3-2*t)};
const bell=x=>exp(-x*x);

export function standingTobinViews(views){
 // The second cell is off centre. The left oblique shows less of
 // the far hand. Keep both side views normal to the apron seam.
 const turns=[[0,232],[36,242],[90,194],[180,170],[-90,138],[-31,120],[135.5,270],[-138.5,270]];
 for(const [i,[yaw,center]] of turns.entries()){
  const v=views[i<6?'body-'+(i+1):'rear-'+(i-5)];
  const a=Math.PI*yaw/180;
  // The rear face is about 20 pixels high relative to the boots.
  // A modest vertical registration keeps the shoes close to the ground.
  const scale=i<6?v.scale:v.scale*1.009;
  const level=i<6?v.level:(1341-v.height/2)/scale;
  Object.assign(v,{center,scale,level,sin:Math.sin(a),cos:Math.cos(a),
   camera:[yaw,center,level/1000,v.height/scale/1000,0]});
 }
}

function upper([x,y,z]){
 const a=abs(x),s=sign(x),left=s<0;
 // The near side of each rolled cuff sits over the elbow. The
 // shoulder slope leaves a narrow gap for the crossed apron straps.
 const cuff=bell((y-1100)/102)*ramp(y,890,1030),arm=bell((y-1265)/160)*ramp(y,890,1030);
 const wrist=ramp(y,1050,875),cap=ramp(y,1250,1390);
 const center=245-60*ramp(y,1100,1410);
 const u=a-center;
 const dx=-(left?9:3)*wrist-3.5*cuff-7*arm-10*cap-.1*u*arm;
 const dy=-34*ramp(y,1350,1430)-3.7*wrist;
 const dz=-13*arm-3*cap;
 return [x+s*dx,y+dy,z+dz];
}

function trunk([x,y,z]){
 const a=abs(x);
 const shoulder=ramp(a,49,168)*ramp(y,1340,1425);
 const chest=bell((y-1265)/155);
 const waist=bell((y-1010)/187);
 const back=ramp(z,115,-55);
 const dx=-.035*x*chest;
 const dz=-25*chest-19*waist-6*back*chest;
 return [x+dx,y-29*shoulder,z+dz];
}

function lower([x,y,z]){
 const calf=bell((y-370)/144);
 const hip=ramp(y,550,892);
 const boot=ramp(y,270,110);
 const s=sign(x),a=abs(x),center=s>0?122:130;
 // The sides of the boot are nearly parallel in front. The toes
 // separate on the rear sheet, leaving a narrower heel track.
 // Rotate around the ankle, without stretching either forefoot.
 const ankle=(s>0?-58:-72);
 const angle=boot*(s>0?.156:.179);
 const offset=a-center;
 const u=offset*Math.cos(angle)+(z-ankle)*Math.sin(angle);
 const v=(z-ankle)*Math.cos(angle)-offset*Math.sin(angle);
 const fit=[s*(center+u-.12*offset*calf-1.8*calf-(s>0?0:6)-2*boot),
  y+6*ramp(y,118,54),ankle+v-6+14.3*calf+8*boot];
 const core=trunk([x,y,z]);
 return fit.map((v,i)=>mix(v,core[i],hip));
}

const names=['thumb','index','middle','ring','pinky'];
const add=(a,b)=>a.map((v,k)=>v+b[k]);
const sub=(a,b)=>a.map((v,k)=>v-b[k]);
const dot=(a,b)=>a.reduce((v,x,k)=>v+x*b[k],0);

// Work along each phalanx. Preserve its original length when rotating
// toward a measured point. The base remains anchored to the palm.
function fingerFit(data,weights){
 const shifts=[],digits={};
 for(const [id,chain] of Object.entries(data.body.digits)){
  const [side,name]=id.split('-'),first=4*names.indexOf(name)+1;
  const s=side==='right'?1:-1;
  const raw=chain.map((p,k)=>sub(data.joints[side+'-hand-'+(first+k)].xyz,p));
  const target=chain.map((p,k)=>{
   if(name==='thumb')return add(p,[s*[0,-14,-19,-20][k],0,[0,5,7,8][k]]);
   const pad=name==='index'?1.9:name==='pinky'?-1.95:0;
   return p.map((v,j)=>v+.59*(raw[k][j]-raw[0][j])+(j===2?pad*Math.min(k,1):0));
  });
  const adjusted=[chain[0]];
  for(let k=1;k<4;k++){
   const original=sub(chain[k],chain[k-1]),ray=sub(target[k],target[k-1]);
   adjusted.push(add(adjusted[k-1],ray.map(x=>x*hypot(...original)/hypot(...ray))));
  }
  digits[id]=adjusted.map(upper);
  const offset=adjusted.map((q,k)=>sub(q,chain[k]));
  for(let k=0;k<3;k++){
   const axis=sub(chain[k+1],chain[k]);
   for(const [i,w] of weights[name+'_0'+(k+1)+'_'+side[0]]){
    if(!w||i>=data.body.vertices.length)continue;
    const t=clip(dot(sub(data.body.vertices[i],chain[k]),axis)/dot(axis,axis));
    const shift=shifts[i]??=[0,0,0];
    for(let c=0;c<3;c++)shift[c]+=w*mix(offset[k][c],offset[k+1][c],t);
   }
  }
 }
 return {shifts,digits};
}

export function tobinStance(data,weights){
 if(data.meta.role!=='tobin'||data.meta.revision!==1)throw Error('Expected Tobin 01');
 const [skin,...eyes]=tobinSkin(data);
 const {shifts,digits}=fingerFit(data,weights);
 const arms=new Float64Array(skin.vertices.length);
 for(const side of ['r','l'])for(const part of ['upperarm','lowerarm','hand']){
  for(const [i,w] of weights[part+'_'+side])if(i<data.body.vertices.length)arms[i]+=w;
 }
 const vertices=skin.vertices.map((p,i)=>{
  const [x,y]=p;
  if(y>=1480)return p;
  if(y<965&&skin.areas[i].endsWith('arm'))return upper(shifts[i]?add(p,shifts[i]):p);
  if(y<902)return lower(p);
  const weight=y>1415?ramp(abs(x),110,169):clip(arms[i]);
  const limb=upper(p),core=trunk(p);
  const strength=Math.max(ramp(y,1445,1345),ramp(abs(x),65,134))*ramp(y,1480,1458);
  return p.map((v,k)=>mix(v,mix(core[k],limb[k],weight),strength));
 });
 for(const [id,j] of Object.entries(data.joints)){
  const [side,part,n]=id.split('-');
  if(side==='face')continue;
  if(part==='hand'&&+n>0)j.rest=digits[side+'-'+names[Math.floor((n-1)/4)]][(n-1)%4];
  else j.rest=['wrist','hand','shoulder','elbow'].includes(part)?upper(j.xyz):lower(j.xyz);
 }
 standingTobinViews(data.views);
 const body={...skin,vertices,digits};
 webbing(body);
 const fitted=refineSkin(body,([,y])=>y<1415?.79*ramp(y,1415,1360):null);
 return [fitted,...eyes];
}

// A shallow fold in the donor lies inside each armpit, and another
// at the thumb web. Only relax the narrow patch around the fold.
function webbing(body){
 const {vertices:points,triangles}=body;
 const active=new Map();
 for(const [i,[x,y,z]] of points.entries()){
  const a=abs(x);
  const shoulder=bell((a-139)/9)*bell((y-1297)/12)*bell((z+75)/28);
  const palm=bell((a-220)/10)*bell((y-787)/14)*bell((z-71)/13);
  const weight=Math.max(shoulder,palm);
  if(weight>.015)active.set(i,{weight,ring:new Set()});
 }
 for(const face of triangles)for(const i of face){
  const row=active.get(i);
  if(row)for(const j of face)if(i!==j)row.ring.add(j);
 }
 for(let n=0;n<9;n++){
  const prev=points.slice();
  for(const [i,{weight,ring}] of active){
   const q=[0,0,0];
   for(const j of ring)for(let k=0;k<3;k++)q[k]+=prev[j][k]/ring.size;
   points[i]=prev[i].map((v,k)=>mix(v,q[k],.81*weight));
  }
 }
}
