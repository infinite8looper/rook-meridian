// The 04 stance retains MPFB's original vertex numbers. Trace each
// recessed nail bed from cuticle to free edge, across three rails.
// The left-hand indices are the same anatomical landmarks on that side.
import {refineSkin} from './cast-subdivide.mjs';

const traces={
 thumb:[2770,2766,2773,2771,2776,2772,2769,2777,2768,2775,2767,2774],
 index:[2072,2068,2075,2822,2824,2823,2073,2078,2074,2071,2079,2070,2979,2980,2978],
 middle:[2264,2260,2267,2861,2863,2862,2265,2270,2266,2263,2271,2262,3018,3019,3017],
 ring:[2456,2452,2459,2900,2902,2901,2457,2462,2458,2455,2463,2454,3057,3058,3056],
 pinky:[2648,2644,2651,2939,2941,2940,2649,2654,2650,2647,2655,2646,3096,3097,3095]
};
const {exp,abs,hypot}=Math;
const bell=x=>exp(-x*x);
const fade=t=>{const v=Math.min(1,Math.max(0,t));return v*v*(3-2*v)};
const sub=(p,q)=>p.map((x,i)=>x-q[i]);

// A new midpoint of a split triangle edge is adjacent to both original
// endpoints. Propagate only within the traced boundary, twice for two
// passes of local subdivision. Keep the continuous fingertip topology.
function tracePlates(skin){
 const tracesByIndex=new Map(),plates=[];
 for(const side of ['right','left'])for(const [finger,ids] of Object.entries(traces)){
  const rails=ids.map(i=>i+(side==='right'?0:6668));
  const id=side+'-'+finger;
  if(hypot(...sub(skin.vertices[rails[7]],skin.digits[id][3]))>13)throw Error('Check nail trace '+id);
  plates.push({id,rails,faces:[]});
  for(const i of rails)tracesByIndex.set(i,plates.length-1);
 }
 return {tracesByIndex,plates};
}
function spread(traced,mesh){
 const links=new Map();
 for(const t of mesh.triangles){
  for(const i of t){
   const owner=traced.get(i);
   if(owner===undefined)continue;
   for(const j of t)if(!traced.has(j)){
    let row=links.get(j);
    if(!row)links.set(j,row=new Set());
    row.add(i);
   }
  }
 }
 for(const [j,row] of links){
  const parents=[...row].map(i=>traced.get(i));
  if(parents.length>=2&&parents.every(k=>k===parents[0]))traced.set(j,parents[0]);
 }
}

// Build very shallow extensor ridges from her own wrist to the four
// large knuckles. Taper them out at the web and under the gauntlet.
function handSurface(p,skin){
 const [x,y,z]=p,s=x>0?1:-1,side=s===1?'right':'left';
 const u=abs(x),outside=fade((u-229)/16);
 const palm=bell((y-824)/33);
 let rise=.23*bell((y-819)/35);
 for(const name of ['index','middle','ring','pinky']){
  const [base,first]=skin.digits[side+'-'+name];
  const drift=(y-base[1])/(870-base[1]);
  const axis=base[2]+drift*(55-base[2])*.59;
  rise+=1.28*bell((z-axis)/3.25)*palm+1.48*bell((y-base[1]-1)/7)*bell((z-base[2])/8);
  rise+=.48*bell((y-first[1])/5)*bell((z-first[2])/7.7);
 }
 const backing=fade((y-734)/28)*fade((864-y)/20);
 const pad=bell((u-214)/11)*bell((y-823)/20)*bell((z-69)/19);
 // Retain the width of the pads after smoothing. Reduce the radial
 // correction as the adjacent digit approaches to protect the web.
 let spread=0;
 for(const name of ['index','middle','ring','pinky']){
  const q=skin.digits[side+'-'+name];
  for(let i=0;i<3;i++){
   const a=q[i],b=q[i+1],t=(a[1]-y)/(a[1]-b[1]);
   if(t<0||t>=1)continue;
   const dz=z-(a[2]+t*(b[2]-a[2]));
   const dx=x-(a[0]+t*(b[0]-a[0]));
   spread+=.84*fade((792-y)/23)*fade((y-q[3][1])/9)*
    bell(dx/9)*Math.tanh(dz/5)*bell(dz/10);
  }
 }
 return [x+s*(rise*outside-.52*pad)*backing,y,z+spread];
}

// Smooth changes of spacing below the fixed wrist. Transfer the same
// displacement to the joint chain. The two profile paintings constrain
// the little finger and thumb in opposite ways on the two hands.
function spacing([x,y,z]){
 const s=x>0?1:-1,u=abs(x);
 const k=fade((858-y)/54);
 const thumb=fade((224-u)/18)*fade((z-77)/18)*fade((y-756)/18);
 const tips=fade((790-y)/39);
 const pinky=fade((63-z)/31);
 const dx=-1.1-2.27*tips-2.6*thumb+.74*pinky;
 const dy=4.9*bell((y-799)/28)+2.05*pinky-.9*tips-1.75*thumb;
 const dz=(s>0?1.9:-1.4)+3.45*pinky-4.4*fade((z-66)/35)-(s>0?1.7:3.7)*tips;
 return [x+s*k*dx,y+k*dy,z+k*dz];
}

export function senetHands(skin,joints){
 const {tracesByIndex,plates}=tracePlates(skin);
 spread(tracesByIndex,skin);
 const hand=(p,i)=>p[1]<878&&skin.areas[i].endsWith('arm');
 const vertices=skin.vertices.map((p,i)=>hand(p,i)?spacing(handSurface(p,skin)):p);
 const body=refineSkin({...skin,vertices},(p,i)=>hand(p,i)?
  (tracesByIndex.has(i)?.44:.77)*fade((877-p[1])/23):null);
 spread(tracesByIndex,body);
 const nailFaces=[],handFaces=[];
 for(const [i,t] of body.triangles.entries()){
  if(t.some(i=>body.areas[i].endsWith('arm')&&body.vertices[i][1]<936))handFaces.push(i);
  const n=tracesByIndex.get(t[0]);
  if(n===undefined||t.some(j=>tracesByIndex.get(j)!==n))continue;
  plates[n].faces.push(i);
  nailFaces.push(i);
 }
 for(const {id,rails,faces} of plates){
  const expected=(rails.length/3-1)*4*16;
  if(faces.length!==expected)throw Error(id+' expected '+expected+' nail triangles, got '+faces.length);
 }
 const digits={};
 for(const {id} of plates){
  digits[id]=skin.digits[id].map(spacing);
  const [side,name]=id.split('-'),index=Object.keys(traces).indexOf(name);
  if(joints)for(const [j,p] of digits[id].entries())joints[side+'-hand-'+(1+index*4+j)].rest=p;
 }
 return {...body,plates,nailFaces,handFaces,digits};
}

export function senetFingers(skin){
 const sub=(p,q)=>p.map((x,i)=>x-q[i]);
 const unit=p=>p.map(x=>x/Math.hypot(...p));
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 return skin.plates.map(({id,rails})=>{
  const r=rails.map(i=>skin.vertices[i]),row=id.endsWith('thumb')?3:6;
  const base=r[1],tip=r.at(-2),along=sub(tip,base);
  const t=unit(along),u=unit(sub(r[row+2],r[row]));
  const raw=unit(cross(u,t));
  const outward=id.startsWith('right')?1:-1;
  const n=raw.map(x=>outward*x);
  const chain=skin.digits[id];
  return {id,chain,base,t,n,width:Math.hypot(...sub(r[row+2],r[row])),
   length:Math.hypot(...along),u:unit(cross(t,n))};
 });
}
