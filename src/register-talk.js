'use strict';

// Five jumps separate the gate recording from the customs tender. The channel
// carries one short exchange in each system between them, once the pilot is
// under way and nobody else is talking.
const registerTalk={
 Leeds:[
  ['Kojo Vale','My sister signs everything in ink. She says pencil is for people who plan to take it back.'],
  ['Rook','And the third Vale signed in pencil.'],
  ['Kojo Vale','That one still argues with her mother.']],
 'Tau-31':[
  ['Rook','Nine years is a long time not to call your brother, Ena.'],
  ['Ena Senda','I corrected his landing in front of his instructor. I was right. It didn’t help.']],
 'Tau-23':[
  ['Kade','Vale has played that recording eleven times since Ena sent it.'],
  ['Kojo Vale','Twelve. You missed one while you were arguing with traffic control.']],
 Kyushu:[
  ['Kojo Vale','My sister used to hum the gate note when we were learning to fly. It kept me on the line.'],
  ['Rook','Was she any good?'],
  ['Kojo Vale','Terrible. I never missed a gate.']]
};
const registerTalkChapter=6;
function updateRegisterTalk(dt){
 const m=p.mission;
 if(p.slot!=='register'||m?.source!=='story'||m.index!==registerTalkChapter||m.step!==0)return;
 const lines=registerTalk[p.system];
 if(!lines||warp||mode!=='flight')return;
 // The place in the exchange is saved, so a reload never repeats a line.
 const heard=m.registerTalk??={},line=lines[heard[p.system]||0];
 if(!line)return;
 const busy=radio?.time>0||AudioDeck.isSpeaking()||
  !transit&&world.some(e=>['enemy','traffic'].includes(e.kind)&&!e.dead&&isHostile(e)&&dist(e.pos,flight.pos)<1800);
 if(flight.registerTalk?.system!==p.system)flight.registerTalk={system:p.system,quiet:heard[p.system]?6:0};
 const talk=flight.registerTalk;
 talk.quiet=busy?Math.min(talk.quiet,heard[p.system]?7.4:0):talk.quiet+dt;
 // Eight quiet seconds before the first line, and a breath between the rest.
 if(busy||talk.quiet<8)return;
 heard[p.system]=(heard[p.system]||0)+1;talk.quiet=7.4;
 say(line[1],line[0],1);
}
