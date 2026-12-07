'use strict';

// FragA and FragB share the three root-component docking frames. Each fragment has
// its own four weapon hardpoints and shape. Dimensions are in flight metres.
const lensBaseTypes={
 A:{name:'Padua Base',faction:'Liberty Rogues',radius:239,grades:[3,3,3,3],
  bounds:[[-171.29,-93.26,-180.61],[193.09,93.26,180.61]],seats:[
   [[122.3727722,14.8061705,8.1681347],[0.7159012,-0.682126,0.1489621],[0.664293,0.7311308,0.1554432]],
   [[-140.5856171,77.7632675,-2.4489558],[-0.2517166,0.9677223,-0.0123387],[-0.0238532,0.0065418,0.999694]],
   [[173.6040955,66.1473618,-31.4805851],[0.2732578,0.9559795,-0.1069273],[0.913426,-0.2927237,-0.2827823]],
   [[-23.2557964,-91.0749054,6.3458395],[-0.1190377,-0.9898237,-0.0779682],[0.9582674,-0.1350881,0.251942]]]},
 B:{name:'Leiden Base',faction:'Lane Hackers',radius:182,grades:[2,3,2,3],
  bounds:[[-118.78,-147.64,-101.04],[139.39,91.16,109.75]],seats:[
   [[-113.8466873,36.6736259,-2.8052166],[-0.8883908,-0.4357713,-0.144448],[-0.4319337,0.8999983,-0.0586198]],
   [[-24.095871,90.4875565,-3.4371357],[-0.0353418,0.9988524,-0.0323248],[-0.9909326,-0.0392203,-0.128508]],
   [[127.914856,39.40382,0.3099755],[0.6843804,0.729089,-0.0072683],[0.7112398,-0.6653649,0.2267764]],
   [[-9.6266718,-141.3874359,-18.6961174],[-0.0188599,-0.9555194,-0.2943248],[0.9986905,-0.032006,0.0399122]]]}
};
const lensDockSeats=[];
function lensDockSeat(i){
 if(lensDockSeats[i])return lensDockSeats[i];
 const h=cobaltHardpoints[i];
 return lensDockSeats[i]={local:h.mount,basis:lookAt([0,0,0],h.out,1,h.up).basis};
}

// Excavate the authored stone around each measured mouth. Return the surviving
// polygons, the cut walls and the receiving face; these same faces take contact.
function cutLensPocket(faces,origin,basis,width,height,back,wall='#766e64',floorColor='#554f4b'){
 const planes=[[basis[0],-width],[V.mul(basis[0],-1),-width],[basis[1],-height],[V.mul(basis[1],-1),-height],[basis[2],back]];
 const out=[],depth=v=>V.dot(V.sub(v,origin),basis[2]),floor=v=>V.add(v,V.mul(basis[2],back-depth(v)));
 for(const [polygon,color] of faces){
  let points=polygon;
  for(const [n,level] of planes){
   const inside=[],outside=[];
   for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],da=V.dot(V.sub(a,origin),n)-level,db=V.dot(V.sub(b,origin),n)-level;
    (da>=0?inside:outside).push(a);
    if((da>=0)!==(db>=0)){const meet=V.mix(a,b,da/(da-db));inside.push(meet);outside.push(meet)}
   }
   if(outside.length>=3)out.push([outside,color]);
   points=inside;if(points.length<3)break;
  }
  if(points.length<3)continue;
  out.push([points.map(floor),floorColor]);
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length];
   if(planes.slice(0,4).some(([n,d])=>Math.abs(V.dot(V.sub(a,origin),n)-d)<1e-5&&Math.abs(V.dot(V.sub(b,origin),n)-d)<1e-5))
    out.push([[a,b,floor(b),floor(a)],wall]);
  }
 }
 return out;
}
function buildLensFragment(type,{mesh,tri}){
 const {bounds,seats}=lensBaseTypes[type],rings=[],steps=24,layers=12,phase=type==='A'?1.3:3.7;
 const colors=type==='A'?['#826d60','#958273','#796961','#8b7466']:['#827e72','#999184','#817c70','#8b8477'];
 for(let j=0;j<=layers;j++){
  const lat=(j/layers-.5)*Math.PI,row=[];
  for(let k=0;k<steps;k++){
   const lon=(k+.22*Math.sin(j*1.2))*Math.PI*2/steps;
   const modulation=1+.09*Math.sin(lon*3+lat*2+phase)*Math.cos(lat)+.06*Math.cos(lon*5-lat*3+phase)*Math.cos(lat)+.05*Math.sin(lat*5+phase);
   row.push([Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon)].map(v=>modulation*Math.sign(v)*Math.abs(v)**.76));
  }
  rings.push(row);
 }
 const points=rings.flat(),lo=[0,1,2].map(i=>Math.min(...points.map(v=>v[i]))),hi=[0,1,2].map(i=>Math.max(...points.map(v=>v[i])));
 for(const v of points)for(let i=0;i<3;i++)v[i]=bounds[0][i]+(bounds[1][i]-bounds[0][i])*(v[i]-lo[i])/(hi[i]-lo[i]);
 let faces=[];
 for(let j=0;j<layers;j++)for(let i=0;i<steps;i++){
  const next=(i+1)%steps,a=rings[j][i],b=rings[j+1][i],c=rings[j+1][next],d=rings[j][next],col=colors[(i*5+j*3+Math.floor(j/2))%4];
  if(j!==layers-1)faces.push([[a,b,c],col]);if(j!==0)faces.push([[a,c,d],col]);
 }
 for(let i=0;i<3;i++){
  const s=lensDockSeat(i);
  faces=cutLensPocket(faces,s.local,s.basis,i===2?16:23,i===2?16:15,i===2?-43:-15);
 }
 for(const [p,up,forward] of seats){
  const axis=lookAt([0,0,0],up,1,forward).basis;
  faces=cutLensPocket(faces,p,axis,10,10,-2);
 }
 const rock=mesh();for(const [poly,col] of faces)for(let n=1;n<poly.length-1;n++)tri(rock,poly[0],poly[n],poly[n+1],col);
 return rock;
}
// The hull artwork is independent. Fit each fixed steel foundation to the
// exposed rock beneath the measured mounting ring, including its outer edge.
function buildLensFoundations(type,{mesh,tube,tri}){
 const stone=Landmarks.lensFragment(type),steel=mesh();
 for(const [origin,up,forward] of lensBaseTypes[type].seats){
  const basis=lookAt([0,0,0],forward,1,up).basis,top=[],bottom=[];
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,at=mountToWorld([8.1*Math.cos(a),-.5,8.1*Math.sin(a)],origin,basis,1);
   let axis=V.mul(basis[1],-1),hit=orientedMeshContact(stone,[0,0,0],V.basis(),1,at,axis,400);
   if(!hit){axis=V.unit(V.mul(at,-1));hit=orientedMeshContact(stone,[0,0,0],V.basis(),1,at,axis,400)}
   const foot=V.add(at,V.mul(axis,(hit?.distance||0)+.8));
   top.push(at);bottom.push(foot);
   if(i%4===0)tube(steel,foot,at,.7,1.0,'#a09580',8);
  }
  for(let i=0;i<16;i++){
   const n=(i+1)%16;
   tri(steel,top[i],top[n],bottom[n],'#534f49',0,origin);
   tri(steel,top[i],bottom[n],bottom[i],'#534f49',0,origin);
  }
 }
 return steel;
}
function buildLensStationGun(part,{mesh,tube,box}){
 const m=mesh();
 if(part==='foot'){
  tube(m,[0,-2,0],[0,.6,0],7.9,7.9,'#5b605e',16);
  tube(m,[0,.6,0],[0,3.9,0],7.4,6.2,'#818782',16);
  for(const x of [-4.3,4.3])box(m,[x,4.9,-.3],[2.8,6.3,7.8],'#727772');
 }else{
  box(m,[0,0,.6],[5.8,4.6,9.3],'#696e6e');
  tube(m,[0,0,4],[0,0,16.3],2,1.25,'#535d60',12);
  tube(m,[0,0,15.8],lensGunBore,1.4,.93,'#858b87',12);
 }
 return m;
}
const lensGunBore=[.00241168,.01802954,21.87662315];
function lensGunPose(port,i){
 const [local,up,forward]=lensBaseTypes[port.lensDocks].seats[i],rot=V.basis(port.yaw,port.pitch,port.roll);
 const seat=mountToWorld(local,port.pos,rot,1),base=lookAt([0,0,0],forward,1,up).basis.map(v=>worldWeaponAxis(v,rot));
 return stationTurretPose(seat,base,port.batteries?.[i]||base[2]);
}
function stationTurretPose(seat,base,axis){
 const level=V.sub(axis,V.mul(base[1],V.dot(axis,base[1])));
 const cradle=lookAt([0,0,0],V.len(level)>1e-7?V.unit(level):base[2],1,base[1]).basis;
 const pivot=mountToWorld([-.02794761,7.69246387,.26909630],seat,cradle,1);
 const aim=[cradle[0],V.unit(V.cross(axis,cradle[0])),axis];
 return {seat,base,cradle,pivot,axis,aim,center:pivot,anchor:seat,muzzle:mountToWorld(lensGunBore,pivot,aim,1)};
}
function visitLensBase(port,r,basis){
 const type=port.lensDocks;
 r.mesh('Lens fragment '+type,()=>Landmarks.lensFragment(type),port.pos,1,basis,16,'#ffffff','art/orbital-stone.webp');
 r.mesh('Lens turret foundations '+type,()=>Landmarks.lensFoundations(type),port.pos,1,basis,17);
 visitCobaltDocks(port,r);
 for(let i=0;i<4;i++){
  const gun=lensGunPose(port,i);
  r.mesh('Lens gun foot',()=>Landmarks.lensStationGun('foot'),gun.seat,1,gun.cradle,17);
  r.mesh('Lens station gun',()=>Landmarks.lensStationGun('barrel'),gun.pivot,1,gun.aim,17);
 }
}
function lensObstructed(port,index,from,course,range){
 let blocked=false;
 const against=(key,build,at,size,basis)=>{
  if(!blocked)blocked=!!orientedMeshContact(build(),at,basis,size,from,course,range);
 };
 const basis=V.basis(port.yaw,port.pitch,port.roll);
 against(null,()=>Landmarks.lensFragment(port.lensDocks),port.pos,1,basis);
 if(blocked)return true;
 against(null,()=>Landmarks.lensFoundations(port.lensDocks),port.pos,1,basis);
 visitCobaltDocks(port,{mesh:against});
 for(let i=0;i<4&&!blocked;i++)if(i!==index){
  const pose=lensGunPose(port,i);
  against(null,()=>Landmarks.lensStationGun('foot'),pose.seat,1,pose.cradle);
  against(null,()=>Landmarks.lensStationGun('barrel'),pose.pivot,1,pose.aim);
 }
 return blocked;
}
function updateLensBaseGuns(e,target,dt){
 e.batteries??=[];e.batteryReload??=[];
 for(let i=0;i<4;i++){
  const pose=lensGunPose(e,i),lead=intercept(target,1000,pose.pivot)||target.pos;
  const desired=V.unit(V.sub(lead,pose.pivot));
  e.batteries[i]=trackRockTurret(pose.axis,desired,pose.base,dt,0);
  e.batteryReload[i]=Math.max(0,(e.batteryReload[i]||0)-dt);
  if(e.batteryReload[i]>0)continue;
  const gun=lensGunPose(e,i),course=V.unit(V.sub(lead,gun.muzzle));
  if(dist(gun.muzzle,target.pos)>=1200||V.dot(course,gun.axis)<Math.cos(3*Math.PI/180))continue;
  if(lensObstructed(e,i,gun.muzzle,course,dist(gun.muzzle,target.pos)))continue;
  const damage=retailGunDamage(e.stationGuns[i]===2?158:263.5);
  launchBolt(gun.muzzle,V.mul(course,1000),{...damage,who:target===flight?'enemy':'ally',victim:target.id,source:e.id,lensGunSource:e.name,gunSpec:damage,
   mount:'t'+i,weaponIndex:e.gunIndex,weaponKind:'laser',radius:1.3,col:'#ffc0a1',ttl:1.2});
  e.batteryReload[i]=.5;
 }
}
function setupLensBases(restore,arrival){
 if(!restore||arrival)p.lensDockLayout=1;
 if(!p.lensDockLayout)return;
 for(const [type,base] of Object.entries(lensBaseTypes)){
  const port=laneRoutePort(base.name);if(!port)continue;
  Object.assign(port,{lensDocks:type,shelfBerth:true,damageId:'station/'+p.system+'/'+port.name,r:base.radius,scale:1,faction:base.faction,stationGuns:base.grades,gunIndex:reliefGunIndex(true)});
 }
}
function saveLensPorts(){
 if(p.system!=='Galileo'||!p.lensDockLayout)return;
 p.lensPorts??={};
 for(const port of world.filter(e=>e.lensDocks)){
  p.lensPorts[port.name]={doors:saveCobaltDoors(port),visitors:saveCobaltVisitors(port),batteries:port.batteries,
   batteryReload:port.batteryReload,scanned:port.scanned,scanReport:port.scanReport,aggressed:port.aggressed};
 }
 p.lensStationRounds=bolts.filter(b=>b.lensGunSource&&b.age<b.ttl).map(({source,victim,...round})=>round);
}
function restoreLensPorts(restore,arrival){
 const rounds=p.lensStationRounds;delete p.lensStationRounds;
 if(p.system!=='Galileo'||!p.lensDockLayout)return;
 for(const port of world.filter(e=>e.lensDocks)){
  const state=p.lensPorts?.[port.name];if(!state)continue;
  const {doors,visitors,...battery}=state;
  if(restore&&!arrival){
   Object.assign(port,battery);restoreCobaltDoors(port,doors);restoreCobaltVisitors(port,visitors);
  }else Object.assign(port,{scanned:state.scanned,scanReport:state.scanReport});
 }
 if(restore&&!arrival)for(const b of rounds||[]){
  const owner=laneRoutePort(b.lensGunSource);if(owner?.lensDocks)bolts.push({...b,source:owner.id});
 }
}
