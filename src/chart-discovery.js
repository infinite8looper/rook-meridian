'use strict';
function knownSystems(){const known=new Set([p.system,...(p.visited||[]),...(p.knownSystems||[]),...Object.keys(p.charted||{}).filter(n=>p.charted[n])]);for(const name of p.visited||[])for(const link of systemByName(name)?.links||[])if(knownPassage(name,link))known.add(link);
 // Dispatch supplies the route needed for accepted objectives; retained courses migrate old pilots safely.
 const destinations=[routeEnd,...(p.mission?currentDef().steps.map(st=>st.system||currentDef().system||p.mission.system):[])].filter(Boolean);for(const name of destinations)for(const stop of dispatchCourse(p.system,name)||systemPath(p.system,name))known.add(stop);return known;
}
function systemSurveyed(name){return (p.visited||[]).includes(name)||!!p.charted?.[name]}
function chartedPath(a,b){const dispatch=dispatchCourse(a,b);if(dispatch)return dispatch;const known=knownSystems();if(!known.has(a)||!known.has(b))return [];if(a===b)return [a];const previous=new Map([[a,null]]),queue=[a];for(let i=0;i<queue.length;i++)for(const next of systemByName(queue[i])?.links||[]){if(!known.has(next)||previous.has(next)||!knownPassage(queue[i],next))continue;previous.set(next,queue[i]);if(next===b){const path=[b];while(previous.get(path[0])!==null)path.unshift(previous.get(path[0]));return path}queue.push(next)}return []}
function chartOffers(){const known=knownSystems();return systems.filter(s=>!systemSurveyed(s.name)&&s.name!==p.system&&(known.has(s.name)||s.links.some(n=>known.has(n)))).sort((a,b)=>a.name.localeCompare(b.name))}
function chartPrice(name){return 450+Math.max(1,systemPath(p.system,name).length-1)*250}
function buyChart(name){if(mode!=='station'||!p.port||!chartOffers().some(s=>s.name===name))return false;const price=chartPrice(name);if(p.credits<price)return false;const path=systemPath(p.system,name);if(!path.length)return false;p.credits-=price;learnPassagePath(path);p.charted=p.charted||{};for(const stop of path)p.charted[stop]=true;
 p.lastChartPurchase={origin:p.system,port:p.port,name,price};
 log('Purchased survey · '+name);save();return true}
function brokerChartPath(){
 const bill=p.lastChartPurchase;
 if(!bill||!p.port||p.port!==bill.port||p.system!==bill.origin||!p.charted?.[bill.name]||
    p.visited?.includes(bill.name)||!systemByName(bill.name)||!Number.isFinite(bill.price))return;
 const path=chartedPath(p.system,bill.name);
 if(path.length>1)return path;
}
function brokerChartReceipt(){
 const path=brokerChartPath();if(!path)return '';
 const {name,price}=p.lastChartPurchase;
 const line=path.map(stop=>esc(DisplayNames.text(stop))).join(' → ');
 const plotted=routeEnd===name;
 return '<article class="leftcard section"><span class="eyebrow">Survey broker · '+num(price)+' cr paid</span>'+
  '<h3>'+line+'</h3><p>'+(plotted?'Course plotted · launch to follow the first crossing.':'Review the route on the sector chart, then choose Plot course.')+'</p>'+
  button('Review route','chartreceipt:'+encodeURIComponent(name),'act')+'</article>';
}
function reviewBrokerChart(name){
 if(mode!=='station'||lastPortTab!=='bar'||!brokerChartPath()||p.lastChartPurchase.name!==name)return;
 mapChoice=name;chart.level='sector';chart.zoom=1;chart.offset=[0,0];chart.placingWaypoint=false;
 openPage('map');
}
// A bar contact can sell a passage, a wreck fix or both. The second quotation
// has its own reputation threshold, distinct from the price of the passage.
const texasBarAgents={
 Houston:[
  ['li0401_bounty_001_f','Bounty Hunters Guild','Guild escort pilot',['California',7000,40],['Last Writ',7000]],
  ['li0401_bounty_002_m','Bounty Hunters Guild','Guild warrant pilot',['New York',7500,40],['Cold Store',4000]],
  ['li0401_alg_001_m','ALG Waste Disposal','Waste recovery agent'],
  ['li0401_synth_001_m','Synth Foods','Agricultural freight agent']],
 'LPI Huntsville':[['li0402_bounty_002_m','Bounty Hunters Guild','Guild warrant clerk',null,['Last Writ',6000]]],
 'Battleship Atchafalaya':[
  ['li0403_bounty_001_m','Bounty Hunters Guild','Guild patrol pilot',['Hudson',7000,40],['Switch Tender',8000]],
  ['li0403_bounty_002_m','Bounty Hunters Guild','Guild scout',['Hudson',6500,40],['Last Writ',5000]],
  ['li0403_alg_001_m','ALG Waste Disposal','Waste recovery pilot']],
 'Beaumont Base':[
  ['li0404_junkers_001_m','Junkers','Salvage foreman',['Hudson',5000,20]],
  ['li0404_junkers_002_m','Junkers','Salvage tug pilot',['Hudson',4500,20]],
  ['li0404_junkers_003_m','Junkers','Wreck surveyor',['Hudson',5500,20],['Glass Dividend',8000]],
  ['li0404_rogues_001_m','Liberty Rogues','Freebooter courier',['Hudson',3000,40],['Glass Dividend',5000]],
  ['li0404_rogues_002_m','Liberty Rogues','Freebooter scout',['Hudson',2500,40]],
  ['li0404_rogues_003_m','Liberty Rogues','Freebooter hauler',['Hudson',3100,40],['Glass Dividend',4000]]],
 'LPI Sugarland':[
  ['li0405_bounty_001_f','Bounty Hunters Guild','Guild transfer pilot',['Hudson',8000,40]],
  ['li0405_alg_001_m','ALG Waste Disposal','Waste recovery pilot'],
  ['li0405_republican_001_m','Republican Shipping','Shipping agent']]
};
function barCoordinateOffers(){
 const agents=p.system==='Texas'&&texasBarAgents[p.port];if(!agents)return [];
 const [id,faction,speaker,passage,wreck]=agents[barIndex%agents.length],standing=factionStanding(faction),offers=[];
 if(passage&&standing>=passage[2]){
  const contact=world.find(e=>e.kind==='hole'&&!e.dead&&e.destination===passage[0]);
  if(contact&&!locationKnown(contact))offers.push({id,speaker,price:passage[1],contact});
 }
 if(wreck&&standing>=60){
  const contact=world.find(e=>e.kind==='wreck'&&(e.outerWreck||e.texasDepot)&&!e.dead&&e.name===wreck[0]);
  if(contact&&!locationKnown(contact))offers.push({id:id+'/wreck',speaker,price:wreck[1],contact});
 }
 return offers;
}
function passageTipBody(){
 return barCoordinateOffers().map(({id,speaker,price,contact})=>'<div class="section"><h3>'+
  (contact.kind==='hole'?'Passage coordinates':'Salvage coordinates')+'</h3><b>'+esc(speaker)+'</b><p>'+esc(contact.name)+
  '</p>'+button('Buy coordinates · '+num(price)+' cr','buyfix:'+id,'smallBtn','',p.credits<price)+'</div>').join('');
}
function buyPassageTip(id){
 if(mode!=='station'||lastPortTab!=='bar')return false;
 const offer=barCoordinateOffers().find(o=>o.id===id);
 if(!offer||p.credits<offer.price||!rememberLocation(offer.contact,'Purchased coordinates'))return false;
 p.credits-=offer.price;
 // A wreck's exact position is on the chart now. Its fittings and Rook's
 // inspection notes appear in the notebook when the pilot actually sees it.
 if(offer.contact.kind==='hole')observeContact(offer.contact,'Purchased coordinates');
 save();notify('Navigation computer updated · '+offer.contact.name);return true;
}
// The knowledge map assigns all five base information flags to these offers.
// The seller's room matters. Houston's shipyard agent and dispatcher work at the commodity counter.
const texasMarketAgents=[
 ['li0401_republican_001_m','Republican Shipping','Shipyard booking agent'],
 ['li0401_universal_001_m','Universal Shipping','Prison freight dispatcher']
];
const texasBaseReports={
 li0401_alg_001_m:[['New Berlin','Dortmund Station',2500,20]],
 li0401_republican_001_m:[['New Berlin','Oder Shipyard',1500,20],['Hamburg','Alster Shipyard',1500,20],
  ['New Berlin','Essen Station',2000,20],['New Berlin','Bonn Station',2000,20]],
 li0401_synth_001_m:[['Bering','Freeport 2',500,20],['Shikoku','Deshima Station',2500,20]],
 li0401_universal_001_m:[['Texas','LPI Sugarland',500,20]],
 li0403_alg_001_m:[['New Berlin','Dortmund Station',1500,20]],
 li0404_junkers_001_m:[['California','Alcatraz Depot',1000,40]],
 li0404_junkers_002_m:[['Hudson','Dawson Base',4000,20]],
 li0404_rogues_001_m:[['Cortez','Montezuma Base',3500,40]],
 li0404_rogues_002_m:[['California','Alcatraz Depot',1000,40],['Hudson','Dawson Base',2000,40]],
 li0405_alg_001_m:[['New Berlin','Dortmund Station',1500,20]],
 li0405_republican_001_m:[['New Berlin','The Ring',1500,20],['New Berlin','Essen Station',1500,20]]
};
function baseInformationOffers(){
 if(mode!=='station'||p.system!=='Texas')return [];
 const bar=texasBarAgents[p.port];
 const sellers=lastPortTab==='bar'&&bar?[bar[barIndex%bar.length]]:lastPortTab==='market'&&p.port==='Houston'?texasMarketAgents:[];
 const offers=[];
 for(const [id,faction,speaker] of sellers){
  for(const [system,base,price,threshold] of texasBaseReports[id]||[]){
   const station=systemByName(system)?.ports.find(port=>port.name===base);
   if(station&&factionStanding(faction)>=threshold&&!marketReportKnown([system,base])){
    offers.push({key:id+'/'+base,speaker,system,station,price});
   }
  }
 }
 return offers;
}
function baseInformationBody(){
 const offers=baseInformationOffers();if(!offers.length)return '';
 return '<div class="section"><h3>Base information</h3>'+offers.map(o=>'<div class="equiprow"><div><b>'+esc(o.station.name)+
  '</b><div class="small">'+esc(o.system)+' · '+esc(o.speaker)+'</div></div>'+
  button('Buy report · '+num(o.price)+' cr','buybaseinfo:'+o.key,'smallBtn','',p.credits<o.price)+'</div>').join('')+'</div>';
}
function buyBaseInformation(key){
 const offer=baseInformationOffers().find(o=>o.key===key);
 if(!offer||p.credits<offer.price)return false;
 const {system,station}=offer,id=[system,station.name];
 recordMarketReport(id,station);
 p.knownSystems=[...new Set([...(p.knownSystems||[]),system])];
 p.credits-=offer.price;log('Purchased base information · '+station.name);save();
 notify('Base directory updated · '+station.name);return true;
}
function chartBrokerBody(){const offers=chartOffers();return passageTipBody()+baseInformationBody()+'<div class="section"><h3>Survey broker</h3><p>Buy surveyed system information and its connecting route. Transit beacons alone do not reveal local resources or hazards.</p>'+offers.map(s=>'<div class="equiprow"><b>'+esc(s.name)+'</b>'+button(num(chartPrice(s.name))+' cr','buychart:'+encodeURIComponent(s.name),'smallBtn','',p.credits<chartPrice(s.name))+'</div>').join('')+(offers.length?'':'<p>No additional surveys available here.</p>')+'</div>'}

function learnMissionRoutes(){if(!p.mission)return;const known=new Set(p.knownSystems||[]);for(const stage of currentDef().steps){const path=systemPath(p.system,stage.system||currentDef().system||p.mission.system);learnPassagePath(path);for(const name of path)known.add(name);}p.knownSystems=[...known]}
