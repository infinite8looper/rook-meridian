import test from 'node:test';
import assert from 'node:assert/strict';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

for(const route of ['print','tape'])test('Orrel resumes the '+route+' bearing, stores counter and signed pass, then hands off to launch',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:'Toledo',
  juniperSurvey:1,lairReading:'${route}',folioAwake:true,cellCustody:'Senet',credits:14000});
  p.cradleEngine=juniperEngine();spawnLocal();stationPage('concourse');
  const act=k=>doAction('evac:'+k),reachEvac=key=>{
   for(let i=0;i<24&&evacuationRoom()&&evacuationLine(evacuationRoom())!==key;i++)act('next');
   if(!evacuationRoom()||evacuationLine(evacuationRoom())!==key)throw Error(key);
  };`);
 assert.match(run('brief()'),/Concourse → Speak to Orrel/);
 run("doAction('dock:evac');act('next');resume()");
 assert.equal(run('lastPortTab'),'evac');
 assert.match(run('brief()'),route==='print'?/field print/:/two notes/);
 const light=route==='print'?'lamp':'echo';
 run(`act('${light}');reachEvac('counter');resume()`);
 assert.equal(run('p.folioFix'),light);
 assert.match(run('brief()'),/stores counter/);
 run("reachEvac('hull');resume()");
 assert.match(run('brief()'),/dealer/);
 run("act('later');resume()");
 assert.ok(run("!p.evacVisit&&lastPortTab==='concourse'&&!p.mission"));
 run("doAction('dock:evac');reachEvac('hull');act('sign');resume()");
 assert.ok(run("lastPortTab==='evac'&&evacuationLine('offer')==='sign'"));
 assert.match(run('brief()'),/seal/);
 run("reachEvac('launch');act('next');resume()");
 assert.ok(run("!p.evacVisit&&lastPortTab==='concourse'&&p.ridgePass.cleared"));
 assert.match(run('brief()'),/Launch from Juniper Beacon/);
 run("doAction('launch');if(mode==='approach')finishApproach();advanceUntil(()=>false,1)");
 assert.match(run('brief()'),/Cover the runway/);
 run("expeditionPhase('reinforcement')");
 assert.match(run('brief()'),/until Orrel/);
 run("expeditionPhase('berth')");
 assert.match(run('brief()'),/Dock at Juniper Beacon/);
 assert.doesNotMatch(run('brief()'),/Toledo/);
});
