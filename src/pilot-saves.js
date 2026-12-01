'use strict';
const namedSavesKey='rook.named-pilots.1',recoverySaveKey='rook.pilot-recovery.1';
function validPilotRecord(s){return !!s&&['classic','register','free'].includes(s.slot)&&!!systemByName(s.system)&&!!U.ships[s.ship]&&!!U.guns[s.gun]&&Number.isFinite(s.credits)&&s.credits>=0&&!!s.up&&Array.isArray(s.visited)&&Array.isArray(s.log)&&!!s.cargo&&Array.isArray(s.gunOwned)&&s.gunOwned.every(i=>U.guns[i])&&s.chapter>=0&&s.chapter<=13;}
function namedPilotSaves(){const rows=readStore(namedSavesKey,[]);return Array.isArray(rows)?rows.filter(row=>row&&typeof row.id==='string'&&typeof row.name==='string'&&validPilotRecord(row.pilot)).slice(0,20):[];}
function recoveryPilotSave(){const row=readStore(recoverySaveKey,null);return row&&validPilotRecord(row.pilot)?row:null;}
function createNamedPilotSave(name){
 if(!p?.port||!['station','menu'].includes(mode)){notify('Dock before creating a named save');return false;}
 const rows=namedPilotSaves();if(rows.length>=20){notify('Named save limit reached · delete an older checkpoint');return false;}
 try{name=String(name||'').trim().slice(0,64)||p.port;save();let id=String(Date.now());while(rows.some(row=>row.id===id))id+='x';
 const row={id,name,created:Date.now(),pilot:JSON.parse(JSON.stringify(p))};
 localStorage.setItem(namedSavesKey,JSON.stringify([row,...rows]));notify('Saved checkpoint · '+name);return true}catch{notify('Unable to store checkpoint · export your pilot instead');return false}
}
function loadNamedPilotSave(id){
 const row=id==='recovery'?recoveryPilotSave():namedPilotSaves().find(row=>row.id===id);if(!row)return false;
 // Keep the overwritten slot as a separate, visible recovery save before replacing it.
 try{if(p)save();const previous=p?.slot===row.pilot.slot?JSON.parse(JSON.stringify(p)):readStore(slotKey(row.pilot.slot),null);
 if(validPilotRecord(previous))localStorage.setItem(recoverySaveKey,JSON.stringify({id:'recovery',name:'Before loading '+row.name,created:Date.now(),pilot:previous}));localStorage.setItem(slotKey(row.pilot.slot),JSON.stringify(row.pilot));}
 catch{notify('Unable to load checkpoint · browser storage is unavailable');return false;}
 AudioDeck.stopVoice();warp=null;stack.length=0;startPilot(row.pilot.slot);notify('Loaded checkpoint · '+row.name);return true;
}
function deleteNamedPilotSave(id){try{if(id==='recovery')localStorage.removeItem(recoverySaveKey);else localStorage.setItem(namedSavesKey,JSON.stringify(namedPilotSaves().filter(row=>row.id!==id)));return true}catch{notify('Unable to delete checkpoint');return false}}
function pilotSavesPage(){
 const rows=namedPilotSaves(),recovery=recoveryPilotSave(),create=p?.port?'<div class="actions"><input id="saveName" type="text" maxlength="64" aria-label="Checkpoint name" placeholder="Checkpoint name">'+button('Save checkpoint','savepilot','act primary')+'</div>':'<p>Dock at a base or planet to create a named checkpoint.</p>';
 const list=[...(recovery?[recovery]:[]),...rows].map(row=>'<article class="equiprow"><div><b>'+esc(row.name)+'</b><div class="small">'+esc(row.pilot.slot)+' · '+esc(row.pilot.system)+' · '+esc(row.pilot.port||'In space')+' · '+num(row.pilot.credits)+' cr</div><div class="small">'+esc(new Date(row.created).toLocaleString())+'</div></div><div class="actions">'+button('Load checkpoint','loadpilot:'+row.id,'smallBtn','Replace this mode’s active pilot; current pilot retained as recovery')+button('Delete','deletepilot:'+row.id,'smallBtn')+'</div></article>').join('');
 shell('Pilot records','Saved pilots','<p>Up to 20 named checkpoints, stored in this browser. Loading retains the replaced active pilot as a recovery checkpoint. Export important pilots for an external backup.</p>'+create+list+(!list?'<p>No named checkpoints yet.</p>':''));
}
