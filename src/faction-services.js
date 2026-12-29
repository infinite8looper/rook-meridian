'use strict';
function portOwner(port){const name=typeof port==='string'?port:port?.name;const mined=mineTransferProduct(p?.system,name);if(veil13GasCounter(p?.system,name))return 'Gas Miners Guild';if(mined&&p.system==='Dresden')return ashenwaldSite(name).faction;if(mined&&p.system==='Edinburgh')return highfellCutter.faction;if(winterGasCounter(p?.system,name))return winterGasOwner;if(mined&&p.system==='Manchester')return greyhavenMineOwner;if(mined&&p.system==='Tau-31')return drift31Extractors.find(s=>s.name===name).faction;if(mined)return drift29Owners[mined]||'Bretonia Mining and Manufacturing';return sys().ports?.find(o=>o.name===name)?.owner||campaignPortRecords().find(o=>o.name===name)?.owner||sys().house}
// Direct, one-hop sympathy from the faction ledger. Never recursively amplify a change.
// The four house keys are older save records: they share a quarter of a change with their members.
const factionFamilies={
 Liberty:['Liberty Security Force','Liberty Navy','Liberty Police, Inc.','Ageira Technologies'],
 Bretonia:['Bretonia Police','Bretonia Armed Forces','Bretonia Mining and Manufacturing'],
 Kusari:['Kusari Naval Forces','Kusari State Police','Kishiro Technologies','Samura Industries'],
 Rheinland:['Rheinland Police','Rheinland Military','Daumann Heavy Construction']
};
const initialHostileFactions=new Set(['Liberty Rogues','Outcasts','Corsairs','Red Hessians','Xenos','Nomads','Mollys','Gaians','Blood Dragons','Golden Chrysanthemums','Hogosha','Farmers Alliance','LWB','Bundschuh','Unioners','Lane Hackers']);
const factionLedgerIndex=new Map(campaignGroupNames.map((name,i)=>[name,i]));
function activeFactionIndex(name){
 const i=factionLedgerIndex.get(name);
 return p?.arrivalStandings||i<factionLedgerNames.length?i:undefined;
}
function factionStanding(faction){
 if(Object.hasOwn(p.rep,faction))return p.rep[faction];
 const index=factionLedgerIndex.get(faction);
 if(p.arrivalStandings&&index!==undefined)return factionArrivalStandings[index];
 const family=Object.keys(factionFamilies).find(name=>factionFamilies[name].includes(faction));
 return family?(p.rep[family]||0):initialHostileFactions.has(faction)?-45:0;
}
// A terminal uses the mission vendor's feeling band. A port can admit ships
// whose pilot is still distrusted by every faction hiring at its terminal.
function dispatchEmployers(port=p.port){
 const desk=Object.hasOwn(dispatchVendorRows,port)?dispatchVendorRows[port]:null;
 return desk?.[2].filter(([index])=>factionStanding(factionLedgerNames[index])>-20)||[];
}
function dispatchRivals(employer,systemName=p.system){
 const groups=dispatchPopulationRows[systemName]||[];
 // CollectHostileGroups skips 0x62e8, the 16-bit MakeId of fc_n_grp.
 return groups.map(index=>factionLedgerNames[index]).filter(name=>name!=='Nomads'&&name!==employer&&factionAccord(employer,name)<=-20);
}
function drawDispatchEmployer(residents,roll){
 let draw=roll()*residents.reduce((sum,row)=>sum+row[1],0);
 for(const row of residents){
  draw-=row[1];
  if(draw<=0)return row;
 }
}
function terminalVendorPlans(){
 if(!p.dispatchRevision&&!p.arrivalStandings)return [];
 const desk=dispatchVendorRows[p.port],residents=dispatchEmployers();
 if(!residents.length||!desk[1])return [];
 const visit=[p.system,p.port,p.dispatchVisit||0,p.dispatchRefresh||0,p.contracts].join('/');
 const count=desk[0]+Math.floor(seeded(visit+'/postings')()*(desk[1]-desk[0]+1));
 return Array.from({length:count},(_,slot)=>{
  const firstKey=visit+'/terminal/'+slot;
  let attempts=0;
  function draw(){
   const key=attempts?firstKey+'/retry/'+attempts:firstKey;
   attempts++;
   const roll=seeded(key);
   const [index,,minDifficulty,maxDifficulty]=drawDispatchEmployer(residents,roll);
   return {employer:factionLedgerNames[index],minDifficulty,maxDifficulty,roll,slot,key,retry:draw};
  }
  return draw();
 });
}
function factionThreshold(){return p.arrivalStandings?60:40}
function factionDisposition(value){
 const threshold=factionThreshold();
 return value<=-threshold?'Hostile':value>=threshold?'Friendly':'Neutral';
}
function factionAccord(a,b){const i=activeFactionIndex(a),j=activeFactionIndex(b);return i==null||j==null?0:factionAccordRows[i][j]}
// kind: 0 ship destroyed, 1 contract completed, 2 contract failed, 3 contract abandoned.
function factionEvent(faction,kind,fallback){const i=activeFactionIndex(faction);return i==null?fallback:factionEventRows[i][kind]}
function factionRelations(faction){const result={},i=activeFactionIndex(faction);
 if(i!=null)factionSympathyRows[i].forEach((value,j)=>{if(value&&j!==i&&(j<factionLedgerNames.length||p?.arrivalStandings))result[campaignGroupNames[j]]=value/1000});
 for(const [house,members] of Object.entries(factionFamilies)){if(house===faction)for(const name of members)result[name]=.25;else if(members.includes(faction))result[house]=.25}
 return result}
function factionAllies(faction){return factionLedgerNames.filter(name=>name!==faction&&factionAccord(faction,name)>=65)}
function factionRivals(faction){return factionLedgerNames.filter(name=>name!==faction&&factionAccord(faction,name)<=-65)}
// Quote and settle against one snapshot. Older pilots can inherit their
// standing from a house which is itself affected by the same payment.
function reputationChanges(faction,amount){
 const deltas={[faction]:amount};
 for(const [name,weight] of Object.entries(factionRelations(faction)))deltas[name]=amount*weight;
 // The source lists zero-rate partners too. A consequence also brings any
 // scripted opinion outside the ordinary range back to its nearest limit.
 if(p.arrivalStandings&&factionLedgerIndex.has(faction)){
  for(const name of campaignGroupNames){
   if(!Object.hasOwn(deltas,name)&&Math.abs(factionStanding(name))>90)deltas[name]=0;
  }
 }
 const limit=p.arrivalStandings?90:100,precision=p.arrivalStandings?1e6:100;
 return Object.entries(deltas).map(([name,delta])=>{
  const before=factionStanding(name),after=Math.round(clamp(before+delta,-limit,limit)*precision)/precision;
  return {name,before,after};
 });
}
function changeReputation(faction,amount,reason=''){
 if(!faction||!Number.isFinite(amount)||!amount)return;
 for(const {name,after} of reputationChanges(faction,amount))p.rep[name]=after;
 p.reputationEvents=p.reputationEvents||[];p.reputationEvents.unshift({faction,amount,reason});p.reputationEvents.length=Math.min(20,p.reputationEvents.length);
}
function recordAggression(e){
 if(e.aggressed)return;e.aggressed=true;
 if(e.haulGroup!=null)alertClaimFormation(e);
 if(e.asterTrade)for(const q of world)if(q.asterGroup===e.asterGroup&&!q.dead)q.retaliating=true;
 if(e.saffronPatrol)for(const q of world)if(q.saffronPatrol&&q.patrolGroup===e.patrolGroup&&!q.dead)q.retaliating=true;
 changeReputation(e.faction||localProfile.faction,-8,'Unprovoked attack');
}
function abandonContract(){
 if(p.mission?.source!=='job'||p.mission.terminalClosing)return false;
 if(p.mission.def?.paleSearch&&p.mission.fieldSurvey?.survivor){
  if(!p.port)return false;
  p.paleWatch.rescue=p.mission.def.paleSearch;
  p.paleWatch.transfer=true;
  log('Suit 16 · Survivor handed to local medics. Pale Reach closed the search without payment.');
 }
 closeReliefFlight();
 if(p.mission.def?.barPatron)residentMissionOutcome(p.mission.def,'abandoned');
 {const employer=p.mission.employer||p.mission.def?.employer||sys().house;changeReputation(employer,factionEvent(employer,3,-5),'Contract abandoned')};p.mission=null;world=world.filter(e=>!e.mission);objectiveId=null;routeEnd=null;if(p.copperWork)resumeCopperAssignment();else if(p.willardCourse)plotKadeMeeting();log('Contract abandoned');save();return true}
function meetFaction(name){
 if(!p.arrivalStandings||!factionLedgerNames.includes(name)||name==='The Order'||name==='Nomads')return false;
 const met=p.metFactions??=['Liberty Police, Inc.'];
 if(met.includes(name))return false;
 met.push(name);return true;
}
function knownFactionStandings(){
 if(p.arrivalStandings){
  return (p.metFactions||['Liberty Police, Inc.']).map(name=>[name,factionStanding(name)])
   .sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0]));
 }
 const known=new Set(Object.keys(p.rep));
 for(const name of p.visited||[]){
  const system=systemByName(name);
  if(system){const profile=Regions.profile(system);known.add(profile.faction);known.add(profile.rival)}
 }
 return [...known].sort().map(name=>[name,factionStanding(name)]);
}
function standingText(value){
 const rounded=Math.round(value*100)/100;
 return (rounded>0?'+':'')+rounded;
}
function reputationBody(){
 const rows=knownFactionStandings().map(([name,value])=>{
  const band=factionDisposition(value),width=Math.min(100,Math.abs(value))/2;
  return '<details class="faction-row faction-links"><summary><b>'+esc(name)+'</b><span class="small">'+standingText(value)+' · '+band+'</span>'+
   '<span class="standing-meter" aria-hidden="true"><i class="'+(value<0?'loss':'gain')+'" style="width:'+width+'%"></i></span></summary>'+
   '<div class="small">Allies: '+esc(factionAllies(name).join(', ')||'None recorded')+'<br>Rivals: '+esc(factionRivals(name).join(', ')||'None recorded')+'</div></details>';
 }).join('');
 return '<section class="section faction-register"><h2>Faction standings</h2>'+rows+'</section>';
}

function dockingAllowed(port){if(isGasRefinery(port)&&!veil19MinerAdmits(port,ship().mooring))return false;if(isFragmentDock(port)&&!port.rift5Docks&&!port.winterRig&&ship().mooring==='large')return false;if(guildMoor(port))return !!ship().mooring&&!isHostile(port);if(port?.veilPicketed||port?.gasGiant||port?.uninhabited)return false;if(!port||!['planet','station'].includes(port.kind))return true;
 if(!p.mission&&((p.yardCourse&&p.chapter===7)||(p.ondaCourse&&p.slot==='classic'&&p.chapter===8&&!waitingForOnda()))&&port===invitedPort())return true;
 // Authored mission clearance must not trap a campaign at its required berth.
 if(p.slot==='classic'&&p.chapter===12&&!p.mission&&p.system==='Omicron Minor'&&port.name==='Toledo')return true;
 if(p.slot==='classic'&&p.chapter===11&&!p.mission&&p.system===lairCarrierSystem()&&port.name===ferryName)return true;
 if(p.slot==='classic'&&p.chapter===10&&!p.mission&&p.system===rescueOriginSystem()&&port.name===ferryName)return true;
 if((p.kesselCourse||p.slot==='classic'&&p.chapter===9&&!p.mission)&&p.system==='Chugoku'&&port===yardPort())return true;
 if(p.mission?.source==='story'&&port.id===objectiveId&&(step()?.kind==='dock'||step()?.evac&&port===evacBerth()||step()?.lair&&port===cellBerth()||step()?.president&&port===rescueBerth()||step()?.kessel&&port===kesselBerth()||step()?.arch&&port===archBerth()||step()?.krell&&port===krellPort()||step()?.yard&&expeditionState().phase==='berth'&&port===yardPort()))return true;
 if(port.stationGuns&&isHostile(port))return false;
 const owner=portOwner(port);
 if(policeHostileTo(owner)||wantedByConcord(owner))return false;
 if(!p.mission&&port.name==='Manhattan'&&greyfinInvitation())return true;
 return factionDisposition(factionStanding(owner))!=='Hostile';
}
function checkDocking(port){if(isGasRefinery(port)&&!veil19MinerAdmits(port,ship().mooring)){flight.auto=null;notify(port.winterRig?'Extractor accepts medium and large freight couplings':port.veil19Miner?'Extractor accepts medium freight couplings only':'Terminal accepts fighters and medium freight couplings');return false}if(isFragmentDock(port)&&!port.rift5Docks&&!port.winterRig&&ship().mooring==='large'){flight.auto=null;notify(DisplayNames.text(port.name)+' accepts fighters and medium mooring couplings');return false}if(guildMoor(port)&&!ship().mooring){flight.auto=null;notify('External freight moor requires a medium or large coupling');return false}if(port?.gasGiant||port?.uninhabited){flight.auto=null;notify('Orbital survey only · no landing facilities');return false}if(holdWagerBerth(port)||holdWagerCall(port)||holdLanternBerth(port)||borderLaneHold(port)||holdReturnPort(port)||holdBell(port)||holdExpedition(port)||holdOutlawRoute(port)||queuePassageBerth(port)||holdResearchBerth(port)||holdBeckfordBerth(port))return false;const restriction=concordGateRestriction(port);if(restriction){flight.auto=null;notify(restriction);return false}if(dockingAllowed(port))return true;flight.auto=null;flight.autoMode=null;say('Docking denied. Your transponder is flagged as hostile. Seek a broker at a neutral port.',port.name,0,null,'Lane control');notify('Hostile reputation · clearance denied');return false}
const brokerStanding=60;
function reconciliationCost(faction){
 // FBaseNpc::ChooseOffer stores the .6 shortfall as a float before pricing.
 const shortfall=Math.fround(Math.fround(brokerStanding/100)-Math.fround(factionStanding(faction)/100));
 return roundMissionCredits(Math.max(0,Math.trunc(10000*shortfall*10)));
}
function roundMissionCredits(raw){
 if(raw<=100)return raw;
 // RoundRmMoney retains two leading digits and allows half-steps for leading digits 1–4.
 const place=10**(Math.floor(Math.log10(raw))-1);
 const step=raw<50*place?place/2:place;
 return Math.floor(raw/step)*step;
}
function carrierBroker(port){
 // The other carrier berths use different MBase populations.
 return port===ferryName&&p.system==='New York'&&campaignPortRecords().some(q=>q.name===port&&q.carrier);
}
function brokerOffers(port=p.port){
 if(carrierBroker(port))return ['Liberty Police, Inc.','Gateway Shipping','Kishiro Technologies','Samura Industries','Liberty Rogues','Outcasts','Xenos','Bounty Hunters Guild'];
 const row=Object.hasOwn(factionBrokerRows,port||'')?factionBrokerRows[port]:'';
 return row?row.split(' ').map(i=>factionLedgerNames[i]):[];
}
// Retain who cleared the registry, including when subsequent work has
// changed standing. A receipt never makes a later offer free.
function recordIntroduction(faction,price,person){
 const receipts=p.introductionReceipts;
 if(!receipts||typeof receipts!=='object'||Array.isArray(receipts))p.introductionReceipts={};
 p.introductionReceipts[faction]={port:p.port,system:p.system,price,person:person?.id||null};
}
function introductionReceipt(faction){
 const receipt=p.introductionReceipts?.[faction];
 if(!receipt||typeof receipt.port!=='string'||typeof receipt.system!=='string'||
    !Number.isSafeInteger(receipt.price)||receipt.price<0)return;
 const person=receipt.person&&residentRoomAt(receipt.system,receipt.port)?.byId.get(receipt.person);
 if(receipt.person&&!person?.bribes?.includes(faction))return;
 return {...receipt,source:person?.name||'Bar broker'};
}
function reconcileFaction(faction){
 const room=residentRoom();
 if(mode!=='station'||(room&&!room.publicBroker)||!brokerOffers().includes(faction))return false;
 const standing=factionStanding(faction),cost=reconciliationCost(faction);
 if(standing>=brokerStanding||p.credits<cost)return false;
 p.credits-=cost;changeReputation(faction,brokerStanding-standing,'Broker settlement');
 recordIntroduction(faction,cost);
 if(p.dispatchRevision||p.arrivalStandings){p.dispatchRefresh=(p.dispatchRefresh||0)+1;boardSeed=p.dispatchRefresh}
 log('Reputation broker · '+faction+' · standing +60 · '+num(cost)+' cr');save();return true;
}
function introductionTerms(faction,price){
 const value=factionStanding(faction),changes=reputationChanges(faction,brokerStanding-value)
  .filter(r=>r.name!==faction&&r.after!==r.before)
  .sort((a,b)=>(a.after-a.before)-(b.after-b.before));
 const names=rows=>esc(rows.map(r=>r.name).join(', '));
 const hostile=changes.filter(r=>factionDisposition(r.before)!=='Hostile'&&factionDisposition(r.after)==='Hostile');
 const losses=changes.filter(r=>r.after<r.before);
 const short=price-p.credits;
 const summary=losses.length?'Standing falls with '+names(losses.slice(0,2))+
  (losses.length>2?' and '+(losses.length-2)+' more':''):'Other changes in standing';
 return '<div class="introduction-quote">Standing '+standingText(value)+' → +60'+
  (short>0?' <strong>'+num(short)+' cr short</strong>':'')+'</div>'+
  (hostile.length?'<div class="introduction-alert">Would become hostile · '+names(hostile)+'</div>':'')+
  (changes.length?'<details class="introduction-terms"><summary>'+summary+'</summary>'+
    '<table><thead><tr><th>Faction</th><th>Now</th><th>After</th></tr></thead><tbody>'+
    changes.map(({name,before,after})=>'<tr class="'+(after<before?'decrease':'increase')+'"><th scope="row">'+esc(name)+
     '</th><td>'+standingText(before)+'</td><td>'+standingText(after)+' · '+factionDisposition(after)+'</td></tr>').join('')+
    '</tbody></table></details>':'');
}
function brokerBody(){
 const offers=brokerOffers();
 if(!offers.length)return '<div class="section"><h3>Reputation broker</h3><p>Nobody at this berth offers reputation work.</p></div>';
 const eligible=offers.filter(f=>factionStanding(f)<brokerStanding);
 const rows=eligible.map(f=>{
  const cost=reconciliationCost(f);
  return '<div class="equiprow introduction-desk"><div><b>'+esc(f)+'</b>'+introductionTerms(f,cost)+'</div>'+
   button(num(cost)+' cr','reconcile:'+encodeURIComponent(f),'smallBtn','Pay '+num(cost)+' credits for +60 standing with '+DisplayNames.text(f),p.credits<cost)+'</div>';
 }).join('');
 const known=p.arrivalStandings?knownFactionStandings().map(([name])=>name):Object.keys(p.rep);
 const away=known.filter(f=>factionStanding(f)<0&&!offers.includes(f)).sort();
 return '<div class="section"><h3>Reputation broker</h3><p>Buy a local introduction to reach +60 standing. The price depends on your current reputation.</p>'+
  (rows?'<details class="broker-offers"><summary>View '+eligible.length+' local '+(eligible.length===1?'offer':'offers')+'</summary>'+rows+'</details>':'<p>Your standing is already +60 or higher with every faction represented here.</p>')+
  (away.length?'<p class="small">Settled elsewhere: '+esc(away.join(', '))+'</p>':'')+'</div>';
}

function releasedEscapeAlly(e){
 // Releasing a wing to land removes its mission role. A warrant for
 // Rook does not make Kade or Ward join the patrol pursuing them.
 return !!(e?.formerEscapeRole||e?.pastExpeditionRole&&expeditionWingmate(e))&&!e.blockadeFoe&&!e.retaliating&&!e.aggressed;
}
// A raider can follow Rook to the Wager and still be in orbit on launch.
// The truce covers the formation and the current leg, not all of Dublin.
// Provoking a ship lets it answer. Course batteries and Hollis's range
// flight keep their own firing orders.
function wagerTrafficTruce(e){
 const m=p?.mission;
 if(!m||p.port||p.system!=='Dublin'||m.system!==p.system||!flight||
    e?.mission||e?.wagerWing||e?.wagerPlatform!=null||e?.retaliating||e?.aggressed||e?.returnFireUntil>simTime)return false;
 const s=m.wagerRace&&wagerIsRunning()?m.wagerRace:isWagerTrial(m.trial)?m.trial:null;
 if(!s||s.phase==='won'||s.phase==='finished'||s.closed)return false;
 const grid=s.grid||wagerGrid();
 if(s.phase==='lap'){
  const point=i=>s.gates?s.gates[i].pos:wagerPoint(i);
  return segmentGap(s.passed?point(s.passed-1):grid,point(s.passed),flight.pos)<900;
 }
 if(s.phase==='countdown'||s.phase==='clearance')return dist(flight.pos,grid)<=110;
 if(s.phase==='grid'){
  if(dist(flight.pos,grid)<100)return true;
  const to=getE(flight.auto);
  return !!(s.gallery||to?.wagerGrid||to?.trialGrid)&&segmentGap(laneRoutePort('Battleship Wager').pos,grid,flight.pos)<900;
 }
 if(s.phase==='retry'&&s.regrid){
  const to=getE(flight.auto);
  return dist(flight.pos,grid)<100||!!(to?.wagerTurn||to?.wagerGrid);
 }
 return false;
}
// Shear's safe passage includes the final Dock order. The expedition step
// ends when Quill lands, one approach before the pilot does.
function verdantPassage(){
 return step()?.krell||p.mission?.source==='story'&&step()?.kind==='dock'&&getE(objectiveId)?.verdantGate;
}
function isHostile(e){
 if((e?.kind==='enemy'||e?.kind==='traffic')&&wagerTrafficTruce(e))return false;
 if(releasedEscapeAlly(e)||emptyArrestHull(e))return false;
 if(e?.cordonFit&&e.escapeRole)return !e.dead&&!e.docked&&(e.cordonWing!=='Kite'||!!p.mission?.escapeFlight?.pursuit);
 if(e?.larchFit&&e.escapeRole){
  const s=p.mission?.escapeFlight;
  return !e.dead&&!e.docked&&s?.phase==='siege'&&!s.larchAllied;
 }
 if(lanternRaidDefender(e))return !e.dead&&!!(e.aggressed||e.retaliating);
 if(e?.newgatePost)return !e.dead&&!!(e.aggressed||e.retaliating||factionStanding(e.faction)<=-60||policeHostileTo(e.faction));
 if(armedDockSolar(e))return !!(e.faction&&armedDockSolar(e).crew&&factionStanding(e.faction)<=-60);
 if(e&&piratePursuer(e))return true;
 if(e?.policeSlot!=null&&policeHostileTo(e.faction))return !e.dead&&!e.docked;
 if(e?.foundryWard)return false;
 if(e?.stationGuns||e?.shelfBerth||e?.shelfBattery&&!e.rockPlatform)return !e.dead&&(!!e.aggressed||!!e.retaliating||factionDisposition(factionStanding(e.faction))==='Hostile');
 if(e?.plasmaGuard||e?.ridgePatrol!=null||e?.evacHeavy&&p.mission?.expeditionState?.ridgeFlight)return !e.dead&&e.cloak<.99;
 if(e?.plasmaBattery)return !e.dead&&shellBatteryAwake(p.mission?.expeditionState?.plasmaWatch);
 if(e?.lairFeed&&p.mission?.lairChart){
  const s=p.mission.expeditionState;
  return !e.dead&&(s?.phase==='feeds'||!!s?.plasmaWatch?.heard.includes('pulse'));
 }
 if(e?.prisonWatch)return !e.dead&&e.expeditionFoe;if(e?.frostlineGuard)return !e.dead&&p.mission?.expeditionState?.vigilArray?.contactAt!=null;if(e?.frostlinePlatform!=null)return !e.dead&&(e.retaliating||e.aggressed||wantedByConcord(e.faction)||factionDisposition(factionStanding(e.faction))==='Hostile');if(e?.arrayInstallation)return !e.dead&&!!p.mission?.expeditionState?.vigilArray?.sighted;if(e?.eisenmarkWatch)return !!(e.aggressed||e.retaliating);if(e?.veilPicketed)return true;if(e?.cedarDefense&&p.mission?.expeditionState?.silverFlight?.battle?.landing)return false;if(e?.silverPatrol!=null)return silverContactHostile(e);if(e?.faction==='Blood Dragons'&&(chartedBrassSpire()||surveyedSilentArch())&&(step()?.yard||step()?.arch)&&!e.expeditionFoe&&!e.aggressed&&!e.retaliating)return false;if(e?.yardScreen||e?.heartwaterPlatform){const r=p.mission?.expeditionState?.heartwaterFlight;return !!r?.weapons&&!e.dead&&(!e.yardScreen||!r.six)}if(e?.verdantBattery&&e.faction==='Outcasts'&&verdantPassage()&&!e.aggressed&&!e.retaliating)return false;if(e?.sundialScreen)return !!p.mission?.expeditionState?.fieldDeparture?.battle&&!e.dead;if(e?.cedarFleet&&e.expeditionRole.startsWith('rearGun')&&p.mission?.expeditionState?.phase==='divert')return false;if(e?.wagerWing)return wagerWingHostile(e);if(e?.wagerPlatform!=null)return !e.dead&&wagerRangeHot(e);if(e?.greyhavenSurrender!=null)return false;if(e?.digInterdictor)return !e.dead&&p.mission?.expeditionState?.phase==='fight';if(e?.raidPilot)return !!(e.outlawFoe&&p.mission?.outlaw?.engaged&&!e.dead);if(e?.icePilot)return !!(e.outlawFoe&&p.mission?.outlaw?.ice?.battle&&!e.dead);if(e?.collectorWing)return !e.dead&&collectorPilotVibe(p.mission?.outlaw)==='Hostile';if(e?.awaitingRelief)return false;if(e?.custodyRole&&!e.custodyAlly&&p.mission?.transport?.phase==='contact'&&!e.aggressed)return false;if(e?.huntFoe&&brasswaterPatrol()&&['signal','trail'].includes(p.mission.hunt?.phase)&&!e.aggressed&&!e.retaliating)return false;if(e?.freightTruce&&!e.retaliating&&!e.aggressed)return false;if(e?.wagerPlatform!==undefined)return !e.dead&&wagerIsRunning()&&wagerState().phase==='lap'&&wagerState().passed>=16;if(e?.bellRole)return !e.dead&&!!e.bellFoe&&!p.mission?.bellFlight?.standoff&&!(p.mission?.bellFlight?.surveyConvoy&&e.cloak>=.99)&&['battle','ambush','screen'].includes(p.mission?.bellFlight?.phase);if(e?.expeditionRole)return !e.dead&&!!e.expeditionFoe&&e.cloak<.95&&!e.krellLeaving&&!(step()?.krell&&p.mission.expeditionState?.phase==='challenge');if(e?.outlawRole||e?.lanternGuide)return !e.dead&&!!e.outlawFoe;if(e?.escapeRole)return !e.dead&&!!e.blockadeFoe&&(p.mission?.escapeFlight?.phase!=='launch'||p.hearthSurvey&&p.mission.escapeFlight.pursuit);if(e?.torpedoSerial)return !e.dead;if(striderAlly(e))return false;if(e?.returnPilot&&p.mission?.sunwardFlight?.phase==='hails')return false;return !!e&&!e.dead&&!e.docked&&(['enemy','traffic'].includes(e.kind))&&(wantedByConcord(e.faction)||e.retaliating||e.aggressed||(e.mission&&e.kind==='enemy')||(e.faction?factionDisposition(factionStanding(e.faction))==='Hostile':e.kind==='enemy'))}
function isFriendly(e){
 if(releasedEscapeAlly(e))return !e.dead&&!e.docked;
 if(e?.cordonFit&&e.escapeRole)return !e.dead&&!e.docked&&!isHostile(e);if(e?.collectorWing)return !e.dead&&collectorPilotVibe(p.mission?.outlaw)==='Friendly';if(e?.newgatePost)return !e.dead&&!isHostile(e)&&factionStanding(e.faction)>=60;if(e?.foundryWard)return !e.dead&&!e.docked;if(e?.eisenmarkWatch)return false;if(step()?.yard&&(e?.brassSpire||e?.spireBattery))return !e.dead&&!isHostile(e);if((e?.verdantGate||e?.verdantBattery&&e.faction==='Outcasts')&&verdantPassage())return !e.dead&&!isHostile(e);if(e?.mineWatchSlot!=null||e?.bellStation&&p.bellMineFriend)return !e.dead;if(e?.wagerWing)return !e.dead&&!e.docked&&!wagerWingHostile(e);if(e?.wagerPlatform!=null)return !e.dead&&!wagerRangeHot(e);if(e?.greyhavenSurrender!=null)return !e.dead;if(e?.hiddenDefector&&p.mission?.expeditionState?.wickReturn&&!p.mission.expeditionState.wickReturn.heard.includes('defect'))return false;return !!e&&!e.dead&&!e.docked&&!isHostile(e)&&(e.expeditionRole&&!e.expeditionFoe||e.lanternGuide||e.outlawRole&&!e.outlawFoe||e.escapeRole&&!e.blockadeFoe||striderAlly(e)||e.custodyAlly||e.huntNavy||e.caseWing||e.patrolRole||e.isarAlly||e.searchWing||e.kind==='escort'||e.faction&&factionDisposition(factionStanding(e.faction))==='Friendly')}
// A port can refuse a pilot without becoming a ship that fighters or missiles pursue.
function contactDisposition(e){
 if(isHostile(e))return 'Hostile';
 if(lanternRaidDefender(e))return 'Neutral';
 if(isFriendly(e))return 'Friendly';
 if(p&&(e.kind==='planet'||e.kind==='station')&&e.owner&&!e.gasGiant&&!e.uninhabited){
  if(policeHostileTo(e.owner)||wantedByConcord(e.owner))return 'Hostile';
  return factionDisposition(factionStanding(e.owner));
 }
 return 'Neutral';
}
function npcOpponent(e){
 if(e.ambientRaider&&p.saffronPatrols?.riftCall){
  const watch=riftInterception(e);
  if(watch)return watch;
 }
 if(e.awaitingRelief&&p.mission?.sunwardFlight?.squadron?.stationAssault)return defenseStation();
 if(e.asterTrade)return nearest(world.filter(q=>isFlightVessel(q)&&q.faction&&factionAccord(e.faction,q.faction)<=-65&&dist(q.pos,e.pos)<1200),e.pos);
 if(e.walkerPacket)return saffronOpponent(e,'hessian');
 if(e.saffronPatrol)return saffronOpponent(e,e.patrolFleet);
 if(e.claimTrain||e.claimEscort)return claimOpponent(e);
 if(e.shelfRole)return shelfPilotTarget(e);
 if(e.siltRole){const rival=nearest(world.filter(q=>q.siltRole&&q.siltRole!==e.siltRole&&!q.dead&&dist(e.pos,q.pos)<1500),e.pos);if(rival)return rival}
 if(e.caseWing&&p.mission?.transport?.phase==='contact')return null;
 if(e.custodyRole&&!e.custodyAlly&&surveyedCustody()&&custodyState().phase==='ambush'&&e.passSlot%2){
  const ward=homeboundWing();if(ward&&dist(e.pos,ward.pos)<900)return ward;
 }
 if(e.pursuitReserve&&e.passSlot>0){
   const ally=huntShip('navy'+e.passSlot)||world.find(q=>q.caseWing&&!q.dead);
   if(ally&&dist(e.pos,ally.pos)<1200)return ally;
 }
 if(e.caseWing&&surveyedPursuit()&&['chase','duel','pod'].includes(p.mission.hunt?.phase))return huntSupportTarget(e);
 if(e.huntFoe&&brasswaterPatrol()&&p.mission.hunt?.phase==='screen'){
   const wing=e.passSlot%2?huntShip('navy'+e.passSlot):e.passSlot===2&&world.find(q=>q.caseWing&&!q.dead);
   if(wing&&dist(wing.pos,e.pos)<900)return wing;
 }
 if(reachWingAtStation()&&p.mission.customs.engaged){
 if(e.watchRaider&&(e.passSlot===2||e.passSlot===3))return world.find(q=>q.caseWing&&!q.dead);
 if(e.caseWing&&p.mission.customs.phase==='defend')return reachDefenseTarget(e);
 }if(e.arrestRole?.startsWith('wing')&&p.mission?.arrest?.phase==='contact'&&arrestJob()?.variant===1)return arrestShip('subject');if(e.bellRole)return bellOpponent(e);if(e.expeditionRole)return expeditionVictim(e);if(e.outlawRole)return outlawVictim(e);if(e.escapeRole)return escapeVictim(e);if(step()?.stationDefense&&(e.returnRole||e.defenseRole))return defenseState().phase==='battle'?defenseVictim(e):null;if(e.returnRole)return returnOpponent(e);if(e.passageRole)return passageOpponent(e);if(e.custodyAlly)return custodyOpponent(e);if(e.huntNavy)return huntSupportTarget(e);if(e.caseWing&&step()?.kind==='hunt'&&p.mission.hunt?.phase!=='duel')return huntSupportTarget(e);if(e.caseWing)return nearest(world.filter(q=>q.mission&&q.kind==='enemy'&&!q.dead&&dist(e.pos,q.pos)<700));if(e.patrolRole)return patrolOpponent(e);if(e.isarAlly)return world.find(q=>q.isarFoe&&!q.dead&&dist(e.pos,q.pos)<900);if(e.searchWing)return nearest(world.filter(q=>q.depotSlot>=2&&!q.scout&&!q.dead&&dist(e.pos,q.pos)<850));if(e.mission&&e.kind==='enemy')return null;if(!isFriendly(e))return null;
 // A busy orbit can hold hundreds of distant contacts. Check distance
 // before resolving faction and mission state for each nearby candidate.
 let closest=null,best=800*800;
 const from=e.pos;
 for(const t of world){
  if(t===e)continue;
  const x=t.pos[0]-from[0],y=t.pos[1]-from[1],z=t.pos[2]-from[2],d=x*x+y*y+z*z;
  if(d<best&&isHostile(t)&&factionAccord(e.faction,t.faction)<=0){closest=t;best=d}
 }
 return closest;
}
function prepareNpc(e){if(e.health==null){e.health=e.maxHealth=70;e.shield=30}e.t0=e.t0||0;e.slow=e.slow||0;e.fire=e.fire??1;e.pitch=e.pitch||0}

function boughtRound(){return p.roundAt?.port===p.port&&p.roundAt.system===p.system}
function barRoundButton(){
 return boughtRound()?button('Round served','round','act','One round per landing',true):
  button('Buy a round · 90 cr','round','act','One round per landing',p.credits<90);
}
function barRoundAction(action){
 if(mode!=='station'||lastPortTab!=='bar'||!p.port)return;
 const room=residentRoom(),round=action==='round';
 if(room){
  if(residentVisit()?.selected)return;
  if(round&&!room.publicRound)return;
  if(!round&&(action!=='rumor'||!room.liveBar||(!room.publicRumor&&!discoveryRumor())))return;
 }
 if(round&&(p.credits<90||boughtRound()))return;
 const owner=portOwner(p.port),met=meetFaction(owner);
 if(round){
  p.credits-=90;p.roundAt={system:p.system,port:p.port};
  changeReputation(owner,2,'Bought a round');
 }
 if(met||round)save();
 barIndex++;stationPage('bar');
}
