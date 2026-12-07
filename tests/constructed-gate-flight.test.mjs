import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function launch(){
 const {run}=game();
 run(`p.slot='free';arrive('Texas');
  const gate=world.find(e=>e.kind==='gate'&&e.destination==='New York'),gateBasis=V.basis(gate.yaw,gate.pitch,gate.roll);
  const at=mountToWorld([12,6,-270],gate.pos,gateBasis,1),exit=mountToWorld([1.039,-.8785,215.8084],gate.pos,gateBasis,1);
  flight.pos=at.slice();flight.yaw=gate.yaw+.32;flight.pitch=.13;flight.roll=-.36;
  const attitude=flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
  const d=Math.acos(clamp(Math.abs(cameraQuaternion(attitude).reduce((v,x,i)=>v+x*cameraQuaternion(gateBasis)[i],0)),-1,1));
  const turnLeft=()=>Math.acos(clamp(Math.abs(cameraQuaternion(flight.direction).reduce((v,x,i)=>v+x*cameraQuaternion(gateBasis)[i],0)),-1,1));
  const pose=()=>JSON.stringify([flight.pos,flight.yaw,flight.pitch,flight.roll,flight.vel,transit?.passagePhase,transit?.age,transit?.tunnelSeed]);
  transitStart(gate);`);
 return run;
}

test('a constructed gate accelerates and rotates from accepted pose to its exit socket over 1.5 seconds',()=>{
 const run=launch();
 assert.ok(run("gate.builtGate&&transit.passagePhase==='launch'&&!jumpPresentation()&&solarSwitchWhite(transit)===0"));
 run('updateTransit(.75);');
 assert.ok(run('Math.abs(V.dot(V.sub(flight.pos,at),gateBasis[2])-.25*V.dot(V.sub(exit,at),gateBasis[2]))<1e-7&&turnLeft()<d*.75'));
 run('updateTransit(.75);');
 assert.ok(run("transit.passagePhase==='out'&&transit.age===0&&dist(flight.pos,exit)<1e-7&&turnLeft()<1e-7"));
 assert.ok(run('jumpPresentation().surveyedTunnel&&!jumpPresentation().ordinaryHole&&flight.speed===0'));
 run("updateTransit(6.25);const fade=solarSwitchWhite(transit);updateTransit(.75);");
 assert.ok(run("fade===.5&&p.system==='New York'&&transit.e.builtGate&&transit.passagePhase==='in'&&solarSwitchWhite(transit)===1"));
 run('updateTransit(3.25);');
 assert.ok(run('Math.abs(flight.speed-3000)<1e-7&&Math.abs(dist(flight.pos,transit.end)-1125)<1e-7'));
 run('updateTransit(1.75);');
 assert.ok(run('!transit&&flight.holeArrivalRest&&flight.speed===0&&flight.throttle===0'));
});

test('reopening a built-gate flight retains the original launch transform, tunnel seed and reciprocal brake',()=>{
 const run=launch();
 for(const seconds of [.52,.57,1.13,6.7,2.78,1.04]){
  run('updateTransit('+seconds+');');
  const before=JSON.parse(run('save();pose()'));
  const after=JSON.parse(run("startPilot('free');pose()"));
  assert.deepEqual(after,before);
 }
 run('updateTransit(.76)');
 assert.ok(run("p.system==='New York'&&!transit&&flight.holeArrivalRest"));
});

test('a saved single-face launch resumes its original path and heading',()=>{
 const run=launch();
 run(`save();const stored=JSON.parse(localStorage.getItem(slotKey('free')));
 const legacy=stored.loc.gatePassage;delete legacy.travelSign;legacy.age=.75;
 localStorage.setItem(slotKey('free'),JSON.stringify(stored));startPilot('free');`);
 assert.ok(run('dist(flight.pos,V.mix(at,exit,.25))<1e-7&&Math.abs(turnLeft()-.75*d)<1e-7'));
});
