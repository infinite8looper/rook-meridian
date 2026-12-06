import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function sphereFlight(inside){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');const sphereWing={ward:{},kade:{},otto:{},orrel:{}};
  for(let group=0;group<4;group++)for(let slot=0;slot<2;slot++)sphereWing['sortie'+group+'-'+slot]={};
  Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
   source:'story',index:12,step:${inside?7:6},n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:${inside},sphereWing}});
  spawnLocal();enterFlight();updateSphereFlight(.01);
  const book=()=>expeditionState().innerFlight||expeditionState().outerFlight;
  const loss=role=>hurt(expeditionShip(role),1e6,1e6,'gun',false);
  const reported=()=>[...book().heard,...book().calls].filter(k=>k.startsWith('lost'));
  const reload=()=>{save();startPilot('classic')};`);
 return run;
}

test('the exterior reports each of six named pilots once and remembers queued losses across a reload',()=>{
 const run=sphereFlight(false);
 run(`const destroyed=expeditionShip('sortie1-0');loss('sortie1-0');evacuationCasualty(destroyed);
  loss('sortie1-1');loss('sortie0-0');reload();
  for(const g of [2,3])for(const slot of [0,1])loss('sortie'+g+'-'+slot);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(reported())')),['lostKilnLead','lostKilnTwo','lostLanternLead','lostLanternTwo','lostAmberLead','lostAmberTwo']);
 assert.ok(run("!expeditionShip('sortie1-0')&&expeditionState().lost.filter(k=>k==='sortie1-0').length===1"));
 assert.ok(run("reported().every(k=>sphereTalk[k][0]==='Nami Kade'&&VoiceBank.clips[VoiceBank.key(sphereTalk[k][1],sphereTalk[k][0])]&&outerSeconds[k]>0)"));
});

test('inside the sphere only subsequent watched losses speak, including two pilots of the same wing',()=>{
 const run=sphereFlight(true);
 run(`loss('sortie3-0');reload();updateSphereFlight(2);
  loss('sortie0-1');loss('sortie2-1');reload();loss('sortie2-0');loss('sortie3-1');`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(reported())')),['lostLanternTwo','lostLanternLead','lostAmberTwo']);
 assert.ok(run("expeditionState().lost.includes('sortie3-0')&&reported().every(k=>innerSeconds[k]>0)"));
});

test('a legacy outer radio queue can play out alongside a newly lost wingmate',()=>{
 const run=sphereFlight(false);
 run(`loss('sortie1-0');book().calls=['outerLostKiln'];reload();
  loss('sortie1-1');for(let i=0;i<400&&!book().heard.includes('lostKilnTwo');i++){updateSphereFlight(.1);updateRadio(.1)}`);
 assert.ok(run("book().heard.includes('outerLostKiln')&&book().heard.includes('lostKilnTwo')&&!expeditionShip('sortie1-0')"),run('JSON.stringify([mode,book().calls,book().heard,radio?.time])'));
});
