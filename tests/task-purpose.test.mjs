import test from 'node:test';
import assert from 'node:assert/strict';
import {phaseReader,phases} from '../scripts/play/task-phases.mjs';

const {run,open}=phaseReader();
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
