import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function arrivingPilot(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Leeds',chapter:3,port:null,greyhavenSurvey:1});
 p.mission={source:'story',index:3,step:7,system:'Leeds',departureRevision:2,n:0,greyhavenArrival:{calls:[],heard:[]}};
 spawnLocal();enterFlight();flight.pos=[32883,0,50064];`);
 return run;
}

test('the planetary ring is the one permitted berth from system entry, independently of the radio and trade lanes',()=>{
 const run=arrivingPilot();
 run(`const planet=laneRoutePort('Leeds'),works=laneRoutePort('Stokes Mining Station'),hole=laneRoutePort('hole:Dublin'),gate=laneRoutePort('gate:New London');
 maneuver('goto',works);const canVisit=flight.auto===works.id&&flight.autoMode==='goto';
 maneuver('dock',planet);const early=flight.auto===planet.id&&flight.autoMode==='dock'&&!greyhavenApproach().clearance;
 for(const other of [works,hole,gate])maneuver('dock',other);
 transitStart(hole);stationTransition('dock',works,()=>dockAt(works));
 const held=flight.auto===planet.id&&!transit&&!flight.sequence;
 save();startPilot('classic');const restored=flight.auto===laneRoutePort('Leeds').id&&flight.autoMode==='dock';
 const relay=world.find(e=>e.kind==='lane');maneuver('dock',relay);const laneAccess=flight.auto===relay.id&&flight.autoMode==='dock';
 p.mission=null;maneuver('dock',laneRoutePort('Stokes Mining Station'));const freeAccess=flight.auto===laneRoutePort('Stokes Mining Station').id;`);
 for(const flag of ['canVisit','early','held','restored','laneAccess','freeAccess'])assert.ok(run(flag),flag);
});

test('Kade’s two distance calls use strict chart-center boundaries, independently of the landing order',()=>{
 const run=arrivingPilot();
 run(`const a=greyhavenApproach(),planet=laneRoutePort('Leeds');
 flight.pos=[34883,0,50064];updateGreyhavenArrival();const stillQuiet=!a.calls.includes('outlawNews');
 flight.pos[0]+=.01;updateGreyhavenArrival();const heardNews=a.calls.includes('outlawNews');
 flight.pos=V.add(chartOrigin(planet),[0,5000,0]);updateGreyhavenArrival();const stillFlying=!a.clearance;
 flight.pos[1]-=.01;updateGreyhavenArrival();const heardRing=a.clearance&&a.calls.includes('quietApproach');
 save();startPilot('classic');p.rep['Bounty Hunters Guild']=5;updateGreyhavenArrival();
 const noReplay=p.rep['Bounty Hunters Guild']===5&&greyhavenApproach().calls.filter(k=>k==='quietApproach').length===1;`);
 for(const flag of ['stillQuiet','heardNews','stillFlying','heardRing','noReplay'])assert.ok(run(flag),flag);
});
