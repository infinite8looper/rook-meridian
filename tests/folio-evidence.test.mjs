import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
import {game} from './helpers/legacy-game.mjs';

test('the nurse calls the displayed names and the tape counter follows the installed edit',()=>{
 const run=game(),takes=JSON.parse(readFileSync('assets/voice-takes.json','utf8'));
 const rows=JSON.parse(readFileSync('assets/voice-catalog.json','utf8')).filter(r=>r.scene==='ward-transfer');
 assert.equal(rows.length,6);
 const patients=new Set(),nurses=new Set();
 for(const [i,row] of rows.entries()){
  const track=run('wardTrack('+i+')'),name=run('DisplayNames.text(wardTransfers['+i+'][0])');
  const key=run('VoiceBank.key(wardTrack('+i+').line,wardRecorder)');
  const clip=run('VoiceBank.clips['+JSON.stringify(key)+']');
  const mix=takes[basename(clip)];
  assert.equal(row.key,key);
  assert.equal(row.text,track.line);
  assert.ok(mix.cast[0].text.endsWith(name+'?'));
  assert.equal(mix.cast[1].text,track.response);
  assert.equal(mix.text,row.text);
  assert.equal(mix.cast[0].speaker,'Infirmary nurse');
  assert.equal(mix.cast[1].speaker,i===5?'Infirmary nurse':name);
  nurses.add(mix.cast[0].reference_sha256);
  if(i===5)nurses.add(mix.cast[1].reference_sha256);
  else patients.add(mix.cast[1].seed);
  assert.deepEqual(Array.from(run('wardTimes['+i+']')),[mix.seconds,mix.response]);
  assert.deepEqual(mix.knocks,i===5?Array.from(run('wardKnocks')):[]);
  assert.ok(readFileSync(clip).length>30000);
 }
 assert.equal(nurses.size,1);
 assert.equal(patients.size,5);
 const intro=run("VoiceBank.clips[VoiceBank.key(wardSpool.lore,'Ship computer')]");
 assert.equal(takes[basename(intro)].text,run('wardSpool.lore'));
 run("p.artifacts[wardSpool.id]={};prefs.voice=false");
 assert.ok(run("wardTranscript().includes('Mina Sol')&&!wardTranscript().includes('wardroll:play')"));
});

test('the posting route and who identified the voice select five distinct installed messages',()=>{
 const run=game(),takes=JSON.parse(readFileSync('assets/voice-takes.json','utf8'));
 const files=new Set();
 for(const [route,guided,letter] of [['laundry',false,'steam'],['ivers',true,'ask'],['ivers',false,'found']]){
  run(`p.folioStudy={source:'tape',guided:${guided}};p.wardPost={to:'${route}'};`);
  assert.ok(run(`wardLetter('outgoing')===wardLetters.${letter}&&!wardLetter('reply')`));
  run("receiveWardPost('Cedar Harbor')");
  assert.ok(run(`wardLetter('reply')===wardLetters.${route}`));
  for(const side of ['outgoing','reply']){
   const [speaker,line]=run(`wardLetter('${side}')`);
   const clip=run(`VoiceBank.clips[VoiceBank.key(${JSON.stringify(line)},${JSON.stringify(speaker)})]`);
   assert.equal(takes[basename(clip)].text,line);
   assert.ok(readFileSync(clip).length>30000);
   files.add(clip);
  }
 }
 assert.equal(files.size,5);
});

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
 assert.ok(run("heard.length===4&&heard[3][1]===rescueTalk.dutybook[1]&&ui.innerHTML.includes('six occupied beds')&&ui.innerHTML.includes('Nurse reading names')"));
 run("act('file');restore()");
 assert.ok(run("lairLine('lab')==='answer'&&p.mission.readerCue==null&&p.folioStudy.source==='tape'&&!p.folioStudy.guided&&folioLog().includes('second cut')"));
});
test('the crew can demonstrate either clue and the saved log credits them',()=>{
 for(const source of ['print','tape']){
  const run=reader(source);run("heard.length=0;act('next');restore()");
  assert.ok(run("!p.folioStudy&&p.mission.readerGuided"));
  if(source==='print')assert.ok(run("p.mission.readerTurn===2&&ui.innerHTML.includes('Lamp aligned')"));
  else assert.ok(run("p.mission.readerCue===1&&heard.length===1&&heard[0][1]===rescueTalk.dutybook[1]"));
  run("act('file');restore()");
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
 assert.equal(run("waypointRecords().length"),0);
});

test('the search marker survives Continue, respects sensor range and leaves a pilot’s own fix alone',()=>{
 for(const manual of [true,false]){
  const run=reader('tape');
  run(`act('cue1');act('file');p.chapter=13;p.mission=null;p.system='Alaska';
   p.visited.push('Alaska');p.port=null;spawnLocal();enterFlight();
   flight.pos=frostlineReturnGate.slice();
   if(${manual})createWaypoint(wardSearchFix());
   page='log';openPage=()=>{};traceWardTransfer();save();startPilot('classic');
   const mark=world.find(e=>e.waypointKey),wardWreck=world.find(e=>e.artifact===wardSpool.id);
   mode='flight';focusId=mark.id;followWardSignal();`);
  assert.equal(run("mark.name"),manual?'Waypoint 1':'Ward transmission');
  assert.ok(run("waypointRecords().length===1&&target()===mark&&!wardSignalContact()&&sensorAction(mark,97000)[2]"));
  run("flight.pos=mark.pos.slice();flight.sequence={};followWardSignal()");
  assert.ok(run("target()===mark&&sensorAction(mark,0)[2]"));
  run("flight.sequence=null;followWardSignal()");
  assert.ok(run("target()===wardWreck&&flight.auto===wardWreck.id&&sensorAction(wardWreck,320)[2]"));
  run("flight.pos=V.add(wardWreck.pos,[0,0,80]);p.cargo.Water=holdSize()");
  assert.ok(run("sensorAction(wardWreck,80)[2]"));
  run("delete p.cargo.Water;collect(true);updateSalvageTractor(2)");
  assert.ok(run("p.cargo[wardSpool.name]===1&&!wardSearchMarker(mark)"));
  assert.equal(run("waypointRecords().length"),Number(manual));
 }
});

test('the mine chart and both legs of the Frostline freight cut agree on where ice can grow',()=>{
 const run=reader('tape');
 run("p.mission=null;p.system='Alaska';p.prisonSurvey=1;spawnLocal();enterFlight()");
 assert.ok(run(`frostlineFreightCut.every(c=>{
  const along=V.unit(V.sub(c.end,c.start)),side=V.unit(V.cross(along,[0,1,0]));
  return chartMiningFields().some(f=>f.voids?.includes(c))&&
   !prisonIceClear(V.add(c.pos,V.mul(side,c.radius+35)),100)&&
   prisonIceClear(V.add(c.pos,V.mul(side,c.radius+120)),100);
 })`));
 assert.ok(run(`const anchorage=world.find(e=>e.kind==='planet');
  const paths=[V.add(frostlineReturnGate,[85,-493,-350]),navigationPoint(anchorage)];
  paths.every((end,i)=>Array.from({length:101},(_,j)=>V.mix(i?wardSpool.pos:wardSearchFix(),end,j/100)).every(q=>!prisonIceClear(q,0)))`));
});

test('the missing receipt follows the six names through a cargo sale, save and first subsequent landing',()=>{
 for(const choice of ['laundry','ivers']){
  const run=reader('tape');
  run(`act('cue1');act('file');p.chapter=13;p.mission=null;
   ui.querySelector=()=>null;page='log';wardRollAction('open');const locked=page==='log';
   p.artifacts[wardSpool.id]={system:'Alaska'};delete p.cargo[wardSpool.name];
   wardRollAction('open');const selected=notebookChoice;
   wardRollAction('5');wardRollAction('6');wardRollAction('later');`);
  assert.ok(run("locked&&selected===wardRollKey&&page==='notebook'&&wardTranscript().includes('Two knocks')&&!p.wardPost"));
  run(`wardRollAction('${choice}');wardRollAction('${choice==='laundry'?'ivers':'laundry'}');
   startPilot('classic');`);
  assert.equal(run('p.wardPost.to'),choice);
  assert.ok(run("!p.wardPost.reply&&wardTranscript().includes('In transit')&&p.artifacts[wardSpool.id].bed===5"));
  run("receiveWardPost('Hearth');receiveWardPost('Wrong port');save();startPilot('classic')");
  assert.ok(run("p.wardPost.reply==='Hearth'&&folioLog().includes('Read the reply')"));
  assert.match(run('wardTranscript()'),choice==='laundry'?/my brother/:/six corrections/);
  assert.match(run('wardInbox()'),/Read the reply about Lio March/);
  run("stationPage('concourse');wardRollAction('inbox')");
  assert.ok(run("page==='notebook'&&notebookChoice===wardRollKey&&wardBed()===5&&p.wardPost.read&&!wardInbox()"));
  run("startPilot('classic')");
  assert.ok(run("!wardInbox()&&folioLog().includes('Read the reply')"));
 }
});

test('the transfer magazine is readable in Free Flight without a forged presidential correspondence',()=>{
 const run=game();
 run(`p=newPilot('free');p.artifacts={[wardSpool.id]:{system:'Alaska'}};
  ui.querySelector=()=>null;page='notebook';notebookChoice=wardRollKey;wardRollAction('2');wardRollAction('ivers');
  const draws=[],turntable={mesh(...row){draws.push(row)}},parts=Items.transferParts();
  const reel=notebookModel({type:'artifact',id:wardSpool.id,name:wardSpool.name},turntable);
  const item=Items.commodity({artifact:true,name:wardSpool.name});`);
 assert.ok(run("!p.wardPost&&wardTranscript().includes('miss the tide')&&!wardTranscript().includes('Send to Ivers')"));
 assert.ok(run("reel.mesh.p.length+parts.reels.concat(parts.lights).reduce((a,b)=>a+b.mesh.p.length,0)===item.p.length&&item.p.length>9000&&item.p.every(Number.isFinite)&&item.n.length===item.p.length"));
 run(`function sample(){draws.length=0;reel.extra();return [draws.findIndex(r=>r[0]==='ward-lit')-2,draws[0][4],draws[1][4]]}
  const initial=sample();wardRollAction('5');const start=sample();
  gameClock+=.375;const mid=sample();gameClock+=1;const end=sample();`);
 assert.deepEqual(Array.from(run('[initial[0],start[0],mid[0],end[0]]')),[2,2,4,5]);
 assert.ok(run("JSON.stringify(initial)===JSON.stringify(start)&&JSON.stringify(mid[1])!==JSON.stringify(end[1])&&JSON.stringify(mid[2])!==JSON.stringify(end[2])"));
});

test('the crew can file either source straight from a restored partial reading',()=>{
 for(const source of ['print','tape']){
  const run=reader(source);
  run("act(p.lairReading==='print'?'turn':'cue0');restore()");
  assert.match(run('ui.innerHTML'),/data-action="lair:crew"/);
  run("act('crew');restore()");
  assert.ok(run("p.folioStudy.guided&&p.folioStudy.source===p.lairReading&&p.cellCustody==='Senet'"));
  assert.equal(run("lairLine('lab')"),source==='print'?'corner':'answer');
 }
});
