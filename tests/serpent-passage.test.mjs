import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function gateLine(){
 const run=game(true);
 run(`const storage=new Map();localStorage.getItem=k=>storage.get(k)||null;localStorage.setItem=(k,v)=>storage.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'New Tokyo',port:null,chapter:7,mission:{source:'story',step:1,index:7,n:0,system:'New Tokyo',yardRevision:2}});
 spawnLocal();enterFlight();const s=expeditionState(),r=s.serpentFlight;r.heard.push('launch');updateSerpentFlight(s);
 const entry=yardLane();flight.pos=V.add(entry.pos,[0,5,700]);maneuver('dock',entry);save();
 flight.pos=V.add(entry.pos,[0,5,38]);
 const aimedAtExit=()=>obj()?.id===transit.e.gridRings.at(-1)&&dist(obj().pos,transit.to)<1&&V.dot(V.sub(obj().pos,flight.pos),transit.axis)>0;`);
 return run;
}

test('Continue keeps the Serpent gate line exit and never reissues the old boarding order',()=>{
 const run=gateLine();
 assert.ok(run("!transit&&flight.auto===entry.id&&r.helm.lane.index===0"));
 run('transitStart(entry)');
 assert.ok(run('transit.e===entry&&aimedAtExit()&&target()===obj()'));
 assert.equal(run('pilotSightName(target())'),'Gate line exit · Relay 8');
 run(`startPilot('classic');updateTransit(9.9);save();
 const key=slotKey('classic'),legacy=JSON.parse(storage.get(key));
 delete legacy.mission.expeditionState.transit.sight;
 storage.set(key,JSON.stringify(legacy));startPilot('classic')`);
 assert.ok(run('transit.age===9.9&&aimedAtExit()&&target()===obj()&&flight.auto==null'));
 run('updateTransit(transit.duration)');
 assert.ok(run("!transit&&flight.auto==null&&target()===yardShip('onda')&&expeditionState().serpentFlight.pilotOut"));
});

test('a pilot watching Kade keeps that selection through the Serpent relay and release',()=>{
 const run=gateLine();
 run("focusId=yardShip('kade').id;transitStart(entry);updateTransit(4);save();startPilot('classic')");
 assert.ok(run("target()===yardShip('kade')&&aimedAtExit()"));
 run('updateTransit(transit.duration)');
 assert.ok(run("target()===yardShip('kade')&&obj()===yardShip('onda')"));
});

test('Serpents stay coupled normally and an emergency exit restores the boarding relay',()=>{
 const run=gateLine();
 run("transitStart(entry);manualFlight(false)");
 assert.ok(run('transit&&aimedAtExit()'));
 run("focusId=yardShip('kade').id;releaseDisruptedLane()");
 assert.ok(run("!transit&&target()===yardShip('kade')&&obj()===entry"));
});

test('the assembly fix stops beside Kaoru without taking over a manually chosen course',()=>{
 const run=gateLine();
 run(`manualFlight(false);r.pilotOut=r.ondaOut=true;r.heard.push('detour');
 const hole=yardPortal(),onda=yardShip('onda');onda.pos=gridRing([serpentGateLine,7]).pos.slice();
 updateSerpentFlight(s);const fix=obj(),mark=fix.pos.slice();`);
 assert.ok(run("fix.expeditionMark==='Serpent assembly point'&&dist(mark,hole.pos)<8500"));
 assert.ok(run('serpentWatchPositions.every(pos=>dist(mark,pos)>160&&dist(mark,pos)<400)'));
 run(`flight.pos=mark.slice();onda.pos=V.add(mark,[150,0,0]);maneuver('formation',onda);
 const manual=flight.auto;updateSerpentFlight(s);
 moveYardShip(yardShip('serpent1'),.25);`);
 assert.ok(run('r.met&&manual!=null&&flight.auto===manual&&target()===onda&&dist(mark,yardAssemblyPoint())===0'));
 run("r.heard.push('serpentHole');updateSerpentFlight(s)");
 assert.ok(run('obj()===hole&&fix.dead&&target()===onda&&flight.auto===manual'));
});
