import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

// Give each Continue a fresh realm and only the last autosave, never a live pilot.
function pilot(saved=null){
 const run=game(true);
 run(`mountViewer=renderPortVista=renderBerthView=()=>{};
 let stored=${JSON.stringify(saved)},spoken=[],receipts=[];
 localStorage.getItem=key=>key===slotKey('classic')?stored:null;
 localStorage.setItem=(key,value)=>{if(key===slotKey('classic'))stored=value};
 AudioDeck.unlock=()=>{};AudioDeck.speak=line=>spoken.push(line);
 notify=msg=>{if(msg.startsWith('Mission complete'))receipts.push(msg)};
 if(stored)startPilot('classic')`);
 return run;
}

function land(heard){
 const run=pilot();
 run(`p=newPilot('classic');p.port=null;spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:ClassicStory[0].steps.findIndex(s=>s.homeward),
  system:p.system,n:0,advancePaid:1500,foundryRevision:3};
 buildStage(false);const before=p.credits;
 for(let i=0;i<${heard};i++)tickReturnFlight(10);
 spoken=[];dockAt(obj())`);
 assert.equal(run('p.credits-before'),3000);
 assert.equal(run('cinema.frames.length'),run('homewardCalls.length+ClassicStory[0].outro.length')-heard);
 return run;
}

function settlement(run){
 assert.ok(run(`p.chapter===1&&!p.mission&&p.port==='Pittsburgh'&&p.homewardRecorded&&
  p.log.filter(line=>line.includes('Patrol balance received')).length===1&&
  p.log.filter(line=>line.includes('Completed · '+ClassicStory[0].title)).length===1`));
 assert.match(run('ashbyIntervalBrief()'),/3,500 cr more in net worth/);
 return run('JSON.stringify([p.credits,p.rank,p.storyWork,p.rep])');
}

test('Foundry plays the full remaining sequence once, then Continue stays at the station',()=>{
 const run=land(1),paid=settlement(run);
 assert.match(run("DisplayNames.text(cinema.frames.at(-2).line)"),/Meanwhile an Iron Directorate admiral died over Hearth/);
 run(`const expected=homewardCalls.slice(1).map(call=>call[2]).concat(ClassicStory[0].outro.map(frame=>frame.line));
 for(let i=0;i<expected.length;i++)advanceScene()`);
 assert.equal(run('JSON.stringify(spoken)'),run('JSON.stringify(expected)'));
 assert.ok(run("mode==='station'&&lastPortTab==='dispatch'&&!JSON.parse(stored).homewardDebrief"));
 assert.match(run('receipts.join()'),/3,000 credits · Advanced to pilot rank 2/);
 const cold=pilot(run('stored'));
 assert.ok(cold("mode==='station'&&!cinema&&!receipts.length"));
 assert.equal(settlement(cold),paid);
});

test('Continue resumes the current call and later the epilogue without repeating the in-flight payment',()=>{
 const run=land(5),paid=settlement(run);
 run('advanceScene()');
 const cold=pilot(run('stored'));
 assert.ok(cold("mode==='cine'&&cinema.index===1&&spoken[0]===homewardCalls[6][2]"));
 assert.equal(settlement(cold),paid);
 cold('for(let i=0;i<4;i++)advanceScene()');
 const closing=pilot(cold('stored'));
 assert.ok(closing("mode==='cine'&&cinema.index===5&&spoken[0]===ClassicStory[0].outro[1].line"));
 closing('advanceScene();advanceScene()');
 assert.ok(closing("mode==='station'&&lastPortTab==='dispatch'&&!JSON.parse(stored).homewardDebrief"));
 assert.match(closing('receipts.join()'),/account settled · Advanced to pilot rank 2/);
 assert.equal(settlement(closing),paid);
});

test('Continue preserves the station tracking shot when Kade hands the line back to Rook',()=>{
 const run=land(0);
 run('for(let i=0;i<5;i++)advanceScene();cinema.shotAge=7.25;advanceScene()');
 const cold=pilot(run('stored'));
 assert.ok(cold("cinema.index===6&&cinema.shotIndex===5&&cinema.shotAge===7.25&&cinema.age===0"));
 cold('advanceScene();advanceScene();advanceScene()');
 assert.ok(pilot(cold('stored'))("cinema.index===9&&cinema.shotIndex===9&&cinema.shotAge===0"));
});

test('Continue on the first epilogue cue and Skip permanently clear the pending scene',()=>{
 const run=land(9),paid=settlement(run),cold=pilot(run('stored'));
 assert.ok(cold("mode==='cine'&&cinema.index===0&&spoken[0]===ClassicStory[0].outro[0].line"));
 cold("doAction('skip')");
 assert.ok(cold("mode==='station'&&lastPortTab==='dispatch'&&!JSON.parse(stored).homewardDebrief"));
 const again=pilot(cold('stored'));
 assert.ok(again("mode==='station'&&!cinema&&!receipts.length"));
 assert.equal(settlement(again),paid);
});

test('a blocked or interrupted return call stays at the head of the landing queue',()=>{
 const run=pilot();
 run(`p=newPilot('classic');p.port=null;spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:ClassicStory[0].steps.findIndex(s=>s.homeward),
  system:p.system,n:0,advancePaid:1500,foundryRevision:3};
 buildStage(false);const state=p.mission.patrol;
 say('Warning','Control',2);tickReturnFlight(8);`);
 assert.ok(run("!state.homeHeard&&radio.line==='Warning'"));
 run(`radio=null;let busy=true;AudioDeck.isSpeaking=()=>busy;
 tickReturnFlight(.05);tickReturnFlight(12)`);
 assert.ok(run("!state.homeHeard&&radio.line===homewardCalls[0][2]"));
 run(`busy=false;updateRadio(.05);busy=true;tickReturnFlight(.05)`);
 assert.ok(run("state.homeHeard===1&&radio.line===homewardCalls[1][2]"));
 run(`say('Cleared','Control');busy=false;updateRadio(.05);dockAt(obj())`);
 assert.ok(run("homewardCue().id===1&&cinema.frames[0].line===homewardCalls[1][2]"));
 settlement(run);
});
