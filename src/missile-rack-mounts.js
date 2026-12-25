'use strict';
// Coordinates in a rack frame are metres: +Y faces away from the keel and
// +Z follows the ship's thrust axis. The upper and lower pilot rows share a rail.
const portableRackSeats=new WeakMap();
let portableRackSerial=0;
function fitPortableRack(mesh,socket,scale,size,spec,roundSize,player){
 let seats=portableRackSeats.get(socket);if(!seats){seats=new Map();portableRackSeats.set(socket,seats)}
 const key=[scale,size,spec.kind,spec.tier,roundSize,player].join('/');
 if(seats.has(key))return seats.get(key);
 const forward=[0,0,1],across=V.cross(socket.normal,forward);
 const right=V.len(across)>.001?V.unit(across):[-1,0,0],up=V.cross(forward,right),basis=[right,up,forward];
 const tree=contactTree(mesh),round=Items.projectile(spec),projectile=contactTree(round);
 const rowHeight=player&&spec.kind!=='torpedo'?Math.max(.19,(projectile.hi[1]-projectile.lo[1])*roundSize+.008):0;
 const halfRound=Math.max(-projectile.lo[0],projectile.hi[0])*roundSize;
 const halfRail=(spec.kind==='torpedo'?.45:.675)*size;
 const halfCorridor=halfRound+(player&&spec.kind!=='torpedo'?.115:0);
 const stroke=player?.85:.72,sweepBack=projectile.lo[2]*roundSize-stroke;
 const width=Math.max(halfRail,halfCorridor),panels=[];
 const local=point=>{const d=V.sub(point,socket.surface);return basis.map(axis=>V.dot(d,axis)*scale)};
 function visit(node){
  const minX=right[0]*(right[0]>0?node.lo[0]:node.hi[0])+right[1]*(right[1]>0?node.lo[1]:node.hi[1])-V.dot(right,socket.surface);
  const maxX=minX+Math.abs(right[0])*(node.hi[0]-node.lo[0])+Math.abs(right[1])*(node.hi[1]-node.lo[1]);
  if(minX*scale>width||maxX*scale< -width||(node.hi[2]-socket.surface[2])*scale<Math.min(sweepBack,-1.5*size))return;
  if(node.children){for(const child of node.children)visit(child);return}
  for(const face of node.faces)panels.push(face.map(local));
 }
 visit(tree);
 function clip(panel,x,z0,z1){
  let p=clipGunShoePolygon(clipGunShoePolygon(panel,0,1,x),0,-1,x);
  p=clipGunShoePolygon(p,2,-1,-z0);return Number.isFinite(z1)?clipGunShoePolygon(p,2,1,z1):p;
 }
 function outside(x,z0,z1){
  let peak=-Infinity;
  for(const panel of panels)for(const p of clip(panel,x,z0,z1))peak=Math.max(peak,p[1]);
  return peak;
 }
 // Clear the carriage plate, its rear boss, and every fin from the back of
 // the reload stroke to a point beyond the bow. A center ray misses wingtips.
 const lift=.012+Math.max(outside(halfRail,-1.5*size,1.5*size)+.57*size,
  outside(.25*size,-.9*size,-.1*size)+.655*size,
  outside(halfCorridor,sweepBack,Infinity)-projectile.lo[1]*roundSize);
 const base=Items.launcherRack(spec);
 const shell={p:base.p.slice(),n:base.n.slice(),c:base.c.slice(),e:base.e.slice()};
 const feet=[],braces=[];
 // Weld three brackets to the carriage. Each lands on one continuous
 // exterior hull triangle, including on a small or disconnected wing.
 // Past the end of a tapered nacelle, the next exposed panel can be the far
 // side of the hull. Keep each bracket shorter than the rack it carries,
 // unless the clear firing path leaves no hull that close at any station.
 for(const reach of [3*size,Infinity])if(!feet.length)for(const z of [-.85,0,.85]){
  let best=null,largest=0;
  for(const panel of panels){
   const patch=clip(panel,Math.min(halfRail,.33*size),(z-.24)*size,(z+.24)*size);
   if(patch.length<3)continue;
   if(patch.some(p=>lift-p[1]>reach))continue;
   let area=0;
   for(let i=0;i<patch.length;i++){const a=patch[i],b=patch[(i+1)%patch.length];area+=a[0]*b[2]-a[2]*b[0]}
   if(Math.abs(area)<1e-9||Math.abs(area)<=largest)continue;
   const center=V.mul(patch.reduce((sum,p)=>V.add(sum,p),[0,0,0]),1/patch.length);
   const probe=mountToWorld(V.add(center,[0,.0001,0]),socket.surface,basis,1/scale);
   if(meshContact(mesh,probe,up))continue;
   largest=Math.abs(area);best=patch.map(p=>V.mix(p,center,.01));
  }
  if(!best)continue;
  const lower=best.map(p=>[p[0]/size,(p[1]-lift-.009)/size,p[2]/size]);
  const upper=best.map(p=>[p[0]/size,-.52,p[2]/size]);
  const inside=V.mul([...lower,...upper].reduce((sum,p)=>V.add(sum,p),[0,0,0]),.5/lower.length);
  if(inside[1]<-.68){
   // Test the whole brace envelope across the local slope. A clear centre
   // alone would let the outboard strut disappear through a wing shoulder.
   const span=halfRail/size-.09;
   const peak=outside(halfRail,(inside[2]-.10)*size,(inside[2]+.10)*size);
   const heel=[inside[0],(peak-lift)/size+.08,inside[2]];
   if(heel[1]<-.79)braces.push({heel,span});
  }
  function face(a,b,c){
   let n=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));if(V.len(n)<.9)return;
   if(V.dot(n,V.sub(a,inside))<0){[b,c]=[c,b];n=V.mul(n,-1)}
   shell.p.push(...a,...b,...c);shell.n.push(...n,...n,...n);
   for(let i=0;i<3;i++){shell.c.push(.27,.32,.35);shell.e.push(0)}
  }
  for(let i=1;i<lower.length-1;i++)face(lower[0],lower[i],lower[i+1]);
  for(let i=0;i<lower.length;i++){const j=(i+1)%lower.length;face(lower[i],lower[j],upper[i]);face(upper[i],lower[j],upper[j])}
  feet.push(lower);
 }
 const guides=Items.launcherGuides(round,size,roundSize,rowHeight,stroke,braces);
 for(const key of ['p','n','c','e'])shell[key].push(...guides[key]);
 const seat={basis,offset:V.add(socket.surface,V.mul(up,lift/scale)),surface:socket.surface,
  key:'portable-missile-seat-'+(++portableRackSerial),model:()=>shell,feet,rowHeight};
 seats.set(key,seat);return seat;
}
function portableRackFrame(model,origin,axes,scale,side,size,spec,roundSize,player=false,mesh=shipMesh(model)){
 const seat=fitPortableRack(mesh,fixedSocket(model,0,side,mesh),scale,size,spec,roundSize,player);
 return {...seat,pos:mountToWorld(seat.offset,origin,axes,scale),
  surface:mountToWorld(seat.surface,origin,axes,scale),basis:seat.basis.map(axis=>worldWeaponAxis(axis,axes))};
}
