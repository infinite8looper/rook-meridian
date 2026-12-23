import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function desk(){
 const {run}=game({storage:new Map()});
 run(`mountViewer=()=>{};renderPortVista=()=>{};ui.querySelector=()=>null;
 const tap=k=>doAction('nightList:'+k);
 const hear=()=>['hear0','hear1','hear2'].forEach(tap);
 const correct=()=>['set01','set12','set20','send'].forEach(tap);
 const visit=()=>{p.port='Manhattan';spawnLocal();stationPage('concourse')};
 const openList=()=>{stationPage('concourse');tap('start')};
 p=newPilot('classic');Object.assign(p,{system:'New York',port:ferryName,chapter:11,greyfinPost:'open',
  wardRecorder:'Vigil',downriverBoats:{escaped:[0,1,2],lost:[]}});
 spawnLocal();stationPage('concourse')`);
 return run;
}

test('only the pilot with a returned ward recorder and a boat ledger gets the list',()=>{
 const r=desk();
 assert.match(r('ui.innerHTML'),/nightList:start/);
 for(const state of ["slot:'free'","chapter:10","wardRecorder:'Kade'","port:'Buffalo Base'","downriverBoats:null","downriverBoats:{escaped:true,lost:[]}"]){
  assert.ok(r(`(()=>{const previous={...p};Object.assign(p,{${state}});tap('start');const ok=!p.downriverDesk&&!nightListInvitation();p=previous;return ok})()`));
 }
 assert.ok(r("p.chapter=13;visit();tap('start');!!p.downriverDesk"));
 assert.ok(r("Object.values(nightListLines).every(line=>VoiceBank.clips[VoiceBank.key(line,'Ellis Ward')])"));
});

test('the board keeps a draft, displaces a duplicate, rejects drill order and sends only once',()=>{
 const r=desk();
 r("tap('start');tap('set01');tap('send')");
 assert.equal(r('p.downriverDesk.seats[0]'),null);
 r("tap('hear0');tap('set00');doAction('slot:classic');openList()");
 assert.equal(r('p.downriverDesk.seats[0]'),0);
 r("hear();tap('set10')");
 assert.equal(r('p.downriverDesk.seats[0]'),null);
 r("tap('set11');tap('set00');tap('set22');tap('send')");
 assert.ok(r('p.downriverDesk.missed&&!p.downriverDesk.sent'));
 assert.match(r('ui.innerHTML'),/Nothing sent/);
 r("correct();tap('read0');tap('set00');tap('send')");
 assert.ok(r('p.downriverDesk.sent&&!p.downriverDesk.read&&p.downriverDesk.seats[0]===1'));
 assert.doesNotMatch(r('vigilRescueLog()'),/little boy/);
 r("visit();tap('start');tap('read0');doAction('slot:classic');openList()");
 assert.match(r('ui.innerHTML'),/little boy/);
 assert.doesNotMatch(r('ui.innerHTML'),/nine minutes/);
 r("tap('read1');tap('read2');tap('read2');stationPage('concourse')");
 assert.equal(r('p.downriverDesk.read'),7);
 assert.doesNotMatch(r('ui.innerHTML'),/nightList:start/);
 assert.match(r('ui.innerHTML'),/greyfinPost:clock/);
 assert.match(r('vigilRescueLog()'),/nine minutes/);
 assert.equal(r('p.greyfinPost'),'open');
});

test('all eight evacuation outcomes follow the actual launch IDs in any arrival order',()=>{
 const r=desk();
 for(let i=0;i<8;i++){
  const escaped=[2,0,1].filter(n=>i&(1<<n)),lost=[0,1,2].filter(n=>!escaped.includes(n));
  r(`delete p.downriverDesk;p.downriverBoats=${JSON.stringify({escaped,lost})};visit();tap('start');hear();correct();tap('read0');tap('read1');tap('read2')`);
  for(const [j,boat] of [1,2,0].entries()){
   const html=r('nightListReport('+j+',downriverReturns())');
   assert.match(html,escaped.includes(boat)?/Through the gate/:/Search open/);
   assert.match(html,(escaped.includes(boat)?[/little boy/,/nine minutes/,/kettle/]:[/oilskins/,/raft/,/kitchen/])[j]);
  }
 }
});

test('a contradictory list and a missing return trigger a check, never a false arrival or loss',()=>{
 const r=desk();
 r("p.downriverBoats={escaped:[2,0],lost:[0]};openList();hear();correct()");
 assert.equal((r('ui.innerHTML').match(/Check requested/g)||[]).length,2);
 assert.doesNotMatch(r('downriverBoatLog()'),/Dipper|Linnet/);
 assert.match(r('downriverBoatLog()'),/Little May/);
});

test('only a confirmed loss opens the rope room, and each recording gets its own reply',()=>{
 for(const choice of ['watch','captain']){
  const r=desk(),first=choice==='watch'?'captain':'watch';
  r(`visit();tap('start');hear();correct();tap('read0');tap('read1');tap('read2');
    const desk=p.downriverDesk;
    const openRope=()=>{tap('captain');tap('watch');tap('strip')};
    openRope();`);
  assert.ok(r("!desk.ropeRoom&&!ropeRoomReady()"));
  r("p.downriverBoats.lost=[2];openRope()");
  assert.ok(r("!desk.ropeRoom&&!ropeRoomReady()"));
  r("p.downriverBoats.escaped=[0,1];openList();tap('"+first+"');tap('strip')");
  assert.ok(r("!desk.ropeRoom.sent&&nightListInvitation()"));
  r("doAction('slot:classic');openList();tap('"+choice+"');tap('strip');openRope()");
  assert.equal(r("p.downriverDesk.ropeRoom.sent"),choice);
  assert.ok(r("!nightListInvitation()&&p.greyfinPost==='open'"));
  r("receiveRopePost('Manhattan')");
  assert.ok(r('!p.downriverDesk.ropeRoom.reply'));
  r("receiveRopePost('Battleship Night Ferry');receiveRopePost('Fort Bush')");
  assert.equal(r('p.downriverDesk.ropeRoom.reply'),'Battleship Night Ferry');
  assert.match(r('nightListLog()'),choice==='watch'?/one hand in a pocket/:/whole class answered/);
  assert.match(r('nightListLog()'),/Boat lost · Search open/);
  assert.ok(r("['captain','watch'].every(id=>{const [speaker,line]=ropeRoomStrip(id);return VoiceBank.clips[VoiceBank.key(line,speaker)]})"));
 }
});

test('the lamp and tow stay with their own boats through the crossing, log and family replies',()=>{
 const r=desk();
 r(`const escape={evacuated:[2,0,1],lost:['strider','block0'],prisonEscape:{linnet:{outcome:'guided'},may:{outcome:'free',stop:[7,8,9]}}};
  p.downriverBoats=downriverManifest(escape);
  save();startPilot('classic');openList();hear();correct()`);
 assert.ok(r("p.downriverBoats.mayTowed===true&&!p.downriverBoats.may"));
 assert.match(r("downriverBoatLog()"),/Two flashes for Linnet.*Little May when the tractor/);
 r("visit();openList();tap('read0')");
 assert.match(r("nightListLog()"),/pilot with the lamp/);
 assert.doesNotMatch(r("nightListLog()"),/reel that stuck/);
 r("tap('read1');save();startPilot('classic')");
 assert.match(r("nightListLog()"),/reel that stuck/);
 r("p.downriverBoats.lost=[1,2]");
 assert.doesNotMatch(r("nightListLog()+downriverBoatLog()"),/pilot with the lamp|reel that stuck|Two flashes|tractor went slack/);
 r("p.downriverBoats={escaped:[1,2],lost:[0]}");
 assert.doesNotMatch(r("nightListLog()+downriverBoatLog()"),/pilot with the lamp|reel that stuck|Two flashes|tractor went slack/);
});

test('Ward can send the list once without marking the recordings heard',()=>{
 const r=desk();
 r("openList();tap('hear0');tap('set00')");
 assert.match(r('ui.innerHTML'),/nightList:verify/);
 r("tap('verify');tap('verify')");
 assert.ok(r("p.downriverDesk.sent&&p.downriverDesk.heard===1&&p.downriverDesk.seats.join()==='1,2,0'"));
 assert.doesNotMatch(r('ui.innerHTML'),/nightList:verify/);
});

test('Night Ferry offers Ward first, then Hearth can collect all outstanding replies in one visit',()=>{
 const r=desk();
 r("openList();tap('collect')");
 assert.match(r('ui.innerHTML'),/nightList:verify.*<details class="section"><summary>Optional .*nightList:hear0/s);
 r("tap('verify');tap('collect')");
 assert.ok(r("p.downriverDesk.sent&&!p.downriverDesk.heard&&!p.downriverDesk.read"));
 assert.doesNotMatch(r('ui.innerHTML'),/nightList:collect/);
 r("visit();tap('start');tap('read0');doAction('slot:classic');openList()");
 assert.match(r('ui.innerHTML'),/nightList:collect/);
 r("tap('collect');tap('collect');doAction('slot:classic')");
 assert.ok(r("p.downriverDesk.read===7&&!nightListInvitation()&&p.greyfinPost==='open'"));
 assert.match(r('nightListLog()'),/little boy.*nine minutes.*kettle/s);
});

test('the search crew can plot Linnet directly or take over an unfinished course',()=>{
 for(const retry of [false,true]){
  const r=desk();
  r(`p.downriverBoats={escaped:[0,2],lost:[1],linnet:{outcome:'missing',fix:[68138,990,34170]}};
     visit();tap('start');tap('verify');tap('collect')`);
  assert.match(r('ui.innerHTML'),/nightList:plot.*<details class="section"><summary>Optional .*nightList:profile/s);
  if(retry){
   r("tap('profile');tap('echo'+linnetEchoes().findIndex(e=>e.side));doAction('slot:classic');openList()");
   assert.ok(r('p.downriverDesk.redo&&!p.downriverDesk.dispatch'));
  }
  r("tap('plot');tap('plot');doAction('slot:classic')");
  assert.ok(r("!p.downriverDesk.redo&&p.downriverDesk.dispatch.join()===linnetEchoes().find(e=>!e.side&&!e.rise).pos.join()"));
  assert.ok(r("!p.downriverDesk.answer&&p.downriverBoats.linnet.outcome==='missing'"));
  r("receiveLinnetPost(ferryName)");
  assert.match(r('nightListLog()'),/yard clinic/);
 }
});
