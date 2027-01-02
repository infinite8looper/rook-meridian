import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('a shield count still waiting for the channel is dropped once the shield is down',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,mission:{
  source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1,lairChart:1}});
  spawnLocal();enterFlight();const s=lairState();s.plasmaWatch.foldAt=1;cellPhase('approach');buildLairFlight();
  s.phase='feeds';p.mission.expeditionCalls=['two','one'];
  for(const e of lairFoes('feed'))e.dead=true;world=world.filter(e=>!e.dead);updateLairFlight(.02)`);
 assert.equal(run('s.phase'),'climb');
 assert.deepEqual([...run('p.mission.expeditionCalls')],['vent']);
});

test('Amber Rest asks for help before the pilot is close enough to see the attackers',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');p.chapter=9;p.brassSpireSurvey=p.veilSurvey=p.forgeSurvey=1;p.system='Frankfurt';p.port=null;
  p.mission={source:'story',index:9,step:8,n:0,system:p.system,kesselRevision:2};spawnLocal();enterFlight();
  const s=expeditionState(),r=s.amberDefense,base=laneRoutePort('Bruchsal Base'),otto=expeditionShip('otto');
  otto.pos=V.add(base.pos,[5900,0,0]);flight.pos=V.add(base.pos,[5950,0,0]);updateAmberDefense(s)`);
 assert.ok(run('r.engaged&&!r.broken'));
 assert.ok(run("r.calls.includes('yardHelp')&&!r.calls.includes('pressBreak')"));
});
