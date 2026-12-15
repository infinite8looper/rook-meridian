import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function receiver(){
 const {run}=game();
 run(`world=[];hazardZones=[];flight.pos=[0,0,0];updateEnvironment(0);
  const shipAt=(name,distance,hostile=false)=>add(hostile?'enemy':'traffic',name,[0,0,distance],{r:8});
  const escort=shipAt('Escort',800),one=shipAt('One',600,true),two=shipAt('Two',300,true);
  shipAt('Distant',3000,true);shipAt('Docked',400,true).docked=true;shipAt('Destroyed',350,true).dead=true;
  add('rock','Debris',[0,0,80]);const hidden=shipAt('Cloaked',70,true);hidden.hiddenDefector=true;hidden.cloak=1;
  objectiveId=escort.id;focusId=null;flight.auto=escort.id;flight.autoMode='formation';
  const selected=()=>target()?.name??null;`);
 return run;
}
test('contact and hostile switches wrap in both directions and ignore unresolved contacts',()=>{
 const run=receiver();
 const sequence=commands=>commands.map(code=>run("consoleCommand('"+code+"');selected()"));
 assert.deepEqual(sequence(['prevcontact','KeyT','KeyT','KeyT','KeyT']),['Two','Escort','One','Two','Escort']);
 assert.deepEqual(sequence(['prevhostile','Period','Period','Period','KeyR','prevhostile']),['Two','One','Two','One','Two','One']);
 assert.ok(run("flight.auto===escort.id&&objectiveId===escort.id&&flight.autoMode==='formation'"));
 run('two.dead=true');assert.deepEqual(sequence(['Period','prevhostile']),['One','One']);
 run('one.dead=true;focusId=escort.id');assert.deepEqual(sequence(['Period','prevhostile','KeyR']),['Escort','Escort','Escort']);
});
test('the desktop controls and touch controls clear only the selected return and preserve the flight order',()=>{
 const run=receiver();
 run("keyFlight('KeyT',{});keys.add('ShiftLeft');keyFlight('KeyT',{shiftKey:true})");
 assert.equal(run("selected()==='Two'&&!keys.has('ShiftLeft')"),true);
 run("keyFlight('KeyR',{shiftKey:true});keyFlight('Period',{})");
 assert.equal(run('selected()'),'Two');
 run("keyFlight('Delete',{})");
 assert.ok(run("!target()&&obj()===escort&&currentManeuver()==='wing'"));
 run("consoleCommand('Period');consoleCommand('Delete')");
 assert.ok(run("!target()&&obj()===escort&&currentManeuver()==='wing'"));
 assert.ok(run("consoleMarkup('Combat').includes('Next hostile')&&consoleMarkup('Nav').includes('Clear target')"));
});

test('a portrait pilot gets the target action beside Controls with the same scan lock as the side panel',()=>{
 const run=receiver();
 run(`globalThis.innerWidth=390;globalThis.innerHeight=844;
  const fragment=add('wreck','Foundry test · bow',[0,0,350],{r:12,foundryWreck:'USV Rowan',foundryPart:'bow'});
  focusId=fragment.id;`);
 assert.match(run("consoleMarkup('',centerSensorCommand())"),/Relay bow fix.*console:Helm/);
 assert.doesNotMatch(run("centerSensorCommand()"),/disabled/);
 assert.doesNotMatch(run("centerSensorCommand()"),/console-bearing/);
 run('p.projectorIntegrity=0');
 assert.match(run("consoleMarkup('',centerSensorCommand())"),/console-bearing.*Relay bow fix.*console:Helm/);
 run("fragment.pos[2]=730");
 assert.match(run("centerSensorCommand()"),/disabled/);
 run("flight.pickingContact=true");
 assert.equal(run('centerSensorCommand()'),'');
 run("flight.pickingContact=false;globalThis.innerWidth=1366");
 assert.equal(run('centerSensorCommand()'),'');
 run("globalThis.screen={width:390,height:844};navigator.maxTouchPoints=5;innerWidth=844;innerHeight=390");
 assert.match(run('centerSensorCommand()'),/Relay bow fix.*disabled/);
 run("fragment.pos[2]=350");
 assert.doesNotMatch(run('centerSensorCommand()'),/disabled/);
 assert.match(run('centerSensorCommand()'),/sensorcmd:KeyO/);
 run("globalThis.innerWidth=390;fragment.dead=true");
 assert.equal(run('centerSensorCommand()'),'');
});
