import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(step){
 const {run}=game({startFree:false,storage:new Map()});
 run(`mountViewer=renderPortVista=()=>{};ui.querySelector=()=>null;
 p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,
  juniperSurvey:1,juniperFerryChart:1,lairReading:'print',cellCustody:'Senet',folioAwake:true});
 p.cradleEngine=juniperEngine();
 const visit=()=>{save();offset=null;startPilot('classic')};
 const act=k=>doAction('evac:'+k);
 const wait=()=>{for(let i=0;i<1800;i++)updateEvacDialogue(.05);return evacuationLine(evacuationRoom())};
 let offset=null,playing=false,media=null;
 AudioDeck.speak=(line,actor,age=0)=>offset=age;
 AudioDeck.recordedTime=()=>media;
 AudioDeck.isSpeaking=()=>playing;
 ${step?`p.mission={source:'story',index:12,step:${step},n:0,system:p.system,orbitChart:1,liftChart:1,evacRevision:2};
  stationFerry(p.system);spawnLocal();enterFlight();`:`p.port='Toledo';spawnLocal();stationPage('evac');`}`);
 return run;
}
test('the recorded requests hold for the map, walk, hull, seal and takeoff',()=>{
 const r=pilot(0);
 assert.equal(r('media=2.25;visit();offset'),2.25);
 assert.equal(r("media=null;playing=true;wait()"),'map');
 assert.equal(r("playing=false;wait()"),'benchPhoto');
 assert.ok(r('!p.folioFix'));
 assert.equal(r("act('lamp');wait()"),'walk');
 assert.equal(r("act('next');wait()"),'hull');
 assert.ok(r("!p.mission&&!p.ridgePass.signed"));
 assert.equal(r("act('sign');wait()"),'docket');
 assert.ok(r("p.ridgePass.signed&&!p.ridgePass.cleared"));
 assert.equal(r("act('next');storyBackdrop"),'juniper-kite');
 assert.equal(r("wait()"),'launch');
 assert.equal(r("visit();offset"),null);
 assert.ok(r("p.ridgePass.cleared&&storyBackdrop==='juniper-scramble'&&p.mission.step===0"));
 assert.ok(r("act('next');!p.evacCue&&p.mission.step===1"));
});

for(const [step,calls,old,next] of [
 [1,['ridgePad','run','ridgeFirst'],'wound','socket'],
 [3,['liftFinal','liftGate','received'],'flank','deckSeat']
])for(const voice of [true,false])test('landing preserves the approach but archives old battle orders · '+step+' · '+(voice?'voice':'caption'),()=>{
 const r=pilot(step);
 r(`const state=expeditionState(),channel=state.ridgeFlight||state.liftRun;
 state.phase='berth';channel.calls=${JSON.stringify([...calls,old])};radio=null;
 playing=${voice};playFlightOrders(channel,evacuationTalk,state.ridgeFlight?ridgeCallSeconds:liftCallSeconds);
 if(playing)media=1.23;else radio.time-=1.23;
 dockAt(evacBerth());media=null;playing=false;doAction('dock:evac');`);
 assert.equal(r("p.mission.evacRecalled.join()"),calls.join());
 assert.ok(r('Math.abs(offset-1.23)<.001'));
 assert.ok(r('visit();Math.abs(offset-1.23)<.001'));
 for(const key of [...calls.slice(1),next]){
  assert.equal(r("act('next');evacuationLine(evacuationRoom())"),key);
 }
});
test('the control room plots two staggered flights on a common clock',()=>{
 const {run}=game();
 assert.equal(run('towerTracks(3).length'),3);
 assert.equal(run('towerTracks(6).length'),6);
 assert.equal(run("towerTracks(3).every(({x,depth},i)=>towerTracks(3.2)[i].x<x&&towerTracks(3.2)[i].depth<depth)"),true);
 assert.equal(run('towerTracks(25).length'),0);
});
