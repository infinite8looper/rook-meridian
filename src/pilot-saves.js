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
function buffaloSave(recovery=false){
 const row=recovery?readPilotRecovery(buffaloRecoveryKey):readStore(buffaloSaveKey,null);
 if(!row||!validPilotRecord(row.pilot))return null;
 if(recovery)return row.id==='before-buffalo'?row:null;
 return row.id==='campaign-33115'&&row.pilot.slot==='classic'&&row.pilot.port==='Buffalo Base'&&
  row.pilot.system==='New York'&&row.pilot.mission?.source==='story'&&row.pilot.mission.index===10&&
  ClassicStory[10].steps[row.pilot.mission.step]?.expedition==='rescueShortcut'?row:null;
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
 try{
  localStorage.setItem(buffaloSaveKey,JSON.stringify({id:'campaign-33115',name:'Mission 11: Buffalo Base',created,pilot}));
  m.buffaloCheckpoint=created;
 }catch{notify('Unable to store the Buffalo campaign checkpoint')}
}
function createNamedPilotSave(name){
 if(!p?.port||!['station','menu'].includes(mode)){notify('Dock before creating a named save');return false;}
 const rows=namedPilotSaves();if(rows.length>=20){notify('Named save limit reached · delete an older checkpoint');return false;}
 try{name=String(name||'').trim().slice(0,64)||p.port;save();let id=String(Date.now());while(rows.some(row=>row.id===id))id+='x';
 const row={id,name,created:Date.now(),pilot:JSON.parse(JSON.stringify(p))};
 localStorage.setItem(namedSavesKey,JSON.stringify([row,...rows]));notify('Saved checkpoint · '+name);return true}catch{notify('Unable to store checkpoint · export your pilot instead');return false}
}
function loadNamedPilotSave(id){
 const campaign=id==='campaign-33115'||id==='before-buffalo';
 const row=campaign?buffaloSave(id==='before-buffalo'):id==='recovery'?recoveryPilotSave():namedPilotSaves().find(row=>row.id===id);if(!row)return false;
 // Save the displaced pilot first. A failed destination write must undo
 // that replacement, including when the player is loading the recovery itself.
 const backupKey=campaign?buffaloRecoveryKey:recoverySaveKey;
 let replaced=false,oldBackup=null;
 try{
  if(p)save();
  const previous=p?.slot===row.pilot.slot?p:readStore(slotKey(row.pilot.slot),null);
  // The ordinary docked save clock changes between consecutive Load clicks.
  const sameLanding=id==='campaign-33115'&&previous&&
   JSON.stringify({...previous,last:0})===JSON.stringify({...row.pilot,last:0});
  if(validPilotRecord(previous)&&!sameLanding){
   oldBackup=pendingRecoveryWrites.has(backupKey)?pendingRecoveryWrites.get(backupKey):localStorage.getItem(backupKey);
   const backup={id:campaign?'before-buffalo':'recovery',name:campaign?'Before loading Mission 11: Buffalo Base':'Before loading '+row.name,created:Date.now(),pilot:previous};
   localStorage.setItem(backupKey,JSON.stringify(backup));replaced=true;
  }
  localStorage.setItem(slotKey(row.pilot.slot),JSON.stringify(row.pilot));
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
 AudioDeck.stopVoice();warp=null;stack.length=0;startPilot(row.pilot.slot);notify('Loaded checkpoint · '+row.name);return true;
}
function deleteNamedPilotSave(id){try{if(id==='campaign-33115'){const row=buffaloSave();if(row)localStorage.setItem(buffaloSaveKey,JSON.stringify({deleted:row.created}))}else if(id==='before-buffalo'||id==='recovery'){
 const key=id==='before-buffalo'?buffaloRecoveryKey:recoverySaveKey;localStorage.removeItem(key);pendingRecoveryWrites.delete(key);
 }else localStorage.setItem(namedSavesKey,JSON.stringify(namedPilotSaves().filter(row=>row.id!==id)));return true}catch{notify('Unable to delete checkpoint');return false}}
function pilotSavesPage(){
 const rows=namedPilotSaves(),recovery=recoveryPilotSave(),create=p?.port?'<div class="actions"><input id="saveName" type="text" maxlength="64" aria-label="Checkpoint name" placeholder="Checkpoint name">'+button('Save checkpoint','savepilot','act primary')+'</div>':'<p>Dock at a base or planet to create a named checkpoint.</p>';
 const list=[buffaloSave(),buffaloSave(true),recovery,...rows].filter(Boolean).map(row=>'<article class="equiprow"><div><b>'+esc(row.name)+'</b><div class="small">'+esc(row.pilot.slot)+' · '+esc(row.pilot.system)+' · '+esc(row.pilot.port||'In space')+' · '+num(row.pilot.credits)+' cr</div><div class="small">'+esc(new Date(row.created).toLocaleString())+'</div></div><div class="actions">'+button('Load checkpoint','loadpilot:'+row.id,'smallBtn','Replace this mode’s active pilot; current pilot retained as recovery')+button('Delete','deletepilot:'+row.id,'smallBtn')+'</div></article>').join('');
 shell('Pilot records','Saved pilots','<p>Campaign checkpoints and up to 20 player-named checkpoints are stored in this browser. Loading retains the replaced active pilot as a recovery checkpoint. Export important pilots for an external backup.</p>'+create+list+(!list?'<p>No named checkpoints yet.</p>':''));
}
