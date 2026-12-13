import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('drifting ice reports the same velocity that moves the visible fragment',()=>{
 const {run}=game();
 run(`arrive('Cortez');
 flight.pos=liveMining.find(f=>f.field==='Longnight Bank').pos.slice();
 updateFrontierMining(0);
 const piece=flight.miningDrift.pieces.find(q=>q.entity&&dist(q.pos,flight.pos)<145);
 const from=piece.pos.slice();updateFrontierMining(.1);`);
 assert.ok(run("!piece.entity.dead&&V.len(piece.entity.vel)>0&&dist(piece.entity.pos,V.add(from,V.mul(piece.entity.vel,.1)))<1e-6"));
});
test('drifting ice can clear or enter the fitted hull path before arrival',()=>{
 const {run}=game();
 run(`world=[];flight.pos=[0,0,0];flight.vel=[0,0,100];flight.speed=100;
 const goal=add('beacon','Pass',[0,0,9000],{r:1});
 const chip=add('rock','Ice',[0,0,140],{r:1,scale:1,vel:[15,0,0],miningDrifter:'Longnight Bank'});
 const check=()=>autopilotObstacle(goal,flight)`);
 assert.equal(run('check()'),null);
 assert.ok(run("chip.pos[0]=-21;check()&&flight.miningDetour"));
 assert.ok(run("chip.vel=[0,0,0];chip.pos[0]=fittedPilotSweep(flight.pos,flight.pos).radius+.75;check()"));
 assert.ok(run("chip.pos[0]=24;!check()&&!flight.miningDetour"));
 assert.ok(run("delete chip.miningDrifter;chip.miningCell='ice';check()&&flight.miningDetour"));
 assert.ok(run("const fixed=add('rock','Boulder',[0,0,60],{r:12});check()&&!flight.miningDetour"));
});
test('the drive banks its charge on a distant mining detour without thrusting through it',()=>{
 const {run}=game();
 run(`world=[];flight.pos=[0,0,0];flight.direction=V.basis();flight.vel=[0,0,150];flight.speed=150;
 flight.yaw=flight.pitch=flight.roll=0;
 const goal=add('beacon','Pass',[0,0,9000],{r:1});
 const rock=add('rock','Shelf',[0,0,480],{r:35,scale:35,miningCell:'ice'});
 maneuver('goto',goal);flight.cruise=true;updateFlight(1/60)`);
 assert.ok(run("flight.auto===goal.id&&!flight.cruise&&holdingCruiseCharge(flight)&&flightDriveStatus().includes('HELD')"));
 assert.ok(run("autopilotDriveSpeed(565,false,true)<=ship().speed*1.55"));
 assert.ok(run("rock.dead=true;updateFlight(1/60);!holdingCruiseCharge(flight)&&!flight.cruise&&flight.charge<miningChargeReserve"));
 assert.ok(run("for(let i=0;i<43;i++)updateFlight(1/60);flight.cruise"));
 run("flight.trafficHold=99;autopilotDriveSpeed(0,false,true)");
 assert.ok(run("!flight.cruise&&!flight.charge"));
 run("flight.trafficHold=null;flight.charge=1;p.cruiseDisabled=2;autopilotDriveSpeed(170,false,true)");
 assert.ok(run("!flight.cruise&&!flight.charge"));
});
