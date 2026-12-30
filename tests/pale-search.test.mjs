import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function search(lost){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'California',chapter:3,rank:6,copperSurvey:1,borderSurvey:1,port:'Willard Research Station'});
 p.visited.push(p.system);spawnLocal();stationPage('dispatch');
 const normal=jobs().map(j=>j.title).join(),funds=p.credits;
 p.paleWatch={hulls:{cruiser0:72,guard:${lost?0:61}},balance:${lost?2000:3000},deduction:${lost?1000:0},copy:'yard'};
 const read=key=>{const site=world.find(e=>e.surveySite===key);focusId=site.id;flight.pos=site.pos.slice();scanTarget();updateFieldSurvey(5)};
 const reload=()=>{save();startPilot('classic')};
 const choose=k=>doAction('surveyhandoff:'+k);`);
 return run;
}
for(const [lost,origin] of [[true,'Undaunted'],[false,'the lab']]){
 test('a borrowed suit from '+origin+' survives Continue in the tractor beam and pays after identification',()=>{
  const run=search(lost);
  assert.equal(run("jobs()[0].paleSearch"),origin);
  assert.ok(run("jobs().slice(1).map(j=>j.title).join()===normal"));
  run("doAction('job:0')");
  assert.equal(run("initialPortDisplay()"),'orders','launch before the listening posts spawn');
  run("finishApproach()");
  assert.equal(run("initialPortDisplay()"),'orders');
  assert.equal(run("flight.portDisplay='ship';initialPortDisplay()"),'ship');
  run("read('rim');read('deep');reload();read('north')");
  assert.ok(run("step().livePod&&obj().physicalPod&&dist(obj().pos,p.mission.fieldSurvey.sites.source)<50"));
  assert.equal(run('contactClass(obj())'),'Life sign');
  assert.ok(run("surveyReceiverHTML().includes('surveyplot:pod')&&surveyReceiverHTML().includes('Tractor pod')"));
  run("surveyPlot('pod')");
  assert.ok(run("flight.autoMode==='goto'&&flight.auto===obj().id&&target()===obj()"));
  run(`flight.pos=V.add(obj().pos,[0,0,740]);doAction(surveyHelmControl().action);updateSalvageTractor(.55);
   const haul=obj().tractor.haul;reload()`);
  assert.ok(run('haul>0&&obj().tractor?.haul===haul&&!p.mission.fieldSurvey.survivor'));
  run("updateSalvageTractor(10);reload()");
  assert.ok(run("step().kind==='dock'&&p.mission.fieldSurvey.survivor&&!p.mission.prisoner"));
  run("dockAt(obj());choose('deliver');choose('jori');choose('mina');reload();stationPage('dispatch')");
  assert.ok(run("surveyDeskReady()&&surveyDeskBody().includes('Look underneath')&&p.credits===funds"));
  run("choose('tag');reload();stationPage('dispatch')");
  assert.ok(run("surveyDeskBody().includes('Jori Olt')&&p.credits===funds"));
  run("choose('jori');choose('jori');reload()");
  assert.equal(run('p.paleWatch.rescue'),origin);
  assert.ok(run("surveyReceiptBody().includes('Dad?')&&surveyReceiptBody().includes('Agnes Olt')"));
  assert.ok(run("!p.mission&&p.credits===funds+4600&&p.contracts===1&&!jobs().some(j=>j.paleSearch)&&paleWatchLog().includes('Agnes')"));
 });
}

test('diverting to local medics closes the search without learning the name or claiming the fee',()=>{
 const run=search(true);
 run(`delete p.paleWatch.copy;doAction('job:0');finishApproach();read('rim');read('deep');read('north');
  flight.pos=V.add(obj().pos,[0,0,740]);collect(true);updateSalvageTractor(10)`);
 assert.ok(run('p.mission.fieldSurvey.survivor&&!abandonContract()'));
 run(`p.port='Los Angeles';stationPage('dispatch')`);
 assert.ok(run("dispatchBody().includes('forfeit fee')"));
 run("doAction('abandon');p.port='Willard Research Station';reload()");
 assert.ok(run("p.credits===funds&&!p.mission&&!p.contracts&&!paleSearchJob()"));
 assert.ok(run("paleWatchLog().includes('local medics')&&!/Agnes|Jori|Balance paid/.test(paleWatchLog())&&!paleWatchEvidence()"));
});

test('the distress pattern, identity and family line arrive in order and keep working after another receipt',()=>{
 const run=search(false);
 run(`const samples=[],calls=[];prefs.voice=true;
 AudioDeck.playConversation=(speaker,lines)=>calls.push([speaker,...lines]);
 AudioDeck.cue=(name,pan,d)=>{if(name==='suit-valve')samples.push(d.taps)};
 doAction('job:0');finishApproach();read('north');`);
 assert.equal(run('samples.length'),0);
 run("read('deep');read('rim');flight.pos=V.add(obj().pos,[0,0,740]);collect(true);updateSalvageTractor(10);dockAt(obj());stationPage('dispatch')");
 assert.equal(run('JSON.stringify(samples)'),'[[0,0.22,0.43,1.28,1.48,1.72]]');
 run("doAction('olt:phone');choose('listen');choose('jori')");
 assert.equal(run('calls.length'),0);
 run("choose('mina');choose('listen');choose('tag');choose('jori');choose('jori')");
 assert.equal(run("calls.map(c=>c[1]).join('|')"),run("['name','name','disc','phone'].map(k=>oltLines['Mina Olt'][k]).join('|')"));
 run("p.lastFieldReport=null;reload();stationPage('dispatch');doAction('olt:phone');openPage('log');doAction('olt:mail');doAction('olt:phone')");
 assert.ok(run("calls.length===5&&calls.every(([who,line])=>who==='Mina Olt'&&VoiceBank.clips[VoiceBank.key(line,who)])&&calls.at(-1)[1]===oltLines['Mina Olt'].phone"));
 run("p.paleWatch.transfer=true;doAction('olt:phone');doAction('olt:mail')");
 assert.ok(run("calls.length===5&&!paleWatchLog().includes('olt:')"));
});

test('Jori’s recorded note keeps the ferry he described even when later trips change the log',()=>{
 const run=search(false);
 run(`p.port='Manhattan';p.system='New York';p.rank=7;p.paleWatch.rescue='the lab';
 p.paleWatch.ferry={early:true,ship:'Morning Rounds',line:'Safe'};
 spawnLocal();startMission('story',3);
 const s=p.mission.departure,act=departureAction;
 while(s.line<departureDialogue(s).length-1)act('next');
 act('review');const calls=[];AudioDeck.playConversation=(speaker,lines)=>calls.push([speaker,...lines]);
 act('listen');act('message');act('listen');act('tune');delete p.paleWatch.ferry;
 reload();openPage('log');doAction('olt:mail');`);
 assert.ok(run("calls.length===3&&calls.every(([speaker,...lines])=>speaker==='Jori Olt'&&lines.length===3&&lines.every(line=>VoiceBank.clips[VoiceBank.key(line,speaker)])&&lines[0].includes('pie'))"));
 assert.ok(run("paleWatchLog().includes('pie')&&p.paleWatch.receiver&&p.paleWatch.greeting==='pie'"));
});
