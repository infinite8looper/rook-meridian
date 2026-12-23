import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the Amber Rest holding point keeps a waiting pilot clear of the returning patrol',()=>{
 const {run}=game({startFree:false});
 run(`mountViewer=renderPortVista=()=>{};Math.random=seeded('Press berth');
  p=newPilot('classic');p.chapter=9;p.brassSpireSurvey=p.veilSurvey=p.forgeSurvey=1;
  p.system='Frankfurt';p.port=null;
  p.mission={source:'story',index:9,step:8,n:0,system:p.system,kesselRevision:2};
  spawnLocal();enterFlight();
  const s=expeditionState(),dock=laneRoutePort('Bruchsal Base'),b=berthFrame(dock);
  const ordinary=dist(navigationPoint(dock),b.exit);
  s.phase='berth';Object.assign(s.amberDefense,{engaged:true,broken:true,reinforced:true});
  // Press Five's inbound arc crossed the old holding point at 91 s.
  const q=kesselActor('press4','Print shop interceptor 5',25,[-57,46,-43272],445,{amberWing:'press',passSlot:4,gunIndex:9});
  Object.assign(q,{vel:[-180,-33,18],yaw:-1.4});
  Object.assign(flight,newFlight(),{pos:navigationPoint(dock).slice(),vel:[0,0,0],throttle:0});
  expeditionShip('otto').pos=V.add(flight.pos,[0,0,-150]);
  queueNpcBerth(q,dock,true);q.npcPort.holdDocked=true;
  focusId=dock.id;keyFlight('F3',{});
  const before=pilotBerthQueue()?.ahead,impact=resolveHullImpact;
  let hits=0,gap=Infinity;
  resolveHullImpact=(...args)=>{hits++;return impact(...args)};
  for(let i=0;mode==='flight'&&i<300;i++){
   updateFlight(1/20);
   gap=Math.min(gap,dist(flight.pos,q.pos));
  }`);
 assert.equal(run('ordinary'),0);
 assert.equal(run('before'),1);
 assert.equal(run('hits'),0);
 assert.ok(run('gap>50&&q.docked'));
 assert.ok(run("mode==='approach'&&flight.sequence.port===dock"));
});

test('all five interceptors can pursue the same contact and recover through one pressure door',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');p.chapter=9;p.brassSpireSurvey=p.veilSurvey=p.forgeSurvey=1;
  p.system='Frankfurt';p.port=null;
  p.mission={source:'story',index:9,step:8,n:0,system:p.system,kesselRevision:2};
  spawnLocal();enterFlight();
  const s=expeditionState(),dock=laneRoutePort('Bruchsal Base'),dt=1/20;
  s.phase='attack';Object.assign(s.amberDefense,{engaged:true,broken:true});buildAmberDefense(s);
  const wing=expeditionShips().filter(e=>e.amberWing==='press');
  const contact=expeditionShip('assault0');
  contact.pos=V.add(dock.pos,[2200,150,400]);
  world=world.filter(e=>!e.expeditionFoe||e===contact);
  let gap=Infinity,passes=0,queued=0;
  function stepWing(){
   for(const e of wing)if(!moveAmberShip(e,s,dt)){flyPressPass(e,contact.pos,dt);passes++}
   queued=Math.max(queued,wing.filter(e=>e.npcPort?.phase==='queue').length);
   for(let i=0;i<wing.length;i++)for(const b of wing.slice(i+1)){
    const a=wing[i];if(!a.docked&&!b.docked)gap=Math.min(gap,dist(a.pos,b.pos));
   }
  }
  for(let i=0;i<700;i++)stepWing();
  s.phase='berth';
  for(let i=0;i<1900&&!wing.every(e=>e.docked);i++)stepWing();`);
 assert.ok(run('wing.length===5&&passes>0&&queued===4'));
 assert.ok(run('gap>30'),String(run('gap')));
 assert.ok(run('wing.every(e=>e.docked)&&new Set(s.amberDefense.landed).size===5'));
});

test('Continue preserves the breakaway point of an interceptor already in its turn',()=>{
 const {run}=game({startFree:false});
 run(`mountViewer=renderPortVista=()=>{};
  p=newPilot('classic');p.chapter=9;p.brassSpireSurvey=p.veilSurvey=p.forgeSurvey=1;
  p.system='Frankfurt';p.port=null;
  p.mission={source:'story',index:9,step:8,n:0,system:p.system,kesselRevision:2};
  spawnLocal();enterFlight();
  const s=expeditionState();s.phase='attack';s.amberDefense.engaged=true;buildAmberDefense(s);
  const pilot=expeditionShip('press0');
  flyPressPass(pilot,V.add(pilot.pos,[-70,0,0]),.05);
  const turn=pilot.pass.slice();save();startPilot('classic');`);
 assert.ok(run("dist(expeditionShip('press0').pass,turn)<.001"));
});
