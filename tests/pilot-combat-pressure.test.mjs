import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' vs '+expected);

test('contracts and story tiers take one Pilot reduction after gun conversion and shield matching',()=>{
 const {run}=game();
 assert.equal(run('prefs.difficulty'),'Pilot');
 run(`world=[];
 function volley(source,chapter){
  p.mission={source,def:{steps:[{}]},step:0,index:chapter};p.chapter=chapter;
  const e=makeEnemy([0,0,350],true,0,{model:27}),gun=U.guns[e.gunIndex];
  const damage=npcSalvoDamage(e,gun,npcWeaponMounts(e).length);
  const shieldDamage=damage*(gun.shieldDamage||gun.damage)/gun.damage;
  const shot=Object.freeze({who:'enemy',source:e.id,weaponIndex:e.gunIndex,damage,shieldDamage,weaponKind:gun.kind});
  const shield=shieldDamage*shieldFactor(hardwareSpec('shield').technology,gun.kind);
  const hull=gun.munitionHull>0?pilotHullUnits(gun.munitionHull*damage/gun.damage):damage;
  p.shield=1000;p.hull=1000;
  resolveProjectileContact(shot,{player:true});
  const fieldLoss=1000-p.shield;
  p.shield=0;resolveProjectileContact(shot,{player:true});
  return [fieldLoss/shield,(1000-p.hull)/hull];
 }`);
 for(const [difficulty,gain] of [['Pilot',.78*.39],['Cadet',.45*.5],['Ace',1.35]]){
  run(`prefs.difficulty='${difficulty}'`);
  for(const encounter of ["'job',0","'story',0","'story',6","'story',12"]){
   for(const ratio of run('volley('+encounter+')'))near(ratio,gain);
  }
 }
});

test('loading a damaged pilot preserves the shield charge and applies current difficulty only to new hits',()=>{
 const storage=new Map();
 // A 10-point hit on the previous Pilot setting took 5.85 shield units.
 const charge=game({storage}).run('p.shield-=5.85;save();p.shield');
 for(const [difficulty,loss] of [['Pilot',3.042],['Cadet',2.25],['Ace',13.5]]){
  const copy=new Map(storage);
  copy.set('sirius.prefs.3',JSON.stringify({difficulty}));
  const {run}=game({storage:copy,startFree:false});
  near(run("startPilot('free');p.shield"),charge);
  near(charge-run("resolveProjectileContact({who:'enemy',damage:10},{player:true});p.shield"),loss);
 }
});

test('a shield break carries only the unabsorbed fraction and leaves hazards at their previous strength',()=>{
 const {run}=game();
 run(`p.shield=10*.78*.39;p.hull=100;
  const hit={player:true},shot={who:'enemy',damage:10,shieldDamage:20};
  resolveProjectileContact(shot,hit);
  const overflow=100-p.hull;
  function loss(f){p.hull=100;f();return 100-p.hull}`);
 near(run('overflow'),5*.78*.39);
 for(const impact of [
  'takeHit(10)', "takeHit(10,'pulse')",
  'resolveProjectileContact({...shot,mineBlast:true},hit)',
  "resolveProjectileContact({...shot,who:'player'},hit)"
 ])near(run('loss(()=>'+impact+')'),10*.78);
});

test('enemy EMP scales exposed hull, fitting wear and energy once, while own blast keeps full yield',()=>{
 const {run}=game();
 run(`world=[];p.mounts=[0,0];p.gunStock={0:2};
  const missileIndex=U.secondaries.findIndex(s=>s.registry==='Eraser'),spec=U.secondaries[missileIndex];
  function blast(who){
   p.shield=0;p.hull=100;p.gunWear={0:[0,0]};flight.energy=100;
   const shot={who,missileIndex,damage:spec.damage};
   const event=areaBlastEvent(shot,spec,flight.pos);
   areaBlastShip(event,flight,flight.pos,null);
   const wear=event.hull/5/U.guns[0].hitPoints*gunConditionScale(0);
   return [(100-p.hull)/pilotHullUnits(event.hull),gunWear(0,0)/wear,
    (100-flight.energy)*ShieldMarkets.reactor(ship())/100/event.energy];
  }`);
 for(const ratio of run("blast('enemy')"))near(ratio,.78*.39);
 for(const ratio of run("blast('player')"))near(ratio,.78);
});
