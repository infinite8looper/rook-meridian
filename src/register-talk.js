'use strict';

// Two long flights in The Second Register cross several systems between one
// scene and the next. The channel carries one short exchange in each system,
// once the pilot is under way and nobody else is talking. Keyed by p.chapter.
const registerTalk={
 // From the gate recording to the customs tender.
 6:{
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
 },
 // From the empty anchorage to the bond courier.
 8:{
  'New Tokyo':[
   ['Ena Senda','My brother rang. The night the convoy came in, Yarrow’s office asked Customs for the quarantine log. He told them he was a slow typist.'],
   ['Rook','How slow?'],
   ['Ena Senda','Four hours. That’s how long Nell had to get everyone out.']],
  Honshu:[
   ['Rook','Why did you stop mending claims buoys, Ada?'],
   ['Ada Linn','One of them had a crew on it, calling for help. The desk wanted that minute gone before they closed the file.'],
   ['Rook','Did you do it?'],
   ['Ada Linn','I handed in my tools. Somebody else must have learned how.']],
  'Sigma-13':[
   ['Kade','You said you weren’t the only one who lied that day, Vale. Who else?'],
   ['Kojo Vale','The clerk at the lock. He counted every head, then wrote down pumps. His own boy was in the line.'],
   ['Kade','Then I want him at that hearing.']]
 }
};
function registerTalkThreat(){
 return !transit&&world.some(e=>['enemy','traffic'].includes(e.kind)&&!e.dead&&isHostile(e)&&dist(e.pos,flight.pos)<1800);
}
function updateRegisterTalk(dt){
 const m=p.mission;
 if(p.slot!=='register'||m?.source!=='story'||m.step!==0)return;
 const lines=registerTalk[m.index]?.[p.system];
 if(!lines||warp||mode!=='flight')return;
 // The place in the exchange is saved, so a reload never repeats a line.
 const heard=m.registerTalk??={},at=heard[p.system]||0,line=lines[at],threat=registerTalkThreat();
 if(flight.registerTalk?.system!==p.system)flight.registerTalk={system:p.system,quiet:at?6:0};
 const talk=flight.registerTalk;
 // An attack clears the channel, and any order may take it. A line that was
 // cut off before it could be heard is said again when the channel is quiet.
 if(talk.call){
  talk.age+=dt;
  const said=talk.age>lines[at-1][1].length*.06+1;
  if(talk.call===radio&&radio.time>0&&threat&&!said){AudioDeck.stopVoice();radio=null}
  if(talk.call!==radio||!(radio.time>0)){
   talk.call=null;
   if(!said){talk.quiet=0;heard[p.system]=at-1;return}
  }
 }
 if(!line)return;
 const busy=radio?.time>0||AudioDeck.isSpeaking()||threat;
 talk.quiet=busy?Math.min(talk.quiet,at?7.4:0):talk.quiet+dt;
 // Eight quiet seconds before the first line, and a breath between the rest.
 if(busy||talk.quiet<8)return;
 heard[p.system]=at+1;talk.quiet=7.4;
 // The lowest priority, so any order or warning takes the channel at once.
 say(line[1],line[0]);recordTransmission(line[1],line[0]);talk.call=radio;talk.age=0;
}
