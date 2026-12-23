'use strict';
const namedSavesKey='rook.named-pilots.1',recoverySaveKey='rook.pilot-recovery.1';
function validPilotRecord(s){return !!s&&['classic','register','free'].includes(s.slot)&&!!systemByName(s.system)&&!!U.ships[s.ship]&&!!U.guns[s.gun]&&Number.isFinite(s.credits)&&s.credits>=0&&!!s.up&&Array.isArray(s.visited)&&Array.isArray(s.log)&&!!s.cargo&&Array.isArray(s.gunOwned)&&s.gunOwned.every(i=>U.guns[i])&&s.chapter>=0&&s.chapter<=13;}
function namedPilotSaves(){const rows=readStore(namedSavesKey,[]);return Array.isArray(rows)?rows.filter(row=>row&&typeof row.id==='string'&&typeof row.name==='string'&&validPilotRecord(row.pilot)):[];}
// If storage is revoked between a failed slot write and its rollback, keep the
// displaced row available in this session and retry on the next recovery read.
const pendingRecoveryWrites=new Map();
function restoreRecoveryBytes(key,value){
 if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);
}
function readPilotRecovery(key){
 if(!pendingRecoveryWrites.has(key))return readStore(key,null);
 const bytes=pendingRecoveryWrites.get(key);
 try{restoreRecoveryBytes(key,bytes);pendingRecoveryWrites.delete(key)}catch{}
 try{return JSON.parse(bytes)}catch{return null}
}
function recoveryPilotSave(){const row=readPilotRecovery(recoverySaveKey);return row&&validPilotRecord(row.pilot)?row:null;}
const buffaloSaveKey='rook.campaign-save.33115',buffaloRecoveryKey='rook.campaign-recovery.33115';
const campaignCheckpoints=[
 {id:'campaign-33115',recovery:'before-buffalo',name:'Mission 11: Buffalo Base',system:'New York',key:buffaloSaveKey,backup:buffaloRecoveryKey,
  matches:pilot=>pilot.port==='Buffalo Base'&&ClassicStory[10].steps[pilot.mission.step]?.expedition==='rescueShortcut'},
 {id:'campaign-33105',recovery:'before-rendezvous',name:'Mission 11: Route to Zone 21',system:'New York',retry:'frostlineCheckpoint',stamp:'rendezvousCheckpoint',key:'rook.campaign-save.33105',backup:'rook.campaign-recovery.33105',
  matches:pilot=>!pilot.port&&pilot.loc?.pos?.length===3&&pilot.loc.pos.every(Number.isFinite)&&
   ClassicStory[10].steps[pilot.mission.step]?.expedition==='rescueFence'&&pilot.mission.expeditionState?.vigilArray?.rendezvousStart===true},
 {id:'campaign-33110',recovery:'before-prison-escape',name:'Mission 11: Flee from Prison',system:'Alaska',retry:'prisonCheckpoint',stamp:'prisonLaunchCheckpoint',key:'rook.campaign-save.33110',backup:'rook.campaign-recovery.33110',
  matches:prisonLaunchPilot}
];
// The retail key save reruns AKescape_init. Only a launch record can supply
// the pilot's inventory. Flight orders and ship poses come from the mission.
const prisonLaunchMark=[65165,0,15065],prisonLaunchHeading=[.0401,.0177,.9966,-.0693];
function prisonLaunchPilot(pilot){
 const m=pilot.mission,s=m?.expeditionState,r=s?.prisonEscape,loc=pilot.loc;
 const empty=value=>Array.isArray(value)&&value.length===0;
 const vector=value=>Array.isArray(value)&&value.length===3&&value.every(Number.isFinite);
 return !pilot.port&&pilot.iversAboard&&!pilot.striderFell&&pilot.chapter===10&&m?.system==='Alaska'&&
  ClassicStory[10].steps[m.step]?.expedition==='rescueEscape'&&s?.leg==='rescueEscape'&&
  s.phase==='start'&&s.age===0&&s.route===0&&s.section===0&&empty(s.heard)&&empty(s.lost)&&r?.clock===0&&
  empty(r.calls)&&empty(r.heard)&&Object.keys(r).every(k=>['clock','calls','heard','helm','focus'].includes(k))&&
  vector(loc?.pos)&&dist(loc.pos,prisonLaunchMark)<.01&&[loc.yaw,loc.pitch,loc.roll].every(Number.isFinite)&&
  ['kade','ward','strider','tender'].every(role=>vector(s.ships?.[role]?.pos)||
   role==='tender'&&m.rescueTenderLost&&!m.prisonWing?.tender&&!s.ships?.tender);
}
function freshPrisonLaunch(point,created){
 const pilot=JSON.parse(JSON.stringify(point)),m=pilot.mission;
 const frame=prisonFormation(prisonLaunchMark,prisonLaunchHeading),axes=V.basis(frame.yaw,frame.pitch);
 const up=V.unit(V.sub(frame.position([0,1,0]),prisonLaunchMark));
 pilot.loc={pos:prisonLaunchMark.slice(),yaw:frame.yaw,pitch:frame.pitch,
  roll:Math.atan2(-V.dot(up,axes[0]),V.dot(up,axes[1])),controlBank:0};
 const fleet=prisonFormation([65065,0,15730],[0,0,1,0]);
 const ships={};
 for(const [role,pos] of [['kade',[65065,0,15530]],['ward',[65065,0,15630]],
  ['strider',fleet.position(frostlineCruiserSeats[0])],['tender',fleet.position(frostlineCruiserSeats[1])]]){
  ships[role]={pos,yaw:0,pitch:0,roll:0,vel:[0,0,0]};
 }
 m.expeditionState={leg:'rescueEscape',phase:'start',age:0,route:0,section:0,ships,lost:[],heard:[],
  origin:frostlinePrisonFix.slice(),prisonEscape:{clock:0,calls:[],heard:[],helm:{vel:[0,0,0],throttle:0,charge:0,cruise:false}}};
 m.prisonWing=Object.fromEntries(['kade','ward','strider','tender','cruiserEscort0','cruiserEscort1','cruiserEscort2',
  'selvedge0','selvedge1','selvedge2','selvedge3'].map(role=>[role,{}]));
 delete m.expeditionHull;delete m.rescueTenderLost;delete m.rescueOnAir;m.expeditionCalls=[];
 m.prisonLaunchCheckpoint=created;
 return pilot;
}
function savePrisonLaunchRecord(point,legacy=false){
 const entry=campaignCheckpoints[2];
 if(!validPilotRecord(point)||point.slot!=='classic'||point.system!==entry.system||point.mission?.source!=='story'||point.mission.index!==10||!entry.matches(point))return;
 if(legacy&&(campaignSave(entry)||readStore(entry.key,null)?.deleted!=null))return;
 const stamp=point.mission.prisonLaunchCheckpoint;
 const created=Number.isFinite(stamp)&&stamp>0?stamp:Number.isFinite(point.last)&&point.last>0?point.last:Date.now();
 writeCampaignCheckpoint(entry,created,freshPrisonLaunch(point,created));
}
function campaignSave(record,recovery=false){
 const row=recovery?readPilotRecovery(record.backup):readStore(record.key,null);
 if(!row||!validPilotRecord(row.pilot))return null;
 if(recovery)return row.id===record.recovery?row:null;
 if(record.retry==='prisonCheckpoint'&&(!Number.isFinite(row.created)||row.created<=0||row.pilot.mission?.prisonLaunchCheckpoint!==row.created))return null;
 const pilot=row.pilot;
 return row.id===record.id&&pilot.slot==='classic'&&pilot.system===record.system&&pilot.mission?.source==='story'&&
  pilot.mission.index===10&&record.matches(pilot)?row:null;
}
function buffaloSave(recovery=false){return campaignSave(campaignCheckpoints[0],recovery)}
function writeCampaignCheckpoint(record,created,pilot){
 try{
  localStorage.setItem(record.key,JSON.stringify({id:record.id,name:record.name,created,pilot}));
  return true;
 }catch{notify('Unable to store campaign checkpoint · '+record.name);return false}
}
function recordBuffaloCheckpoint(){
 const m=p.mission;
 if(presidentialRoom()!=='roster'||m.source!=='story'||m.index!==10)return;
 // M11 bse_Li0112 attaches the reunion to the live landing. Its separate
 // key_save_Buffalo trigger restores mlog_27 and does not attach that scene.
 const prior=buffaloSave();
 // A reopened imported pilot never displaces a different local landing.
 if(m.buffaloCheckpoint!=null&&prior){
  if(m.buffaloCheckpoint!==prior.created||prior.pilot.plateQuestion===p.plateQuestion||!['aunt','ticket'].includes(p.plateQuestion))return;
  prior.pilot.plateQuestion=p.plateQuestion;
  try{localStorage.setItem(buffaloSaveKey,JSON.stringify(prior))}catch{notify('Unable to update the Buffalo campaign checkpoint')}
  return;
 }
 // A portable mid-reunion pilot can arrive in a different browser without
 // its companion checkpoint. Honor a deletion made in this browser.
 if(m.buffaloCheckpoint!=null&&readStore(buffaloSaveKey,null)?.deleted===m.buffaloCheckpoint)return;
 const created=m.buffaloCheckpoint??Math.max(Date.now(),(prior?.created||0)+1);
 save();
 const pilot=Registry.pilot(JSON.parse(JSON.stringify(p))),mission=pilot.mission;
 storySalvageReceipts(mission);
 mission.step=ClassicStory[10].steps.findIndex(stage=>stage.expedition==='rescueShortcut');
 mission.n=0;mission.buffaloCheckpoint=created;pilot.loc=null;
 delete mission.rescueLine;delete mission.rescuePending;delete mission.striderDeckCue;delete mission.wardCue;delete mission.reportCue;
 delete mission.expeditionState;delete mission.remaining;
 if(writeCampaignCheckpoint(campaignCheckpoints[0],created,pilot))m.buffaloCheckpoint=created;
}
const pilotModes={classic:'The Hollow Choir',register:'The Second Register',free:'Free flight'};
function pilotLocation(pilot){
 const system=DisplayNames.text(pilot.system);
 return pilot.port?DisplayNames.text(pilot.port)+' · '+system:system+' · In flight';
}
function pilotSaveLabel(pilot,created){
 return pilotLocation(pilot)+' · '+new Date(created).toLocaleString();
}
function canSavePilot(){
 return !!p&&['flight','station','menu'].includes(mode)&&stack[0]!=='home'&&
  (!!p.port||!!flight?.pos?.every(Number.isFinite));
}
// A read failure must never be mistaken for an empty library on the next write.
function editPilotLibrary(edit){
 const rows=JSON.parse(localStorage.getItem(namedSavesKey)??'[]');
 if(!Array.isArray(rows))throw Error('Unreadable pilot library');
 localStorage.setItem(namedSavesKey,JSON.stringify(edit(rows)));
}
function storePilotCopy(pilot,name,prefix=''){
 if(!validPilotRecord(pilot))throw Error('Incomplete pilot');
 const created=Date.now();
 const label=String(name||'').trim().slice(0,64)||prefix+pilotSaveLabel(pilot,created);
 editPilotLibrary(rows=>{
  let id=String(created);while(rows.some(row=>row?.id===id))id+='x';
  return [{id,name:label,created,pilot},...rows];
 });
 return label;
}
function createNamedPilotSave(name){
 if(!canSavePilot())return false;
 try{
  save();
  const label=storePilotCopy(p,name);
  notify('Saved checkpoint · '+label);
  return true;
 }catch{notify('Unable to store checkpoint · export your pilot or free browser space');return false}
}
let restartChoice=null;
function restartPilotPage(slot){
 if(mode!=='menu'||!['campaigns','saves','pause'].includes(page)||!Object.hasOwn(pilotModes,slot))return;
 const live=canSavePilot();
 if(live&&p.slot!==slot)return;
 const pilot=live?p:readStore(slotKey(slot),null);
 if(!validPilotRecord(pilot)||pilot.slot!==slot)return;
 stack.push(page);page='restart';restartChoice=slot;
 const body='<article class="leftcard"><span class="eyebrow">'+esc(pilotModes[slot])+'</span>'+
  '<h2>'+esc(pilotLocation(pilot))+'</h2><p>'+num(pilot.credits)+' cr · '+esc(U.ships[pilot.ship].name)+'</p>'+
  '<p>Your current pilot will be saved under “Before restart” in Saved pilots. You can load that checkpoint later. Other pilots and settings stay as they are.</p>'+
  '<div class="actions">'+button('Cancel','back','act primary')+button('Save and restart','confirmrestart:'+slot)+'</div></article>';
 shell('Pilot records','Restart game?',body);
}
function restartPilot(slot){
 if(mode!=='menu'||page!=='restart'||slot!==restartChoice||!Object.hasOwn(pilotModes,slot))return;
 const live=canSavePilot();
 if(live&&p.slot!==slot)return;
 try{
  if(live)save();
  const pilot=live?p:JSON.parse(localStorage.getItem(slotKey(slot)));
  if(pilot?.slot!==slot)throw Error('Pilot unavailable');
  storePilotCopy(pilot,'','Before restart · ');
  // A missing autosave goes through the same opening sequence as first play.
  localStorage.removeItem(slotKey(slot));
 }catch{
  notify('Restart cancelled · unable to back up this pilot. Check browser storage.');
  return;
 }
 restartChoice=null;AudioDeck.stopVoice();warp=null;stack.length=0;
 startPilot(slot);
}
// Materialize the normal ship, fitting and helm records before comparing a
// just-loaded flight. Exclude only the save timestamp and the retry itself.
function comparableCampaignFlight(pilot,key){
 const mission=pilot.mission;
 return JSON.stringify({...pilot,last:0,mission:{...mission,expeditionState:{...mission.expeditionState,[key]:undefined}}});
}
function loadNamedPilotSave(id){
 const campaign=campaignCheckpoints.find(entry=>id===entry.id||id===entry.recovery);
 const row=campaign?campaignSave(campaign,id===campaign.recovery):id==='recovery'?recoveryPilotSave():namedPilotSaves().find(row=>row.id===id);if(!row)return false;
 // Save the displaced pilot first. A failed destination write must undo
 // that replacement, including when the player is loading the recovery itself.
 const backupKey=campaign?.backup||recoverySaveKey;
 const retryKey=id===campaign?.id&&campaign.retry;
 let replaced=false,oldBackup=null;
 try{
  if(p)save();
  const previous=p?.slot===row.pilot.slot?p:readStore(slotKey(row.pilot.slot),null);
  // The ordinary docked save clock changes between consecutive Load clicks.
  const sameLanding=id==='campaign-33115'&&previous&&
   JSON.stringify({...previous,last:0})===JSON.stringify({...row.pilot,last:0});
  const retry=retryKey&&previous?.mission?.expeditionState?.[retryKey];
  const sameFlight=retry&&retry.mission?.[campaign.stamp]===row.created&&
   comparableCampaignFlight(previous,retryKey)===comparableCampaignFlight(retry,retryKey);
  if(validPilotRecord(previous)&&!sameLanding&&!sameFlight){
   oldBackup=pendingRecoveryWrites.has(backupKey)?pendingRecoveryWrites.get(backupKey):localStorage.getItem(backupKey);
   const backup={id:campaign?.recovery||'recovery',name:'Before loading '+(campaign?.name||row.name),created:Date.now(),pilot:previous};
   localStorage.setItem(backupKey,JSON.stringify(backup));replaced=true;
  }
  // Give the restored sortie its ordinary death retry, without nesting a pilot
  // snapshot inside itself in the named record.
  const pilot=retryKey==='prisonCheckpoint'?freshPrisonLaunch(row.pilot,row.created)
   :retryKey?JSON.parse(JSON.stringify(row.pilot)):row.pilot;
  if(retryKey)pilot.mission.expeditionState[retryKey]=retryKey==='prisonCheckpoint'?JSON.parse(JSON.stringify(pilot)):row.pilot;
  localStorage.setItem(slotKey(pilot.slot),JSON.stringify(pilot));
  if(replaced)pendingRecoveryWrites.delete(backupKey);
 }catch{
  if(replaced){
   try{restoreRecoveryBytes(backupKey,oldBackup);pendingRecoveryWrites.delete(backupKey)}
   catch{
    pendingRecoveryWrites.set(backupKey,oldBackup);
    notify('Load failed · recovery is available in this session until browser storage returns');return false;
   }
  }
  notify('Unable to load checkpoint · browser storage is unavailable');return false;
 }
 AudioDeck.stopVoice();warp=null;stack.length=0;
 if(retryKey)radio=null;
 startPilot(row.pilot.slot);
 if(retryKey){
  save();
  const restart=JSON.parse(comparableCampaignFlight(p,retryKey));restart.last=p.last;
  p.mission.expeditionState[retryKey]=restart;
  save();
 }
 notify('Loaded checkpoint · '+row.name);return true;
}
function deleteNamedPilotSave(id){
 const campaign=campaignCheckpoints.find(entry=>id===entry.id||id===entry.recovery);
 try{
  if(campaign&&id===campaign.id){
   const row=campaignSave(campaign);
   if(row)localStorage.setItem(campaign.key,JSON.stringify({deleted:row.created}));
  }else if(campaign||id==='recovery'){
   const key=campaign?.backup||recoverySaveKey;localStorage.removeItem(key);pendingRecoveryWrites.delete(key);
  }else editPilotLibrary(rows=>rows.filter(row=>row?.id!==id));
  return true;
 }catch{notify('Unable to delete checkpoint');return false}
}
function pilotSavesPage(){
 // Some older in-flight saves retain the actual rendezvous retry. Promote
 // that recorded pilot, never the later position or supplies of its owner.
 const classic=p?.slot==='classic'?p:readStore(slotKey('classic'),null);
 const point=classic?.mission?.expeditionState?.frostlineCheckpoint;
 if(point)saveRendezvousRecord(point,true);
 if(classic?.slot==='classic'&&classic.mission?.source==='story'&&classic.mission.index===10&&
  classic.mission.expeditionState?.leg==='rescueEscape'&&classic.mission.expeditionState.prisonCheckpoint)
  savePrisonLaunchRecord(classic.mission.expeditionState.prisonCheckpoint,true);
 const live=canSavePilot();
 const create=live?'<article class="leftcard"><label for="saveName" class="eyebrow">New checkpoint · '+esc(pilotLocation(p))+'</label>'+
  '<div class="actions"><input id="saveName" type="text" maxlength="64" autocomplete="off" placeholder="Leave blank for location and time">'+
  button('Save checkpoint','savepilot','act primary')+'</div></article>':'';
 const saved=[...namedPilotSaves(),recoveryPilotSave(),...campaignCheckpoints.flatMap(entry=>[campaignSave(entry),campaignSave(entry,true)])].filter(Boolean);
 const list=saved.map(row=>'<article class="equiprow"><div style="min-width:0;overflow-wrap:anywhere"><b>'+esc(row.name)+'</b><div class="small">'+
  esc(pilotModes[row.pilot.slot])+' · '+esc(pilotLocation(row.pilot))+' · '+num(row.pilot.credits)+' cr</div><div class="small">'+
  esc(new Date(row.created).toLocaleString())+'</div></div><div class="actions">'+
  button('Load checkpoint','loadpilot:'+row.id,'smallBtn','Replace this mode’s active pilot; current pilot retained as recovery')+
  button('Delete','deletepilot:'+row.id,'smallBtn')+'</div></article>').join('');
 const restarts=live?'':Object.keys(pilotModes).filter(id=>validPilotRecord(readStore(slotKey(id),null)))
  .map(id=>button('Restart '+pilotModes[id],'restart:'+id,'smallBtn')).join('');
 shell('Pilot records','Saved pilots',create+'<p>Checkpoints stay in this browser. Loading keeps a recovery copy of the pilot it replaces. Use Export pilot for an external backup.</p>'+
  (list||'<p>No checkpoints yet.</p>'),restarts);
 if(live)$('#saveName').onkeydown=e=>{
  if(e.isComposing||!['Enter','Escape'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  if(!e.repeat)doAction(e.key==='Enter'?'savepilot':'back');
 };
}
