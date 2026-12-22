import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

for(const [promise,choice] of [['warn','copy'],['roll','lend']]){
 test('The inspection slip remembers the '+promise+' witness and the '+choice+' decision without giving away the back',()=>{
  const {run}=game();
  run(`mountViewer=()=>{};p=newPilot('classic');
  Object.assign(p,{chapter:7,system:'Chugoku',port:'Kyoto Base',yardPromise:'${promise}',brassSpireSurvey:true,credits:110000,
   mission:{source:'story',index:7,step:5,n:0,system:'Chugoku',yardRevision:2,spireSettlement:true,balancePaid:10000,legacyReward:11600,
    yardPatients:[{name:'Masu',state:'lost'},{name:'Iri',state:'aboard'}]}});
  spawnLocal();stationPage('concourse');counter.heading=1.72;counter.spin=true;
  const tag=()=>p.notebook[JSON.stringify(['artifact','heron-slip'])],go=k=>doAction('yard:'+k);
  stationPage('yard');go('tag');`);
  assert.ok(run('!tag()&&!p.heronTagRead'));
  assert.equal(run('storyBackdrop'),'brass-spire-key');
  for(const cue of ['key','key','velvet','velvet','hold']){
   run("go('next')");
   assert.equal(run('storyBackdrop'),'brass-spire-'+cue);
   if(cue!=='hold')assert.ok(run('!tag()'));
  }
  assert.ok(run("validNotebookEntry(tag())&&ui.innerHTML.includes('Read the back')&&!p.heronSignerKnown"));
  assert.doesNotMatch(run('notebookNote(tag())'),/A47|apprentice|scaffold/);
  run("go('tag');startPilot('classic');stationPage('yard')");
  assert.ok(run("counter.heading>3&&ui.innerHTML.includes('05:48')&&p.heronTagRead&&!p.heronSignerKnown"));
  assert.match(run('notebookNote(tag())'),/18.6 kilos.*A47/);
  run("go('tag');go('next')");
  assert.ok(run("counter.heading>3&&ui.innerHTML.includes('A47')"));
  run("go('next');go('tag')");
  assert.ok(run("p.heronSignerKnown&&counter.spin&&!p.mission.inspectionBack"));
  assert.match(run('notebookNote(tag())'),promise==='roll'?/apprentice/:/scaffold/);
  run("go('next');go('next');go('next')");
  assert.equal(run("storyBackdrop"),'brass-spire-tally');
  run(`go('${choice}');go('next');go('next');startPilot('classic')`);
  assert.ok(run(`p.credits===111600&&p.chapter===8&&p.yardRescued.join()==='Iri'&&p.yardSlip==='${choice}'&&yardVisitKeys().includes('homeIri')`));
  assert.equal(run("stationPage('yardVisit');storyBackdrop"),'brass-spire-pegs');
  assert.match(run('notebookNote(tag())'),choice==='copy'?/name stayed here/:/Hasumi has the original/);
 });
}
test('Both witnesses leave distinct ink on the same two-sided scale ticket',()=>{
 const {run}=game();
 run('const a=Landmarks.heronSlip(false),b=Landmarks.heronSlip(true)');
 assert.ok(run('a!==b&&a===Landmarks.heronSlip(false)&&a.p.length!==b.p.length'));
 assert.ok(run('[a,b].every(m=>m.p.every(Number.isFinite)&&m.n.every(Number.isFinite)&&m.p.length===m.c.length&&m.e.length*3===m.p.length&&m.p.some((v,i)=>i%3===2&&v<-.04)&&m.p.some((v,i)=>i%3===2&&v>.04))'));
});

test('The quay tracks Glass Heron without passing a crane post or cable across the sightline',()=>{
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Chugoku',port:'Kyoto Base',brassSpireSurvey:true,chapter:7,
 spireFreighter:{pos:[390,2,1876],phase:'outer',health:1260,shield:55,vel:[0,0,0],yaw:-2.3,pitch:0}});
 spawnLocal();const port=yardPort(),freighter=world.find(e=>e.spireFreighter),hidden=[];
 lastPortTab='spireWindow-quay';
 let shot;renderWorld=cam=>{shot=cam};
 for(let i=0;i<370;i++){
  unloadSpireFreighter(freighter,.1);renderSpireWindow();
  const ray=V.sub(freighter.pos,shot.eye);
  if(V.dot(shot.basis[2],V.unit(ray))<.999)hidden.push(i);
  const axes=V.basis(freighter.yaw,freighter.pitch,freighter.roll);
  for(const z of [-22,-15,-8,0,7,16,21]){
   const delta=V.sub(mountToWorld([0,0,z],freighter.pos,axes,1),shot.eye);
   if(orientedMeshContact(Landmarks.spireQuays(),port.pos,V.basis(port.yaw,port.pitch,port.roll),1,shot.eye,V.unit(delta),V.len(delta)))hidden.push([i,z]);
  }
 }`);
 assert.deepEqual(Array.from(run('hidden')),[]);
 assert.ok(run("p.spireFreighter.phase==='unloading'&&p.spireFreighter.link===1"));
});

test('The watch gallery preserves the current sentence and still lets a first visitor hear the greeting',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:7,system:'Chugoku',port:'Kyoto Base',brassSpireSurvey:true,
  mission:{source:'story',index:7,step:5,n:0,system:'Chugoku',yardRevision:2}});
 spawnLocal();stationPage('concourse');const spoken=[];AudioDeck.speak=line=>spoken.push(line);
 stationPage('spireWindow-quay');stationPage('yard');
 stationPage('spireWindow-quay');stationPage('spireWindow-mast');stationPage('yard');
 const first=ui.innerHTML.includes(yardTalk.academy[1]);
 yardRoomAction('next');`);
 assert.ok(run("first&&spoken.join('|')===[yardTalk.academy[1],yardTalk.student[1]].join('|')"));
});

test('a rock behind the selected transport cannot put a caption across its hull number',()=>{
 const {run}=game();
 run(`const freighter={kind:'escort',name:'Glass Heron',model:43,expeditionRole:'heron',
  yaw:0,pitch:0,roll:0,pos:[0,0,0],scale:1,r:30},eye=[-56,0,0];
 const behind=(x,y,z)=>rockBehindLock({kind:'rock',pos:[x,y,z],r:5},freighter,eye);`);
 assert.ok(run('behind(950,0,0)'));
 assert.equal(run('behind(-25,0,0)'),false);
 assert.equal(run('behind(950,420,0)'),false);
 assert.equal(run('rockBehindLock({kind:"rock"},null,eye)'),false);
});
