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
 assert.match(run("swapPilotKey('KeyJ','KeyN');gunChargeReadout(flight,simTime).text"),/RELEASE N/);
 run("keys.delete('KeyJ');advance(1);keys.add('KeyJ');advance(20)");
 assert.ok(run('bolts.length>0'));
});

test('a short projectile lead follows an observed turn while beam aim remains instantaneous',()=>{
 const run=track();
 run(`
  p.mission=null;
  const v=100,omega=2,position=[0,0,200],origin=[0,0,0];
  bogey.pos=position;bogey.vel=[v,0,0];
  const linear=intercept(bogey,600,origin);
  const checkTurn=hz=>{
   const a=omega/hz;
   observeFighterTurn(bogey,[v*Math.cos(a),0,-v*Math.sin(a)],1/hz);
   const lead=aimSolution(bogey,600,origin,false);
   const angle=omega*dist(lead,origin)/600;
   const arc=V.add(position,[v*Math.sin(angle)/omega,0,v*(1-Math.cos(angle))/omega]);
   return dist(lead,arc)<.2&&dist(linear,arc)>8;
  };
 `);
 assert.ok(run('[20,30,60,120].every(checkTurn)'));
 assert.ok(run('aimSolution(bogey,600,origin,true)===bogey.pos'));
 assert.ok(run('dist(aimSolution(bogey,200,origin,false),intercept(bogey,200,origin))<1e-6'));
 assert.ok(run('bogey.vel=bogey.vel.slice();dist(aimSolution(bogey,600,origin,false),linear)<1e-6'));
});

test('a new hostile mark after a kill holds the charged bank until the pilot re-engages Track',()=>{
 const run=track();
 run(`advance(5);bogey.dead=true;
 const next=makeEnemy([0,0,180]);focusId=next.id;advance(90)`);
 assert.ok(run('!bolts.length&&flight.energy===100&&flight.auto==null'));
 assert.equal(run('gunChargeReadout(flight,simTime).text'),'[1] · TRACK TARGET');
 assert.equal(run("swapPilotKey('F2','KeyO');gunChargeReadout(flight,simTime).text"),'[O] · TRACK TARGET');
 run("keyFlight('F2',{});advance(70)");
 assert.ok(run("flight.auto===next.id&&bolts.length>0&&!flight.gunWait"));
});
