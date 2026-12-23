import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function inside(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,
  mission:{source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
  spawnLocal();enterFlight();
  const wing=['ward','kade','orrel','otto'].map(expeditionShip);`);
 return run;
}

test('all three escort airframes keep their flight envelope, lights and open drive exits with the panel kits installed',()=>{
 const {run}=game({startFree:false});
 for(const [model,min,max,ports] of [
  [6,[-1.65,-.4387,-1.822],[1.65,.8,2.014],2],
  [15,[-1.6194,-.5227,-1.822],[1.6194,1.040377,2.43],2],
  [30,[-1.82,-.3925,-1.85405],[1.82,.85,1.99],3]
 ]){
  const report=run(`(()=>{
   const hull=shipMesh(${model},'#4d9c85'),b=contactTree(hull);
   const exits=hull.exhaust.map(({x,y,z,throat,liner})=>{
    const hit=meshContact(hull,[x,y,z],[0,0,1]);
    return liner>0&&z<throat&&hit&&z+hit.distance>throat&&!meshContact(hull,[x,y,z],[0,0,-1]);
   });
   return {lo:b.lo,hi:b.hi,exits,lights:hull.runningLights.length,
    valid:hull.p.length===hull.n.length&&hull.c.length===hull.p.length&&hull.e.length*3===hull.p.length&&
     hull.p.every(Number.isFinite)&&hull.n.every(Number.isFinite)};
  })()`);
  assert.ok(report.valid);
  assert.ok(min.every((v,i)=>Math.abs(v-report.lo[i])<.00001&&Math.abs(max[i]-report.hi[i])<.00001));
  assert.equal(report.lights,model===15?3:2);
  assert.equal(report.exits.length,ports);
  assert.ok(report.exits.every(Boolean));
 }
});

test('the closing flight carries each actor’s real hull dimensions and finish, leaving battle aim and recoil intact',()=>{
 const run=inside();
 const result=run(`(()=>{
  const t=7.1,cam=sphereFilmCamera(t),calls=[],r={cam,cache:new Map(),gl:true,glow(){},beam(){},field(){},
   mesh(key,make,pos,scale,basis,material){
    if(/^h[0-9]/.test(key)){calls.push({key,pos,scale,material});this.cache.set(key,{m:make()})}
   }};
  const k=expeditionShip('kade');
  k.mountAim={0:{axis:[0,-.5,.866]}};k.mountShots={0:[simTime-.1]};
  const before=JSON.stringify([k.mountAim,k.mountShots]);
  drawSphereFilmAllies(r,{age:t},cam);
  const checks=wing.map((e,i)=>{
   const fit=sphereFilmHullPose(e.model,Models.names[e.model],sphereFilmShipPose(e.expeditionRole,t),e.scale);
   const draw=calls[i+1];
   return draw.key.startsWith('h'+e.model)&&dist(fit.pos,draw.pos)<1e-6&&Math.abs(fit.scale-draw.scale)<1e-7&&
    draw.material.hullFinish===npcHullFinish(e);
  });
  return checks.every(Boolean)&&JSON.stringify([k.mountAim,k.mountShots])===before&&calls.length===5&&
   JSON.stringify(calls[0].material.hullFinish)===JSON.stringify(pilotHullFinish());
 })()`);
 assert.ok(result);
});

test('the active liner follows each individual flight socket through shutdown and relight',()=>{
 const run=inside();
 assert.ok(run(`(()=>{
  const k=expeditionShip('kade'),m=shipMesh(k.model),b=V.basis(.74,-.34,.53),s=k.scale,lit=[];
  const r={gl:true,mesh:(key,build,at,size)=>lit.push({key,at,size})};
  drawDriveCollars(r,m,k.pos,s,b,1,false,slot=>slot===0?0:.6);
  const {x,y,throat}=m.exhaust[1];
  if(lit.length!==1||lit[0].key!=='cool-drive-light'||dist(lit[0].at,mountToWorld([x,y,throat],k.pos,b,s))>.00001)return false;
  drawDriveCollars(r,m,k.pos,s,b,0);
  return lit.length===1;
 })()`));
});

test('escort guns stay attached and clear the hull even with a depressed aim and full recoil',()=>{
 const run=inside();
 const result=run(`(()=>{
  let seen=0;const bad=[];
  for(const e of wing){
   const mounts=npcWeaponMounts(e),b=V.basis(e.yaw,e.pitch,e.roll),mesh=shipMesh(e.model);
   for(const mount of mounts){
    const key=e.expeditionRole+'/'+mount.key;
    const station=npcSocket(e,mount,b);
    if(!station.shoe?.stop){bad.push(key+' has no stop');continue}
    for(const yaw of [-.52,0,.52]){
     e.mountAim={[mount.key]:{axis:V.basis(yaw,-.36)[2]}};
     e.mountShots={[mount.key]:[simTime-.1,simTime-.125]};
     const pose=npcMountPose(e,mount,mounts);
     if(dist(pose.center,pose.anchor)>.036)bad.push(key+' overtravel');
     const local=v=>V.mul(localWeaponAxis(V.sub(v,e.pos),b),1/e.scale);
     const a=local(pose.center),dir=localWeaponAxis(pose.axis,b);
     if(meshContact(mesh,a,dir,.72/e.scale))bad.push(key+' bore');
     const r={mesh(id,make,at,size,axes){
      if(!id.includes('mounted-gun'))return;
      const h=make(),z=contactTree(h).hi[2],end=V.add(at,V.mul(axes[2],size*z));
      if(!Number.isFinite(size)||!(dist(pose.muzzle,end)<=1e-5))bad.push(key+' muzzle');
      seen++;
     }};
     renderArticulatedWeapon(mount.index,pose.anchor,pose.axis,pose.center,pose.socketBasis,false,r,pose.shoe);
    }
   }
  }
  return {bad,seen};
 })()`);
 assert.deepEqual(Array.from(result.bad),[]);
 assert.equal(result.seen,57);
});
