import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function buffaloPilot(step=2){
 const {run}=game();
 run(`mountViewer=()=>{};renderWorld=()=>{};resizeOverlay=()=>[1280,800];transitionCover=()=>document.createElement('div');
 p=newPilot('classic');Object.assign(p,{system:'New York',port:${step===2?'null':"'Buffalo Base'"},chapter:10,credits:54321,
  vigilSurvey:1,hearthSurvey:1,striderReply:'duty',cargo:{Gold:2}});
 p.mission={source:'story',index:10,step:${step},n:0,system:p.system,ferryOrigin:'Texas',rescueRevision:1};
 spawnLocal();
 const reopen=()=>startPilot('classic'),menuLoad=id=>{openPage('saves');doAction('loadpilot:'+id)};
 const clearApproach=()=>{for(let i=0;i<2000&&mode==='approach';i++)approachFrame(.05)};
 const land=()=>{
  enterFlight();const state=expeditionState(),base=laneRoutePort('Buffalo Base'),frame=berthFrame(base);
  const dock=()=>{flight.pos=frame.mouth.slice();flight.vel=[0,0,0];flight.speed=flight.throttle=0;focusId=base.id;keyFlight('F3',{})};
  dock();if(flight.sequence||buffaloSave())throw Error('Blocked berth issued clearance or a save');
  for(const foe of expeditionHostiles())hurt(foe,1e5,1e5,'laser',true);
  for(let i=0;i<1200&&(state.phase!=='berth'||['kade','ward'].some(role=>dist(expeditionShip(role).pos,base.pos)>=950));i++)updateFlight(.1);
  dock();for(let i=0;i<100&&!flight.sequence;i++)updateFlight(.02);
  if(flight.sequence?.kind!=='dock'||buffaloSave())throw Error('Checkpoint created before base entry');
  clearApproach();
 };
 const afterMeeting=()=>p.system==='New York'&&p.port==='Buffalo Base'&&mode==='station'&&lastPortTab==='concourse'&&
  step()?.expedition==='rescueShortcut'&&!p.mission.rescueLine&&!p.mission.rescuePending&&!p.mission.striderDeckCue&&
  vigilRescueLog().includes('Strider’s repair berth');
 const launchRoute=()=>{doAction('launch');clearApproach();return mode==='flight'&&!p.port&&expeditionState().leg==='rescueShortcut'};`);
 return run;
}

for(const choice of ['aunt','ticket']){
 test('Buffalo base entry keeps the active '+choice+' reunion and supplies an independent post-meeting Load entry',()=>{
  const run=buffaloPilot();
  run(`const manual=Array.from({length:20},(_,i)=>({id:'kept-'+i,name:'Player save '+i,created:i,pilot:JSON.parse(JSON.stringify(p))}));
   localStorage.setItem(namedSavesKey,JSON.stringify(manual));const previousRecovery={id:'recovery',name:'Previous refit',created:6,pilot:manual[0].pilot};
   localStorage.setItem(recoverySaveKey,JSON.stringify(previousRecovery));const manualsRaw=localStorage.getItem(namedSavesKey),recoveryRaw=localStorage.getItem(recoverySaveKey);
   land();const landing=buffaloSave(),landingCredits=p.credits;
   const opened=mode==='station'&&lastPortTab==='president'&&step().rescueRoom==='roster';
   const lineAtTouchdown=rescueLine('roster');reopen();const restoredLine=rescueLine('roster');
   for(let i=0;i<12&&rescueLine('roster')!=='choose';i++)doAction('president:next');
   p.mission.striderDeckCue.age=1.25;save();reopen();
   const choiceRestored=rescueLine('roster')==='choose'&&p.mission.striderDeckCue.age===1.25&&!p.plateQuestion;
   doAction('president:${choice}');const filed=buffaloSave();reopen();
   const activeAnswer=p.plateQuestion==='${choice}'&&rescueLine('roster')==='${choice}';
   for(let i=0;i<6&&presidentialRoom();i++)doAction('president:next');
   const launched=launchRoute();p.credits+=225;p.cargo.Gold++;save();
   openPage('saves');const list=ui.innerHTML;
   doAction('loadpilot:campaign-33115');const landedAgain=afterMeeting(),backup=buffaloSave(true);
   menuLoad('campaign-33115');const repeatBackup=buffaloSave(true);
   const twoLoads=afterMeeting()&&p.credits===landingCredits&&p.plateQuestion==='${choice}'&&p.cargo.Gold===2;
   const relaunched=launchRoute();menuLoad('before-buffalo');`);
  assert.ok(run("opened&&lineAtTouchdown===restoredLine&&choiceRestored&&activeAnswer&&launched"));
  assert.ok(run("landing.name==='Mission 11: Buffalo Base'&&landing.pilot.mission.step===4&&!landing.pilot.plateQuestion&&filed.created===landing.created"));
  assert.equal(run('filed.pilot.plateQuestion'),choice);
  assert.ok(run("list.includes('loadpilot:campaign-33115')&&list.includes('Player save 19')&&list.includes('Previous refit')"));
  assert.ok(run("landedAgain&&twoLoads&&relaunched&&backup.pilot.credits===landingCredits+225&&!backup.pilot.port&&backup.created===repeatBackup.created"));
  assert.ok(run("mode==='flight'&&p.cargo.Gold===3&&p.credits===landingCredits+225&&localStorage.getItem(namedSavesKey)===manualsRaw&&localStorage.getItem(recoverySaveKey)===recoveryRaw"));
 });
}

test('a legacy pilot still at the Buffalo reunion keeps its line while a completed flight never acquires a fabricated landing save',()=>{
 const run=buffaloPilot(3);
 run(`p.plateQuestion='ticket';p.mission.rescueLine='nurse';save();reopen();
 const legacy=buffaloSave();const active=rescueLine('roster')==='nurse'&&lastPortTab==='president';
 menuLoad('campaign-33115');const restored=afterMeeting()&&p.plateQuestion==='ticket';doAction('deletepilot:campaign-33115');
 save();reopen();const deleted=!buffaloSave();`);
 assert.ok(run("active&&legacy.pilot.plateQuestion==='ticket'&&restored&&deleted"));
 const later=buffaloPilot(4);
 assert.ok(later("save();reopen();afterMeeting()&&!buffaloSave()"));
});

test('an early Load takes the pilot to the flight deck without inventing an answer and a failed recovery write keeps the active pilot',()=>{
 const run=buffaloPilot(3);
 run(`showPresidentialRoom();const reference=localStorage.getItem(buffaloSaveKey),write=localStorage.setItem;
 const raw=localStorage.getItem(slotKey('classic'));
 localStorage.setItem=(k,v)=>{if(k===buffaloRecoveryKey)throw Error('quota');write(k,v)};
 menuLoad('campaign-33115');const safe=step().rescueRoom==='roster'&&readStore(slotKey('classic'),null).mission.step===3&&localStorage.getItem(buffaloSaveKey)===reference;
 localStorage.setItem=write;menuLoad('campaign-33115');`);
 assert.ok(run('safe&&afterMeeting()&&p.plateQuestion==null&&buffaloSave(true).pilot.mission.step===3'));
});

test('a denied active-slot write restores the exact recovery row being loaded and preserves all manual saves',()=>{
 const run=buffaloPilot(3);
 run(`showPresidentialRoom();p.credits=12345;save();
  createNamedPilotSave('Resume the meeting');menuLoad('campaign-33115');
  const rollbackBytes=localStorage.getItem(buffaloRecoveryKey),manualBytes=localStorage.getItem(namedSavesKey);
  const realWrite=localStorage.setItem;let interim=null;
  localStorage.setItem=(key,value)=>{
   if(key===slotKey('classic'))throw Error('QuotaExceededError');
   if(key===buffaloRecoveryKey&&!interim)interim=value;
   realWrite(key,value)
  };
  const failed=loadNamedPilotSave('before-buffalo');
  const intact=localStorage.getItem(buffaloRecoveryKey)===rollbackBytes&&localStorage.getItem(namedSavesKey)===manualBytes;
  localStorage.setItem=realWrite;menuLoad('before-buffalo');`);
 assert.ok(run("!failed&&interim!==rollbackBytes&&intact&&step().rescueRoom==='roster'&&p.credits===12345"));
});

test('a portable mid-reunion save recreates its checkpoint in an empty browser and respects a deliberate local deletion',()=>{
 const run=buffaloPilot(3);
 run(`showPresidentialRoom();for(let i=0;i<10&&rescueLine('roster')!=='choose';i++)doAction('president:next');
  doAction('president:ticket');const created=buffaloSave().created;save();
  localStorage.removeItem(buffaloSaveKey);reopen();const portableLanding=buffaloSave();
  doAction('deletepilot:campaign-33115');reopen();
  const suppressed=buffaloSave()===null&&rescueLine('roster')==='ticket'&&p.plateQuestion==='ticket';`);
 assert.ok(run("portableLanding.created===created&&portableLanding.pilot.plateQuestion==='ticket'&&suppressed"));
});

test('a second storage failure retains the displaced recovery in session and restores it once storage returns',()=>{
 const run=buffaloPilot(3);
 run(`showPresidentialRoom();p.credits=76543;save();menuLoad('campaign-33115');
  const safeBytes=localStorage.getItem(buffaloRecoveryKey),write=localStorage.setItem;
  let backupWrites=0;
  localStorage.setItem=(k,v)=>{
   if(k===slotKey('classic')||k===buffaloRecoveryKey&&++backupWrites>1)throw Error('Storage denied');
   write(k,v)
  };
  const rejected=!loadNamedPilotSave('before-buffalo'),kept=buffaloSave(true);
  localStorage.setItem=write;const recovered=buffaloSave(true);
  const exact=localStorage.getItem(buffaloRecoveryKey)===safeBytes;menuLoad('before-buffalo');`);
 assert.ok(run("rejected&&kept.pilot.credits===76543&&recovered.pilot.credits===76543&&exact&&p.credits===76543&&step().rescueRoom==='roster'"));
});

test('an imported stamped reunion respects a different existing local landing',()=>{
 const run=buffaloPilot(3);
 run(`showPresidentialRoom();const local=localStorage.getItem(buffaloSaveKey);
  p.mission.buffaloCheckpoint+=10;p.mission.rescueLine='ticket';p.plateQuestion='ticket';save();reopen();`);
 assert.ok(run("localStorage.getItem(buffaloSaveKey)===local&&p.plateQuestion==='ticket'&&rescueLine('roster')==='ticket'"));
});
