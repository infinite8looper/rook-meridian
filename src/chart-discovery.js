'use strict';
function knownSystems(){const known=new Set([p.system,...(p.visited||[]),...(p.knownSystems||[]),...Object.keys(p.charted||{}).filter(n=>p.charted[n])]);for(const name of p.visited||[])for(const link of systemByName(name)?.links||[])if(knownPassage(name,link))known.add(link);
 // Dispatch supplies the route needed for accepted objectives; retained courses migrate old pilots safely.
 const destinations=[routeEnd,...(p.mission?currentDef().steps.map(st=>st.system||currentDef().system||p.mission.system):[])].filter(Boolean);for(const name of destinations)for(const stop of dispatchCourse(p.system,name)||systemPath(p.system,name))known.add(stop);return known;
}
function systemSurveyed(name){return (p.visited||[]).includes(name)||!!p.charted?.[name]}
function chartedPath(a,b){const dispatch=dispatchCourse(a,b);if(dispatch)return dispatch;const known=knownSystems();if(!known.has(a)||!known.has(b))return [];if(a===b)return [a];const previous=new Map([[a,null]]),queue=[a];for(let i=0;i<queue.length;i++)for(const next of systemByName(queue[i])?.links||[]){if(!known.has(next)||previous.has(next)||!knownPassage(queue[i],next))continue;previous.set(next,queue[i]);if(next===b){const path=[b];while(previous.get(path[0])!==null)path.unshift(previous.get(path[0]));return path}queue.push(next)}return []}
function chartOffers(){const known=knownSystems();return systems.filter(s=>!systemSurveyed(s.name)&&s.name!==p.system&&(known.has(s.name)||s.links.some(n=>known.has(n)))).sort((a,b)=>a.name.localeCompare(b.name))}
function chartPrice(name){return 450+Math.max(1,systemPath(p.system,name).length-1)*250}
function buyChart(name){if(mode!=='station'||!p.port||!chartOffers().some(s=>s.name===name))return false;const price=chartPrice(name);if(p.credits<price)return false;const path=systemPath(p.system,name);if(!path.length)return false;p.credits-=price;learnPassagePath(path);p.charted=p.charted||{};for(const stop of path)p.charted[stop]=true;log('Purchased survey · '+name);save();return true}
// The named GF_NPC records at these four Texas bars quote different prices
// for the same passage. Each sells the fix of one jump hole on this chart.
const texasPassageAgents={
 Houston:[
  ['li0401_bounty_001_f','Bounty Hunters Guild',40,'Guild escort pilot','California',7000],
  ['li0401_bounty_002_m','Bounty Hunters Guild',40,'Guild warrant pilot','New York',7500]],
 'Battleship Atchafalaya':[
  ['li0403_bounty_001_m','Bounty Hunters Guild',40,'Guild patrol pilot','Hudson',7000],
  ['li0403_bounty_002_m','Bounty Hunters Guild',40,'Guild scout','Hudson',6500]],
 'Beaumont Base':[
  ['li0404_junkers_001_m','Junkers',20,'Salvage foreman','Hudson',5000],
  ['li0404_junkers_002_m','Junkers',20,'Salvage tug pilot','Hudson',4500],
  ['li0404_junkers_003_m','Junkers',20,'Wreck surveyor','Hudson',5500],
  ['li0404_rogues_001_m','Liberty Rogues',40,'Freebooter courier','Hudson',3000],
  ['li0404_rogues_002_m','Liberty Rogues',40,'Freebooter scout','Hudson',2500],
  ['li0404_rogues_003_m','Liberty Rogues',40,'Freebooter hauler','Hudson',3100]],
 'LPI Sugarland':[['li0405_bounty_001_f','Bounty Hunters Guild',40,'Guild transfer pilot','Hudson',8000]]
};
function localPassageOffer(){
 if(p.system!=='Texas'||!p.port)return null;
 const rows=texasPassageAgents[p.port];
 if(!rows)return null;
 const [id,faction,minStanding,speaker,destination,price]=rows[barIndex%rows.length];
 if(factionStanding(faction)<minStanding)return null;
 const hole=world.find(e=>e.kind==='hole'&&!e.dead&&e.destination===destination);
 return hole&&!locationKnown(hole)?{id,speaker,price,hole}:null;
}
function passageTipBody(){
 const offer=localPassageOffer();if(!offer)return '';
 return '<div class="section"><h3>Passage coordinates</h3><b>'+esc(offer.speaker)+'</b><p>'+esc(offer.hole.name)+
  '</p>'+button('Buy coordinates · '+num(offer.price)+' cr','buyfix:'+offer.id,'smallBtn','',p.credits<offer.price)+'</div>';
}
function buyPassageTip(id){
 const offer=localPassageOffer();
 if(mode!=='station'||lastPortTab!=='bar'||!offer||offer.id!==id||p.credits<offer.price)return false;
 if(!rememberLocation(offer.hole,'Purchased coordinates'))return false;
 p.credits-=offer.price;observeContact(offer.hole,'Purchased coordinates');save();
 notify('Navigation computer updated · '+offer.hole.name);return true;
}
function chartBrokerBody(){const offers=chartOffers();return passageTipBody()+'<div class="section"><h3>Survey broker</h3><p>Buy surveyed system information and its connecting route. Transit beacons alone do not reveal local resources or hazards.</p>'+offers.map(s=>'<div class="equiprow"><b>'+esc(s.name)+'</b>'+button(num(chartPrice(s.name))+' cr','buychart:'+encodeURIComponent(s.name),'smallBtn','',p.credits<chartPrice(s.name))+'</div>').join('')+(offers.length?'':'<p>No additional surveys available here.</p>')+'</div>'}

function learnMissionRoutes(){if(!p.mission)return;const known=new Set(p.knownSystems||[]);for(const stage of currentDef().steps){const path=systemPath(p.system,stage.system||currentDef().system||p.mission.system);learnPassagePath(path);for(const name of path)known.add(name);}p.knownSystems=[...known]}
