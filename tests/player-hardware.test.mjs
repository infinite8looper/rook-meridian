import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('banked cockpit fire leaves the hull clear at centre, edges and corners',()=>{
 const {run}=game();
 const checks=run(`(()=>{
  world=[];focusId=null;flight.view='cockpit';
  Object.assign(flight,{pos:[82,-102,63],yaw:.74,pitch:-.34,roll:.53,direction:V.basis(.74,-.34,.53)});
  const bad=[],reports=[];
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
      if(hit||!pose.muzzle.every(Number.isFinite))bad.push([name,key,x,y,age,hit?.distance]);
      tested++;
     }
    }
   }
   reports.push({name,fired,tested,slots:p.mounts.length});
  }
  return {bad,reports};
 })()`);
 assert.equal(checks.bad.length,0,JSON.stringify(checks.bad));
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
    const name=/^equipment-(sleeve|ram|yoke)|^mounted-gun/.exec(key)?.[0];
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
   const yoke=span(parts['equipment-yoke']),gun=parts['mounted-gun'];
   let behind=Infinity;
   for(let i=0;i<gun.mesh.p.length;i+=3)if(gun.mesh.p[i+2]<-1.9){
    const d=V.sub(mountToWorld(gun.mesh.p.slice(i,i+3),gun.pos,gun.basis,gun.scale),pose.anchor);
    behind=Math.min(behind,-V.dot(d,pose.socketBasis[2]));
   }
   out.push({pitch,fired,overlap:sleeve.high-ram.low,neck:ram.high-yoke.low,mast:sleeve.radius,behind});
  }
  return out;
 })()`);
 assert.equal(poses.length,26);
 for(const pose of poses){
  assert.ok(pose.overlap>.01&&pose.neck>.005,JSON.stringify(pose));
  assert.ok(pose.behind>pose.mast,JSON.stringify(pose));
 }
});
