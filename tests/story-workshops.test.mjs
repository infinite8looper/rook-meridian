import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

// Exercise the shipping presentation policy even though the VM normally
// collects offline pose meshes. Catch transient submissions between actions,
// including separate pens, ink strokes and hands that bypass arrivalActor.
function liveRoom(){
 const run=game(true);
 run(`p=newPilot('classic');mountViewer=()=>{};
  const store=new Map(),parts=new Map(),actions={innerHTML:''},lift={},reading={};
  localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
  const originalQuery=ui.querySelector.bind(ui);
  ui.querySelector=q=>q==='.hearth-dialogue .actions'?actions:q==='[data-action="refuge:lift"]'?lift:
    q==='.hearth-inspection-readout'?reading:originalQuery(q);
  let plate,finished;
  Object.defineProperty(renderer,'presentingStory',Object.getOwnPropertyDescriptor(SpaceRenderer.prototype,'presentingStory'));
  renderer.storyFrame=SpaceRenderer.prototype.storyFrame;
  renderer.begin=function(camera,file){
    this.cam=camera;parts.clear();finished=false;plate=camera.enclosedWorkroom?null:file;
  };
  renderer.finish=()=>{finished=true};
  renderer.mesh=(key,build,pos,scale,axes)=>{
    if(typeof key==='string'&&/arrival |\\b(head|body|uniform|grip|hand|finger|glove|face|hair|sleeve|limb|pencil|pen|stroke)\\b/i.test(key))
      throw Error('Unattached or legacy mesh '+key);
    parts.set(key,{pos,axes});
  };
  arrivalActor=actor=>{throw Error('Live legacy actor '+actor.role)};
  const framed=file=>finished&&plate==='art/'+file+'.webp'&&parts.size===0;
  const focused=key=>finished&&!plate&&parts.has(key);
  const reload=()=>{save();startPilot('classic')};`);
 return run;
}

for(const reply of ['tell','quiet'])test('Tobin’s '+reply+' conversation keeps the hasp, tray, notebook and counter functional',()=>{
 const run=liveRoom();
 run(`Object.assign(p,{system:'Leeds',chapter:3,port:'Leeds',greyhavenSurvey:1});
  p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.refugeRoom==='tobin'),system:p.system,
    n:0,departureRevision:2,greyhavenArrival:{calls:[],heard:[]}};
  const initial=p.credits;spawnLocal();showOutlawRoom();`);
 for(let i=0;i<12&&run('outlawRoom()==="tobin"');i++){
  assert.ok(run(`framed('tobin-workshop')`));
  if(run('tobinVisit.key==="box"')){
   assert.match(run('actions.innerHTML'),/refuge:tin/);
   run(`outlawRoomAction('tin');const box=parts.get('Apprentice tin box').pos.slice();`);
   assert.ok(run(`focused('Apprentice tin latch')&&actions.innerHTML.includes('refuge:lift')`));
   run(`outlawRoomAction('lift');renderTobinWorkshop(.35);outlawRoomAction('lift');outlawRoomAction('next');reload();`);
   assert.ok(run(`tobinVisit.key==='box'&&p.mission.tobinBench.target===1&&lift.disabled&&focused('Apprentice tin lid')`));
   run(`renderTobinWorkshop(2);outlawRoomAction('lift');renderTobinWorkshop(.86);`);
   assert.ok(run(`focused('Apprentice tin tray')&&parts.get('Apprentice tin tray').pos[1]>box[1]+.15`));
   run('renderTobinWorkshop(1)');
   assert.ok(run(`lift.hidden&&p.notebook[JSON.stringify(['consignment','greyhaven-tool-tin'])]`));
   assert.ok(run(`dist(box,parts.get('Apprentice tin box').pos)<1e-6`),'the unattended tin starts on its final mark');
   run(`outlawRoomAction('tin')`);
   assert.ok(run(`framed('tobin-workshop')`));
  }
  const action=i===3?reply:'next';
  assert.ok(run(`ui.innerHTML.includes('refuge:${action}')`));
  run(`outlawRoomAction('${action}')`);
 }
 assert.equal(run('p.tobinReply'),reply);
 assert.ok(run(`!outlawRoom()&&lastPortTab==='outfit'&&p.credits===initial+25000`));
});

for(const custody of ['tally','rook'])test('Senet’s '+custody+' copy remains readable through the handoff with no floating pen',()=>{
 const run=liveRoom();
 run(`Object.assign(p,{system:'Leeds',port:'Leeds',chapter:4,senetPanels:'aboard',docketCustody:'${custody}',greyhavenSurvey:true});
  p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.quillRoom==='shop'),
    n:0,system:p.system,quillRevision:1,wickPassage:true};
  recordObservation('artifact',blueDocket.id,blueDocket.name,'At the university');
  spawnLocal();showExpeditionRoom();`);
 for(const key of run('tobinHomeLines')){
  assert.equal(run('p.mission.shopVisit.key'),key);
  if(key==='shopWait')assert.match(run('quillHomeBrief(step())'),/Wait for Senet/);
  if(key!=='shopRack'){
   if(key==='notes')for(const dt of [.3,.9,.4,.6,1,1])run(`renderTobinHome(${dt})`);
   const art=key==='shopClear'?'tobin-back-door':run('(p.mission.quillLine||0)<5')?'tobin-workshop':
    ['shopCoat','shopJoke','shopLast'].includes(key)?'tobin-visitors':'tobin-introduction';
   assert.ok(run(`framed('${art}')`),key);
   run(`expeditionRoomAction('next')`);
   continue;
  }
  run(`const rack='Nell’s excavation rack',start=parts.get(rack).pos.slice(),sheet=p.docketCustody==='tally'?'blue-docket-tally':'blue-docket';
   expeditionRoomAction('next');updateTobinHome(8);`);
  assert.ok(run(`focused(rack)&&parts.has('Greyhaven transfer docket')&&p.senetPanels==='aboard'`));
  assert.ok(run('dist(start,parts.get(rack).pos)<1e-6'),'the unattended rack starts on its final mark');
  run(`counter.heading=.41;updateTobinHome(.1);expeditionRoomAction('copy');updateTobinHome(1);expeditionRoomAction('flip');updateTobinHome(.36)`);
  assert.ok(run(`focused(sheet)&&p.mission.shopVisit.copyFocus===1&&parts.get(sheet).axes[0][1]>.99`));
  run('reload();updateTobinHome(1)');
  assert.ok(run(`focused(sheet)&&ui.innerHTML.includes('Read the signatures')`));
  if(custody==='rook'){
   run(`expeditionRoomAction('copy');updateTobinHome(1)`);
   assert.ok(run(`focused(rack)&&counter.heading===.41&&p.senetPanels==='aboard'`));
  }
  assert.ok(run(`ui.innerHTML.includes('expedition:receipt')`));
  run(`expeditionRoomAction('receipt')`);
  assert.ok(run(`p.senetPanels==='delivered'&&p.mission.shopVisit.key==='notes'&&framed('tobin-introduction')`));
 }
 assert.ok(run('p.senetSheltered&&p.chapter===5&&!p.mission'));
});

test('Beckford keeps the infirmary call, lit and dim examination, alarm and departure playable',()=>{
 const run=liveRoom();
 run(`Object.assign(p,{chapter:3,port:'Beckford Research Station',havenStone:{witness:'Kez Marr',evidence:'ticket'},cressetSurvey:1});
  p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.labMeeting),
    n:0,system:p.system,departureRevision:2,escapeFlight:{boats:[{aboard:true}]}};
  spawnLocal();showBeckford();`);
 for(const key of ['phone','advance','advance','warm','again','quiet','advance','advance','advance','advance']){
  run(`beckfordAction('${key}');renderBeckfordLab(.15)`);
  assert.ok(run(`framed('beckford-arrival')`),key);
 }
 assert.ok(run('p.wardLaunch.sent&&!p.mission.wardOpen'));
 const total=run('beckfordLines().length'),first=run('beckfordTalk.door.length'),end=total-run('beckfordTalk.alarm.length');
 for(let i=0;i<total;i++){
  assert.equal(run('p.mission.labLine||0'),i);
  run(`beckfordAction('bench')`);
  if(i>=first&&i<end){
   assert.ok(run(`focused('Beckford stage')&&ui.innerHTML.includes('beckford:lamp')`));
   if(i===first){
    run(`beckfordAction('next');beckfordAction('left');renderBeckfordLab(.15);reload();renderBeckfordLab(1);`);
    assert.ok(run(`focused('Beckford task bulb true')&&p.mission.labBench.position===-12&&p.mission.labBench.observed`));
    run(`beckfordAction('lamp');renderBeckfordLab(.7)`);
    assert.ok(run(`focused('Beckford task bulb false')&&reading.textContent.includes('Light the lamp at this angle')`));
    run(`beckfordAction('lamp');renderBeckfordLab(.1);beckfordAction('right');renderBeckfordLab(1)`);
    assert.ok(run(`p.beckfordOptics&&focused('Kez stone 0 true')&&p.notebook[JSON.stringify(['artifact','kez-stone'])]`));
   }
   run(`beckfordAction('bench')`);
  }
  const expected=i<first?'arrival':i>=end?'alarm':'lab';assert.ok(run(`framed('beckford-${expected}')`),expected);
  run(`beckfordAction('next')`);
 }
 assert.ok(run(`p.beckfordReferral&&p.mission.collectorSurvey&&mode==='approach'`));
});
