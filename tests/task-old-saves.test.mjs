import test from 'node:test';
import assert from 'node:assert/strict';
import {follower,followStory} from '../scripts/play/task-follow.mjs';

const run=follower();
const plate=()=>JSON.parse(run(`(()=>{refreshHud();const t=currentTask(),D=x=>DisplayNames.text(x||'');return JSON.stringify({goal:D(t.goal),state:t.state,verb:t.action.verb,object:D(t.action.object),progress:D(t.progress)})})()`));

test('a race saved before the surveyed circuit starts when Go To reaches the grid',()=>{
 // startPilot moves a save from before the race rooms to wagerRevision 1 and names no track.
 run("p=newPilot('classic');fly('classic',5,1,0);p.mission.wagerRevision=1;delete p.mission.wagerTrack");
 assert.equal(run("p.mission.wagerTrack===undefined&&!surveyedWagerStart()"),true);
 run("for(let i=0;i<30&&!['countdown','lap'].includes(wagerState().phase);i++)obey(5,999)");
 assert.match(run('wagerState().phase'),/countdown|lap/);
});

test('a siege saved before the inspection scene still gets through the survey gate',()=>{
 const row=followStory(run,'classic',3,3,{seconds:400,patience:200});
 assert.equal(row.end,'done',row.log.slice(-4).join('\n'));
});

test('a gate that stays shut gives its reason, not a key',()=>{
 run(`p=newPilot('classic');p.chapter=0;spawnLocal();enterFlight();world=world.filter(e=>!isHostile(e));
 const gate=world.find(e=>e.kind==='gate'&&concordGateRestriction(e));focusId=gate.id;flight.pos=V.add(gate.pos,[0,0,900]);maneuver('goto',gate);for(let i=0;i<900&&flight.auto!=null;i++)updateFlight(.1)`);
 const seen=plate();assert.equal(seen.state,'wait');assert.match(seen.verb+' '+seen.object,/^Hold position near /);
 assert.equal(seen.goal,run('DisplayNames.text(concordGateRestriction(gate))'));
});

test('a failing hull with no nanobots gets advice that fits the moment, and a timed order keeps its line',()=>{
 run("p=newPilot('classic');spawnLocal();enterFlight();world=world.filter(e=>!isHostile(e));p.mission=null;p.bots=0;p.hull=maxHull()*.2;flight.lastHit=-99");
 assert.match(plate().goal,/^Hull 20%, no nanobots\. Repair at /);
 run("add('enemy','Raider',V.add(flight.pos,[0,0,600]),{health:200,maxHealth:200,model:7,r:8})");
 assert.match(plate().goal,/Break off and boost away \(Tab\)$/);
 assert.match(run("{const keyboard=taskInput;taskInput=()=>'touch';const goal=currentTask().goal;taskInput=keyboard;goal}"),/boost away$/);
 run("p.mission={source:'story',index:0,step:allStory()[0].steps.findIndex(s=>s.kind==='escape'),n:0,system:p.system}");
 const timed=JSON.parse(run("JSON.stringify(hullAdvice({goal:'Leave'},.2))"));
 assert.deepEqual(timed,{progress:'Hull 20%, no nanobots'});
});

test('with a failing hull, an order to land names its own port for the repair',()=>{
 run(`p=newPilot('classic');fly('classic',0,5,0);world=world.filter(e=>!isHostile(e));p.bots=0;p.hull=maxHull()*.2;flight.lastHit=-99;manualFlight();focusId=obj().id;
  var foundry=obj(),other=nearest(world.filter(e=>e.kind==='station'&&e!==foundry&&dockingAllowed(e)));other.pos=V.add(flight.pos,[0,0,-300])`);
 const seen=plate(),port=run('DisplayNames.text(foundry.name)');
 assert.equal(seen.verb+' '+seen.object,'Dock at '+port);
 assert.equal(seen.goal,'Hull 20%, no nanobots. Repair at '+port);
 run("pilotCommand('dock')");
 assert.equal(plate().goal,'Hull 20%, no nanobots. Repair at '+port);
});

test('waiting at the evacuation rendezvous shows how many boats are through',()=>{
 run(`p=newPilot('classic');fly('classic',10,8,0);rescuePhase('blockade','net');spawnLocal();updateFlight(.05);
  for(let i=0;i<40&&!obj()?.name.startsWith('Evacuation boat');i++){for(const e of world.filter(isHostile))hurt(e,1e6);updateFlight(.1)}
  flight.pos=obj().pos.slice();flight.vel=[0,0,0];manualFlight();focusId=obj().id;flight.lastHit=-99`);
 run('p.mission.expeditionState.evacuated=[0]');
 const seen=plate();
 assert.match(seen.verb+' '+seen.object,/^Hold position near Evacuation boat rendezvous/);
 assert.equal(seen.progress,'1 of 3 evacuation boats through');
});
