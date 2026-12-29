// Inspect the rendezvous bearing from first lift through the return to rest.
import assert from 'node:assert/strict';
export default async function copperChart(play){
 await play.freeFlight();
 await play.stage(()=>{
  p=newPilot('classic');
  Object.assign(p,{chapter:2,system:'California',port:'California Minor',copperSurvey:1,borderSurvey:1,striderReply:'freedom'});
  p.mission={source:'story',index:2,step:6,system:p.system,n:0,willardRevision:7,captainLine:9};
  spawnLocal();showCaptainTable();
 });
 await play.waitFor('copperStage?.live&&captainTalk.ready()',45000);
 assert.equal(await play.evaluate('copperStage.line'),await play.evaluate('captainLines.chart[1]'));
 await play.stage(()=>{
  AudioDeck.stopVoice();
  const draw=renderCopperTable;
  window.bearingTime=0;
  renderCopperTable=()=>{
   Object.assign(copperStage,{lineAge:window.bearingTime,turnAge:window.bearingTime,clock:window.bearingTime+3});
   draw(0);
  };
 });
 for(const age of [0,.43,.7,1,1.65,2.5,3.7,4.4]){
  await play.stage(t=>{window.bearingTime=t},age);
  await play.wait(450);
  assert.ok(Math.abs(await play.evaluate('copperStage.lineAge')-age)<.001);
  await play.shot('chart-'+Math.round(100*age).toString().padStart(3,'0'));
 }
}
