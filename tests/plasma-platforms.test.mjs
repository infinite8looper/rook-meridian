import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const sector=`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,mission:{
 source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1,lairChart:1}});
 spawnLocal();enterFlight();const st=()=>lairState(),watch=()=>st().plasmaWatch,platform=i=>expeditionShip('shellPlatform'+i);
 watch().foldAt=1;cellPhase('approach');buildLairFlight();`;
test('the twelve charted solar frames carry six single emitters and six paired polar emitters',()=>{
 const {run}=game({startFree:false});run(sector);
 assert.equal(run("expeditionShips().filter(q=>q.plasmaBattery).length"),12);
 assert.ok(run(`shellPlatforms.every((q,i)=>{const e=platform(i),m=npcWeaponMounts(e),pose=defenseBatteryPose(e,0);
  const frame=plasmaPlatformBasis(e);return e.scale===1&&e.shield===0&&!sensorVisible(e)&&dist(e.pos,plasmaPoint(...q.slice(0,3)))<1e-8&&
   dist(pose.anchor,mountToWorld([.20759,11.861127,-.017501],e.pos,frame,1))<1e-8&&
   m.length===1&&m[0].spec.registry===(i<6?'lair_turret01':'lair_turret02')&&(pose.muzzles?.length||1)===(i<6?1:2)&&
   Math.abs(m[0].spec.range-3999.9100636)<1e-7&&npcFittingStrength(m[0])===7587})`));
 assert.ok(run(`dist(plasmaPlatformBasis(platform(9))[1],[0,-1,0])<1e-7&&
  Math.abs(dist(...defenseBatteryPose(platform(9),0).muzzles)-9.030139)<.0002`));
});
test('the plinth shields the underside and stays solid after a physical hit strips its single case',()=>{
 const {run}=game({startFree:false});run(sector+`watch().contactAt=0;watch().clock=4;`);
 for(const i of [0,6,11]){
  assert.ok(run(`(()=>{const e=platform(${i}),q=defenseBatteryPose(e,0),up=plasmaPlatformBasis(e)[1];
   const bottom=V.sub(e.pos,V.mul(up,160)),skin=weaponRayContact(bottom,up,e,260);
   const nose=V.add(q.muzzle,V.mul(q.axis,8)),inward=V.mul(q.axis,-1),h=weaponRayContact(nose,inward,e,20);
   if(!skin||skin.mount||h?.mount?.key!=='t0')return false;
   resolveProjectileContact({who:'player',damage:7587,shieldDamage:0,weaponKind:'laser'},{entity:e,mount:h.mount,point:q.muzzle});
   return e.health===e.maxHealth&&!e.dead&&!npcWeaponMounts(e).length&&!weaponRayContact(nose,inward,e,8.1)?.mount&&!!choirDefenseSurface(e,(m,p,b,k)=>orientedMeshContact(m,p,b,k,bottom,up,260));})()`),'platform '+i);
 }
 run("save();startPilot('classic')");
 assert.ok(run("[0,6,11].every(i=>platform(i).fittingHealth.t0===0&&!platform(i).dead&&!sensorVisible(platform(i)))"));
});
test('named solar pilot gates hostility, holds fire behind its deck, and independently fires a converging volley at either escort or pilot',()=>{
 const {run}=game({startFree:false});run(sector+`
  const cut=platform(6),fit=plasmaPlatformGun(cut),pose=()=>defenseBatteryPose(cut,0),dt=.02;
  const post=V.add(pose().muzzle,V.mul(pose().axis,2300));
  const depart=[9e4,9e4,9e4];flight.pos=post;flight.vel=[0,0,0];const k=expeditionShip('kade'),w=expeditionShip('ward');
  k.pos=depart.slice();w.pos=depart.slice();const other=world.slice();world=world.filter(q=>q===cut||q===k||q===w);
  watch().contactAt=0;watch().clock=2.9999;const fire=()=>movePlasmaDefense(cut,st(),dt);
  for(let n=0;n<200;n++)fire();const quiet=bolts.length===0;
  watch().clock=3;for(let n=0;n<300&&!bolts.length;n++)fire();
  const volley=bolts.slice(),aimPoint=post;const initial=pose();`);
 assert.ok(run('quiet&&volley.length===2&&dist(volley[0].pos,volley[1].pos)>9'));
 assert.ok(run(`volley.every(b=>b.gunSpec===fit&&b.damage===fit.damage&&Math.abs(b.ttl-2.65)<1e-8&&b.emitterRole===cut.expeditionRole&&
  V.dot(V.unit(b.vel),V.unit(V.sub(aimPoint,b.pos)))>.9999999)&&cut.sphereGunnery.range>3079&&cut.sphereGunnery.range<5721`));
 run(`flight.pos=depart.slice();k.pos=post;bolts=[];for(let n=0;n<700&&!bolts.some(b=>b.emitterTarget==='kade');n++)fire();
  const oldRound=bolts.find(b=>b.emitterTarget==='kade');oldRound.age=.32;const original=JSON.stringify([oldRound.pos,oldRound.vel,cut.sphereGunnery,cut.batteries]);
  world=other;save();startPilot('classic');const held=bolts.find(b=>b.emitterTarget==='kade'&&b.age===.32),fresh=platform(6);`);
 assert.ok(run(`held.source===fresh.id&&held.victim===expeditionShip('kade').id&&held.gunSpec.registry==='lair_turret02'&&
  JSON.stringify([held.pos,held.vel,fresh.sphereGunnery,fresh.batteries])===original`));
});
test('one old fractional solar transfers wear once while an already destroyed station stays lost',()=>{
 const {run}=game({startFree:false});run(sector+`save();const raw=JSON.parse(localStorage.getItem(slotKey('classic'))),s=raw.mission.expeditionState;
  delete s.plasmaWatch.surveyedPlatforms;s.ships.shellPlatform3.health=325;s.ships.shellPlatform7.health=650;s.lost.push('shellPlatform4');
  localStorage.setItem(slotKey('classic'),JSON.stringify(raw));startPilot('classic');`);
 assert.ok(run("platform(3).health===1e35&&platform(3).fittingHealth.t0===3793.5&&!platform(4)&&platform(7).fittingHealth.t0===7587"));
 run("save();startPilot('classic')");assert.equal(run("platform(3).fittingHealth.t0"),3793.5);
});
test('the second polar barrel cannot shoot through the rim when the first clears it',()=>{
 const {run}=game({startFree:false});run(sector+`
  const p10=platform(9),seat=defenseMount(p10,0).b,el=-7.4*Math.PI/180;
  const boreTest=(yaw)=>{const az=yaw*Math.PI/180;
  const flat=V.add(V.mul(seat[2],Math.cos(az)),V.mul(seat[0],Math.sin(az)));
  const axis=V.add(V.mul(flat,Math.cos(el)),V.mul(seat[1],Math.sin(el)));
  p10.batteries=[axis];const pose=defenseBatteryPose(p10,0);
  flight.pos=V.add(pose.muzzle,V.mul(axis,720));flight.vel=[0,0,0];world=[p10];
  p10.sphereGunnery={range:4000,scan:0,slots:[{target:'pilot',sinceShot:1,cooldown:0,phase:0,period:0,burst:1,rest:2}]};
  const visibility=pose.muzzles.map(m=>plasmaMuzzleClear(p10,m,flight.pos));
  bolts=[];updateSphereBattery(p10,0,plasmaPlatformGun(p10));
  return {visibility,shots:bolts.length,first:bolts.length&&dist(bolts[0].pos,pose.muzzle)<.01}};
  const left=boreTest(11.9),right=boreTest(214.2);`);
 assert.deepEqual([...run('left.visibility')],[true,false]);
 assert.deepEqual([...run('right.visibility')],[false,true]);
 assert.ok(run('left.shots===1&&left.first&&right.shots===0'));
});
