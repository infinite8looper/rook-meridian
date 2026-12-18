import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function convoy(){
 const {run,context,updateFlightHud}=game({spoken:[]});
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 p=newPilot('classic');
 Object.assign(p,{chapter:13,pardonGranted:true,system:'Bering',port:'Bering I',credits:103101});
 p.rep.Unioners=-66.08;
 spawnLocal();mode='station';
 let offer;for(boardSeed=0;!offer&&boardSeed<500;boardSeed++)offer=jobs().find(j=>j.steps[0]?.kind==='escortRun'&&j.steps[0].variant===2);
 startMission('job',0,offer);finishApproach();
 const state=()=>p.mission?.escortRun,lead=escortHauler,tail=escortTender;
 const card=()=>{refreshOrders();return $('#objectivebox').innerHTML};
 const action=()=>{refreshOrders();const b=$('#pump-helm');return b.hidden?null:b.dataset.action};
 const press=()=>{const a=action();if(a)doAction(a)};
 const resume=()=>{save();startPilot('classic')};
 const frames=(until,n)=>{for(let i=0;i<n&&!until();i++)updateFlight(1/30)};
 `);
 return run;
}

test('Convoy watch synchronizes cruise and restores formation and a chosen attacker independently',()=>{
 const run=convoy();
 assert.equal(run("dockingAllowed(escortBerth(step().destination))"),false);
 assert.match(run('card()'),/Crimson Rest Station/);
 assert.match(run('action()'),/muster.*F4$/);
 run(`const stale=action();press();frames(()=>flight.cruise&&lead().cruise,450);
  const savedSpeed=V.len(flight.vel);resume()`);
 assert.ok(run("flight.cruise&&lead().cruise&&getE(flight.auto)===lead()&&V.len(flight.vel)===savedSpeed"));
 run(`let maxGap=0;frames(()=>{
  maxGap=Math.max(maxGap,dist(lead().pos,flight.pos));return state().phase==='ambush'
 },1200)`);
 assert.ok(run('maxGap<300'));
 assert.match(run('action()'),/ambush.*manual$/);
 run('press();doAction(stale)');
 assert.ok(run('!flight.auto'));
 assert.match(run('action()'),/select$/);
 run('press();const raider=target().escortRaider;resume()');
 assert.ok(run('raider!=null&&target().escortRaider===raider&&!flight.auto'));
 assert.match(run("assignmentText()"),/Fire on Rill/);
 run("flight.pos=V.add(lead().pos,[4100,0,0]);monitorBoardEscort(9)");
 assert.match(run('card()'),/3.6 km.*26 s/);
 run("press();press()");
 assert.ok(run("getE(flight.auto)===lead()&&flight.autoMode==='formation'"));
});

test('a returning escort can cover a denied port, change lead and collect the fee once',()=>{
 const run=convoy();
 run(`const before=p.credits,fee=currentDef().reward;
  state().phase='approach';lead().npcPort={phase:'docked'};
  focusId=null;flight.pos=V.add(lead().pos,[3150,0,0]);`);
 assert.match(run('card()'),/Outside cover.*2.5 km/);
 run('press()');
 assert.match(run('action()'),/F2$/);
 run("press();resume()");
 assert.ok(run("getE(flight.auto)===lead()&&flight.autoMode==='goto'"));
 run("lead().docked=true;moveBoardEscort(lead(),.03);resume()");
 assert.ok(run('p.credits===before&&obj()===tail()&&target()===tail()&&getE(flight.auto)===tail()'));
 run("flight.pos=V.add(tail().pos,[2400,0,0]);tail().docked=true;moveBoardEscort(lead(),.03);resume()");
 assert.ok(run("!p.port&&!p.mission&&p.credits===before+fee&&p.contracts===1"));
});

test('seal checkpoint offers selection, approach and scan only at matching ranges',()=>{
 const run=convoy();
 run("step().inspection=true;state().phase='inspection';add('beacon','Freight seal checkpoint',V.add(lead().pos,[-130,0,0]),{mission:true,escortCheckpoint:true});flight.pos=V.add(lead().pos,[790,0,0]);focusId=null");
 assert.match(run('action()'),/select$/);
 run('press()');
 assert.match(run('action()'),/F2$/);
 run("const old=action();flight.pos=V.add(lead().pos,[700,0,0])");
 assert.match(run('action()'),/F2$/);
 run("flight.pos=V.add(lead().pos,[650,0,0]);doAction(old)");
 assert.ok(run('!flight.auto'));
 assert.match(run('action()'),/KeyO$/);
 run("press()");
 assert.ok(run("state().inspected&&state().phase==='regroup'"));
});

test('the second ship fits behind the pilot in the lane and brakes when the drive fails',()=>{
 const run=convoy();
 run(`const entry=world.find(e=>e.kind==='lane'&&getE(e.mate));
  const axis=V.unit(V.sub(getE(entry.mate).pos,entry.pos));
  lead().pos=entry.pos.slice();tail().pos=V.add(entry.pos,[105,20,-105]);
  flight.pos=V.add(entry.pos,V.mul(axis,-54));maneuver('formation',lead());
  state().phase='outbound';startNpcLane(lead(),entry);
  const advance=()=>{updateFormationLane(1/30);moveBoardEscort(lead(),1/30);moveEscortTender(tail(),1/30)};
  for(let i=0;i<36;i++)advance();`);
 assert.ok(run("!!transit&&dist(tail().pos,V.add(lead().pos,V.mul(axis,-140)))<.01&&dist(tail().pos,flight.pos)>80"));
 run("const behind=tail().pos.slice();resume()");
 assert.ok(run('!!transit&&dist(behind,tail().pos)<.01'));
 run("for(let i=0;i<2000&&state().phase==='outbound';i++)advance()");
 assert.ok(run("state().phase==='ambush'&&!transit&&!lead().npcLane"));
 assert.ok(run("V.len(tail().vel)<150&&V.len(lead().vel)<100&&dist(tail().pos,flight.pos)>35"));
});
