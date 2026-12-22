import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// Exercise the actual dispatch, scan, patrol settlement, invitation, arrival
// and mail handlers. Skip travel distances and resolve hostile losses here.
function homecoming(warn){
 const {run}=game({startFree:false});
 run(`mountViewer=renderPortVista=()=>{};
 p=newPilot('classic');
 Object.assign(p,{chapter:3,rank:6,system:'California',port:'Willard Research Station',hullRegistry:152,
  borderSurvey:1,copperSurvey:1,paleWatch:{rescue:'the lab',hulls:{guard:61,cruiser0:85},balance:3000,deduction:0,copy:'control'}});
 beginStoryInterval();p.credits+=4600;spawnLocal();
 const reload=()=>{save();startPilot('classic')},act=key=>doAction('departure:'+key);
 const letters=[];
 AudioDeck.playConversation=(speaker,lines)=>letters.push([speaker,...lines]);
 let ix=-1;
 for(let visit=0;visit<100&&ix<0;visit++){
  p.dispatchVisit=visit;
  ix=terminalJobs().findIndex(j=>j.patrolCall?.ward&&j.reward>=2400);
 }
 if(ix<0)throw Error('No Morning Rounds offer with enough pay for rank seven');
 stationPage('dispatch');const fee=terminalJobs()[ix].reward,initial=p.credits;
 doAction('reviewferry:'+ix);doAction('takeposting:'+ix);finishApproach();
 flight.pos=obj().pos.slice();updateBounty(.02);
 if(p.mission.def.patrolCrew)for(let i=0;i<12;i++)updateBounty(.1);
 const living=()=>world.filter(e=>!e.dead&&e.bountyLeg===0);
 const scan=e=>{flight.pos=V.add(e.pos,[0,0,500]);focusId=e.id;scanTarget()};
 if(${warn})scan(living()[0]);
 for(const e of living().slice(1))destroyShip(e,false);
 scan(living()[0]);
 for(const e of living())destroyShip(e,false);
 const tick=n=>{for(let i=0;i<n;i++){updateRadio(.1);updateDepartureInvitation(.1)}};
 tick(55);reload();`);
 assert.equal(run('p.paleWatch.ferry.early'),warn);
 assert.ok(run("!p.mission&&p.rank===7&&p.credits===initial+fee&&paleWatchLog().includes(p.paleWatch.ferry.line)"));
 run('tick(300);reload()');
 assert.ok(run("p.departureCourse&&obj()?.destination==='New York'"));
 run("arrive(obj().destination);dockAt(obj())");
 assert.ok(run("atDeparturePad()&&p.mission.departure.room==='ledger'"));
 run(`const state=()=>p.mission.departure;
 while(state().line<departureDialogue(state()).length-1)act('next');
 act('review');`);
 return run;
}

for(const warn of [true,false])test('Jori’s '+(warn?'homecoming':'turned-back ferry')+' letter survives signing without fitting the cradle',()=>{
 const run=homecoming(warn);
 assert.ok(run("!paleWatchLog().includes('olt:mail')&&ui.innerHTML.includes('departure:message')"));
 run(`const expected=oltLines['Jori Olt'].${warn?'pie':'ferry'};
 act('message');`);
 assert.ok(run("letters.at(-1)[1]===expected&&ui.innerHTML.includes(expected)"));
 run(`const first=JSON.stringify(letters.at(-1));act('close');act('join');reload();
 openPage('log');doAction('olt:mail');`);
 assert.ok(run("!p.paleWatch.receiver&&state().room==='accepted'&&p.credits===initial+fee"));
 assert.ok(run("ui.innerHTML.includes(expected)&&ui.innerHTML.includes('olt:mail')"));
 assert.ok(run("letters.length===2&&JSON.stringify(letters.at(-1))===first"));
});

test('the private dispatch, apron and Olt family use matching recorded performances',()=>{
 const {run}=game();
 const takes=JSON.parse(readFileSync('assets/voice-takes.json','utf8'));
 const dialogue=run(`[ClassicStory[3].steps[0].radio.split(' — '),
  ...Object.values(departureTalk).flatMap(t=>Array.isArray(t[0])?t:[t]),
  ...Object.entries(oltLines).flatMap(([speaker,lines])=>Object.values(lines).map(line=>[speaker,line]))]
  .map(([speaker,line])=>[VoiceBank.canonical(speaker),line,VoiceBank.clips[VoiceBank.key(line,speaker)]])`);
 for(const [speaker,line,file] of dialogue){
  assert.ok(file&&existsSync(file),line);
  const take=takes[file.split('/').pop()];
  assert.equal(take.speaker,speaker,line);
  assert.equal(take.text,line);
 }
});
