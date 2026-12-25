'use strict';
// Locate the deck and keel on the same mesh used to draw and collide with the ship.
// The mounting shoe spans 1.25 by 1.05 model units at the gun's .36 metre scale.
const gunShoeCorners=[[-1,-1],[1,1],[-1,1],[1,-1],[0,-1],[0,1],[-1,0],[1,0],[0,0]];
function gunShoeError(mesh,seat,scale,limit=.15){
 let error=0;
 const inward=V.mul(seat.normal,-1),lift=.18/scale;
 for(const [x,z] of gunShoeCorners){
  const point=mountToWorld([x*.225/scale,0,z*.189/scale],seat.surface,seat.basis,1);
  const hit=meshContact(mesh,V.add(point,V.mul(seat.normal,lift)),inward,lift+limit/scale);
  if(!hit)return Infinity;
  error=Math.max(error,Math.abs(hit.distance-lift)*scale);
  if(error>limit)return Infinity;
 }
 return error;
}
function gunShoeSeat(mesh,seat,side,previous=[],turret=false){
 let closest=seat,bestFit=gunShoeError(mesh,seat,pilotHullScale);
 if(bestFit<=.022)return seat;
 // Keep a turret's original fore/aft firing lines when moving its foot onto a
 // broader panel. An adjoining cargo pod can mask the same bearing a few cm away.
 const bearings=turret?[pilotHullScale,3].flatMap(scale=>[-1,1].map(z=>{
  const direction=[0,0,z],pivot=V.add(seat.surface,V.mul(seat.normal,.19/scale));
  return {scale,direction,blocked:!!meshContact(mesh,pivot,direction)};
 })):[];
 const bounds=contactTree(mesh),startY=side>0?bounds.hi[1]+1:bounds.lo[1]-1,down=[0,-side,0];
 for(const radius of [.045,.09,.15,.22,.31,.42]){
  let best=null,bestCost=Infinity;
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,start=[seat.surface[0]+Math.cos(a)*radius,startY,seat.surface[2]+Math.sin(a)*radius];
   const hit=meshContact(mesh,start,down);if(!hit)continue;
   const surface=V.add(start,V.mul(down,hit.distance)),normal=hit.normal;
   const alignment=V.dot(normal,seat.normal),cost=dist(surface,seat.surface)+.3*(1-alignment);
   if(alignment<.78||cost>=bestCost||previous.some(p=>dist(surface,p)<.20))continue;
   const up=V.mul(normal,side),reference=Math.abs(up[2])>.97?[1,0,0]:[0,0,1];
   const right=V.unit(V.cross(up,reference)),candidate={surface,normal,basis:[right,up,V.cross(right,up)]};
   const gap=gunShoeError(mesh,candidate,pilotHullScale);
   if(!Number.isFinite(gap)||meshContact(mesh,V.add(surface,V.mul(normal,.001)),normal))continue;
   if(bearings.some(({scale,direction,blocked})=>!!meshContact(mesh,V.add(surface,V.mul(normal,.19/scale)),direction)!==blocked))continue;
   if(gap<=.022){best=candidate;bestCost=cost}
   else if(gap+cost*.04<bestFit){closest=candidate;bestFit=gap+cost*.04}
  }
  if(best)return best;
 }
 return closest;
}
// Clip the actual hull triangles to the rectangular shoe. Keeping each lower
// face on its own panel preserves sharp steps and openings between wing ribs.
const gunShoeCastings=new WeakMap();
let gunShoeSerial=0;
function clipGunShoePolygon(polygon,axis,sign,limit){
 const clipped=[];
 for(let i=0;i<polygon.length;i++){
  const a=polygon[i],b=polygon[(i+1)%polygon.length],da=limit-sign*a[axis],db=limit-sign*b[axis];
  if(da>=0)clipped.push(a);
  if((da<0)!==(db<0))clipped.push(V.mix(a,b,da/(da-db)));
 }
 return clipped;
}
function gunShoeCasting(mesh,seat,scale,ventral){
 let byScale=gunShoeCastings.get(seat);if(!byScale){byScale=new Map();gunShoeCastings.set(seat,byScale)}
 if(byScale.has(scale))return byScale.get(scale);
 const basis=[V.mul(seat.basis[0],ventral?-1:1),seat.normal,seat.basis[2]];
 const halfX=.225,halfZ=.189,reach=.43/scale,panels=[];
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
 let singleFlatPanel=false;
 function visit(node){
  if(node.lo.some((v,i)=>v>seat.surface[i]+reach||node.hi[i]<seat.surface[i]-reach))return;
  if(node.children){for(const child of node.children)visit(child);return}
  for(const face of node.faces){
   if(face.lo.some((v,i)=>v>seat.surface[i]+reach||face.hi[i]<seat.surface[i]-reach))continue;
   let polygon=face.map(point=>{const delta=V.sub(point,seat.surface);return basis.map(axis=>scale*V.dot(delta,axis))});
   for(const [axis,limit] of [[0,halfX],[2,halfZ]]){
    polygon=clipGunShoePolygon(clipGunShoePolygon(polygon,axis,1,limit),axis,-1,limit);
    if(!polygon.length)break;
   }
   polygon=clipGunShoePolygon(clipGunShoePolygon(polygon,1,1,.035),1,-1,.21);
   let area=0;
   for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length];area+=a[0]*b[2]-a[2]*b[0]}
   if(Math.abs(area)<1e-9)continue;
   const center=V.mul(polygon.reduce((sum,point)=>V.add(sum,point),[0,0,0]),1/polygon.length);
   const outside=mountToWorld(V.add(center,[0,.0003,0]),seat.surface,basis,1/scale);
   if(meshContact(mesh,outside,seat.normal,(.22-center[1])/scale))continue;
   // Keep the metal lip just inside its supporting panel at hard silhouette edges.
   if(area<0)polygon.reverse();
   const foot=polygon.map(v=>V.mix(v,center,.0005));
   if(Math.abs(area)>.999999*8*halfX*halfZ&&polygon.every(point=>point[1]>=-.021&&point[1]<.035))singleFlatPanel=true;
   for(const point of polygon)for(let k=0;k<3;k++){
    low[k]=Math.min(low[k],point[k]);high[k]=Math.max(high[k],point[k]);
   }
   panels.push({polygon,foot});
  }
 }
 visit(contactTree(mesh));
 let casting=null;
 // The shoulder of a heavy escort gun surrounds the hinge. Fit a
 // taller continuous shoe so the breech clears the skin even at rest.
 const pedestal=mesh.escortDrive?.105:0;
 if(panels.length&&(!singleFlatPanel||pedestal)){
  const base=Items.mountBase(),fitted={fittedMetal:true,p:base.p.slice(),n:base.n.slice(),c:base.c.slice(),e:base.e.slice()};
  const rise=pedestal+Math.max(0,high[1]-.004),pivot=.19+rise;
  const bottom=v=>[v[0]/.36,(v[1]-pivot-.012)/.36,v[2]/.36];
  // A narrow strut meets the full shoe by widening towards the top flange.
  const top=v=>[v[0]*.625/Math.max(.001,v[0]<0?-low[0]:high[0]),-.54,
                v[2]*.525/Math.max(.001,v[2]<0?-low[2]:high[2])];
  function triangle(a,b,c){
   const normal=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));if(V.len(normal)<.9)return;
   fitted.p.push(...a,...b,...c);fitted.n.push(...normal,...normal,...normal);
   for(let vertex=0;vertex<3;vertex++){fitted.c.push(.24,.29,.32);fitted.e.push(0)}
  }
  const perimeter=new Map(),pointKey=v=>v.map(n=>Math.round(n*1e6)).join(',');
  for(const {polygon,foot} of panels){
   for(let i=1;i<foot.length-1;i++)triangle(bottom(foot[0]),bottom(foot[i]),bottom(foot[i+1]));
   for(let i=0;i<foot.length;i++){
    const j=(i+1)%foot.length,ka=pointKey(polygon[i]),kb=pointKey(polygon[j]);
    const key=ka<kb?ka+'/'+kb:kb+'/'+ka;
    if(perimeter.has(key))perimeter.delete(key);else perimeter.set(key,[foot[i],foot[j]]);
   }
  }
  for(const [a,b] of perimeter.values()){
   triangle(top(a),bottom(b),bottom(a));triangle(top(a),top(b),bottom(b));
  }
  casting={key:'fitted-gun-shoe-'+(++gunShoeSerial),model:()=>fitted,rise};
  if(pedestal)casting.stop=escortGunStop(mesh,seat,scale,pivot,ventral);
 }
 byScale.set(scale,casting);return casting;
}
// Test the muzzle shroud as well as the bore. Work in the local casting
// frame so a loaded aim, a banked turn and the first shot all agree.
function escortGunStop(mesh,seat,scale,height,ventral){
 const pivot=V.add(seat.surface,V.mul(seat.normal,height/scale)),up=seat.normal;
 const sign=ventral?-1:1;
 // Stowed and settled guns ask for the same bearing every frame. Only a
 // new one needs the hull rays. Keep room for a wing sharing this casting.
 const settled=new Map();
 return local=>{
  const key=local.join(),known=settled.get(key);
  if(known)return known.slice();
  if(settled.size>=32)settled.delete(settled.keys().next().value);
  const clear=stop(local);
  settled.set(key,clear.slice());return clear;
 };
 function stop(local){
  const yaw=Math.atan2(local[0],local[2]),x=Math.sin(yaw),z=Math.cos(yaw);
  const right=worldWeaponAxis([z,0,-x],seat.basis);
  const pitch=sign*Math.asin(clamp(local[1],-1,1));
  // The physical depression stop keeps the recoil slide off its own
  // casting. Check adjacent engine pods and fins separately.
  let elevation=Math.max(-.16,pitch);
  for(;;){
   const c=Math.cos(elevation),candidate=pitch===elevation?local:[x*c,sign*Math.sin(elevation),z*c];
   if(elevation>=Math.PI/2)return candidate;
   const axis=worldWeaponAxis(candidate,seat.basis);
   const down=V.unit(V.sub(V.mul(axis,V.dot(up,axis)),up));
   const under=V.add(pivot,V.mul(down,.167/scale));
   const blocked=pos=>meshContact(mesh,pos,axis,.735/scale);
   if(!blocked(pivot)&&!blocked(under)&&!blocked(V.add(under,V.mul(right,.087/scale)))&&
     !blocked(V.add(under,V.mul(right,-.087/scale))))return candidate;
   elevation=Math.min(Math.PI/2,elevation+Math.PI/36);
  }
 }
}
const turretSockets=new WeakMap();
function turretSocket(model,slot,mesh=shipMesh(model)){
 if(!turretSockets.has(mesh))turretSockets.set(mesh,[]);
 const sockets=turretSockets.get(mesh);if(sockets[slot])return sockets[slot];
 const {lo,hi}=contactTree(mesh),side=slot%2?-1:1,down=[0,-side,0];
 const pair=Math.floor(slot/2),deck=[[0,.23],[-.40,.55],[.42,.63],[-.64,.31],[.64,.36]][pair%5];
 const width=hi[0]-lo[0],depth=hi[2]-lo[2],center=(lo[0]+hi[0])*.5;
 const pad=mesh.turretPads?.[slot];
 let best=null;
 // Favor a broad, level panel near the desired longitudinal station. Some
 // silhouettes have a gap there (twin booms or cargo pods).
 for(const dz of [0,-.08,.08,-.17,.17])for(const dx of [0,-.11,.11,-.24,.24]){
  const x=pad?pad[0]+width*dx:center+width*(deck[0]*.5+dx),z=pad?pad[1]+depth*dz:lo[2]+depth*(deck[1]+dz);
  const start=[x,side>0?hi[1]+1:lo[1]-1,z],hit=meshContact(mesh,start,down);
  if(!hit)continue;
  const surface=V.add(start,V.mul(down,hit.distance));
  if(meshContact(mesh,V.add(surface,V.mul(hit.normal,.001)),hit.normal))continue;
  const slope=1-side*hit.normal[1],score=3*(Math.abs(dx)+Math.abs(dz))+slope;
  if(!best||score<best.score)best={surface,normal:hit.normal,score};
 }
 // An imported mesh can consist entirely of disconnected parts far from its center.
 if(!best){
  const points=mesh.p;let outer=0;
  for(let i=3;i<points.length;i+=3)if(side*points[i+1]>side*points[outer+1])outer=i;
  best={surface:points.slice(outer,outer+3),normal:[0,side,0]};
 }
 const up=V.mul(best.normal,side),reference=Math.abs(up[2])>.97?[1,0,0]:[0,0,1];
 const right=V.unit(V.cross(up,reference));
 return sockets[slot]=gunShoeSeat(mesh,{surface:best.surface,normal:best.normal,basis:[right,up,V.cross(right,up)]},side,[],true);
}
const fixedSockets=new WeakMap();
function fixedSocket(model,slot,launcher=false,mesh=shipMesh(model)){
 const id=launcher||slot;
 let sockets=fixedSockets.get(mesh);if(!sockets){sockets=new Map();fixedSockets.set(mesh,sockets)}
 if(sockets.has(id))return sockets.get(id);
 const {lo,hi}=contactTree(mesh),width=hi[0]-lo[0],depth=hi[2]-lo[2];
 const preferred=mesh.hardpoints?.[slot];
 const pad=launcher===true?mesh.launcherPads?.port:launcher==='starboard'?mesh.launcherPads?.starboard:launcher==='tractor'?mesh.tractorPad:null;
 const x=pad?.[0]??(launcher?lo[0]+width*(launcher==='tractor'||launcher==='thruster'?.5:launcher==='shield'?.70:launcher==='mine'?.28:launcher==='countermeasure'?.75:launcher==='starboard'?.83:.17):preferred?.[0]??lo[0]+width*(slot%2?.68:.32));
 const z=pad?.[1]??(launcher?lo[2]+depth*(launcher==='tractor'?.78:launcher==='thruster'?.15:launcher==='shield'?.4:launcher==='mine'||launcher==='countermeasure'?.22:.66):preferred?.[2]??lo[2]+depth*(.72-.115*Math.floor(slot/2)));
 const sign=launcher?-1:1,down=[0,-sign,0];let best=null;
 // A ventral rack on a thin wing still needs clearance from the gun feet above it.
 const gunCount=launcher?Math.max(0,...U.ships.filter(h=>h.model===model).map(h=>h.mounts)):slot;
 const previous=Array.from({length:gunCount},(_,i)=>fixedSocket(model,i,false,mesh).surface);
 if(launcher==='mine'||launcher==='countermeasure')previous.push(fixedSocket(model,0,'shield').surface);
 if(launcher==='shield'||launcher==='mine'||launcher==='countermeasure')previous.push(fixedSocket(model,0,'thruster').surface,fixedSocket(model,0,true).surface,turretSocket(model,1).surface);
 function probe(px,pz){
  // A more distant point cannot win once its distance alone exceeds
  // the best score. The other terms penalize tilt and overlap.
  const offset=Math.hypot(px-x,pz-z);
  if(best&&offset>best.score+1e-12)return;
  const start=[px,sign>0?hi[1]+1:lo[1]-1,pz],hit=meshContact(mesh,start,down);
  if(!hit)return;
  const surface=V.add(start,V.mul(down,hit.distance)),normal=hit.normal;
  if(meshContact(mesh,V.add(surface,V.mul(normal,.001)),normal,.24))return;
  const seat=meshContact(mesh,V.add(surface,V.mul(normal,.1)),V.mul(normal,-1),.102);
  if(!seat||Math.abs(seat.distance-.1)>.002)return;
  const gap=previous.reduce((near,other)=>Math.min(near,dist(surface,other)),Infinity);
  const score=offset+.28*(1-normal[1]*sign)+Math.max(0,.25-gap)*12;
  if(!best||score<best.score)best={surface,normal,score};
 }
 for(const dx of [0,-.06,.06,-.15,.15])for(const dz of [0,-.05,.05,-.12,.12])probe(x+width*dx,z+depth*dz);
 // Imported ships can have disconnected bodies. A vertical ray through a triangle centroid
 // still finds an exterior face if all nominal mounting stations are empty.
 if(!best)for(let i=0;i<mesh.p.length;i+=9)probe((mesh.p[i]+mesh.p[i+3]+mesh.p[i+6])/3,(mesh.p[i+2]+mesh.p[i+5]+mesh.p[i+8])/3);
 if(!best){
  for(let i=0;i<mesh.p.length;i+=9){
   const a=mesh.p.slice(i,i+3),b=mesh.p.slice(i+3,i+6),c=mesh.p.slice(i+6,i+9);
   let normal=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));if(V.len(normal)<.99)continue;
   if(normal[1]*sign<0)normal=V.mul(normal,-1);
   const surface=V.mul(V.add(a,V.add(b,c)),1/3),score=Math.hypot(surface[0]-x,surface[2]-z);
   if(!best||score<best.score)best={surface,normal,score};
  }
 }
 const up=best.normal,right=V.unit(V.cross(up,Math.abs(up[2])>.98?[0,1,0]:[0,0,1]));
 const base={surface:best.surface,normal:up,basis:[right,up,V.cross(right,up)]};
 const socket=launcher?base:gunShoeSeat(mesh,base,1,previous);sockets.set(id,socket);return socket;
}
function weaponSocketFrame(model,slot,turret,pos,basis,scale,mesh,mountedSocket){
 const body=mesh||shipMesh(model),socket=mountedSocket||(turret?turretSocket(model,slot,body):fixedSocket(model,slot,false,body));
 const shoe=gunShoeCasting(body,socket,scale,socket.ventral||turret&&!socket.bore&&slot%2===1),deck=mountToWorld(socket.surface,pos,basis,scale);
 // The socket is the barrel pivot. The underside of the mount sits on the deck.
 return {shoe,anchor:V.add(deck,V.mul(worldWeaponAxis(socket.normal,basis),.19+(shoe?.rise||0))),basis:socket.basis.map(axis=>worldWeaponAxis(axis,basis))};
}
function turretHullMask(model,slot,scale,localAxis,distance=Infinity,mesh=shipMesh(model),socket=turretSocket(model,slot,mesh)){
 const shoe=gunShoeCasting(mesh,socket,scale,!socket.bore&&slot%2===1);
 const pivot=V.add(socket.surface,V.mul(socket.normal,(.19+(shoe?.rise||0))/scale));
 return !!meshContact(mesh,pivot,localAxis,distance/scale);
}
function playerSocket(slot,turret,craft=flight){return weaponSocketFrame(ship().model,slot,turret,craft.pos,craft.direction,pilotHullScale)}
function equipmentAimBasis(axis,hullBasis,ventral=false){
 const up=V.mul(hullBasis[1],ventral?-1:1);let right=V.cross(up,axis);if(V.len(right)<.001)right=hullBasis[0];right=V.unit(right);return [right,V.unit(V.cross(axis,right)),axis];
}
// Both the ray and swept-hull visitors consume a uniform world scale.
// Keep the standard receiver immutable and transform the compact build once.
const escortReceivers=new WeakMap();
function escortReceiver(weapon){
 const mesh=Items.mountedWeapon(weapon);
 if(!escortReceivers.has(mesh)){
  const scale=[.314,.29,.225],p=mesh.p.map((v,i)=>v*scale[i%3]),n=mesh.n.slice();
  for(let i=0;i<n.length;i+=3){
   const normal=V.unit([n[i]/scale[0],n[i+1]/scale[1],n[i+2]/scale[2]]);
   for(let j=0;j<3;j++)n[i+j]=normal[j];
  }
  escortReceivers.set(mesh,{...mesh,p,n});
 }
 return escortReceivers.get(mesh);
}
// The lug hangs square to the bore, so it swings forward as the breech
// drops. The strut leans from a joint inside the hollow turntable to that
// lug, clear of the housing at every pitch the mount allows.
function mountStrut(anchor,seat,up,forward,axis,right,short){
 const rise=V.dot(axis,up),run=V.dot(axis,forward),stage=.36*.22;
 const pin=V.add(anchor,V.mul(V.sub(V.mul(forward,rise),V.mul(up,run)),short?.25:.305));
 const foot=V.add(seat,V.add(V.mul(up,-.18),V.mul(forward,(short?.13:.08)*rise)));
 const span=V.sub(pin,foot),length=V.len(span),y=V.mul(span,1/length);
 // Keep a bare length of rod under the housing. A closed strut stows its
 // one stage inside the base, which is .19 m deep.
 const sleeves=Math.max(1,Math.floor((length-(short?.1:.13))/stage)),reach=Math.max(length,sleeves*stage);
 return {pin,sleeves,sleeveFoot:V.sub(pin,V.mul(y,reach)),rod:Math.max(2,Math.ceil((reach-sleeves*stage+.012)/.036)),
  basis:[right,y,V.cross(right,y)]};
}
function renderArticulatedWeapon(index,anchor,axis,center,hullBasis,ventral=false,r=renderer,shoe=null,writ=false,lift=0){
 const up=V.mul(hullBasis[1],ventral?-1:1),planar=V.sub(axis,V.mul(up,V.dot(axis,up))),yawAxis=V.len(planar)>.001?V.unit(planar):hullBasis[2];
 const base=ventral?[V.mul(hullBasis[0],-1),up,hullBasis[2]]:hullBasis;
 if(writ)return WaylarkWeapon.draw(r,anchor,center,equipmentAimBasis(yawAxis,hullBasis,ventral),
  equipmentAimBasis(axis,hullBasis,ventral),base,shoe,lift);
 const seat=lift?V.sub(anchor,V.mul(up,lift)):anchor;
 r.mesh(shoe?.key||'equipment-base',shoe?.model||Items.mountBase,seat,.36,base);
 const yaw=equipmentAimBasis(yawAxis,hullBasis,ventral),aim=equipmentAimBasis(axis,hullBasis,ventral);
 if(lift){
  const {pin,sleeves,sleeveFoot,rod,basis}=mountStrut(anchor,seat,up,yawAxis,axis,yaw[0],!!shoe?.stop);
  r.mesh('equipment-track',()=>Items.mountJack('track'),seat,.36,yaw);
  r.mesh('equipment-sleeve-'+sleeves,()=>Items.mountJack(sleeves),sleeveFoot,.36,basis);
  r.mesh('equipment-ram-'+rod,()=>Items.mountJack('ram'+rod),pin,.36,basis);
  const lug=shoe?.stop?'short lug':'lug';
  r.mesh('equipment-'+lug.replace(' ','-'),()=>Items.mountJack(lug),anchor,.36,aim);
 }
 // A raised cradle rocks with its gun. On a fixed shoe it only turns.
 r.mesh('equipment-yoke',Items.mountYoke,anchor,.36,lift?aim:yaw);
 // The recoil slide runs through the bearing. The escort's shorter
 // receiver puts the trunnions aft of centre, still ending at the
 // same .72 m muzzle in both the simulation and the renderer.
 const short=shoe?.stop,at=short?V.add(center,V.mul(axis,.27)):center;
 const key=short?'mounted-gun-compact-'+index:index===0?'mounted-gun-0-standard':'mounted-gun-'+index;
 r.mesh(key,()=>short?escortReceiver(U.guns[index]):Items.mountedWeapon(U.guns[index]),at,
  short?1:.36,aim);
}
function markMountFired(owner,key){
 owner.mountFired=owner.mountFired||{};owner.mountShots=owner.mountShots||{};owner.mountFired[key]=simTime;owner.mountShots[key]=(owner.mountShots[key]||[]).filter(time=>simTime-time<.25);owner.mountShots[key].push(simTime);
}
function mountRecoil(owner,key){
 return Math.min(.35,(owner.mountShots?.[key]||[owner.mountFired?.[key]??-100]).reduce((sum,time)=>{const age=simTime-time;return sum+(age>=0&&age<.25?Math.sin(age/.25*Math.PI)*.22:0)},0));
}
function localWeaponAxis(worldAxis,basis){return basis.map(v=>V.dot(worldAxis,v))}
function worldWeaponAxis(local,basis){return V.unit(V.add(V.mul(basis[0],local[0]),V.add(V.mul(basis[1],local[1]),V.mul(basis[2],local[2]))))}
function constrainedMountAxis(axis,turret,slot,forwardCos=.5){
 if(!turret){if(axis[2]>=forwardCos)return axis;const lateral=Math.hypot(axis[0],axis[1]);return lateral>1e-8?[axis[0]/lateral*Math.sqrt(1-forwardCos*forwardCos),axis[1]/lateral*Math.sqrt(1-forwardCos*forwardCos),forwardCos]:[0,0,1];}
 const y=slot%2?Math.min(.06,axis[1]):Math.max(-.06,axis[1]),xz=Math.hypot(axis[0],axis[2]);if(Math.abs(y-axis[1])<1e-10)return axis;return xz>1e-8?[axis[0]/xz*Math.sqrt(1-y*y),y,axis[2]/xz*Math.sqrt(1-y*y)]:[0,y,Math.sqrt(1-y*y)];
}
function dampMountAim(state,desired,dt,turret,slot,forwardCos=.5,turnRate=Infinity){
 const axis=constrainedMountAxis(desired,turret,slot,forwardCos),yaw=Math.atan2(axis[0],axis[2]),pitch=Math.asin(clamp(axis[1],-1,1)),blend=1-Math.exp(-14*Math.max(0,dt));
 const yawDelta=normAngle(yaw-state.yaw),pitchDelta=pitch-state.pitch;
 const distance=Math.hypot(yawDelta,pitchDelta);
 const step=Number.isFinite(turnRate)&&distance>0?Math.min(blend,turnRate*Math.max(0,dt)/distance):blend;
 const nextYaw=state.yaw+yawDelta*step,nextPitch=state.pitch+pitchDelta*step;
 const limited=constrainedMountAxis([Math.sin(nextYaw)*Math.cos(nextPitch),Math.sin(nextPitch),Math.cos(nextYaw)*Math.cos(nextPitch)],turret,slot,forwardCos);
 return {yaw:Math.atan2(limited[0],limited[2]),pitch:Math.asin(clamp(limited[1],-1,1)),axis:limited};
}
function clearTurretBarrel(state,model,slot,scale,mesh=shipMesh(model),socket=turretSocket(model,slot,mesh)){
 const blocked=axis=>turretHullMask(model,slot,scale,worldWeaponAxis(axis,socket.basis),.76,mesh,socket);
 if(!blocked(state.axis))return state;
 const sign=slot%2?-1:1,sin=Math.sin(state.yaw),cos=Math.cos(state.yaw);
 const at=elevation=>[sin*Math.cos(elevation),sign*Math.sin(elevation),cos*Math.cos(elevation)];
 // Raise the barrel over the nearest obstruction as the yoke traverses.
 // Distant armor can still mask the shot without restricting its movement.
 let low=sign*state.pitch,high=low;
 do{low=high;high=Math.min(Math.PI/2,high+Math.PI/36)}while(high<Math.PI/2&&blocked(at(high)));
 for(let i=0;i<5;i++){const mid=(low+high)/2;if(blocked(at(mid)))low=mid;else high=mid}
 return {yaw:state.yaw,pitch:sign*high,axis:at(high)};
}
// The Writ cradle already lifts over the wing. A low bearing can still
// point back into the nose beyond the tip. Stop at the last clear pitch.
function writBearing(state,slot,socket){
 const scale=pilotHullScale,mesh=shipMesh(ship().model);
 const seat=V.mul(localWeaponAxis(V.sub(socket.anchor,flight.pos),flight.direction),1/scale);
 const frame=socket.basis.map(v=>localWeaponAxis(v,flight.direction));
 function blocked(local){
  const lift=WaylarkWeapon.lift(local,slot);
  return meshContact(mesh,V.add(seat,V.mul(frame[1],lift/scale)),worldWeaponAxis(local,frame));
 }
 if(!blocked(state.axis))return state;
 const x=Math.sin(state.yaw),z=Math.cos(state.yaw);
 const aim=t=>[x*Math.cos(t),Math.sin(t),z*Math.cos(t)];
 let low=state.pitch,high=Math.max(low,0);
 while(high<1.55&&blocked(aim(high)))high+=.05;
 for(let i=0;i<8;i++){
  const mid=(low+high)*.5;
  if(blocked(aim(mid)))low=mid;else high=mid;
 }
 return {yaw:state.yaw,pitch:high,axis:aim(high),limit:'HULL MASK'};
}
function updatePlayerEquipment(dt){
 const states=flight.mountAim||(flight.mountAim={}),frame=fireFrame();
 for(const mount of weaponMounts()){
  const turret=mount.key.startsWith('t'),slot=turret?+mount.key.slice(1):+mount.key,socket=playerSocket(slot,turret);
  const spec=U.guns[mount.index],solution=aimAt(frame,spec,socket.anchor);
  // The raised bearing carries the bore, so point from there. Aiming from
  // the seat would throw every shot wide by the height of the strut.
  // The strut only changes length as the gun turns.
  const held=states[mount.key]?.axis||[0,0,1];let strut=states[mount.key]?.strut;
  if(!strut||strut.ship!==p.ship||dist(strut.axis,held)>.001){
   const lift=!turret&&spec.registry==='Justice Mk I'?0:playerMountPose(slot,turret,spec).lift;
   strut={ship:p.ship,axis:held,lift};
  }
  const pivot=V.add(socket.anchor,V.mul(socket.basis[1],turret&&slot%2?-strut.lift:strut.lift));
  const desired=V.unit(V.sub(solution.hit,pivot));
  let state=dampMountAim(states[mount.key]||{yaw:0,pitch:0},localWeaponAxis(desired,socket.basis),dt,turret,slot,.5,U.guns[mount.index].turnRate);
  if(!turret&&ship().model===0&&U.guns[mount.index].registry==='Justice Mk I')state=writBearing(state,slot,socket);
  if(turret){
   state=clearTurretBarrel(state,ship().model,slot,pilotHullScale);
   if(!weaponArcAllows(desired,true,slot,socket.basis))state.limit='OUT OF ARC';
   else if(turretHullMask(ship().model,slot,pilotHullScale,localWeaponAxis(desired,flight.direction)))state.limit='HULL MASK';
  }
  state.strut=strut;states[mount.key]=state;
 }
}
// A sliding plinth keeps the breech and focusing cage above the fixed
// ring. The seat stays welded to the same triangles while the yoke rises.
function playerGunTravel(pitch,short){
 const c=Math.sqrt(Math.max(0,1-pitch*pitch));
 // Maximum drop of the rear housing at full recoil and of the muzzle
 // at rest. The inner end also has to clear the fixed bearing at -.058 m.
 const reach=pitch>0?(short?.215:.755):.72;
 const drop=Math.abs(pitch)*reach+(short?.161:.223)*c;
 return Math.max(short?.107:.166,drop-.163);
}
function playerGunClearance(local,seat,basis,craft,short,ventral){
 const up=ventral?V.mul(basis[1],-1):basis[1];
 const mesh=shipMesh(ship().model);
 const home=V.mul(localWeaponAxis(V.sub(seat,craft.pos),craft.direction),1/pilotHullScale);
 const normal=localWeaponAxis(up,craft.direction);
 const yaw=Math.atan2(local[0],local[2]),x=Math.sin(yaw),z=Math.cos(yaw),side=ventral?-1:1;
 const right=localWeaponAxis(worldWeaponAxis([z,0,-x],basis),craft.direction);
 const pitch=side*Math.asin(clamp(local[1],-1,1));
 // Test the whole firing direction for a blocked bore. The two lower
 // runners also have to clear the pod when swinging off the deck edge.
 let lift=playerGunTravel(side*local[1],short);
 for(let i=0;i<32;i++){
  const tilt=Math.min(Math.PI/2,pitch+i*.075);
  const axis=worldWeaponAxis(i?[x*Math.cos(tilt),side*Math.sin(tilt),z*Math.cos(tilt)]:local,basis);
  if(tilt>=Math.PI/2)return {axis,lift};
  const dir=localWeaponAxis(axis,craft.direction);
  const low=V.unit(V.sub(V.mul(dir,V.dot(normal,dir)),normal));
  const radius=(short?.14:.196)/pilotHullScale;
  const offset=V.mul(right,.69*radius);
  const back=V.mul(dir,(short?-.214:-.755)/pilotHullScale);
  const length=(short?.94:1.48)/pilotHullScale;
  const pivot=V.add(home,V.mul(normal,lift/pilotHullScale));
  const under=V.add(V.add(pivot,back),V.mul(low,radius));
  const aft=V.mul(dir,-1),sidewall=V.mul(right,.08/pilotHullScale);
  const tailClear=short||(!meshContact(mesh,V.add(pivot,sidewall),aft,.755/pilotHullScale)&&
   !meshContact(mesh,V.sub(pivot,sidewall),aft,.755/pilotHullScale));
  if(tailClear&&!meshContact(mesh,pivot,dir)&&!meshContact(mesh,under,dir,length)&&
    !meshContact(mesh,V.add(under,offset),dir,length)&&!meshContact(mesh,V.sub(under,offset),dir,length))return {axis,lift};
  if(lift<.46){lift+=.045;i--}
  else lift=Math.max(lift,playerGunTravel(Math.sin(tilt+.075),short));
 }
 return {axis:up,lift};
}
function playerMountPose(slot,turret,spec,craft=flight){
 const {anchor:seat,basis,shoe}=playerSocket(slot,turret,craft);
 const key=turret?'t'+slot:String(slot),local=craft.mountAim?.[key]?.axis||[0,0,1];
 const writ=!turret&&spec?.registry==='Justice Mk I';
 const recoil=mountRecoil(craft,key)*(writ?1:.10);
 // Pose once for rendering, muzzle, ship sweeps and ammunition. The foot
 // stays on the gun shoe while its bearing clears the wing and drive.
 const ventral=turret&&slot%2===1;
 const {axis,lift}=writ?{axis:worldWeaponAxis(local,basis),lift:ship().model===0?WaylarkWeapon.lift(local,slot):0}:
  playerGunClearance(local,seat,basis,craft,!!shoe?.stop,ventral);
 const anchor=lift?V.add(seat,V.mul(basis[1],ventral?-lift:lift)):seat;
 const center=V.sub(anchor,V.mul(axis,recoil));
 return {shoe,anchor,center,axis,writ,lift,muzzle:spec?.splitBeam?
  splitBeamMuzzle(spec,shoe,center,equipmentAimBasis(axis,basis,ventral)):V.add(center,V.mul(axis,.72)),
  socketBasis:basis,basis:equipmentAimBasis(axis,basis,turret&&slot%2===1)};
}
function missileRackFrame(craft=flight){
 const spec=U.secondaries[p.secondary];
 return spec?portableRackFrame(ship().model,craft.pos,craft.direction,pilotHullScale,true,.36,spec,.22,true):hullMissileRack(ship().model,craft.pos,craft.direction,pilotHullScale,true);
}
function hullMissileRack(model,pos,direction,scale,side,socket=fixedSocket(model,0,side)){
 const surface=mountToWorld(socket.surface,pos,direction,scale);
 // The mounting shoe follows the keel. The feed rails stay parallel to the thrust axis.
 const right=worldWeaponAxis(socket.basis[0],direction),forward=direction[2];
 const up=V.unit(V.cross(forward,right)),basis=[right,up,forward];
 return {pos:V.add(surface,V.mul(up,.20)),surface,basis};
}
function missileRackPosition(craft=flight){return missileRackFrame(craft).pos}
function missileRackCapacity(){const spec=U.secondaries[p.secondary];return spec?(spec.kind==='torpedo'?1:4):0}
function missileSlotOffset(slot,rack=missileRackFrame()){return missileRackCapacity()===1?[0,0,0]:[slot%2?.115:-.115,slot<2?0:rack.rowHeight,0]}
function missileSlotPosition(slot,feed=1,craft=flight){const rack=missileRackFrame(craft),local=missileSlotOffset(slot,rack);local[2]-=(1-feed)*.85;return mountToWorld(local,rack.pos,rack.basis,1)}
function missileLaunchPosition(){return missileSlotPosition((flight.rackNext||0)%missileRackCapacity())}
function missileRackRounds(craft=flight){
 const capacity=missileRackCapacity(),next=(craft.rackNext||0)%capacity,rounds=[];
 for(let i=0;i<Math.min(capacity,p.missiles);i++){const slot=(next+i)%capacity,shot=craft.rackShot,age=simTime-(shot?.time??-100);let feed=1;
  if(shot?.slot===slot&&shot.secondary===p.secondary&&age<shot.reload){const progress=age/shot.reload;if(progress<.2)continue;feed=smoothStep(clamp((progress-.2)/.8,0,1));}
  rounds.push({slot,feed,pos:missileSlotPosition(slot,feed,craft)});
 }
 return rounds;
}
function ordnanceRack(type,craft=flight,spec=hardwareSpec(type),model=ship().model,scale=pilotHullScale,hull=shipMesh(model),socket=fixedSocket(model,0,type,hull)){
 const mesh=Items.hardware(spec,type),size=type==='mine'?.28:.23;
 const basis=socket.basis.map(a=>worldWeaponAxis(a,craft.direction));
 const foot=mountToWorld(socket.surface,craft.pos,craft.direction,scale);
 // The attachment shoe is the positive-Y face of the dispenser. Its tubes
 // eject aft along the hull axis while the shoe seats against the keel.
 const aft=V.mul(craft.direction[2],-1),right=V.unit(V.cross(V.mul(basis[1],-1),craft.direction[2]));
 const axes=[right,V.cross(craft.direction[2],right),craft.direction[2]];
 const center=V.add(foot,V.mul(basis[1],contactTree(mesh).hi[1]*size-.018));
 const index=(craft[type+'Feed']||0)%mesh.feedPorts.length;
 return {spec,mesh,center,size,axes,aft,normal:basis[1],outlet:mountToWorld(mesh.feedPorts[index],center,axes,size)};
}
function fittedShieldFrame(craft,modelId,craftScale,generator,mount){
 mount??=fixedSocket(modelId,0,'shield');
 const mesh=Items.hardware(generator,'shield'),scale=generator.frame==='freight'?.36:.29;
 const foot=mountToWorld(mount.surface,craft.pos,craft.direction,craftScale);
 const basis=mount.basis.map(axis=>worldWeaponAxis(axis,craft.direction));
 return {mesh,scale,basis,center:V.add(foot,V.mul(basis[1],-contactTree(mesh).lo[1]*scale-.02))};
}
function visitFittedShield(r,craft,modelId,craftScale,generator,label=null,mount){
 if(generator===emptyShield)return;
 const frame=fittedShieldFrame(craft,modelId,craftScale,generator,mount);
 r.fitting?.(label);r.mesh('mounted-shield-'+generator.id+(generator.caseStage?'-wear'+generator.caseStage:''),()=>frame.mesh,frame.center,frame.scale,frame.basis);
}
function npcShieldMount(e){
 if(!(e.writFit||e.cutterFit||e.lanternHeavy||e.commandFit||patrolDefenderFit(e)))return null;
 const tier=e.commandFit?4:e.cordonFit?.grade==='difficult'?3:2,frame=e.lanternHeavy||e.larchFit||e.cordonFit?.grade==='ace'?'heavy':'light';
 const spec=Hardware.shield.find(s=>s.frame===frame&&s.technology===e.shieldType&&s.tier===tier);
 if(!spec)return null;
 return {key:'shield',label:'Shield generator',spec,hitPoints:zoneShieldCases[tier]};
}
function npcDispenserSpec(e,type){
 const id=type==='countermeasure'?(e.escortFit?'whitecap':'spangle'):e.escortFit?'klaxon':e.commandFit||patrolDefenderFit(e)?'heelhook':'mooring';
 return Hardware[type].find(spec=>spec.id===id);
}
function npcDispenserMounts(e){
 if(!(e.escortFit||e.writFit||e.cutterFit||e.lanternHeavy||e.commandFit||patrolDefenderFit(e)))return [];
 if(e.cordonFit?.grade==='easy')return [];
 const types=e.cordonFit||e.cutterFit||e.larchFit&&!e.larchFit.ward?['countermeasure']:['mine','countermeasure'];
 return types.map(type=>{
  const spec=npcDispenserSpec(e,type);
  return {key:type,label:type==='mine'?'Mine dropper':'Countermeasure dispenser',spec,dispenser:true,
   hitPoints:type==='mine'?zoneMineCases[spec.id]:1000};
 });
}
function npcDispenserFrame(e,type,spec){
 return e.escortFit?sphereEscortDispenser(e,type,spec):iceDispenser(e,type,spec);
}
function npcShieldSeat(e){
 return e.commandFit||patrolDefenderFit(e)?commandSeat(e,'shield'):e.lanternHeavy?lanternSeat(e,'shield'):undefined;
}
function npcShieldFrame(e,mount){
 return fittedShieldFrame({pos:e.pos,direction:V.basis(e.yaw,e.pitch,e.roll)},e.model,e.scale,mount.spec,npcShieldSeat(e));
}
function visitFittedThruster(r,craft,modelId,craftScale,boost,label=null,mount){
 const rack=hullMissileRack(modelId,craft.pos,craft.direction,craftScale,'thruster',mount);
 const model=Items.hardware(boost,'thruster'),size=.34;
 const center=V.sub(rack.surface,mountToWorld(model.boostFoot,[0,0,0],rack.basis,size));
 r.fitting?.(label);
 r.mesh('mounted-thruster-'+boost.id,()=>model,center,size,rack.basis);
 if(craft.boost&&r.jets){
  const socket=model.boostNozzle;
  const nozzle=mountToWorld(socket.point,center,rack.basis,size),axis=V.mul(rack.basis[2],-1);
  queueDriveJet(r,nozzle,axis,size*socket.radius,2.6,[.51,.83,1],worldClock*16);
  r.glow(nozzle,'#b6dfff',.52);
 }
}
function renderPlayerEquipment(craft=flight){visitPlayerEquipment(craft,renderer)}
function visitPlayerEquipment(craft,r){
 if(ship().mooring){
  const socket=freightSocket(ship()),seat=mountToWorld(socket.seat,craft.pos,craft.direction,1);
  r.fitting?.('Freight coupler');
  r.mesh('bow coupler '+socket.length,()=>Landmarks.freightCoupler(socket.length),seat,1,craft.direction);
 }
 for(const mount of weaponMounts()){const turret=mount.key.startsWith('t'),slot=turret?+mount.key.slice(1):+mount.key,spec=U.guns[mount.index],pose=playerMountPose(slot,turret,spec,craft);
 r.fitting?.(mount.label,mount);
 renderArticulatedWeapon(mount.index,pose.anchor,pose.axis,pose.center,pose.socketBasis,turret&&slot%2===1,r,pose.shoe,pose.writ,pose.lift);
 const age=simTime-(craft.mountFired?.[mount.key]??-100);if(age>=0&&age<.09)r.glow?.(pose.muzzle,spec.color,1.4*(1-age/.09));
 }
 const generator=hardwareSpec('shield'),caseStage=p.shieldCases?Math.floor((fittedShieldCase(generator)?.wear||0)*4):0;
 visitFittedShield(r,craft,ship().model,pilotHullScale,caseStage?{...generator,caseStage}:generator,'Shield generator');
 for(const type of ['mine','countermeasure']){
  if(!hardwareSpec(type).cartridge)continue;
  const rack=ordnanceRack(type,craft);
  r.fitting?.(type==='mine'?'Mine dropper':'Countermeasure dispenser');
  r.mesh('dispenser-'+rack.spec.id,()=>rack.mesh,rack.center,rack.size,rack.axes);
 }
 const auxiliary=hardwareSpec('thruster');
 if(auxiliary!==emptyThruster)visitFittedThruster(r,craft,ship().model,pilotHullScale,auxiliary,'Thruster');
 const spec=U.secondaries[p.secondary];if(spec){const rack=missileRackFrame(craft);r.fitting?.('Launcher',{key:'launcher',index:p.secondary,label:'Launcher'});r.mesh(rack.key,rack.model,rack.pos,.36,rack.basis);for(const round of missileRackRounds(craft))r.mesh('rack-round-'+p.secondary,()=>Items.projectile(spec),round.pos,.22,rack.basis);}
}
function missileBody(kind='missile'){return Items.projectile({name:kind,kind})}
function drawRocketPlume(r,pos,axis,mesh,size,kind,burn,round=null){
 if(burn<=0&&!coolingDrives(r,round,worldClock))return;
 const heavy=kind==='torpedo',ion=kind==='disruptor'||kind==='emp';
 const nozzle=V.add(pos,V.mul(axis,contactTree(mesh).lo[2]*size)),length=burn*size*(heavy?18:13);
 if(r.jets){
  // The moving emitter uses the same history and depth path as the
  // ship. Keep the effective throat inside the rim of each rocket.
  const radius=size*(mesh.nozzleRadius||(heavy?.21:.135)),fuel=ion?[.27,.71,1]:[1,.61,.25];
  const power=burn*Math.max(0,((heavy?5.9:4.28)*size/radius-2.7)/4.7);
  queueDriveJet(r,nozzle,V.mul(axis,-1),radius,power,fuel,worldClock*9+(round?.missileIndex||0)+101,
   1,round,0,worldClock,null,true);
  if(burn>0)r.glow(nozzle,ion?'#bcefff':'#ffcc86',radius*3*burn);
  return;
 }
 const core=V.sub(nozzle,V.mul(axis,length*.22)),mid=V.sub(nozzle,V.mul(axis,length*.61)),end=V.sub(nozzle,V.mul(axis,length));
 r.beam(nozzle,core,ion?'#c6efff':'#ffdc94',size*.28*burn);
 r.beam(core,mid,ion?'#8bd5ff':'#ffa362',size*.21*burn);
 r.beam(mid,end,ion?'#6898c7':'#c27558',size*.09*burn);
 r.glow(nozzle,ion?'#d2f5ff':'#fff2c7',size*(heavy?4:3)*burn);
}
function armoredSocket(e,mount){
 if(!mount.turret||e.prisonBatteries||Models.names[e.model]!=='Armored Transport')return null;
 return shipMesh(e.model).armoredTransportFixtures?.[mount.slot];
}
function npcSocket(e,mount,basis){
 const fixture=armoredSocket(e,mount),seat=e.commandFit||patrolDefenderFit(e)?commandSeat(e,mount.key):e.lanternHeavy?lanternSeat(e,mount.key):fixture;
 return {...weaponSocketFrame(e.model,mount.slot,mount.turret,e.pos,basis,e.scale||pilotHullScale,e.prisonBatteries?Landmarks.prisonTransport():undefined,seat),fixture};
}
// The retail gun's +X pitch hinge rises from zero to 90 degrees. A limited
// yaw joint must travel inside its interval, even across the aft bearing.
function armoredTurretAim(fixture,state,desired,dt,rate=Math.PI/2){
 const yaw=Math.atan2(desired[0],desired[2]),pitch=Math.asin(clamp(desired[1],-1,1));
 const unlimited=fixture.maxYaw-fixture.minYaw>=Math.PI*2-.00001;
 const target=unlimited?yaw:clamp(yaw,fixture.minYaw,fixture.maxYaw);
 const last=state?.armoredSeat?state:null,oldYaw=last?.yaw??0,oldPitch=last?.pitch??0;
 const step=rate*Math.max(0,dt),delta=unlimited?normAngle(target-oldYaw):target-oldYaw;
 const y=normAngle(oldYaw+clamp(delta,-step,step)),p=oldPitch+clamp(clamp(pitch,0,Math.PI/2)-oldPitch,-step,step);
 return {armoredSeat:true,yaw:y,pitch:p,axis:[Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)]};
}
function armoredArcAllows(fixture,local){
 const yaw=Math.atan2(local[0],local[2]);
 return local[1]>=-1e-6&&yaw>=fixture.minYaw-1e-6&&yaw<=fixture.maxYaw+1e-6;
}
function renderNpcEquipment(e,r=renderer){
 if(e.structure||e.capital)return;
 const range=dist(r.cam.eye,e.pos);
 if(range>(e.claimTrain?2200:650)){
  if(e.caseWing&&surveyedPursuit()&&range<1200)drawWardRail(r,e);
  return;
 }
 visitNpcEquipment(e,r);
}
const freightPanelSeats=new WeakMap();
function manifestPanelSeats(e){
 const mesh=shipMesh(e.model);
 if(freightPanelSeats.has(mesh))return freightPanelSeats.get(mesh);
 const bounds=contactTree(mesh),seats=[];
 for(const side of [-1,1])for(const fraction of [.32,.68]){
  const startX=side<0?bounds.lo[0]-1:bounds.hi[0]+1,axis=[-side,0,0];
  // All four panel feet must land on the same portion of the carriage skin.
  let best=null,score=Infinity;
  candidates:for(const dz of [0,-.08,.08,-.16,.16,-.24,.24,-.32,.32])for(const y of [0,.08,-.08,.16,-.16,.24,-.24,.32]){
   const z=bounds.lo[2]+(bounds.hi[2]-bounds.lo[2])*fraction+dz,start=[startX,y,z],hit=meshContact(mesh,start,axis);
   if(!hit||V.dot(hit.normal,axis)>-.70)continue;
   const foot=V.add(start,V.mul(axis,hit.distance)),basis=lookAt([0,0,0],hit.normal).basis;
   let gap=0;
   for(const x of [-2.7,2.7])for(const h of [-.76,.76]){
    const origin=mountToWorld([x/36,h/36,.5],foot,basis,1);
    const backing=meshContact(mesh,origin,V.mul(hit.normal,-1),1);
    gap=Math.max(gap,backing?Math.abs(backing.distance-.5)*36:Infinity);
   }
   if(gap<.12&&gap<score){best={foot,basis};score=gap}
   if(score<.001)break candidates;
  }
  if(best)seats.push(best);
 }
 freightPanelSeats.set(mesh,seats);return seats;
}
function visitFreightPanels(e,r){
 const axes=V.basis(e.yaw,e.pitch,e.roll),visit=e.claimVisit,size=e.scale/36;
 const q=visit?.phase==='unload'?1-visit.age/visit.duration:visit?.phase==='load'?visit.age/visit.duration:1;
 for(const [i,seat] of manifestPanelSeats(e).entries()){
  const pos=mountToWorld(seat.foot,e.pos,axes,e.scale),basis=seat.basis.map(v=>worldWeaponAxis(v,axes));
  const stamp=hash((e.name||e.vesselClass||'freight')+'/'+i)%32;
  r.mesh('manifest panel '+stamp,()=>Landmarks.manifestPanel(stamp),pos,size,basis,17);
  if(!r.glow)continue;
  for(let j=0;j<6*q;j++)r.glow(mountToWorld([-2.18+j*.61,.17,.42],pos,basis,size),visit?.phase==='unload'?'#deaf72':'#8bd7bf',.23*size);
 }
}
function starkillerRack(e){
 return portableRackFrame(e.model,e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,true,.47,U.secondaries[depotTorpedoIndex],.34,false,vesselHullMesh(e));
}
function visitNpcEquipment(e,r,scannedFit=null){
 if(e.tidalPursuit||e.tidalGuns||e.recoveryCapital&&cedarGunLayout(e)){visitTidalGuns(e,r);return}
 if(cedarGunLayout(e)){if(e.cedarMissileBattery)visitCedarMissileTurrets(e,r);visitCedarGunTurrets(e,r);return}
 if(e.caseWing&&surveyedPursuit())drawWardRail(r,e);
 if(e.claimTrain)visitFreightPanels(e,r);
 if(e.claimTrain&&!e.claimArmored||e.cedarHaul&&e.mooring||e.asterTrade==='transport'||e.hudsonOrder?.job==='transport'&&e.hudsonOrder.freight){
  const b=V.basis(e.yaw,e.pitch,e.roll),socket=freightSocket(e),seat=mountToWorld(socket.seat,e.pos,b,1);
  r.mesh('bow coupler '+socket.length,()=>Landmarks.freightCoupler(socket.length),seat,1,b);
 }
 if(!e.lanternHeavy&&e.launcherIndex!=null&&(e.selvedgeTube||e.torpedoStock>0)){
  const tube=starkillerRack(e);
  r.mesh(tube.key,tube.model,tube.pos,.47,tube.basis);
  if(e.torpedoStock>0)r.mesh('selvedge-starkiller-round',()=>Items.projectile(U.secondaries[depotTorpedoIndex]),tube.pos,.34,tube.basis);
 }
 if(e.shearRail){
  const rack=shearRack(e);
  r.mesh(rack.key,rack.model,rack.pos,.69,rack.basis);
  if(!p.mission?.expeditionState?.salvo?.[e.expeditionRole])r.mesh('rack-missile-torpedo',()=>missileBody('torpedo'),rack.pos,.52,rack.basis);
 }
 if(e.writFit||e.cutterFit||e.lanternHeavy||e.commandFit||patrolDefenderFit(e)){
  const craft={pos:e.pos,direction:V.basis(e.yaw,e.pitch,e.roll)},mount=npcShieldMount(e);
  if(mount&&e.fittingHealth?.shield!==0){
   visitFittedShield(r,craft,e.model,e.scale,mount.spec,mount,npcShieldSeat(e));
   r.fitting?.(null);
  }
  if(e.cutterFit||e.lanternHeavy||e.commandFit||patrolDefenderFit(e))visitFittedThruster(r,craft,e.model,e.scale,Hardware.thruster.find(s=>s.id==='yard'),null,e.commandFit||patrolDefenderFit(e)?commandSeat(e,'thruster'):e.lanternHeavy?lanternSeat(e,'thruster'):undefined);
 }
 for(const mount of npcDispenserMounts(e)){
  if(e.fittingHealth?.[mount.key]===0)continue;
  const rack=npcDispenserFrame(e,mount.key,mount.spec);
  r.fitting?.(mount);
  r.mesh('dispenser-'+rack.spec.id,()=>rack.mesh,rack.center,rack.size,rack.axes);
  r.fitting?.(null);
 }
 const launchers=scannedFit?.launchers??npcLauncherMounts(e);
 for(const mount of launchers){
  if(mount.key==='depotTube'||mount.key==='torpedo'){
   const rack=npcLauncherRack(e,mount.key),spec=U.secondaries[mount.index];r.fitting?.(mount);
   r.mesh(rack.key,rack.model,rack.pos,.47,rack.basis);
   if(e.torpedoStock>0)r.mesh('kiln-starkiller-round',()=>Items.projectile(spec),rack.pos,.34,rack.basis);
   continue;
  }
  const disrupt=mount.key==='disruptor',spec=U.secondaries[mount.index],rack=npcLauncherRack(e,mount.key);
  r.fitting?.(mount);
  r.mesh(rack.key,rack.model,rack.pos,.39,rack.basis);
  const rail=e.escortFit?.rails[mount.key==='launcher'?0:1];
  const stock=disrupt?e.disruptorStock:e.missileStock,delay=rail?rail.feed:disrupt?0:e.rackFeed||0;
  if(stock>0&&delay<=1.1&&(!rail||stock>1||mount.key===sphereEscortLastRail(e))){
   const feed=clamp(delay/1.1,0,1),pos=V.add(rack.pos,V.mul(rack.basis[2],-.72*feed));
   r.mesh('rack-round-'+spec.registry,()=>Items.projectile(spec),pos,.26,rack.basis);
  }
 }
 const mounts=scannedFit?.guns??npcWeaponMounts(e);
 for(const mount of mounts){const spec=U.guns[mount.index],pose=npcMountPose(e,mount,mounts),age=simTime-(e.mountFired?.[mount.key]??-100);
 const breakup=foundryBreakupAge(e);
 if(breakup!=null){
  const releasedAt=[2,null,null,0,.25][mount.slot];
  if(releasedAt!=null&&breakup>=releasedAt){
   const t=breakup-releasedAt,normal=pose.socketBasis[2];
   const offset=V.add(V.mul(normal,3.8*t),V.mul(pose.socketBasis[0],.9*t));
   const axis=V.unit(V.add(V.mul(pose.axis,Math.cos(t*.72)),V.mul(pose.socketBasis[1],Math.sin(t*.72))));
   renderArticulatedWeapon(mount.index,V.add(pose.anchor,offset),axis,V.add(pose.center,offset),pose.socketBasis,mount.slot%2===1,r,pose.shoe);
   continue;
  }
 }
 r.fitting?.(mount);
 renderArticulatedWeapon(mount.index,pose.anchor,pose.axis,pose.center,pose.socketBasis,mount.turret&&mount.slot%2===1&&!pose.fixture,r,pose.shoe);if(age>=0&&age<.09)r.glow?.(pose.muzzle,spec.color,1.4*(1-age/.09));
 }
}
