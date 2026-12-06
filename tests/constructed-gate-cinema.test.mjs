import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const scene=`
 p.slot='free';arrive('New Berlin');
 function port(){return world.find(e=>e.kind==='gate'&&e.destination==='Frankfurt')}
 function place(z){
  const e=port();flight.pos=builtGatePoint(e,[1.54,1.79,z]);
  flight.yaw=e.yaw;flight.pitch=e.pitch||0;flight.roll=e.roll||0;flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
  flight.vel=[0,0,0];flight.speed=flight.throttle=0;flight.view=prefs.pilotView='chase';
 }
 function until(fn){for(let i=0;i<10000&&!fn();i++)updateFlight(.025);if(!fn())throw Error('phase did not occur')}
 function appearance(){return JSON.stringify(builtGateCinemaState())}
`;

test('letterbox interpolates aspect over a third of a second at each viewport size',()=>{
 const {run}=game();
 assert.deepEqual(Array.from(run('[0,.5,1].map(a=>gateCinemaBar(480,360,a))')),[0,29,50]);
 assert.equal(run('gateCinemaBar(1920,1080,1)'),21);
 assert.equal(run('gateCinemaBar(844,390,1)'),0);
 assert.equal(run('gateCinemaBar(390,844,1)'),118);
});

test('granted chase approach types a localized caption, cancels, and restores its exact progress',()=>{
 const {run}=game();run(scene);
 run("place(-1500);maneuver('goto',port());updateFlight(.025)");
 assert.equal(run('builtGateCinemaState()'),null);
 run("maneuver('dock',port());until(()=>flight.builtApproach?.captionAge>=.18)");
 assert.equal(run('builtGateCinemaState().hideHud'),false);
 assert.equal(run('builtGateCinemaState().text'),'FOR');
 run('until(()=>flight.builtApproach?.captionAge>=.45)');
 assert.equal(run('builtGateCinemaState().hideHud'),true);
 const expected=run('appearance()');run("save();startPilot('free')");
 assert.equal(run('appearance()'),expected);
 run("flight.view='cockpit'");assert.equal(run('builtGateCinemaState()'),null);
 run("flight.view='chase';manualFlight()");assert.equal(run('builtGateCinemaState()'),null);
});

test('saved admission, first tunnel frames, white and release retain their proper caption and bars',()=>{
 const {run}=game();run(scene);
 run("place(-1500);maneuver('dock',port());until(()=>transit?.passagePhase==='launch');");
 for(const [phase,at] of [['launch',.8],['out',.15],['out',.9],['in',.025],['in',4.8]]){
  run('until(()=>transit?.passagePhase==='+JSON.stringify(phase)+'&&transit.age>='+at+')');
  const screen=JSON.parse(run('appearance()'));assert.ok(screen.hideHud);
  if(phase==='launch'||phase==='out'&&at<.5)assert.equal(screen.text,'FORGE VALE JUMP GATE, EISENMARK SYSTEM.');
  else assert.equal(screen.text,'');
  if(at===4.8)assert.ok(screen.border>0&&screen.border<1);
  else assert.equal(screen.border,1);
  run("save();startPilot('free')");assert.deepEqual(JSON.parse(run('appearance()')),screen);
 }
 run('until(()=>!transit)');assert.equal(run('builtGateCinemaState()'),null);
});

test('previous passage saves without caption age remain playable through a direct admission',()=>{
 const {run}=game();run(scene);run("place(-310);interact(port());updateFlight(.1);save();delete p.loc.gatePassage.captionLead;transit=null;restoreSolarPassage()");
 assert.ok(run("transit.passagePhase==='launch'&&builtGateCinemaState().hideHud"));
 assert.equal(run('builtGateCinemaState().text'),'F');
 run('until(()=>!transit)');assert.equal(run('p.system'),'Frankfurt');
});
