import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {phaseReader,phases} from '../scripts/play/task-phases.mjs';

const {run,open,context}=phaseReader();
const read=()=>JSON.parse(run('JSON.stringify(readPlate())'));

test('the patrol goes to the distress call, then waits near each ship with no key to press',()=>{
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 const quiet=()=>{world=world.filter(e=>e.mission||!isHostile(e));flight.lastHit=-99};
 const stage=kind=>{quiet();p.mission={source:'story',index:0,step:allStory()[0].steps.findIndex(x=>x.kind===kind),n:0,system:p.system,foundryRevision:3};buildStage(false)};
 stage('sweep');const ward=obj();
 for(let i=0;i<460&&step().kind==='sweep';i++){flight.pos=ward.pos.slice();updateLocalWorld(.1)}`);
 assert.equal(run('step().kind'),'rescue');
 const call=read();assert.match(call.hint,/Go To \(F2\)/);assert.equal(call.command,'goto','the plate names the same control as the Orders');
 run("const craft=obj();flight.pos=V.add(craft.pos,[0,30,-190]);updateLocalWorld(.01);while(step().prison)hurt(obj(),9999);flight.pos=V.add(craft.pos,[0,30,-100]);updateLocalWorld(.1);quiet()");
 const wait=read();assert.equal(run('step().kind'),'relief');
 assert.equal(wait.state,'wait');assert.match(wait.hint,/No key needed/);assert.equal(wait.progress,'No key needed');
});

test('the Ashby chase forbids shooting from its first line',()=>{
 assert.match(run("allStory()[1].steps.find(s=>s.kind==='hunt').text"),/without firing on it/);
});

test('the Choir targets say what breaking them does',()=>{
 for(const [step,goal,hint] of [[7,/^Open the sphere: /,/All four open the sphere/],[8,/^Drop the city shield: /,/Two drop the city shield/]]){
  const rows=phases().filter(r=>r.ch===13&&r.step===step).map(r=>open(r)).filter(r=>hint.test(r.hint));
  assert.ok(rows.length,'13.'+step+' has an attack order');
  for(const r of rows)assert.match(r.goal,goal);
 }
});

test('no guard takes the yard signal off the plate before it is sent',()=>{
 const row=phases().find(r=>r.ch===8&&/^(Trigger both|Warn the yard)/.test(r.text));
 assert.ok(row);
 context.savedPilot=row.save;run('openSave(savedPilot)');const seen=read();assert.match(seen.order,/boarding car waits for your signal/);assert.doesNotMatch(seen.order,/both long flashes/);
 run("const lamps=world.find(e=>e.yardWatch&&!e.dead),guard=world.find(e=>!e.dead&&e.yardScreen);flight.pos=V.add(lamps.pos,[0,60,300]);manualFlight();objectiveId=focusId=lamps.id;guard.cloak=0;guard.pos=V.add(flight.pos,[0,0,220]);flight.lastHit=simTime");
 const near=read();assert.equal(near.cap,'O');assert.equal(near.verb+' '+near.object,'Warn the crew');
 run('focusId=guard.id');const drawn=read();assert.equal(drawn.verb+' '+drawn.object,'Select Scaffold warning lamps','a guard on the target screen does not hide the signal');
 run('focusId=lamps.id;refreshHud()');
 run("doAction(taskControl(currentTask().action,'keyboard').press);refreshHud()");
 assert.ok(run("expeditionState().heartwaterFlight.firstFlash!=null"),'one press sends the signal');
 assert.doesNotMatch(read().order,/Warn the yard/);
});

test('no marker is named as an instruction, so “Go to” always reads as a place',()=>{
 const src=fs.readdirSync(new URL('../src/',import.meta.url)).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(new URL('../src/'+f,import.meta.url),'utf8')).join('\n');
 const names=[...src.matchAll(/(?:[a-zA-Z]+Mark\(|add\('waypoint',)'([^']+)'/g)].map(m=>m[1]);
 assert.ok(names.length>50);
 assert.deepEqual(names.filter(n=>/^(?:Climb|Return|Lead|Clear|Fly|Go|Hold|Follow|Approach|Enter|Reach|Leave|Take|Cross|Dock|Join)\b/.test(n)),[]);
});

test('ships the story keeps afloat are not offered as targets once beaten',()=>{
 run(`p=newPilot('classic');spawnLocal();enterFlight();world=world.filter(e=>!isHostile(e));p.mission=null;
 const at=z=>V.add(flight.pos,[0,0,z]);
 const hulk=add('enemy','CNS Helmstead',at(500),{recoveryCapital:true,capital:true,health:1,maxHealth:6100,model:35,r:58}),
  fighter=add('enemy','Directorate fighter',at(1100),{health:200,maxHealth:200,model:7,r:8});focusId=null;findTarget(true)`);
 assert.equal(run('target()===fighter'),true);
 run("fighter.dead=true;focusId=null;findTarget(true)");
 assert.equal(run('!!target()'),false);
 run('focusId=hulk.id;refreshHud()');assert.notEqual(read().state,'hold');
 run('hulk.health=3000;focusId=null;findTarget(true)');assert.equal(run('target()===hulk'),true);
});

test('a story fight ahead with empty stores is announced in port, and nothing else is',()=>{
 const at=(kind,bats,bots)=>run(`p=newPilot('classic');p.port='Manhattan';Object.assign(p,{bats:${bats},bots:${bots}});p.mission={source:'story',index:0,step:allStory()[0].steps.findIndex(s=>s.kind==='${kind}'),n:0,system:p.system};missingStores()`);
 assert.equal(at('kill',0,0),'shield batteries or nanobots');
 assert.equal(at('kill',0,2),'shield batteries');
 assert.equal(at('kill',1,1),'');
 run("p.mission=null");assert.equal(run('missingStores()'),'');
});
