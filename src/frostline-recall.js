'use strict';

const frostlineRecallFailure={
 24190:'You failed to reach the mouth of the mine passage.',
 24192:'You failed to dock with Night Ferry.',
 24180:'You failed to follow Strider to the prison station.',
 24182:'You failed to dock at the prison station.',
 24185:'You failed to follow Strider to the Hearth jump gate.',
 24187:'You failed to take the jump gate to Hearth.',
 24178:'You failed to take the jump gate to Frostline.',
 24196:'You failed to destroy the enemy ships.',
 24197:'You failed to defend Strider’s ships.'
};
const frostlineRecallSeconds={frostRecall:3.68,frostGateRecall:2.64,prisonCourseRecall:4.16,prisonDockRecall:3.36,gateRecall:4.96,prisonReturnCourseRecall:4.64,prisonReturnExitRecall:3.28,recoveryMouthRecall:5.2,recoveryBerthRecall:4.4};

function stopFrostlineRecall(r){
 const nag=r.recall,book=radio?.orderBook;
 // Same-page Continue can leave the outgoing recording on the channel until
 // the next flight tick. Its replacement has the same reason and queued call.
 if(nag&&book&&(book===nag||book.reason===nag.reason&&nag.calls.includes(radio.flightOrder))){
  AudioDeck.stopVoice();radio=null;
 }
 delete r.recall;
}

function updateFrostlineRecall(s){
 const r=s.vigilArray;
 if(r.recallFailed)return;
 const takeGate=s.phase==='open'||r.heard.includes('accepted');
 const reason=takeGate?24178:r.heard.includes('codes')?24197:r.heard.includes('fenceBreak')?24196:0;
 const kade=expeditionShip('kade');
 if(!kade&&reason)return;
 const leader=getE(flight.auto)?.expeditionRole;
 const joined=flight.autoMode==='formation'&&(leader==='kade'||s.phase==='prototypes'&&leader==='ward');
 const checkCombat=takeGate?null:()=>r.unlockedAt==null&&frostlineGateTarget(kade,s);
 updateMissionRecall(r,reason,takeGate?rescueGate():kade,takeGate?1:4000,takeGate?'frostGateRecall':'frostRecall',joined,checkCombat);
}

function updateMissionRecall(r,reason,target,radius,key,joined,checkCombat=null){
 if(!reason){stopFrostlineRecall(r);return}
 if(r.recallFailed||!target)return;
 if(r.recall?.reason!==reason){stopFrostlineRecall(r);r.recall={reason,calls:[],heard:[]}}
 const nag=r.recall;
 const range=dist(flight.pos,target.pos);
 const docking=flight.auto!=null&&flight.autoMode==='dock'||transit&&!transit.lane||flight.sequence?.kind==='dock'||r.waiting&&target.prisonWard&&inInteractionRange(target,flight.pos);
 if(nag.due==null){
  if(range>radius){nag.from=flight.pos.slice();nag.due=r.clock+20}
 }else if(r.clock>=nag.due){
  const progress=dist(nag.from,target.pos)-range;
  nag.due=null;
  if(range<=radius||progress>=900){
   nag.heard=[];
  }else if(!checkCombat||checkCombat()){
   if(!joined&&!docking&&!nag.calls.length)nag.calls.push(key);
   nag.from=flight.pos.slice();nag.due=r.clock+20;
  }
 }
 // Continue can run in the same page with the outgoing pilot's radio still bound.
 if(nag.calls.length&&nag.reading==null&&!nag.orderRecording&&radio?.orderBook!==nag&&(joined||docking))nag.calls=[];
 if(nag.calls.length&&radio?.flightOrder===key&&radio.orderBook!==nag){
  AudioDeck.stopVoice();radio=null;
 }
 const resuming=nag.reading!=null&&radio?.orderBook!==nag;
 playFlightOrders(nag,rescueTalk,frostlineRecallSeconds);
 if(radio?.orderBook===nag&&nag.calls.length&&!radio.orderVoiced){
  if(resuming)radio.time=nag.reading;
  nag.reading=radio.time;
 }else if(!nag.calls.length){
  delete nag.reading;
  // A finished warning must release its key with its queue. On a short
  // crossing there may be no arrival announcement to replace this radio.
  if(radio?.orderBook===nag){
   delete radio.orderBook;
   delete radio.flightOrder;
  }
 }
 if(nag.heard.length>=4){
  r.recallFailed=reason;flight.auto=null;flight.throttle=0;save();mode='dead';deathPage();
 }
}
