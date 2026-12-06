import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function convoy(stage=3){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};p=newPilot('classic');p.port='Manhattan';spawnLocal();p.recruitment={};
  startMission('story',0);enterFlight();p.mission.step=${stage};buildStage(false);
  const ward=()=>world.find(e=>e.foundryWard&&!e.dead),rogues=()=>world.filter(e=>e.ambushSlot!=null&&!e.dead);
  const transports=()=>world.filter(e=>e.freightSlot!=null&&!e.dead),flares=e=>world.filter(f=>f.ownerEntity===e&&f.flareSpec);
  function lockOn(e){
   launchBolt(V.add(e.pos,[0,350,0]),[0,-50,0],{who:'enemy',source:-1,victim:e.id,track:1,ttl:10});
  }
  function reload(){save();startPilot('classic')}
  Math.random=()=>.999;`);
 return run;
}

test('a missile aimed at Ward activates his fitted dispenser while he flies escort, and each of the six Rogues can fire its own',()=>{
 const run=convoy();
 assert.equal(run('transports().length'),3);
 assert.equal(run('rogues().length'),6);
 assert.ok(run('transports().every(e=>e.cmStock===0)&&[ward(),...rogues()].every(e=>e.cmStock===20)'));
 run('for(const e of [ward(),...transports()])lockOn(e);updateFlight(.01)');
 assert.ok(run('ward().cmStock===19&&flares(ward()).length===1&&flares(ward())[0].flareSpec.id==="spangle"'));
 assert.ok(run('transports().every(e=>!flares(e).length)&&rogues().every(e=>e.cmStock===20)'));
 run('for(const e of rogues())lockOn(e);updateFlight(.01)');
 assert.ok(run('rogues().every(e=>e.cmStock===19&&flares(e).length===1)'));
});

test('the convoy fighters keep their individual remaining quarter-second cycle and weapon bank on reload',()=>{
 const run=convoy();
 run(`const rogue=()=>rogues()[0];lockOn(ward());updateFlight(.01);updateFlight(.07);
  lockOn(rogue());updateFlight(.01);
  const fighterState=e=>[e.cmStock,e.cmCooldown,e.weaponBank.energy,e.weaponBank.time];
  const before=JSON.stringify([fighterState(ward()),fighterState(rogue())]);reload();`);
 assert.equal(run('JSON.stringify([fighterState(ward()),fighterState(rogue())])'),run('before'));
 run('lockOn(ward());lockOn(rogue());updateFlight(.16)');
 assert.ok(run('ward().cmStock===19&&rogue().cmStock===19'));
 run('updateFlight(.011)');
 assert.ok(run('ward().cmStock===18&&rogue().cmStock===19'));
 run('updateFlight(.08)');
 assert.ok(run('rogue().cmStock===18'));
});

test('the first pursuit flight resumes with an empty dispenser beside a loaded wingmate',()=>{
 const run=convoy(4);
 run(`const state=p.mission.convoy,wing=()=>world.filter(e=>e.pursuer!=null&&!e.dead);
  updateFoundryPursuit(state,1000,4);wing()[0].cmStock=1;lockOn(wing()[0]);updateFlight(.01);
  const before=wing()[0].cmCooldown;reload();`);
 assert.ok(run('wing().length===2&&wing()[0].cmStock===0&&wing()[0].cmCooldown===before&&wing()[1].cmStock===20'));
 run('lockOn(wing()[0]);lockOn(wing()[1]);updateFlight(.01)');
 assert.ok(run('!flares(wing()[0]).length&&wing()[1].cmStock===19'));
});
