'use strict';

// Tasks for every flight state outside the Choir fight. The mission's own Orders
// text supplies the goal and, where it names one, the key. The objective contact
// and the live state of the helm supply the action. updateHUD records its text in
// flight.order each time it runs. See docs/TASK-GUIDANCE.md.
const orderVerbs=/^(Request landing|Best path|Form up with|Join formation|Dock with|Dock at|Go to|Go To|Approach|Target|Track|Pursue|Select|Join|Follow|Scan|Read|Recover|Tractor|Signal|Hail|Enter|Release|Board|Plot|Return to|Head for|Fly to|Land at|Rejoin|Hold|Start|Listen)\b/;
const orderKeyCommands={F2:'goto',F3:'dock',F4:'wing',KeyN:'select',KeyE:'interact',KeyB:'tractor',KeyO:'scan',KeyP:'hail',KeyR:'hostile'};
const orderHintKeys=/\bF[234]\b|(?<![A-Za-z’'])(?:Shift\+B|[EBROP])(?![A-Za-z’'])/g;
// What an order says about the ships around the pilot. A fight must not hide an
// order to leave, and an order to hold fire must not end in “Fire on”.
const leavingOrder=/^(?:Evade|Break away|Break off|Stand clear|Stay clear of (?!the vent)|Stay mobile|Leave|Escape|Follow the escape|Land aboard|Hold below|Screen broken)\b/;
const holdFireOrder=/^(?:Hold fire|Keep holding fire|Identify the listening)\b|\bsignal to attack\b|\bbefore engaging\b/;
const challengeOrder=/^Identify the warrant\b/;
const evadeOrder=/^(?:Evade|Stay mobile)\b/;
const clearOrder=/^(?:Break away from|Stay clear of) the Resolute\b/;
const listenText=/^(?:Wait|Stand by|Monitor|Receive|Listen|Await)\b|^Hold (?!formation|the line)/;
const listenHint=/^Hold (?:within|near|position|here|for)\b|^(?:Wait for|Listen (?:to|for)|Monitor) /;
const travelText=/^(?:Fly|Go|Take|Dock|Land|Head|Approach|Return|Rejoin|Regroup|Carry|Request|Meet|Cross|Cover|Protect|Defend|Close|Climb|Ride|Follow|Join|Lead)\b/;
const taskGoalText=text=>String(text||'').replace(/\.$/,'');
// “Entrance generator 1” is too long for the plate. The marker shows it whole.
const contactName=e=>DisplayNames.text(e?.name||'').replace(/^Entrance generator/,'Generator');

function taskRange(e){return displayDistance(dist(flight.pos,pilotSightFix(e)))+' to go'}
function helmOffers(id,e){return pilotControlState(id,e,currentManeuver()).available}

// The helm control a mission already offers, as one action on the plate.
function offeredAction(control){
 const label=DisplayNames.text(control.label),code=control.action.match(/:(F[234]|Key[A-Z])(?=\/|$)/)?.[1],command=orderKeyCommands[code]||'order';
 // This one opens the page where the two clocks can be compared.
 if(label.startsWith('Fault · '))return {verb:'Compare the clocks',object:'on the Receiver',command,press:control.action};
 const verb=label.match(orderVerbs)?.[0]||label.split(' ')[0];
 let object=label.slice(verb.length).trim();
 // “Scan target” and “Recover cargo” leave out what the marker already says.
 // Guides that end in “Select objective” mean the contact N picks.
 if(/^(target|cargo|objective)$/.test(object)&&(obj()||routeTarget()))object=contactName(obj()||routeTarget());
 if(verb==='Join formation'&&!object&&obj())object='with '+contactName(obj());
 return {verb,object,command,press:control.action};
}
function wantedKeys(hint){return (hint.match(orderHintKeys)||[]).map(k=>k==='Shift+B'?'B':k)}

// A ship under inspection is an opponent the pilot must not shoot yet.
function holdingFire(e){return !!e?.freightTruce&&!isHostile(e)}
function taskFoe(e){return !!e&&(e.kind==='enemy'||isHostile(e))&&!holdingFire(e)&&!spentShip(e)}
// A port that will not have this pilot says so before the approach, with the way
// out. Dock would only be refused there.
function closedPortTask(e){
 // A story port opens on its own cue. Its orders already say when.
 if(p.mission?.source==='story'||!['station','planet'].includes(e.kind)||e.gasGiant||e.uninhabited||e.veilPicketed||dockingAllowed(e))return null;
 const fit=isGasRefinery(e)||isFragmentDock(e)||guildMoor(e);
 return !fit?{state:'act',action:{verb:'Find a broker',object:'at a neutral port',command:'map'},progress:contactName(e)+' refuses you'}:
  {state:'act',action:{verb:'Choose another port',object:'in Contacts',command:'contacts'},progress:contactName(e)+' cannot berth this ship'};
}
// One contact, one next step. Returns {state, action, progress}.
function contactTask(e,hint=''){
 const name=contactName(e),say=(state,verb,object,command,progress='')=>({state,action:{verb,object,command},progress});
 const engaged=flight.auto===e.id,keysWanted=wantedKeys(hint);
 if(taskFoe(e))return hostileTask(e);
 // The beam keeps its hold whatever is selected. There is nothing to press.
 if(e.kind==='salvage'&&e.tractor)return say('wait','Hold steady','while the tractor reels it in');
 // N marks the objective. Any other contact is marked from the plate itself.
 if(target()!==e){
  const marked=e.id===objectiveId||!obj()&&e===routeTarget();
  const order=say('act','Select',name,marked?'select':'order',taskRange(e));
  if(!marked)order.action.press='taskselect:'+e.id;
  return order;
 }
 if(engaged&&flight.autoMode==='dock')return say('wait','Hold course',e.kind==='lane'?'to the trade lane':e.kind==='gate'?'to the jump gate':'to dock','',taskArrival(e));
 if(engaged&&flight.autoMode==='formation')return wingTask(e);
 // Freight under a destruction order. A carton whose seal is unread may be the
 // genuine medicine, and shooting that loses the contract.
 const marked=e.disposalCase!=null&&p.mission?.disposal?.cases[e.disposalCase];
 if(marked&&marked.medical&&!marked.read&&inInspectionRange(e))return say('act','Scan',name,'scan','Before you shoot');
 if(marked&&!marked.protected&&!(marked.medical&&!marked.read)&&dist(e.pos,flight.pos)<=gun().range)
  return say('hold',pilotHeld('KeyJ')?'Keep firing on':'Fire on',name,'fire',taskBearing(e));
 if(e.kind==='salvage'){
  if(inTractorRange(e)&&(!marked||marked.protected&&marked.read))return say('act','Tractor',name,keysWanted.includes('E')?'interact':/Shift\+B/.test(hint)?'single':'tractor','In range');
  if(engaged)return say('wait','Hold course','on autopilot','',taskArrival(e));
  return say('act','Approach',name,keysWanted.includes('E')?'interact':'goto',taskRange(e));
 }
 if(e.kind==='wreck'){
  if(e.salvaged)return null;
  if(dist(e.pos,flight.pos)<(e.recoveryLog?500:fieldRange(e)))return say('act',e.recoveryLog?'Read':'Search',name,'interact','In range');
  if(engaged)return say('wait','Hold course','on autopilot','',taskArrival(e));
  return say('act','Approach',name,'goto',taskRange(e));
 }
 if(e.kind==='rock'){
  if(e.ore===0)return null;
  return dist(e.pos,flight.pos)<=gun().range?say('hold','Fire on',name,'fire',/ ahead$/.test(taskBearing(e))?'Releases ore':taskBearing(e)):say('act','Approach',name,'goto',taskRange(e));
 }
 if(e.kind==='beacon'){
  if(flight.surveySample?.id===e.id)return say('wait','Hold position','while it scans','','Stay within '+surveyReach+' m');
  const arrived=engaged&&V.len(flight.vel)<12&&dist(e.pos,flight.pos)<2200;
  if(/^Release the recorder/.test(hint)&&inInteractionRange(e,flight.pos))return say('act','Release','the recorder','interact','In range');
  if(arrived||inInteractionRange(e,flight.pos))return say('act','Scan',name,keysWanted.includes('O')&&!keysWanted.includes('E')?'scan':'interact','In range');
  if(engaged)return say('wait','Hold course',flight.autoMode==='use'?'the scan starts in range':'to scan range','',taskArrival(e));
  return say('act','Approach',name,'goto',taskRange(e));
 }
 if(keysWanted.includes('O')&&inInspectionRange(e))return say('act','Scan',name,'scan','In range');
 const escort=['traffic','escort','racer'].includes(e.kind);
 if(escort){
  const wing=(!keysWanted.includes('F2')||keysWanted.includes('F4'))&&/F4|formation|\b(?:wing|join|cover|escort|protect|stay with)\b/i.test(hint+' '+(flight.order?.text||''))&&helmOffers('wing',e);
  if(engaged)return say('wait',wing&&dist(flight.pos,e.pos)>600?'Closing on':'Follow',name,'',displayDistance(dist(flight.pos,e.pos))+' apart');
  if(wing)return say('act','Join formation','with '+name,'wing',taskRange(e));
  if(keysWanted.includes('P')&&dist(e.pos,flight.pos)<1600)return say('act','Hail',name,'hail','In range');
 }
 if(engaged)return say('wait','Hold course','on autopilot','',taskArrival(e));
 const closed=closedPortTask(e);
 if(closed)return closed;
 const shut=concordGateRestriction(e),refused=flight.dockRefused?.id===e.id&&simTime-flight.dockRefused.at<20;
 const barred=!!shut||step()?.kind==='crossing'&&!p.mission.gateCleared||refused;
 // An order to approach first names Go To. Dock would only be refused.
 if(!barred&&!(keysWanted.includes('F2')&&!keysWanted.includes('F3')&&helmOffers('goto',e))&&helmOffers('dock',e))return say('act',['gate','hole','lane'].includes(e.kind)?'Take':'Dock at',name,'dock',taskRange(e));
 // Go To ends beside its contact. Asking for it again there does nothing.
 const beside=dist(flight.pos,e.pos),there=flight.arrived?.id===e.id&&dist(flight.arrived.pos,flight.pos)<60&&V.len(flight.vel)<12;
 // Neither key does anything here, so say what is in the way.
 if(there)return {...say('wait','Hold position','near '+name,'',orderTally()),...(barred&&(shut||refused&&flight.dockRefused.why)?{goal:shut||flight.dockRefused.why}:{})};
 if(e.kind==='waypoint'&&beside<(e.r||0)+110&&V.len(flight.vel)<12)return say('wait','Hold position','near '+name,'',orderTally());
 if(helmOffers('goto',e))return say('act',canFollowContact(e)&&beside<600?'Follow':'Go to',name,'goto',taskRange(e));
 return null;
}
function namedWingmate(text){
 const name=text.match(/\b(?:[Ff]ly with|[Ss]tay (?:with|near|within [\d.,]+ k?m of)|[Ff]ollow|[Kk]eep moving within [\d.,]+ k?m of) (?:the )?([A-Z]\w+)/)?.[1]||
  text.match(/\b[Kk]eep ([A-Z]\w+) in sight\b/)?.[1];
 return name&&world.find(e=>!e.dead&&['traffic','escort'].includes(e.kind)&&isFlightVessel(e)&&!isHostile(e)&&contactName(e).includes(name));
}
// On the wing, or on the way there.
function wingTask(e){
 const apart=dist(flight.pos,e.pos),near=apart<1500;
 return {state:'wait',action:{verb:near?'Hold formation':'Closing on',object:(near?'with ':'')+contactName(e),command:''},progress:displayDistance(apart)+' apart'};
}
function joinTask(e){
 // On the wing already. Another contact can be on the target screen meanwhile.
 if(flight.auto===e.id&&flight.autoMode==='formation')
  return wingTask(e);
 if(flight.auto===e.id||target()===e)return contactTask(e,'F4');
 return {state:'act',action:{verb:'Join formation',object:'with '+contactName(e),command:'order',press:'taskwing:'+e.id},progress:taskRange(e)};
}
// Say how many are left, and how many of them the order needs.
function hostileCount(){
 const all=world.filter(radioThreat),required=priorityFight()?all.filter(c=>c.mission&&c.kind==='enemy').length:0;
 return all.length<2?'':' · '+(required&&required<all.length?required+' of '+all.length+' required':all.length+' hostiles');
}
function priorityFight(){return registerProtectionLeg()||claimsFight(p.mission)||crossingMarkerLeg(p.mission)&&step()?.kind==='kill'}
// A ship about to break up. Open the range, whichever way the nose points.
function clearTask(e,name){
 const where=taskBearing(e),hold=(verb,command)=>({state:'hold',action:{verb,object:name,command},progress:where,contact:e.id});
 if(dist(e.pos,flight.pos)>2500)return {state:'wait',action:{verb:'Hold position',object:'clear of '+name,command:''},progress:where,contact:e.id};
 return hold('Get clear of',/ ahead$/.test(where)?'back':'ahead');
}
function steerTask(e){
 const slow=!flight.cruise&&!flight.charge&&(flight.throttle||0)<.95&&!pilotHeld('KeyW');
 return {state:slow?'hold':'wait',action:{verb:slow?'Speed up through':'Steer through',object:'the marked gate',command:slow?'ahead':''},progress:taskBearing(e)};
}
// Shared by every fight: target, track, fire.
function hostileTask(e,nearest=false){
 if(e.expeditionRole==='flag'&&margravineAbandoned(p.mission?.expeditionState))return clearTask(e,'the Margravine');
 // Passing traffic turns hostile with its company. Its name alone reads as a friend.
 const stage=gunDeckStage(e),name=stage?.name||(e.regionalSlot!=null&&!e.patrol?'hostile ':'')+contactName(e),where=taskBearing(e)+(stage?' · '+stage.left:hostileCount()),say=(state,verb,command,progress=where)=>({state,action:{verb,object:name,command},progress,contact:e.id});
 if(target()!==e)return say('act','Target',nearest||e.id!==objectiveId?'hostile':'select');
 const reach=dist(flight.pos,e.pos)<=gun().range,behind=lookingBack();
 const following=flight.auto===e.id&&(flight.autoMode==='track'||flight.autoMode==='pursuit'||!canTrackContact(e));
 if(stage&&reach&&!behind&&!gunDeckPlan(e).veil&&deckGunMounts(e).length&&
    (e.gunsInView===false||e.krellFlag&&V.dot(V.basis(e.yaw,e.pitch,e.roll)[1],V.sub(flight.pos,e.pos))<e.scale*1.2)){
  // The pilot may be inverted or directly beneath the keel. Choose
  // the lateral control that moves furthest toward the upper deck.
  const up=V.basis(e.yaw,e.pitch,e.roll)[1],right=V.dot(up,flight.direction[0]),lift=V.dot(up,flight.direction[1]);
  const command=Math.abs(right)>Math.abs(lift)?(right>0?'right':'left'):(lift<0?'lower':'lift');
  return {state:'hold',action:{verb:'Move clear of',object:'the hull',command},progress:'Clear the deck · '+stage.left,contact:e.id};
 }
 if(following||!canTrackContact(e)&&reach){
  if(behind)return {state:'act',action:{verb:'Face forward',object:'to fire',command:'forward'},progress:where,contact:e.id};
  if(!reach)return say('wait','Closing on','');
  if(e.cedarGenerator&&!cedarFeedInSight(e))return say('act','Aim at the coil on','fire',where);
  return say('hold',pilotHeld('KeyJ')?'Keep firing on':'Fire on','fire');
 }
 // Track turns the ship and lays the guns. A ship already in the sight only
 // needs the trigger.
 if(stage&&deckSightOn(e))return say('hold',pilotHeld('KeyJ')?'Keep firing on':'Fire on','fire');
 if(canTrackContact(e))return say('act','Track','goto');
 if(helmOffers('goto',e))return say('act','Close on','goto');
 // The outer wall blocks Go To. The pilot has to fly there by hand.
 return !(e.cloak>=.99)&&outerSphereActive()?say('hold','Fly to','ahead'):say('wait','Watch for','');
}
// A count in the order is the only thing that moves while the pilot waits.
function orderTally(){return /^\d+ of \d+ \D{1,34}$/.test(flight.order?.hint||'')?flight.order.hint:''}
// Orders to leave that a fight, or a detour, would lose.
function timedExit(st=step()){
 if(st?.escapeFlight||st?.kind==='escape'||st?.kind==='wagerRace')return true;
 // Hasumi covers the withdrawal. Tracking the nearest cruiser here can
 // keep the crossing off the plate for the entire passage window.
 const rescue=p.mission?.expeditionState,fleet=rescue?.veilFleet;
 if(fleet?.recalled||fleet?.rejoin)return true;
 // The last order at each end of Frostline is to leave, and it is timed. More
 // ships keep coming, so do not let them take the way out off the plate.
 if((rescue?.vigilArray||rescue?.prisonEscape)&&rescue.phase==='open'||
   rescue?.prisonReturn?.heard.includes('carrierInvitation'))return true;
 // With the generators down, the aperture is closing and the shell sends relief
 // for every ship lost. The way in, and later out, comes first.
 return !!st?.lair&&['climb','lip','throat','rise','coreExit','keel','clear','open'].includes(rescue?.phase);
}
// The nearest attacker, or the one the order needs first. Some steps are
// lost by staying to fight, so those keep their own order.
function attackerTask(st){
 if(flight.autoMode==='dock'||timedExit(st))return null;
 // The blockading cruisers hold their line for Night Ferry's guns. Once
 // beaten, they are not worth another round.
 // Nobody is asked to turn and fight a battleship that neither the order nor
 // the pilot has picked out.
 const foes=world.filter(e=>!e.dead&&radioThreat(e)&&dist(e.pos,flight.pos)<1500&&(!e.capital||e===obj()||e===target())&&!spentShip(e));
 if(!foes.length)return null;
 const current=foes.includes(target())?target():null,struck=simTime-(flight.lastHit??-Infinity)<12;
 const fighting=current&&(flight.autoMode==='track'||struck||dist(current.pos,flight.pos)<900);
 if(!fighting&&!struck&&!foes.some(e=>dist(e.pos,flight.pos)<900))return null;
 return hostileTask(current||priorityFight()&&nearestCombatTarget(foes)||nearest(foes),true);
}
function transitTask(){
 const say=(verb,object,progress='',command='')=>({state:'wait',action:{verb,object,command},progress});
 if(flight.sequence){
  const s=flight.sequence;
  return {...say('Skip',s.kind==='launch'?'the launch':'the docking','Port control has the helm','skip'),state:'idle'};
 }
 if(transit)return say('In transit',transit.lane?'on the trade lane':'','','');
 if(warp)return say('Jumping','to '+DisplayNames.text(warp.destination||warp.e?.destination||'the next system'));
 const hold=heldDockOrder();
 // A queued berth must not cover the next wave of an attack on the station.
 const besieged=step()?.kind==='stationDefense'&&defenseState()?.phase==='battle';
 if(hold?.target&&!besieged)return say('Hold course','for clearance at '+contactName(hold.target));
 if(p.mission?.expeditionState?.outerFlight?.lock)return say('Hold course','into the airlock');
 if(flight.dockingWait)return say('Hold course','until a berth is clear');
 return null;
}
// Join a live order to the reason for it where the Orders text leaves that out.
// Orders whose own wording leaves out what the pilot is doing.
const plateGoals=[
 [/^Warn the yard crew first\..*$/,'Warn the crew so the boarding car can leave'],
 [/^Take up the customs watch$/,'Fly to Ward’s customs post'],
 [/^Hold at the customs post$/,'Wait at the customs post for Ward'],
 [/^Hold the inbound heading$/,'Fly toward Eisenmark until it calls'],
 [/^Enter the lair and return through the collapsing hole$/,'Take the power cell and escape'],
 [/^Fly the unpowered ore lane · ring (\d) of 5$/,'Reach Bellwether through ore ring $1 of 5']
];
function missionGoal(text){
 // Verdant Reach builds the convoy early. The chase itself starts a step later.
 const s=p.mission.expeditionState,hunt=step()?.kind==='hunt'&&p.mission.hunt?.phase;
 if(hunt==='signal'||hunt==='trail')return 'Follow the tagged cargo ship. Do not fire on it';
 if(step()?.expedition==='kesselCapital'&&text==='Dock with the marked trade lane')return 'Take the marked lane to Eisenmark';
 const said=plateGoals.find(([order])=>order.test(text));
 if(said)return text.replace(...said);
 if(step()?.sphere&&s?.phase==='feeds')
  return (s.innerFlight?'Drop the city shield: ':'Open the sphere: ')+text[0].toLowerCase()+text.slice(1).replace(/\. N to select\.?$/,'');
 return text;
}
function missionFlightTask(){
 if(!p.mission)return null;
 const st=step(),order=flight.order||{},off=p.system!==p.mission.system;
 const task={id:'mission-'+p.mission.source+'-'+p.mission.index+'-'+p.mission.step+'-'+(p.mission.expeditionState?.phase||''),
  goal:missionGoal(taskGoalText(order.text||(off?'Reach '+p.mission.system:st?.text)))};
 return flightOrderTask(task,obj()||routeTarget(),st,order);
}
// A landing or jump in progress, then an attacker, then the mission's own
// control, then the objective contact.
function flightOrderTask(task,e,st,order){
 const passage=transitTask();
 if(passage)return {...task,...passage};
 // The raiders can wait. Leaving Alder’s radius for too long loses the convoy.
 const alder=st?.barrera&&p.mission.passage?.convoyOrders&&p.mission.passage.outside&&passageShip('lead');
 if(alder&&!isHostile(alder))return {...task,...joinTask(alder)};
 // The sight marker can project through the gallery. Keep the climb
 // order until there is a clear shot, including while Go To is active.
 if(e?.cedarGenerator&&galleryFeedHidden(archPort(),e)){
  if(order.control)return {...task,state:'act',action:offeredAction(order.control),progress:taskRange(e)};
  if(flight.auto===e.id&&flight.autoMode==='goto')
   return {...task,state:'wait',action:{verb:'Climbing above',object:'the rim',command:''},progress:'Wait for a clear shot'};
 }
 // Don't direct fire at someone offering to surrender. Their escorts
 // can keep firing even after a live capsule starts to lose oxygen.
 const custody=p.mission?.arrest;
 if(order.control&&(e?.arrestPod&&custody?.phase==='pod'||
   e?.arrestRole==='subject'&&custody?.phase==='contact'&&(custody.offered||order.control.key==='KeyP')))
  return {...task,state:'act',action:offeredAction(order.control),progress:taskRange(e)};
 // The Briar Front keeps replacing interceptors outside the Wager.
 // Keep the plotted route on the plate unless the pilot chooses a fight.
 if(!st&&p.wagerCourse&&order.control?.action?.startsWith('wagercoursehelm:')&&
    !(target()&&radioThreat(target())))
  return {...task,state:'act',action:offeredAction(order.control),progress:e?taskRange(e):''};
 // The raid cannot go on until this signal is sent, so no guard replaces it.
 if(e?.yardWatch&&order.control)return {...task,state:'act',action:offeredAction(order.control),progress:taskRange(e)};
 const said=order.text||'',hinted=order.hint||'',whole=said+' '+hinted,struck=simTime-(flight.lastHit??-Infinity)<12;
 const leaving=leavingOrder.test(said),holding=holdFireOrder.test(whole)||challengeOrder.test(said)&&!struck;
 const quiet=()=>({...task,state:'wait',action:{verb:holding?'Hold fire':'Hold position',object:'and listen',command:''},progress:'No key needed'});
 const wing=()=>!wantedKeys(hinted).some(k=>/^F[23]$/.test(k))&&(!e||!isFlightVessel(e)||isHostile(e))&&namedWingmate(whole);
 if(clearOrder.test(said)&&escapeShip('flag'))return {...task,...clearTask(escapeShip('flag'),'the Resolute')};
 if(!order.control&&evadeOrder.test(said))
  return {...task,state:'hold',action:{verb:'Keep moving',object:'to dodge fire',command:/height/.test(hinted)?'lift':'right'},progress:''};
 if(!order.control&&holding)return quiet();
 if(!order.control&&leaving){
  const lead=wing();if(lead)return {...task,...joinTask(lead)};
  if(taskFoe(e)||listenText.test(said)||listenHint.test(hinted))return quiet();
 }
 // Someone is talking. A fight starts here only when the shooting does.
 if(!order.control&&!struck&&listenText.test(said)&&!wantedKeys(hinted).length&&!wing())return quiet();
 const combat=leaving?null:taskFoe(e)&&(dist(e.pos,flight.pos)<3000||/^Concentrate fire\b/.test(said)&&sensorVisible(e)&&!(e.cloak>=.99))?hostileTask(e):(!order.control||target()&&radioThreat(target())||simTime-(flight.lastHit??-Infinity)<12)&&attackerTask(st);
 if(combat)return {...task,...combat};
 const engaged=e&&flight.auto===e.id;
 // Some orders are to listen or wait. Offer no key that would leave early.
 // An order to stay with somebody is carried out on their wing.
 // Races are flown by hand. Go To would stop the ship short of the gate.
 if(!order.control&&e&&p.mission?.trial?.phase==='lap')return {...task,...steerTask(e)};
 const wingmate=!order.control&&flight.autoMode!=='dock'&&wing();
 const listening=listenText.test(said)||!wingmate&&!travelText.test(said)&&listenHint.test(hinted);
 if(!order.control&&listening&&!wantedKeys(hinted).length)return quiet();
 // “Fly with Shear One” names a ship, while the marker shows where she is going.
 if(wingmate)return {...task,...joinTask(wingmate)};
 if(order.control)return {...task,state:'act',action:offeredAction(order.control),progress:e?taskRange(e):''};
 // A plotted route flies itself. Naming the far contact here would cancel it.
 if(flight.localCourse&&flight.auto!=null&&getE(flight.auto)&&flight.auto!==e?.id)
  return {...task,state:'wait',action:{verb:'Hold course',object:'along the plotted route',command:''},progress:taskArrival(getE(flight.auto))};
 // A fight whose ships are still under cloak. The marker is only the place.
 if((/^(?:Break|Repel) the\b/.test(said)||st?.kind==='stationDefense'&&/^Protect the station/.test(said))&&e&&!isFlightVessel(e)&&!taskFoe(e)&&!flight.auto&&dist(e.pos,flight.pos)<2500||!e&&/^(?:Keep|Protect|Defend|Cover|Repel|Break)\b/.test(said))
  return {...task,state:'wait',action:{verb:'Watch for',object:'the attackers',command:''},progress:'No target on the sensors'};
 const contact=e&&contactTask(e,order.hint||'');
 if(contact)return {...task,...contact};
 if(flight.auto!=null&&getE(flight.auto))return {...task,state:'wait',action:{verb:'Hold course',object:'on autopilot',command:''},progress:taskArrival(getE(flight.auto))};
 if(order.control)return {...task,state:'act',action:offeredAction(order.control),progress:e?taskRange(e):''};
 // A scene is playing out around the ship. Say what to watch.
 if(e)return {...task,state:'wait',action:{verb:'Hold position',object:'near '+contactName(e),command:''},progress:taskBearing(e)};
 if(/^Listen\b/.test(hinted)||/\b(?:Wait|Stand by) for\b/.test(whole))return quiet();
 // Nothing on the sensors answers the order. The census test rejects this.
 // The map helps only when the job is in another system. Here a marker is on its way.
 if(p.system===p.mission?.system)return {...task,unresolved:true,state:'wait',action:{verb:'Stand by',object:'for the marker',command:''},progress:''};
 return {...task,unresolved:true,state:'act',action:{verb:'Open the nav map',object:'to find the objective',command:'map'},progress:''};
}
// No mission. Offer the next useful step, quietly: the lamp stays dark until the
// pilot has chosen somewhere to go or something needs an answer.
function freeFlightTask(){
 if(p.mission)return null;
 const order=flight.order||{},gate=routeTarget(),home=invitedPort(),selected=target(),pilotAway=flight.localCourse&&getE(flight.localCourse.destination);
 const planned=order.control||gate||pilotAway||home;
 const goal=planned&&order.text&&order.text!=='Independent flight'?taskGoalText(order.text):earningGoal()||'Free flight';
 // The sum moves with every round fired. It is still the same task.
 const task={id:'free-'+(p.system)+'-'+goal.replace(/^Earn [\d,]+ cr/,'Earn'),goal};
 if(planned){
  const guided=flightOrderTask(task,gate||pilotAway||home,null,order);
  if(guided)return guided;
 }
 const passage=transitTask()||attackerTask(null);
 if(passage)return {...task,...passage};
 const loose=world.find(areaTractorCargo);
 if(loose)return {...task,state:'idle',action:{verb:'Tractor',object:'the loose cargo nearby',command:'tractor'},progress:'In range'};
 const next=selected&&contactTask(selected);
 if(next)return {...task,...next,state:next.state==='act'?'idle':next.state};
 return {...task,state:'idle',action:{verb:'Open Contacts',command:'contacts'},progress:'Choose a port'};
}
taskSources.push(missionFlightTask,freeFlightTask);
// The plate marks a contact by name, so a pilot need not cycle through the rest.
function markTaskContact(id,wing){
 const e=getE(id);if(mode!=='flight'||!e||e.dead||!sensorVisible(e))return;
 focusId=e.id;
 if(wing&&helmOffers('wing',e))pilotCommand('wing');else notify(contactName(e));
}
