import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const corporate=`p=newPilot('free');p.system='Omega-7';p.port=null;spawnLocal();enterFlight();p.claimTraffic={next:2,wait:{}};
createClaimTrain(2,1,1,claimRuns[2].center.slice(),true,true);const carrier=()=>world.find(e=>e.claimArmored);`;
const juniper=`p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,juniperSurvey:1,juniperFerryChart:1,
mission:{source:'story',index:12,step:3,n:0,system:'Omicron Minor',liftChart:1,evacRevision:1}});
stationFerry(p.system);spawnLocal();enterFlight();const carrier=()=>expeditionShip('lighter');`;

test('the two shoulder turrets traverse opposite stops and submit shots along their pitched, banked barrels',()=>{
 const {run}=game();run(corporate+`const carrierShip=carrier();Object.assign(carrierShip,{yaw:.52,pitch:.25,roll:-.32});
 const basis=V.basis(carrierShip.yaw,carrierShip.pitch,carrierShip.roll),mounts=npcWeaponMounts(carrierShip);
 const shoot=(side,slot)=>{
  const ship=carrierShip,m=mounts[slot],socket=npcSocket(ship,m,basis),bearing=side*Math.PI/3,pitch=.85;
  const axis=worldWeaponAxis([Math.sin(bearing)*Math.cos(pitch),Math.sin(pitch),Math.cos(bearing)*Math.cos(pitch)],socket.basis);
  const victim={pos:V.add(socket.anchor,V.mul(axis,380)),vel:[0,0,0]},order=V.unit(V.sub(victim.pos,ship.pos));
  for(let i=0;i<100;i++)updateNpcEquipment(ship,order,.04,victim);
  const accepted=[],bank=npcWeaponBank(ship);bank.time+=4;bank.energy=100;
  const launch=launchBolt;try{launchBolt=(pos,vel,shot)=>accepted.push({pos,vel,shot});fireNpcGuns(ship,order,victim,true,victim.pos,.04)}finally{launchBolt=launch}
  const result=accepted.find(row=>row.shot.mount===m.key),pose=npcMountPose(ship,m,mounts);
  return {yaw:ship.mountAim[m.key].yaw*180/Math.PI,fired:!!result,consistent:result&&dist(result.pos,pose.muzzle)<.4&&V.dot(V.unit(result.vel),pose.axis)>.9999};
 };
 const outcomes=[shoot(1,4),shoot(-1,4),shoot(1,5),shoot(-1,5)];`);
 const rows=JSON.parse(run('JSON.stringify(outcomes)'));
 assert.deepEqual(rows.map(r=>r.fired),[true,false,false,true]);
 assert.ok(rows[0].consistent&&rows[3].consistent);
 assert.ok(Math.abs(rows[1].yaw+40)<.001&&Math.abs(rows[2].yaw-40)<.001);
});

test('a turret tracks a crossing pilot through the normal null-victim projectile path',()=>{
 const {run}=game();run(corporate+`const hauler=carrier(),b=V.basis(hauler.yaw,hauler.pitch,hauler.roll);
 const m=npcWeaponMounts(hauler)[4],socket=npcSocket(hauler,m,b);
 const direction=worldWeaponAxis([.45,.8,.39],socket.basis);
 flight.pos=V.add(socket.anchor,V.mul(direction,460));flight.vel=V.mul(socket.basis[0],145);
 const aim=V.unit(V.sub(flight.pos,hauler.pos));for(let tick=0;tick<120;tick++)updateNpcEquipment(hauler,aim,.025,flight);
 const sample=npcMountPose(hauler,m),direct=V.unit(V.sub(flight.pos,sample.anchor)),spread=Math.acos(V.dot(direct,sample.axis));
 const travel=launchBolt,rounds=[];try{launchBolt=(pos,vel,shot)=>rounds.push(shot);fireNpcGuns(hauler,aim,null,true,flight.pos,.04)}finally{launchBolt=travel}`);
 assert.ok(run("spread>Math.PI/30&&rounds.some(r=>r.mount==='t4'&&r.victim==null)"));
});

for(const [name,setup] of [['corporate',corporate],['Juniper',juniper]])test(name+' restores missing, damaged, and aimed turrets through Continue and retains its individual last scan',()=>{
 const {run}=game();run(setup+`let transport=carrier();transport.shield=0;flight.pos=V.add(transport.pos,[0,30,15]);const savedSlot=p.slot;
 const complete=npcWeaponMounts(transport);const damage=(m,proportion)=>hitNpcFitting(transport,m,npcFittingStrength(m)*proportion,transport.pos,false);
 scanShip(transport);const findEntry=()=>Object.values(p.notebook).find(e=>e.type==='vessel'&&e.model===transport.model);
 const before=findEntry().fit.guns.length;damage(complete[4],1);damage(complete[5],.25);
 const oldScan=findEntry().fit.guns.length;
 updateNpcEquipment(transport,[.35,.75,.55],.1);npcWeaponBank(transport).ready.t5=2.375;scanShip(transport);
 const savedAim=JSON.stringify(transport.mountAim.t5),savedHP=transport.fittingHealth.t5;save();startPilot(savedSlot);transport=carrier();
 const sample={before,oldScan,live:npcWeaponMounts(transport).length,all:npcWeaponMounts(transport,true).length,dead:transport.fittingHealth.t4,hp:transport.fittingHealth.t5,savedHP,
  aim:JSON.stringify(transport.mountAim?.t5)===savedAim,clock:transport.weaponBank.ready.t5,notebook:validNotebookEntry(findEntry()),retained:findEntry().fit.guns.length,
  recorded:findEntry().fittings.find(f=>f.label==='Turret 5').condition,scan:transport.scanReport.ship,correctFrame:findEntry().fit.mountAim.t5.armoredSeat};
 transport.mountAim.t5={axis:[1,0,0],yaw:1.57,pitch:0};
 const m=npcWeaponMounts(transport).find(m=>m.key==='t5'),pose=npcMountPose(transport,m,[m]);sample.legacy=V.dot(pose.axis,pose.socketBasis[2])>.9999;
 `);
 const s=JSON.parse(run('JSON.stringify(sample)'));
 assert.deepEqual([s.before,s.oldScan,s.live,s.all,s.dead,s.hp===s.savedHP,s.aim,s.clock,s.notebook,s.retained,s.recorded,s.correctFrame,s.legacy],[9,9,8,9,0,true,true,2.375,true,8,0,true,true]);
 assert.match(s.scan,/Armored/i);
});
