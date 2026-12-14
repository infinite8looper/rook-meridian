import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

for(const decision of ['phone','reply'])test('Four birthdays · '+decision+' survives a wrong address, Continue and repeat claims',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:4,rank:8,system:'Leeds',port:'Leeds',
   credits:71980,greyhavenSurvey:1,hullRegistry:5678,storyWork:{chapter:4,target:73400},tobinGift:true,
   noonCopy:{post:'deep',stamp:'12:00:21',mail:{early:false,line:'Forwarding list.'}}});
 p.visited.push(p.system);spawnLocal();stationPage('dispatch');
 const resume=()=>{save();startPilot('classic')},pick=key=>doAction('birthday:'+key),before=p.credits;`);
 assert.equal(run('birthdayJob()'),null);
 run(`p.noonCopy.mail.early=true;stationPage('dispatch');p.storyWork.target=pilotWorth()+2050;`);
 assert.equal(run('jobs()[0].title'),'Four birthdays');
 run(`doAction('job:0');finishApproach();pick('phone');pick('broom')`);
 assert.ok(run('p.mission.def.birthdays&&!p.mission.postBag&&!p.noonCopy.delivery'));
 run(`dockAt(laneRoutePort(birthdayCounter))`);
 assert.ok(run("birthdayAtCounter()&&lastPortTab==='dispatch'&&p.credits===before"));
 run(`pick('reply');pick('bogus');pick('boat')`);
 assert.equal(run('p.mission.postBag.wrong'),'Pilot steps');
 run(`pick('broom');pick('broom');pick('phone');resume();stationPage('dispatch')`);
 assert.ok(run('p.mission.postBag.count===1&&!p.mission.postBag.wrong&&!p.noonCopy.delivery'));
 assert.doesNotMatch(run('birthdayDesk()'),/birthday:broom/);
 run(`pick('soap');pick('bell');pick('boat');resume();stationPage('dispatch')`);
 assert.match(run('birthdayDesk()'),/Lend him the office phone/);
 run(`pick('${decision}');pick('phone');pick('reply');resume()`);
 assert.ok(run('!p.mission&&p.credits===before+2100&&p.rank===9&&!birthdayAvailable()'));
 assert.equal(run('p.noonCopy.delivery.choice'),decision);
 assert.match(run('observationNote({sortingOffice:true})'),decision==='reply'?/I have Pip’s reply/:/cough/);
 assert.equal(run("!!carryingReply()"),decision==='reply');
 run(`stationPage('bar');doAction('postreply')`);
 assert.ok(run('!p.noonCopy.delivery.returned'));
 run(`launch();finishApproach();dockAt(laneRoutePort('Leeds'));stationPage('bar')`);
 assert.equal(run("birthdayReturn().includes('postreply')"),decision==='reply');
 run(`doAction('postreply');doAction('postreply');resume()`);
 assert.equal(run('!!p.noonCopy.delivery.returned'),decision==='reply');
 if(decision==='reply'){
  assert.match(run('localPatrolMail().line'),/first bag/);
  run(`stationPage('bar');doAction('patrolmail:'+patrolMailId(localPatrolMail()));resume()`);
  assert.ok(run('p.lastPatrolCall.filed&&!carryingReply()'));
 }
 assert.ok(run('!birthdayReturn()&&!birthdayJob()&&p.credits===before+2100'));
});
