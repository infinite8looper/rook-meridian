import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the Frostline gate releases both escorts on Rook’s heading even after Continue in transit',()=>{
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:10,system:'New York',port:null,hearthSurvey:1,zone21Survey:1,vigilSurvey:1});
 p.mission={source:'story',index:10,step:5,system:p.system,rescueRevision:1,foldCrossed:true};
 spawnLocal();enterFlight();
 const s=expeditionState(),r=s.vigilArray,gate=rescueGate();
 Object.assign(r,{clock:300,deployed:8,watchArrived:10,convoyAt:180,gateWatch:true,hackAt:245,unlockedAt:295,heard:['codes','accepted']});
 rescuePhase('codes');updateFrostlineWatch(s,0);
 flight.pos=V.add(gate.pos,V.mul(V.basis(gate.yaw,gate.pitch,gate.roll)[2],-gate.scale*.9));
 flight.vel=[0,0,0];flight.speed=flight.throttle=0;
 focusId=gate.id;keyFlight('F3',{});updateFlight(.05);
 const reopen=()=>{save();startPilot('classic')};
 const wing=()=>['kade','ward'].map(expeditionShip);
 const aligned=()=>wing().every((e,i)=>dist(e.pos,mountToWorld([i?45:-45,0,-14],flight.pos,flight.direction,1))<4&&
  V.dot(V.basis(e.yaw,e.pitch,e.roll)[2],flight.direction[2])>.999);`);
 assert.ok(run('transit?.e===gate'));
 run(`reopen();for(let i=0;transit&&i<200;i++)updateTransit(.05)`);
 assert.ok(run("p.system==='Alaska'&&p.mission.step===6&&!!expeditionState().prisonArrival"));
 assert.ok(run("aligned()&&wing().every(e=>dist(e.vel,flight.vel)<.001)"));
 run("for(let i=0;i<40;i++)updateFlight(.05)");
 assert.ok(run('aligned()'));
 run(`const ward=expeditionShip('ward');ward.pos[1]+=23;ward.pitch+=.24;
 const pose=()=>JSON.stringify(wing().map(e=>[e.pos,e.vel,e.yaw,e.pitch,e.roll]));
 const held=pose();reopen();`);
 assert.equal(run('pose()'),run('held'));
});

test('survey loads without a live crossing retain the original prison wing positions',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');
 Object.assign(p,{chapter:10,system:'Alaska',port:null,prisonSurvey:1});
 p.mission={source:'story',index:10,step:6,system:p.system,rescueRevision:1,prisonWing:{kade:{},ward:{},strider:{},tender:{}}};
 spawnLocal(true);`);
 assert.ok(run("dist(expeditionShip('kade').pos,[65405,0,33975])<.01"));
 assert.ok(run("dist(expeditionShip('ward').pos,[65355,0,33925])<.01"));
});

test('each prison approach cross lights together and the sequence reverses for the flight out',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');p.mission={expeditionState:{}};
 const lit=t=>Array.from({length:32},(_,i)=>i+1).filter(prisonBeacon=>prisonLightPulse({prisonBeacon},t)>.99).join();
 const beat=Math.PI/4/3.4;`);
 assert.equal(run('lit(0)'),'8,16,24,32');
 assert.equal(run('lit(beat)'),'7,15,23,31');
 run('p.mission.expeditionState.prisonEscape={}');
 assert.equal(run('lit(0)'),'1,9,17,25');
 assert.equal(run('lit(beat)'),'2,10,18,26');
});
