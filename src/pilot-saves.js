'use strict';
const namedSavesKey='rook.named-pilots.1',recoverySaveKey='rook.pilot-recovery.1';
function validPilotRecord(s){return !!s&&['classic','register','free'].includes(s.slot)&&!!systemByName(s.system)&&!!U.ships[s.ship]&&!!U.guns[s.gun]&&Number.isFinite(s.credits)&&s.credits>=0&&!!s.up&&Array.isArray(s.visited)&&Array.isArray(s.log)&&!!s.cargo&&Array.isArray(s.gunOwned)&&s.gunOwned.every(i=>U.guns[i])&&s.chapter>=0&&s.chapter<=13;}
function namedPilotSaves(){const rows=readStore(namedSavesKey,[]);return Array.isArray(rows)?rows.filter(row=>row&&typeof row.id==='string'&&typeof row.name==='string'&&validPilotRecord(row.pilot)).slice(0,20):[];}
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
function prisonLaunchPilot(pilot){
 const m=pilot.mission,s=m?.expeditionState,loc=pilot.loc;
 return !pilot.port&&pilot.iversAboard&&ClassicStory[10].steps[m?.step]?.expedition==='rescueEscape'&&
  s?.leg==='rescueEscape'&&s.phase==='start'&&s.prisonEscape?.clock===0&&
  Array.isArray(loc?.pos)&&loc.pos.length===3&&loc.pos.every(Number.isFinite)&&dist(loc.pos,[65165,0,15065])<.01&&
  [loc.yaw,loc.pitch,loc.roll].every(Number.isFinite)&&['kade','ward','strider','tender'].every(role=>{
   const pos=s.ships?.[role]?.pos;return Array.isArray(pos)&&pos.length===3&&pos.every(Number.isFinite);
  });
}
function savePrisonLaunchRecord(point,legacy=false){
 const entry=campaignCheckpoints[2];
 if(!validPilotRecord(point)||point.slot!=='classic'||point.system!==entry.system||point.mission?.source!=='story'||point.mission.index!==10||!entry.matches(point))return;
 if(legacy&&readStore(entry.key,null))return;
 const pilot=JSON.parse(JSON.stringify(point)),created=point.mission.prisonLaunchCheckpoint||point.last||Date.now();
 // The explicit key save reruns AKescape_init, which issues both complete
 // formations. Ordinary Continue and death retry retain the live roster.
 const m=pilot.mission,state=m.expeditionState;
 delete state.prisonCheckpoint;delete m.expeditionHull;
 state.lost=[];state.ships=Object.fromEntries(['kade','ward','strider','tender'].map(role=>{
  const {pos,yaw,pitch,roll}=state.ships[role];
  return [role,{pos,yaw,pitch,roll,vel:[0,0,0]}];
 }));
 m.prisonWing=Object.fromEntries(['kade','ward','strider','tender','cruiserEscort0','cruiserEscort1','cruiserEscort2',
  'selvedge0','selvedge1','selvedge2','selvedge3'].map(role=>[role,{}]));
 m.prisonLaunchCheckpoint=created;
 writeCampaignCheckpoint(entry,created,pilot);
}
function campaignSave(record,recovery=false){
 const row=recovery?readPilotRecovery(record.backup):readStore(record.key,null);
 if(!row||!validPilotRecord(row.pilot))return null;
 if(recovery)return row.id===record.recovery?row:null;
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
 delete mission.rescueLine;delete mission.rescuePending;delete mission.striderDeckCue;
 delete mission.expeditionState;delete mission.remaining;
 if(writeCampaignCheckpoint(campaignCheckpoints[0],created,pilot))m.buffaloCheckpoint=created;
}
function createNamedPilotSave(name){
 if(!p?.port||!['station','menu'].includes(mode)){notify('Dock before creating a named save');return false;}
 const rows=namedPilotSaves();if(rows.length>=20){notify('Named save limit reached · delete an older checkpoint');return false;}
 try{name=String(name||'').trim().slice(0,64)||p.port;save();let id=String(Date.now());while(rows.some(row=>row.id===id))id+='x';
 const row={id,name,created:Date.now(),pilot:JSON.parse(JSON.stringify(p))};
 localStorage.setItem(namedSavesKey,JSON.stringify([row,...rows]));notify('Saved checkpoint · '+name);return true}catch{notify('Unable to store checkpoint · export your pilot instead');return false}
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
  const pilot=retryKey?JSON.parse(JSON.stringify(row.pilot)):row.pilot;
  if(retryKey)pilot.mission.expeditionState[retryKey]=row.pilot;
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
  }else localStorage.setItem(namedSavesKey,JSON.stringify(namedPilotSaves().filter(row=>row.id!==id)));
  return true;
 }catch{notify('Unable to delete checkpoint');return false}
}
function pilotSavesPage(){
 // Some older in-flight saves retain the actual rendezvous retry. Promote
 // that recorded pilot, never the later position or supplies of its owner.
 const classic=p?.slot==='classic'?p:readStore(slotKey('classic'),null);
 const point=classic?.mission?.expeditionState?.frostlineCheckpoint;
 if(point)saveRendezvousRecord(point,true);
 if(classic?.mission?.expeditionState?.prisonCheckpoint)savePrisonLaunchRecord(classic.mission.expeditionState.prisonCheckpoint,true);
 const rows=namedPilotSaves(),recovery=recoveryPilotSave(),create=p?.port?'<div class="actions"><input id="saveName" type="text" maxlength="64" aria-label="Checkpoint name" placeholder="Checkpoint name">'+button('Save checkpoint','savepilot','act primary')+'</div>':'<p>Dock at a base or planet to create a named checkpoint.</p>';
 const list=[...campaignCheckpoints.flatMap(entry=>[campaignSave(entry),campaignSave(entry,true)]),recovery,...rows].filter(Boolean).map(row=>'<article class="equiprow"><div><b>'+esc(row.name)+'</b><div class="small">'+esc(row.pilot.slot)+' · '+esc(row.pilot.system)+' · '+esc(row.pilot.port||'In space')+' · '+num(row.pilot.credits)+' cr</div><div class="small">'+esc(new Date(row.created).toLocaleString())+'</div></div><div class="actions">'+button('Load checkpoint','loadpilot:'+row.id,'smallBtn','Replace this mode’s active pilot; current pilot retained as recovery')+button('Delete','deletepilot:'+row.id,'smallBtn')+'</div></article>').join('');
 shell('Pilot records','Saved pilots','<p>Campaign checkpoints and up to 20 player-named checkpoints are stored in this browser. Loading retains the replaced active pilot as a recovery checkpoint. Export important pilots for an external backup.</p>'+create+list+(!list?'<p>No named checkpoints yet.</p>':''));
}
