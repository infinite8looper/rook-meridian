import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function reader(source){
 const run=game(true);
 run(`mountViewer=()=>{};const saves=new Map(),heard=[];
 localStorage.getItem=k=>saves.get(k)||null;localStorage.setItem=(k,v)=>saves.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Minor',port:'Toledo',juniperSurvey:1,
  archFolio:true,cellCustody:'Senet',mission:{source:'story',index:11,step:4,system:'Omicron Minor',lairRevision:1,lairLine:'choose'}});
 spawnLocal();stationPage('lair');
 const restore=()=>{startPilot('classic');stationPage('lair')};
 const act=a=>lairAction(a);
 AudioDeck.speak=(line,speaker)=>heard.push([speaker,line]);
 act('${source}');act('next');`);
 return run;
}
test('Senet’s print keeps its orientation through Continue and the reader accepts only the open edge',()=>{
 const run=reader('print');
 run("act('cue1');act('sound');act('turn');act('file');restore()");
 assert.ok(run("lairLine('lab')==='negative'&&p.mission.readerTurn===1&&!p.folioStudy&&ui.innerHTML.includes('Break at the right')"));
 run("act('turn');restore();act('file');act('file');restore()");
 assert.ok(run("lairLine('lab')==='corner'&&!p.mission.readerTurn&&p.folioStudy.source==='print'&&!p.folioStudy.guided&&folioLog().includes('Half a turn')"));
 run("act('next');act('next')");
 assert.equal(run("lairLine('lab')"),'sound');
});
test('each ward cut uses the prison recording, stays transcribed on restore and needs a deliberate press to replay',()=>{
 const run=reader('tape');
 run("act('turn');act('file');act('cue3');heard.length=0;act('cue2');restore()");
 assert.ok(run("lairLine('lab')==='recorder'&&p.mission.readerCue===2&&!p.folioStudy&&ui.innerHTML.includes('duty book')"));
 assert.ok(run("heard.length===1&&heard[0][1]===rescueTalk.files[1]"));
 run("act('file');act('cue0');act('cue0');act('file')");
 assert.ok(run("heard.length===3&&heard[2][1]===rescueTalk.wardWatch[1]&&!p.folioStudy&&ui.innerHTML.includes('service channel')"));
 run("act('cue1');restore()");
 assert.ok(run("heard.length===4&&heard[3][1]===rescueTalk.dutybook[1]&&ui.innerHTML.includes('six occupied beds')"));
 run("act('file');restore()");
 assert.ok(run("lairLine('lab')==='answer'&&p.mission.readerCue==null&&p.folioStudy.source==='tape'&&!p.folioStudy.guided&&folioLog().includes('second cut')"));
});
test('the crew can demonstrate either clue and the saved log credits them',()=>{
 for(const source of ['print','tape']){
  const run=reader(source);run("act('next');restore()");
  assert.ok(run("p.folioStudy.guided&&p.folioStudy.source===p.lairReading&&p.cellCustody==='Senet'&&!p.folioAwake"));
  assert.equal(run("lairLine('lab')"),source==='print'?'corner':'answer');
 }
});
test('after the campaign Ivers’s unfinished roll points to the launch without handing out the spool',()=>{
 const run=reader('tape');
 run(`act('cue1');act('file');const pages=[];openPage=key=>pages.push(key);
  page='log';traceWardTransfer();`);
 assert.equal(run('pages.length'),0);
 run(`p.chapter=13;p.mission=null;p.visited.push('Alaska');traceWardTransfer()`);
 assert.ok(run("pages[0]==='map'&&mapChoice==='Alaska'&&chart.level==='sector'&&!waypointRecords().length"));
 run(`p.system='Alaska';p.port=null;spawnLocal();enterFlight();mode='menu';page='log';
  const wreck=world.find(e=>e.artifact===wardSpool.id);traceWardTransfer();traceWardTransfer();`);
 assert.ok(run("chart.level==='local'&&waypointRecords().length===1&&dist(chartSelectedContact().pos,wreck.pos)===320&&!p.artifacts[wardSpool.id]"));
 run(`flight.pos=V.add(wreck.pos,[0,0,60]);recoverArtifact(wreck);
  const loose=world.find(e=>e.artifactCase===wardSpool.id);
  collectArtifact(loose);delete p.cargo[wardSpool.name];`);
 assert.ok(run("p.artifacts[wardSpool.id]&&!canTraceWardTransfer()&&folioLog().includes('roll call')&&!folioLog().includes('wardTransfer')"));
});
