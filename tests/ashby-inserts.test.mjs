import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function briefing(){
 const run=game(true);
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 p=newPilot('classic');p.chapter=1;p.port='Manhattan';p.hearthConcern='lonner';p.wardReply='warn';
 spawnLocal();stationPage('bar');startMission('story',1);
 const finishRoom=()=>{const a=p.mission.ashby;
 while(a.line<ashbyDialogue(a.room).length-1)ashbyAction('next')};`);
 return run;
}

test('the nurse question gets an immediate answer without changing a bookmarked exchange',()=>{
 const run=briefing();
 assert.ok(run(`ashbyDialogue('bar')[2][1].startsWith('Two breakfasts')`));
 run(`delete p.ashbyOldOrder;p.mission.ashby.line=2;showAshbyRoom()`);
 assert.ok(run(`ui.innerHTML.includes(hearthConcerns.lonner.callback)`));
 run(`ashbyAction('later');startMission('story',1);ashbyAction('next')`);
 assert.ok(run("ui.innerHTML.includes('Two breakfasts')"));
});

test('callbacks do not shift the hardware shots and leaving the table retires the camera',()=>{
 const run=briefing();
 for(const concern of ['lonner','ship',null])for(const ward of ['warn','crew',null]){
  const ids=run(`p.hearthConcern=${JSON.stringify(concern)};p.wardReply=${JSON.stringify(ward)};
   ashbyDialogue('bar').map(([,line])=>ashbyProp('bar',line)).filter(Boolean).join(',')`);
  // Kade's last line, about his surrender, belongs to her face.
  assert.equal(ids,'scan,crossing');
 }
 run(`while(!ashbyInsert)ashbyAction('next');
 ashbyInsert.elapsed=4;ashbyAction('next')`);
 assert.ok(run("ashbyInsert.id==='crossing'&&ashbyInsert.elapsed===4"));
 run("ashbyAction('later')");
 assert.ok(run('!ashbyInsert&&!p.mission'));
 run("startMission('story',1)");
 assert.ok(run("ashbyInsert.id==='crossing'&&ashbyInsert.elapsed===0"));
 run("stationPage('concourse')");
 assert.ok(run('!ashbyInsert&&!p.mission.ashby.open'));
});

test('the pilot log waits for Lonner’s answer, the marked row and the private transmission',()=>{
 const run=briefing();
 run("finishRoom();ashbyAction('accept');launch();finishRoom()");
 assert.ok(run("ashbyInsert.id==='manifest'&&!ashbyLogEntry().includes('circled')"));
 run("ashbyAction('windows')");
 assert.ok(run('!ashbyLogEntry().includes(ashbyQuestions.windows.reply)'));
 run("ashbyAction('next')");
 assert.ok(run('ashbyLogEntry().includes(ashbyQuestions.windows.reply)'));
 run("ashbyAction('next')");
 assert.ok(run("ashbyInsert.id==='lift'"));
 run("finishRoom();ashbyAction('follow')");
 assert.ok(run("!ashbyInsert&&!ashbyLogEntry().includes('circled')"));
 run("finishRoom()");
 assert.ok(run("ashbyInsert.id==='mark'&&ashbyLogEntry().includes('circled')&&!ashbyLogEntry().includes('sent Kade')"));
 run("ashbyAction('leave')");
 assert.ok(run("!ashbyInsert&&ashbyLogEntry().includes('sent Kade')"));
});

test('lift doors move apart, hold and close on the same physical track',()=>{
 const {mesh,travel}=game()('HearthLift');
 for(const side of ['car','left','right','wall']){
  const m=mesh(side);
  assert.ok(m.p.length>90&&m.p.length===m.n.length&&m.p.length===m.e.length*3);
  assert.ok(m.p.every(Number.isFinite)&&m.uv.every(t=>t>=0&&t<=1));
 }
 assert.equal(travel(0),0);assert.equal(travel(2),1);assert.equal(travel(5.3),0);
 for(let i=1;i<540;i++){
  const d=travel(i/100)-travel((i-1)/100);
  assert.ok(Math.abs(d)<.012&&(i<300?d>=0:d<=0));
 }
});
