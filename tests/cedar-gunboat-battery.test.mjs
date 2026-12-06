import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function compoundFlight(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:null,
  mission:{source:'story',index:8,step:2,n:0,system:'Tohoku',archRevision:2}});
  spawnLocal();enterFlight();
  const fly=frames=>{for(let i=0;i<frames;i++){if(radio)radio.time=0;updateFlight(.05)}};
  flight.pos=V.add(laneRoutePort('Ryuku Base').pos,[0,1100,0]);fly(44);
  flight.pos=V.add(archPort().pos,[-14749,0,0]);fly(2);
  for(const scout of archActors('advance'))hurt(scout,2000,2000,'kinetic',false,false,combatAttackerId(expeditionShip('onda')));
  fly(2);
  const midwatch=()=>expeditionShip('gunship'),finch=()=>expeditionShip('escortCruiser');
  const inspect=e=>{flight.pos=V.add(e.pos,[0,450,0]);focusId=e.id;keyFlight('KeyO',{})};
  const reload=()=>{save();startPilot('classic')};
  const fuel=()=>world.filter(e=>!e.dead&&e.kind==='salvage'&&e.good==='H-Fuel');
 `);
 return run;
}

test('Midwatch fits three K4 swivel guns and a hull-aligned fixed K5 to the mission gunboat alone',()=>{
 const run=compoundFlight();
 run(`const vessel=midwatch(),layout=cedarGunLayout(vessel),positions=layout.mounts.map(m=>
  cedarHullSeat(vessel.model,layout.bounds,m,vesselHullMesh(vessel)).surface);`);
 assert.equal(run("layout.mounts.map(m=>m.key).join(',')"),'k401,k402,k403,k501');
 assert.ok(run('positions[0][0]<0&&positions[1][0]>0&&positions[2][2]<0&&positions[3][2]>0'));
 assert.ok(run('layout.mounts.slice(0,3).every(m=>m.spec.hitPoints===23076&&m.spec.munitionHull===263.5&&m.spec.muzzle===1222.199951&&m.spec.refire===.5)'));
 assert.ok(run('layout.mounts[3].fixed&&layout.mounts[3].spec.munitionHull===815&&layout.mounts[3].spec.hitPoints===81024&&layout.mounts[3].spec.range===1000'));
 assert.ok(run("!cedarGunLayout({gunboat:true,expeditionRole:'gunship'})&&cedarGunLayout(finch())!==layout"));
});

test('each Midwatch gun fires through its own muzzle and the fixed bow gun holds its heading',()=>{
 const run=compoundFlight();
 run(`const defender=midwatch(),fired=[];
  for(const m of cedarBatteryMounts(defender)){
   const pose=cedarGunPose(defender,m);
   const dir=m.fixed?pose.axis:V.unit(V.add(V.mul(pose.base[2],.8),V.mul(pose.base[1],.6)));
   flight.pos=V.add(pose.muzzle,V.mul(dir,650));flight.vel=[0,0,0];
   let first=null;
   for(let i=0;i<60&&!first;i++){
    const begin=bolts.length;simTime+=.05;moveArchShip(defender,.05);
    first=bolts.slice(begin).find(b=>b.source===defender.id&&b.mount===m.key);
   }
   if(first)fired.push({key:m.key,error:dist(first.pos,cedarGunPose(defender,m).muzzle),
    direction:V.dot(dir,V.unit(first.vel)),speed:V.len(first.vel),ttl:first.ttl,damage:first.damage,tracking:first.track||0});
  }
  const bow=cedarGunLayout(defender).mounts[3],ahead=cedarGunPose(defender,bow).axis;
  const previous=bolts.length;flight.pos=mountToWorld([600,0,0],defender.pos,V.basis(defender.yaw,defender.pitch,defender.roll),1);
  for(let i=0;i<60;i++){simTime+=.05;moveArchShip(defender,.05)}`);
 assert.equal(run("fired.map(s=>s.key).join(',')"),'k401,k402,k403,k501');
 assert.ok(run('fired.every(s=>s.error<.0001&&s.direction>.995&&s.tracking===0)'));
 assert.ok(run('fired.slice(0,3).every(s=>Math.abs(s.speed-1222.199951)<.001&&s.ttl===.9&&s.damage===263.5*.15)'));
 assert.ok(run('Math.abs(fired[3].speed-500)<.001&&fired[3].ttl===2&&fired[3].damage===815*.15'));
 assert.ok(run("V.dot(ahead,V.basis(defender.yaw,defender.pitch,defender.roll)[2])>.999999&&!bolts.slice(previous).some(b=>b.source===defender.id&&b.mount==='k501')"));
});

test('the scanner tracks an exposed Midwatch gun and its loss persists independently of the other three',()=>{
 const run=compoundFlight();
 run(`const hull=midwatch(),mount=cedarBatteryMounts(hull)[0],pose=cedarGunPose(hull,mount);
  inspect(hull);const rows=schematicMounts(hull);
  doAction('trackgun:'+hull.id+':'+mount.key);
  const aimPoint=aimSolution(hull,600,flight.pos,true);
  hull.shield=0;const ray=V.mul(pose.base[1],-1),from=V.add(pose.center,V.mul(pose.base[1],35));
  const hit=weaponRayContact(from,ray,hull,55);
  const point=V.add(from,V.mul(ray,hit.distance));
  applyProjectileImpact({who:'player',ttl:1,weaponKind:'laser',damage:npcFittingStrength(mount)}, {entity:hull,mount:hit.mount,point});
  reload();inspect(midwatch());`);
 assert.equal(run("rows.map(m=>m.key).join(',')"),'k401,k402,k403,k501');
 assert.equal(run('hit.mount?.key'),'k401');
 assert.ok(run('dist(aimPoint,V.mix(pose.center,pose.muzzle,.55))<.001'));
 assert.ok(run("midwatch().fittingHealth.k401===0&&cedarBatteryMounts(midwatch()).length===3&&midwatch().scanReport.weapons.filter(w=>w.condition!==0).length===3"));
});
