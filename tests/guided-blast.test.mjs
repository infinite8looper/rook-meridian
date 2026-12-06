import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function battle(){
 const {run}=game();
 run(`mode='flight';world=[];bolts=[];p.mission=null;flight.pos=[0,0,-200];
 const index=U.secondaries.findIndex(s=>s.registry==='Javelin'),spec=U.secondaries[index];
 const at=[0,0,0];
 const round=(who='player')=>({who,missileModel:true,missileIndex:index,missileKind:'missile',
    weaponKind:'explosive',damage:spec.damage,shieldDamage:spec.shieldDamage,vel:[0,0,1],
    pos:at.slice(),age:0,ttl:1,speed:1});
 const fighter=(dist,shield=500)=>{const e=makeEnemy([0,0,dist]);prepareNpc(e);
   e.health=e.maxHealth=500;e.shield=e.maxShield=shield;e.r=3;e.shieldType='neutral';return e};`);
 return run;
}

test('all seventeen retail warheads use their original hull and energy yields in the three damage bands',()=>{
 const run=battle();
 const rows=[['Javelin',489,0],['Slingshot',747,0],['Catapult',1212,0],['Lancer',2091,0],['Cannonball',4890,0],
  ['Stalker',244.5,0],['Windstalker',373.5,0],['Moonstalker',606,0],['Sunstalker',1045.5,0],['Firestalker',2445,0],
  ['Eraser',16.299999,652],['Sweeper',31.6,1264],['Neutralizer',69.699997,2788],
  ['Starkiller',2424,0],['Sunslayer',11736,0],['Wasp',37.400002,0],['Hornet',159,0]];
 for(const [name,hull,energy] of rows){
  const data=JSON.parse(run(`JSON.stringify((()=>{const i=U.secondaries.findIndex(s=>s.registry===${JSON.stringify(name)}),s=U.secondaries[i];
    const strength=f=>guidedBlastStrength(at,[s.blast*f,0,0],0,i);
    return [s.munitionHull,s.warheadEnergy,s.damage,s.shieldDamage,...[.32,.34,.66,.67,.999,1].map(strength)]})())`));
  assert.deepEqual(data,[hull,energy,hull*.15,(hull*.5+energy)*.15,1,2/3,2/3,1/3,1/3,0],name);
 }
 // A 12-unit sphere and a 3-unit receiving hull give an exact 3-4-5
 // triangle at the first boundary. The centre is five units from the blast.
 run('spec.blast=12');
 assert.equal(run('guidedBlastStrength(at,[0,0,4.999999],3,index)'),1);
 assert.equal(run('guidedBlastStrength(at,[0,0,5],3,index)'),2/3);
 assert.equal(run('guidedBlastStrength(at,[0,0,8],0,index)'),1/3);
 assert.equal(run('guidedBlastStrength(at,[0,0,12],0,index)'),0);
});

test('one detonation reaches each nearby ship once and a collapsing shield absorbs its whole hit',()=>{
 const run=battle();
 run(`const direct=fighter(0,.1),middle=fighter(9),edge=fighter(15),outside=fighter(17);
 const shot=round();applyProjectileImpact(shot,{entity:direct,point:at});`);
 assert.equal(run('direct.health'),500);
 assert.equal(run('direct.shield'),0);
 assert.ok(run('Math.abs(middle.shield-(500-spec.shieldDamage*2/3))<1e-8'));
 assert.ok(run('Math.abs(edge.shield-(500-spec.shieldDamage/3))<1e-8'));
 assert.equal(run('outside.shield'),500);
 assert.ok(run(`middle.damageContributors.length===1&&middle.damageContributors[0][0]==='player'`));
});

test('the dealer measures show the fitted round’s live fuse, blast radius and exposed capacitor drain',()=>{
 const run=battle();
 run("const rows=name=>Object.fromEntries(measures('launcher',U.secondaries.find(s=>s.registry===name)).map(r=>[r.label,r.value]))");
 assert.equal(run("rows('Eraser')['Capacitor drain']"),'652 units');
 assert.equal(run("rows('Starkiller')['Proximity fuse']"),'6.25 m');
 assert.equal(run("rows('Hornet')['Blast radius']"),'50 m');
 assert.equal(run("rows('Javelin')['Capacitor drain']"),undefined);
});

test('a spent round detonates at its last travelled position and keeps collateral credit with its shooter',()=>{
 const run=battle();
 run(`const owner=fighter(-240),e=fighter(18),shot=round('enemy');shot.source=owner.id;shot.damageOwner=combatAttackerId(owner);
   shot.vel=[0,0,10];shot.speed=10;shot.ttl=.5;updateProjectile(shot,1);`);
 assert.equal(run('shot.pos[2]'),5);
 assert.ok(run('e.shield<500&&e.damageContributors[0][0]===shot.damageOwner'));
 const shield=run('e.shield');run('updateProjectile(shot,1)');assert.equal(run('e.shield'),shield);
});

test('a captured round consumes its countermeasure without detonating beside the defended ship',()=>{
 const run=battle();
 run(`const protectedShip=fighter(4),decoy=add('decoy','Decoy',[0,0,0],{r:1});
 const shot=round();shot.decoy=decoy.id;applyProjectileImpact(shot,{entity:decoy,point:at});`);
 assert.ok(run('decoy.dead&&protectedShip.shield===500&&protectedShip.health===500'));
});

test('a second ship moving through the blast is evaluated where it was at impact time',()=>{
 const run=battle();
 run(`const direct=fighter(0),crossing=fighter(40),late=fighter(0);
 vesselStepOrigins=new Map([[crossing,[0,0,-20]],[late,[0,0,40]]]);
 applyProjectileImpact(round(),{entity:direct,point:at},null,1/3);vesselStepOrigins=null;`);
 assert.ok(run('Math.abs(crossing.shield-(500-spec.shieldDamage))<1e-8&&late.shield===500'));
});
