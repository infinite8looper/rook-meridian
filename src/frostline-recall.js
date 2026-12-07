'use strict';

const frostlineRecallFailure={
 24196:'You failed to destroy the enemy ships.',
 24197:'You failed to defend Strider’s ships.'
};
const frostlineRecallSeconds={frostRecall:3.68};

function updateFrostlineRecall(s){
 const r=s.vigilArray;
 if(r.recallFailed)return;
 const reason=r.heard.includes('accepted')?0:r.heard.includes('codes')?24197:r.heard.includes('fenceBreak')?24196:0;
 if(!reason){delete r.recall;return}
 if(r.recall?.reason!==reason)r.recall={reason,calls:[],heard:[]};
 const nag=r.recall,kade=expeditionShip('kade');if(!kade)return;
 const range=dist(flight.pos,kade.pos);
 if(nag.due==null){
  if(range>4000){nag.from=flight.pos.slice();nag.due=r.clock+20}
 }else if(r.clock>=nag.due){
  const progress=dist(nag.from,kade.pos)-range;
  nag.due=null;
  if(range<=4000||progress>=900){
   nag.heard=[];
  }else if(r.unlockedAt==null&&frostlineGateTarget(kade,s)){
   const leader=getE(flight.auto)?.expeditionRole;
   const joined=flight.autoMode==='formation'&&(leader==='kade'||s.phase==='prototypes'&&leader==='ward');
   if(!joined&&!nag.calls.length)nag.calls.push('frostRecall');
   nag.from=flight.pos.slice();nag.due=r.clock+20;
  }
 }
 // Continue can run in the same page with the outgoing pilot's radio still bound.
 if(nag.calls.length&&radio?.flightOrder==='frostRecall'&&radio.orderBook!==nag){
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
