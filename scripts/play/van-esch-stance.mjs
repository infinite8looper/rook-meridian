import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {prepareVan} from './van-esch-measure.mjs';
import {vanSkin,fade,glaze} from './van-esch-skin.mjs';
import {refineSkin} from './cast-subdivide.mjs';

const mix=(a,b,t)=>a+(b-a)*t;
const delta=(a,b)=>a.map((x,i)=>x-b[i]);
const move=(a,d)=>a.map((x,i)=>x+d[i]);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const lerp=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const digits=['thumb','index','middle','ring','pinky'];
const round=x=>+x.toFixed(3);
const turns=views=>Object.fromEntries(Object.entries(views).filter(([id])=>!id.startsWith('face-')));

export function vanCameras(views){
 // Measured floor and crown in each standing cell. The rear views
 // register the torso. His painted head turns farther to the side.
 const rows=[[0,234,706,9],[37.5,239.5,707,9],[90,196,706,9],[180,171,705,12],
  [-90,156,705,10],[-34.5,132,708,10],[145,257,1385,27],[-146,283,1386,29]];
 rows.forEach(([yaw,center,sole,top],i)=>{
  const v=views[i<6?'body-'+(i+1):'rear-'+(i-5)];
  const a=yaw*Math.PI/180,scale=(sole-top)/1743,level=(sole-v.height/2)/scale;
  Object.assign(v,{center,sin:Math.sin(a),cos:Math.cos(a),scale,level,
   camera:[yaw,center,level/1000,v.height/scale/1000,0]});
 });
}

function arm([x,y,z]){
 const s=Math.sign(x),left=x<0;
 const shoulder=fade((y-1140)/218),bend=glaze((y-1090)/129),hand=fade((1020-y)/151);
 return [x-s*(4*shoulder+3*bend+(left?5:6)*hand),
  y-bend+(left?6:8)*hand-6*glaze((y-873)/44),z+2*shoulder+4*bend+(left?12:10)*hand];
}
function palm([x,y,z]){
 const left=x<0;
 return [x+(left?3:-5),y+(left?7:9),z+(left?10:8)];
}
function trunk([x,y,z]){
 const t=glaze((y-1220)/179);
 const belly=glaze((y-998)/138);
 return [x*(1-.035*t+.05*belly),y-4*fade((Math.abs(x)-70)/71)*fade((y-1080)/170),
  z*(1+.18*belly+.06*t)-5*t-6*belly];
}
function leg([x,y,z]){
 const s=Math.sign(x),a=Math.abs(x),sole=fade((290-y)/178);
 const ankle=a-134,reach=z+62,angle=sole*(x>0?.088:.095);
 const u=Math.cos(angle)*ankle+Math.sin(angle)*reach;
 const v=Math.cos(angle)*reach-Math.sin(angle)*ankle;
 const calf=glaze((y-411)/141);
 return [s*(134+u-sole-(8+.10*ankle)*calf-4*glaze((y-724)/128)*fade((a-122)/44)),y+16*fade((125-y)/62)-3*glaze((y-146)/50),v-62+(15-.04*Math.max(0,reach))*sole+(23-.1*reach)*calf+8*glaze((y-677)/153)];
}

function hands(data,weights,fit){
 const shifts=[],chains={};
 for(const [id,c] of Object.entries(data.body.digits)){
  const [side,name]=id.split('-'),s=side==='right'?1:-1;
  const keys=c.map((_,i)=>side+'-hand-'+(digits.indexOf(name)*4+i+1));
  if(!fit){
   c.forEach((p,i)=>data.joints[keys[i]].rest=p);
   chains[id]=c;
   continue;
  }
  const target=keys.map(k=>data.joints[k].xyz);
  const aim=c.map((p,i)=>{
   if(name==='thumb')return move(p,[s*[-3,-23,-29,-24][i],-5,[0,9,12,9][i]]);
   return lerp(p,move(c[0],delta(target[i],target[0])),.46);
  });
  const path=[aim[0]];
  for(let i=0;i<3;i++){
   const bone=delta(c[i+1],c[i]),dir=delta(aim[i+1],aim[i]);
   path.push(move(path[i],dir.map(a=>a*Math.hypot(...bone)/Math.hypot(...dir))));
   const low=delta(path[i],c[i]),high=delta(path[i+1],c[i+1]);
   for(const [index,w] of weights[name+'_0'+(i+1)+'_'+side[0]]){
    if(!data.body.vertices[index]||!w)continue;
    const t=Math.min(1,Math.max(0,dot(delta(data.body.vertices[index],c[i]),bone)/dot(bone,bone)));
    const offset=shifts[index]??=[0,0,0];
    for(let j=0;j<3;j++)offset[j]+=w*mix(low[j],high[j],t);
   }
  }
  chains[id]=path.map(palm);
  chains[id].forEach((p,i)=>data.joints[keys[i]].rest=p);
 }
 return {shifts,chains};
}

// The portrait was subdivided on its own. Visit its donor triangles
// first to retain the exact edge numbering. Reuse each shared edge
// when joining the new lower section, including the shoulder border.
function continuous(body,portrait,points,chains){
 const high=[],low=[],map=new Map(),edges=new Set();
 for(const t of body.triangles){
  if(t.some(i=>body.vertices[i][1]<1355)){low.push(t);continue}
  high.push(t);
  for(const [j,i] of t.entries()){
   if(!map.has(i))map.set(i,map.size);
   const n=t[(j+1)%3];
   edges.add(Math.min(i,n)*body.vertices.length+Math.max(i,n));
  }
 }
 const first=refineSkin({...body,vertices:points,triangles:[...high,...low]},()=>.89);
 const index=[...map.keys()],original=index.length;
 for(let j=0;j<edges.size;j++)index.push(points.length+j);
 const {vertices,areas}=first;
 for(const [i,p] of portrait.vertices.entries()){
  if(i>=original+edges.size){
   index.push(vertices.push(p)-1);areas.push('core');
  }else{
   const id=index[i],q=vertices[id];
   const central=fade((91-Math.abs(p[0]))/30);
   const w=fade((p[1]-1422+central*38)/(53+central*18));
   if(w>0)vertices[id]=w===1?p:lerp(q,p,w);
  }
 }
 const triangles=portrait.triangles.map(t=>t.map(i=>index[i])).concat(first.triangles.slice(high.length*4));
 return {...first,vertices:vertices.map(p=>p.map(round)),triangles,areas,eyes:portrait.eyes,digits:chains};
}

function shape(data,weights,portrait,fit){
 const {body,joints}=data;
 const {shifts,chains}=hands(data,weights,fit);
 if(!fit)return continuous(body,portrait,body.vertices,chains);
 const influences=new Float64Array(body.vertices.length);
 for(const side of ['l','r'])for(const bone of ['upperarm','lowerarm','hand']){
  for(const [i,w] of weights[bone+'_'+side])if(i<influences.length)influences[i]+=w;
 }
 const points=body.vertices.map((p,i)=>{
  const [x,y,z]=p,a=Math.abs(x);
  if(y<956&&body.areas[i].endsWith('arm')){
   const pt=shifts[i]?move(p,shifts[i]):p;
   const q=lerp(palm(pt),arm(pt),fade((y-837)/32));
   const f=glaze((y-856)/42);
   q[0]+=.18*f*(x-Math.sign(x)*(x>0?257:251));
   q[2]+=.095*f*(z-(x>0?42:23));
   return q;
  }
  if(y<914)return leg(p);
  const q=lerp(trunk(p),arm(p),influences[i]);
  q[1]-=(24*fade((a-49)/103)+10*fade((a-78)/124))*fade((y-1240)/182);
  q[0]-=Math.sign(x)*9*fade((a-165)/48)*glaze((y-1353)/82);
  q[2]-=3*glaze((y-1220)/104);

  return q;
 });
 for(const [id,j] of Object.entries(joints)){
  const [side,bone,k]=id.split('-');
  if(side==='face'||bone==='hand'&&+k>0)continue;
  j.rest=(['ankle','knee','hip'].includes(bone)?leg:arm)(j.xyz);
 }
 for(const side of ['left','right']){
  const a=joints[side+'-wrist'],b=joints[side+'-hand-0'];
  a.rest=b.rest=lerp(a.rest,b.rest,.57);
 }
 const active=new Map();
 for(const [i,[x,y,z]] of points.entries()){
  const t=glaze((Math.abs(x)-145)/15)*glaze((y-1298)/25)*glaze((z+50)/32);
  if(t>.035)active.set(i,{t,ring:new Set()});
 }
 for(const tri of body.triangles)for(const i of tri)if(active.has(i))for(const j of tri)if(j!==i)active.get(i).ring.add(j);
 for(let k=0;k<9;k++){
  const old=points.slice();
  for(const [i,{t,ring}] of active){
   const avg=[0,0,0];
   for(const j of ring)for(let a=0;a<3;a++)avg[a]+=old[j][a]/ring.size;
   points[i]=lerp(old[i],avg,t*.74);
  }
 }
 return continuous(body,portrait,points,chains);
}

function observations(detections){
 const marks={};
 for(const [id,d] of Object.entries(turns(detections))){
  const m=marks[id]={};
  for(const [i,side] of ['left','right'].entries()){
   if(id===(i?'body-5':'body-3'))continue;
   for(const [k,bone] of ['shoulder','elbow','wrist','hip','knee','ankle'].entries()){
    const p=d.body[[11,13,15,23,25,27][k]+i];
    if(p[2]>.65)m[side+'-'+bone]=p.slice(0,2);
   }
   for(const [k,p] of (d.hands[side]||[]).entries())if(p)m[side+'-hand-'+k]=p.slice(0,2);
  }
 }
 return marks;
}

export function prepareVanStance(donor){
 const bytes=readFileSync(join(donor,'weights.game_engine.json'));
 if(digest(bytes)!=='9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473')throw Error('Unexpected bone weights');
 const data=prepareVan(donor),weights=JSON.parse(bytes).weights,portrait=vanSkin(data)[0];
 const baseline=shape(data,weights,portrait,false),baseJoints=structuredClone(data.joints);
 const original=structuredClone(turns(data.views));
 const skin=shape(data,weights,portrait,true);
 vanCameras(data.views);
 return {baseline,baseJoints,original,skin,joints:data.joints,views:turns(data.views),data,marks:observations(data.detections)};
}
