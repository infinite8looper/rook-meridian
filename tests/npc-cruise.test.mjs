import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('a Kepler transport retains its own charge and disruptor lockout across saves',()=>{
 const {run}=game();
 run(`arrive('Kepler');
 const gate=laneRoutePort('gate:Colorado');
 const start=V.add(gate.pos,[0,8500,0]);
 flight.pos=V.add(start,[400,0,0]);
 p.asterTraffic={next:18,heartbeat:3};
 const group=17,carrier=()=>world.find(e=>e.asterGroup===group&&!e.dead);
 const transport=createAsterTrader(0,'transport',0,group,false,true,start);
 transport.asterLeg='gate';
 const advance=(n,dt)=>{for(let i=0;i<n;i++)updateLocalWorld(dt)};
 const reload=()=>{save();startPilot('free')};
 advance(16,.125)`);
 assert.equal(run('carrier().cruiseCharge'),2);
 run('reload()');
 assert.equal(run('carrier().cruiseCharge'),2);
 run('advance(23,.125)');
 assert.equal(run('!!carrier().cruise'),false);
 run('advance(1,.125)');
 assert.equal(run('carrier().cruise'),true);
 run(`disruptNpcCruise(carrier());advance(10,.125);reload()`);
 assert.equal(run('carrier().cruiseDisabled'),3.75);
 assert.equal(run('carrier().cruiseCharge'),0);
 run('advance(29,.125);updateLocalWorld(.25)');
 assert.equal(run('carrier().cruiseDisabled'),0);
 assert.equal(run('carrier().cruiseCharge'),.125);
 run('disruptNpcCruise(carrier());advance(79,.125)');
 assert.equal(run('carrier().cruiseCharge'),4.875);
 assert.equal(run('carrier().cruise'),false);
 run('advance(1,.125)');
 assert.equal(run('carrier().cruise'),true);
});

test('a regional escort charges alongside its leader and independently recovers after a hit',()=>{
 const {run}=game();
 run(`world=[];
 const lead=makeEnemy([0,0,100]),escort=makeEnemy([0,0,0]);
 Object.assign(lead,{claimTrain:true,haulGroup:21,yaw:0,pitch:0,roll:0,cruise:false,cruiseCharge:1,vel:[0,0,80]});
 Object.assign(escort,{claimEscort:true,haulGroup:21,escortPlace:1,yaw:0,pitch:0,roll:0});
 const resetSeat=()=>{escort.pos=[0,0,0];escort.vel=[0,0,80]};
 const advance=(n)=>{for(let i=0;i<n;i++){resetSeat();flyClaimEscort(escort,.125);ageNpcCruiseDisruptions(.125)}};
 advance(16)`);
 assert.equal(run('escort.cruiseCharge'),2);
 run('lead.cruiseCharge=0;lead.cruise=true;advance(24)');
 assert.equal(run('escort.cruise'),true);
 run('disruptNpcCruise(escort);advance(79)');
 assert.equal(run('lead.cruise'),true);
 assert.equal(run('escort.cruise'),false);
 assert.equal(run('escort.cruiseCharge'),4.875);
 run('advance(1)');
 assert.equal(run('escort.cruise'),true);
 run(`lead.cruise=false;lead.cruiseCharge=0;
 escort.pos=mountToWorld([-137,40,-177],lead.pos,V.basis(lead.yaw,lead.pitch,lead.roll),1);
 flyClaimEscort(escort,.125)`);
 assert.equal(run('escort.cruise'),false);
 assert.equal(run('escort.cruiseCharge'),0);
});

test('moored Walker traffic ages a disruptor once per traffic step',()=>{
 const {run}=game();
 run(`world=[];p.claimTraffic={};const waiting=makeEnemy([0,0,100]);
 disruptNpcCruise(waiting);advanceDockedClaimTraffic(.125)`);
 assert.equal(run('waiting.cruiseDisabled'),4.875);
});

test('civilian Go To evaluates 1,750 metres of clearance once per new destination',()=>{
 const {run}=game();
 run(`world=[];flight.pos=[6000,0,0];
 const near=add('station','Near',[0,0,1880],{r:40}),far=add('station','Far',[0,0,1881],{r:40});
 const merchant=add('traffic','Trader',[0,0,0],{yaw:0,model:0,vel:[0,0,0]});
 merchant.routeDestination=near.id;updateNpcRoute(merchant,.125);
 merchant.pos=[0,0,-250];updateNpcRoute(merchant,.125)`);
 assert.equal(run('merchant.cruiseCharge'),0);
 run('merchant.pos=[0,0,0];merchant.routeDestination=far.id;updateNpcRoute(merchant,.125)');
 assert.equal(run('merchant.cruiseCharge'),.125);
 run('merchant.pos=[0,0,450];updateNpcRoute(merchant,.125)');
 assert.equal(run('merchant.cruiseCharge'),.25);
});
