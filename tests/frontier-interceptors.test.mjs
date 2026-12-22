import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function crossing(difficulty='Normal'){
 const {run}=game();
 run(`prefs.difficulty=${JSON.stringify(difficulty)};p.system='Omicron Gamma';spawnLocal();enterFlight();
  flight.pos=laneRoutePort('hole:Unknown Gamma').pos.slice();Math.random=()=>.1;
  updateFrontierPatrol(3);for(const member of world.filter(e=>e.frontierSlot!=null)){
   member.pos=member.wanderOrder.point.slice();flyFrontierPatrol(member,.01);
  }const leader=()=>world.find(e=>e.frontierSlot===0);
  const reopen=()=>{save();startPilot('free')};`);
 return run;
}

test('D19 ships retain their own difficulty and historical scan fractions when an older flight reopens',()=>{
 for(const [difficulty,old,capacity] of [['Cadet',447,1676],['Normal',657,2465],['Ace',887,3328]]){
  const run=crossing(difficulty);
  assert.equal(run('leader().maxHealth'),capacity);
  run(`const e=leader();flight.pos=V.add(e.pos,[0,100,0]);scanShip(e);
   const recorded=e.scanReport.cargo;save();
   const key=slotKey('free'),legacy=JSON.parse(localStorage.getItem(key)),saved=legacy.frontierPatrol.ships[0];
   saved.maxHealth=${old};saved.health=${old}*.25;saved.scanReport.maxHull=${old};saved.scanReport.hull=${old}*.75;
   delete saved.weaponBank;delete legacy.frontierPatrol.rounds;localStorage.setItem(key,JSON.stringify(legacy));
   prefs.difficulty=${JSON.stringify(difficulty==='Ace'?'Cadet':'Ace')};startPilot('free');`);
  for(let pass=0;pass<2;pass++){
   assert.deepEqual(Array.from(run('[leader().maxHealth,leader().health,leader().scanReport.maxHull,leader().scanReport.hull,leader().guardBots,leader().pilotLevel]')),[capacity,capacity*.25,capacity,capacity*.75,0,19]);
   assert.ok(run('Object.keys(recorded).length===2&&Object.keys(leader().scanReport.cargo).every(k=>recorded[k]===1)'));
   run('reopen()');
  }
 }
});

test('three integral Mk03 emitters keep separate burst, hardware and case condition through a saved flight',()=>{
 const run=crossing();
 run(`const e=leader(),ahead=V.basis(e.yaw)[2];flight.pos=V.add(e.pos,V.mul(ahead,350));
  const fire=(dt)=>{advanceNpcWeapons(e,dt);fireCombatSalvo(e,flight.pos,null,dt)};
  fire(.01);const fired=bolts.filter(b=>b.frontierGunSlot===0),firedMounts=fired.map(b=>b.mount);
  const strikeSpec=U.guns[e.gunIndex];e.fittingHealth={1:0};fire(.99);const before=bolts.length;
  fire(.01);const after=bolts.length;
  e.health=e.maxHealth*.10;const hp=e.health;advanceNpcWeapons(e,.21);advanceNpcWeapons(e,.21);
  const state=JSON.stringify(e.weaponBank),sample=fired[0];updateProjectile(sample,.02);
  const at=sample.pos.slice(),velocity=sample.vel.slice();reopen();
  const restored=bolts.filter(b=>b.frontierGunSlot===0),pulse=restored.find(b=>b.age===.02);
 `);
 assert.equal(run('firedMounts.join()'),'0,1,2');
 assert.equal(run('before'),3);assert.equal(run('after'),5);
 assert.ok(run('strikeSpec.munitionHull===1956&&Math.abs(strikeSpec.damage-293.4)<1e-8&&Math.abs(strikeSpec.shieldDamage-146.7)<1e-8&&strikeSpec.hitPoints===6752&&strikeSpec.powerUsage===0&&strikeSpec.rate===1'));
 assert.ok(run('fired.every(b=>b.damage===strikeSpec.damage&&b.shieldDamage===strikeSpec.shieldDamage&&Math.abs(V.len(b.vel)-750)<1e-6&&b.ttl===.8)'));
 assert.ok(run('leader().health===hp&&leader().guardBots===0&&leader().maxShield===0&&leader().fittingHealth[1]===0&&JSON.stringify(leader().weaponBank)===state'));
 assert.ok(run('restored.length===5&&pulse.source===leader().id&&pulse.damageOwner===leader().damageId&&dist(pulse.pos,at)===0&&dist(pulse.vel,velocity)===0'));
});

test('a resumed D19 pulse uses the struck pilot hull conversion and shield technology',()=>{
 for(const model of [0,4]){
  const run=crossing();
  run(`p.ship=${model};const gunner=leader(),z=V.basis(gunner.yaw)[2];flight.pos=V.add(gunner.pos,V.mul(z,300));
   advanceNpcWeapons(gunner,.02);fireNpcGuns(gunner,z,null,false,flight.pos,.02);
   const snapshot=bolts[0];updateProjectile(snapshot,.01);reopen();
   const shot=bolts.find(b=>b.age===.01&&b.frontierGunSlot===0),roundSpec=U.guns[shot.weaponIndex];
   const contact={player:true,point:flight.pos};p.hull=1000;p.shield=1000;
   resolveProjectileContact(shot,contact);const shieldLoss=1000-p.shield,hullAfterShield=p.hull;
   p.shield=0;resolveProjectileContact(shot,contact);const hullLoss=1000-p.hull;
   const gain=pilotDamageGain()*pilotIncomingFireScale(shot);
   const expectedHull=1956*(ship().hull/ship().retailHull)*gain,
   expectedShield=146.7*gain*shieldFactor(hardwareSpec('shield').technology,roundSpec.kind);`);
  assert.ok(run('hullAfterShield===1000&&Math.abs(shieldLoss-expectedShield)<1e-8&&Math.abs(hullLoss-expectedHull)<1e-8'));
 }
});

test('a breakaway course resumes while a round from a lost wingmate keeps its own identity',()=>{
 const run=crossing();
 run(`const e=leader(),wingman=world.find(q=>q.frontierSlot===1),nose=V.basis(wingman.yaw)[2];
  flight.pos=V.add(wingman.pos,V.mul(nose,330));advanceNpcWeapons(wingman,.02);fireNpcGuns(wingman,nose,null,false,flight.pos,.02);
  const shooter=wingman.damageId;wingman.dead=true;
  flyCombatPass(e,V.add(e.pos,[0,0,70]),.02,0);const course=e.pass.slice();reopen();
  const orphan=bolts.filter(q=>q.frontierGunSlot===1),replacement=buildChoirInterceptor(1,V.add(flight.pos,[0,0,-1600]));
  combatAttackerId(replacement);reopen();
  const second=bolts.filter(q=>q.frontierGunSlot===1);`);
 assert.ok(run('dist(leader().pass,course)===0&&orphan.length===3&&second.length===3&&second.every(q=>q.source==null&&q.damageOwner===shooter)'));
});
