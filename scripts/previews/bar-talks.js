// In-browser pilot for two documented conversations in the dry arrivals bar.
// Each row is the second a line starts, its button and the line itself. The
// picture and sound passes press these buttons at the same instants.
const barTalks={
 border:{chapter:12,people:3,room:'evac',stage:()=>reunionStage,scene:()=>barDelegation,
  rows:[[0,,()=>sphereTalk.envoy],[7,'evac:next',()=>sphereTalk.introduction],[17,'evac:next',()=>sphereTalk.free]],seconds:22,
  open(){Object.assign(p.mission,{evacRevision:1,evacLine:'envoy'})},show:()=>showEvacuationRoom(),place:s=>s.evacRoom==='home'},
 marr:{chapter:2,people:2,room:'warning',stage:()=>copperStage,scene:()=>barReturn,
  rows:[0,6.5,12.5,21.5,23.5,33.5].map((at,i)=>[at,i?'warning:next':undefined,()=>warningRooms.bar[i]]),seconds:39,
  open(){Object.assign(p.mission,{willardRevision:5,warningRoom:'bar',warningLine:0});p.copperSurvey=1},show:()=>openWarningRoom(),place:s=>s.willardMeeting==='hearth'}
};
function barTalkStart(name){
 const talk=barTalks[name],chapter=ClassicStory[talk.chapter],step=chapter.steps.findIndex(talk.place),st=chapter.steps[step];
 if(!st)throw Error('Missing the bar talk '+name);
 Object.assign(p,{chapter:talk.chapter,system:st.system||chapter.system,port:st.targetName||null,mission:{source:'story',index:talk.chapter,step,n:0,system:st.system||chapter.system}});
 talk.open();spawnLocal();stationPage('concourse');
}
function barTalkInput(name,frame,hz){
 for(const [second,action] of barTalks[name].rows){
  if(!action||frame!==second*hz)continue;
  const button=ui.querySelector('[data-action="'+action+'"]');
  if(!button)throw Error('Missing '+name+' button '+action+' at '+second+' seconds');
  button.click();
 }
}
async function barTalkSound(name){
 const talk=barTalks[name],reunion=renderReunion,copper=renderCopperTable;
 try{
  renderReunion=renderCopperTable=()=>{};
  await previewRoom('Bar talk sound',talk.scene().preload,talk.scene().ready);
  const takes=talk.rows.map(([,,row])=>{const [speaker,line]=row();return VoiceBank.clips[VoiceBank.key(line,speaker)]});
  return await recordGameSound(talk.seconds*30,i=>{if(!i)talk.show();barTalkInput(name,i,30);tickSoundtrack(1/30)},()=>{
   AudioDeck.setVoice(true);p=newPilot('classic');barTalkStart(name);
  },takes);
 }finally{renderReunion=reunion;renderCopperTable=copper}
}
