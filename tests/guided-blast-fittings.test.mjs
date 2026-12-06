import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function sector(){
 const {run}=game();
 run(`world=[];p.system='Omicron Alpha';p.dawnWorldSurvey=1;p.siltPatrol={wait:20,nextSlot:1};
  flight.pos=[0,0,-500];flight.direction=V.basis(.3,-.2,.5);
  function warhead(registry,who='player'){
   const missileIndex=U.secondaries.findIndex(s=>s.registry===registry),s=U.secondaries[missileIndex];
   return {who,missileIndex,damage:s.damage,shieldDamage:s.shieldDamage};
  }
  let scout=buildSiltPilot('scout',0,[100,20,55]);Object.assign(scout,{shield:0,yaw:.8,pitch:.4,roll:-.7});
  const held=(e,m)=>e.fittingHealth?.[m.key]??npcFittingConditionScale(m);
  const near=(a,b)=>Math.abs(a-b)<1e-7;`);
 return run;
}

test('a moving NPC exposes each rotated fitting to its own blast band and a loaded rail takes one hit',()=>{
 const run=sector();
 run(`const impact=[-90,10,35],end=scout.pos.slice(),cases=guidedFittingSpheres(scout,impact);
  const rack=npcLauncherRack({...scout,pos:impact},'launcher'),edge=V.add(rack.pos,V.mul(rack.basis[0],13));
  const shot=warhead('Stalker'),yields=[];
  for(const [m,s] of cases){
   const d=Math.max(0,dist(edge,s.center)**2-s.radius**2);
   const band=d<256/9?1:d<1024/9?2/3:d<256?1/3:0;
   yields.push({m,band,loss:shot.damage*band*npcFittingConditionScale(m)/npcFittingStrength(m)});
  }
  const hp=scout.health,stock=scout.missileStock;
  const missed=guidedBlastFittings(shot,scout,edge,end),noState=!scout.fittingHealth&&!scout.damageContributors&&!scout.weaponBank;
  const struck=guidedBlastFittings(shot,scout,edge,impact);`);
 assert.ok(run('!missed&&noState&&struck'));
 assert.ok(run('new Set(yields.map(r=>r.band)).size>=2&&yields.find(r=>r.m.key==="launcher").band>0'));
 assert.ok(run('yields.every(({m,loss})=>near(held(scout,m),npcFittingConditionScale(m)-loss))'));
 assert.ok(run('near(scout.damageContributors[0][1],yields.reduce((sum,r)=>sum+r.band*shot.damage,0))'));
 assert.ok(run('scout.health===hp&&scout.missileStock===stock&&!scout.weaponBank&&dist(scout.pos,end)===0'));
});

test('an exposed pilot saves unique worn cases and original EMP capacitor loss with the retail fivefold case protection',()=>{
 const run=sector();
 run(`p.shield=0;p.mounts=[0,0];p.gunStock={0:3};p.gunWear={0:[5,7,10]};p.launcherWear=[.1];
  flight.energy=92;prefs.difficulty='Ace';const shot=warhead('Eraser','enemy'),hp=p.hull,ammo=p.missiles;
  const charge=92-652*1.35/ShieldMarkets.reactor(ship())*100;
  const delta=16.299999*1.35/5/U.guns[0].hitPoints*gunConditionScale(0);
  const changed=guidedBlastFittings(shot,flight,flight.pos,flight.pos);
  save();startPilot('free');`);
 assert.ok(run('changed&&near(flight.energy,charge)&&near(gunWear(0,0),5+delta)&&near(gunWear(0,1),7+delta)'));
 assert.ok(run('gunWear(0,2)===10&&near(launcherWear(0),.1+16.299999*1.35/5/400)'));
 assert.ok(run('p.hull===hp&&p.missiles===ammo'));
 run(`flight.energy=0;save();startPilot('free');const empty=flight.energy;
  const old=readStore(slotKey('free'));delete old.loc.energy;localStorage.setItem(slotKey('free'),JSON.stringify(old));startPilot('free');`);
 assert.equal(run('empty'),0);assert.equal(run('flight.energy'),100);
});

test('EMP drains only the remaining NPC capacitor and credits the real loss through save and recharge',()=>{
 const run=sector();
 run(`const shot=warhead('Neutralizer');scout.shield=1;
  const protectedShip=guidedBlastFittings(shot,scout,scout.pos,scout.pos);
  const clean=!scout.weaponBank&&!scout.fittingHealth&&!scout.damageContributors;
  scout.shield=0;const capacity=ShieldMarkets.reactor(npcWeaponHull(scout));npcWeaponBank(scout).energy=4;
  const cases=guidedFittingSpheres(scout,scout.pos),caseLoss=Array.from(cases.values()).reduce((sum,s)=>
   sum+shot.damage*guidedBlastStrength(scout.pos,s.center,s.radius,shot.missileIndex),0);
  guidedBlastFittings(shot,scout,scout.pos,scout.pos);save();startPilot('free');
  scout=world.find(e=>e.siltRole==='scout');const empty=scout.weaponBank.energy;
  const totals=scout.damageContributors[0];advanceNpcWeapons(scout,.1);`);
 assert.ok(run('!protectedShip&&clean&&empty===0&&scout.weaponBank.energy>0'));
 assert.ok(run("totals[0]==='player'&&near(totals[1],caseLoss+capacity*.04*.15)"));
});

test('testing a bystander for blast damage leaves its stores, weapon state and attribution untouched',()=>{
 const run=sector();
 run(`const probe=shot=>guidedBlastTouchesFittings(shot,scout,scout.pos,scout.pos);
  const kinetic=warhead('Javelin'),emp=warhead('Eraser');
  const eligible=probe(kinetic),untouched=!scout.fittingHealth&&!scout.weaponBank&&!scout.damageContributors;
  scout.fittingHealth=Object.fromEntries([...npcWeaponMounts(scout),...npcLauncherMounts(scout)].map(m=>[m.key,0]));
  const noCases=!probe(kinetic),charged=probe(emp),noBank=!scout.weaponBank;
  npcWeaponBank(scout).energy=0;const empty=!probe(emp)&&!guidedBlastFittings(emp,scout,scout.pos,scout.pos);`);
 assert.ok(run('eligible&&untouched&&noCases&&charged&&noBank&&empty&&!scout.damageContributors&&scout.missileStock===20'));
});

test('a spent missile can reach an exposed turret beyond its hull band and an adjacent miss leaves the pilot at peace',()=>{
 const run=sector();
 run(`const shot=warhead('Stalker'),blast=U.secondaries[shot.missileIndex].blast;
  const turret=[...guidedFittingSpheres(scout,scout.pos)].find(([m])=>m.key==='t0')[1];
  const axis=V.unit(V.sub(turret.center,scout.pos)),hullLimit=Math.hypot(guidedBlastHullRadius(scout),blast);
  const turretLimit=dist(turret.center,scout.pos)+Math.hypot(turret.radius,blast);
  function expire(distance){
   const pos=V.add(scout.pos,V.mul(axis,distance));
   updateProjectile({...shot,pos,endpoint:pos,age:0,ttl:.01,vel:[0,0,0],missileModel:true,weaponKind:'explosive'},.01);
  }
  const hp=scout.health;expire(turretLimit+3);
  const missed=!scout.fittingHealth&&!scout.damageContributors&&!scout.returnFireUntil&&!scout.retaliating;
  expire((hullLimit+turretLimit)/2);
  const remaining=scout.fittingHealth.t0,t=npcWeaponMounts(scout,true).find(m=>m.key==='t0');`);
 assert.ok(run('missed&&turretLimit>hullLimit&&hp===scout.health&&!scout.weaponBank'));
 assert.ok(run('near(remaining,npcFittingConditionScale(t)*(1-shot.damage/3/npcFittingStrength(t)))'));
});

test('an EMP burst during the Sunward interception persists the named pilot’s partial charge and wounded cases',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');p.chapter=2;p.system='California';p.port=null;
  p.mission={source:'story',index:2,step:5,n:0,system:p.system,willardRevision:3};
  spawnLocal();enterFlight();sunwardFlight().hailOrigin=returnPorts().fix;
  setReturnPhase('hails');setReturnPhase('combat');let targetShip=returnShip('pilot1');
  targetShip.shield=0;const index=U.secondaries.findIndex(s=>s.registry==='Eraser'),spec=U.secondaries[index];
  const shot={who:'player',missileIndex:index,damage:spec.damage,shieldDamage:spec.shieldDamage,weaponKind:'emp'};
  const before=targetShip.health,capacity=ShieldMarkets.reactor(npcWeaponHull(targetShip));
  guidedBlastShip(shot,targetShip,targetShip.pos,targetShip.pos,null);
  const charge=targetShip.weaponBank.energy,wear=JSON.stringify(targetShip.fittingHealth);
  save();startPilot('classic');targetShip=returnShip('pilot1');`);
 assert.ok(run('charge>0&&charge<100&&Math.abs(charge-(100-65200/capacity))<1e-8'));
 assert.ok(run('targetShip.weaponBank.energy===charge&&JSON.stringify(targetShip.fittingHealth)===wear&&wear.length>2'));
 assert.ok(run('Math.abs(targetShip.health-(before-spec.damage))<1e-8&&sunwardFlight().phase==="combat"'));
});
