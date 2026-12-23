import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

for(const route of ['carry','wire','skip'])test('the last noon sheet after '+route+' survives Continue, a wrong copy and a second claim',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:4,rank:8,system:'Leeds',port:'Leeds',
   credits:54375,greyhavenSurvey:1,hullRegistry:5678+${route.length},storyWork:{chapter:4,target:73400}});
 p.visited.push(p.system);spawnLocal();stationPage('dispatch');
 const other=jobs().map(j=>j.title).join(),before=p.credits;
 p.tobinGift=true;
 if('${route}'==='carry')p.lanternInquiry={route:'carry',delivered:true};
 if('${route}'==='wire')p.lanternInquiry={route:'wire',relay:'hoist',crews:3};
 stationPage('dispatch');
 const note=()=>reportNote(availablePortReports().find(r=>r.id==='beckford')),original=note();
 const job=jobs()[0],resume=()=>{save();startPilot('classic')};
 const sample=key=>{const e=world.find(x=>x.surveySite===key);flight.pos=e.pos.slice();focusId=e.id;scanTarget();updateFieldSurvey(5)};
 const choose=k=>doAction('surveyhandoff:'+k);`);
 assert.equal(run('job.title'),'Three seconds to noon');
 assert.ok(run("!contractRestriction(job)&&other===jobs().slice(1).map(j=>j.title).join()"));
 assert.match(run('job.brief'),route==='wire'?/harbour wire/:route==='carry'?/paper you brought/:/Tobin says/);
 run(`doAction('job:0');finishApproach();sample('deep');const first=p.mission.fieldSurvey.readings.deep;
 resume();sample('north');sample('rim');const s=p.mission.fieldSurvey;
 flight.pos=s.fix.slice();updateFieldSurvey(.1);sample('source');`);
 assert.ok(run("first===s.readings.deep&&first.includes('12:00:')&&s.readings.source.includes('Delay register')"));
 run(`dockAt(obj());stationPage('dispatch');
 const posts=Object.keys(job.noonCopies);
 const early=k=>job.noonCopies[k].delay-job.noonCopies[k].received===3;
 const right=posts.find(early),wrong=posts.find(k=>!early(k));
 if('${route}'==='wire')Object.assign(p.mission.fieldSurvey,{rejected:wrong,rewound:[wrong]});
 choose('wind-'+wrong);choose(wrong);resume();stationPage('dispatch');`);
 assert.ok(run('surveyDeskReady()&&p.credits===before&&!p.noonCopy'));
 assert.match(run('surveyDeskBody()'),/Sent<\/small> 11:59:57/);
 assert.match(run('surveyDeskBody()'),/Sent<\/small> 12:00:00/);
 assert.doesNotMatch(run('surveyDeskBody()'),/surveyhandoff:wind-/);
 assert.match(run('surveyDeskBody()'),/forty cups/);
 run("choose('"+(route==='wire'?'record':'deliver')+"');choose('deliver');choose('record');resume()");
 assert.ok(run("!p.mission&&p.noonCopy.post===right&&p.credits===before+4800&&p.contracts===1&&!jobs().some(j=>j.noonCopies)"));
 assert.ok(run("note().startsWith(original)&&note().includes('forty cups')"));
 assert.equal(run("p.noonCopy.filed"),route==='wire');
 const article=run("availablePortReports().find(r=>r.id==='last-watch')");
 if(route==='wire'){
  assert.ok(article.body[0].includes(run("p.noonCopy.stamp"))&&article.body[0].includes('11:59:57'));
  assert.doesNotMatch(article.body.join(' '),/forty|cups|radio|batteries/i);
  run("stationPage('news');doAction('clipnews:last-watch');resume()");
  assert.ok(run("p.newsClips.includes('last-watch')"));
 }else assert.equal(article,undefined);
});
