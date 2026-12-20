import {refineSkin} from './cast-subdivide.mjs';
import {locate} from './reference-tailor.mjs';
import {fitterCut} from './fitter-skin.mjs';

const {abs,hypot,sign,min,max,exp}=Math;
const clamp=t=>min(1,max(0,t));
const fade=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const bell=t=>exp(-t*t);
const diff=(a,b)=>a.map((x,j)=>x-b[j]);
const add=(a,b)=>a.map((x,j)=>x+b[j]);
const unit=p=>p.map(x=>x/hypot(...p));
export const fitterCrown=1736.024;
const fingers=['thumb','index','middle','ring','pinky'];

// The coverall zip and heel spacing give a centre independent of the rag.
// The two rear heads turn farther than the torso. Keep a neutral neck.
export function fitterCameras(views){
 const registrations=[
  [0,222,715,8],[37,226,715,8],[90,190,716,8],[180,185,715,8],
  [-90,158,716,8],[-35,163,715,8],[139,249,1378,24],[-140,287,1378,24]
 ];
 for(const [i,[angle,center,sole,crown]] of registrations.entries()){
  const v=views[i<6?'body-'+(i+1):'rear-'+(i-5)];
  const scale=(sole-crown)/fitterCrown,level=(sole-v.height/2)/scale,r=angle*Math.PI/180;
  Object.assign(v,{scale,level,center,sin:Math.sin(r),cos:Math.cos(r),camera:[angle,center,level/1000,v.height/scale/1000,0]});
 }
}

function sleeve([x,y,z]){
 const s=sign(x),w=fade(1110,898,y),elbow=bell((y-1110)/112),upper=fade(1170,1370,y);
 return [x-s*((s>0?9:-.5)*w+13*upper+13*elbow),y-1.65*w-30*upper,
  z+w*(s>0?-.5:20.5)+elbow*(s>0?-11:3)-6*upper];
}

function legs([x,y,z]){
 const foot=fade(315,159,y),calf=bell((y-430)/151),s=sign(x);
 // The heel is well behind the calf. Splay both toe boxes from the
 // ankle. Face-on, their centres sit near columns 145 and 295.
 const turn=.208*fade(178,92,y),a=abs(x)-144,b=z+60;
 const u=a*Math.cos(turn)+b*Math.sin(turn),v=b*Math.cos(turn)-a*Math.sin(turn);
 // The outside heel lines in the rear pair are farther apart than
 // the first camera fit suggested. Carry that correction to the arch.
 const ankle=fade(64,115,y)*foot;
 const heel=foot*fade(121,0,z);
 return [x+s*(u-a-9.5*foot-4.1*calf+7*heel-.08*ankle*a),y+10.6*foot+2.9*calf+2.6*foot*fade(10,-80,z),
   z+v-b+7.4*foot+6*heel+9*calf-.09*ankle*b];
}

// Use the right profile to read the curl towards the palm, and the
// front view to separate each thumb from the web of the forefinger.
function hands(body,weights){
 const digits={},delta=[];
 for(const [id,base] of Object.entries(body.digits)){
  const [side,name]=id.split('-'),s=side==='right'?1:-1;
  const k=fingers.indexOf(name),path=[base[0]];
  for(let i=0;i<3;i++){
   const axis=diff(base[i+1],base[i]),length=hypot(...axis);
   const direction=k===0?[[-.89*s,-.89,.55],[-.41*s,-1,.39],[-.11*s,-1,.03]][i]:
    [axis[0]*.84,axis[1],axis[2]*.72+(2.35-k)*(i===0?3.48:.69)];
   const next=add(path[i],unit(direction).map(v=>v*length));
   path.push(next);
   const a=diff(path[i],base[i]),b=diff(next,base[i+1]);
   for(const [index,weight] of weights[name+'_0'+(i+1)+'_'+side[0]]){
    if(!body.vertices[index]||weight<=0)continue;
    const offset=diff(body.vertices[index],base[i]);
    const t=clamp(axis.reduce((u,x,j)=>u+x*offset[j],0)/(length*length));
    const v=delta[index]??=[0,0,0];
    for(let j=0;j<3;j++)v[j]+=weight*((1-t)*a[j]+t*b[j]);
   }
  }
  const inset=unit(diff(path[2],path[3])).map(t=>t*1.95);
  const seat=add(diff(sleeve(path[0]),path[0]),inset);
  digits[id]=path.map(p=>add(p,seat));
 }
 return {digits,delta};
}

export function fitterStance(data,weights,skin,marks){
 if(data.role!=='fitter'||data.meta.revision!==1)throw Error('Expected motor pool fitter 01');
 const {digits,delta}=hands(data.body,weights);
 const arm=new Float64Array(data.body.vertices.length);
 for(const side of ['l','r'])for(const label of ['upperarm','lowerarm','hand'])
  for(const [i,w] of weights[label+'_'+side])if(i<arm.length)arm[i]+=w;
 const vertices=skin.vertices.map((p,i)=>{
  const [x,y,z]=p;
  if(y>=fitterCut)return p;
  if(y<965&&skin.areas[i].endsWith('arm'))return sleeve(delta[i]?add(p,delta[i]):p);
  if(y<925)return legs(p);
  const a=abs(x),s=sign(x);
  const chest=bell((y-1220)/158),waist=bell((y-1040)/125);
  const trunk=[x+s*fade(50,129,a)*(4.4*chest+6*waist),y-44*fade(49,150,a)*fade(1280,1438,y),z-5*waist];
  const target=sleeve(p),w=arm[i]??fade(102,184,a);
  // In body-1 the shoulders slope from row 115 at x262 to row
  // 136 at x307. The rear yoke is a little higher on his left.
  const slope=25*fade(50,124,a)*fade(236,169,a)*fade(1305,1380,y);
  return trunk.map((v,j)=>p[j]+fade(fitterCut,1410,y)*(v+(target[j]-v)*w-p[j])-
   (j===1?slope*fade(fitterCut,1468,y):0));
 });
 // Re-triangulate in the adjusted frame. Blend three parts of the
 // all-view solution with one part of the standing-only fit because
 // the two rear obliques have a different waist and elbow line.
 fitterCameras(data.views);
 for(const [id,j] of Object.entries(data.joints)){
  const [s,part,n]=id.split('-');
  if(s==='face')continue;
  if(part==='hand'&&+n>0)j.rest=digits[s+'-'+fingers[Math.floor((n-1)/4)]][(n-1)%4];
  else if(part!=='hand'){
   const picks=Object.fromEntries(Object.entries(marks).filter(([,row])=>row[id]).map(([k,row])=>[k,row[id]]));
   const all=locate(data.views,id,picks).xyz;
   const front=locate(data.views,id,picks,new Set(['rear-1','rear-2'])).xyz;
   j.rest=all.map((x,k)=>.75*x+.25*front[k]);
  }
 }
 for(const side of ['left','right']){
  const a=data.joints[side+'-hand-0'],b=data.joints[side+'-wrist'];
  a.rest=b.rest;
 }
 return refineSkin({...skin,vertices,digits},([,y])=>y<1410?.65*fade(1410,1360,y):null);
}
