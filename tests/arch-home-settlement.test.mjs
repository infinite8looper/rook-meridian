import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

const factions={
 '-80':['Kusari State Police','Kusari Naval Forces'],
 '65':['Blood Dragons'],
 '30':['Golden Chrysanthemums','Farmers Alliance','Hogosha'],
 '-65':['ALG Waste Disposal','Border World Exports','Bretonia Mining and Manufacturing','Gateway Shipping',
  'Cryer Pharmaceuticals','Interspace Commerce','Daumann Heavy Construction','Kishiro Technologies','Kruger Minerals',
  'Deep Space Engineering','Synth Foods','Orbital Spa and Cruise','Republican Shipping','Samura Industries',
  'Universal Shipping','Planetform, Inc.','Ageira Technologies']
};

test('only leaving the Folio debrief settles the outstanding commission and all 23 absolute standings',()=>{
 for(const [revision,promised,advance,balance,total] of [[2,null,0,0,10000],[1,null,0,0,10000],[1,15000,3000,4000,15000],[2,null,5000,6000,11000]]){
  const {run}=game();
  run(`renderer.card=()=>{};mountViewer=()=>{};p=newPilot('classic');
   Object.assign(p,{chapter:8,system:'Chugoku',port:'Kyoto Base',ondaFell:true,archFolio:true,folioCustody:'Rook',mission:{
    source:'story',index:8,step:6,n:0,system:'Chugoku',archRevision:${revision},legacyReward:${promised},advancePaid:${advance},balancePaid:${balance}}});
   p.rep['Corsairs']=11;p.rep['Kusari State Police']=48;const before=p.credits;
   spawnLocal();stationPage('arch');
   while(archLines('home')[p.mission.archLine||0]!=='lead'){
    const key=archLines('home')[p.mission.archLine||0];doAction(key==='choose'?'arch:hearing':'arch:next');
   }
   save();startPilot('classic');stationPage('arch');`);
  assert.ok(run("p.folioCustody==='Kade'&&p.chapter===8&&p.credits===before&&p.rep['Kusari State Police']===48"));
  run("doAction('arch:next');doAction('arch:next');save();startPilot('classic')");
  assert.equal(run('p.credits-before'),total-advance-balance);
  assert.equal(run('p.folioCommission'),total);
  assert.ok(run("p.rep['Corsairs']===11&&!p.mission&&p.chapter===9"));
  for(const [rep,names] of Object.entries(factions)){
   for(const name of names)assert.equal(run('p.rep['+JSON.stringify(name)+']'),Number(rep),name);
  }
 }
});

test('completed pilots recover only a documented shortfall and keep their subsequent standings',()=>{
 for(const [label,increment,total] of [['Meridian Folio recovered',10000,10000],['3,500 cr',6500,10000],['10,000 cr',0,10000],
  ['15,000 cr',0,15000],['1,,1 cr',0,null],['9007199254740993 cr',0,null],[null,0,null]]){
  const {run}=game();
  run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:10,system:'Chugoku',port:'Kyoto Base',credits:712,log:[]});p.rep['Kusari Naval Forces']=17;
   const label=${JSON.stringify(label)};if(label)p.log.push('Completed · '+ClassicStory[8].title+' · '+label);
   save();startPilot('classic');save();startPilot('classic');`);
  assert.equal(run('p.credits'),712+increment);
  assert.equal(run('p.folioCommission??null'),total);
  assert.equal(run("p.rep['Kusari Naval Forces']"),17);
 }
});

test('a versionless Arch pilot keeps either the original prototype offer or an explicitly saved larger one',()=>{
 for(const promise of [null,18000]){
  const {run}=game();
  run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:"Takase's Arch",mission:{
   source:'story',index:8,system:'Tohoku',step:2,n:0,legacyReward:${promise}}});save();startPilot('classic')`);
  assert.equal(run('p.mission.archRevision'),1);
  assert.equal(run('p.mission.legacyReward'),promise??15000);
 }
});

for(const choice of ['photograph','remember']){
 test('the empty chair keeps the '+choice+' decision and admits Hasumi after Sumi speaks',()=>{
  const {run}=game();
  run(`renderer.card=()=>{};mountViewer=()=>{};p=newPilot('classic');
   Object.assign(p,{chapter:8,system:'Chugoku',port:'Kyoto Base',ondaFell:true,archFolio:true,
    folioCustody:'Rook',cedarTagChoice:'${choice}',cedarTagPhoto:${choice==='photograph'},
    mission:{source:'story',index:8,step:6,n:0,system:'Chugoku',archRevision:2,archRecalled:['back']}});
   spawnLocal();stationPage('arch');
   const cue=()=>archLines('home')[p.mission.archLine||0];`);
  for(const key of ['back','table','tell','listen','choose','handle','names']){
   assert.equal(run('cue()'),key);
   assert.equal(run('storyBackdrop'),key==='back'?'arch-recorder':'arch-empty-chair');
   run(key==='choose'?"doAction('arch:handle')":"doAction('arch:next')");
  }
  run("save();startPilot('classic');stationPage('arch')");
  const photo=choice==='photograph';
  assert.equal(run('cue()'),photo?'cedarPrint':'cedarDirections');
  assert.equal(run('storyBackdrop'),photo?'cedar-valve-mark':'arch-empty-chair');
  assert.match(run("folioRoomBrief('home')"),photo?/photograph/:/where to find the marked valve/);
  for(const key of ['fury','debt','read','contact','lead']){
   run("doAction('arch:next')");
   assert.equal(run('cue()'),key);
   assert.equal(run('storyBackdrop'),'arch-hasumi-table');
   assert.equal(run('p.folioCustody'),['contact','lead'].includes(key)?'Kade':'Rook');
  }
 });
}

test('reel transport conserves tape area and admits no shortcut through the supper decision',()=>{
 const {run}=game();
 const vertices=run('archRecorderMesh()');
 assert.equal(vertices.length%21,0);
 assert.ok(vertices.every(Number.isFinite));
 for(let i=0;i<vertices.length;i+=7)assert.ok(Math.abs(Math.hypot(...vertices.slice(i+3,i+6))-1)<1e-6);
 const poses=run('Array.from({length:101},(_,i)=>archTapePose(i/100,9))');
 for(const [i,pose] of poses.entries()){
  assert.ok(Math.abs(pose.left**2+pose.right**2-191**2-155**2)<1e-7);
  if(i){
   const prev=poses[i-1];
   for(const [reel,angle] of [['left','a'],['right','b']]){
    const paid=(prev[angle]-pose[angle])*(prev[reel]+pose[reel])/2;
    assert.ok(Math.abs(paid-(pose.travel-prev.travel))<1e-6);
   }
  }
 }
 run(`renderer.card=()=>{};mountViewer=()=>{};p=newPilot('classic');
  Object.assign(p,{chapter:8,system:'Chugoku',port:'Kyoto Base',ondaFell:true,archFolio:true,
   folioCustody:'Rook',mission:{source:'story',index:8,step:6,n:0,system:'Chugoku',archRevision:2,archRecalled:['witness','back']}});
  spawnLocal();stationPage('arch');const cue=()=>archLines('home')[p.mission.archLine||0];`);
 run("doAction('arch:next');doAction('arch:previous')");
 assert.equal(run('cue()'),'witness');
 run("doAction('arch:closeLog');save();startPilot('classic');stationPage('arch')");
 assert.equal(run('cue()'),'table');
 run("doAction('arch:previous');for(let i=0;i<3;i++)doAction('arch:next');doAction('arch:closeLog')");
 assert.equal(run('cue()'),'choose');
 assert.equal(run('p.folioCustody'),'Rook');
});
