import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

// Land on the carrier and let the actual script choose the frame order.
// The pilot is saved to a private slot via save() and restored via startPilot().
function handoff(overrides={}){
 const run=game(true);
 run(`
  mountViewer=()=>{};
  const slateWrites=new Map();
  localStorage.getItem=key=>slateWrites.get(key)??null;
  localStorage.setItem=(key,value)=>slateWrites.set(key,value);
  p=newPilot('classic');
  Object.assign(p,{port:null,chapter:1,system:'New York',ashbyQuestion:'windows',ashbyClearance:true});
  p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(s=>s.ashbyHandoff),
   system:p.system,n:0,prisoner:true,wardRelieved:true,ashbyRevision:9,...${JSON.stringify(overrides)}};
  spawnLocal();enterFlight();
  const atArrival=p.credits;
  dockAt(receivingShip());
  const slateFrame=()=>cinema.frames[cinema.index];
  const slateSaved=()=>JSON.parse(slateWrites.get(slotKey('classic')));
  function slateReload(){
   save();startPilot('classic');
  }
  function untilSigning(){
   while(cinema&&!slateFrame().signsCustody)advanceScene();
  }
 `);
 return run;
}

function assertDeposit(run,{bounty=5800,advance=0,prior=0}={}){
 const cue=run('custodyReceiptCue()');
 assert.ok(cue,'signed docket insert expected');
 assert.equal(cue.age,run('cinema.age'));
 assert.equal(run('backdrop.style.display'),'none');
 const {signed,bounty:shown,bonus,advance:recovered,paid}=cue;
 assert.equal(signed,true);
 assert.equal(shown,bounty);
 assert.equal(bonus,800);
 assert.equal(recovered,advance);
 assert.equal(cue.prior,prior);
 assert.equal(paid,bounty+800-advance-prior);
 assert.equal(run('p.credits-atArrival'),paid);
 assert.equal(run('p.mission.balancePaid'),prior+paid);
 assert.ok(run('p.mission.custodySigned&&p.concordClearance&&!p.mission.prisoner'));
}

function assertClosed(run,deposit){
 assert.equal(run('custodyReceiptCue()'),null);
 assert.ok(run("mode==='station'&&p.chapter===2&&!p.mission&&p.concordClearance"));
 assert.equal(run('p.credits-atArrival'),deposit);
}

test('the signing insert follows pending calls, holds through the bonus and ends on Ward',()=>{
 for(const reports of [[],['dispatch'],['dispatch','leave'],['credit','dispatch','leave']]){
  const run=handoff({slateDispatch:true,transport:{reports}});
  const pending=['credit','dispatch','leave'].filter(k=>!reports.includes(k));
  if(pending.length){
   run('cinema.age=2.5;cinema.deckAge=2.5;slateReload()');
   assert.ok(run('cinema.index===0&&cinema.age===2.5&&cinema.deckAge===2.5'));
  }
  assert.deepEqual(Array.from(run('p.mission.transferDeck.pendingCalls')),pending);
  assert.equal(run('cinema.frames.length'),16+pending.length);
  for(let i=0;i<4+pending.length;i++){
   assert.equal(run('custodyReceiptCue()'),null);
   assert.ok(run('p.credits===atArrival&&!p.mission.custodySigned&&!p.concordClearance'));
   run('advanceScene()');
  }
  assert.ok(run('slateFrame().signsCustody'));
  assertDeposit(run);
  assert.equal(run('custodyReceiptCue().page'),'signature');
  for(const key of ['bonus','earned']){
   run('advanceScene()');
   assert.ok(run(`slateFrame().line===slateHandoffTalk.${key}[1]`));
   assertDeposit(run);
   assert.equal(run('custodyReceiptCue().page'),key);
  }
  run('advanceScene()');
  assert.equal(run('custodyReceiptCue()'),null);
  assert.equal(run('backdrop.style.display'),'block');
  run('slateReload()');
  assert.ok(run('slateFrame().line===ClassicStory[1].outro[4].line'));
  while(run('!!cinema')){
   assert.equal(run('custodyReceiptCue()'),null);
   assert.match(run('backdrop.style.backgroundImage'),/slate-receiving-deck\.webp/);
   run('advanceScene()');
  }
  assertClosed(run,6600);
 }
});

test('an advance and earlier credits come off the actual deposit, even after restoring the receipt',()=>{
 for(const [advance,prior] of [[1000,0],[0,650],[1250,650],[1000,5600]]){
  const run=handoff({advancePaid:advance,balancePaid:prior});
  run('untilSigning();cinema.age=1.75;cinema.deckAge=33.5;save()');
  const before=run('slateSaved().credits');
  assertDeposit(run,{advance,prior});
  run('startPilot("classic")');
  assert.ok(run('slateFrame().signsCustody&&cinema.age===1.75&&cinema.deckAge===33.5'));
  assertDeposit(run,{advance,prior});
  run('advanceScene();cinema.age=1.2;cinema.deckAge=41.25;slateReload()');
  assert.ok(run('slateFrame().line===slateHandoffTalk.bonus[1]&&cinema.age===1.2&&cinema.deckAge===41.25'));
  assertDeposit(run,{advance,prior});
  run('advanceScene(true);slateReload()');
  assert.equal(run('p.credits'),before);
  assertClosed(run,6600-advance-prior);
 }
});

test('the old handoff uses the agreed bounty and goes directly from Kade’s signature to Ward',()=>{
 const run=handoff({ashbyRevision:2,legacyReward:5410,advancePaid:1250,balancePaid:650});
 run('untilSigning()');
 assert.equal(run('cinema.index'),3);
 assertDeposit(run,{bounty:5410,advance:1250,prior:650});
 run('slateReload()');
 assertDeposit(run,{bounty:5410,advance:1250,prior:650});
 run('advanceScene()');
 assert.ok(run('slateFrame().line===ClassicStory[1].outro[4].line'));
 assert.equal(run('custodyReceiptCue()'),null);
 run('advanceScene(true)');
 assertClosed(run,4310);
});

test('an older unsigned save restored on the signature settles once, even with no expanded flag',()=>{
 const run=handoff({ashbyRevision:2,advancePaid:1000});
 run(`
  const onSignature=slateSaved();
  onSignature.mission.transferDeck={index:3,age:.71,deckAge:27};
  slateWrites.set(slotKey('classic'),JSON.stringify(onSignature));
  startPilot('classic');
 `);
 assert.ok(run('slateFrame().signsCustody&&cinema.age===.71&&cinema.deckAge===27'));
 assertDeposit(run,{advance:1000});
 run('slateReload()');
 assertDeposit(run,{advance:1000});
 run('advanceScene(true)');
 assertClosed(run,5600);
});

test('a previously signed save without receipt metadata preserves the historical payment',()=>{
 const run=handoff({ashbyRevision:2,advancePaid:1000});
 run(`
  const signedSave=slateSaved();
  signedSave.credits+=5600;
  signedSave.concordClearance=true;
  Object.assign(signedSave.mission,{balancePaid:5600,custodySigned:true,prisoner:false,
   transferDeck:{index:3,age:2,deckAge:34.7}});
  slateWrites.set(slotKey('classic'),JSON.stringify(signedSave));
  startPilot('classic');
 `);
 assertDeposit(run,{advance:1000});
 run('advanceScene();slateReload()');
 assert.equal(run('custodyReceiptCue()'),null);
 run('advanceScene(true)');
 assertClosed(run,5600);
});

test('skipping straight from the trolley settles once and no staged outro inherits a receipt',()=>{
 const run=handoff({advancePaid:1200,balancePaid:250,legacyReward:5400});
 assert.equal(run('custodyReceiptCue()'),null);
 run('advanceScene(true);slateReload()');
 assertClosed(run,4750);
 run('playScene(ClassicStory[1].outro,ClassicStory[1],()=>{});untilSigning()');
 assert.equal(run('custodyReceiptCue()'),null);
 assert.equal(run('p.credits-atArrival'),4750);
});
