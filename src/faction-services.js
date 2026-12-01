'use strict';
function portOwner(port){const name=typeof port==='string'?port:port?.name;return sys().ports?.find(o=>o.name===name)?.owner||sys().house}
function factionStanding(faction){return p.rep[faction]??p.rep[sys().house]??0}
function dockingAllowed(port){if(!port||!['planet','station'].includes(port.kind))return true;
 // Authored mission clearance must not trap a campaign at its required berth.
 if(p.mission?.source==='story'&&step()?.kind==='dock'&&port.id===objectiveId)return true;
 return factionStanding(portOwner(port))>-40;
}
function checkDocking(port){if(dockingAllowed(port))return true;flight.auto=null;flight.autoMode=null;say('Docking denied. Your transponder is flagged as hostile. Seek a broker at a neutral port.',port.name);notify('Hostile reputation · clearance denied');return false}
function reconciliationCost(faction){return Math.round(1500+Math.max(0,-(p.rep[faction]||0))*45)}
function reconcileFaction(faction){if(mode!=='station'||!Object.hasOwn(p.rep,faction)||p.rep[faction]>=0)return false;const cost=reconciliationCost(faction);if(p.credits<cost)return false;p.credits-=cost;p.rep[faction]=0;log('Broker settled standing · '+faction);save();return true}
function brokerBody(){const entries=Object.entries(p.rep).filter(([,value])=>value<0);return '<div class="section"><h3>Reputation broker</h3><p>A neutral broker can settle outstanding faction disputes. Payment restores neutral standing, not friendship.</p>'+entries.map(([f,value])=>'<div class="equiprow"><div><b>'+esc(f)+'</b><div class="small">Standing '+Math.round(value)+' → 0</div></div>'+button(num(reconciliationCost(f))+' cr','reconcile:'+encodeURIComponent(f),'smallBtn','',p.credits<reconciliationCost(f))+'</div>').join('')+(entries.length?'':'<p>No outstanding faction disputes.</p>')+'</div>'}
