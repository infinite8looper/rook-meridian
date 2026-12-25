import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// A gun always fires at its aim point, even where its own hull is in the way.
// Raising it on a strut may clear such a shot but must never block another.
test('raised guns add no obstruction to banked cockpit fire at centre, edges and corners',()=>{
 const {run}=game();
 const checks=run(`(()=>{
  world=[];focusId=null;flight.view='cockpit';
  Object.assign(flight,{pos:[82,-102,63],yaw:.74,pitch:-.34,roll:.53,direction:V.basis(.74,-.34,.53)});
  const bad=[],reports=[];let crossed=0,before=0;
  for(const [name,bank] of [['Lintel',[172,107,107,107]],['Waylark',[0]],['Waylark',[170]],['Goshawk',[107]]]){
   p.ship=U.ships.findIndex(h=>h.name===name);
   p.mounts=Array.from({length:ship().mounts},(_,i)=>bank[i%bank.length]);
   p.gun=bank[0];p.turretMounts=[];p.weaponStandby={};
   const hull=shipMesh(ship().model);
   let tested=0,fired=0;
   for(const x of [-1,0,1])for(const y of [-1,0,1]){
    simTime+=2;
    Object.assign(flight,{energy:100,mountAim:{},mountShots:{},mountFired:{},gunTimers:[],cam:null});
    Object.assign(mouse,{inside:true,x,y,fire:true});stick.active=false;
    const c=flightCamera(.016),v=Math.tan(c.fov/2);
    renderer.cam=c;renderer.lens=[v*16/9,v];
    for(let i=0;i<60;i++)updatePlayerEquipment(1/60);
    bolts=[];beamShots=[];firePrimary();
    fired+=Object.keys(flight.mountFired).length;
    for(const age of [0,.125]){
     simTime+=age;
     for(const {key,index} of weaponMounts()){
      const pose=playerMountPose(+key,false,U.guns[index]);
      const hit=orientedMeshContact(hull,flight.pos,flight.direction,pilotHullScale,pose.muzzle,pose.axis,50);
      const seated=orientedMeshContact(hull,flight.pos,flight.direction,pilotHullScale,pose.seatMuzzle,pose.bearing,50);
      if(hit&&!seated||!pose.muzzle.every(Number.isFinite))bad.push([name,key,x,y,age,hit?.distance]);
      if(hit)crossed++;if(seated)before++;
      tested++;
     }
    }
   }
   reports.push({name,fired,tested,slots:p.mounts.length});
  }
  return {bad,reports,crossed,before};
 })()`);
 assert.equal(checks.bad.length,0,JSON.stringify(checks.bad));
 assert.ok(checks.crossed<=.75*checks.before,checks.crossed+' of '+checks.before);
 for(const {name,fired,tested,slots} of checks.reports){
  assert.ok(slots>=3&&fired>=7*slots,name+' fired '+fired);
  assert.equal(tested,18*slots);
 }
});

test('the rail keeps its roll as a round leaves a banked ship with transverse velocity',()=>{
 const {run}=game();
 const result=run(`(()=>{
  world=[];flight.pos=[0,0,0];flight.direction=V.basis(0,0,1.1);flight.roll=1.1;
  flight.vel=[48,13,24];focusId=makeEnemy([0,0,510],false,0).id;
  const seat=missileRackFrame(),origin=missileLaunchPosition();
  secondary();
  const b=bolts.at(-1),axis=V.unit(b.vel);
  const errors=[],separation=dist(origin,b.pos);
  let previous=seat.basis;
  for(let i=0;i<=160;i++){
   b.age=i/1000;
   const frame=flyingRoundBasis(b,axis);
   if(!frame.every((v,j)=>Math.abs(V.len(v)-1)<1e-6&&dist(v,previous[j])<.06))errors.push(i);
   if(dist(V.cross(frame[0],frame[1]),frame[2])>1e-6)errors.push(i);
   if(i<28&&frame.some((v,j)=>dist(v,seat.basis[j])>1e-6))errors.push(i);
   previous=frame;
  }
  return [separation,errors.length,dist(previous[2],axis),dist(seat.basis[2],axis)];
 })()`);
 assert.ok(result[0]<1e-6&&result[1]===0&&result[2]<1e-6&&result[3]>.05,JSON.stringify(result));
});

test('an external inspection camera sees a continuous beam out of the moving muzzle',()=>{
 const {run}=game();
 const result=run(`(()=>{
  const from=[1,0,0],to=[1,0,100],segments=[];
  bolts=[];beamShots=[{born:simTime,from,to,life:.18,width:.3,color:'#ca95ff'}];
  renderBeams({cam:{eye:[2,1,1],closeupDetail:true},glow(){},beam(...args){segments.push(args)}});
  return [segments.length,dist(segments[0][0],from),dist(segments[0][1],to)];
 })()`);
 assert.deepEqual(Array.from(result),[1,0,0]);
});

test('the afterglow follows the gun while the original beam and collision endpoint stay fixed',()=>{
 const {run}=game();
 const result=run(`(()=>{
  world=[];focusId=null;beamShots=[];bolts=[];
  flight.pos=[0,0,0];flight.direction=V.basis();flight.view='chase';
  p.ship=U.ships.findIndex(h=>h.name==='Lintel');
  const id=U.guns.findIndex(g=>g.name==='Violet Lance VII');
  p.gun=id;p.mounts=[id];p.turretMounts=[];flight.energy=100;
  firePrimary();
  const b=beamShots[0],start=b.from.slice(),end=b.to.slice();
  simTime+=.052;flight.pos=[.35,.2,2.3];
  const pose=playerMountPose(0,false,U.guns[id]);
  const r={cam:{eye:V.add(pose.muzzle,[2,1,1]),closeupDetail:true},glow(){},beam:SpaceRenderer.prototype.beam};
  renderBeams(r);
  return [dist(start,b.from),dist(end,b.to),dist(start,pose.muzzle),r.rays.length,
   dist(pose.muzzle,r.rays[0].from),dist(r.rays[0].to,r.rays[1].from),
   dist(r.rays[1].to,end),r.rays[0].waist,r.rays[0].width];
 })()`);
 assert.ok(result[0]===0&&result[1]===0&&result[2]>2&&result[3]===2,JSON.stringify(result));
 assert.ok(result[4]<1e-7&&result[5]<1e-7&&result[6]===0);
 assert.ok(result[7]>0&&result[7]<result[8]);
});

test('all five raised Goshawk guns converge on the aim point at short and long range',()=>{
 const {run}=game();
 const shots=run(`(()=>{
  const out=[],keep=aimAt;flight.view='chase';
  p.ship=U.ships.findIndex(h=>h.name==='Goshawk');
  const id=U.guns.findIndex(g=>g.name==='Violet Lance VII'),mesh=shipMesh(ship().model);
  p.gun=id;p.mounts=Array(ship().mounts).fill(id);p.turretMounts=[];
  try{for(const range of [25,60,600,1500])for(const [x,y] of [[0,0],[.2,.1],[-.2,-.1]]){
   Object.assign(flight,{pos:[0,0,0],direction:V.basis(.3,.2,.6),energy:1e4,mountAim:{},mountShots:{},mountFired:{}});
   world=[];focusId=null;bolts=[];beamShots=[];simTime+=10;
   const hit=V.mul(worldWeaponAxis(V.unit([x,y,1]),flight.direction),range);
   aimAt=()=>({hit,x:.5,y:.5,assist:false});
   for(let i=0;i<200;i++)updatePlayerEquipment(.05);
   firePrimary();
   for(const b of beamShots){
    const d=V.unit(V.sub(b.to,b.from)),q=V.sub(hit,b.from),local=v=>localWeaponAxis(v,flight.direction);
    out.push({range,x,y,miss:V.len(V.sub(q,V.mul(d,V.dot(q,d)))),
     blocked:!!meshContact(mesh,V.mul(local(b.from),1/pilotHullScale),local(d))});
   }
  }}finally{aimAt=keep}
  return out;
 })()`);
 assert.equal(shots.length,60);
 for(const shot of shots)assert.ok(shot.miss<.01&&!shot.blocked,JSON.stringify(shot));
});

test('the lifting mast stays joined and the breech drops behind it through the full pitch arc',()=>{
 const {run}=game();
 const poses=run(`(()=>{
  world=[];flight.pos=[0,0,0];flight.direction=V.basis(.3,.2,.6);
  p.ship=U.ships.findIndex(h=>h.name==='Lintel');
  const id=U.guns.findIndex(g=>g.name==='Violet Lance VII');
  p.gun=id;p.mounts=[id];p.turretMounts=[];
  const out=[];
  for(let k=-6;k<=6;k++)for(const fired of [false,true]){
   const pitch=k*Math.PI/18;
   flight.mountAim={0:{axis:[0,Math.sin(pitch),Math.cos(pitch)]}};
   flight.mountShots=fired?{0:[simTime-.125]}:{};
   const parts={},pose=playerMountPose(0,false,U.guns[id]),up=pose.socketBasis[1];
   visitPlayerEquipment(flight,{mesh(key,make,pos,scale,basis){
    const name=/^equipment-(sleeve|ram|lug|yoke)|^mounted-gun/.exec(key)?.[0];
    if(name&&!parts[name])parts[name]={mesh:make(),pos,scale,basis};
   }});
   const span=part=>{const y=[],r=[];
    for(let i=0;i<part.mesh.p.length;i+=3){
     const d=V.sub(mountToWorld(part.mesh.p.slice(i,i+3),part.pos,part.basis,part.scale),pose.anchor),h=V.dot(d,up);
     y.push(h);r.push(V.len(V.sub(d,V.mul(up,h))));
    }
    return {low:Math.min(...y),high:Math.max(...y),radius:Math.max(...r)};
   };
   const sleeve=span(parts['equipment-sleeve']),ram=span(parts['equipment-ram']);
   const gun=parts['mounted-gun'];
   let behind=Infinity;
   for(let i=0;i<gun.mesh.p.length;i+=3)if(gun.mesh.p[i+2]<-1.9){
    const d=V.sub(mountToWorld(gun.mesh.p.slice(i,i+3),gun.pos,gun.basis,gun.scale),pose.anchor);
    behind=Math.min(behind,-V.dot(d,pose.socketBasis[2]));
   }
   // The rod ends in a pin between the two arms of the lug, and the
   // lug is part of the cradle that carries the gun.
   const ends=part=>[-Infinity,Infinity].map((_,k)=>{
    const top=part.mesh.p.filter((v,i)=>i%3===1).reduce((a,b)=>k?Math.max(a,b):Math.min(a,b));
    return mountToWorld([0,top,0],part.pos,part.basis,part.scale);
   });
   const lug=parts['equipment-lug'],rod=parts['equipment-ram'],tube=parts['equipment-sleeve'];
   const pinGap=dist(rod.pos,V.add(ends(lug)[0],V.mul(lug.basis[1],.074*lug.scale)));
   const neck=V.dot(V.sub(ends(lug)[1],ends(parts['equipment-yoke'])[0]),lug.basis[1]);
   // Nothing on the gun may enter the strut above its turntable.
   const local=q=>gun.basis.map(v=>V.dot(V.sub(q,gun.pos),v)/gun.scale);
   const seat=local(playerSocket(0,false).anchor),level=gun.basis.map(v=>V.dot(up,v));
   const foot=local(tube.pos),top=local(rod.pos),strut=V.unit(V.sub(top,foot));
   const reach=dist(top,foot),joint=dist(local(ends(tube)[1]),foot),m=gun.mesh.p;
   let clear=Infinity;
   for(let i=0;i<m.length;i+=9)for(let a=0;a<=6;a++)for(let b=0;b<=6-a;b++){
    const c=6-a-b,x=(m[i]*a+m[i+3]*b+m[i+6]*c)/6,y=(m[i+1]*a+m[i+4]*b+m[i+7]*c)/6,z=(m[i+2]*a+m[i+5]*b+m[i+8]*c)/6;
    if((x-seat[0])*level[0]+(y-seat[1])*level[1]+(z-seat[2])*level[2]<0)continue;
    const u=x-foot[0],v=y-foot[1],w=z-foot[2],h=u*strut[0]+v*strut[1]+w*strut[2];
    if(h<0||h>reach)continue;
    const gap=Math.sqrt(Math.max(0,u*u+v*v+w*w-h*h))*gun.scale-(h<=joint?.05:.027);
    if(gap<clear)clear=gap;
   }
   out.push({pitch,fired,overlap:sleeve.high-ram.low,pinGap,neck,clear,mast:sleeve.radius,behind});
  }
  return out;
 })()`);
 assert.equal(poses.length,26);
 for(const pose of poses){
  assert.ok(pose.overlap>.01&&pose.pinGap<.002&&pose.neck>.005,JSON.stringify(pose));
  assert.ok(pose.clear>.01,JSON.stringify(pose));
  assert.ok(pose.behind>pose.mast,JSON.stringify(pose));
 }
});
