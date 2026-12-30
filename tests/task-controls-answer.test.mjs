import assert from 'node:assert/strict';
import {pilot} from '../scripts/play/task-census.mjs';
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

test('a berth request on the way to the Pale Reach fight flies the ship in instead of parking it',()=>{
 const run=pilot();
 run("p=newPilot('classic');{const st=ClassicStory[2].steps.findIndex(s=>s.kind==='stationDefense');p.mission=null;fly('classic',2,st,0)}");
 assert.equal(run("p.mission.defense.phase"),'inbound');
 assert.match(run('refreshHud();flight.order.hint'),/Go To \(F2\)/);
 run("notices=[];manualFlight();flight.berthQueued=false;focusId=defenseStation().id;maneuver('dock',defenseStation())");
 assert.match(run("notices.at(-1)"),/Berth closed under fire/);
 assert.equal(run("flight.autoMode+' '+!!heldDockOrder()"),'goto false');
 run("for(let i=0;i<2400&&p.mission.defense?.phase==='inbound';i++)updateFlight(.1)");
 assert.notEqual(run("p.mission.defense?.phase"),'inbound','the approach reaches the fight');
 // Between waves there is nothing to press, and a queued berth never hides the bombers.
 run("for(const e of defenseHostiles())hurt(e,1e6,1e6,'pulse',false);flight.lastHit=-99;manualFlight();flight.pos=V.add(defenseStation().pos,[0,900,0]);refreshHud()");
 if(run("step().kind==='stationDefense'&&!defenseHostiles().length"))assert.match(run("currentTask().action.verb+' '+currentTask().action.object"),/Watch for the attackers/);
 run("flight.berthQueued=true;p.mission.defense.age=59;for(let i=0;i<900&&!defenseHostiles().length;i++)updateFlight(.1);refreshHud()");
 assert.ok(run("defenseHostiles().length>0"),'a second wave arrives');
 assert.doesNotMatch(run("currentTask().action.object"),/clearance/);
});
