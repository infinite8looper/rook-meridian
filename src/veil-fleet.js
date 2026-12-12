'use strict';

const veilLineBasis=cameraBasis([.0615,.3785,-.0184,.9234]);
const veilReserveBasis=cameraBasis([.0459,.3796,-.018,.9238]);
const veilLineSlots=[[0,0,-1200],[0,0,1200],[500,0,0],[-500,0,0],[600,0,2000],[-600,0,2000]];
const veilScreenSlots=[[-700,0,-600],[700,0,-600],[-800,0,-400],[800,0,-400],[-800,0,900],[800,0,900],[-900,0,1200],[900,0,1200]];
const veilReserveSlots=[[0,0,0],[-300,-100,-100],[300,-100,-100],[-200,100,100],[200,100,100],[-500,0,200],[500,0,200]];
const veilCapitalNames=['IDS Quarry Hound','IDS Winter Chain','IDS Salter','IDS Westering','IDS Switchback','IDS Flint Crown'];
const veilReserveNames=['IDS Gate Warden','IDS Copper Jack'];
const veilRetaskAt=[6,5,1,2,3,4,7];
function makeVeilWarship(role,name,slot,group,at,basis,heavy,i){
 const capital=heavy!==null,hull=capital?(heavy?6200:2450):235;
 return kesselActor(role,name,capital?(heavy?36:37):15,at,hull,{foe:true,veilPicket:group,veilOrder:slot,veilGuard:i,
  capital,veilFlagship:heavy===true,kesselCapital:capital,blockadeFoe:capital,faction:'Rheinland Military',
  r:capital?(heavy?173:88):8,scale:capital?(heavy?68:43):3,
  gunIndex:capital?reliefGunIndex(true):8,shield:capital?(heavy?1050:520):85,
  yaw:Math.atan2(basis[2][0],basis[2][2]),pitch:Math.asin(basis[2][1]),roll:Math.atan2(basis[0][1],basis[1][1]),
  vesselClass:capital?(heavy?'Directorate battleship':'Directorate cruiser'):'Fleet interceptor'});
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
function veilFightOrders(s){
 const r=s.veilFleet;
 if(s.phase==='open')return ['Jump alone to Eisenmark.','Hasumi and the scout have turned for home.'];
 if(r.recalled)return ['Leave the clearing and fly to the Eisenmark hole.','Hasumi will cover the approach.'];
 if(r.engaged)return ['Break the fleet screen.','Eliminate its eight fighters, four cruisers or either battleship.'];
 return ['Lead the strike wing through Veil-13.','Set course for the fleet clearing. You can also form on Hasumi.'];
}
function veilFightObjective(s){
 const r=s.veilFleet;
 if(r.recalled||s.phase==='open')return kesselPortal();
 if(r.engaged)return nearest(expeditionHostiles().filter(e=>e.veilPicket==='screen'))||nearest(expeditionHostiles());
 return kesselLocal('Passage through the gas',veilBattle);
}
function veilFoeTarget(e,s){
 const r=s.veilFleet;if(!r.engaged)return null;
 if(e.veilSlot!=null){
  if(r.recalled&&e.veilSlot<2)return null;
  const enemy=expeditionHostiles().filter(q=>q.veilPicket!=null);
  const assigned=r.screenLosses>=veilRetaskAt[e.veilSlot]?enemy.filter(q=>q.veilFlagship):[];
  return nearest(assigned.length?assigned:enemy,e.pos);
 }
 const allies=expeditionShips().filter(q=>q.veilSlot!=null&&(!r.recalled||q.veilSlot>=2));
 if(e.capital){
  const wing=nearest(allies,e.pos);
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
  if(r.turnHome&&e.veilSlot<=1){
   const back=laneRoutePort('hole:Chugoku');holdHoleTerminal(back,e.pos);steerPatrol(e,back.pos,515,dt);
   if(dist(e.pos,back.pos)<55){effect3D('jump',back.pos,40);e.dead=true;r.homeward[e.expeditionRole]=true;delete s.ships[e.expeditionRole];save()}return true;
  }
  if(!r.engaged||r.recalled&&e.veilSlot<2){
   if(!r.formed&&!r.recalled){e.vel=[0,0,0];return true}
   const guided=flight.autoMode==='formation'&&getE(flight.auto)?.veilSlot!=null;
   if(e===lead&&guided){const at=r.recalled?V.add(hole.pos,[0,0,-140]):veilBattle;steerPatrol(e,at,dist(e.pos,flight.pos)>1300?130:455,dt)}
   else if(r.recalled&&e.veilSlot===1&&lead)followWingSlot(e,dt,[-100,0,0],lead);
   else if(guided&&lead)followWingSlot(e,dt,V.sub(veilTightSlots[e.veilSlot],veilTightSlots[0]),lead);
   else followWingSlot(e,dt,veilTightSlots[e.veilSlot]);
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
 const victim=veilFoeTarget(e,s)||flight;
 if(e.capital){
  if(reserve)steerPatrol(e,[-17000,group===0?2500:500,-7000],120,dt);
  else if(e.veilOrder>=2&&r.screenLosses>=e.veilOrder-1&&dist(e.pos,veilBattle)>850)steerPatrol(e,veilBattle,74,dt);
  else e.vel=[0,0,0];
  if(dist(e.pos,victim.pos)<2000)updateDefenseBattery(e,victim,dt);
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
  const lost=s.lost;r.screenLosses=lost.filter(id=>/^picket\d+$/.test(id)).length;
  const cruisers=lost.filter(id=>/^line[2-5]$/.test(id)).length;
  const thresholds=[r.screenLosses===8||lost.includes('line0'),cruisers===4||lost.includes('line1')];
  for(let i=0;i<2;i++)if(thresholds[i]&&!r.reserves[i]){r.reserves[i]=true;buildVeilReserve(i);save()}
  if(!r.recalled){
   if(lead&&dist(flight.pos,lead.pos)>=6000){veilBattleFailure(s,'separated');return}
   if(thresholds.some(Boolean)){
    r.recallAge=(r.recallAge??0)+dt;
    if(r.recallAge>=6){r.recalled=true;s.phase='withdraw';queueFlightOrders(r,'run');selectExpedition();save()}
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
   r.turnHome=true;s.phase='open';selectExpedition();save();if(r.waiting){delete r.waiting;maneuver('dock',hole)}
  }
  if(r.turnHome&&!transit){
   r.windowAge+=dt;if(r.windowAge>=60)queueFlightOrders(r,'veilLastWindow');
   if(r.windowAge>=125)queueFlightOrders(r,'veilClosed');
   if(r.heard.includes('veilClosed')){veilBattleFailure(s,'closed');return}
  }
 }
 playFlightOrders(r,kesselFlightTalk);
}
