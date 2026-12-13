import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function visit(){
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:3,system:'Magellan',port:'Mactan Base',wayfarerSurvey:1,
   lanternFour:true,beckfordDestroyed:true});
 p.mission={source:'story',index:3,departureRevision:2,step:5,n:0,system:p.system,refugeLine:1};
 spawnLocal();showOutlawRoom();
 const report=()=>availablePortReports().find(r=>r.id==='beckford-enquiry');
 const desk=k=>outlawRoomAction(k);
 const resume=()=>{const serial=JSON.stringify(p);readStore=()=>JSON.parse(serial);startPilot('classic')};`);
 return run;
}

test('only the lookout can send a report, after Mair talks about her father',()=>{
 const run=visit();
 run(`desk('desk');desk('wire')`);
 assert.ok(run("!p.lanternInquiry&&!lanternDeskSlip(0).includes('refuge:wire')"));
 run(`desk('desk');desk('next');desk('carry');
 p.lanternAcknowledged=5;p.lanternMissing=['cutter2'];p.resoluteBoatCrews=3;
 desk('desk');`);
 assert.ok(run('!p.lanternInquiry'));
 assert.match(run('lanternDeskSlip(1)'),/Saw your flash.*one line open.*3 lifeboat crews.*refuge:wire/);
 run(`desk('wire');resume();desk('carry');desk('next');`);
 assert.ok(run('p.mission.refugeLine===2&&p.mission.seatPress.atDesk&&p.lanternInquiry.route==="wire"'));
 assert.match(run('report().body.join(" ")'),/3 crews from the Resolute/);
 assert.doesNotMatch(run('JSON.stringify(report())'),/Rook|Kade|Lantern|Mair|Van Esch/);
 assert.equal(run('p.log.filter(x=>x.includes("harbour wire")).length'),1);
 run('p.beckfordLedger=true');
 assert.match(run('reportNote(report())'),/after we sent/);
 assert.doesNotMatch(run('report().body.join(" ")'),/log is safe/);
 assert.match(run("notebookNote({type:'station',system:'Magellan',name:'Mactan Base'})"),/5 flashes.*harbour wire/);
});

test('carrying the slip to Tobin keeps the enquiry private and survives either conversation',()=>{
 for(const reply of ['quiet','tell']){
  const run=visit();
  run(`desk('next');desk('desk')`);
  assert.match(run('lanternDeskSlip(0)'),/running lights.*pressure door/);
  run(`desk('carry');desk('desk');resume();
  p.system='Leeds';p.port='Leeds';p.mission={source:'story',index:3,departureRevision:2,step:7,n:0,system:p.system,refugeLine:3};
  spawnLocal();showOutlawRoom();`);
  assert.ok(run('!report()&&!p.lanternInquiry.delivered'));
  run(`desk('${reply}');while(roomDialogue('tobin')[p.mission.refugeLine]!=='box')desk('next');
  const delivery=ui.innerHTML;showOutlawRoom();`);
  assert.match(run('delivery'),/Els Venn/);
  assert.equal(run('p.log.filter(x=>x.includes("taking my slip")).length'),1);
  run(`while(outlawRoom())desk('next');p.chapter=4;`);
  assert.ok(run('!report()&&p.tobinGift&&p.lanternInquiry.delivered'));
  assert.match(run("reportNote(availablePortReports().find(r=>r.id==='beckford'))"),/Els Venn.*weather sheet/);
 }
});

test('walking away leaves the lookout’s page blank, and the station log is never assumed',()=>{
 const run=visit();
 run(`desk('next');desk('desk');desk('desk');desk('wire');`);
 assert.ok(run('!report()&&!p.lanternInquiry'));
 run(`p.beckfordLedger=true;desk('desk');desk('wire')`);
 assert.match(run('report().body.join(" ")'),/pressure lock.*station log is safe/);
});

test('a broken transmission is waiting beside the tool tin and survives a return to the shop',()=>{
 const run=visit();
 run(`p.resoluteBoatCrews=2;desk('next');desk('desk');desk('wire');desk('desk');
 p.lanternGalleryBurned=true;relayLanternReply();
 p.system='Leeds';p.port='Leeds';
 p.mission={source:'story',index:3,departureRevision:2,step:7,n:0,system:p.system,greyhavenArrival:{calls:[],heard:[]},refugeLine:3};
 spawnLocal();const oldCash=p.credits;showOutlawRoom();desk('quiet');
 while(roomDialogue('tobin')[p.mission.refugeLine]!=='box')desk('next');
 const atCounter=ui.innerHTML;desk('tin');const inspecting=ui.innerHTML;desk('tin');resume();`);
 assert.match(run('atCounter'),/Three taps on the infirmary/);
 assert.doesNotMatch(run('inspecting'),/Three taps/);
 assert.match(run('ui.innerHTML'),/Three taps on the infirmary/);
 assert.ok(run('p.credits===oldCash+25000&&p.lanternInquiry.relay==="counter"'));
});

test('Ada’s signal waits for a working wire and confirms only the patients who boarded',()=>{
 for(const burned of [true,false]){
  const run=visit();
  run(`p.resoluteBoatCrews=2;p.wardLaunch={mask:5,patched:5,sent:true};p.lanternGalleryBurned=${burned};
   desk('next');desk('desk');desk('wire');resume();`);
  assert.match(run('report().body.join(" ")'),/three taps/);
  assert.doesNotMatch(run('JSON.stringify(report())'),/Ada|cook|twins/);
  run('relayLanternReply()');
  assert.equal(run('!!p.wardLaunch.answered'),!burned);
  if(burned){
   assert.doesNotMatch(run('lanternInquiryNote()'),/cook/);
   run('relayLanternReply(true)');
  }
  assert.match(run('lanternInquiryNote()'),/Three taps.*Ada.*cook.*twins/);
  assert.doesNotMatch(run('lanternInquiryNote()'),/boots/);
  assert.match(run('wardReport()'),/Ada got them across/);
 }
});

test('the sealed enquiry reaches Tobin with a reply for boat two and stays off the wire',()=>{
 const run=visit();
 run(`p.resoluteBoatCrews=1;p.wardLaunch={mask:2,patched:2,sent:true};desk('next');desk('desk');desk('carry');desk('desk');
 p.system='Leeds';p.port='Leeds';p.mission={source:'story',index:3,departureRevision:2,step:7,n:0,system:p.system,refugeLine:3};
 spawnLocal();showOutlawRoom();desk('quiet');
 while(roomDialogue('tobin')[p.mission.refugeLine]!=='box')desk('next');
 resume();`);
 assert.match(run('ui.innerHTML'),/Els Venn.*Ada.*boots/);
 assert.doesNotMatch(run('lanternInquiryNote()'),/cook|twins/);
 assert.ok(run('p.wardLaunch.answered&&!report()'));
});
