'use strict';
const passageKey=(a,b)=>[a,b].sort().join('|');
function knownPassage(a,b){const passage=PassageDetails[passageKey(a,b)];if(!passage)return false;if(passage.physical!=='hole'||p.knownPassages?.[passageKey(a,b)]||(p.visited?.includes(a)&&p.visited?.includes(b)))return true;
 const destinations=[routeEnd,...(p.mission?currentDef().steps.map(st=>st.system||currentDef().system||p.mission.system):[])].filter(Boolean);return destinations.some(name=>{const path=dispatchCourse(p.system,name)||systemPath(p.system,name);return path.slice(1).some((n,i)=>passageKey(path[i],n)===passageKey(a,b))});}
function locationKey(e){return p.system+'/'+(e.entry||[e.kind,e.name,e.portalIndex??''].join('/'))}
function discoveryContact(e){return e.kind==='hole'||e.kind==='wreck'&&!e.recoveryLog}
function locationKnown(e){return !discoveryContact(e)||!!p.localDiscoveries?.[locationKey(e)]||(e.kind==='hole'&&(!!p.charted?.[p.system]||!!p.knownPassages?.[passageKey(p.system,e.destination)]||(PassageDetails[passageKey(p.system,e.destination)]?.physical==='hole'&&knownPassage(p.system,e.destination))))}
function discoveryRange(e){return Math.min(e.kind==='hole'?1200:e.alborada?900+e.r:900,environment.sensorRange,environmentAt(e.pos).sensorRange)}
function rememberLocation(e,source='Surveyed',bearingOnly=source==='Purchased coordinates'){if(!discoveryContact(e)||e.dead)return false;p.localDiscoveries=p.localDiscoveries||{};const key=locationKey(e),prior=p.localDiscoveries[key];
 if(prior){
  if(!prior.bearingOnly||bearingOnly)return false;
  delete prior.bearingOnly;log(source+' · '+e.name);return true;
 }
 p.localDiscoveries[key]={system:p.system,name:e.name,kind:e.kind,position:e.pos.slice(),destination:e.destination||null};
 if(e.kind==='wreck'&&bearingOnly)p.localDiscoveries[key].bearingOnly=true;if(e.destination){p.knownSystems=[...new Set([...(p.knownSystems||[]),e.destination])];p.knownPassages=p.knownPassages||{};p.knownPassages[passageKey(p.system,e.destination)]=true}log(source+' · '+e.name);return true}
function updateDiscoveries(){
 const met=updateNotebookSightings();
 const mining=recordMiningDiscoveries(),patrol=recordPatrolDiscoveries(),political=recordPoliticalDiscoveries();
 let changed=met||mining||patrol||political;
 for(const e of world)if(discoveryContact(e)&&!e.dead&&dist(e.pos,flight.pos)<=discoveryRange(e))changed=rememberLocation(e)||changed;
 if(changed)save();
}
function chartContactVisible(e){return !!(e?.strikeResult&&!e.dead)||sensorVisible(e)||!!e&&!e.dead&&discoveryContact(e)&&locationKnown(e)}
function learnPassagePath(path){p.knownPassages=p.knownPassages||{};for(let i=1;i<path.length;i++)if(PassageDetails[passageKey(path[i-1],path[i])]?.physical==='hole')p.knownPassages[passageKey(path[i-1],path[i])]=true}
