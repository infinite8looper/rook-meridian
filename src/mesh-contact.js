'use strict';
// Cache a median-split tree over each rendered mesh. Rays and distances are in mesh space.
const meshContactTrees=new WeakMap();
// Many meshes are only queried near a few sockets. Keep offsets into the
// immutable vertex list, unpacking (and reusing) just the leaves we visit.
class ContactLeaf{
 constructor(lo,hi,p,offsets){
  this.lo=lo;this.hi=hi;this.p=p;this.offsets=offsets;
 }
 get faces(){
  if(!this.triangles){
   const p=this.p;
   this.triangles=Array.from(this.offsets,i=>{
    const tri=[p.slice(i,i+3),p.slice(i+3,i+6),p.slice(i+6,i+9)];
    tri.lo=tri[0].map((a,k)=>Math.min(a,tri[1][k],tri[2][k]));
    tri.hi=tri[0].map((a,k)=>Math.max(a,tri[1][k],tri[2][k]));
    return tri;
   });
  }
  return this.triangles;
 }
}
// Keep only a face index and the mesh's own vertices for cold regions.
// A range or radius check should not build either half of the ship.
// The two children own disjoint slices, so the order in which a pilot
// visits them cannot change which triangle wins a tie.
class ContactBranch{
 constructor(lo,hi,p,order){
  this.lo=lo;this.hi=hi;this.p=p;this.order=order;
 }
 get children(){
  if(this.branches)return this.branches;
  const {p,order,lo,hi}=this,sizes=V.sub(hi,lo),axis=sizes.indexOf(Math.max(...sizes)),mid=order.length>>>1;
  const centres=new Float64Array(order.length);
  const {min,max}=Math;
  for(let i=0;i<order.length;i++){
   const j=order[i]+axis,a=p[j],b=p[j+3],c=p[j+6];
   centres[i]=min(a,b,c)+max(a,b,c);
  }
  let left=0,right=order.length-1;
  while(left<right){
   const pivot=centres[(left+right)>>>1];let i=left,j=right;
   while(i<=j){
    while(centres[i]<pivot)i++;
    while(centres[j]>pivot)j--;
    if(i<=j){
     const face=order[i],centre=centres[i];
     order[i]=order[j];centres[i++]=centres[j];
     order[j]=face;centres[j--]=centre;
    }
   }
   if(mid<=j)right=j;else if(mid>=i)left=i;else break;
  }
  this.branches=[partitionMeshFaces(p,order.subarray(0,mid)),partitionMeshFaces(p,order.subarray(mid))];
  this.order=this.p=null;
  return this.branches;
 }
}
function partitionMeshFaces(p,order){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],{min,max}=Math;
 for(let i=0;i<order.length;i++){
  const at=order[i];
  for(let k=0;k<3;k++){
   const j=at+k,a=p[j],b=p[j+3],c=p[j+6];
   lo[k]=min(lo[k],a,b,c);hi[k]=max(hi[k],a,b,c);
  }
 }
 return order.length<=14?new ContactLeaf(lo,hi,p,order):new ContactBranch(lo,hi,p,order);
}
function contactTree(mesh){
 let tree=meshContactTrees.get(mesh);
 if(!tree){
  const p=mesh.p,order=new Uint32Array(p.length/9);
  for(let i=0;i<order.length;i++)order[i]=i*9;
  tree=partitionMeshFaces(p,order);
  tree.radius=Math.hypot(...tree.lo.map((v,i)=>Math.max(-v,tree.hi[i])));
  meshContactTrees.set(mesh,tree);
 }
 return tree;
}
function loadingArmContact(e,against){
 return against(Landmarks.abandonedLoadingArm(),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
}
function meshContact(mesh,origin,axis,limit=Infinity){
 const tree=contactTree(mesh),{min,max,abs}=Math;
 const [dx,dy,dz]=axis;
 let best=limit,normal=null;
 function visit(node){
  let near=0,far=best;
  for(let i=0;i<3;i++){
   if(abs(axis[i])<1e-9){if(origin[i]<node.lo[i]||origin[i]>node.hi[i])return;continue}
   const a=(node.lo[i]-origin[i])/axis[i],b=(node.hi[i]-origin[i])/axis[i];
   near=max(near,min(a,b));far=min(far,max(a,b));if(near>far)return;
  }
  const children=node.children;
  if(children){visit(children[0]);visit(children[1]);return}
  // Möller–Trumbore, in the same order as the vector operations. Only
  // allocate a normal on a hit. A single mounting probe can test thousands
  // of triangles when the ray runs just above a riveted panel.
  for(const [a,b,c] of node.faces){
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
   const hx=dy*vz-dz*vy,hy=dz*vx-dx*vz,hz=dx*vy-dy*vx;
   const det=ux*hx+uy*hy+uz*hz;if(abs(det)<1e-8)continue;
   const x=origin[0]-a[0],y=origin[1]-a[1],z=origin[2]-a[2];
   const u=(x*hx+y*hy+z*hz)/det;if(u< -1e-9||u>1+1e-9)continue;
   const cx=y*uz-z*uy,cy=z*ux-x*uz,cz=x*uy-y*ux;
   const v=(dx*cx+dy*cy+dz*cz)/det;if(v< -1e-9||v+u>1+1e-9)continue;
   const t=(vx*cx+vy*cy+vz*cz)/det;if(t<0||t>best)continue;
   best=t;normal=V.unit([uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx]);
   if(V.dot(normal,axis)>0)normal=V.mul(normal,-1);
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
 if(closest)resolveHullImpact(from,axis,closest);
}
function resolveHullImpact(from,axis,closest){
 flight.pos=V.add(V.add(from,V.mul(axis,Math.max(0,closest.distance-.25))),V.mul(closest.normal,.25));
 const speed=V.dot(flight.vel,closest.normal);
 if(closest.fitting&&speed< -8&&simTime-(flight.lastFittingContact??-10)>.65){
  flight.lastFittingContact=simTime;notify(closest.fitting+' contact',1400);
  const shielded=p.shield>0;
  for(let i=0;i<8;i++){
   const scatter=[Math.random()-.5,Math.random()-.5,Math.random()-.5];
   const vel=V.mul(V.add(scatter,closest.normal),Math.min(18,2-speed*.16));
   debris.push({pos:closest.point.slice(),vel,age:0,ttl:.13+Math.random()*.23,col:shielded?'#97dfff':'#ffbf74',size:.13+Math.random()*.21,streak:true});
  }
  if(speed>=-40||simTime-flight.lastHit<=1.4)soundAt(shielded?'shield':'hit',closest.point);
 }
 if(speed<0){flight.vel=V.sub(flight.vel,V.mul(closest.normal,1.2*speed));if(speed< -40&&simTime-flight.lastHit>1.4)takeHit(Math.min(18,-speed*.07))}
}

// Continuous separating-axis test. Both triangles retain their orientation
// while the first translates by delta over one physics tick.
function sweptTriangleContact(a,b,delta,limit=1,acceptEmbedded=false){
 let enter=-Infinity,leave=limit,contact=null;
 function overlap(axis){
  const size=V.dot(axis,axis);if(size<1e-18)return true;
  const a0=V.dot(a[0],axis),a1=V.dot(a[1],axis),a2=V.dot(a[2],axis);
  const b0=V.dot(b[0],axis),b1=V.dot(b[1],axis),b2=V.dot(b[2],axis);
  const low=Math.min(b0,b1,b2)-Math.max(a0,a1,a2),high=Math.max(b0,b1,b2)-Math.min(a0,a1,a2);
  const speed=V.dot(delta,axis);
  if(Math.abs(speed)<1e-10*Math.sqrt(size))return low<=0&&high>=0;
  const first=(speed>0?low:high)/speed,last=(speed>0?high:low)/speed;
  if(first>enter){enter=first;contact=speed>0?V.mul(axis,-1):axis;}
  leave=Math.min(leave,last);return enter<=leave+1e-9&&leave>=0;
 }
 const edges=t=>[V.sub(t[1],t[0]),V.sub(t[2],t[1]),V.sub(t[0],t[2])];
 const ea=edges(a),eb=edges(b),na=V.cross(ea[0],ea[1]),nb=V.cross(eb[0],eb[1]);
 if(!overlap(na)||!overlap(nb))return null;
 for(const x of ea)for(const y of eb)if(!overlap(V.cross(x,y)))return null;
 // Coplanar faces need the in-plane edge normals as well.
 if(V.len(V.cross(na,nb))<1e-8*V.len(na)*V.len(nb)){
  for(const edge of ea)if(!overlap(V.cross(na,edge)))return null;
  for(const edge of eb)if(!overlap(V.cross(nb,edge)))return null;
 }
 // A moving ship deep inside another ship needs the initial intersection.
 // A regular surface sweep still ignores intersections behind its start.
 if(acceptEmbedded&&enter< -1e-7&&leave>0&&V.dot(na,na)>1e-16&&V.dot(nb,nb)>1e-16)
  return {time:0,normal:V.unit(na),embedded:true};
 if(!contact||enter< -1e-7||enter>limit)return null;
 return {time:Math.max(0,enter),normal:V.unit(contact)};
}
function nearbyMeshFaces(tree,lo,hi,visit,accept){
 for(let i=0;i<3;i++)if(tree.hi[i]<lo[i]||tree.lo[i]>hi[i])return;
 if(accept&&!accept(tree))return;
 if(tree.faces){
  for(const face of tree.faces){
   if(face.hi[0]<lo[0]||face.lo[0]>hi[0]||face.hi[1]<lo[1]||face.lo[1]>hi[1]||face.hi[2]<lo[2]||face.lo[2]>hi[2])continue;
   if(visit(face)===true)return true;
  }
  return;
 }
 for(const node of tree.children)if(nearbyMeshFaces(node,lo,hi,visit,accept))return true;
}
// In moving-hull space a target triangle sweeps a triangular prism. Test
// its face planes against each candidate box. The axis-aligned box alone
// covers large empty corners on a diagonal pass between detailed fittings.
function triangleSweepPlanes(tri,move){
 const [a,b,c]=tri,ab=V.sub(b,a),bc=V.sub(c,b),ca=V.sub(a,c),planes=[];
 for(const n of [V.cross(ab,bc),V.cross(move,ab),V.cross(move,bc),V.cross(move,ca),
                 [0,move[2],-move[1]],[-move[2],0,move[0]],[move[1],-move[0],0]]){
  const pad=1e-8*(Math.abs(n[0])+Math.abs(n[1])+Math.abs(n[2]));
  if(!pad)continue;
  const x=V.dot(n,a),y=V.dot(n,b),z=V.dot(n,c);
  planes.push([n[0],n[1],n[2],Math.min(x,y,z)-pad,Math.max(x,y,z)+pad,-V.dot(n,move)]);
 }
 return planes;
}
function prismMeetsBox(planes,box,time){
 const {lo,hi}=box;
 for(const [x,y,z,min,max,drift] of planes){
  const shift=drift*time;
  const upper=x*(x>0?hi[0]:lo[0])+y*(y>0?hi[1]:lo[1])+z*(z>0?hi[2]:lo[2]);
  if(upper<min+Math.min(0,shift))return false;
  const lower=x*(x>0?lo[0]:hi[0])+y*(y>0?lo[1]:hi[1])+z*(z>0?lo[2]:hi[2]);
  if(lower>max+Math.max(0,shift))return false;
 }
 return true;
}
// Query nearby faces in both mesh trees. Transform only those fixed triangles
// into moving-hull space, where the ship's cached tree is reusable on every tick.
function sweepHullMesh(hull,from,to,hullBasis,hullScale,fixed,pos,basis,scale,acceptEmbedded=false,limit=1){
 const travel=dist(from,to);if(travel<1e-7)return null;
 const body=contactTree(hull),target=contactTree(fixed);
 const fixedPoint=pt=>basis.map(v=>V.dot(V.sub(pt,pos),v)/scale);
 const start=fixedPoint(from),finish=fixedPoint(to),path=V.sub(finish,start);
 // Project the moving mesh's local bounding box onto the target axes. A
 // freighter's thin belly and long nose have very different clearance.
 const low=[],high=[];
 for(let i=0;i<3;i++){
  let lo=0,hi=0;
  for(let j=0;j<3;j++){
   const k=V.dot(basis[i],hullBasis[j])*hullScale/scale;
   const a=k*body.lo[j],b=k*body.hi[j];lo+=Math.min(a,b);hi+=Math.max(a,b);
  }
  low[i]=lo;high[i]=hi;
 }
 const lo=start.map((v,i)=>Math.min(v,finish[i])+low[i]),hi=start.map((v,i)=>Math.max(v,finish[i])+high[i]);
 if(lo.some((v,i)=>v>target.hi[i]||hi[i]<target.lo[i]))return null;
 const origin=hullBasis.map(v=>V.dot(V.sub(pos,from),v)/hullScale);
 const move=hullBasis.map(v=>V.dot(V.sub(to,from),v)/hullScale);
 const transform=hullBasis.map(v=>basis.map(b=>V.dot(b,v)*scale/hullScale));
 let time=limit,normal=null,movingFace=null,embedded=false;
 nearbyMeshFaces(target,lo,hi,face=>{
  if(time<=0||!segmentNearBounds(start,path,face,0,time,low,high))return;
  const tri=face.map(p=>origin.map((s,i)=>s+V.dot(transform[i],p)));
  const min=origin.map((_,i)=>Math.min(tri[0][i],tri[1][i],tri[2][i])-Math.max(0,move[i]*time));
  const max=origin.map((_,i)=>Math.max(tri[0][i],tri[1][i],tri[2][i])-Math.min(0,move[i]*time));
  let planes;
  return nearbyMeshFaces(body,min,max,part=>{
   if(time<=0)return;
   const hit=sweptTriangleContact(part,tri,move,time,acceptEmbedded);
   if(hit){time=hit.time;normal=hit.normal;movingFace=part;embedded=!!hit.embedded;return time===0}
  },box=>prismMeetsBox(planes??=triangleSweepPlanes(tri,move),box,time));
 });
 if(!movingFace)return null;
 const center=V.mul(V.add(movingFace[0],V.add(movingFace[1],movingFace[2])),1/3);
 return {distance:time*travel,embedded,normal:mountToWorld(normal,[0,0,0],hullBasis,1),point:mountToWorld(center,V.mix(from,to,time),hullBasis,hullScale)};
}

function segmentNearBounds(origin,delta,node,r,time,offsetLo,offsetHi){
  let near=0,far=time;
  for(let k=0;k<3;k++){
   const low=node.lo[k]-(offsetHi?offsetHi[k]:r)-origin[k],high=node.hi[k]-(offsetLo?offsetLo[k]:-r)-origin[k];
   if(Math.abs(delta[k])<1e-12){if(low>0||high<0)return false;continue;}
   const a=low/delta[k],b=high/delta[k];near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
   if(near>far)return false;
  }
  return true;
}
// Sweep the spherical planet in ship-local space. The offset surface of a
// triangle consists of two planes, three edge cylinders and three vertex caps.
function sweepHullSphere(hull,from,to,basis,scale,center,radius){
 const travel=dist(from,to);if(travel<1e-7)return null;
 const origin=basis.map(v=>V.dot(V.sub(center,from),v)/scale),delta=basis.map(v=>V.dot(V.sub(from,to),v)/scale);
 const r=radius/scale,tree=contactTree(hull);
 let time=1,normal=null,touch=null;
 function record(t,point){
  if(t<0||t>time)return;
  const toward=V.sub(point,V.add(origin,V.mul(delta,t)));
  if(V.dot(toward,delta)<=1e-8)return;
  time=t;normal=V.unit(toward);touch=point;
 }
 // Stable smaller root for an approaching swept center.
 function root(q,d){
  const a=V.dot(d,d),b=V.dot(q,d),c=V.dot(q,q)-r*r;
  if(a<1e-12||b>=0)return null;
  if(c<=0)return 0;
  const disc=b*b-a*c;if(disc<0)return null;
  const t=c/(-b+Math.sqrt(disc));return t<=time?t:null;
 }
 function face(points){
  const [a,b,c]=points,ab=V.sub(b,a),ac=V.sub(c,a),cross=V.cross(ab,ac),n=V.unit(cross);
  const signed=V.dot(V.sub(origin,a),n),speed=V.dot(delta,n);
  if(Math.abs(speed)>1e-10&&signed*speed<0){
   const t=Math.max(0,(Math.sign(signed)*r-signed)/speed);
   if(t<=time){
    const at=V.add(origin,V.mul(delta,t)),pt=V.sub(at,V.mul(n,V.dot(V.sub(at,a),n)));
    // This edge test is a barycentric numerator. Its tolerance must shrink
    // with the squared face area on small machined details.
    const tolerance=1e-9*V.dot(cross,cross);
    if(points.every((p,i)=>V.dot(V.cross(V.sub(points[(i+1)%3],p),V.sub(pt,p)),cross)>=-tolerance))record(t,pt);
   }
  }
  for(let i=0;i<3;i++){
   const p=points[i],q=V.sub(origin,p),tv=root(q,delta);
   if(tv!==null)record(tv,p);
   const edge=V.sub(points[(i+1)%3],p),len2=V.dot(edge,edge);if(len2<1e-14)continue;
   const k=V.dot(q,edge)/len2,dk=V.dot(delta,edge)/len2;
   const te=root(V.sub(q,V.mul(edge,k)),V.sub(delta,V.mul(edge,dk)));
   if(te!==null){const u=k+te*dk;if(u>=0&&u<=1)record(te,V.add(p,V.mul(edge,u)));}
  }
 }
 // A planet is far larger than a hull, so the padded box takes in every face of a
 // ship that flies near it. The distance to the box itself rules most of them out.
 const reach=V.len(delta);
 function beyond(node){
  let gap=0;for(let k=0;k<3;k++){const d=Math.max(node.lo[k]-origin[k],0,origin[k]-node.hi[k]);gap+=d*d}
  return Math.sqrt(gap)>r*(1+1e-9)+reach*time;
 }
 function visit(node){
  if(beyond(node)||!segmentNearBounds(origin,delta,node,r,time))return;
  if(node.faces){for(const tri of node.faces)face(tri);}
  else for(const child of node.children)visit(child);
 }
 visit(tree);return touch?{distance:time*travel,normal:mountToWorld(normal,[0,0,0],basis,1),point:mountToWorld(touch,V.mix(from,to,time),basis,scale)}:null;
}

const asteroidVariants=new WeakMap();
function asteroidTemplate(e){if(isWayfarerIce(e))return wayfarerIceMesh(e);if(e.waterIce)return Landmarks.driftIce(e.model);if(e.ironCarbon)return ironmereIceSurface(e.ironCarbon,e.model,false,e.iceDeposit!==ironmereIce).mesh;if(e.plasmaRock)return plasmaRockSurface(e.plasmaRock,e.model).mesh;if(e.gikkaRock)return gikkaSurface(e.gikkaType,e.model).mesh;if(e.texasScrap)return texasDebrisModel(e.texasScrap).mesh;if(e.riftSpike)return e.mineField===newgateField?Landmarks.newgateSpike():Landmarks.riftSpike();if(e.siltStone)return Landmarks.siltShale(e.model);if(e.colonyPlate)return Landmarks.alboradaScrap(e.model);if(e.mantleCell||e.organicStone)return Landmarks.mantleFragment(e.model);if(e.prisonIceCell||e.outerRockCell&&e.ice)return Landmarks.prisonIce(e.model);return Models.rock((e.model??0)+11,e.ice,e.wagerTailings,e.verdantStone,e.walkerGeology)}
function asteroidVariant(e){
 if(e.geologySeed==null||e.plasmaRock||e.colonyPlate||e.riftSpike||e.texasScrap)return null;
 let variant=asteroidVariants.get(e);
 if(!variant){
  const rand=seeded('geology/'+e.geologySeed),angle=rand()*Math.PI*2,y=rand()*2-1,xz=Math.sqrt(1-y*y);
  variant={plane:[Math.cos(angle)*xz,y,Math.sin(angle)*xz],depth:.31+rand()*.31,
   axes:[.66+.34*rand(),.63+.37*rand(),.73+.27*rand()],phase:rand()*Math.PI*2};
  asteroidVariants.set(e,variant);
 }
 return variant;
}
function cleavedRockPoint(point,v){
 const cut=Math.max(0,V.dot(point,v.plane)-v.depth)*.73;
 return point.map((x,k)=>(x-cut*v.plane[k])*v.axes[k]);
}
function asteroidMesh(e,coarse=false){
 const base=coarse&&(e.prisonIceCell||e.outerRockCell&&e.ice)?Landmarks.prisonIce(e.model,false):asteroidTemplate(e),v=asteroidVariant(e),key=coarse?'coarse':'mesh';
 if(!v)return base;
 if(v[key])return v[key];
 // Same fault, bedding and inverse-transpose normal as the GPU. Generate the
 // CPU surface only if Canvas or a physical collision actually needs it.
 const p=new Float32Array(base.p.length),n=new Float32Array(p.length),c=new Float32Array(p.length);
 const [nx,ny,nz]=v.plane;
 for(let i=0;i<p.length;i+=3){
  const x=base.p[i],y=base.p[i+1],z=base.p[i+2],d=x*nx+y*ny+z*nz-v.depth,cut=Math.max(0,d)*.73;
  const tilt=d>0?(nx*base.n[i]+ny*base.n[i+1]+nz*base.n[i+2])*(.73/.27):0;
  const bx=(base.n[i]+nx*tilt)/v.axes[0],by=(base.n[i+1]+ny*tilt)/v.axes[1],bz=(base.n[i+2]+nz*tilt)/v.axes[2],len=Math.hypot(bx,by,bz)||1;
  p[i]=(x-cut*nx)*v.axes[0];p[i+1]=(y-cut*ny)*v.axes[1];p[i+2]=(z-cut*nz)*v.axes[2];
  n[i]=bx/len;n[i+1]=by/len;n[i+2]=bz/len;
  const layer=Math.cos(15*d+2*Math.sin(y*4+v.phase)+v.phase),vein=Math.max(0,layer)**6;
  for(let k=0;k<3;k++)c[i+k]=base.c[i+k]*(.89+.13*layer)+vein*(e.ice?.09:.065)+(d>0?.035:0);
 }
 return v[key]={p,n,c,e:base.e};
}
function asteroidBasis(e){return e.riftAxes||V.basis(e.yaw+worldClock*(e.spin||0),e.shelfPitch??e.yaw*.5,e.walkerFace!=null||e.prisonIceCell||e.outerRockCell||e.colonyPlate?e.roll:0);}
// Prepare the current hull and yard hardware between frames while the pilot
// is in the system. Collision still builds any missing tree on first use.
function warmFlightContacts(craft){
 const pilot=p;
 const jobs=[()=>contactTree(shipMesh(ship().model)),()=>{
  const builders=new Map(),collect={mesh(key,build){builders.set(key,build)}};
  visitPlayerEquipment(craft,collect);
  const yard=world.find(e=>e.yardGantry);
  if(yard){
   visitYardHardware(yard,collect,V.basis(yard.yaw,yard.pitch,yard.roll));
   const frame=berthFrame(yard);builders.set(frame.key,frame.mesh);
  }
  for(const build of builders.values())jobs.push(()=>contactTree(build()));
 }];
 if(p?.mission?.expeditionState?.gateSortie&&renderer?.tex)queueGateArrival(jobs,renderer);
 function schedule(){
  if(typeof requestIdleCallback==='function')requestIdleCallback(next,{timeout:250});
  else setTimeout(next,24);
 }
 function next(deadline){
  if(flight!==craft||p!==pilot||!p)return;
  if(!deadline||deadline.didTimeout||deadline.timeRemaining()>3)jobs.shift()();
  if(jobs.length)schedule();
 }
 schedule();
}

// The renderer supplies the actual barrels, mounts, launcher and loaded rounds.
// A physics step translates each fitted part with the pilot in its current pose.
function fittedPilotSweep(from,to,craft=flight){
 return fittedShipSweep(from,to,(part,setFitting)=>{
  part(shipMesh(ship().model),to,pilotHullScale,craft.direction);
  visitPlayerEquipment(craft,{fitting:setFitting,mesh(key,build,pos,scale,basis){part(build(),pos,scale,basis)}});
 });
}
function fittedShipSweep(from,to,collect){
 const delta=V.sub(to,from),length=V.len(delta),parts=[];
 let radius=0,fitting=null;
 function part(mesh,end,scale,basis){
  parts.push({mesh,start:V.sub(end,delta),end,scale,basis,fitting});
  radius=Math.max(radius,dist(end,to)+contactTree(mesh).radius*scale);
 }
 collect(part,name=>{fitting=name});
 function earliest(test,limit=1){
  let first=null;
  for(const p of parts){
   const hit=test(p,first?Math.min(limit,first.distance/length):limit);
   if(hit&&(!first||hit.distance<first.distance)){hit.fitting=p.fitting;first=hit;if(!hit.distance)break}
  }
  return first;
 }
 return {radius,parts,
  mesh(fixed,pos,basis,scale,acceptEmbedded=false,limit=1){
   const tree=contactTree(fixed);
   const start=basis.map(v=>V.dot(V.sub(from,pos),v)/scale),motion=basis.map(v=>V.dot(delta,v)/scale);
   if(!segmentNearBounds(start,motion,tree,radius/scale,1))return null;
   return earliest((p,t)=>sweepHullMesh(p.mesh,p.start,p.end,p.basis,p.scale,fixed,pos,basis,scale,acceptEmbedded,t),limit);
  },
  sphere(pos,surfaceRadius){
   // The landing ring extends far above the planet. Near an oblique
   // horizon its body's enclosing box overlaps every triangle of the
   // pilot ship even at a safe altitude. Bound the entire fitted sweep.
   if(segmentGap(from,to,pos)>surfaceRadius+radius+1e-6)return null;
   return earliest(p=>sweepHullSphere(p.mesh,p.start,p.end,p.basis,p.scale,pos,surfaceRadius));
  }
 };
}

const pilotModelRadii=new WeakMap();
function pilotModelRadius(){
 const mesh=shipMesh(ship().model);
 if(!pilotModelRadii.has(mesh)){
  let squared=0;
  for(let i=0;i<mesh.p.length;i+=3)squared=Math.max(squared,mesh.p[i]**2+mesh.p[i+1]**2+mesh.p[i+2]**2);
  pilotModelRadii.set(mesh,Math.sqrt(squared)*pilotHullScale);
 }
 return pilotModelRadii.get(mesh);
}
// Gate admission asks about many short future steps. Reject empty space
// against a bounding sphere before assembling and sweeping the whole ship.
function probePilotSweep(from,to,craft,bound,vessel=false){
 const motion=V.sub(to,from);
 let fitted;
 // Traffic probes use the vessel's own hull, fittings and orientation.
 const assemble=()=>vessel||craft?.kind==='traffic'
  ?fittedShipSweep(from,to,part=>visitVesselSolids(craft,part))
  :fittedPilotSweep(from,to,craft);
 return {
  mesh(mesh,pos,basis,scale){
   const start=basis.map(v=>V.dot(V.sub(from,pos),v)/scale),delta=basis.map(v=>V.dot(motion,v)/scale);
   function near(node){
    return segmentNearBounds(start,delta,node,bound/scale,1)&&(!node.children||node.children.some(near));
   }
   if(!near(contactTree(mesh)))return null;
   fitted??=assemble();
   return fitted.mesh(mesh,pos,basis,scale);
  },
  sphere(pos,radius){
   if(segmentGap(from,to,pos)>radius+bound)return null;
   fitted??=assemble();
   return fitted.sphere(pos,radius);
  }
 };
}
// A turning vertex follows a circular arc plus the center’s drift. Linear
// motion shifts the chord but adds no curvature. The arc stays
// within r * angle² / 8 of its chord. Reject separated intervals, then
// bisect only those whose swept faces could touch. Unlike checking poses
// at fixed times, this also catches a tip passing through a thin plate.
function firstTurnContact(face,axis,angle,possible,limit,delta,travel){
 const reach=Math.max(V.len(face[0]),V.len(face[1]),V.len(face[2]));
 const turn=t=>{
  const c=Math.cos(angle*t),s=Math.sin(angle*t),shift=V.mul(delta,t);
  return face.map(p=>V.add(V.add(V.mul(p,c),V.mul(V.cross(axis,p),s)),V.add(shift,V.mul(axis,(1-c)*V.dot(axis,p)))));
 };
 function visit(lo,hi,a,b){
  const span=angle*(hi-lo);
  if(!possible(a,b,reach*span*span/8))return null;
  if(reach*span+travel*(hi-lo)<.00002)return lo;
  const mid=(lo+hi)/2,m=turn(mid);
  return visit(lo,mid,a,m)??visit(mid,hi,m,b);
 }
 return visit(0,limit,face,turn(limit));
}

function turningFaceTest(fixed,normal){
 const edges=tri=>tri.map((a,i)=>V.sub(tri[(i+1)%3],a));
 const sides=edges(fixed);
 return (a,b,pad)=>{
  function overlaps(n){
   const x=V.dot(n,fixed[0]),y=V.dot(n,fixed[1]),z=V.dot(n,fixed[2]),margin=pad*V.len(n);
   const p=V.dot(n,a[0]),q=V.dot(n,a[1]),r=V.dot(n,a[2]),u=V.dot(n,b[0]),v=V.dot(n,b[1]),w=V.dot(n,b[2]);
   return Math.max(x,y,z)+margin>=Math.min(p,q,r,u,v,w)&&Math.min(x,y,z)-margin<=Math.max(p,q,r,u,v,w);
  }
  if(!overlaps(normal))return false;
  const moving=edges(a),plane=V.cross(moving[0],moving[1]);
  if(!overlaps(plane))return false;
  for(const x of moving)for(const y of sides)if(!overlaps(V.cross(x,y)))return false;
  // In-plane edge normals separate coplanar details.
  return sides.every(side=>overlaps(V.cross(side,normal)))&&moving.every(side=>overlaps(V.cross(side,plane)));
 };
}

// Project a local tree node onto a world axis at both ends of the turn.
// Every interior point is bounded by the two boxes plus the arc sag.
function turnProjection(part,axis){
 const at=(offset,basis)=>{
  const [x,y,z]=basis.map(v=>V.dot(v,axis)*part.scale),base=V.dot(offset,axis);
  return (lo,hi)=>base+x*(x>0?hi[0]:lo[0])+y*(y>0?hi[1]:lo[1])+z*(z>0?hi[2]:lo[2]);
 };
 const a=at(part.offset,part.basis),b=at(part.turned,part.axes);
 return {min:node=>Math.min(a(node.hi,node.lo),b(node.hi,node.lo)),max:node=>Math.max(a(node.lo,node.hi),b(node.lo,node.hi))};
}

function pivotPilotSweep(center,start,end=center){
 const delta=V.sub(end,center),travel=V.len(delta);
 const a=cameraQuaternion(start),b=cameraQuaternion(flight.direction);
 const q=sphereFilmQuatProduct(b,[-a[0],-a[1],-a[2],a[3]]);
 const sin=Math.hypot(q[0],q[1],q[2]),angle=2*Math.atan2(sin,Math.abs(q[3]));
 const axis=V.mul(q.slice(0,3),(q[3]<0?-1:1)/sin);
 const {parts,radius}=fittedPilotSweep(center,center,{...flight,pos:center,direction:start});
 const arc=angle*radius,sag=arc*angle/8;
 const rotate=v=>mountToWorld(start.map(dir=>V.dot(v,dir)),[0,0,0],flight.direction,1);
 for(const part of parts){
  part.offset=V.sub(part.start,center);
  part.turned=V.add(delta,rotate(part.offset));part.axes=part.basis.map(rotate);
 }
 function test(part,lo,hi,accept,overlap,possible,limit){
  let first=null;
  const embedded=nearbyMeshFaces(contactTree(part.mesh),lo,hi,face=>{
   if(!accept(face))return;
   const tri=face.map(point=>mountToWorld(point,part.offset,part.basis,part.scale));
   const normal=V.cross(V.sub(tri[1],tri[0]),V.sub(tri[2],tri[0]));
   if(V.dot(normal,normal)<1e-16)return;
   // A pilot loaded across a surface must be able to back out. Ignore
   // the initial overlap only for this fitted part and obstacle.
   const fraction=firstTurnContact(tri,axis,angle,possible,first??limit,delta,travel);
   if(fraction===0&&overlap(tri))return true;
   if(fraction!==null)first=fraction;
  },accept);
  return embedded?-1:first;
 }
 return {
  mesh(mesh,pos,basis,scale){
   const origin=V.sub(pos,center),local=basis.map(v=>-V.dot(origin,v)/scale);
   const tree=contactTree(mesh);
   if(!segmentNearBounds(local,basis.map(v=>V.dot(v,delta)/scale),tree,radius/scale,1))return null;
   let first=null;
   for(const part of parts){
    const body=contactTree(part.mesh),lo=[],hi=[],bounds=[];
    for(let i=0;i<3;i++){
     const support=turnProjection(part,basis[i]);
     bounds.push(support);
     lo.push(local[i]+(support.min(body)-sag)/scale);
     hi.push(local[i]+(support.max(body)+sag)/scale);
    }
    // A nearby rock may fit entirely inside the ship's enclosing box,
    // clear of both wings. Reject those branches before unpacking faces.
    function shares(node,box,depth=0){
     for(let i=0;i<3;i++){
      if(bounds[i].max(box)+sag<(node.lo[i]-local[i])*scale||
         bounds[i].min(box)-sag>(node.hi[i]-local[i])*scale)return false;
     }
     if(depth===9||box instanceof ContactLeaf)return true;
     return shares(node,box.children[0],depth+1)||shares(node,box.children[1],depth+1);
    }
    let candidate=first;
    const embedded=nearbyMeshFaces(tree,lo,hi,face=>{
     const fixed=face.map(point=>mountToWorld(point,origin,basis,scale));
     const normal=V.cross(V.sub(fixed[1],fixed[0]),V.sub(fixed[2],fixed[0]));
     if(V.dot(normal,normal)<1e-16)return;
     const support=turnProjection(part,normal),plane=V.dot(normal,fixed[0]),pad=sag*V.len(normal);
     const accept=node=>support.max(node)>=plane-pad&&support.min(node)<=plane+pad;
     // In the pilot frame the obstacle translates as the axes turn.
     // Bound the second derivative of R(t)^T * (point - t * delta),
     // including the cross term from translation and angular velocity.
     const reach=Math.max(...fixed.map(V.len))+travel;
     const min=[],max=[],margin=(reach*angle+2*travel)*angle/8;
     for(let i=0;i<3;i++){
      const a=part.basis[i],b=part.axes[i],o=V.dot(a,part.offset);
      const x=V.dot(a,fixed[0]),y=V.dot(a,fixed[1]),z=V.dot(a,fixed[2]);
      const shift=V.dot(b,delta);
      const u=V.dot(b,fixed[0])-shift,v=V.dot(b,fixed[1])-shift,w=V.dot(b,fixed[2])-shift;
      min.push((Math.min(x,y,z,u,v,w)-o-margin)/part.scale);
      max.push((Math.max(x,y,z,u,v,w)-o+margin)/part.scale);
     }
     const time=test(part,min,max,accept,tri=>sweptTriangleContact(tri,fixed,[0,0,0],1,true),turningFaceTest(fixed,normal),candidate??1);
     if(time===-1)return true;
     if(time!==null)candidate=time;
    },node=>shares(node,body));
    if(!embedded)first=candidate;
   }
   return first===null?null:{distance:first*(travel||arc)};
  },
  sphere(pos,r){
   if(segmentGap(center,end,pos)>r+radius)return null;
   const origin=V.sub(pos,center),normal=V.unit(origin),distance=V.len(origin)-r-sag;
   const possible=(a,b,pad)=>{
    const normal=V.unit(V.sub(closestMineTriangle(origin,a),origin));
    const outside=p=>V.dot(normal,V.sub(p,origin))>r+pad;
    return !a.every(outside)||!b.every(outside);
   };
   let first=null;
   for(const part of parts){
    const local=part.basis.map(v=>V.dot(V.sub(origin,part.offset),v)/part.scale),reach=(r+arc+travel)/part.scale;
    const support=turnProjection(part,normal);
    const time=test(part,local.map(x=>x-reach),local.map(x=>x+reach),
     node=>support.max(node)>=distance,
     tri=>dist(closestMineTriangle(origin,tri),origin)<=r,possible,first??1);
    // An overlapping wing may turn away. If the ship is also drifting
    // deeper into the planet, let the translation sweep push it out.
    if(time===-1&&V.dot(delta,origin)>0)return {distance:0};
    if(time!==null&&time>=0)first=time;
   }
   return first===null?null:{distance:first*(travel||arc)};
  },
  stop(distance){
   // No translational impulse or hull damage when the helm reaches a stop.
   const fraction=Math.max(0,distance/(travel||arc)-.001/(travel+arc));
   const orientation=cameraBasis(sphereFilmSlerp(a,b,fraction));
   // The steerPilot bank is relative to the unbanked right axis. Retain
   // only the attained bank or holding the key winds up a phantom roll.
   const bank=flight.controlBank;
   if(bank&&!flight.auto){
    const [right,up]=flight.direction;
    const rest=V.cross(start[2],V.sub(V.mul(right,Math.cos(bank)),V.mul(up,Math.sin(bank))));
    flight.controlBank=Math.atan2(V.dot(rest,orientation[0]),V.dot(rest,orientation[1]));
   }
   const [x,y,z]=orientation[2];
   flight.yaw=Math.atan2(x,z);flight.pitch=Math.atan2(y,Math.hypot(x,z));
   flight.roll=deckRoll(orientation);flight.direction=orientation;
   return fraction;
  }
 };
}

// A wing tip can brush the frame early in a turn and be clear of it
// at the end of the tick. Subdivide only near solids. Each chord uses its
// midpoint attitude, with the actual fittings rotated into that pose.
function turningPilotSweep(from,to,start){
 if(!start)return fittedPilotSweep(from,to);
 const finish=flight.direction;
 const chord=Math.max(...start.map((v,i)=>dist(v,finish[i])))*pilotModelRadius();
 if(chord<.15)return fittedPilotSweep(from,to);
 const count=Math.min(12,Math.max(2,Math.ceil(chord/.45)));
 const a=cameraQuaternion(start),b=cameraQuaternion(finish),length=dist(from,to);
 const steps=[];
 function test(surface,args){
  for(let i=0;i<count;i++){
   if(!steps[i]){
    const pos=V.mix(from,to,(i+1)/count);
    const direction=cameraBasis(sphereFilmSlerp(a,b,(i+.5)/count));
    steps[i]=fittedPilotSweep(V.mix(from,to,i/count),pos,{...flight,pos,direction});
   }
   const hit=steps[i][surface](...args);
   if(hit)return {...hit,distance:i*length/count+hit.distance};
  }
  return null;
 }
 return {mesh:(...args)=>test('mesh',args),sphere:(...args)=>test('sphere',args)};
}
// These structures have no flight AI. The gate watch holds its heading
// while the range batteries rotate. Draw and strike the same surface.
function fixedWatch(e){return e.gateWatch||e.wagerPlatform!=null}
function watchSurface(e,visit,t=worldClock){
 const hull=e.gateWatch?shipMesh(e.model):Landmarks.platform();
 const axes=e.gateWatch?V.basis(e.yaw,e.pitch,e.roll||0):V.basis(t*.04);
 return visit(hull,e.pos,axes,e.scale);
}
function watchRadius(e){
 return watchSurface(e,(hull,pos,axes,size)=>contactTree(hull).radius*size);
}
function sweepFlightSolids(from,to,dt=0,probe=null,startBasis=null){
 const travel=dist(from,to),moving=travel>1e-6,route=probe?.route;
 // A ship coasting against a rim can move centimetres while a wing
 // swings decimetres. Midpoint attitudes alone miss those contacts.
 const turnThreshold=!probe&&startBasis?Math.max(1e-9,travel/(2*pilotModelRadius())):Infinity;
 const turning=startBasis?.some((v,i)=>dist(v,flight.direction[i])>turnThreshold);
 const pilotBound=route?probe.radius:Math.max(16,pilotModelRadius()+4,probe?.radius||0);
 let sweep=null,first=null,movingHit=null;
 // The field index holds every rock by a wider bound than the one tested below.
 for(const e of probe?.solids||nearbyFlightScene(from,travel+pilotBound)){
  if(e.dead||e===probe?.craft)continue;
  // Route sweeps share the flight collision surfaces, but encounter
  // moving vessels separately, in their relative frame.
  // Foundry fragments move with traffic. Registry and artifact wrecks
  // stay solid after looting, just like their visible hull and beam target.
  const wreck=hullWreck(e)&&!e.foundryWreck&&!e.burialSerial&&!e.cargoDepot;
  const watch=fixedWatch(e);
  if(route&&!watch&&!wreck&&e.kind!=='ring'&&e.kind!=='rock'&&e.kind!=='planet'&&e.kind!=='station'&&e.kind!=='gate'&&e.kind!=='lane'&&
    !e.oreAid&&!e.supplyArm&&!hasStrikeGeometry(e))continue;
  const port=hasFixedBerth(e),ring=e.oreAid||e.kind==='gate'||e.kind==='lane'||e.kind==='ring',rock=e.kind==='rock',slip=e.kind==='kesselFrame';
  const strike=hasStrikeGeometry(e),receiver=e.surveySite||e.surveyRecorder,derelict=wreck||e.collectorFragment||e.cargoDepot||e.recoveryLog||e.burialSerial&&e.kind==='wreck';
  const trial=e.trialGate!==undefined||e.wagerGate!==undefined||e.wagerSurveyGate!==undefined,collar=fracturedDigCollar(e);
  const wickPiece=e.wickPart!==undefined,globe=!port&&e.kind==='planet';
  const station=!port&&e.kind==='station'&&e.special!=='arch';
  if(!watch&&!globe&&!station&&!e.plasmaBattery&&!e.lairFeed&&!e.arrayInstallation&&!e.cedarGenerator&&!e.supplyArm&&!trial&&!collar&&!wickPiece&&!strike&&!port&&!ring&&!rock&&!slip&&!receiver&&!derelict&&!e.wardRig&&!e.crossingMarker&&!e.weatherRelay&&!isBorderHardware(e)&&!isFreightCase(e))continue;
  const bound=watch?watchRadius(e):wickPiece?wickHullRadius(e):e.supplyArm?3.3*e.scale:trial?e.scale*1.41:strike?strikeRadius(e):
   (wreck||e.recoveryLog)?contactTree(shipMesh(e.model)).radius*e.scale:isBorderHardware(e)?e.scale*3:
   (e.acousticArray||e.acousticSample||e.claimWreck||e.routeRecorder||e.exchangeRelay)?e.r:isFreightCase(e)?2*e.scale:
   receiver?e.scale*3.5:collar?45:port?berthOuterRadius(e):ring?transitFrameRadius(e):
   rock?Math.max(e.r||0,e.scale*4):globe?e.r:station?Math.max(e.r*1.5,5*(e.scale||1)):e.r+3;
  if(dist(from,e.pos)>bound+travel+pilotBound+(e.collectorFragment?V.len(e.vel)*dt:0))continue;
  if(dt>0&&!probe&&(e.bellStation||e.collectorFragment)){
   const hit=e.collectorFragment?movingCollectorContact(e,from,to,dt):bellHoistContact(e,from,to,dt,pilotBound);
   if(hit&&(!movingHit||hit.fraction<movingHit.fraction))movingHit=hit;
   if(e.collectorFragment)continue;
  }
  // Even a completely still pilot holds the doors and can be hit by a hoist.
  if(!moving&&!turning){
   if(port)berthPilotContact(e,from,to,travel,null,dt===0,!probe);
   continue;
  }
  sweep??=probe?probePilotSweep(from,to,probe.craft,probe.radius||pilotBound,route):
   turning?pivotPilotSweep(from,startBasis,to):turningPilotSweep(from,to,startBasis);
  let hit;
  if(watch)hit=watchSurface(e,sweep.mesh);
  else if(globe)hit=sweep.sphere(e.pos,bound);
  else if(trial)hit=sweep.mesh(Landmarks.wagerFrame(),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
  else if(e.plasmaBattery)hit=choirDefenseSurface(e,sweep.mesh);
  else if(e.lairFeed)hit=sweep.mesh(lairFeedMesh(e),e.pos,V.basis(e.yaw,e.pitch,e.roll),1);
  else if(e.arrayInstallation)hit=arraySurface(e,sweep.mesh);
  else if(e.cedarGenerator)hit=sweep.mesh(Landmarks.cedarGenerator(),e.pos,V.basis(e.yaw,e.pitch,e.roll),1);
  else if(e.supplyArm)hit=loadingArmContact(e,sweep.mesh);
  else if(strike)hit=strikeContact(e,sweep.mesh);
  else if(port)hit=berthPilotContact(e,from,to,travel,sweep,dt===0,!probe,pilotBound);
  else if(station)hit=e.beckford?sweep.mesh(Landmarks.collectionStation(),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.r*.82):berthBodyContact(e,sweep.mesh);
  else if(ring)hit=transitPilotContact(e,sweep);
  else if(e.crossingMarker)hit=sweep.mesh(crossingMarkerMesh(e),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
  else if(e.wardRig)hit=sweep.mesh(Landmarks.ward(e.wardRig),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
  else if(e.weatherRelay)hit=sweep.mesh(Landmarks.freightWeatherRelay(),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
  else if(isBorderHardware(e))hit=sweep.mesh(borderHardwareMesh(e),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
  else if(e.collectorFragment)hit=collectorSurface(e,sweep.mesh);
  else if(derelict)hit=derelictSurface(e,sweep.mesh);
  else if(isFreightCase(e))hit=sweep.mesh(freightCaseMesh(e),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
  else if(collar)hit=digQuarterContact(e,sweep.mesh);
  else if(wickPiece)hit=wickHullContact(e,sweep.mesh);
  else if(receiver)hit=surveyHardwareContact(e,sweep.mesh);
  else if(rock)hit=sweep.mesh(asteroidMesh(e),e.pos,asteroidBasis(e),e.scale);
  else hit=sweep.mesh(kesselFrameMesh(e),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.r);
  if(probe&&!route&&hit)return true;
  if(hit&&(!first||hit.distance<first.distance))first=hit;
 }
 if(route)return first;
 if(probe)return false;
 if(turning&&first&&(!moving||!movingHit||first.distance<=movingHit.fraction*travel)){
  const fraction=sweep.stop(first.distance);
  // Hold the attained attitude and finish the remaining translation.
  // A glancing turn can slide past. A continuing inward velocity still
  // meets the normal swept impact, including fitting and damage checks.
  if(moving)return sweepFlightSolids(V.mix(from,to,fraction),to,dt*(1-fraction));
  first=null;
 }
 if(movingHit&&(!first||movingHit.fraction*travel<first.distance)){
  flight.vel=V.sub(flight.vel,movingHit.velocity);
  resolveHullImpact(movingHit.start,V.unit(V.sub(to,movingHit.start)),movingHit.hit);
  flight.vel=V.add(flight.vel,movingHit.velocity);
 }else if(first)resolveHullImpact(from,V.unit(V.sub(to,from)),first);
}
