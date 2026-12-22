import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('the five Defender gun shoes sit on metal and clear the visor, including the dorsal turret line',()=>{
 const run=game();
 run(`const hull=Models.ship(6),slots=U.ships.find(s=>s.model===6).mounts;
 const seats=Array.from({length:slots},(_,i)=>fixedSocket(6,i,false,hull));
 const turret=turretSocket(6,0,hull);`);
 assert.ok(run(`slots===5&&hull.hardpoints.length===slots&&hull.hardpoints.every(([x,y,z],i)=>
   Math.abs(seats[i].surface[0]-x)<.001&&Math.abs(seats[i].surface[2]-z)<.001)`));
 assert.ok(run(`[...seats,turret].every(seat=>[pilotHullScale,3,4.5].every(scale=>
   gunShoeError(hull,seat,scale)<.001&&
   !meshContact(hull,V.add(seat.surface,V.mul(seat.normal,.19/scale)),[0,0,1])))`));
});

test('the Defender retains exhausts, maneuver nozzles and navigation lights without altering the other security variants',()=>{
 const run=game();
 run(`const hull=Models.ship(6,'#486642');`);
 assert.ok(run(`hull.kadeHull&&hull.wearPanelCount>200&&hull.p.every(Number.isFinite)&&hull.n.every(Number.isFinite)`));
 assert.ok(run(`hull.exhaust.length===2&&hull.maneuverPorts.length===4&&hull.runningLights.length===2&&
   hull.maneuverPorts.every(({pos,side})=>!meshContact(hull,pos,[side,0,0]))&&
   hull.exhaust.every(({x,y,z})=>!meshContact(hull,[x,y,z],[0,0,-1]))`));
 assert.ok(run(`[Models.ship(5),Models.ship('Breakwater Command'),Models.ship('Larch Defender'),
   Models.strippedFighter(6,'wings')].every(mesh=>!mesh.kadeHull)`));
});
