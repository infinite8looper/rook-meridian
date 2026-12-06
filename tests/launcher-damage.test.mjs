import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('fitted launchers use retail case strength, with the Keystone using the basic torpedo case',()=>{
 const {run}=game();
 const strengths=JSON.parse(run('JSON.stringify(Object.fromEntries(U.secondaries.map(s=>[s.registry,s.hitPoints])))'));
 assert.deepEqual(strengths,{
  Javelin:400,Slingshot:750,Catapult:1405,Lancer:2632,Cannonball:6752,
  Stalker:400,Windstalker:750,Moonstalker:1405,Sunstalker:2632,Firestalker:6752,
  Eraser:400,Sweeper:1026,Neutralizer:2632,Wasp:750,Hornet:4215,Starkiller:1405,Sunslayer:6752,Keystone:1405
 });
});

test('enemy fire reaches the exposed launcher, breaks its rack, and leaves the magazine available after landing',()=>{
 const {run}=game();
 run(`world=[];flight.pos=[0,0,0];flight.direction=V.basis();p.shield=90;p.hull=100;
  const round=cartridges.get('launcher/0'),ammo=p.missiles;
  const rack=missileRackFrame(),side=rack.basis[0];
  const start=V.add(rack.pos,V.mul(side,100)),end=V.sub(rack.pos,side);
  const shot=damage=>({who:'enemy',damage,weaponKind:'laser',ttl:1});
  function strike(damage){
   const bolt=shot(damage),contact=projectileImpact(bolt,start,end);
   applyProjectileImpact(bolt,contact);return contact;
  }
  const shieldHit=strike(1);
 `);
 assert.equal(run('shieldHit.player&&!shieldHit.mount&&p.shield<90&&launcherWear(0)===0'),true);
 run(`p.shield=0;
  const gain=prefs.difficulty==='Cadet'?.45:prefs.difficulty==='Ace'?1.35:.78;
  const capacity=pilotHullUnits(U.secondaries[0].hitPoints),contact=strike(capacity*.25/gain);
  save();startPilot('free');`);
 assert.equal(run('contact.mount.key'),'launcher');
 assert.ok(Math.abs(run('launcherWear(0)')-.25)<1e-10);
 assert.equal(run('p.hull'),100);
 run(`world=[];flight.pos=[0,0,0];flight.direction=V.basis();p.shield=0;
  strike((capacity*.75+4)/gain);save();startPilot('free');`);
 assert.equal(run('p.secondary'),null);
 assert.ok(Math.abs(run('p.hull')-96)<1e-9);
 assert.equal(run('p.launcherOwned.length'),0);
 assert.equal(run('roundsAboard(round)'),run('ammo'));
 assert.equal(run('missileReadiness(null)'),'NO LAUNCHER FITTED');
 assert.equal(run('missileRackRounds().length'),0);
 assert.equal(run("let before=bolts.length;secondary();bolts.length===before"),true);
 run(`mode='station';p.port='Manhattan';refreshCounter=()=>{};counter.type='launcher';counter.stock='dealer';counter.selected.launcher=0;`);
 assert.match(run('missileSupply()[2]'),/No launcher/);
 run(`const funds=p.credits;checkout('transact','');`);
 assert.equal(run('funds-p.credits'),500);
 assert.equal(run('p.missiles'),run('ammo'));
 assert.equal(run('launcherWear(0)'),0);
});

test('locker swaps, sales and repairs keep each launcher’s condition, price and ammunition',()=>{
 const {run}=game();
 run(`mode='station';p.port='Manhattan';p.launcherOwned=[1,0,0];p.launcherWear=[.5,.25,0];
  counter.type='launcher';counter.stock='hold';counter.selected.launcher=0;refreshCounter=()=>{};refreshStation=()=>{};
  const ammo=p.missiles,worth=pilotWorth();checkout('transact','');`);
 assert.equal(run('launcherWear(1)'),0);
 assert.equal(run('launcherWear(2)'),.25);
 assert.equal(run('p.missiles'),run('ammo'));
 assert.match(run('launcherRepairRows()'),/Locker.*75% integrity/);
 run(`const funds=p.credits;checkout('sellware','');`);
 assert.equal(run('p.credits-funds'),237);
 assert.equal(run('pilotWorth()'),run('worth'));
 assert.equal(run('p.launcherOwned.length'),2);
 run(`counter.selected.launcher=1;checkout('transact','');`);
 assert.equal(run('roundsAboard(cartridges.get("launcher/0"))'),run('ammo'));
 assert.match(run('launcherRepairRows()'),/Fitted.*50% integrity/);
 run('p.credits=457;doAction("repairlauncher:0")');
 assert.equal(run('launcherWear(0)'),.5);
 run('p.credits=600;doAction("repairlauncher:0");doAction("repairlauncher:0")');
 assert.equal(run('p.credits'),142);
 assert.equal(run('launcherWear(0)'),0);
});

test('repeated campaign retries restore the launch case with its rounds and keep the checkpoint intact',()=>{
 const {run}=game();
 run(`p.launcherOwned=[0,0];p.launcherWear=[.25,0];p.ammo={1:9};
  const point=shortcutCheckpoint(),round=cartridges.get('launcher/0');`);
 for(let retry=0;retry<2;retry++){
  run(`damagePilotLauncher({index:0},pilotHullUnits(400),flight.pos);
   writeRounds(round,1);p.ammo[1]=0;restoreShortcutPilot(point);`);
  assert.deepEqual(Array.from(run('[p.secondary,p.missiles,p.ammo[1],p.launcherOwned.length,launcherWear(0)]')),[0,12,9,2,.25]);
 }
 run(`delete p.launcherOwned;delete p.launcherWear;delete p.secondary;save();startPilot('free');`);
 assert.equal(run('p.launcherOwned.length===1&&p.launcherOwned[0]===0&&launcherWear(0)===0'),true);
});
