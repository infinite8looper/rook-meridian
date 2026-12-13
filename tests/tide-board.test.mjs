import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

for(const card of ['boat','kade'])test('Azure school ferry · compare both ramps, save the card for '+card+' and receive one reply',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:7,rank:13,system:'Kyushu',port:'Kyushu',
   credits:70000,azureSurvey:1,storyWork:{chapter:7,target:150000}});
 p.visited.push(p.system);spawnLocal();stationPage('dispatch');
 const other=jobs().map(j=>j.title).join(),before=p.credits;
 p.metHasumi=true;
 const exits=new Set();
 for(let i=0;i<64;i++){
  p.hullRegistry=i;
  const rows=tideBoardJob().tideBoard;
  const valid=rows.filter((r,n)=>r.west>=24&&rows[n+1]?.east>=24);
  if(valid.length!==1)throw Error('Invalid ferry timetable');
  exits.add(rows.indexOf(valid[0]));
 }
 p.hullRegistry=${card==="boat"?84:41};
 const job=jobs()[0],resume=()=>{save();startPilot('classic')};
 const note=()=>notebookNote({type:'planet',system:'Kyushu',name:'Kyushu'});
 const sample=key=>{const e=world.find(x=>x.surveySite===key);flight.pos=e.pos.slice();focusId=e.id;scanTarget();updateFieldSurvey(5)};
 const choose=k=>doAction('surveyhandoff:'+k);`);
 assert.equal(run('job.title'),'The shallow crossing');
 assert.ok(run("!job.steps[0].radio&&job.steps[1].text.includes('out of sync')&&job.steps.slice(1,4).every(st=>st.radio==='Lane control — '+surveyRadio[st.phase])"));
 assert.ok(run("exits.size===3&&!contractRestriction(job)&&other===jobs().slice(1).map(j=>j.title).join()&&!note().includes('school ferry')"));
 run(`doAction('job:0');finishApproach();sample('standard');sample('east');resume();sample('west');
 const bad=p.mission.fieldSurvey.faulty;
 const release=key=>{const e=world.find(x=>x.surveySite===key);flight.pos=e.pos.slice();focusId=e.id;interact(e)};
 release(bad==='west'?'east':'west');`);
 assert.equal(run("step().phase"),'isolate');
 run(`release(bad);flight.pos=obj().pos.slice();collect(true);updateSalvageTractor(2);dockAt(obj());stationPage('dispatch');
 const rows=job.tideBoard,ok=rows.findIndex((r,n)=>r.west>=24&&rows[n+1]?.east>=24);
 choose('sail5');choose('sail0');choose('boat');choose('deliver');`);
 assert.match(run('surveyDeskBody()'),/shallow at departure/);
 run("choose('sail'+(ok+1));resume();stationPage('dispatch')");
 assert.match(run('surveyDeskBody()'),/ground on arrival/);
 assert.ok(run('surveyDeskReady()&&p.credits===before&&!p.tideBook'));
 run("choose('sail'+ok);choose('sail0');resume();stationPage('dispatch')");
 assert.match(run('surveyDeskBody()'),/little pencil boat/);
 run(`choose('${card}');choose('boat');resume();doAction('tidemail')`);
 assert.ok(run(`!p.mission&&p.tideBook.card==='${card}'&&!p.tideBook.letter&&p.tideBook.time===rows[ok].time&&p.credits===before+7200&&p.contracts===1&&!jobs().some(j=>j.tideBoard)&&waitingForHasumi()&&note().includes(rows[ok].time)`));
 run("p.system='New Tokyo';p.port='Shinagawa Station';spawnLocal();stationPage('concourse')");
 assert.ok(run('tideLetterWaiting()'));
 run("doAction('tidemail');doAction('tidemail');resume()");
 assert.ok(run('!tideLetterWaiting()&&p.credits===before+7200'));
 assert.match(run('note()'),card==='boat'?/Little Toma/:/funny little mark/);
});

test('The ferry bar respects dialogue inside a longer rumor and quotes bare speech once',()=>{
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Kyushu',port:'Kyushu'});spawnLocal();barIndex=0;
   const readRumor=line=>{discoveryRumor=()=>line;return barBody()}`);
 assert.match(run("readRumor('Watch the water.')"),/Ferry bar .*<p>“Watch the water\.”<\/p>/);
 assert.match(run("readRumor('“Watch the water.”')"),/<p>“Watch the water\.”<\/p>/);
 assert.match(run("readRumor('She says “West.” Then looks east.')"),/<p>She says “West\.” Then looks east\.<\/p>/);
});
