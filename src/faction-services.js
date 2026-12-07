'use strict';
function portOwner(port){const name=typeof port==='string'?port:port?.name;return sys().ports?.find(o=>o.name===name)?.owner||campaignPortRecords().find(o=>o.name===name)?.owner||sys().house}
// Direct, one-hop sympathy from the faction ledger. Never recursively amplify a change.
// The four house keys are older save records: they share a quarter of a change with their members.
const factionFamilies={
 Liberty:['Liberty Security Force','Liberty Navy','Liberty Police, Inc.','Ageira Technologies'],
 Bretonia:['Bretonia Police','Bretonia Armed Forces','Bretonia Mining and Manufacturing'],
 Kusari:['Kusari Naval Forces','Kusari State Police','Kishiro Technologies','Samura Industries'],
 Rheinland:['Rheinland Police','Rheinland Military','Daumann Heavy Construction']
};
const initialHostileFactions=new Set(['Liberty Rogues','Outcasts','Corsairs','Red Hessians','Xenos','Nomads','Mollys','Gaians','Blood Dragons','Golden Chrysanthemums','Hogosha','Farmers Alliance','LWB','Bundschuh','Unioners','Lane Hackers']);
function factionStanding(faction){if(Object.hasOwn(p.rep,faction))return p.rep[faction];const family=Object.keys(factionFamilies).find(k=>factionFamilies[k].includes(faction));return family?(p.rep[family]||0):initialHostileFactions.has(faction)?-45:0}
const factionLedgerIndex=new Map(factionLedgerNames.map((name,i)=>[name,i]));
function factionAccord(a,b){const i=factionLedgerIndex.get(a),j=factionLedgerIndex.get(b);return i==null||j==null?0:factionAccordRows[i][j]}
// kind: 0 ship destroyed, 1 contract completed, 2 contract failed, 3 contract abandoned.
function factionEvent(faction,kind,fallback){const i=factionLedgerIndex.get(faction);return i==null?fallback:factionEventRows[i][kind]}
function factionRelations(faction){const result={},i=factionLedgerIndex.get(faction);
 if(i!=null)factionSympathyRows[i].forEach((value,j)=>{if(value&&j!==i)result[factionLedgerNames[j]]=value/1000});
 for(const [house,members] of Object.entries(factionFamilies)){if(house===faction)for(const name of members)result[name]=.25;else if(members.includes(faction))result[house]=.25}
 return result}
function factionAllies(faction){return factionLedgerNames.filter(name=>name!==faction&&factionAccord(faction,name)>=65)}
function factionRivals(faction){return factionLedgerNames.filter(name=>name!==faction&&factionAccord(faction,name)<=-65)}
function changeReputation(faction,amount,reason=''){if(!faction||!Number.isFinite(amount)||!amount)return;const deltas={[faction]:amount};for(const [name,weight] of Object.entries(factionRelations(faction)))deltas[name]=amount*weight;
 // Snapshot inherited legacy values before materializing any changed standing.
 const before=Object.fromEntries(Object.keys(deltas).map(name=>[name,factionStanding(name)]));for(const [name,delta] of Object.entries(deltas))p.rep[name]=Math.round(clamp(before[name]+delta,-100,100)*100)/100;
 p.reputationEvents=p.reputationEvents||[];p.reputationEvents.unshift({faction,amount,reason});p.reputationEvents.length=Math.min(20,p.reputationEvents.length);
}
function recordAggression(e){
 if(e.aggressed)return;e.aggressed=true;
 if(e.haulGroup!=null)alertClaimFormation(e);
 if(e.asterTrade)for(const q of world)if(q.asterGroup===e.asterGroup&&!q.dead)q.retaliating=true;
 if(e.saffronPatrol)for(const q of world)if(q.saffronPatrol&&q.patrolGroup===e.patrolGroup&&!q.dead)q.retaliating=true;
 changeReputation(e.faction||localProfile.faction,-8,'Unprovoked attack');
}
function abandonContract(){if(p.mission?.source!=='job')return false;{const employer=p.mission.employer||p.mission.def?.employer||sys().house;changeReputation(employer,factionEvent(employer,3,-5),'Contract abandoned')};p.mission=null;world=world.filter(e=>!e.mission);objectiveId=null;routeEnd=null;if(p.copperWork)resumeCopperAssignment();else if(p.willardCourse)plotKadeMeeting();log('Contract abandoned');save();return true}
function reputationBody(){const known=new Set(Object.keys(p.rep));for(const name of p.visited||[]) {const system=systemByName(name);if(system){const profile=Regions.profile(system);known.add(profile.faction);known.add(profile.rival)}}return [...known].sort().map(name=>{const value=factionStanding(name);return '<div class="equiprow"><div><b>'+esc(name)+'</b><div class="small">'+(value>0?'+':'')+value+' · '+(value<=-40?'Hostile':value>=40?'Friendly':'Neutral')+'</div><div class="small">Allies: '+esc(factionAllies(name).join(', ')||'None recorded')+'<br>Rivals: '+esc(factionRivals(name).join(', ')||'None recorded')+'</div></div></div>'}).join('')}

function dockingAllowed(port){if(port?.veil19Miner!=null&&!veil19MinerAdmits(port,ship().mooring))return false;if(isFragmentDock(port)&&!port.rift5Docks&&ship().mooring==='large')return false;if(guildMoor(port))return !!ship().mooring&&!isHostile(port);if(port?.veilPicketed||port?.gasGiant||port?.uninhabited)return false;if(!port||!['planet','station'].includes(port.kind))return true;
 if(!p.mission&&((p.yardCourse&&p.chapter===7)||(p.ondaCourse&&p.slot==='classic'&&p.chapter===8&&!waitingForOnda()))&&port===invitedPort())return true;
 // Authored mission clearance must not trap a campaign at its required berth.
 if(p.slot==='classic'&&p.chapter===11&&!p.mission&&p.system===lairCarrierSystem()&&port.name===ferryName)return true;
 if(p.slot==='classic'&&p.chapter===10&&!p.mission&&p.system===rescueOriginSystem()&&port.name===ferryName)return true;
 if((p.kesselCourse||p.slot==='classic'&&p.chapter===9&&!p.mission)&&p.system==='Chugoku'&&port===yardPort())return true;
 if(p.mission?.source==='story'&&port.id===objectiveId&&(step()?.kind==='dock'||step()?.evac&&port===evacBerth()||step()?.lair&&port===cellBerth()||step()?.president&&port===rescueBerth()||step()?.kessel&&port===kesselBerth()||step()?.arch&&port===archBerth()||step()?.krell&&port===krellPort()||step()?.yard&&expeditionState().phase==='berth'&&port===yardPort()))return true;
 if(port.stationGuns&&isHostile(port))return false;
 return !policeHostileTo(portOwner(port))&&!wantedByConcord(portOwner(port))&&factionStanding(portOwner(port))>-40;
}
function checkDocking(port){if(port?.veil19Miner!=null&&!veil19MinerAdmits(port,ship().mooring)){flight.auto=null;notify(port.veil19Miner?'Extractor accepts medium freight couplings only':'Terminal accepts fighters and medium freight couplings');return false}if(isFragmentDock(port)&&!port.rift5Docks&&ship().mooring==='large'){flight.auto=null;notify(DisplayNames.text(port.name)+' accepts fighters and medium mooring couplings');return false}if(guildMoor(port)&&!ship().mooring){flight.auto=null;notify('External freight moor requires a medium or large coupling');return false}if(port?.gasGiant||port?.uninhabited){flight.auto=null;notify('Orbital survey only · no landing facilities');return false}if(holdWagerBerth(port)||holdWagerCall(port)||holdLanternBerth(port)||borderLaneHold(port)||holdReturnPort(port)||holdBell(port)||holdExpedition(port)||holdOutlawRoute(port)||queuePassageBerth(port)||holdResearchBerth(port)||holdBeckfordBerth(port))return false;const restriction=concordGateRestriction(port);if(restriction){flight.auto=null;notify(restriction);return false}if(dockingAllowed(port))return true;flight.auto=null;flight.autoMode=null;say('Docking denied. Your transponder is flagged as hostile. Seek a broker at a neutral port.',port.name);notify('Hostile reputation · clearance denied');return false}
function reconciliationCost(faction){return Math.round(1500+Math.max(0,-factionStanding(faction))*45)}
function brokerOffers(port=p.port){const row=Object.hasOwn(factionBrokerRows,port||'')?factionBrokerRows[port]:'';return row?row.split(' ').map(i=>factionLedgerNames[i]):[]}
function reconcileFaction(faction){if(mode!=='station'||factionStanding(faction)>=0||!brokerOffers().includes(faction))return false;const cost=reconciliationCost(faction);if(p.credits<cost)return false;p.credits-=cost;changeReputation(faction,-factionStanding(faction),'Broker settlement');log('Broker settled standing · '+faction);save();return true}
function brokerBody(){const known=new Set([...Object.keys(p.rep),...world.map(e=>e.faction).filter(Boolean)]);const offers=brokerOffers(),disputes=[...known].map(name=>[name,factionStanding(name)]).filter(([,value])=>value<0),entries=disputes.filter(([name])=>offers.includes(name)),elsewhere=disputes.filter(([name])=>!offers.includes(name)).map(([name])=>name).sort();if(!offers.length)return '<div class="section"><h3>Reputation broker</h3><p>Nobody at this berth takes payment to settle a faction dispute.</p></div>';return '<div class="section"><h3>Reputation broker</h3><p>The brokers at this berth can settle disputes with the factions they speak for. Payment restores neutral standing. Allies and rivals also respond to the settlement.</p><p class="small">Speaking here: '+esc(offers.join(', '))+'</p>'+entries.map(([f,value])=>'<div class="equiprow"><div><b>'+esc(f)+'</b><div class="small">Standing '+Math.round(value)+' → 0</div></div>'+button(num(reconciliationCost(f))+' cr','reconcile:'+encodeURIComponent(f),'smallBtn','',p.credits<reconciliationCost(f))+'</div>').join('')+(entries.length?'':'<p>No outstanding dispute that this berth can settle.</p>')+(elsewhere.length?'<p class="small">Settled elsewhere: '+esc(elsewhere.join(', '))+'</p>':'')+'</div>'}

function isHostile(e){
 if(surveyedBuiltGate(e))return !!(e.faction&&e.builtGate.crew&&factionStanding(e.faction)<=-60);
 if(e&&piratePursuer(e))return true;
 if(e?.policeSlot!=null&&policeHostileTo(e.faction))return !e.dead&&!e.docked;
 if(e?.foundryWard)return false;
 if(e?.stationGuns||e?.shelfBerth||e?.shelfBattery&&!e.rockPlatform)return !e.dead&&(!!e.aggressed||!!e.retaliating||factionStanding(e.faction)<=-40);
 if(e?.plasmaGuard||e?.ridgePatrol!=null||e?.evacHeavy&&p.mission?.expeditionState?.ridgeFlight)return !e.dead&&e.cloak<.99;
 if(e?.plasmaBattery)return !e.dead&&shellBatteryAwake(p.mission?.expeditionState?.plasmaWatch);
 if(e?.lairFeed&&p.mission?.lairChart){
  const s=p.mission.expeditionState;
  return !e.dead&&(s?.phase==='feeds'||!!s?.plasmaWatch?.heard.includes('pulse'));
 }
 if(e?.prisonWatch)return !e.dead&&e.expeditionFoe;if(e?.frostlineGuard)return !e.dead&&p.mission?.expeditionState?.vigilArray?.contactAt!=null;if(e?.frostlinePlatform!=null)return !e.dead&&(e.retaliating||e.aggressed||wantedByConcord(e.faction)||factionStanding(e.faction)<=-40);if(e?.arrayInstallation)return !e.dead&&!!p.mission?.expeditionState?.vigilArray?.sighted;if(e?.eisenmarkWatch)return !!(e.aggressed||e.retaliating);if(e?.veilPicketed)return true;if(e?.cedarDefense&&p.mission?.expeditionState?.silverFlight?.battle?.landing)return false;if(e?.silverPatrol!=null)return silverContactHostile(e);if(e?.faction==='Blood Dragons'&&(chartedBrassSpire()||surveyedSilentArch())&&(step()?.yard||step()?.arch)&&!e.expeditionFoe&&!e.aggressed&&!e.retaliating)return false;if(e?.yardScreen||e?.heartwaterPlatform){const r=p.mission?.expeditionState?.heartwaterFlight;return !!r?.weapons&&!e.dead&&(!e.yardScreen||!r.six)}if(e?.verdantBattery&&e.faction==='Outcasts'&&step()?.krell&&!e.aggressed&&!e.retaliating)return false;if(e?.sundialScreen)return !!p.mission?.expeditionState?.fieldDeparture?.battle&&!e.dead;if(e?.cedarFleet&&e.expeditionRole.startsWith('rearGun')&&p.mission?.expeditionState?.phase==='divert')return false;if(e?.wagerWing)return wagerWingHostile(e);if(e?.wagerPlatform!=null)return !e.dead&&wagerRangeHot(e);if(e?.greyhavenSurrender!=null)return false;if(e?.digInterdictor)return !e.dead&&p.mission?.expeditionState?.phase==='fight';if(e?.raidPilot)return !!(e.outlawFoe&&p.mission?.outlaw?.engaged&&!e.dead);if(e?.icePilot)return !!(e.outlawFoe&&p.mission?.outlaw?.ice?.battle&&!e.dead);if(e?.collectorWing){const u=p.mission?.outlaw?.collector;return !!(u?.attack&&!u.gaveUp&&!e.dead)}if(e?.awaitingRelief)return false;if(e?.custodyRole&&!e.custodyAlly&&p.mission?.transport?.phase==='contact'&&!e.aggressed)return false;if(e?.huntFoe&&brasswaterPatrol()&&['signal','trail'].includes(p.mission.hunt?.phase)&&!e.aggressed&&!e.retaliating)return false;if(e?.freightTruce&&!e.retaliating&&!e.aggressed)return false;if(e?.wagerPlatform!==undefined)return !e.dead&&wagerIsRunning()&&wagerState().phase==='lap'&&wagerState().passed>=16;if(e?.bellRole)return !e.dead&&!!e.bellFoe&&!(p.mission?.bellFlight?.surveyConvoy&&e.cloak>=.99)&&['battle','ambush','screen'].includes(p.mission?.bellFlight?.phase);if(e?.expeditionRole)return !e.dead&&!!e.expeditionFoe&&e.cloak<.95&&!e.krellLeaving&&!(step()?.krell&&p.mission.expeditionState?.phase==='challenge');if(e?.outlawRole||e?.lanternGuide)return !e.dead&&!!e.outlawFoe;if(e?.escapeRole)return !e.dead&&!!e.blockadeFoe&&(p.mission?.escapeFlight?.phase!=='launch'||p.hearthSurvey&&p.mission.escapeFlight.pursuit);if(e?.torpedoSerial)return !e.dead;if(striderAlly(e))return false;if(e?.returnPilot&&p.mission?.sunwardFlight?.phase==='hails')return false;return !!e&&!e.dead&&!e.docked&&(['enemy','traffic'].includes(e.kind))&&(wantedByConcord(e.faction)||e.retaliating||e.aggressed||(e.mission&&e.kind==='enemy')||(e.faction?factionStanding(e.faction)<=-40:e.kind==='enemy'))}
function isFriendly(e){if(e?.foundryWard)return !e.dead&&!e.docked;if(e?.eisenmarkWatch)return false;if(step()?.yard&&(e?.brassSpire||e?.spireBattery))return !e.dead&&!isHostile(e);if(step()?.krell&&(e?.verdantGate||e?.verdantBattery&&e.faction==='Outcasts'))return !e.dead&&!isHostile(e);if(e?.mineWatchSlot!=null||e?.bellStation&&p.bellMineFriend)return !e.dead;if(e?.wagerWing)return !e.dead&&!e.docked&&!wagerWingHostile(e);if(e?.wagerPlatform!=null)return !e.dead&&!wagerRangeHot(e);if(e?.greyhavenSurrender!=null)return !e.dead;if(e?.hiddenDefector&&p.mission?.expeditionState?.wickReturn&&!p.mission.expeditionState.wickReturn.heard.includes('defect'))return false;return !!e&&!e.dead&&!e.docked&&!isHostile(e)&&(e.expeditionRole&&!e.expeditionFoe||e.lanternGuide||e.outlawRole&&!e.outlawFoe||e.escapeRole&&!e.blockadeFoe||striderAlly(e)||e.custodyAlly||e.huntNavy||e.caseWing||e.patrolRole||e.isarAlly||e.searchWing||e.kind==='escort'||e.faction&&factionStanding(e.faction)>=40)}
function npcOpponent(e){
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
 if(e.caseWing&&p.mission.customs.phase==='defend')return world.filter(q=>q.watchRaider&&!q.dead).sort((a,b)=>dist(e.pos,a.pos)-dist(e.pos,b.pos))[0];
 }if(e.arrestRole?.startsWith('wing')&&p.mission?.arrest?.phase==='contact'&&arrestJob()?.variant===1)return arrestShip('subject');if(e.bellRole)return bellOpponent(e);if(e.expeditionRole)return expeditionVictim(e);if(e.outlawRole)return outlawVictim(e);if(e.escapeRole)return escapeVictim(e);if(step()?.stationDefense&&(e.returnRole||e.defenseRole))return defenseState().phase==='battle'?defenseVictim(e):null;if(e.returnRole)return returnOpponent(e);if(e.passageRole)return passageOpponent(e);if(e.custodyAlly)return custodyOpponent(e);if(e.huntNavy)return huntSupportTarget(e);if(e.caseWing&&step()?.kind==='hunt'&&p.mission.hunt?.phase!=='duel')return huntSupportTarget(e);if(e.caseWing)return nearest(world.filter(q=>q.mission&&q.kind==='enemy'&&!q.dead&&dist(e.pos,q.pos)<700));if(e.patrolRole)return patrolOpponent(e);if(e.isarAlly)return world.find(q=>q.isarFoe&&!q.dead&&dist(e.pos,q.pos)<900);if(e.searchWing)return nearest(world.filter(q=>q.depotSlot>=2&&!q.scout&&!q.dead&&dist(e.pos,q.pos)<850));if(e.mission&&e.kind==='enemy')return null;if(!isFriendly(e))return null;return world.filter(t=>t!==e&&isHostile(t)&&dist(t.pos,e.pos)<800&&factionAccord(e.faction,t.faction)<=0).sort((a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos))[0]||null}
function prepareNpc(e){if(e.health==null){e.health=e.maxHealth=70;e.shield=30}e.t0=e.t0||0;e.slow=e.slow||0;e.fire=e.fire??1;e.pitch=e.pitch||0}
