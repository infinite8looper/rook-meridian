// Test actual moving triangles, including the parts hidden behind the
// collar. A projection-only chin check misses intersections on the far side.
import {pose} from './door-fit-pose.mjs';
import {tension} from './door-fit-beat.mjs';
import {neckline,neckPanel,opening} from './door-fit-motion.mjs';
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function cuts(p,q,a,b,c){
 const ray=sub(q,p),e=sub(b,a),f=sub(c,a),r=cross(ray,f),det=dot(e,r);
 if(Math.abs(det)<1e-8)return false;
 const t=sub(p,a),u=dot(t,r)/det;
 if(u<0||u>1)return false;
 const s=cross(t,e),v=dot(ray,s)/det;
 if(v<0||u+v>1)return false;
 const d=dot(f,s)/det;
 return d>1e-7&&d<1-1e-7;
}
export function crosses(a,b,c,x,y,z){
 return cuts(a,b,x,y,z)||cuts(b,c,x,y,z)||cuts(c,a,x,y,z)||
        cuts(x,y,a,b,c)||cuts(y,z,a,b,c)||cuts(z,x,a,b,c);
}
function bounds([a,b,c]){
 return [0,1,2].flatMap(k=>[Math.floor(Math.min(a[k],b[k],c[k])/6),
                            Math.floor(Math.max(a[k],b[k],c[k])/6)]);
}
function visit([x,X,y,Y,z,Z],fn){
 for(let i=x;i<=X;i++)for(let j=y;j<=Y;j++)for(let k=z;k<=Z;k++)fn(i+512*(j+512*k));
}
export function intersections(meshes,fit,adjust=neckline){
 const rig=pose(fit,1309);
 const grid=new Map();
 for(const m of meshes.filter(m=>m.kind==='skin')){
  const points=m.vertices.map(p=>p[1]>1420&&p[1]<1560?rig.posed(tension(p,fit.tension),rig.skin(p)):null);
  for(const ids of m.triangles){
   const f=ids.map(i=>points[i]);
   if(f.includes(null)||!ids.some(i=>m.vertices[i][1]>=1470))continue;
   visit(bounds(f),key=>{
    if(!grid.has(key))grid.set(key,[]);
    grid.get(key).push(f);
   });
  }
 }
 const hits={};
 for(const m of meshes){
  const panel=fit.fixedNeck&&neckPanel(m.name);
  if(m.layer!=='harness'&&!/collar/i.test(m.name)&&!panel)continue;
  if(!m.vertices.some(p=>p[1]>1410))continue;
  const points=m.vertices.map(p=>rig.posed(panel?opening(p,fit.tension):m.layer==='shirt'?adjust(p,fit.tension,fit.fixedNeck):p,0));
  let n=0;
  for(const ids of m.triangles){
   if(!ids.some(i=>m.vertices[i][1]>1400))continue;
   const tri=ids.map(i=>points[i]);
   let hit=false;
   visit(bounds(tri),key=>{
    if(hit)return;
    const list=grid.get(key);
    if(list)for(const f of list)if(crosses(...tri,...f)){hit=true;break}
   });
   if(hit)n++;
  }
  if(n)hits[m.name]=n;
 }
 return hits;
}
