'use strict';

const veilLineBasis=cameraBasis([.0615,.3785,-.0184,.9234]);
const veilReserveBasis=cameraBasis([.0459,.3796,-.018,.9238]);
const veilLineSlots=[[0,0,-1200],[0,0,1200],[500,0,0],[-500,0,0],[600,0,2000],[-600,0,2000]];
const veilScreenSlots=[[-700,0,-600],[700,0,-600],[-800,0,-400],[800,0,-400],[-800,0,900],[800,0,900],[-900,0,1200],[900,0,1200]];
const veilReserveSlots=[[0,0,0],[-300,-100,-100],[300,-100,-100],[-200,100,100],[200,100,100],[-500,0,200],[500,0,200]];
const veilCapitalNames=['IDS Quarry Hound','IDS Winter Chain','IDS Salter','IDS Westering','IDS Switchback','IDS Flint Crown'];
const veilReserveNames=['IDS Gate Warden','IDS Copper Jack'];
// When Rook leads, leave a clear acceleration lane. On the centreline
// Hasumi tripped collision avoidance just as the drive reached cruise.
// Keep the launch and Hasumi-led wing in their original formation.
const veilFlankSlots={0:[60,40,50],6:[-90,40,240]};
const veilRetaskAt=[6,5,1,2,3,4,7];
function makeVeilWarship(role,name,slot,group,at,basis,heavy,i){
 const capital=heavy!==null,hull=capital?(heavy?6200:2450):235;
 const ship=kesselActor(role,name,capital?(heavy?36:37):15,at,hull,{foe:true,veilPicket:group,veilOrder:slot,veilGuard:i,
  capital,veilFlagship:heavy===true,kesselCapital:capital,blockadeFoe:capital,faction:'Rheinland Military',
  r:capital?(heavy?173:88):8,scale:capital?(heavy?68:43):3,
  gunIndex:capital?reliefGunIndex(true):8,
  ...(!capital&&expeditionState().veilFleet.pairedGuns?directoratePair(i):{}),shield:capital?(heavy?1050:520):85,
  yaw:Math.atan2(basis[2][0],basis[2][2]),pitch:Math.asin(basis[2][1]),roll:Math.atan2(basis[0][1],basis[1][1]),
  vesselClass:capital?(heavy?'Directorate battleship':'Directorate cruiser'):'Fleet interceptor'});
 if(ship&&group==='line')fitGunDeck(ship,expeditionState().ships?.[role],true);
 return ship;
}
function buildVeilReserve(group){
 const pos=[-13814,group===0?1500:1000,-3917];
 for(const [i,slot] of veilReserveSlots.entries()){
  makeVeilWarship('reserve'+group+'/'+i,i?'Reserve '+(group+1)+' · '+i:veilReserveNames[group],i,group,
   mountToWorld(slot,pos,veilReserveBasis,1),veilReserveBasis,i?null:true,i-1);
 }
}
function buildVeilFleet(s){
 if(s.veilFleet.atHole)laneRoutePort('Yanagi Depot').veilPicketed=true;
 for(const [i,slot] of veilLineSlots.entries())makeVeilWarship('line'+i,veilCapitalNames[i],i,'line',mountToWorld(slot,veilBattle,veilLineBasis,1),veilLineBasis,i<2,i);
 for(const [i,slot] of veilScreenSlots.entries())makeVeilWarship('picket'+i,'Division screen '+(i+1),i,'screen',mountToWorld(slot,veilBattle,veilLineBasis,1),veilLineBasis,null,i);
 for(let group=0;group<2;group++)if(s.veilFleet.reserves[group])buildVeilReserve(group);
}
function veilScoutCall(aki,kaoru){return p.reliefLeadLost?kaoru:aki}
function veilReturning(r,e){
 return e.veilSlot!=null&&(e.veilSlot<2?r.turnHome:!!r.returning?.[e.expeditionRole]);
}
function refuseVeilReturn(e){
 const r=p.mission?.expeditionState?.veilFleet;
 if(!r||!veilReturning(r,e))return false;
 notify(e.name+' is returning home. Stay on the Eisenmark course.');return true;
}
function leaveVeilFormation(r,e){
 if(flight.auto===e.id&&!transit)manualFlight(false);
 // The log pauses flight. saveFieldHelm cannot refresh this order until
 // the menu closes, so a reload from here would otherwise rejoin the ship.
 if(r.helm?.role===e.expeditionRole)delete r.helm;
}
// Keep the last signal separate from a confirmed passage. A ship can be
// destroyed on the way back, even after Rook has released it from duty.
function releaseVeilPilot(s,e,reason){
 const r=s.veilFleet,role=e.expeditionRole;
 if(e.dead||!(e.veilSlot>=2)||!r.engaged||r.homeward[role]||r.returning?.[role])return;
 (r.returning??={})[role]=reason;
 leaveVeilFormation(r,e);
 if(reason==='damage')notify(e.name+' · breaking off with '+Math.ceil(100*e.health/e.maxHealth)+'% hull');
}
function veilRoll(s){
 const r=s.veilFleet;
 return veilStrikeNames.map((_,i)=>{
  const role='serpent'+(i+1),e=expeditionShip(role),reason=r.returning?.[role];
  const state=s.lost.includes(role)?'lost':r.homeward[role]?'home':!e?'silent':reason?'returning':r.engaged?'cover':'ready';
  return {state,reason,hull:e?Math.ceil(100*e.health/e.maxHealth):null};
 });
}
function currentVeilFlight(){
 // The old expedition state survives until the receiving system spawns.
 const s=p.mission?.expeditionState;
 return s?.veilFleet&&expeditionLeg()==='kesselVeil'?s:null;
}
function callVeilPilot(key){
 const s=currentVeilFlight();
 if(page!=='log'||mode!=='menu'||!s?.veilFleet.engaged||transit||!/^serpent[1-5]$/.test(key))return;
 const e=expeditionShip(key);
 if(!e||s.veilFleet.returning?.[key])return;
 releaseVeilPilot(s,e,'rook');save();logPage();
}
function veilFlightCard(live){
 const s=currentVeilFlight();
 if(live!==!!s||!live&&!Array.isArray(p.veilRoll))return '';
 const rows=live?veilRoll(s):p.veilRoll;
 const status={ready:'On station',cover:'Covering',returning:'Heading home',home:'Return crossing confirmed',lost:'Ship lost',silent:'No signal'};
 const why={damage:'hull damage',rook:'your order',clear:'passage clear'};
 const line=live?(s.veilFleet.engaged?(rows.some(row=>row.state==='cover')?'Send a pilot home early to spare their ship. The others will have to hold the gap. Damaged ships break off at 40% hull.':
  'Strike flight has broken off. A return counts only when the ship crosses the passage.'):
  'When Hasumi gives the order, you can release individual pilots here.'):
  'I wrote down the last signal from each ship before I crossed alone. '+(rows.some(row=>row?.state==='returning')?
   'I left the arrival times blank for the ones still on the way.':rows.some(row=>row?.state==='lost')?
   'Where I lost a signal I wrote “ship”. I couldn’t see the cockpit.':'Five names on the back of my papers. I can still read them through the fold.');
 const body=veilStrikeNames.map((name,i)=>{
  const row=rows[i]||{},key='serpent'+(i+1);
  const order=live&&!transit&&row.state==='cover'?button('Send home','veilreturn:'+key,'smallBtn','Send '+name+' home'):'';
  const detail=[status[row.state]||status.silent,why[row.reason]].filter(Boolean).join(' · ');
  const hull=live&&Number.isFinite(row.hull)?clamp(row.hull,0,100):null;
  const gauge=hull==null?'':'<span class="veil-hull" style="--hull:'+hull+'%">'+hull+'% hull</span>';
  const tone=row.state==='lost'?' lost':row.state==='returning'||hull!=null&&hull<=60?' caution':'';
  return '<div class="equiprow veil-pilot'+tone+'"><div><strong>'+name+'</strong>'+gauge+
   '<div class="veil-signal">'+esc(detail)+'</div></div>'+order+'</div>';
 }).join('');
 const title='Veil-13 · Strike flight';
 return (live?'<section class="section veil-roll"><h2>'+title+'</h2>':'<details class="section veil-roll"><summary>'+title+'</summary>')+
  '<p>'+line+'</p>'+body+(live?'</section>':'</details>');
}
// The call can still be in progress after a direct approach. Give
// Orders and the helm one arrival test until Hasumi releases the wing.
function waitingForVeilStrike(r){
 return r.sighted&&!r.engaged&&dist(flight.pos,veilBattle)<300;
}
function veilFightOrders(s){
 const r=s.veilFleet;
 if(transit?.hole&&transit.e===kesselPortal())return ['Crossing to Eisenmark.','Hasumi and the scout have turned for home.'];
 if(r.waiting)return ['Crossing queued. Hold for Hasumi.','Wait for the border call · Esc to cancel'];
 if(s.phase==='open'){
  const seconds=Math.max(0,Math.ceil(125-r.windowAge));
  return ['Jump alone to Eisenmark.',(seconds?'Passage closes in '+seconds+' s':'Final clearance')+' · N → F3'];
 }
 if(r.recalled)return ['Leave the clearing and fly to the Eisenmark hole.','N → F3 · Hasumi will cover the approach.'];
 if(r.engaged){
  const lead=expeditionShip('hasumi'),gap=lead?displayDistance(dist(flight.pos,lead.pos)):'—';
  if(r.rejoin&&lead){
   const following=flight.auto===lead.id&&flight.autoMode==='formation';
   return ['Return to Hasumi · '+gap+' of 6 km',following?'Closing in formation. Resume the attack inside 3 km.':'Break off now. Select Hasumi and join formation · N → F4'];
  }
  if(r.recallAge!=null)return ['Screen broken. Stay with Hasumi.','Hasumi '+gap+' · Listen for the order to withdraw.'];
  const cruisers=s.lost.filter(id=>/^line[2-5]$/.test(id)).length;
  const e=obj(),tracking=e&&flight.auto===e.id&&flight.autoMode==='track';
  const action=!e||target()!==e?'N to select':dist(flight.pos,e.pos)<=gun().range?'In range · Aim and fire':tracking?'Closing on target':'F2 to track';
  return ['Break the screen · Hasumi '+gap+' / 6 km',
   (r.screenLosses||0)+'/8 fighters, '+cruisers+'/4 cruisers or 1 battleship · '+action+' · Recall via log'];
 }
 if(waitingForVeilStrike(r))return ['Hold at the clearing.','Wait for Hasumi’s signal to attack.'];
 return ['Lead the strike wing through Veil-13.','N → F2 to reach the clearing, or form on Hasumi.'];
}
// Only one ship of the line turns her guns on Rook: the one he has picked, or
// the one that already had him. The others keep theirs on his wing. When she
// is lost or left behind, the next takes a few seconds to train on him.
const veilReach=1100,veilBreath=4;
function veilLeadShip(r){
 const s=expeditionState(),near=e=>e?.veilPicket==='line'&&!e.dead&&dist(e.pos,flight.pos)<veilReach,lock=target(),held=expeditionShip(r.leadShip);
 const lead=near(lock)?lock:near(held)?held:nearest(expeditionHostiles().filter(near));
 if(lead&&lead.expeditionRole!==r.leadShip){
  // A pick while she is still on him moves the fire at once.
  r.leadAt=s.age+(r.leadShip&&!near(held)?veilBreath:0);r.leadShip=lead.expeditionRole;
 }
 return lead||null;
}
// Fire reaches the forward magazine first, then the last gun.
function failVeilGuns(e){
 const share=e.health/e.maxHealth,left=share<=deckFireLines[1]?0:share<=deckFireLines[0]?1:2,guns=deckGunMounts(e);
 while(guns.length>left){
  const gun=guns.shift(),pos=npcMountPose(e,gun).targetPoint;(e.fittingHealth??={})[gun.key]=0;
  effect3D('detonation',pos,e.scale*.5);soundAt('explosion',pos,{size:e.scale*.5});
 }
}
function veilGunsActive(s){return !!s?.veilFleet?.engaged&&!s.veilFleet.recalled}
function veilScreenTarget(e){return e?.veilPicket==='screen'||e?.veilPicket==='line'}
function veilFightObjective(s){
 const r=s.veilFleet;
 if(r.recalled||s.phase==='open')return kesselPortal();
 if(r.engaged){
  if(r.rejoin)return expeditionShip('hasumi');
  const lock=target();
  if(veilScreenTarget(lock))return lock;
  return nearest(expeditionHostiles().filter(e=>e.veilPicket==='screen'))||nearest(expeditionHostiles());
 }
 return kesselLocal('Passage through the gas',veilBattle);
}
function veilFoeTarget(e,s){
 const r=s.veilFleet;if(!r.engaged)return null;
 if(e.veilSlot!=null){
  if(r.recalled&&e.veilSlot<2||r.returning?.[e.expeditionRole])return null;
  const enemy=expeditionHostiles().filter(q=>q.veilPicket!=null);
  const assigned=r.screenLosses>=veilRetaskAt[e.veilSlot]?enemy.filter(q=>q.veilFlagship):[];
  return nearest(assigned.length?assigned:enemy,e.pos);
 }
 const allies=expeditionShips().filter(q=>q.veilSlot!=null&&(!r.recalled||q.veilSlot>=2)&&
  (!r.returning?.[q.expeditionRole]||dist(q.pos,veilBattle)<3000));
 if(e.capital){
  const wing=nearest(allies,e.pos);
  if(e.gunDeck)return e===veilLeadShip(r)&&s.age>=(r.leadAt??0)?null:wing||false;
  return wing&&dist(wing.pos,e.pos)<dist(flight.pos,e.pos)?wing:null;
 }
 if(r.recalled){
  const pursuit=nearest(expeditionHostiles().filter(q=>!q.capital&&q.veilPicket!=null),flight.pos);
  return e===pursuit?null:nearest(allies,e.pos);
 }
 // Only the first pair of interceptors chases Rook. Their wingmates engage
 // the seven allied ships independently, leaving each cockpit a real target.
 if(e.veilPicket==='screen'&&e.veilGuard<2)return null;
 return allies.length?allies[e.veilGuard%allies.length]:null;
}
function moveVeilBattleShip(e,s,dt){
 const r=s.veilFleet,lead=expeditionShip('hasumi'),hole=kesselPortal();
 if(e.veilSlot!=null){
  if(veilReturning(r,e)){
   const back=laneRoutePort('hole:Chugoku');holdHoleTerminal(back,e.pos);steerPatrol(e,back.pos,515,dt);
   if(dist(e.pos,back.pos)<55){effect3D('jump',back.pos,40);e.dead=true;r.homeward[e.expeditionRole]=true;delete s.ships[e.expeditionRole];save()}return true;
  }
  if(!r.engaged||r.recalled&&e.veilSlot<2){
   if(!r.formed&&!r.recalled){e.vel=[0,0,0];return true}
   const guided=flight.autoMode==='formation'&&getE(flight.auto)?.veilSlot!=null;
   if(e===lead&&guided){const at=r.recalled?V.add(hole.pos,[0,0,-140]):veilBattle;steerPatrol(e,at,dist(e.pos,flight.pos)>1300?130:455,dt)}
   else if(r.recalled&&e.veilSlot===1&&lead)followWingSlot(e,dt,[-100,0,0],lead);
   else if(guided&&lead)followWingSlot(e,dt,V.sub(veilTightSlots[e.veilSlot],veilTightSlots[0]),lead);
   else followWingSlot(e,dt,veilFlankSlots[e.veilSlot]||veilTightSlots[e.veilSlot]);
   return true;
  }
  const victim=veilFoeTarget(e,s);
  if(!victim)return true;
  if(dist(e.pos,victim.pos)>650){steerPatrol(e,victim.pos,295,dt);return true}
  return false;
 }
 if(e.veilPicket==null)return false;
 if(!r.engaged){e.vel=[0,0,0];return true}
 const reserve=typeof e.veilPicket==='number',group=e.veilPicket;
 if(reserve&&!r.deployed[group]){
  const flagship=expeditionShip('reserve'+group+'/0'),at=[-17000,group===0?2500:500,-7000];
  if(e===flagship||!flagship)steerPatrol(e,at,185,dt);
  else steerPatrol(e,mountToWorld(veilReserveSlots[e.veilOrder],flagship.pos,veilReserveBasis,1),210,dt);
  if((e===flagship||!flagship)&&dist(e.pos,[-17000,2000,-7000])<2500)r.deployed[group]=true;
  return true;
 }
 const foe=veilFoeTarget(e,s),victim=foe||flight;
 if(e.capital){
  if(e.gunDeck)failVeilGuns(e);
  if(reserve)steerPatrol(e,[-17000,group===0?2500:500,-7000],120,dt);
  else if(e.veilOrder>=2&&r.screenLosses>=e.veilOrder-1&&dist(e.pos,veilBattle)>850)steerPatrol(e,veilBattle,74,dt);
  else e.vel=[0,0,0];
  if(foe!==false&&dist(e.pos,victim.pos)<2000)updateDefenseBattery(e,victim,dt);
  return true;
 }
 if(dist(victim.pos,veilBattle)>3000&&dist(e.pos,veilBattle)>1100){steerPatrol(e,veilBattle,280,dt);return true}
 if(dist(e.pos,victim.pos)>750){steerPatrol(e,victim.pos,285,dt);return true}
 return false;
}
function veilBattleFailure(s,why){
 s.veilFleet.failed=why;flight.auto=null;flight.throttle=0;save();mode='dead';deathPage();
}
function updateVeilFleet(s,dt){
 const r=s.veilFleet,lead=expeditionShip('hasumi'),hole=kesselPortal();
 if(mode!=='flight'||!hole)return;
 if(!s.veilBattleCheckpoint){save();s.veilBattleCheckpoint=JSON.parse(JSON.stringify(p));save()}
 queueFlightOrders(r,'veilBearing');
 if(s.age>=2)r.formed=true;
 if(!r.sighted&&dist(flight.pos,veilBattle)<=4500){
  r.sighted=true;queueFlightOrders(r,veilScoutCall('veilAkiContact','veilKaoruContact'),'veilStrike',veilScoutCall('veilAkiCover','veilKaoruCover'));save();
 }
 if(r.sighted&&!r.engaged&&r.heard.includes('veilStrike')){
  r.engaged=true;s.phase='screen';if(flight.autoMode==='formation')manualFlight();
  selectExpedition();save();
 }
 if(r.engaged){
  for(const e of expeditionShips())if(e.veilSlot>=2){
   if(e.health<=.4*e.maxHealth)releaseVeilPilot(s,e,'damage');
   else if(r.turnHome||r.recalled&&dist(flight.pos,veilClearing)>=4000)releaseVeilPilot(s,e,'clear');
  }
  const lost=s.lost;r.screenLosses=lost.filter(id=>/^picket\d+$/.test(id)).length;
  const cruisers=lost.filter(id=>/^line[2-5]$/.test(id)).length;
  const thresholds=[r.screenLosses===8||lost.includes('line0'),cruisers===4||lost.includes('line1')];
  for(let i=0;i<2;i++)if(thresholds[i]&&!r.reserves[i]){r.reserves[i]=true;buildVeilReserve(i);save()}
  if(!r.recalled){
   const gap=lead?dist(flight.pos,lead.pos):0;
   if(gap>=6000){veilBattleFailure(s,'separated');return}
   // Leave enough space to turn at cruise. Keep the return marker until
   // safely back inside cover, even if a fighter dies during the turn.
   if(!r.rejoin&&gap>=4200){
    r.rejoin=true;selectExpedition(true);
    notify('Fighter cover ends at 6 km · Rejoin Hasumi');save();
   }else if(r.rejoin&&gap<=3000){
    delete r.rejoin;selectExpedition();save();
   }else if(!r.rejoin){
    const locked=target();
    if(veilScreenTarget(locked))objectiveId=locked.id;
   }
   if(thresholds.some(Boolean)){
    r.recallAge=(r.recallAge??0)+dt;
    if(r.recallAge>=6){delete r.rejoin;r.recalled=true;s.phase='withdraw';queueFlightOrders(r,'run');selectExpedition();save()}
   }
  }
 }
 if(r.recalled){
  if(dist(flight.pos,veilClearing)>=4000)queueFlightOrders(r,veilScoutCall('veilAkiGrave','veilKaoruGrave'),'grave');
  const distance=dist(flight.pos,hole.pos);
  if(distance<=6500&&r.heard.includes('grave')&&!r.repaired){
   r.repaired=true;for(const e of [lead,expeditionShip('serpent0')])if(e)e.health=Math.max(e.health,e.maxHealth*.9);
   queueFlightOrders(r,veilScoutCall('veilAkiGauge','veilKaoruGauge'),'veilPapers');save();
  }
  if(distance<=1700&&r.repaired&&!r.atHole){
   r.atHole=true;const depot=laneRoutePort('Yanagi Depot');if(depot)depot.veilPicketed=true;
   queueFlightOrders(r,veilScoutCall('veilAkiLeave','veilKaoruLeave'),'border');save();
  }
  if(r.heard.includes('border')&&!r.turnHome){
   r.turnHome=true;
   for(const e of expeditionShips())if(e.veilSlot<2)leaveVeilFormation(r,e);
   s.phase='open';selectExpedition();save();if(r.waiting){delete r.waiting;maneuver('dock',hole)}
  }
  if(r.turnHome&&!transit){
   r.windowAge+=dt;if(r.windowAge>=60)queueFlightOrders(r,'veilLastWindow');
   if(r.windowAge>=125)queueFlightOrders(r,'veilClosed');
   if(r.heard.includes('veilClosed')){veilBattleFailure(s,'closed');return}
  }
 }
 playFlightOrders(r,kesselFlightTalk);
}
