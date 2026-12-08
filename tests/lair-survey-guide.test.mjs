import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function launch(revision=2){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};openPortVista=()=>{};p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:ferryName,
 mission:{source:'story',index:11,step:1,system:'Omicron Beta',lairRevision:1,lairChart:${revision},plasmaRocks:1}});
 stationFerry(p.system);spawnLocal();stationPage('concourse');doAction('launch');finishApproach();
 const state=()=>lairState(),watch=()=>state().plasmaWatch,nav=()=>lairObjective(),entrance=plasmaPoint(-1373,100,-1237);
 const call=key=>watch().heard.push(key),advance=()=>updatePlasmaApproach(state(),.05);`);
 return run;
}

test('Orrel issues the source bearing with his last transmission and the separate carrier cloak preserves the engaged Go To',()=>{
 const run=launch();
 const result=JSON.parse(run(`JSON.stringify((()=>{
  const pending=nav()===null;call('ferry');advance();
  const fix=nav(),point=fix.pos.slice();maneuver('goto',fix);
  call('dropFix');advance();const feeds=world.filter(e=>e.plasmaFeed&&!e.dead).length;
  const active=getE(flight.auto)===fix&&nav()===fix&&watch().foldAt>0;
  save();startPilot('classic');
  return {pending,point,feeds,active,resumed:getE(flight.auto)===nav()&&dist(nav().pos,point)===0};
 })())`));
 assert.deepEqual(result,{pending:true,point:[2670.87,532,37585.02],feeds:3,active:true,resumed:true});
});

test('reconnaissance distances are strict from the upper airlock, and the 8.5 km call waits for Kade',()=>{
 const run=launch();
 const result=JSON.parse(run(`JSON.stringify((()=>{
  const fly=range=>{flight.pos=V.add(entrance,[range,0,0]);advance()};
  const has=key=>watch().calls.includes(key)||watch().heard.includes(key);
  call('ferry');fly(8499.9);const waiting=!has('dropEcho');call('dropKade');
  fly(8500);const outside=!has('dropEcho');fly(8499.99);const echo=has('dropEcho');
  fly(6000);const shadowOutside=!has('shadow');fly(5999.99);const shadow=has('shadow');
  const mark=nav();maneuver('goto',mark);focusId=expeditionShip('ward').id;
  fly(2700);const stillMarked=nav()===mark&&flight.auto===mark.id;
  fly(2699.99);const interlock=watch().contactAt,blank=nav()===null&&objectiveId==null&&flight.auto==null&&mark.dead;
  const selected=target()?.expeditionRole;
  fly(2600);const once=interlock===watch().contactAt;
  save();startPilot('classic');const held=nav()===null&&watch().contactAt===interlock&&flight.auto==null;
  return {waiting,outside,echo,shadowOutside,shadow,stillMarked,blank,selected,once,held};
 })())`));
 assert.deepEqual(result,{waiting:true,outside:true,echo:true,shadowOutside:true,shadow:true,stillMarked:true,
  blank:true,selected:'ward',once:true,held:true});
});

test('the prior active survey pilot keeps its issued bearing, its center-based handoff and its saved helm',()=>{
 const run=launch(1);
 const result=JSON.parse(run(`JSON.stringify((()=>{
  call('ferry');advance();const previous=nav().expeditionRole;call('dropFix');advance();
  const mark=nav();maneuver('goto',mark);save();startPilot('classic');
  const point=nav().pos.slice(),same=getE(flight.auto)===nav();
  flight.pos=V.add(lairCenter,[0,-2700,0]);advance();
  return {previous,point,same,completed:watch().contactAt!=null,button:flight.auto};
 })())`));
 assert.deepEqual(result,{previous:'kade',point:[3800,-150,35740],same:true,completed:true,button:null});
});
