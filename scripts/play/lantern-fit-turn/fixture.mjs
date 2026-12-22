// Compare both sides of Mair's support and the work mug. For disjoint
// triangles the closest pair lies on a vertex and face, or two edges.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from '../../game-vm.mjs';
import {loadMairStanding} from '../mair-standing-audit.mjs';
import {arrange} from '../lantern-fit-set.mjs';
import {bell} from '../lantern-fit-bell.mjs';
import {cuts} from '../cast-crossings.mjs';
import {ratchet,outrigger} from './mair.mjs';
import {diagnostic} from './diagnostic.mjs';
const [out,source]=process.argv.slice(2);
const {results}=JSON.parse(readFileSync(join(out,'turn.json')));
const run=game();run('const Math=globalThis.Math');
const V=run('V'),mount=run('mountToWorld'),{dress,custom}=arrange(run);
const p=run('Landmarks.lanternRatchet().p');
const shop=dress(run('Landmarks.lanternWorkshop()'),true);
const pose=results[0];
const ledge=custom(outrigger);
if(results.some(r=>JSON.stringify(r.pose.left)!==JSON.stringify(pose.pose.left)||r.drift.support!==0))throw Error('Off hand moved');
const {add,mul,sub,dot}=V;
const fitted=loadMairStanding(source);
function triangle(v){
 const axis=[0,1,2].map(j=>v.map(p=>p[j]));
 return {v,lo:axis.map(a=>Math.min(...a)),hi:axis.map(a=>Math.max(...a))};
}
const hand=[],palm=[],base=[],cup=[],pad=[];
for(let j=0;j<ledge.p.length;j+=9)pad.push(triangle([0,3,6].map(k=>mul(ledge.p.slice(j+k,j+k+3),1000))));
function trace(meshes,arms){
 const m=meshes.find(m=>m.kind==='hand');
 for(const t of m.triangles){
  if(m.vertices[t[0]][0]>=0)continue;
  const tri=triangle(t.map(i=>mul(arms[0].pose(mul(m.vertices[i],.001)),1000)));
  tri.neutral=t.map(i=>m.vertices[i]);
  hand.push(tri);
  if(tri.neutral.every(q=>q[1]>=809))palm.push(tri);
 }
}
bell(source,pose.pose,1,{shopPoints:shop.p},null,null,V,mount,{p,pivot:pose.point,angle:pose.angle,trace,fitted,
 probe:true,rig:ratchet(fitted,V,mount)});
for(const [name,mesh]of Object.entries({cup,base})){
 const [from,to]=shop.fixtureRanges[name];
 if(!(from<to&&from%9===0&&to%9===0))throw Error('Check workshop boundaries');
 for(let j=from;j<to;j+=9)mesh.push(triangle([0,3,6].map(k=>mul(shop.p.slice(j+k,j+k+3),1000))));
}
const clamp=t=>Math.max(0,Math.min(1,t));
function compare(skin,object){
 let d2=Infinity,closest,intersections=0;
 function save(a,b,tri){
  const q=sub(a,b),s=dot(q,q);
  if(s>=d2)return;
  d2=s;closest={skin:a,fixture:b,source:tri.neutral};
 }
 function face(p,t,flip,tri){
  const [a,b,c]=t,u=sub(b,a),v=sub(c,a),w=sub(p,a);
  const x=dot(u,u),y=dot(v,v),z=dot(u,v),d=x*y-z*z;
  if(d<=0)return;
  const i=(dot(w,u)*y-dot(w,v)*z)/d,j=(dot(w,v)*x-dot(w,u)*z)/d;
  if(i<0||j<0||i+j>1)return;
  const projection=add(a,add(mul(u,i),mul(v,j)));
  if(flip)save(projection,p,tri);else save(p,projection,tri);
 }
 function edge(a,b,c,d,tri){
  const u=sub(b,a),v=sub(d,c),w=sub(a,c);
  const U=dot(u,u),V=dot(v,v),B=dot(u,v),C=dot(u,w),F=dot(v,w),det=U*V-B*B;
  let s=det>0?clamp((B*F-C*V)/det):0;
  const t=V?clamp((B*s+F)/V):0;
  if(U)s=clamp((B*t-C)/U);
  save(add(a,mul(u,s)),add(c,mul(v,t)),tri);
 }
 for(const a of skin)for(const b of object){
  let gap=0;
  for(let i=0;i<3;i++)gap+=Math.max(0,a.lo[i]-b.hi[i],b.lo[i]-a.hi[i])**2;
  if(gap>d2)continue;
  if(!gap&&(cuts(a.v,b.v)||cuts(b.v,a.v)))intersections++;
  for(let i=0;i<3;i++){
   face(a.v[i],b.v,false,a);face(b.v[i],a.v,true,a);
   for(let j=0;j<3;j++)edge(a.v[i],a.v[(i+1)%3],b.v[j],b.v[(j+1)%3],a);
  }
 }
 if(!closest||intersections)throw Error('Verify off-hand triangles '+intersections);
 return {triangles:[skin.length,object.length],nearestMm:Math.sqrt(d2),intersections,...closest};
}
const data={hand:compare(hand,base.concat(pad)),palm:compare(palm,pad),mug:compare(hand,cup)};
writeFileSync(join(out,'mair-support.json'),JSON.stringify(data,null,1));
console.log(JSON.stringify(data));
// Flat false colour separates the pad, spine, hand and mug at equal depth.
const focus=[-.631,.912,.264];
for(const [name,dir] of [['side',[-1,.17,.12]],['reverse',[.71,.31,-.65]]]){
 const eye=add(focus,mul(V.unit(dir),.9));
 diagnostic({V,eye,focus,span:.52,file:join(out,'mair-support-'+name+'.png'),draw(tri){
  for(const [mesh,color]of [[cup,[.71,.62,.44]],[hand,[.76,.42,.29]],[base,[.40,.47,.53]],[pad,[.31,.73,.76]]]){
   for(const {v} of mesh){
    const normal=V.unit(V.cross(sub(v[1],v[0]),sub(v[2],v[0])));
    const shade=.48+.50*Math.abs(V.dot(normal,[.3,.86,.35]));
    tri(v.map(p=>mul(p,.001)),1,v.map(()=>mul(color,shade)));
   }
  }
 }});
}
