import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function fleet(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,port:'California Minor'});
 p.mission={source:'story',index:2,n:0,willardRevision:6,system:p.system,step:ClassicStory[2].steps.findIndex(st=>st.kind==='cruiserRun')};
 spawnLocal();finishLaunch();const s=sunwardFlight(),port=defenseStation();s.phase='relief';s.calls=[];s.air=null;s.wait=0;
 const delta=(n)=>V.add(port.pos,[0,n,0]),counts=()=>[0,1,2].map(i=>defenseHostiles().filter(e=>paleBattleMarked(e)&&(i===0?e.gunboat:i===1?e.bombRun:!e.gunboat&&!e.bombRun)).length).join(',');
 const go=(pilot,flag)=>{flight.pos=delta(pilot);returnShip('cruiser0').pos=delta(flag);updateSunwardFlight(.01);updateDefense(.01)};
 const wait=secs=>{for(let i=0;i<secs*2;i++)updateDefense(.5)};
 const reload=()=>{save();startPilot('classic')};`);
 return run;
}
test('the pilot marks the initial battle, Walker starts the warning, and the first late heavy loss remarks surviving fighters',()=>{
 const run=fleet();
 run("go(2999,4000);focusId=defenseVessel('fighter4').id");
 assert.equal(run('counts()'),'3,0,9');
 assert.equal(run("paleBattleMarked(returnShip('cruiser0'))&&paleBattleMarked(returnShip('kade'))&&!paleBattleMarked(returnShip('cruiser1'))"),true);
 run("wait(65);returnShip('cruiser0').pos=delta(2900);wait(44.5)");
 assert.equal(run('counts()'),'3,0,9');
 run('wait(.5)');assert.equal(run('counts()'),'3,0,0');
 assert.equal(run("target().defenseRole==='fighter4'&&contactDesignation(target())===''"),true);
 run("reload()");assert.equal(run("target()?.defenseRole"),'fighter4');assert.equal(run('counts()'),'3,0,0');
 run("wait(15);hurt(defenseVessel('bomber0'),1e5)");
 assert.equal(run('counts()'),'3,2,9');assert.equal(run('target().defenseRole'),'fighter4');
 run("const primary=obj();focusId=defenseVessel('fighter8').id;hurt(primary,1e5)");
 assert.equal(run('target().defenseRole'),'fighter8');
 run("focusId=null;reload()");assert.equal(run('target()?.name||null'),null);
});
test('an early heavy consumes the one-shot before the later warning even through Continue',()=>{
 const run=fleet();run("go(2800,2900);hurt(defenseVessel('gunboat1'),1e5);reload();wait(45)");
 assert.equal(run('counts()'),'2,0,0');
 run("hurt(defenseVessel('gunboat2'),1e5);wait(15);hurt(defenseVessel('bomber0'),1e5)");
 assert.equal(run('counts()'),'1,2,0');
});
test('Walker can start the timers before the pilot reaches the station',()=>{
 const run=fleet();run("go(4000,2800);wait(60)");
 assert.equal(run('counts()'),'0,3,0');
 run("flight.pos=delta(2999);updateDefense(.1)");
 assert.equal(run('counts()'),'3,3,9');
});

test('Kade reports the first armed gunboat loss separately from a first bomber loss',()=>{
 const run=fleet();run("go(2900,4000);hurt(defenseVessel('gunboat0'),1e5)");
 assert.equal(run("s.calls.includes('firstGunboat')"),false);
 run("returnShip('cruiser0').pos=delta(2800);wait(60);hurt(defenseVessel('bomber0'),1e5)");
 assert.equal(run("s.calls.includes('firstGunboat')"),false);
 run("hurt(defenseVessel('gunboat1'),1e5)");
 assert.equal(run("s.calls.filter(c=>c==='firstGunboat').length"),1);
 run("reload();hurt(defenseVessel('gunboat2'),1e5)");
 assert.equal(run("sunwardFlight().calls.filter(c=>c==='firstGunboat').length"),1);
});

test('the nearest hostile key can interrupt the bomber lock to cover Greyfin without dropping its assignment',()=>{
 const run=fleet();
 run(`go(2900,2950);wait(61);
 const bomber=obj(),round=addDefenseTorpedo({serial:51,victim:'cruiser0',pos:delta(2900+gun().range+100)});
 bomber.pos=delta(4400);
 findTarget(true,0)`);
 assert.equal(run('target()===bomber&&bomber.bombRun'),true);
 run('round.pos=delta(2920);findTarget(true,0)');
 assert.equal(run("target()?.name"),'Torpedo → Greyfin');
 assert.equal(run('obj()===bomber'),true);
 run('clearDefenseTorpedo(round)');
 assert.equal(run('target()===bomber'),true);
});

test('after the bomber pass N still finds each remaining fighter without restoring the entire tactical overlay',()=>{
 const run=fleet();
 run(`go(2700,2900);hurt(defenseVessel('gunboat1'),1e6);wait(62);
 for(const e of defenseHostiles())if(e.bombRun||e.gunboat)hurt(e,1e6);
 const escorts=()=>defenseHostiles().filter(e=>!e.bombRun&&!e.gunboat);
 reload();missionTarget()`);
 assert.ok(run("target()===obj()&&escorts().includes(obj())&&!escorts().some(paleBattleMarked)"));
 assert.match(run("defenseOrders().join(' ')"),/fighters.*Objective.*Track/);
 run("while(escorts().length>1){if(!escorts().includes(obj()))throw Error('lost the next fighter');hurt(obj(),1e6)}");
 assert.match(run("defenseOrders()[0]"),/remaining fighter\./);
 assert.ok(run("obj()===escorts()[0]"));
});
