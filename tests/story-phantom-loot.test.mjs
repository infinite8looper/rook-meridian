import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function paleReach(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');p.chapter=2;p.system='California';p.port=null;
  p.mission={source:'story',index:2,step:8,n:0,system:p.system,willardRevision:3};
  spawnLocal();enterFlight();Math.random=()=>0;
  const startBattle=()=>{flight.pos=V.add(defenseStation().pos,[230,0,0]);updateDefense(.1)};
  startBattle();
  const shoot=(ship,points,gunner)=>applyProjectileImpact(
   {who:gunner?'ally':'player',source:gunner?.id,damage:points,shieldDamage:points,weaponKind:'kinetic',ttl:2},
   {entity:ship,point:ship.pos});
  const pods=()=>world.filter(e=>e.repairSupply&&!e.dead);
  let fighter=defenseVessel('fighter0'),guard=defenseVessel('guard');
  const kills=p.kills,credits=p.credits;`);
 return run;
}

test('the station guard can finish a player-led fight after reload, and a station retry cannot repeat its earned salvage',()=>{
 const run=paleReach();
 run(`fighter.shield=0;shoot(fighter,fighter.health*.65);shoot(fighter,10,guard);
  const key=guard.damageId,totals=JSON.stringify(fighter.damageContributors);
  save();startPilot('classic');fighter=defenseVessel('fighter0');guard=defenseVessel('guard');`);
 assert.ok(run('guard.damageId===key&&JSON.stringify(fighter.damageContributors)===totals'));
 run(`shoot(fighter,1e5,guard);const count=pods().length;`);
 assert.ok(run("fighter.dead&&defenseState().lost.includes('fighter0')&&p.kills===kills&&p.credits===credits&&count===2"));
 run(`save();startPilot('classic');const stored=pods().length;
  defenseImpact(defenseStation(),1e6);startBattle();const before=pods().length;
  fighter=defenseVessel('fighter0');shoot(fighter,1e5);`);
 assert.ok(run("stored===count&&pods().length===before&&p.kills===kills+1&&p.credits===credits+90&&defenseState().paid.includes('fighter0')"));
});

test('a player final shot on a guard-led kill pays the bounty and leaves a later player-led attempt eligible',()=>{
 const run=paleReach();
 run(`fighter.shield=0;shoot(fighter,fighter.health*.8,guard);shoot(fighter,1e6);
  const paid=p.kills===kills+1&&p.credits===credits+90&&pods().length===0;
  save();startPilot('classic');defenseImpact(defenseStation(),1e6);startBattle();
  fighter=defenseVessel('fighter0');shoot(fighter,1e5);`);
 assert.ok(run('paid&&pods().length===2&&p.kills===kills+1&&p.credits===credits+90'));
});

test('an earned roll that drops nothing stays spent when the same fighter returns',()=>{
 const run=paleReach();
 run(`Math.random=()=>.999;shoot(fighter,1e6);const first=pods().length;
  save();startPilot('classic');defenseImpact(defenseStation(),1e6);startBattle();
  Math.random=()=>0;shoot(defenseVessel('fighter0'),1e6);const repeat=pods().length;
  shoot(defenseVessel('fighter1'),1e6);`);
 assert.ok(run('first===0&&repeat===0&&pods().length===2'));
});

test('legacy final-blow receipts migrate before a retry, with independent receipts for distinct roles',()=>{
 const run=paleReach();
 run(`defenseState().paid.push('fighter0');p.mission.sunwardFlight.paid.push('fighter0');
  save();startPilot('classic');defenseImpact(defenseStation(),1e6);startBattle();
  shoot(defenseVessel('fighter0'),1e5);const previous=pods().length;shoot(defenseVessel('fighter1'),1e5);`);
 assert.ok(run("previous===0&&pods().length===2&&p.mission.phantomReceipts.includes('return/fighter0')&&p.kills===kills+1"));
});

test('a full expedition checkpoint restores the player, mission and old stores while retaining the expended salvage roll',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');p.chapter=4;p.system='Cambridge';p.port=null;p.senetPanels='aboard';
  p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='defectors'),n:0,system:p.system,quillRevision:1,wickPassage:true};
  spawnLocal();enterFlight();Math.random=()=>0;const s=expeditionState();s.margravineSurvey=true;expeditionPhase('guide');
  flight.pos=V.add(margravineFix,[11999,0,0]);updateExpedition(.01);
  const before=p.kills;hurt(expeditionShip('fighter0'),1e6);
  const loot=()=>world.filter(e=>!e.dead&&e.repairSupply).length,first=loot();
  save();startPilot('classic');takeHit(1e6,'laser',1e6);respawn();
  const reset=expeditionState().margravineRetry&&!!expeditionShip('fighter0')&&loot()===0&&p.kills===before;
  save();startPilot('classic');hurt(expeditionShip('fighter0'),1e6);const repeat=loot();
  hurt(expeditionShip('fighter1'),1e6);`);
 assert.ok(run('first===2&&reset&&repeat===0&&loot()===2&&p.kills===before+2'));
});

test('a repeat Verdant Reach raider can yield its first earned salvage after its destruction receipt was used',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.port=null;p.ashbyClearance=p.reachWorks=true;
  p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:5};spawnLocal();enterFlight();
  Math.random=()=>0;setWatchPhase('relief');flight.pos=V.add(watchPort().pos,[8000,0,0]);updateCustoms(.1);
  flight.pos=V.add(watchPort().pos,[2400,0,0]);updateCustoms(.1);
  const raiders=()=>world.filter(e=>e.watchRaider&&!e.dead),role=raiders()[0].watchRole;
  const pods=()=>world.filter(e=>e.repairSupply&&!e.dead).length,initial=pods(),credits=p.credits,kills=p.kills;
  const retry=()=>hitWatchPort(watchPort(),1e6,{stationStriker:true},true,reachLeakPoint(watchPort(),0));
  hurt(watchShip(role),1e6,1e6,'kinetic',false,false,combatAttackerId(raiders()[1]));
  const lost=p.mission.customs.credited.includes(role)&&pods()===initial;
  retry();hurt(watchShip(role),1e6);const earned=pods();
  save();startPilot('classic');retry();hurt(watchShip(role),1e6);`);
 assert.ok(run('lost&&earned===initial+2&&pods()===earned&&p.credits===credits&&p.kills===kills'));
});

test('the original guns and scanned freight survive an allied final shot and can be recovered only once from this pilot',()=>{
 const run=paleReach();
 run(`p.credits=2e6;const balance=p.credits;
  const goods=()=>world.filter(e=>!e.dead&&e.good==='Luxury Food');
  const guns=()=>world.filter(e=>!e.dead&&e.equipmentIndex!=null);
  flight.pos=V.add(fighter.pos,[0,40,0]);fighter.cargo={'Luxury Food':16};fighter.cargoAge={'Luxury Food':22};
  scanShip(fighter);fighter.shield=0;shoot(fighter,fighter.health*.7);
  save();startPilot('classic');fighter=defenseVessel('fighter0');guard=defenseVessel('guard');
  const report=fighter.scanReport.cargo['Luxury Food'];shoot(fighter,1e6,guard);
  const earned=goods().length===1&&goods()[0].amount===16&&goods()[0].cargoAge===22&&guns().length>0&&p.credits===balance&&p.kills===kills;
  flight.pos=goods()[0].pos.slice();interact(goods()[0]);updateSalvageTractor(2);
  const aboard=p.cargo['Luxury Food'];save();startPilot('classic');defenseImpact(defenseStation(),1e6);startBattle();
  const beforeGuns=guns().length;fighter=defenseVessel('fighter0');fighter.cargo={'Luxury Food':16};shoot(fighter,1e6);`);
 assert.ok(run('report===16&&earned&&aboard>0&&p.cargo[\'Luxury Food\']===aboard&&guns().length===beforeGuns&&goods().length===0&&p.kills===kills+1&&p.credits===balance+90'));
});

test('Sunward’s three ammunition-only fighters have empty trade holds before and after a scan, while a historical manifest still survives',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');p.chapter=2;p.system='California';p.port=null;p.credits=1e6;
  p.mission={source:'story',index:2,step:5,n:0,system:p.system,willardRevision:3};spawnLocal();enterFlight();
  sunwardFlight().hailOrigin=returnPorts().fix;setReturnPhase('hails');setReturnPhase('combat');
  Math.random=()=>.999;let ships=returnFighters();const roles=ships.map(e=>e.returnRole);
  updatePerishables(.1);const empty=ships.every(e=>Object.keys(npcCargo(e)).length===0);
  flight.pos=V.add(ships[1].pos,[0,40,0]);scanShip(ships[1]);
  const scanned=Object.keys(ships[1].scanReport.cargo).length===0;
  save();const key=slotKey('classic'),legacy=JSON.parse(localStorage.getItem(key));
  const old=legacy.mission.sunwardFlight.poses[roles[2]];delete old.cargo;old.scanned=true;old.scanReport={cargo:{Gold:7}};
  localStorage.setItem(key,JSON.stringify(legacy));startPilot('classic');ships=roles.map(returnShip);
  for(const ship of ships){flight.pos=ship.pos.slice();hurt(ship,1e6)}
  const drops=world.filter(e=>!e.dead&&e.kind==='salvage'&&e.good);`);
 assert.ok(run("empty&&scanned&&drops.length===1&&drops[0].good==='Gold'&&drops[0].amount===7"));
});

test('Iona’s lost transport releases its two actual freight stacks once without rolling combat equipment or a bounty',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');p.chapter=2;p.system='California';p.port=null;p.credits=2e6;
  p.mission={source:'story',index:2,step:3,n:0,system:p.system,willardRevision:2};
  spawnLocal();enterFlight();Math.random=()=>0;const s=passageState();s.phase='fight';buildPassage();
  const k=p.kills,c=p.credits,wing=passageShip('wing');flight.pos=wing.pos.slice();scanShip(wing);recordPassageCheckpoint(s);
  hurt(wing,1e6);const freight=()=>world.filter(e=>!e.dead&&['Artifacts','Optical Chips'].includes(e.good));
  const first=freight().map(e=>e.amount).sort((a,b)=>a-b).join();
  const equipment=world.some(e=>!e.dead&&(e.repairSupply||e.equipmentIndex!=null));
  save();startPilot('classic');hurt(passageShip('lead'),1e6,1e6,'kinetic',false);
  const before=freight().length;hurt(passageShip('wing'),1e6);`);
 assert.ok(run("first==='9,18'&&!equipment&&before===freight().length&&p.kills===k&&p.credits===c"));
});
