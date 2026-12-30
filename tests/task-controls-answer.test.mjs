import assert from 'node:assert/strict';
import test from 'node:test';
import {phases,phaseReader} from '../scripts/play/task-phases.mjs';

// A key that cannot act says why. Held keys are read by the helm, not here.
const {run,context,open}=phaseReader(),saved=phases();
const load=(ch,text)=>{const row=saved.find(r=>r.ch===ch&&r.text.startsWith(text));assert.ok(row,text);open(row);context.savedPilot=row.save;run('openSave(savedPilot);refreshHud()')};
const press=code=>run(`notices=[];keyFlight('${code}',{preventDefault(){}});notices.join(' / ')`);

test('controls the trade lane has taken over say so',()=>{
 for(const code of ['F2','F4','KeyC','KeyQ']){load(2,'Ride the Juniper lane');assert.ok(run('!!transit?.lane'));assert.match(press(code),/Trade lane has the helm/,code)}
});
test('guns, missiles and hails that cannot answer give their reason',()=>{
 load(4,'Lead Kade into the badlands');
 run('focusId=null');assert.equal(press('KeyP'),'Select a ship or port to hail');
 run("focusId=expeditionShip?.('kade')?.id??world.find(e=>e.escapeRole==='kade'||/Kade/.test(e.name)).id;radio={speaker:'Ward',line:'Go',priority:2,time:9}");
 assert.equal(press('KeyP'),'Channel busy · hail when the call ends');
 run('radio=null;flight.cruise=true;flight.missileCD=0;firePrimary()');
 assert.ok(run('simTime-flight.cruiseShotAt<.1&&/LEAVE CRUISE/.test(gunChargeReadout(flight,simTime).text)'));
});
test('Enter during a wait repeats what the pilot is waiting for',()=>{
 load(5,'Wait for Voll');assert.match(press('Enter'),/^Nothing to press yet · She will mark a passage/);
});
test('a port that refuses the pilot names the way out before the approach',()=>{
 run(`p=newPilot('free');Object.assign(p,{system:'New York',port:null});spawnLocal();enterFlight();updateFlight(.05);
  var port=world.find(e=>e.kind==='station'&&dockingAllowed(e));flight.pos=V.add(port.pos,[0,900,-2500]);focusId=port.id`);
 assert.equal(run('contactTask(port).action.verb'),'Dock at');
 run('for(const k of Object.keys(p.rep||{}))p.rep[k]=-100;p.rep[portOwner(port)]=-100');
 assert.ok(run('!dockingAllowed(port)'));
 assert.equal(run("var t=contactTask(port);[t.action.verb,t.action.object].join(' ')"),'Find a broker at a neutral port');
});
