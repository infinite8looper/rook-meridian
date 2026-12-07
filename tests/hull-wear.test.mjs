import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('an older pilot keeps its registered finish across landing, reloading and cancelling an exchange; a replacement hull gets another finish',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p.port='Manhattan';p.ship=7;p.rank=40;p.bots=0;p.bats=0;
  delete p.hullRegistry;delete p.hullSerial;const original=String(pilotHullFinish());
  save();startPilot('free');const entry=i=>p.notebook[JSON.stringify(['ship',i])];
  const finishOf=i=>String(notebookModel(entry(i),renderer).mode.hullFinish);
  const initial=finishOf(7);p.credits=1e6;stationPage('ships');
  const offer=i=>{doAction('pickware:'+i);doAction('transact')};
  offer(5);doAction('exchangecancel');const cancelled=String(pilotHullFinish());
  offer(5);doAction('exchangecomplete');const sold=finishOf(7),second=String(pilotHullFinish());
  offer(7);doAction('exchangecomplete');const purchased=String(pilotHullFinish());
  save();startPilot('free');`);
 assert.ok(run('original===initial&&cancelled===initial&&sold===initial'));
 assert.ok(run('p.ship===7&&p.hullSerial===2&&purchased!==original&&finishOf(5)===second'));
 assert.ok(run('purchased===String(pilotHullFinish())&&finishOf(7)===purchased'));
});

test('two live Texas Oathkeepers retain distinct local plate finishes through manoeuvres, hostility changes and a sector reload',()=>{
 const {run}=game();
 run(`arrive('Texas');
  const patrol=()=>world.filter(e=>e.regionalSlot!=null&&e.model===5);
  const identify=()=>patrol().map(e=>npcHullFinish(e).join('/')).join(',');
  const used=identify(),lead=patrol()[0],wing=patrol()[1],model=Models.ship(5),colors=model.c.slice();
  const tags=[...new Set(model.wearFaces.filter(Boolean))];
  const scores=patrol().map(e=>tags.map(tag=>hullPlateTone(tag,npcHullFinish(e))).join('/'));
  const previous=lead.pos.slice();lead.vel=[9,-2,48];lead.yaw=.92;lead.roll=.46;updateFlight(.04);
  lead.aggressed=true;const changedLivery=Models.ship(5,skinFor(lead));
  const flown=identify();save();startPilot('free');`);
 assert.ok(run('scores.length===2&&scores[0]!==scores[1]'));
 assert.ok(run('dist(lead.pos,previous)>0&&flown===used&&identify()===used'));
 assert.ok(run('model===Models.ship(5)&&model.c.every((v,i)=>v===colors[i])'));
 assert.ok(run('JSON.stringify(changedLivery.wearFaces)===JSON.stringify(model.wearFaces)'));
});

test('all flyable stock hulls tag shell plates; glowing hardware, glass, stencils and the starter faction stripes are protected',()=>{
 const {run}=game();
 assert.ok(run(`[...new Set(U.ships.map(s=>s.model))].every(id=>{
  const m=Models.ship(id,'#ff00ff');if(!m.wearPanelCount)return false;
  return m.wearFaces.every((tag,face)=>{
   const vert=face*3,i=face*9;
   return tag>0&&m.e[vert]===0&&m.e[vert+1]===0&&m.e[vert+2]===0
    &&!(m.c[i]===1&&m.c[i+1]===0&&m.c[i+2]===1);
  })
 })`));
 assert.ok(run(`const m=Models.ship(0,'#ff00ff');m.e.includes(-1)&&m.e.some(n=>n>0)&&m.c.some((v,i)=>i%9===0&&v===1&&m.c[i+1]===0&&m.c[i+2]===1)
  &&m.wearFaces.every((tag,face)=>!(m.uv?.[face*6]>=0))`));
});

test('an unregistered ambient birth survives the shared combat snapshot without assigning a damage credit or changing simulation randomness',()=>{
 const {run}=game();
 run(`const a=makeEnemy([20,3,66],false,0,{model:5}),b=makeEnemy([20,3,66],false,0,{model:5});
  const identity=String(npcHullFinish(a)),saved=combatShipSnapshot(a);
  const c=makeEnemy([900,-100,446],false,0,{model:5});Object.assign(c,saved);
  const restored=String(npcHullFinish(c));`);
 assert.ok(run('a.hullBirth!==b.hullBirth&&saved.hullBirth===a.hullBirth&&identity===restored'));
 assert.ok(run('a.damageId==null&&c.damageId==null'));
});
