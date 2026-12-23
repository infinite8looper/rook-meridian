import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

const corridor='cedar-receiving-corridor',valve='cedar-valve-mark',glass='cedar-sealed-folio';
const audience='arch-audience',order='cedar-intervention',door='arch-pressure-door',frost='cedar-frost';
const gallery=[
 [glass,'glass hiss'],[audience,'waking aloneNow chair demand trade'],['cedar-wound','wound'],
 [order,'order'],['cedar-host','still host'],[door,'take stay hand']
];

for(const choice of ['photograph','remember','legacy']){
 test('Cedar gallery frames and next painting through the '+choice+' route',()=>{
  const run=game(true),legacy=choice==='legacy';
  run(`const memory=new Map();localStorage.getItem=k=>memory.get(k)||null;localStorage.setItem=(k,v)=>memory.set(k,v);
   p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:"Takase's Arch",retreatSurvey:1,silentArchSurvey:true,
    mission:{source:'story',index:8,step:3,n:0,system:'Tohoku',archRevision:2}});
   if(!${legacy})p.mission.cedarVisit={location:'corridor'};
   mountViewer=()=>{};spawnLocal();
   const cue=()=>archLines('chamber')[p.mission.archLine||0];
   stationPage('arch');`);
  assert.ok(run("archPort().cedarRetreat&&!world.some(e=>e.cedarGenerator)"));
  const steps=[[corridor,'hall father']];
  if(!legacy)steps.push([valve,'cedarTag cedarMark '+(choice==='photograph'?'cedarPhotograph':'cedarLeaveTag')],[corridor,'cedarDesk']);
  steps.push(...gallery,[frost,legacy?'gauge end shut silence':'gauge end shut']);
  for(const [i,[painting,cues]] of steps.entries()){
   const next=steps[i+1]?.[0];
   for(const key of cues.split(' ')){
    assert.equal(run('cue()'),key);
    if(['cedarMark','cedarPhotograph','cedarLeaveTag','waking','order','hand','gauge'].includes(key)){
     run("save();startPilot('classic');if(!p.mission.cedarVisit)stationPage('arch')");
     assert.equal(run('cue()'),key);
    }
    assert.equal(run('storyBackdrop'),painting,key);
    assert.equal(run('backdrop.style.backgroundImage'),'url("assets/art/'+painting+'.webp")',key);
    assert.match(run('ui.className'),/story-illustration cedar-gallery/,key);
    if(next)assert.ok(run("Art.images.has('art/"+next+".webp')"),'preload '+next+' from '+key);
    if(key==='cedarMark'){
     assert.match(run('ui.innerHTML'),/arch:photograph.*arch:remember/);
     run("archRoomAction('next')");
     assert.equal(run('cue()'),key);
    }
    if(key==='stay')assert.equal(run('p.folioCustody'),'Rook');
    if(legacy&&key==='silence')break;
    const action=({cedarMark:choice,cedarDesk:'galleryDoor',shut:legacy?'next':'backLift'})[key]||'next';
    assert.ok(run("ui.innerHTML").includes('data-action="arch:'+action+'"'),key);
    run("archRoomAction('"+action+"')");
   }
  }
  if(!legacy){
   assert.equal(run('p.cedarTagPhoto'),choice==='photograph');
   assert.equal(run('p.mission.cedarVisit.location'),'deck');
   assert.equal(run('storyBackdrop'),null);
   assert.doesNotMatch(run('ui.className'),/cedar-gallery/);
   run("p.mission.expeditionCalls=['dock'];p.mission.archOnAir='outside';archRoomAction('next');archRoomAction('next');archRoomAction('release')");
   assert.ok(run("p.mission.step===4&&!p.mission.archOnAir&&!p.mission.expeditionCalls.length"));
  }
 });
}
