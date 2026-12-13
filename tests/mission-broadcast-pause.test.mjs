import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

for(const view of ['cockpit','chase']){
 test(view+' preserves the departure formation through Pause with and without the optional relay',()=>{
  const {run}=game();
  run(`p=newPilot('classic');Object.assign(p,{chapter:1,port:'Manhattan',ashbyClearance:true,
   mission:{source:'story',index:1,step:ClassicStory[1].steps.findIndex(s=>s.kind==='crossing'),system:homeSys,n:0,ashbyRevision:3}});
   spawnLocal();launch();finishApproach();
   const launchedInSeat=flight.view==='cockpit'&&!flightBroadcastName();
   flight.view='${view}';
   updateFlight(.05);
   const read=()=>JSON.stringify([p.mission.outbound.age,flight.pos,flight.auto,flight.view,p.mission.outbound.manualCamera]);
   const initial=read();doAction('pause');const paused=mode==='menu'&&page==='pause';doAction('back');`);
  assert.ok(run("launchedInSeat&&paused&&initial===read()&&!flightBroadcastName()&&departureRelay()==='Gamma Six'"));
  run(`doAction('flightcmd:launchFeed');
   const scene=flightBroadcastName();
   const before=read();doAction('pause');const suspended=mode==='menu'&&page==='pause';doAction('back');`);
  assert.ok(run('scene&&suspended&&before===read()&&scene===flightBroadcastName()'));
  run("const age=p.mission.outbound.age;updateFlight(.05);keyFlight('F1',{});const keyboard=page==='pause'&&mode==='menu';back()");
  assert.ok(run("keyboard&&p.mission.outbound.age>age&&flightBroadcastName()===scene"));
  run("doAction('resumeflightview')");
  assert.ok(run("mode==='flight'&&!flightBroadcastName()&&p.mission.outbound.manualCamera"));
 });
}
