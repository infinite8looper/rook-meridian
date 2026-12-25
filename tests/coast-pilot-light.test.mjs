import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

test('the Azure bearing opens during Shear’s directions and survives Continue without early clearance',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{system:'Tau-23',port:null,chapter:6,
  mission:{source:'story',step:9,index:6,n:0,system:'Tau-23',krellRevision:3}});
 spawnLocal();enterFlight();
 const tick=()=>updateCoastDeparture(expeditionState()),guide=()=>expeditionState().coastGuide;
 const finishCall=()=>{radio.time=0;tick();tick()};
 radio=null;tick();finishCall()`);
 assert.ok(run("radio.flightOrder==='coastTable'&&helmButton().hidden&&obj()===expeditionShip('shear0')"));
 run('finishCall()');
 assert.ok(run("radio.flightOrder==='coastLead'&&obj()===krellPortal()&&target()===obj()&&!helmButton().hidden"));
 run("tapHelm();advanceUntil(()=>flight.speed>60,2);resume();tick()");
 assert.ok(run("radio.flightOrder==='coastLead'&&flight.auto===krellPortal().id&&flight.autoMode==='dock'"));
 run("flight.pos=V.add(krellPortal().pos,[0,0,6999]);tick();tick()");
 assert.equal(run("guide().calls.join()"),'coastLead,callBack,coastAnswer');
 assert.ok(run("finishCall();radio.flightOrder==='callBack'&&!expeditionCrossing(krellPortal())&&flight.auto===krellPortal().id"));
});

test('Shear One’s double flash marks the Azure Coast hole without entering the crossing',()=>{
 const run=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Tau-23',port:null,chapter:6,mission:{source:'story',step:9,index:6,n:0,system:'Tau-23',krellRevision:3}});
 spawnLocal(); enterFlight();
 const s=expeditionState(),hole=krellPortal(),port=laneRoutePort('Cali Base'),approach=V.unit(V.sub(port.pos,hole.pos));
 function draw(e,range,t){
  const cam={eye:V.add(e.pos,V.mul(approach,range))},lights=[],meshes=[];
  drawContact(e,{cam,mesh:(key,factory,pos)=>meshes.push({key,geometry:factory(),pos}),glow:(pos,color,size)=>lights.push({pos,color,size})},cam,t);
  return {lights,meshes};
 }
 const before=JSON.stringify(s),contacts=world.length;
 const approachFlash=draw(hole,7000,0),hold=draw(hole,111,0);
 const lamp=hold.meshes[0].pos,optic=hold.meshes[0].geometry;
 const inPlace=hold.meshes[0].key==='coast-pilot-light'&&optic.p.every(Number.isFinite)&&optic.e.includes(1)
  &&!approachFlash.meshes.length&&[...approachFlash.lights,...hold.lights].every(glow=>dist(lamp,glow.pos)<1e-6);
 const clear=segmentGap(port.pos,hole.pos,lamp)>hole.scale*2.77+3;
 const sight=V.sub(lamp,V.add(hole.pos,V.mul(approach,111))),depth=-V.dot(sight,approach);
 const right=V.dot(sight,V.cross(approach,[0,1,0]))/depth;
 const above=sight[1]/depth;
 const inGlass=right>.2&&right<.5&&above>.08&&above<.25;
 const [first,gap,second,steady]=[0,.2,.41,1].map(t=>draw(hole,111,t).lights[0].size);
 const flashes=first>2*gap&&second>2*gap&&steady>0;
 const unchanged=contacts===world.length&&JSON.stringify(s)===before;
 const others=world.filter(e=>e.kind==='hole'&&e!==hole);
 const localOnly=others.length>0&&others.every(e=>!draw(e,111,0).lights.length);
 s.coastGuide.patrol.cleared=true;s.coastGuide.heard.push('coastLead','coastAnswer','coastTurn','coastClear');updateCoastDeparture(s);
 const cleared=expeditionCrossing(hole)&&draw(hole,111,1).lights.length>0;
 p.mission=null;
 const gone=!draw(hole,111,0).lights.length;
 `);
 for(const check of ['inPlace','clear','inGlass','flashes','unchanged','localOnly','cleared','gone'])
  assert.ok(run(check),check);
});

test('the coast departure joins the surveyed opening without moving the original belt',()=>{
 const run=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Tau-23',port:null,chapter:6,
  mission:{source:'story',step:9,index:6,n:0,system:'Tau-23',krellRevision:3}});
 spawnLocal();enterFlight();
 const port=laneRoutePort('Cali Base'),hole=krellPortal(),b=berthFrame(port);
 const departure={autoMode:'dock',pos:V.add(b.exit,V.mul(b.axis,14*35)),vel:[0,0,-35],speed:35};
 const stone=world.find(e=>e.verdantStone&&dist([18467,-54,-9854],e.pos)<1);
 const bearing=coastBearing(hole,departure);`);
 assert.ok(run('!!stone&&!!bearing'));
 assert.ok(run('segmentGap(departure.pos,hole.pos,stone.pos)<stone.r+60'));
 assert.ok(run('segmentGap(departure.pos,bearing,stone.pos)>stone.r+60'));
 assert.ok(run('dist(autopilotObstacle(hole,departure),bearing)<.01&&departure.orbitalDetour'));
 assert.ok(run(`!coastBearing(port,departure)&&!coastBearing(hole,{...departure,autoMode:'goto'})&&
   !coastBearing(hole,{...departure,pos:V.add(departure.pos,[0,620,0])})&&
   !coastBearing(hole,{...departure,pos:V.add(bearing,V.mul(V.unit(V.sub(b.exit,bearing)),920))})&&
   !coastBearing(hole,{...departure,pos:V.mix(bearing,hole.pos,.2)})`));
 assert.ok(run('p.mission=null;!coastBearing(hole,departure)'));
});
