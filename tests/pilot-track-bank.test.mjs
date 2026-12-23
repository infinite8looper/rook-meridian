import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function track(){
 const run=game();
 run(`world=[];hazardZones=[];flight.pos=[0,0,0];flight.vel=[0,0,0];flight.throttle=0;
 flight.direction=V.basis();flight.yaw=flight.pitch=flight.roll=flight.controlBank=0;
 const bogey=makeEnemy([0,0,230]);bogey.vel=[91,0,0];focusId=bogey.id;
 flight.consolePage='Combat';updateLocalWorld=()=>{};updateEnvironment(0);
 renderer.cam=null;mouse.inside=true;mouse.x=-.6;mouse.y=0;
 const advance=n=>{for(let i=0;i<n;i++){simTime+=1/120;updateFlight(1/120)}};
 consoleCommand('track');keys.add('KeyJ');
 const sight=()=>aimAt(fireFrame(),gun(),flight.pos);`);
 return run;
}
test('J leads the tracked fighter, waits for the barrel and fires from the actual muzzle',()=>{
 const run=track();
 assert.ok(run('keyboardTrackSight()===bogey&&sight().assist&&sight().hit[0]>22'));
 run('advance(1)');
 assert.ok(run('!bolts.length'));
 assert.equal(run('gunChargeReadout(flight,simTime).text'),'ALIGNING GUNS');
 run('advance(70)');
 assert.ok(run('bolts.length&&bolts[0].vel[0]>45'));
 assert.ok(run('!flight.gunWait'));
});
test('an aft pass and a tracked target beyond gun range do not drain the bank',()=>{
 const run=track();
 run('bogey.pos=[0,0,-210];advance(5)');
 assert.ok(run('sight().blind&&!bolts.length'));
 assert.equal(run('gunChargeReadout(flight,simTime).text'),'ALIGNING GUNS');
 run('bogey.pos=[0,0,1100];advance(90)');
 assert.ok(run('sight().blind&&!bolts.length&&flight.energy===100'));
 assert.equal(run('gunChargeReadout(flight,simTime).text'),'OUT OF RANGE');
 assert.equal(run("keys.delete('KeyJ');gunChargeReadout(flight,simTime)"),null);
 assert.equal(run("keys.add('KeyJ');focusId=null;gunChargeReadout(flight,simTime)"),null);
});
test('manual aim, the rear view, changing marks and disabling assist override the tracking sight',()=>{
 const run=track();
 assert.ok(run('mouse.fire=true;!keyboardTrackSight()&&sight().hit[0]<0'));
 assert.ok(run("mouse.fire=false;keys.add('KeyV');!keyboardTrackSight()"));
 assert.ok(run("keys.delete('KeyV');touchShot={x:-.4,y:0};!keyboardTrackSight()&&sight().hit[0]<0"));
 assert.ok(run('touchShot=null;prefs.assist=false;!keyboardTrackSight()&&sight().hit[0]<0'));
 assert.ok(run("prefs.assist=true;keys.delete('KeyJ');!keyboardTrackSight()"));
 assert.ok(run("keys.add('KeyJ');focusId=makeEnemy([0,0,100]).id;!keyboardTrackSight()"));
});
test('destroying a fixed battery clears its Go To order without chasing the next mark',()=>{
 const run=track();
 run(`keys.clear();flight.auto=bogey.id;flight.autoMode='goto';bogey.dead=true;
 focusId=makeEnemy([0,0,420]).id;advance(2)`);
 assert.ok(run('flight.auto==null&&flight.autoMode==null&&target()'));
});
test('a held tracked burst cannot transfer to an escort and releasing J restores manual fire',()=>{
 const run=track();
 run(`advance(5);bogey.dead=true;focusId=null;advance(3);
 const ally=add('escort','Convoy',[0,0,100],{vel:[0,0,0],r:5});
 focusId=ally.id;advance(70)`);
 assert.ok(run('!bolts.length&&flight.energy===100'));
 assert.match(run('gunChargeReadout(flight,simTime).text'),/RELEASE J/);
 run("keys.delete('KeyJ');advance(1);keys.add('KeyJ');advance(20)");
 assert.ok(run('bolts.length>0'));
});
