// Kez 01, millimetres, right +X, up +Y, facing +Z. The 04 head has
// a fixed interface at y=1464. Keep the gallery observations separate.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {project} from './reference-tailor.mjs';
import {prepareKez} from './kez-measure.mjs';
import {kezSkin,roundPart} from './kez-skin.mjs';
import {refineSkin} from './cast-subdivide.mjs';
import {stanceMarks} from './cast-stance-audit.mjs';
export {stanceMarks};
import {digest} from './reference-set.mjs';

const bones=['shoulder','elbow','wrist','hip','knee','ankle'];
const sides=['left','right'];
const names=['thumb','index','middle','ring','pinky'];

const clamp=t=>Math.min(1,Math.max(0,t));
const bell=(x,c,s)=>Math.exp(-(((x-c)/s)**2));
const mix=(a,b,w)=>a.map((x,i)=>x+w*(b[i]-x));
function row(y,table){
 let i=0;
 while(i+2<table.length&&y>table[i+1][0])i++;
 const [a,p]=table[i],[b,q]=table[i+1];
 return p+(q-p)*clamp((y-a)/(b-a));
}

// Same perspective rays as project(), without roll. The two profiles,
// front and back constrain the body more strongly than the obliques.
// A single digit has up to five observations. The rear pair supplies
// camera checks, never additional rays for these joint locations.
function triangulate(views,marks){
 const rows={};
 for(const [id,m] of Object.entries(marks)){
  if(id.startsWith('rear'))continue;
  const {width,height,center,scale:s,level,sin,cos,rollSin}=views[id];
  if(rollSin)throw Error('Unexpected roll in '+id);
  const weight=id==='body-2'||id==='body-6' ? .6 : 1.3;
  for(const [name,[x,y]] of Object.entries(m)){
   const u=x-width/2,t=y-height/2;
   const matrix=rows[name]??=Array.from({length:3},()=>[0,0,0,0]);
   for(const r of [[u*sin/8000-s*cos,0,u*cos/8000+s*sin,x-center],
                   [t*sin/8000,-s,t*cos/8000,t-level*s]]){
    for(let a=0;a<3;a++)for(let b=0;b<4;b++)matrix[a][b]+=weight*weight*r[a]*r[b];
   }
  }
 }
 for(const [name,m] of Object.entries(rows)){
  for(let i=0;i<3;i++){
   const t=m[i][i];
   if(!(t>1e-8))throw Error('Missing independent views for '+name);
   for(let k=i;k<4;k++)m[i][k]/=t;
   for(let j=0;j<3;j++)if(j!==i){
    const q=m[j][i];
    for(let k=i;k<4;k++)m[j][k]-=q*m[i][k];
   }
  }
  rows[name]=m.map(r=>r[3]);
 }
 return rows;
}
function camera(v,yaw,center){
 const a=yaw*Math.PI/180;
 return {...v,center,sin:Math.sin(a),cos:Math.cos(a),camera:[yaw,center,...v.camera.slice(2)]};
}
function register(v,marks,measured){
 const rows=Object.entries(marks).map(([k,[x]])=>[measured[k],x,
  k.includes('hand-') ? .1 : /shoulder|elbow|wrist/.test(k)?1:.45]);
 // Solve the horizontal translation exactly at each trial yaw. Include
 // perspective magnification of the camera offset.
 const start=v.camera[0];
 let best=Infinity,view;
 for(let yaw=start-22;yaw<=start+22;yaw+=.5){
  const c=camera(v,yaw,v.center);
  let a=0,b=0;
  const errors=rows.map(([p,x,w])=>{
   const gain=8000/(8000-p[0]*c.sin-p[2]*c.cos),dx=project(c,p)[0]-x;
   a+=w*gain*dx;b+=w*gain*gain;
   return [dx,gain,w];
  });
  const offset=-a/b;
  const score=errors.reduce((sum,[d,g,w])=>sum+w*(d+offset)**2,0);
  if(score<best){best=score;view=camera(v,yaw,v.center+offset)}
 }
 return view;
}
export function stanceCameras(data){
 const marks=stanceMarks(data.detections);
 const original=Object.fromEntries(Object.keys(marks).map(n=>[n,data.views[n]]));
 const views={...original};
 // Local axes from the front placket, back centre seam and nose-to-neck
 // alignment on each profile. Keep the two sheets' crown and sole rows.
 for(const [k,x] of [[1,247.5],[3,159.5],[4,149.5],[5,130.5]]){
  const n='body-'+k;
  views[n]=camera(original[n],original[n].camera[0],x);
 }
 let measured;
 const offsets={'body-2':-2,'body-6':1.5,'rear-1':-3,'rear-2':-1};
 for(let pass=0;pass<4;pass++){
  measured=triangulate(views,marks);
  for(const n of Object.keys(offsets))views[n]=register(original[n],marks[n],measured);
 }
 // Visible cuffs and hand centres were checked after fitting. These are
 // camera-only adjustments and do not feed back into triangulation.
 for(const [n,dx] of Object.entries(offsets)){
  const v=views[n];views[n]=camera(v,v.camera[0],v.center+dx);
 }
 return {marks,original,views,measured};
}

function targets(data,measured){
 const out=structuredClone(data.joints);
 for(const [k,p] of Object.entries(measured))out[k].xyz=p;
 // Rounded half-spans and vertical/depth centres measured on the six
 // standing cells. Sleeves and boots obscure the underlying articulation.
 const centres=[[181,1359,-38],[245,1065,-39],[248,840,26],[104,846,-5],[122,473,-19],[134,117,-63]];
 const thumb=[[229,818,51],[206,790,77],[195,765,81],[185,733,79]];
 for(const side of sides){
  const s=side==='left'?-1:1;
  function set(k,[x,y,z],w){
   const key=side+'-'+k;
   out[key].xyz=mix([s*x,y,z],measured[key],w);
  }
  for(const [i,k] of bones.entries())set(k,centres[i],i===1||i===2 ? .18 : .08);
  out[side+'-hand-0'].xyz=out[side+'-wrist'].xyz;
  for(const [i,p] of thumb.entries())set('hand-'+(i+1),p,.10);
 }
 return out;
}

// Do the coarse regional shaping before rounding the skin. Restore the
// exact upper transition from Kez's existing 04 donor preparation.
function volume([x,y,z],area,original){
 const arm=area.endsWith('arm');
 if(arm||area.endsWith('leg')){
  const axis=arm?row(y,[[850,247],[1060,245],[1360,186]]):row(y,[[120,134],[470,122],[800,104]]);
  const r=arm?row(y,[[850,0],[900,.05],[1250,.05],[1330,.11],[1370,.14],[1420,0]])
             :row(y,[[120,0],[350,.10],[550,.10],[750,.11],[860,.055],[920,0]]);
  x-=(x-(area[0]==='l'?-axis:axis))*r;
  z-=(z+(arm?36:10))*r*(arm ? .68 : .54);
 }
 return mix([x,y,z],original,clamp((original[1]-1360)/45));
}
function release(body,weights){
 const shifts={thumb:[-10,5,3],index:[1,2,3],upperarm:[6,0,0],pinky:[1,1,-1]};
 const pts=body.vertices;
 for(const [name,[x,y,z]] of Object.entries(shifts))for(const side of sides){
  const dx=side==='left'?-x:x;
  for(const [bone,list] of Object.entries(weights)){
   if(!bone.startsWith(name+'_')||!bone.endsWith('_'+side[0]))continue;
   for(const [id,value] of list){
    const p=pts[id];
    if(!p)continue;
    const w=name!=='upperarm'?value:Math.abs(p[0])<188?Math.min(1,value*1.7)*bell(p[1],1285,55):0;
    p[0]+=dx*w;p[1]+=y*w;p[2]+=z*w;
   }
  }
  for(const p of body.digits[side+'-'+name]||[]){p[0]+=dx;p[1]+=y;p[2]+=z}
 }
 const near=pts.map(()=>[]);
 for(const [a,b,c] of body.triangles){near[a].push(b);near[b].push(c);near[c].push(a)}
 for(let pass=0;pass<4;pass++){
  const prev=body.vertices;
  body.vertices=prev.map((p,i)=>{
   const [x,y,z]=p;
   const w=.42*Math.max(bell(Math.abs(x),220,26)*bell(y,780,28)*bell(z,80,25),
    bell(Math.abs(x),150,19)*bell(y,1290,45)*bell(z,-50,28));
   if(w<.005)return p;
   const avg=p.map((_,k)=>near[i].reduce((a,j)=>a+prev[j][k],0)/near[i].length);
   return mix(p,avg,w);
  });
 }
}

function bend([x,y,z],arm){
 const side=Math.sign(x),a=Math.abs(x);
 const shoulder=bell(a,196,54)*bell(y,1392,45)*clamp((1424-y)/19);
 y-=26*shoulder;
 x-=side*10*shoulder;
 if(!arm)return [x,y,z];
 // Ease the wrist into the broader palm. Draw the distal thumb back
 // toward the fingers while leaving room at its web.
 const wrist=bell(y,846,31)*clamp((a-196)/25);
 x+=side*(a-247)*.16*wrist;
 z+=(z-27)*.07*wrist;
 const hand=clamp((a-165)/50)*clamp((880-y)/100)*clamp((y-500)/100);
 y+=hand*row(y,[[650,5],[720,6],[760,4],[820,0]]);
 z-=hand*row(y,[[650,0],[715,2],[755,5],[815,0]]);
 x-=side*hand*row(y,[[670,2],[720,2],[775,0]]);
 const pad=bell(a,185,17)*bell(y,740,27)*bell(z,85,21);
 x+=side*6*pad;
 y-=4*pad;
 z-=5*pad;
 return [x,y,z];
}

function shoulder([x,y,z]){
 const a=Math.abs(x);
 const w=bell(a,141,65)*bell(y,1426,58)*clamp((1455-y)/26)*clamp((a-70)/48)*clamp((y-1300)/75);
 return [x-Math.sign(x)*7*w,y-26*w,z];
}

export function jointRest(joints,digits){
 const out=structuredClone(joints);
 for(const side of sides){
  out[side+'-hand-0'].rest=out[side+'-wrist'].xyz;
  for(const [i,name] of names.entries())for(const [j,p] of digits[side+'-'+name].entries())
   out[side+'-hand-'+(1+4*i+j)].rest=p;
 }
 return out;
}

export function prepareKezStance(donor){
 const data=prepareKez(donor);
 const calibration=stanceCameras(data);
 const pose=targets(data,calibration.measured);
 const script=fileURLToPath(new URL('../fit-rook-body.py',import.meta.url));
 const body=JSON.parse(execFileSync(process.env.ROOK_PYTHON||'python3',[script,donor,'male','measured'],
  {input:JSON.stringify(pose),maxBuffer:5e6}));
 const weights=readFileSync(join(donor,'weights.game_engine.json'));
 if(digest(weights)!=='9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473')throw Error('Unexpected donor weights');
 body.vertices=body.vertices.map((p,i)=>volume(p,body.areas[i],data.body.vertices[i]));
 release(body,JSON.parse(weights).weights);
 body.vertices=body.vertices.map((p,i)=>bend(p,body.areas[i].endsWith('arm')));
 for(const [name,chain] of Object.entries(body.digits))body.digits[name]=chain.map(p=>bend(p,true));
 const [pre]=kezSkin({...data,body:roundPart(body)});
 const shaped=roundPart({...pre,vertices:pre.vertices.map(shoulder)});
 const skin=roundPart(refineSkin(shaped,([x,y])=>Math.abs(x)>175&&y>600&&y<875 ? .6 : null));
 const joints=jointRest(pose,body.digits);
 for(const [k,j] of Object.entries(joints)){
  j.rest??=j.xyz;
  j.xyz=data.joints[k].xyz;
 }
 return {...calibration,skin,joints,data,baseline:kezSkin(data)[0],
  baseJoints:jointRest(data.joints,data.body.digits)};
}
