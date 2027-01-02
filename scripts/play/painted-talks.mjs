// Play one conversation with painted close-ups in the real interface, from its
// first line to its last, with the keys and buttons a pilot uses.
//   TALK=booth|case|copper|captain|pub|reunion
//   PREFER=regex  press a matching button wherever one is offered
//   SKIP=1    skip each line while it is spoken
//   WAIT=ms   stay this long on each line, to see its later pictures
//   REDUCED=1 ask the page for reduced motion
import assert from 'node:assert/strict';
export const name='painted-talks';
const talks={
 booth:()=>{p=newPilot('classic');spawnLocal();beginHearthRecruitment()},
 captain:()=>{p=newPilot('classic');Object.assign(p,{chapter:2,system:'California',port:'California Minor',copperSurvey:1,borderSurvey:1});
  p.mission={source:'story',index:2,step:6,system:p.system,n:0,willardRevision:7,captainLine:0};spawnLocal();showCaptainTable()},
 case:()=>{p=newPilot('classic');Object.assign(p,{chapter:1,port:'Manhattan'});
  p.mission={source:'story',index:1,step:0,n:0,system:p.system,ashbyRevision:9,ashby:{room:'bar',line:0}};spawnLocal();showAshbyRoom()},
 copper:()=>{p=newPilot('classic');const def=ClassicStory[2],step=def.steps.findIndex(s=>s.willardMeeting==='moon'),st=def.steps[step];
  Object.assign(p,{chapter:2,system:st.system||def.system,port:st.targetName,copperSurvey:1,ashbyQuestion:'windows'});
  p.mission={source:'story',index:2,step,n:0,system:p.system,willardRevision:5};spawnLocal();openWarningRoom()},
 reunion:()=>{p=newPilot('classic');const chapter=ClassicStory.findIndex(c=>c.steps?.some(s=>s.evacRoom==='home')),def=ClassicStory[chapter],step=def.steps.findIndex(s=>s.evacRoom==='home'),st=def.steps[step];
  Object.assign(p,{chapter,system:st.system||def.system,port:st.targetName||null});p.mission={source:'story',index:chapter,step,n:0,system:p.system};spawnLocal();stationPage('concourse');showEvacuationRoom()},
 pub:()=>{p=newPilot('classic');const chapter=ClassicStory.findIndex(c=>c.steps?.some(s=>s.quillRoom==='pub')),def=ClassicStory[chapter],step=def.steps.findIndex(s=>s.quillRoom==='pub'),st=def.steps[step];
  Object.assign(p,{chapter,system:st.system||def.system,port:st.targetName||null});p.mission={source:'story',index:chapter,step,n:0,system:p.system,quillLine:0};spawnLocal();stationPage('concourse');showExpeditionRoom()}
};
export default async function paintedTalks(play){
 const {TALK='captain',PREFER,SKIP,REDUCED,STEPS='40',WAIT='1800'}=process.env;
 await play.freeFlight();
 if(REDUCED)await play.reducedMotion();
 await play.stage(()=>{
  window.shown=[];const frame=renderer.storyFrame;
  renderer.storyFrame=function(file,move){window.shown.push([file,move&&[move.surfaceZoom,move.surfacePan,move.surfaceTilt].map(n=>+n.toFixed(3))]);if(window.shown.length>600)window.shown.shift();return frame.call(this,file,move)};
 });
 await play.stage(talks[TALK]);
 await play.wait(4000);
 let was='',still=0;const seen=new Set();
 for(let i=0;i<+STEPS;i++){
  const look=()=>play.evaluate(`(()=>{const q=document.querySelector('.hearth-dialogue p,.dialogue p');return JSON.stringify({line:(q||ui).innerText.replace(/\\s+/g,' ').slice(0,90),shown:shown.slice(-1)[0]||null,first:shown[0]||null,buttons:[...ui.querySelectorAll('[data-action]')].filter(b=>b.offsetParent).map(b=>b.dataset.action+'='+b.innerText.replace(/\\s+/g,' ').slice(0,34))})})()`);
  await play.evaluate('shown.length=0');await play.wait(SKIP?700:+WAIT);
  const state=JSON.parse(await look());play.note(i+' '+JSON.stringify(state));
  if(state.shown)seen.add(state.shown[0]);
  if(REDUCED&&state.shown&&state.first&&state.shown[0]===state.first[0])assert.deepEqual(state.shown,state.first,'A painting moved with reduced motion');
  await play.shot(TALK+String(i).padStart(2,'0'));
  if(/THROTTLE/.test(state.line))break; // back in flight
  still=state.line===was?still+1:0;was=state.line;if(still>3)break;
  const choices=state.buttons.filter(b=>!/next|skip|leave|later|history|settings|menu|^dock:|^pause/i.test(b.split('=')[0]));
  const liked=PREFER&&state.buttons.find(b=>new RegExp(PREFER).test(b.split('=')[0]));
  if(liked)await play.clickSelector('[data-action="'+liked.split('=')[0]+'"]');
  else if(choices.length&&!state.buttons.some(b=>/next/.test(b.split('=')[0])))await play.clickSelector('[data-action="'+choices[0].split('=')[0]+'"]');
  else await play.tap('Enter');
 }
 play.note('paintings '+[...seen].join(' '));play.assertNoErrors();
}
