import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function fleet(kind,carriers,senior){
 const {run}=game();
 run(`const route={fleet:'bowex',freightKind:${JSON.stringify(kind)},carriers:${carriers},senior:${senior}};
 const members=Array.from({length:route.carriers+(route.senior?1:0)+1},(_,seat)=>
  ironmereTradeShip(route,V.add(flight.pos,[25*seat,0,150]),seat,seat));
 const loadout=e=>{prepareNpc(e);const mounts=npcWeaponMounts(e);focusId=e.id;keyFlight('KeyO',{});
  return {hull:Models.names[e.model],grade:e.pilotLevel,job:e.ironmereJob,faction:e.faction,armor:e.health,shield:e.shield,
   weapons:mounts.map(m=>U.guns[m.index].registry),gunCount:mounts.filter(m=>!m.turret).length,
   turretCount:mounts.filter(m=>m.turret).length,stores:[e.missileStock,e.disruptorStock,e.mineStock,e.cmStock],
   mounts:new Set(mounts.map(m=>npcSocket(e,m,V.basis(0,0,0)).anchor.join(','))).size,
   scanned:e.scanReport.ship,scanWeapons:e.scanReport.weapons.length,hold:e.scanReport.cargo};};`);
 return JSON.parse(run('JSON.stringify(members.map(loadout))'));
}

test('the Bowex freighter fits the seven occupied Clydesdale hardpoints and its two distinct escort grades',()=>{
 const [freight,senior,junior]=fleet('freighter',1,true);
 assert.deepEqual(freight.weapons,[...Array(3).fill('Adv. Starbeam'),...Array(4).fill('Adv. Starbeam Turret')]);
 assert.deepEqual([freight.hull,freight.job,freight.grade,freight.gunCount,freight.turretCount,freight.armor,freight.shield],
  ['Clydesdale','freighter_job',4,3,4,141,123]);
 assert.deepEqual(freight.stores,[0,0,20,20]);
 assert.deepEqual([senior.hull,senior.job,senior.grade,senior.armor,senior.shield,senior.weapons],
  ['Startracker','escort_leader_job',4,115,123,['Flashpoint','Flashpoint','Heavy Starbeam']]);
 assert.deepEqual([junior.hull,junior.job,junior.grade,junior.armor,junior.shield,junior.weapons],
  ['Starflier','escort_job',3,60,90,Array(3).fill('Heavy Starbeam')]);
 for(const escort of [senior,junior])assert.deepEqual(escort.stores,[0,0,0,20]);
 for(const body of [freight,senior,junior]){
  assert.equal(body.faction,'Border World Exports');assert.deepEqual(body.hold,{});
  assert.equal(body.mounts,body.weapons.length);assert.equal(body.scanWeapons,body.mounts);
 }
});

test('either D4 transport seat uses the smaller two-pod frame with five fitted turrets and an empty commercial hold',()=>{
 const [lead,second,escort]=fleet('transport',2,false);
 const expected=[...Array(4).fill('Freight train turret'),'Transport U3 turret'];
 for(const e of [lead,second]){
  assert.equal(e.hull,'Two-pod Transport');assert.equal(e.scanned,'Two-pod Transport');
  assert.equal(e.job,'transport_job');assert.equal(e.grade,4);assert.equal(e.armor,120);assert.equal(e.shield,0);
  assert.deepEqual(e.weapons,expected);assert.equal(e.gunCount,0);assert.equal(e.turretCount,5);assert.equal(e.mounts,5);
  assert.equal(e.scanWeapons,5);assert.deepEqual(e.stores,[0,0,0,0]);assert.deepEqual(e.hold,{});
 }
 assert.equal(escort.job,'escort_job');assert.equal(escort.hull,'Starflier');assert.equal(escort.grade,3);
});
