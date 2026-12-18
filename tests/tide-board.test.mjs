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
 run(`release(bad);flight.pos=obj().pos.slice();collect(true);updateSalvageTractor(2);`);
 assert.match(run('assignmentText()'),/Dock at Azure Coast .*F3/);
 run("maneuver('dock',obj())");
 assert.match(run('assignmentText()'),/^Docking at Azure Coast/);
 assert.doesNotMatch(run('assignmentText()'),/F3/);
 run("dockAt(obj());stationPage('dispatch')");
 assert.match(run('assignmentText()'),/east one row later/);
 run(`
 const rows=job.tideBoard,ok=rows.findIndex((r,n)=>r.west>=24&&rows[n+1]?.east>=24);
 choose('sail5');choose('sail0');choose('boat');choose('deliver');`);
 assert.match(run('surveyDeskBody()'),/shallow at departure/);
 assert.match(run('assignmentText()'),/^West ramp .*2.4 m/);
 run("choose('sail'+(ok+1));resume();stationPage('dispatch')");
 assert.match(run('surveyDeskBody()'),/ground on arrival/);
 assert.match(run('assignmentText()'),/^East ramp .*2.4 m/);
 assert.ok(run('surveyDeskReady()&&p.credits===before&&!p.tideBook'));
 run("choose('sail'+ok);choose('sail0');resume();stationPage('dispatch')");
 assert.match(run('surveyDeskBody()'),/little pencil boat/);
 assert.match(run('assignmentText()'),/sailing verified. Choose who keeps/);
 run("stationPage('concourse')");
 assert.match(run('assignmentText()'),/Open Dispatch and choose/);
 run("stationPage('dispatch')");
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

test('A full hold blocks the ferry job until the pilot confirms one sale',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:7,rank:13,system:'Kyushu',port:'Kyushu',
   credits:74794,azureSurvey:1,metHasumi:true,storyWork:{chapter:7,target:150000}});
 p.visited.push(p.system);spawnLocal();p.cargo.Water=holdSize();stationPage('dispatch');
 const offer=jobs()[0],quote=recoveryLots(offer,0,'board')[0];`);
 assert.match(run('contractRestriction(offer)'),/recorder/);
 assert.equal(run('quote.qty'),1);
 run("doAction('job:0')");
 assert.ok(run('!p.mission&&load()===holdSize()&&p.credits===74794'));
 run("doAction('clearhold:'+quote.key);doAction('clearhold:'+quote.key)");
 assert.ok(run('holdSize()-load()===1&&p.credits===74794+counterQuote(U.goods[quote.id]).sell&&!contractRestriction(offer)'));
 run("doAction('job:0')");
 assert.equal(run('step().kind'),'fieldSurvey');
});

test('The ferry leaves on the west tide and stops short of an unsafe east ramp',()=>{
 const {run}=game();
 run(`const rows=[{west:23,east:26,time:'06:00'},{west:26,east:24,time:'06:20'},
 {west:24,east:20,time:'06:40'},{west:23,east:24,time:'07:00'}];
 const trials=rows.map((_,i)=>tideTrial(rows,i)),poseAt=(i,u)=>tideTrialPose(trials[i],u,0);`);
 assert.equal(run('trials[3]'),null);
 assert.equal(run('tideTrial(rows,-1)'),null);
 assert.equal(run('trials[0].short'),1);
 assert.equal(run('trials[1].short'),4);
 assert.ok(run('poseAt(0,1).x===-17.5&&poseAt(0,.5).speed===0'));
 assert.ok(run('poseAt(1,1).x<15&&poseAt(1,1).speed===0'));
 assert.equal(run('trials[2].margin'),0);
 assert.equal(run('poseAt(2,.5).x'),0);
 assert.equal(run('poseAt(2,.5).speed'),1);
 assert.equal(run('poseAt(2,1).x'),17.5);
 assert.equal(run('poseAt(2,1).speed'),0);
 assert.equal(run('poseAt(2,0).bridge'),-1);
 assert.equal(run('poseAt(2,1).bridge'),1);
 assert.equal(run('poseAt(1,1).bridge'),0);
 assert.ok(run('Array.from({length:101},(_,i)=>poseAt(2,i/100)).every(v=>!v.speed||!v.bridge)'));
 assert.ok(run('Math.abs(poseAt(1,1).surface+.4)<1e-6'));
});
