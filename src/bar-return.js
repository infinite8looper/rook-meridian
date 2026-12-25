'use strict';
// Rook asks after Kade at Marr's counter on a dry evening. Her change is still
// on the oak where Marr put it, and this time nobody slides it back.
const barReturn=(()=>{
 const lines=warningRooms.bar.map(row=>row[1]),[missed,coat,window,number,place,going]=lines;
 const cue=(shot,look,more={})=>({shot,look,nod:{},brow:{},smile:{},lean:{},...more});
 const cues={
  [missed]:cue([['two',0]],{marr:[[0,'rook'],[2.6,'coins'],[3.9,'rook']],rook:[[0,'marr'],[2.9,'coins'],[4.2,'marr']]}),
  [coat]:cue([['two',0]],{marr:[[0,'rook']],rook:[[0,'marr'],[1.8,'door'],[2.9,'marr']]}),
  [window]:cue([['marr',0]],{marr:[[0,'rook'],[1.0,'door'],[2.1,'rook'],[3.0,'cloth'],[4.3,'rook']],rook:[[0,'marr']]}),
  [number]:cue([['two',0]],{marr:[[0,'rook']],rook:[[0,'marr']]}),
  [place]:cue([['marr',0]],{marr:[[0,'rook'],[4.2,'door'],[5.2,'rook']],rook:[[0,'marr']]}),
  [going]:cue([['two',0]],{marr:[[0,'rook']],rook:[[0,'marr'],[1.5,'coins'],[2.8,'marr']]})
 };
 Object.assign(counterTalk.cues,cues);
 const open=(speaker,line,previous)=>({scene:barReturn,speaker,line,lineAge:0,clock:previous?.clock??0});
 function render(view,dt){
  view.clock+=dt;view.lineAge+=dt;
  const elapsed=AudioDeck.recordedTime?.(VoiceBank.key(view.line,view.speaker));
  if(elapsed!=null)view.lineAge=elapsed;
  return counterTalk.render(view,{slide:0});
 }
 return {open,render,cues,preload:counterTalk.preload,ready:counterTalk.ready};
})();
