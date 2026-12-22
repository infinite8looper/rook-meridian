import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function strikePilot(variant){
 const {run,context,updateFlightHud}=game({spoken:[]});
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 const home=world.find(e=>e.kind==='station');p.port=home.name;mode='station';p.credits=70000;
 let offer;for(boardSeed=0;!offer&&boardSeed<900;boardSeed++)offer=jobs().find(j=>j.kind==='Installation strike'&&j.steps[0].variant===${variant});
 startMission('job',0,offer);finishApproach();
 const state=()=>p.mission?.strike,near=(e,d=100)=>{flight.pos=V.add(e.pos,[0,0,-d]);focusId=e.id};
 const card=()=>{refreshOrders();return $('#objectivebox').innerHTML};
 const action=()=>{refreshOrders();const b=$('#pump-helm');return b.hidden?null:b.dataset.action};
 const press=()=>{const a=action();if(a)doAction(a)};
 const resume=()=>{save();startPilot('free')};
 const atSite=()=>{near(obj());press();near(obj(),1450);updateStrike(.05)};
 const destroy=role=>hurt(strikeActor(role),10000,10000,'laser');
 const clearBatteries=()=>{destroy('west');destroy('east')};
 const clearPatrol=()=>{destroy('lead');destroy('wing')};`);
 return run;
}

test('Orders follows the plotted route, scans only within 550 m and retires stale buttons',()=>{
 const run=strikePilot(0);
 assert.match(run('action()'),/course$/);
 run('const plot=action();press();doAction(plot)');
 assert.ok(run('flight.localCourse?.destination===obj().id&&!action()'));
 run('manualFlight(false);near(obj(),551)');
 assert.match(run('action()'),/F2$/);
 run('near(obj(),549);const scan=action();near(obj(),551);doAction(scan)');
 assert.equal(run('state().phase'),'bearing');
 run('near(obj());focusId=null;press()');
 assert.match(run('action()'),/KeyO$/);
 run('press();doAction(scan)');
 assert.equal(run('state().phase'),'approach');
 assert.match(run('assignmentText()'),/Keel pumping station/);
 run('near(obj(),1450);updateStrike(.05);focusId=strikeActor("east").id;resume()');
 assert.ok(run("target()===strikeActor('east')"));
 assert.match(run('action()'),/F2\//);
 assert.match(run('card()'),/East battery/);
 assert.doesNotMatch(run('assignmentText()'),/listening buoy/);
 assert.ok(run("!__spoken.at(-1)?.line.includes('Flight log restored')"));
 run("destroy('lead')");
 assert.ok(run("target()===strikeActor('east')"));
 run('flight.pos=V.add(state().sites[1],[7600,0,0]);updateStrike(7)');
 assert.match(run('card()'),/Return.*23 s/);
});

test('the shift launch reports real cover time and keeps formation through a save',()=>{
 const run=strikePilot(0);
 run("atSite();clearBatteries();near(strikeActor('support'),701)");
 assert.match(run('action()'),/F2$/);
 run("near(strikeActor('support'),699);const hailLaunch=action();press();doAction(hailLaunch)");
 assert.ok(run("state().cleared&&target()===strikeActor('lead')"));
 assert.match(run('card()'),/defending fighters.*0\/2/);
 run("destroy('lead')");
 assert.match(run('card()'),/1\/2/);
 run("destroy('wing');near(strikeActor('support'));press();updateStrike(4);resume()");
 assert.ok(run("flight.autoMode==='formation'&&getE(flight.auto)===strikeActor('support')&&!action()"));
 assert.match(run('card()'),/6 s until clear/);
 run("updateStrike(6);near(strikeActor('support'));updateStrike(3.2)");
 assert.match(run('card()'),/900 m.*3\/12 s/);
 run("near(strikeActor('support'),1250);updateStrike(2)");
 assert.match(run('card()'),/3\/12 s/);
 run("for(let i=0;i<10;i++){near(strikeActor('support'));updateStrike(1)}");
 assert.match(run('card()'),/1.3 km.*8 s/);
 run("near(strikeActor('support'));updateStrike(8.1)");
 assert.ok(run('!p.mission&&p.contracts===1'));
});

test('the torpedo run waits for the pilot to designate the depot',()=>{
 const run=strikePilot(1);
 run("atSite();clearBatteries();near(strikeActor('core'),551)");
 assert.match(run('action()'),/F2$/);
 run("near(strikeActor('core'),550);press();clearPatrol()");
 assert.ok(run('state().cleared&&!action()'));
 assert.match(run('card()'),/Kiln.*torpedo/);
});

test('the archive, loose recorder and return dock replace one another even under fire',()=>{
 const run=strikePilot(2);
 run("atSite();clearBatteries();near(strikeActor('core'));press();resume()");
 assert.ok(run("state().released&&obj()===strikeActor('book')"));
 run("near(obj(),30);p.cargo={grain:holdSize()}");
 assert.match(run('card()'),/Free one unit/);
 assert.equal(run('action()'),null);
 run("p.cargo={}");
 assert.match(run('action()'),/KeyB$/);
 run('press();clearPatrol();updateStrike(.1)');
 assert.ok(run("state().book&&step().kind==='dock'"));
 assert.match(run('action()'),/course$/);
 run("near(obj());press()");
 assert.ok(run("flight.sequence?.port===obj()&&flight.sequence.kind==='dock'"));
 run("finishApproach()");
 assert.match(run('assignmentText()'),/Dispatch.*signed receipt/);
});

test('Orders can face either fixed gun without stealing the selection or repeating a stale turn',()=>{
 const run=strikePilot(1);
 run(`atSite();const east=strikeActor('east'),west=strikeActor('west');
  flight.direction=V.basis();near(east,-570);manualFlight(false);const turn=action()`);
 assert.match(run('turn'),/F2\//);
 run('focusId=west.id;doAction(turn)');
 assert.ok(run('!flight.auto&&target()===west'));
 run('focusId=east.id;press()');
 assert.ok(run('flight.auto===east.id&&!action()'));
 run('manualFlight(false);near(east,570);doAction(turn)');
 assert.ok(run('!action()&&!flight.auto'));
 run("destroy('west');near(east,-570);press()");
 assert.ok(run("flight.auto===east.id&&!action()"));
});
