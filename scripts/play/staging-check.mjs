/* Proves every helper in staging.mjs in the real game, and uses the staged
   scene to check the combat keys (R, T, Q, H, Y, G, F, B, U) with real key
   events. Also round-trips a pilot record through play.loadSave().
     node scripts/play-driver.mjs --scenario scripts/play/staging-check.mjs --output <dir> [--canvas] */
import assert from 'node:assert/strict';
import * as stage from './staging.mjs';
export const name='staging-check';

export default async function stagingCheck(play){
 await play.freeFlight();

 // Catalogues.
 const systems=await stage.listSystems(play),hulls=await stage.listHulls(play),guns=await stage.listGuns(play),ordnance=await stage.listOrdnance(play);
 assert.ok(systems.length>40&&systems.every(s=>s.name&&s.display),'listSystems');
 assert.ok(hulls.length>50&&hulls[0].mounts>0,'listHulls');
 assert.ok(guns.some(g=>g.turret)&&guns.some(g=>!g.turret),'listGuns');
 assert.ok(ordnance.secondaries.length>10&&ordnance.mine.includes('seeker'),'listOrdnance');
 play.note('catalogues: '+systems.length+' systems, '+hulls.length+' hulls, '+guns.length+' guns, '+ordnance.secondaries.length+' launchers');

 // Travel and placement.
 const there=await stage.gotoSystem(play,'Dublin');
 assert.equal(there.system,'Dublin');assert.equal(there.mode,'flight');
 const factions=await stage.localFactions(play);
 assert.ok(factions.faction&&factions.rival,'localFactions');
 await stage.placePlayer(play,{pos:[0,2600,0],yaw:0,pitch:0,speed:0,throttle:0});
 const removed=await stage.clearShips(play,5000);
 await play.wait(300);
 const parked=await play.sample('placed and cleared');
 assert.ok(Math.abs(parked.pos[1]-2600)<40&&parked.speed<10,'placePlayer did not hold: '+JSON.stringify(parked.pos));
 assert.equal(parked.counts.hostilesNear,0,'clearShips left a hostile nearby');
 play.note('Dublin: '+factions.faction+' vs '+factions.rival+', cleared '+removed+' contacts');

 // Hull and loadout.
 const turretHull=hulls.find(h=>h.turrets>=1&&h.mounts>=4&&h.weaponClass>=8);
 const fitted=await stage.giveShip(play,turretHull.id,{gun:'best',turret:'best'});
 assert.equal(fitted.ship,turretHull.name);assert.equal(fitted.mounts.length,turretHull.mounts);assert.equal(fitted.turrets.length,turretHull.turrets);
 const ammo=await stage.giveAmmo(play,{missiles:20,mines:10,cm:10,bots:3,bats:3,secondary:5,mine:'standard',countermeasure:'screen'});
 assert.deepEqual([ammo.missiles,ammo.mines,ammo.cm,ammo.bots,ammo.bats,ammo.countermeasure],[20,10,10,3,3,'screen']);
 play.note('fitted '+JSON.stringify(fitted)+' '+JSON.stringify(ammo));
 await play.wait(400);await play.shot('01-new-hull-cockpit');

 // U: turret view on a hull with turrets (real key).
 await play.tap('KeyU');await play.wait(700);
 const turret=await play.sample('after U');assert.equal(turret.view,'turret','U did not open the turret view');
 await play.shot('02-turret-view');
 await play.tap('KeyU');await play.wait(500);
 assert.notEqual((await play.sample('after second U')).view,'turret','Second U did not leave the turret view');

 // G / F: nanobots and shield battery (real keys) after staged damage.
 const hurt=await stage.setCondition(play,{hull:.4,shield:.2});
 await play.tap('KeyG');await play.wait(200);await play.tap('KeyF');await play.wait(200);
 const mended=await play.sample('after G and F');
 assert.ok(mended.hull>hurt.hull+1&&mended.bots===2,'G did not spend a nanobot on the hull');
 assert.ok(mended.shield>hurt.shield+1&&mended.bats===2,'F did not spend a shield battery');

 // Contacts of each stance.
 const foe=await stage.spawnShip(play,{stance:'hostile',ahead:600,passive:true,hull:400,shield:200});
 const neutral=await stage.spawnShip(play,{stance:'neutral',faction:'Zoners',ahead:260,side:170});
 const friend=await stage.spawnShip(play,{stance:'friendly',ahead:260,side:-170});
 assert.ok(foe.hostile&&!foe.friendly,'hostile spawn is not hostile: '+JSON.stringify(foe));
 assert.ok(!neutral.hostile,'neutral spawn is hostile');assert.ok(!friend.hostile&&friend.friendly&&friend.standing>=40,'friendly spawn is not friendly: '+JSON.stringify(friend));
 assert.equal((await stage.findShip(play,{stance:'hostile'})).id,foe.id,'findShip hostile');
 assert.equal((await stage.findShip(play,{stance:'friendly'})).id,friend.id,'findShip friendly');
 assert.equal((await stage.findShip(play,{faction:'Zoners'})).id,neutral.id,'findShip faction');
 assert.equal((await stage.listShips(play,1000)).length,3,'listShips');
 assert.equal(await stage.setStanding(play,'Zoners',10),10);

 // R: nearest hostile, then Q launches at it while it is still ahead. The hostile closes at once and a
 // screenshot can take seconds on a busy machine, so the picture is taken after the launch.
 await play.tap('KeyR');await play.wait(250);
 const locked=await play.sample('after R');
 assert.equal(locked.target?.id,foe.id,'R did not select the hostile: '+JSON.stringify(locked.target));
 await play.tap('KeyQ');await play.wait(250);
 const missile=await play.sample('after Q');
 assert.equal(missile.missiles,19,'Q did not launch a missile: '+missile.hud.toastText);
 assert.ok(missile.counts.missiles>=1,'No missile in flight after Q');
 await play.shot('03-three-contacts-missile-away');
 // T: next contact.
 await play.tap('KeyT');await play.wait(250);
 const cycled=await play.sample('after T');
 assert.notEqual(cycled.target?.id,foe.id,'T did not move to another contact');
 assert.ok(await stage.setTarget(play,foe.id),'setTarget');

 // Y countermeasure, H mine.
 await play.tap('KeyY');await play.wait(200);
 const lure=await play.sample('after Y');
 assert.equal(lure.cm,9,'Y did not release a countermeasure');assert.ok(lure.counts.lures>=1,'No lure in space after Y');
 await play.tap('KeyH');await play.wait(150);
 const mine=await play.sample('after H');
 assert.equal(mine.mines,9,'H did not drop a mine');assert.ok(mine.counts.mines>=1,'No mine in space after H');
 const frames=await play.sequence('ordnance',6,400);
 await play.sheet('04-ordnance-sheet',frames,{cols:3});
 const later=await play.sample('2.4 s after the mine');
 play.note('mine after 2.4 s: mines in space '+later.counts.mines+', shield '+mine.shield+' -> '+later.shield+', hull '+mine.hull+' -> '+later.hull+', target hull '+later.target?.hull+' shield '+later.target?.shield);

 // B: tractor a canister staged ahead.
 await stage.clearShips(play,3000);
 const can=await stage.spawnLoot(play,{kind:'bots',count:2,ahead:60});
 const beforeLoot=await play.sample('canister ahead');
 assert.ok(beforeLoot.counts.loot>=1&&can.dist<100,'spawnLoot');
 await play.tap('KeyB');await play.wait(1500);
 const afterLoot=await play.sample('after B');
 play.note('tractor: bots '+beforeLoot.bots+' -> '+afterLoot.bots+', loot '+beforeLoot.counts.loot+' -> '+afterLoot.counts.loot+', toast "'+afterLoot.hud.toastText+'"');
 assert.ok(afterLoot.bots>beforeLoot.bots||afterLoot.counts.loot<beforeLoot.counts.loot,'B did not tractor the canister');

 // Pilot record round trip through the game's own storage and menu.
 const record=await play.stage(()=>{save();const pilot=JSON.parse(JSON.stringify(p));pilot.credits=424242;showHome();return {format:'rook-meridian-pilot-3',pilot}});
 const loaded=await play.loadSave(record);
 assert.equal(loaded.credits,424242,'loadSave did not restore the record');assert.equal(loaded.ship,turretHull.name);
 play.assertNoErrors();
}
