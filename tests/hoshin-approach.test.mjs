import test from 'node:test';
import assert from 'node:assert/strict';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function approach(gate=false){
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{system:'New Tokyo',chapter:7,rank:14,port:null,
  metHasumi:true,yardCourse:true,yardCalled:true,yardRoute:['Kyushu','New Tokyo'],yardLaneLegs:{}});
 const arrival={e:{kind:'gate'},previous:'Kyushu',axis:[1,0,0]};
 spawnLocal(false,arrival);enterFlight();
 flight.pos=[63757,633,5319];plotHoshinLanes(${gate?'arrival':'null'});
 const selectLeg=()=>{focusId=objectiveId=yardApproachLane().id};
 const join=()=>{
  const e=yardApproachLane(),exit=yardLaneExit(e);
  const axis=V.unit(V.sub(exit.pos,e.pos));
  flight.pos=V.sub(e.pos,V.mul(axis,18));flight.vel=V.mul(axis,40);
  transitStart(e);
 };
 const ahead=()=>transit&&obj()!==transit.e&&dist(obj().pos,transit.to)<.1&&V.dot(transit.axis,V.sub(obj().pos,flight.pos))>0;
 selectLeg();`);
 return run;
}
test('a mid-line Hoshin rendezvous uses a single ride toward Slate, including old reversals on Continue',()=>{
 const run=approach();
 assert.ok(run("p.yardHoshinRoute.length===1&&yardApproachLane().gridIndex===3&&yardLaneExit(yardApproachLane()).gridIndex===0"));
 run(`const line=yardApproachLane().laneRoute;
 p.yardHoshinRoute=[[line,4],[line,7]];selectLeg();save();startPilot('classic')`);
 assert.ok(run("p.yardHoshinRoute.length===1&&obj()===yardApproachLane()&&obj().gridIndex===3&&target()===obj()"));
 run('join();updateTransit(1.8)');
 assert.ok(run("ahead()&&target()===obj()&&pilotSightName(target())==='Lane exit · Relay 1'"));
 run("startPilot('classic')");
 assert.ok(run('ahead()&&target()===obj()&&transit.age===1.8'));
 run('updateTransit(transit.duration)');
 assert.ok(run("!transit&&!yardApproachLane()&&target()===invitedPort()&&slateHelmControl().label==='Dock at Slate Landing'"));
});
test('each of the three standard inbound lanes marks its exit until release',()=>{
 const run=approach(true);
 for(let i=0;i<3;i++){
  assert.ok(run('obj()===yardApproachLane()&&target()===obj()'));
  run("join();updateTransit(2);save();startPilot('classic')");
  assert.ok(run('ahead()&&target()===obj()'));
  run('updateTransit(transit.duration)');
 }
 assert.ok(run('!yardApproachLane()&&target()===invitedPort()'));
});
test('a manual sight survives Continue, interruption and arrival',()=>{
 for(const exit of ['manualFlight()','releaseDisruptedLane()','updateTransit(transit.duration)']){
  const run=approach();
  run(`join();focusId=laneRoutePort('Narita Outpost').id;save();startPilot('classic')`);
  assert.ok(run("ahead()&&target()===laneRoutePort('Narita Outpost')"));
  run(exit);
  assert.ok(run("!transit&&obj()===(yardApproachLane()||invitedPort())&&target()===laneRoutePort('Narita Outpost')"),exit);
 }
});
test('a local course retains control of the opposite bore at the same entrance',()=>{
 const run=approach();
 assert.ok(run(`const entry=yardApproachLane(),last=entry.gridRings.at(-1);
 flight.pos=V.add(entry.pos,[0,80,0]);plotLocalCourse(laneRoutePort('gate:Honshu'));
 plottedLaneExit(entry).id===last&&yardLaneExit(entry).id!==last`));
 run('flight.pos=getE(last).pos.slice();exitYardApproach(entry,getE(last))');
 assert.ok(run("flight.localCourse.nextLane===entry.id&&yardApproachLane().id===last&&yardLaneExit(yardApproachLane()).gridIndex===0"));
});

test('Slate Landing clears the fitted nose and stern all the way to the stop',()=>{
 const run=approach();
 run(`const slate=laneRoutePort('Shinagawa Station'),frame=berthFrame(slate);
 const lock=frame.mesh();
 function contact(inbound){
  const direction=inbound?[V.mul(frame.basis[0],-1),frame.basis[1],V.mul(frame.axis,-1)]:frame.basis;
  const craft={...flight,pos:frame.inside,direction,yaw:Math.atan2(direction[2][0],direction[2][2]),pitch:0,roll:0};
  const sweep=fittedPilotSweep(frame.mouth,frame.inside,craft);
  return berthBodyContact(slate,sweep.mesh)||sweep.mesh(lock,frame.mouth,frame.basis,1);
 }`);
 assert.ok(run("frame.key==='slate-gallery'&&lock.surfaceAtlas==='art/slate-lock.webp'&&lock.uv.length*3===lock.p.length*2"));
 assert.ok(run('lock.uv.every(Number.isFinite)&&lock.uv.some(u=>u>.98)&&Landmarks.slateDogCenters.length===8'));
 assert.equal(run('contact(true)'),null);
 assert.equal(run('contact(false)'),null);
});
