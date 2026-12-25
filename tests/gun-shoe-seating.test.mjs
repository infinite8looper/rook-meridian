import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('registered fixed guns and turrets have a physical footprint on the rendered hull',()=>{
 const run=game().run;
 const stats=run(`(()=>{
  const out={count:0,castings:0,overhang:0,unsupported:0,largestGap:0,largestBare:0};
  const base=Items.mountBase();
  for(const h of U.ships)for(const turret of [false,true])for(let slot=0;slot<(turret?h.turrets:h.mounts);slot++){
   const mesh=shipMesh(h.model),scale=pilotHullScale,ventral=turret&&slot%2===1;
   const seat=turret?turretSocket(h.model,slot):fixedSocket(h.model,slot);
   const frame=weaponSocketFrame(h.model,slot,turret,[0,0,0],V.basis(),scale);
   const normal=seat.normal,right=ventral?V.mul(seat.basis[0],-1):seat.basis[0],forward=seat.basis[2];
   const ray=(point)=>meshContact(mesh,V.add(point,V.mul(normal,.20/scale)),V.mul(normal,-1),3/scale);
   for(const x of [-1,0,1])for(const z of [-1,0,1]){
    const sample=mountToWorld([x*.225/scale,0,z*.189/scale],seat.surface,[right,normal,forward],1),hit=ray(sample);
    if(!hit)out.overhang++;
    else if(hit.distance*scale-.20>out.largestBare){
     out.largestBare=hit.distance*scale-.20;
     out.worstSeat={name:h.name,model:h.model,turret,slot,x,z};
    }
   }
   let feet=[];
   if(frame.shoe){
    out.castings++;const added=frame.shoe.model().p.slice(base.p.length);
    for(let i=0;i<added.length;i+=9){
     const face=[0,3,6].map(j=>added.slice(i+j,i+j+3)),rim=face.filter(v=>v[1]<-.54);
     feet.push(...rim);
     if(rim.length===3)feet.push(V.mul(V.add(rim[0],V.add(rim[1],rim[2])),1/3));
     for(let j=0;j<rim.length;j++)feet.push(V.mix(rim[j],rim[(j+1)%rim.length],.5));
    }
   }else{
    for(let x=0;x<5;x++)for(let z=0;z<5;z++)feet.push([.625*(x/2-1),-.59,.525*(z/2-1)]);
   }
   if(!feet.length)out.unsupported++;
   for(const foot of feet){
    const point=V.mul(mountToWorld(foot,frame.anchor,[right,normal,forward],.36),1/scale),hit=ray(point);
    if(!hit)out.unsupported++;else out.largestGap=Math.max(out.largestGap,hit.distance*scale-.20);
   }
   out.count++;
  }
  return out;
 })()`,120000);
 assert.equal(stats.count,325);assert.ok(stats.castings>0);
 assert.equal(stats.overhang,0);assert.ok(stats.largestBare<.1,JSON.stringify(stats));
 assert.equal(stats.unsupported,0);assert.ok(stats.largestGap<.002,JSON.stringify(stats));
});

test('Kestrel tank conversions keep both starboard bases on the same supporting rib',()=>{
 const {run}=game();
 const pads=run(`(()=>{
  const model=U.ships.find(s=>s.registry==='Kestrel Expedition').model,mesh=shipMesh(model);
  return [4,5].map(i=>{
   const s=turretSocket(model,i);
   return {point:s.surface,error:gunShoeError(mesh,s,pilotHullScale)};
  });
 })()`);
 assert.ok(pads.every(s=>s.point[0]>0&&s.error<.01),JSON.stringify(pads));
 for(const axis of [0,2])assert.ok(Math.abs(pads[0].point[axis]-pads[1].point[axis])<.01);
});

test('an imported narrow hull carries a tapered gun shoe at player and NPC scales',()=>{
 const {run}=game();
 run(`const narrow={p:[],n:[],c:[],e:[],hardpoints:[[0,.04,0]]};
  const lo=[-.04,-.04,-1],hi=[.04,.04,1];
  for(let face=0;face<3;face++)for(const end of [0,1]){
   const quad=[];
   for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
    const v=[0,0,0];v[face]=end?hi[face]:lo[face];
    v[(face+1)%3]=(a?hi:lo)[(face+1)%3];v[(face+2)%3]=(b?hi:lo)[(face+2)%3];quad.push(v);
   }
   for(const i of [0,1,2,0,2,3])narrow.p.push(...quad[i]);
  }
  const stock=fixedSocket(0,0),name=Models.names[0].toLowerCase();
  imported={meshes:new Map([[name,narrow]])};const fitted=fixedSocket(0,0);
  const npc=makeEnemy([30,400,110]);Object.assign(npc,{model:0,scale:.95,yaw:.67,pitch:.2,roll:-.4,shield:0,gunSlots:1});
  const mounts=npcWeaponMounts(npc),pose=npcMountPose(npc,mounts[0],mounts);
  const player=playerMountPose(0,false,U.guns[0]);
  let produced=null;visitNpcEquipment(npc,{fitting(){},glow(){},mesh(k,make){if(k===pose.shoe.key)produced=make()}});
  const additional=produced.p.slice(Items.mountBase().p.length),bottom=[];
  for(let i=0;i<additional.length;i+=3)if(additional[i+1]<-.55)bottom.push(additional.slice(i,i+3));
  const reachesSkin=bottom.every(v=>Math.abs(v[0]*.36)<=.04*.95+1e-7);
  const gunPoint=V.mix(pose.center,pose.muzzle,.5),axis=pose.socketBasis[1];
  const hit=weaponRayContact(V.add(gunPoint,V.mul(axis,2)),V.mul(axis,-1),npc,3);
  const same=pose.shoe===npcMountPose(npc,mounts[0],mounts).shoe;
  imported=null;const stockRestored=fixedSocket(0,0)===stock;`);
 assert.ok(run('player.shoe&&stock!==fitted&&stockRestored&&same&&produced===pose.shoe.model()'));
 assert.ok(run('bottom.length>0&&reachesSkin&&player.shoe!==pose.shoe&&hit?.mount?.key==="0"'));
});

test('the salvage rig and racer use mirrored pads at both pilot and patrol scale',()=>{
 const {run}=game();
 run(`const padsFit=(model)=>{
  const mesh=shipMesh(model),seats=[fixedSocket(model,0),fixedSocket(model,1)];
  return seats[0].surface[0]<-.5&&Math.abs(seats[0].surface[0]+seats[1].surface[0])<1e-6&&
   seats.every((seat,slot)=>dist(seat.surface,mesh.hardpoints[slot])<1e-6&&
    [pilotHullScale,3].every(scale=>gunShoeError(mesh,seat,scale)<.002));
 };`);
 assert.ok(run('padsFit(40)&&padsFit(31)'));
 assert.ok(run(`const mesh31=shipMesh(31),top=turretSocket(31,0),emitter=fixedSocket(31,0,'tractor');
  mesh31.wearPanelCount>30&&mesh31.runningLights.length===2&&
  gunShoeError(mesh31,top,3)<.002&&top.surface[1]>.3&&
  dist(emitter.surface,[0,-.28,1.12])<1e-6&&emitter.normal[1]<-.99`));
});

test('every gun and turret on the seven Crownwell, Greenwater and Four Winds wrecks touches the drawn hull',()=>{
 const {run}=game();
 const rows=[];
 for(const system of ['New London','Dublin','Shikoku']){
  run(`arrive('${system}')`);
  rows.push(...JSON.parse(run(`JSON.stringify(world.filter(w=>w.outerWreck&&w.kind==='wreck').flatMap(w=>{
   const mesh=dawnWreckHull(w),site=wreckSurveySite(w),base=Items.mountBase();
   const lots=dawnManifest(w).filter(l=>Number.isInteger(l.index));
   if(site.fixedGun!==undefined)lots.push({...lots[0],mountSlot:site.fixedGun});
   return lots.map(lot=>{
    const turret=!!U.guns[lot.index].turret,ventral=turret&&lot.mountSlot%2===1;
    const frame=wreckGunSeat({...w,pos:[0,0,0]},V.basis(),lot,0).socket;
    const [right,normal,forward]=[V.mul(frame.basis[0],ventral?-1:1),V.mul(frame.basis[1],ventral?-1:1),frame.basis[2]];
    const feet=[];
    if(frame.shoe){
     const added=frame.shoe.model().p.slice(base.p.length);
     for(let i=0;i<added.length;i+=3)if(added[i+1]<-.54)feet.push(added.slice(i,i+3));
    }else for(let x=0;x<5;x++)for(let z=0;z<5;z++)feet.push([.625*(x/2-1),-.59,.525*(z/2-1)]);
    let gap=feet.length?0:null;
    for(const foot of feet){
     const point=V.mul(mountToWorld(foot,frame.anchor,[right,normal,forward],.36),1/w.scale);
     const hit=meshContact(mesh,V.add(point,V.mul(normal,.2/w.scale)),V.mul(normal,-1),3/w.scale);
     if(!hit){gap=null;break}
     gap=Math.max(gap,hit.distance*w.scale-.2);
    }
    return [w.name,turret?'turret':'gun',lot.mountSlot,gap];
   });
  }))`)));
 }
 // Fifteen recoverable guns, three turrets and the Crusader's fixed sixth gun.
 assert.equal(rows.length,19);
 for(const [name,kind,slot,gap] of rows)assert.ok(gap!==null&&gap<.002,name+' '+kind+' '+slot+' · '+gap+' m');
});
