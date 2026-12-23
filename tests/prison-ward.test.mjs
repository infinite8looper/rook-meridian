import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

function wardPilot(){
 const {run}=game();
 run(`mountViewer=renderPortVista=()=>{};
 p=newPilot('classic');
 Object.assign(p,{system:'Alaska',port:'Prison Station Mitchell',chapter:10,prisonSurvey:1,vigilSurvey:1,hearthSurvey:1});
 p.mission={source:'story',index:10,step:7,system:p.system,ferryOrigin:'Texas',rescueRevision:1};
 spawnLocal();mode='station';showPresidentialRoom();
 renderer.gl={};let now=100;lastRender=now;
 const frames=n=>{for(let i=0;i<n;i++)gameLoop(now+=50)};
 const line=()=>rescueLine('ward');
 const advance=()=>doAction(line()==='alarm'?'president:shutter':'president:next');`);
 return run;
}

test('each infirmary recording reopens on its own shot and at the saved syllable',()=>{
 const run=wardPilot();
 run(`let clock=null,offset=null;
 AudioDeck.recordedTime=()=>clock;
 AudioDeck.speak=(line,speaker,at=0)=>offset=at`);
 const lines=run("rescueLines('ward')");
 assert.equal(lines.length,27);
 for(const key of lines){
  assert.equal(run('line()'),key);
  assert.equal(run('p.mission.wardCue.age'),0);
  run("clock=1.125;save();clock=null;offset=null;startPilot('classic')");
  assert.equal(run('line()'),key);
  assert.equal(run("lastPortTab"),'president');
  assert.equal(run('offset'),1.125);
  assert.ok(run("wardSeconds[line()]>1.125"));
  const art=run("infirmaryCuts[line()]");
  assert.ok(run("!!wardShots[infirmaryCuts[line()]]"),key);
  assert.ok(existsSync(new URL('../assets/art/prison-'+art+'.webp',import.meta.url)),key);
  run("advance()");
 }
 assert.equal(run('p.mission.step'),8);
 assert.equal(run('p.mission.wardCue'),undefined);
 assert.equal(run('lastPortTab'),'concourse');
 assert.ok(run('p.iversAboard'));
 run('p.bats=0');
 assert.match(run('assignmentText()'),/Repair & resupply.*Batteries 0/);
 run('p.hull=maxHull();p.bots=p.bats=ship().repairCapacity');
 assert.doesNotMatch(run('assignmentText()'),/Repair & resupply/);
});

test('silent reading advances through the dialogue but holds at the visitors’ shutter until the pilot acts',()=>{
 const run=wardPilot();
 run("AudioDeck.isSpeaking=()=>false;AudioDeck.recordedTime=()=>null;frames(175)");
 assert.equal(run('line()'),'wardLanding');
 run('frames(25)');
 assert.equal(run('line()'),'wardPairs');
 run("for(let i=0;i<30&&line()!=='alarm';i++)updateRescueDialogue(15)");
 assert.equal(run('line()'),'alarm');
 run("frames(260);save();startPilot('classic');frames(50);doAction('president:next')");
 assert.equal(run('line()'),'alarm');
 run('advance();frames(100)');
 assert.equal(run('line()'),'curtain');
 run('frames(45)');
 assert.equal(run('line()'),'wardAfter');
 run('frames(660)');
 assert.equal(run('p.mission.step'),8);
 assert.equal(run('p.wardRecorder'),'Kade');
});
