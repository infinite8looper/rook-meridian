'use strict';
// Cache a median-split tree over each rendered mesh. Rays and distances are in mesh space.
const meshContactTrees=new WeakMap();
function partitionMeshFaces(faces){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const tri of faces)for(const pt of tri)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],pt[k]);hi[k]=Math.max(hi[k],pt[k])}
 if(faces.length<=14)return {lo,hi,faces};
 const sizes=V.sub(hi,lo),axis=sizes.indexOf(Math.max(...sizes));
 faces.sort((a,b)=>a[0][axis]+a[1][axis]+a[2][axis]-b[0][axis]-b[1][axis]-b[2][axis]);
 const mid=Math.floor(faces.length/2);return {lo,hi,children:[partitionMeshFaces(faces.slice(0,mid)),partitionMeshFaces(faces.slice(mid))]};
}
function meshContact(mesh,origin,axis,limit=Infinity){
 let tree=meshContactTrees.get(mesh);
 if(!tree){
  const faces=[],p=mesh.p;for(let i=0;i<p.length;i+=9)faces.push([p.slice(i,i+3),p.slice(i+3,i+6),p.slice(i+6,i+9)]);
  tree=partitionMeshFaces(faces);meshContactTrees.set(mesh,tree);
 }
 let best=limit,normal=null;
 function visit(node){
  let near=0,far=best;for(let i=0;i<3;i++){
   if(Math.abs(axis[i])<1e-9){if(origin[i]<node.lo[i]||origin[i]>node.hi[i])return;continue}
   const a=(node.lo[i]-origin[i])/axis[i],b=(node.hi[i]-origin[i])/axis[i];
   near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));if(near>far)return;
  }
  if(node.children){for(const child of node.children)visit(child);return}
  for(const [a,b,c] of node.faces){
   const ab=V.sub(b,a),ac=V.sub(c,a),h=V.cross(axis,ac),det=V.dot(ab,h);if(Math.abs(det)<1e-8)continue;
   const q=V.sub(origin,a),u=V.dot(q,h)/det;if(u<0||u>1)continue;
   const cross=V.cross(q,ab),v=V.dot(axis,cross)/det;if(v<0||v+u>1)continue;
   const t=V.dot(ac,cross)/det;if(t<0||t>best)continue;best=t;normal=V.unit(V.cross(ab,ac));if(V.dot(normal,axis)>0)normal=V.mul(normal,-1);
  }
 }
 visit(tree);return normal?{distance:best,normal}:null;
}
function orientedMeshContact(mesh,pos,b,scale,from,axis,limit=Infinity){
 const relative=V.sub(from,pos);
 const hit=meshContact(mesh,b.map(v=>V.dot(relative,v)/scale),b.map(v=>V.dot(axis,v)),limit/scale);
 return hit?{distance:hit.distance*scale,normal:mountToWorld(hit.normal,[0,0,0],b,1)}:null;
}
function sweepShipAgainst(from,to,surface){
 const delta=V.sub(to,from),len=V.len(delta);if(len<1e-6)return;
 const axis=V.mul(delta,1/len),b=flight.direction;
 const probes=[[0,0,5],[0,0,-4],[4,0,-1],[-4,0,-1],[0,2,0],[0,-2,0],[0,0,0]];
 let closest=null;
 for(const pt of probes){const hit=surface(mountToWorld(pt,from,b,1),axis,closest?.distance??len);if(hit)closest=hit}
 if(!closest)return;
 flight.pos=V.add(V.add(from,V.mul(axis,Math.max(0,closest.distance-.25))),V.mul(closest.normal,.25));
 const speed=V.dot(flight.vel,closest.normal);if(speed<0){flight.vel=V.sub(flight.vel,V.mul(closest.normal,1.2*speed));if(speed< -40&&simTime-flight.lastHit>1.4)takeHit(Math.min(18,-speed*.07))}
}
