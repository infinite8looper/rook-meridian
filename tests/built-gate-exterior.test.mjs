import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('all 84 original constructed ends are reachable with a distinct solar record and a clear exterior',()=>{
 const {run}=game();
 const report=JSON.parse(run(`p=newPilot('free');const seen=new Set(),loads=new Set(),problems=[];
 for(const [system,rows] of Object.entries(builtGateCharts)){
  arrive(system);
  for(const [destination,id,pos,yaw,loadout,label] of rows){
   const e=world.find(q=>q.kind==='gate'&&q.destination===destination);
   if(!surveyedBuiltGate(e)||e.builtGate.id!==id||e.builtGate.loadout!==loadout||e.builtGate.label!==label||
      world.some(q=>q!==e&&['planet','station','gate','star','hole','lane'].includes(q.kind)&&dist(q.pos,e.pos)<650+(q.r||0)))problems.push(id);
   seen.add(id);loads.add(loadout);
  }
 }
 JSON.stringify({systems:Object.keys(builtGateCharts).length,ends:seen.size,loadouts:loads.size,problems})`));
 assert.deepEqual(report,{systems:36,ends:84,loadouts:12,problems:[]});
});

test('the original four hinged cases and rotor follow saved opening time on a yawed solar',()=>{
 const {run}=game();run(`p=newPilot('free');arrive('Hamburg');
 const gate=()=>world.find(e=>e.kind==='gate'&&e.destination==='New Berlin');
 const sample=()=>{const parts=[];visitBuiltGate(gate(),worldClock,(name,pos,basis,scale)=>parts.push({name,pos,basis,scale}));return parts};
 const closed=sample();holdBuiltGate(gate(),builtGatePoint(gate(),builtGateDockMount));worldClock+=3.2;
 const moving=sample(),before=builtGateDoorTime(gate());
 const frameHit=transitFrameContact(gate(),builtGatePoint(gate(),[0,262,-720]),V.basis(gate().yaw,0,0)[2],1000);
 save();startPilot('free');const reopened=sample();
 worldClock+=10;const stopped=sample();`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(closed.map(p=>p.name))')),['body','rotor','leaf','leaf','leaf','leaf']);
 assert.ok(run('frameHit?.distance>400&&Math.abs(before-3.2)<1e-6'));
 assert.ok(run('JSON.stringify(closed[0])===JSON.stringify(moving[0]) && dist(closed[2].basis[1],moving[2].basis[1])>.4'));
 assert.ok(run('JSON.stringify(reopened)===JSON.stringify(moving)&&JSON.stringify(stopped)===JSON.stringify(closed)'));
});

test('an active previous-format pilot keeps its layout until the next visit and mission gates keep their choreography',()=>{
 const {run}=game();run(`p=newPilot('free');arrive('Hamburg');save();delete p.builtGateSurveys;
 localStorage.setItem(slotKey('free'),JSON.stringify(p));startPilot('free');const old=world.some(e=>e.builtGate);
 arrive('New Berlin');arrive('Hamburg');const fresh=world.filter(e=>e.builtGate).length;
 p.mission={source:'job'};const during=openBuiltGateChart(false,null),active=world.some(e=>surveyedBuiltGate(e));`);
 assert.ok(run('!old&&fresh>0&&!during&&!active'));
});

test('the visible casing, rotor and movable doors carry a complete material map for the native renderers',()=>{
 const {run}=game();
 const parts=JSON.parse(run(`JSON.stringify(['body','rotor','leaf'].map(part=>{
  const model=Models.builtGate(part),mapped=model.uv.filter((u,i)=>!(i%2)&&u>=0).length;
  return {part,atlas:model.surfaceAtlas,complete:model.uv.length===model.p.length/3*2,
   finite:model.uv.every(u=>u===-1||u>=0&&u<=1),mappedFaces:mapped/3};
 }))`));
 for(const mesh of parts){
  assert.equal(mesh.atlas,'art/built-gate-cladding.webp');
  assert.ok(mesh.complete&&mesh.finite&&mesh.mappedFaces>=40,mesh.part);
 }
});
