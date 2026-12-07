'use strict';

const frostlineRecallFailure={
 24178:'You failed to take the jump gate to Frostline.',
 24196:'You failed to destroy the enemy ships.',
 24197:'You failed to defend Strider’s ships.'
};
const frostlineRecallSeconds={frostRecall:3.68,frostGateRecall:2.64};

function stopFrostlineRecall(r){
 if(r.recall&&radio?.orderBook===r.recall){AudioDeck.stopVoice();radio=null}
 delete r.recall;
}

function updateFrostlineRecall(s){
 const r=s.vigilArray;
 if(r.recallFailed)return;
 const takeGate=s.phase==='open'||r.heard.includes('accepted');
 const reason=takeGate?24178:r.heard.includes('codes')?24197:r.heard.includes('fenceBreak')?24196:0;
 if(!reason){stopFrostlineRecall(r);return}
 if(r.recall?.reason!==reason){stopFrostlineRecall(r);r.recall={reason,calls:[],heard:[]}}
 const nag=r.recall,kade=expeditionShip('kade');if(!kade)return;
 const target=takeGate?rescueGate():kade;
 if(!target)return;
 const key=takeGate?'frostGateRecall':'frostRecall',radius=takeGate?1:4000;
 const range=dist(flight.pos,target.pos);
 if(nag.due==null){
  if(range>radius){nag.from=flight.pos.slice();nag.due=r.clock+20}
 }else if(r.clock>=nag.due){
  const progress=dist(nag.from,target.pos)-range;
  nag.due=null;
  if(range<=radius||progress>=900){
   nag.heard=[];
  }else if(takeGate||r.unlockedAt==null&&frostlineGateTarget(kade,s)){
   const leader=getE(flight.auto)?.expeditionRole;
   const joined=flight.autoMode==='formation'&&(leader==='kade'||s.phase==='prototypes'&&leader==='ward');
   const docking=flight.auto!=null&&flight.autoMode==='dock'||transit&&!transit.lane||flight.sequence?.kind==='dock';
   if(!joined&&!docking&&!nag.calls.length)nag.calls.push(key);
   nag.from=flight.pos.slice();nag.due=r.clock+20;
  }
 }
 // Continue can run in the same page with the outgoing pilot's radio still bound.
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
  if(radio?.orderBook===nag)delete radio.orderBook;
 }
 if(nag.heard.length>=4){
  r.recallFailed=reason;flight.auto=null;flight.throttle=0;save();mode='dead';deathPage();
 }
}
