'use strict';
const U=Universe, homeSys='New York', $=s=>document.querySelector(s), ui=$('#ui'), backdrop=$('#backdrop');
let systems=U.systems.slice(),imported=null,renderer=null,mode='home',page='',fromPage='',p=null,world=[],bolts=[],debris=[],worldClock=0,simTime=0,entityId=0,stageTime=0,spawnClock=0,saveTime=0,ringTime=0;
let flight,focusId=null,objectiveId=null,routeEnd=null,radio=null,cinema=null,sceneDone=null,sceneTimer=0,lastSources=[],mapChoice=null,navChoice=null,menuParent='home',lastPortTab='concourse',pauseFrom='flight',shake=0,flash=0,flashHull=false,warp=null;
const keys=new Set(),stick={x:0,y:0,strafe:0,lift:0,throttle:0,active:false,fire:false,boost:false},mouse={x:0,y:0,fire:false,firePressed:false,inside:false,steer:false}, prefsKey='sirius.prefs.3',slotKey=s=>'sirius.pilot.3.'+s;
function readStore(key,def){try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}}
const prefs=Object.assign({volume:.6,music:true,voice:true,voiceFallback:false,quality:1,assist:true,invert:false,sens:1,difficulty:'Pilot',pilotView:'cockpit'},readStore(prefsKey,{}));
// Earlier builds wrote cockpit:false on startup even when the pilot never
// chose a camera. F5 now records an explicit view, separately from that default.
delete prefs.cockpit;
if(prefs.pilotView!=='chase')prefs.pilotView='cockpit';
function cfg(){try{localStorage.setItem(prefsKey,JSON.stringify(prefs))}catch{} AudioDeck.setVolume(prefs.volume);AudioDeck.setMusic(prefs.music);AudioDeck.setVoice(prefs.voice);AudioDeck.setVoiceFallback(prefs.voiceFallback)}
function sound(name,detail){AudioDeck.cue(name,detail?.pan,detail)}
function soundAt(name,pos,detail={}){
 const offset=V.sub(pos,flight.pos),distance=V.len(offset);
 sound(name,{...detail,external:true,distance,pan:V.dot(flight.direction[0],V.mul(offset,1/Math.max(1,distance)))});
}
function weaponSound(g){return g.kind==='plasma'?'plasma':g.kind==='pulse'?'pulse':g.beam?'beam':['particle','photon','nomad','tachyon'].includes(g.kind)?'particle':'laser'}
const num=n=>Math.round(n).toLocaleString('en-US'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normAngle=a=>Math.atan2(Math.sin(a),Math.cos(a)),dist=(a,b)=>V.len(V.sub(a,b)),allStory=()=>p?.slot==='classic'?ClassicStory:Story;
const systemByName=n=>systems.find(s=>s.name===n),sys=()=>systemByName(p?.system)||systems[0],ship=()=>U.ships[p?.ship||0],gun=()=>U.guns[p?.gun||0];
const maxHull=()=>ship().hull*(1+.22*p.up.armor),maxShield=()=>{const spec=hardwareSpec('shield');return shieldCaseOffline(spec)?0:shieldStrength(spec)},holdSize=()=>ship().cargo+6*p.up.hold,load=()=>Object.values(p.cargo).reduce((a,b)=>a+b,0)+(p.mission?.border?.aboard?1:0)+(p.mission?.fieldSurvey?.recorder?1:0)+recoveryLoad()+courierLoad()+(p.mission?.strike?.book?1:0)+(p.mission?.warrant?.aboard?1:0);
const getE=id=>world.find(e=>e.id===id&&!e.dead&&!e.docked),target=()=>getE(focusId),obj=()=>getE(objectiveId),nearest=(arr,from=flight.pos)=>arr.slice().sort((a,b)=>dist(a.pos,from)-dist(b.pos,from))[0];
// Literal text names physical keys and is printed as it stands.
function notify(text,time=2600,literal=false){if(flight?.view==='cockpit'||flight&&ui.orderPlate)flight.deckNotice={text:DisplayNames.text(text),literal,until:Date.now()+time};let e=$('#toast');e.textContent=literal?text:flightHint(DisplayNames.text(text));e.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>e.classList.remove('show'),time)}
function updateRadio(dt){
 updateMorningChannel(dt);
 updateTerminalClosing(dt);
 // A caption stays up for its own recording. A later warning with no caption
 // must not bring back one that has already closed.
 if(radio)radio.time=Math.max(radio.time>0&&AudioDeck.isSpeaking()?.25:0,radio.time-dt);
 updateMissileCall();
 if(radio){
  // Record the last syllable before an environmental advisory can take
  // the empty channel on this same flight tick.
  if(radio.patrolReturn!=null)finishPatrolReturn();
  playWardReply();
  if(radio.relayReply&&!AudioDeck.isSpeaking()){
   const next=radio.relayReply;
   delete radio.relayReply;
   if(publicRelayLeg(p.mission)&&step()===next)say(next.radio);
  }
  if(radio.orderBook)finishFlightOrder(radio.orderBook);
  if(radio.homeward&&radio.time<=0)finishHomewardCall();
 }
 if(p?.mission?.passage?.landingRadio)updatePassageRadio(p.mission.passage,dt);
 updateReasonCaption(dt);
}
function say(line,speaker='Flight control',priority=0,recording=null,performer=null){
 if(!line||(radio?.priority||0)>priority&&radio.time>0)return;
 const split=line.indexOf(' — ');
 if(split>=0){speaker=line.slice(0,split);line=line.slice(split+3)}
 if(radio?.terminalClosing)delete radio.terminalClosing.recording;
 const voice=performer||speaker;
 if(priority>=1)recordTransmission(line,voice);
 const queued=radio?.wardQueue;
 radio={speaker,line,priority,time:Math.max(8.3,line.length*.06+1.5)};
 // A warning can preempt the voice channel without dropping the next
 // pilot instruction. playWardReply still verifies the current chapter.
 if(queued)radio.wardQueue=queued;
 const offset=recording&&Number.isFinite(recording.time)&&recording.voice===VoiceBank.key(line,voice)?Math.max(0,recording.time):0;
 AudioDeck.speak(line,voice,offset);
}
function newPilot(slot){return {slot,dispatchRevision:1,gammaOrbitSurvey:1,hullRegistry:Date.now(),tidehavenSurvey:1,forgeSurvey:1,eisenmarkSurvey:1,veilSurvey:1,retreatSurvey:1,silentArchSurvey:1,brassSpireSurvey:1,heartwaterSurvey:1,hoshinSurvey:1,azureSurvey:1,verdantSurvey:1,hollowSurvey:1,cedarSurvey:1,greyhavenHorizon:1,frontierHorizons:1,hearthHorizon:1,outerHorizonSurvey:1,riftSurvey:1,scholarsReachSurvey:1,scholarsHorizon:1,goldenHorizon:1,...(slot==='free'?{planetRingSurvey:1,zone21Survey:1,greyhavenSurvey:1,wayfarerSurvey:1,foundryReturnSurvey:1,copperSurvey:1,borderSurvey:1}:{}),slateSurvey:1,juniperGrid:1,redMesaSurvey:1,...(slot==='classic'?{storyWork:{chapter:0,target:null},arrivalStandings:1}:{}),ship:0,gun:0,secondary:0,gunOwned:[0],launcherOwned:[0],shipyardFittings:true,hardware:{thruster:'yard'},hardwareOwned:{thruster:['yard']},credits:slot==='free'?6500:2300,cargo:{},up:{armor:0,shield:0,drive:0,reactor:0,hold:0},system:homeSys,port:null,chapter:0,mission:null,visited:[homeSys],rep:{},kills:0,contracts:0,missiles:12,mines:6,cm:8,bots:5,bats:5,hull:100,shield:90,loc:null,route:null,log:[],last:Date.now()}}
function newFlight(){return {freshStart:true,pos:[0,0,0],vel:[0,0,0],yaw:0,pitch:0,roll:0,throttle:.5,speed:0,energy:100,thruster:100,boost:false,cruise:false,charge:0,engineKill:false,mouseFlight:false,auto:null,aimTime:0,fireCD:0,missileCD:0,lastHit:-20,view:prefs.pilotView,direction:V.basis(),cam:null}}
function save(){if(!p||mode==='dead')return;snapshotRegisterCrossing();rememberClaimsFight();rememberPost();rememberFennFlight();rememberFlightOrderRecording();rememberBellRecording();rememberTerminalVoice();rememberPlanetRingPort();saveDeployedMines();saveRift41Minefields();if(p.gikkaFieldSurvey)saveGikkaDrift();if(p.ironmereCarbonSurvey)saveIronmereIce();saveTexasLaneFlight();savePoliceWatch();saveCompanyPlatforms();saveRegionalLookouts();saveRiftTraffic();if(p.havenOpening&&mode==='cine'&&cinema?.chapter?.haven)p.havenOpening.at=havenElapsed();if(p.hearthArrival&&mode==='cine'&&cinema?.chapter?.hearthArrival)p.hearthArrival.at=hearthArrivalElapsed();const arrival=greyhavenApproach();if(arrival)saveIceHelm(arrival);saveFrontierPatrol();saveLooseSalvage();saveSiltPatrol();saveShelfTraffic();saveWalkerPackets();saveClaimTraffic();saveSaffronPatrols();saveAsterTrade();saveCopperfieldCourse();recordPilotInventory();holdPatrolFormation();saveCustodyDeck();rememberCopperRide();saveFoundryFlight();savePatrol();rememberDepotRally();saveAshbyWing();rememberCourierFormation();rememberCourierPacket();rememberSurveyRecorder();snapshotStrike();rememberBoardEscort();rememberRecovery();snapshotBounty();rememberWarrant();rememberDisposal();rememberArrest();rememberBorder();snapshotHunt();rememberWatchReceiver();snapshotCustoms();snapshotCustody();rememberHomebound();saveWitness();saveWitnessDeparture();savePassage();rememberReturnShips();saveDefense();rememberRepairShips();snapshotEscape();snapshotOutlaws();snapshotExpedition();saveYardPassage();snapshotBell();saveWagerMotion();pilotRank();p.last=Date.now();p.route=routeEnd;p.loc=p.port?null:{pos:flight.pos.slice(),yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll,controlBank:flight.controlBank||0,energy:flight.energy,...savedMineRack(),...savedMiningDrift(),...savedManualDrive(),...savedRaiderClock(),...savedReliefContact(),...savedChartHelm(),...savedFittingSight(),...savedNewgateOrder(),...savedFlightDock(),...savedHoleDoorStates(),...savedBuiltGateDoors(),...savedBuiltGateGuns(),...savedCompanyFighterRounds(),...savedCommandDefense(),...(flight.zoneExposure?{zoneExposure:flight.zoneExposure}:{}),...savedSolarPassage()};if(p.loc&&flight.holeArrivalRest&&flight.throttle===0&&flight.speed===0)p.loc.holeArrivalRest=true;if(p.loc&&chartedAster()){const alerts=world.filter(e=>e.stationGuns&&e.aggressed).map(e=>e.name);if(alerts.length)p.loc.alertPorts=alerts}try{localStorage.setItem(slotKey(p.slot),JSON.stringify(p))}catch{if(!save.warned){save.warned=true;notify('Browser storage is unavailable. Use Export pilot in the pause menu.')}}}
function log(t){p.log.unshift(t);p.log=p.log.slice(0,50)}
function add(kind,name,pos,extra={}){let o=Object.assign({id:++entityId,kind,name,pos,vel:[0,0,0],yaw:0,pitch:0,roll:0,scale:1,r:5},extra);
 if(kind==='mine'&&o.owner==='npc'&&o.mineSpec?.cartridge&&o.damageOwner==null&&o.ownerId!=null)o.damageOwner=combatAttackerId(getE(o.ownerId));
 if(o.mission&&o.pilotLevel==null){const grade=campaignPilotLevel(o);if(grade!=null)o.pilotLevel=grade}
 if(['enemy','escort','traffic','racer'].includes(kind)&&!o.mission)o.hullBirth??=hash(JSON.stringify([p.system,name,pos,o.id]));
 if(kind==='rock')o.geologySeed??=hash(JSON.stringify([p.system,name,pos,extra.model??0]));
 world.push(o);return o}
function systemPath(a,b,allows=null){if(a===b)return [a];let prev=new Map([[a,null]]),queue=[a];for(let i=0;i<queue.length;i++){let cur=queue[i];for(let n of systemByName(cur)?.links||[]){if(prev.has(n)||!systemByName(n)||allows&&!allows(cur,n))continue;prev.set(n,cur);if(n===b){let path=[b];while(prev.get(path[0])!==null)path.unshift(prev.get(path[0]));return path}queue.push(n)}}return []}
function placeTwinWorlds(restore,arrival){
 if(p.system!=='Unknown Gamma')return;
 if(p.twinWorldSurvey==null&&restore&&p.loc&&!p.port)p.twinWorldSurvey=false;
 if(p.twinWorldSurvey===false&&!arrival&&!p.port)return;
 p.twinWorldSurvey=true;
 // EW06's two inhabited worlds and their actual orbital docking fixes.
 const ports=[
  ['Primus',[-11286,0,9603],[-9076,0,10497],'desert',42000],
  ['Gammu',[20162,0,13301],[17796,0,13150],'ice',56000]
 ];
 for(const [name,referenceCentre,landingRing,texture,radius] of ports){
  // Grow inward from the old sub-ring surface. The approaches, flight times
  // and clearance between the hull and the ground retain their surveyed scale.
  const normal=V.unit(V.sub(landingRing,referenceCentre));
  const pos=V.sub(referenceCentre,V.mul(normal,radius-2000));
  const body=world.find(e=>e.kind==='planet'&&e.name===name);
  if(body)Object.assign(body,{pos,landingRing,texture,scale:radius,r:radius});
 }
 const hole=world.find(e=>e.destination==='Omicron Gamma');
 if(hole)hole.pos=[3882,0,19991];
 const depot=world.find(e=>e.name==='Gammu Orbital');
 if(depot)depot.pos=[16900,2610,13100];
}
// Orbital traffic uses the surveyed ring and its chart datum. The visible
// surface and collision sphere extend below the traffic plane.
function placeChartedPlanet(body,radius,tilt,roll){
 const frame=berthFrame(body);
 body.orbitalChart={origin:body.pos.slice(),axis:frame.axis.slice(),mouthRadius:frame.mouthRadius,body:body.r};
 body.landingRing=frame.mouth;
 body.pos=V.add(body.orbitalChart.origin,[0,-radius-1800,0]);
 body.r=body.scale=radius;body.polarBasis=V.basis(0,tilt,roll);
}
function sightLandingHorizon(home){
 // Aim the inbound path just below the limb of the enlarged world. Keep
 // the surveyed ring and the original chart datum for mission triggers.
 const chart=home.orbitalChart,down=V.sub(home.pos,home.landingRing);
 // Intersect the globe with the vertical plane containing the inbound
 // axis. The surface can be offset sideways to clear a nearby primary.
 const along=-V.dot(down,chart.axis),across=V.dot(down,V.cross(chart.axis,[0,1,0]));
 const section=Math.sqrt(home.r*home.r-across*across);
 const horizon=Math.acos(section/Math.hypot(along,down[1]))-Math.atan2(along,-down[1]);
 const pitch=horizon+.095;
 chart.axis=V.add(V.mul(chart.axis,Math.cos(pitch)),[0,Math.sin(pitch),0]);
 chart.berthOrigin=V.sub(home.landingRing,V.mul(chart.axis,chart.mouthRadius));
}
const frontierHorizons={
 'Omega-7':[34000,.67,-.38],'Omega-11':[29000,1.16,.24],'Omega-41':[52000,-.64,.18],
 'Sigma-17':[47000,.94,-.12],'Sigma-19':[65000,-.48,.72],'Tau-37':[38000,.61,.36],
 'Omicron Theta':[56000,-.89,-.19]
};
function placeFrontierHorizon(restore,arrival){
 if(chartedRift41()||chartedVeil19Clouds())return;
 if(p.system==='Omicron Alpha'&&p.dawnBurialChart){
  if(!p.copperHorizon&&(p.mission||restore&&p.loc&&!p.port&&!arrival))return;
  const body=laneRoutePort('Malta');if(!body)return;
  p.copperHorizon=1;placeChartedPlanet(body,51000,-.57,.33);
  // The surveyed ring remains in low orbit. Grow the globe west of the
  // flight plane so its sunward face clears the primary and the sleeper.
  if(p.dawnWorldSurvey)body.pos=[-17650,-56400,16400];
  return;
 }
 const profile=frontierHorizons[p.system];if(!profile)return;
 if(!p.frontierHorizons&&(p.mission||restore&&p.loc&&!p.port&&!arrival))return;
 p.frontierHorizons=1;
 placeChartedPlanet(world.find(e=>e.kind==='planet'),...profile);
}
const ordinaryPrimaryOrbit={kind:'planet',pos:[1270,-850,3650],r:1140};
function outerHorizonSphere(body,system=p.system){
 const r=42000,ring=berthFrame(body);
 // Crete's enlarged globe sits beneath the original orbital traffic plane.
 // The 80 m ring in existing surveys and the larger 300 m-clearance twin port share the same published mouth.
 if(system==='Omicron Gamma'&&p.gammaOrbitSurvey)return {r,pos:V.sub(ring.mouth,[0,r+(p.planetRingSurvey?300:80),0])};
 return {r,pos:V.sub(body.pos,V.mul(ring.axis,r-body.r))};
}
function placeOuterHorizon(restore,arrival){
 const name=p.system==='Omicron Gamma'?'Crete':p.system==='Unknown Alpha'?'Survey 01':null;
 if(!name)return;
 // An older pilot can finish a flight or an accepted job in its original geometry.
 if(!p.outerHorizonSurvey&&(p.mission||restore&&p.loc&&!p.port&&!arrival))return;
 p.outerHorizonSurvey=1;
 const worldBody=laneRoutePort(name),globe=outerHorizonSphere(worldBody),ring=berthFrame(worldBody);
 if(p.system==='Omicron Gamma'&&p.gammaOrbitSurvey){
  worldBody.orbitalChart={origin:ring.origin.slice(),axis:ring.axis.slice(),mouthRadius:ring.mouthRadius,body:worldBody.r};
 }
 worldBody.planetRing=!!(p.system==='Omicron Gamma'&&p.gammaOrbitSurvey&&p.planetRingSurvey);
 worldBody.landingRing=ring.mouth;
 worldBody.pos=globe.pos;worldBody.r=worldBody.scale=globe.r;
 if(worldBody.planetRing)fitPlanetRingBattery(worldBody);
}
function spawnLocal(restore=false,arrival=null){
 // Keep a saved pilot and its freight traffic on the original approach
 // until the next visit. The new carbon terminal has a longer berth.
 if(p.system==='Tau-29'&&p.hollowSurvey&&(!restore||arrival)&&surveyPilotEligible()&&!p.mission)p.hollowSurvey=2;
 if(p.asterReceipt&&p.asterReceipt.system!==p.system)delete p.asterReceipt;
 if(surveyPilotEligible()&&(!restore||p.port||arrival))p.zone21Survey=1;
 if(p.system==='Alaska'&&surveyPilotEligible()&&(!restore||p.port||arrival))p.prisonSurvey=1;
 world=[];bolts=[];beamShots=[];debris=[];eventsFX=[];hullBreaks=[];focusId=objectiveId=null;flight=newFlight();if(!arrival&&!(restore&&p.loc?.pos))flight.freshStart='unplaced';let s=sys(),rand=seeded(s.name);transit=null;jumpArrival=null;resetRegion();
 if(s.name==='Hamburg'&&!p.tidehavenSurvey&&(arrival||!p.mission&&(p.port||!restore&&!p.loc)))p.tidehavenSurvey=1;
 if(s.name==='Frankfurt'&&!p.forgeSurvey&&(arrival||!p.mission&&(p.port||!restore&&!p.loc)))p.forgeSurvey=1;
 if(s.name==='New Berlin'&&!p.eisenmarkSurvey&&(arrival||!p.mission&&(p.port||!restore&&!p.loc)))p.eisenmarkSurvey=1;
 if(s.name==='Sigma-13'&&!p.veilSurvey&&!p.mission&&p.port!==s.planet&&(arrival||p.port||!restore&&!p.loc))p.veilSurvey=1;
 if(s.name==='Sigma-13'&&p.veilSurvey&&independentExtractionPilot()&&(arrival||p.port||!restore&&!p.loc))p.veil13FreightSurvey=1;
 const typeFor=i=>['terran','gas','ice','volcanic','desert'][(i+hash(s.name)%5)%5];
 const ports=[...(s.ports?.length?s.ports:[{name:s.planet,type:'planet'},{name:s.base,type:'station'}]),...campaignPortRecords()].filter(o=>o.name);
 const primary=ports.find(o=>o.name===s.planet||o.type==='planet'||o.kind==='planet'),hub=ports.find(o=>o.name===s.base&&(o.type||o.kind)!=='planet')||ports.find(o=>(o.type||o.kind)!=='planet');
 const deck=hub||{name:s.base||s.name+' Anchorage',type:'station'};add('station',deck.name,[-174,50,620],{scale:35,r:89,model:hash(deck.name)%3,owner:deck.owner});
 let planetName=primary?.name||s.planet||s.name+' I';add('planet',planetName,ordinaryPrimaryOrbit.pos.slice(),{r:ordinaryPrimaryOrbit.r,scale:ordinaryPrimaryOrbit.r,owner:primary?.owner,texture:s.name==='New York'?'terran':typeFor(0),spin:rand()*6});
 const remaining=ports.filter(o=>o.name!==deck.name&&o.name!==planetName);
 for(let [i,o] of remaining.entries()){let theta=i*2.399+rand()*.3+.8,R=2050+i*165,planet=(o.type||o.kind)==='planet',q=[Math.sin(theta)*R,(rand()-.5)*(planet?950:470),Math.cos(theta)*R];const grid=String(o.sector||'').match(/^([A-H])([1-8])$/);if(grid){q=[(grid[1].charCodeAt(0)-68.5)*630+rand()*140-70,q[1],(4.5-Number(grid[2]))*630+rand()*140-70];if(V.len(q)<350)q[2]+=420}if(Array.isArray(o.pos)&&o.pos.length===3&&V.len(o.pos)>10){const f=V.unit(o.pos);q=V.mul(f,R)}add(planet?'planet':'station',o.name,q,{r:planet?180+i*9:o.carrier?65:46,scale:planet?180+i*9:18,model:o.carrier?37:i%3,carrier:!!o.carrier,owner:o.owner,texture:typeFor(i+1),spin:rand()*6})}
 const holeSurvey=jumpHoleSurveyOpen(restore,arrival),unplacedHoles=[];
 const gateSurvey=openBuiltGateChart(restore,arrival),gateCandidates=[];
 for(const [i,name] of s.links.entries()){
  const holes=jumpHoleCharts[s.name]?.filter(row=>row.destination===name)||[];
  let holeNumber=0;
  const key=[s.name,name].sort().join('|'),link=PassageDetails[key],angle=2*Math.PI*i/s.links.length+.33;
  for(const [j,port] of link.portals.entries()){
   const t=angle+j*.21,R=j?1910:2500,twin=link.portals.filter(q=>q.kind===port.kind).length>1;
   const suffix=twin?' '+String.fromCharCode(65+j):'';
   // The inbound Meridian gate sits outside the Red Mesa station district.
   let distance=R;
   if(port.kind==='gate'&&s.name==='Colorado'&&name==='New York')distance=64000;
   if(port.kind==='gate'&&s.name==='New York'&&name==='Colorado')distance=46000;
   const surveyPos=surveyPositions[s.name+'|'+name];
   const holeChart=port.kind==='hole'?holes[holeNumber++]:null;
   const e=add(port.kind,name+' jump '+port.kind+suffix,surveyPos||[Math.sin(t)*distance,140*Math.sin(t*1.7)+j*96,Math.cos(t)*distance],
    {destination:name,r:55,scale:25,yaw:holeSurvey&&holeChart?holeChart.yawDegrees*Math.PI/180:t,passage:link.physical,portalIndex:j,controlled:port.restricted});
   if(gateSurvey&&e.kind==='gate')gateCandidates.push([e,surveyPos?null:e.pos]);
   if(holeChart){e.holeChart=holeChart;if(holeSurvey&&!surveyPos)unplacedHoles.push([e,e.pos])}
  }
 }
 if(s.name==='Tohoku'){const arch=world.find(e=>/arch/i.test(e.name));if(arch){arch.special='arch';arch.scale=76;arch.r=132}}
 if(s.name==='Omicron Major'){const central=world.find(e=>e.kind==='planet');central.texture='dyson';central.spin=.6}
 if(['Liberty','Bretonia','Kusari','Rheinland'].includes(s.house)){const laneA=add('lane','Trade lane · outbound',[270,19,610],{r:42,scale:16,yaw:.6}),laneB=add('lane','Trade lane · inbound',[1490,30,1940],{r:42,scale:16,yaw:.6});laneA.mate=laneB.id;laneB.mate=laneA.id;}
 for(let i=0;i<43;i++){const a=rand()*Math.PI*2;let rad=450+rand()*2300,r=7+rand()*28;add('rock','Asteroid '+(i+1),[Math.sin(a)*rad,(rand()-.48)*600,Math.cos(a)*rad],{r,scale:r,model:i%12,yaw:rand()*6,spin:rand()*.12,ore:1+(i%3)})}
 for(let i=0;i<5;i++){let a=rand()*6.28;const e=add('traffic',['Police patrol','Independent merchant','Freight convoy','Courier flight','Trade escort'][i],[Math.sin(a)*(350+i*190),(rand()-.5)*140,200+Math.cos(a)*660],{r:i===2?13:6,scale:i===2?4.6:2.7,model:[5,1,7,8,6][i],yaw:a+1.2,t0:a,pace:18+i*2});e.home=e.pos.slice()}
 // Keep solid bodies disjoint: small ports must not spawn inside a planet.
 const works=p.reachWorks&&s.name==='Colorado'&&watchPort();
 if(works){works.model=4;works.scale=76;works.r=210}
 // Named fleet berths use the same capital hull in flight, at the dock and in
 // the pilot's notebook. Some early charts list only the port's station type.
 for(const e of world){
  if(e.kind!=='station'||!e.name.startsWith('Battleship '))continue;
  e.carrier=true;e.model=e.name==='Battleship Night Ferry'?37:36;
  e.scale=51+(hash(e.name)%17);e.r=e.scale*2.28;
  e.fleetBerth=!['Battleship Wager','Battleship Platte','Battleship Broadland','Battleship Night Ferry'].includes(e.name);
 }
 const solids=[];
 for(const e of world.filter(e=>['planet','station','rock'].includes(e.kind))){
  // Leave the two through-freight galleries and their turning circles clear.
  let tries=0;
  while(solids.some(other=>{
   const apron=e.kind==='rock'&&(other.name==='Deshima Station'||other.name==='Pueblo Station');
   return dist(e.pos,other.pos)<e.r+other.r+(apron?310:35);
  })&&tries++<40){
   const theta=tries*.73+(hash(e.name)%6283)/1000;
   e.pos=[Math.sin(theta)*(2200+tries*160),e.pos[1],Math.cos(theta)*(2200+tries*160)];
  }
  solids.push(e);
 }
 // The Navy prisoner handoff takes place aboard the moored dreadnought.
 const battleship=world.find(e=>e.name==='Battleship Platte');
 if(battleship){battleship.carrier=true;battleship.model=36;battleship.scale=74;battleship.r=162;battleship.pos=V.mul(V.unit(battleship.pos),34500)}
 placeNaritaDepot(restore,arrival);placeTwinWorlds(restore,arrival);placeOuterHorizon(restore,arrival);placeDawnGraveyard(restore,arrival);placeDawnWorlds(restore,arrival);placeAlborada();placeOuterWrecks(restore,arrival);if(p.system==='Tau-29')placeDrift29Extractors(restore,arrival);if(p.system==='Tau-31')placeDrift31Extractors(restore,arrival);if(p.system==='Leeds'){openGreyhavenSky(restore,arrival);placeGreyhavenExtractors(restore,arrival)}if(p.system==='Manchester')placeIronmereExtractors(restore,arrival);visitFrontier(restore,arrival);restoreSiltPatrol(restore,arrival);restoreShelfTraffic(restore,arrival);restoreWalkerPackets(restore,arrival);restoreClaimTraffic(restore,arrival);restoreSaffronPatrols(restore,arrival);spawnWrecks();
 placeHighfellWorks(restore,arrival);
 placeAshenwaldExtractors(restore,arrival);
 if(s.name==='New York'){
  placeSternReckoning(restore,arrival);placeSableWatch(restore,arrival);
  const academy=laneRoutePort('West Point Military Academy'),sunwardGate=laneRoutePort('gate:California');
  if(academy)academy.pos=[-13200,620,-18500];
  if(sunwardGate)sunwardGate.pos=[-20500,460,-23100];
  const relaySite=p.cressetSurvey?slateSurveyPoint(-16419,0,75074):[-37200,250,-36900];
  add('wreck','Cresset Relay',relaySite,{cressetRelay:true,supplyArm:true,entry:'New York/Cresset Relay',salvaged:!!p.discovered['New York/Cresset Relay'],loot:'Scrap Metal',amount:4,r:55,scale:17});
  if(p.slot==='classic'&&p.chapter>=3&&!p.beckfordDestroyed)add('station','Beckford Research Station',beckfordSite(),{beckford:true,collectorBerth:!!p.cressetSurvey,r:83,scale:32,model:2});
 }
 placeJuniperPorts();placeWayfarerPorts();placeHearthOrbit();placeRedMesaGate();placeBeckfordWreck();expeditionSector();wagerSector();bellSector();krellSector();yardSector();archSector();kesselSector();placeTexasLanes(restore,arrival);placeFerryAnchorage();rescueSector();populateSilvertonField();setupPassage();placeCopperRoad();placeGreyhavenPorts();placeGenericJumpHoles(unplacedHoles);placeBuiltGates(gateCandidates);placeFrontierBatteries();setupAuthoredLanes(restore,arrival);if(restore)restoreTexasRings();restoreRellTurret();restoreWaypoints();regionalTraffic();restoreMineWatch();placeLanternBatteries();restoreWitnessDeparture();spawnArtifacts();placeGammaStars(restore,arrival);placeTexasWorlds(restore,arrival);setupEnvironment();restoreIsarWreck();restoreFoundryWrecks();setupLairSector();evacuationSector();sphereSector();for(const record of p.strikeSites||[])if(record.system===p.system)restoreStrikeSite(record);
 if(p.hearthPost)restorePost();
 if(restore&&!arrival&&(p.planetRingVisit||p.planetRingVisits))restorePlanetRingPort();
 placeHearthHorizon(restore,arrival);placeGreyhavenHorizon(restore,arrival);placeGreyhavenSky();placeScholarsHorizon(restore,arrival);placeScholarSky(restore,arrival);placeGoldenHorizon(restore,arrival);placeFrontierHorizon(restore,arrival);
 placeRiftTraffic(restore,arrival);
 for(const [hole] of unplacedHoles){
  const discovery=p.localDiscoveries?.[locationKey(hole)];
  if(discovery)discovery.position=hole.pos.slice();
 }
 if(restore&&p.loc?.pos?.every(Number.isFinite)){flight.pos=p.loc.pos.slice();flight.yaw=p.loc.yaw||0;flight.pitch=p.loc.pitch||0;flight.roll=p.loc.roll||0;flight.controlBank=p.loc.controlBank||0;restoreManualDrive(p.loc.manualDrive);if(chartedNewgate())populateRiftMineCells();if(p.loc.holeArrivalRest){flight.holeArrivalRest=true;flight.throttle=0}if(Number.isFinite(p.loc.energy))flight.energy=clamp(p.loc.energy,0,100);if(p.loc.mineFeed)flight.mineFeed=p.loc.mineFeed;if(p.loc.mineReload>0)flight.mineReady=simTime+p.loc.mineReload}
 if(s.name==='Omega-3'&&p.riftSurvey){
  // Pilots without a saved position used to spawn at the centre of this system.
  const hasPosition=restore&&p.loc?.pos?.every(Number.isFinite);
  if(!hasPosition||!p.riftStellarSurvey&&dist(flight.pos,riftSun.pos)<=riftSun.lethalRadius)
   flight.pos=V.add(laneRoutePort('Rugen Station').pos,[0,115,350]);
  p.riftStellarSurvey=1;
 }
 if(chartedFurnace()&&!arrival&&!(restore&&p.loc?.pos?.every(Number.isFinite))){
  const frame=berthFrame(laneRoutePort(p.port||'Solarius Station')||laneRoutePort('Solarius Station'));
  flight.pos=V.add(frame.exit,V.mul(frame.axis,270));
 }
 if(chartedDawnWorlds()&&!arrival&&!(restore&&p.loc?.pos?.every(Number.isFinite))){
  const frame=berthFrame(p.port&&laneRoutePort(p.port)||laneRoutePort('Alborada Anchorage'));flight.pos=V.add(frame.exit,V.mul(frame.axis,270));
 }
 if(chartedPrison()&&!arrival&&!(restore&&p.loc?.pos?.every(Number.isFinite)))flight.pos=V.add(laneRoutePort('Juneau Shipyard').pos,[0,125,350]);
 if(surveyedSilentArch()&&!arrival&&!(restore&&p.loc?.pos?.every(Number.isFinite)))flight.pos=V.add(archSites().refuge,[0,90,310]);
 if(chartedTidehaven()&&!arrival&&!(restore&&p.loc?.pos?.every(Number.isFinite))){
  const port=p.port&&laneRoutePort(p.port)||laneRoutePort('Hamburg'),frame=berthFrame(port);
  if(!p.port&&expeditionLeg()==='kesselFerry'){
   flight.pos=[70390,100,-28142];flight.yaw=tidehavenEntry.yaw;flight.pitch=tidehavenEntry.pitch;
  }else flight.pos=V.add(frame.exit,V.mul(frame.axis,280));
 }
 if(chartedForge()&&!arrival&&!(restore&&p.loc?.pos?.every(Number.isFinite))){
  const frame=berthFrame(laneRoutePort('Holstein'));flight.pos=V.add(frame.exit,V.mul(frame.axis,300));
 }
 if(chartedEisenmark()&&!arrival&&!(restore&&p.loc?.pos?.every(Number.isFinite))){
  const entry=berthFrame(laneRoutePort('New Berlin'));flight.pos=V.add(entry.exit,V.mul(entry.axis,250));
 }
 if(chartedVeil()&&!arrival&&!(restore&&p.loc?.pos?.every(Number.isFinite))){
  const port=laneRoutePort('Gas Miner Naha'),frame=berthFrame(port);flight.pos=V.add(frame.exit,V.mul(frame.axis,350));
 }
 if(chartedBrassSpire()&&!arrival&&!(restore&&p.loc?.pos?.every(Number.isFinite)))flight.pos=V.add(yardPort().pos,[0,0,690]);
 if(chartedHeartwater()&&!arrival&&!(restore&&p.loc?.pos?.every(Number.isFinite))){
  const capital=berthFrame(laneRoutePort('Honshu'));
  flight.pos=V.add(capital.exit,V.mul(capital.axis,520));
 }
 // Unplaced Azure pilots would otherwise start inside the harbour sun.
 if(s.name==='Kyushu'&&p.azureSurvey&&!arrival&&!p.port&&!p.mission?.expedition&&!(restore&&p.loc?.pos?.every(Number.isFinite))){
  const coast=berthFrame(laneRoutePort('Kyushu'));
  flight.pos=V.add(coast.exit,V.mul(coast.axis,420));
 }
 if(s.name==='New Tokyo'&&p.hoshinSurvey&&!arrival&&!p.loc?.pos?.every(Number.isFinite))
  flight.pos=V.add(laneRoutePort('Shinagawa Station').pos,[0,125,350]);
 if(restore&&!arrival&&!p.port){restoreBuiltGateDoors();restoreBuiltGateGuns();restoreHoleDoorStates();restoreSolarPassage()}
 if(arrival){placeJumpArrival(arrival);plotHoshinLanes(arrival)}
 if(chartedVeil())updateVeilOxygen();
 if(chartedBrassSpire())updateSpireRocks();
 if(surveyedSilentArch())updateSilverRocks();if(chartedJuniper())updateJuniperRocks();if(innerSphereActive())updateInnerDebris(0);
 beginRaiderWatch(restore&&!arrival&&!p.port?p.loc?.raiderClock:null);
 flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
 buildStage(false,true);
 if(arrival?.e?.rescueMouth==='departure'&&p.mission?.expeditionState?.vigilAmbush)releaseVigilWing();
 // The prison survey has its own wing marks, far ahead of the gate.
 // Use the live exit frame only on passage, never on a restored flight.
 if(arrival?.e?.kind==='gate'&&p.mission?.expeditionState?.prisonArrival)releaseVigilWing();
 if(arrival?.e?.kind==='gate'&&p.mission?.expeditionState?.prisonReturn){
  releaseVigilWing();
  p.mission.expeditionState.prisonReturn.gateRelease=true;
 }
 if(arrival?.pairedFold&&p.mission?.expeditionState?.vigilArray){
  releaseVigilWing();
  p.mission.expeditionState.vigilArray.pairedFold=true;
 }
 if(!p.mission){
  const goal=routeTarget()||invitedPort();
  // Dispatch prefers a selected port to the nearest one. On Continue,
  // leave it unselected until the pilot's saved bearing is restored below.
  const dispatch=restore&&!arrival&&!p.port&&p.slot==='register'&&p.chapter>0&&Story[p.chapter];
  focusId=goal?.id??(dispatch?null:world[0].id);
  if(goal&&hasInvitationCourse())objectiveId=goal.id;
 }
 placeIvoryMark();placeChalkMark();placeClockMarks();
 if(restore&&p.loc&&!p.port&&p.system==='Tohoku')clearCedarBore();
 // The course planner and campaign restore their own selections. In free
 // steering, keep the pilot's chart bearing without engaging an autopilot.
 if(restore&&!arrival&&!p.port&&!p.mission&&p.loc?.manualDrive?.system===p.system){
  const mark=chartHelmEntity(p.loc.manualDrive.focus);
  if(manualChartMark(mark)&&chartContactVisible(mark))focusId=mark.id;
 }
 if(restore&&!p.port&&p.loc&&flight.plasmaCells)clearRestoredPlasmaHull();
 if(restore&&!p.port&&p.loc&&outerSphereActive())clearTrenchFloor();
 if(restore&&p.saffronPatrols){
  restoreDriftBerths();
  if(p.ternPost)restoreTernLane();
 }
 if(p.copperWork&&witnessAssignment()===p.copperWork)buildWitness();
 restoreVeil19Refineries(restore,arrival);restoreRift5Ports(restore,arrival);restoreLensPorts(restore,arrival);restoreAsterTrade(restore,arrival);if(restore)restoreHudsonFlight();restorePoliceWatch(restore,arrival);
 restoreCompanyRounds(restore,arrival);restoreCompanyFighterRounds(restore,arrival);if(restore&&!arrival&&!p.port)restoreCommandDefense(p.loc?.commandDefense);if(restore&&!arrival&&!p.port&&p.loc?.zoneExposure)flight.zoneExposure={...p.loc.zoneExposure};else delete flight.zoneExposure;restoreRepairShips();restoreLooseSalvage(restore,arrival);restoreDeployedMines(restore);
 if(restore&&!arrival)restoreMiningDrift(p.loc?.miningDrift);
 if(flight.freshStart==='unplaced')flight.spawnedAt=flight.pos.slice();
 warmFlightContacts(flight);loadFlightArt();
}
function currentDef(){if(!p?.mission)return null;return p.mission.source==='story'?allStory()[p.mission.index]:p.mission.def}
function step(){
 if(p?.mission?.terminalClosing)return {kind:'terminalClosing',system:p.system,text:p.mission.terminalClosing.reason||'Await payment confirmation from '+p.mission.def.employer+'.'};
 const stage=currentDef()?.steps[p.mission.step];
 if(stage?.kind==='incident'){
  const text=isarOrders[p.mission.isar?.phase];
  if(text)return {...stage,text,radio:null};
 }
 // In port the step is whoever is waiting there, not the landing.
 if(stage?.willardMeeting&&p.port===stage.targetName&&p.system===stage.system)return {...stage,text:warningErrand(stage)+'.'};
 if(stage?.arrestReceipt&&p.mission.def?.terminal)return {...stage,text:'Dock at '+stage.targetName+' to deliver the prisoner.'};
 if(stage?.prison&&p.mission.foundryRevision>=5){
  return {...stage,health:cinderBurningHull,maxHealth:cinderMaxHull,
    ...(p.mission.cinderOldWing?{}:{count:8,waveEnds:[4,8]})};
 }
 if(stage?.convoy&&stage.kind==='kill'&&!(p.mission.foundryRevision>=4))return {...stage,count:2};
 if(stage?.lairRoom==='offer'&&p.mission.lairOrigin&&stage.system!==p.mission.lairOrigin)return {...stage,system:p.mission.lairOrigin};
 if((stage?.rescueRoom==='brief'||stage?.expedition==='rescueDeparture')&&p.mission.ferryOrigin&&stage.system!==p.mission.ferryOrigin)return {...stage,system:p.mission.ferryOrigin};
 return stage?.kesselRoom==='deck'&&p.mission.kesselLegacyBerth?{...stage,system:'Frankfurt'}:stage;
}
function forwardPoint(d,side=0,up=0){let b=V.basis(flight.yaw,flight.pitch);return V.add(flight.pos,V.add(V.mul(b[2],d),V.add(V.mul(b[0],side),V.mul(b[1],up))))}
function makeEnemy(pos,mission=false,i=0,spec=null){
 const chapter=p.mission?.source==='story'?p.chapter:0,difficulty=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
 const staticKind=spec?.targetType||(/generator|platform|shipyard|power source|core shield/i.test(spec?.text||'')?'platform':/battleship|capital ship|cruiser/i.test(spec?.text||'')?'capital':null);
 const structure=staticKind==='platform',capital=staticKind==='capital';
 const name=spec?.enemyName||(structure?'Defense installation':capital?'Hostile cruiser':['Rogue interceptor','Raider lead','Outlaw fighter','Corsair wing'][i%4]);
 const e=add('enemy',name,pos,{model:spec?.model??(structure?1:capital?35:[27,28,24,18][i%4]),scale:structure?10:capital?9:3,r:structure||capital?26:8,mission,structure,capital,t0:i*2.3+Math.random()*2,fire:2.5+i*.6,slow:0});
 if(spec?.veteranPatrol)e.veteranPatrol=true;
 const tier=npcCombatTier(e);
 const contract=mission&&p.mission?.source==='job';
 if(!mission||contract)e.faction=contract&&p.mission.def?.targetFaction||localProfile.rival;
 if(!mission)e.name=e.faction+' interceptor';
 if(/nomad/i.test(e.name)&&!structure)e.model=capital?39:38;
 else if((!mission||contract)&&spec?.model==null&&!structure&&!capital){
  const pool=regionalPatrolModels(localProfile.hostileModels,tier);
  e.model=pool[(e.id+i)%pool.length];
 }
 const hull=npcFlightHull(e);
 if(structure||capital){
  e.health=Math.round((structure?100:175)*difficulty*(1+.11*(tier-1)));
  e.shield=Math.round((11+chapter*2)*difficulty*(1+.14*(tier-1)));
  const choices=localCombatGuns(e,hull);e.gunIndex=choices[(hash(e.name)+i)%choices.length];
 }else{
  fitRegionalFighter(e,hull,difficulty,i);
  if(mission&&!contract)armorRegisterWing(e);
  // A reinforced flight keeps the posted hull models. Fit both
  // named models and the generated reserves to the same contract.
  const regular=(!mission||contract)&&spec?.model==null;
  // Terminal postings name the target's hull. Orders stamped with a regional
  // fit give it the same refit as the ships the board sends out.
  const def=contract&&p.mission.def,posted=def?.regionalFit&&!spec?.ally&&(spec?.posted||spec?.model!=null&&spec.model===def.terminalFighter?.model);
  if(regular||posted||e.veteranPatrol)equipRegionalRaider(e,difficulty);
 }
 if(/nomad/i.test(e.name)){const alienGuns=U.guns.map((g,index)=>g.kind==='nomad'&&!g.npcOnly?index:-1).filter(index=>index>=0);e.gunIndex=alienGuns[i%alienGuns.length]}
 e.shieldType??=['graviton','molecular','positron'][hash(e.faction||e.name)%3];if(!mission&&hash(e.name+e.id)%3===0)e.laneTarget=world.find(q=>q.kind==='lane'&&dist(q.pos,e.pos)<650)?.id;e.maxHealth=e.health;e.yaw=flight.yaw+Math.PI;return e}
function hasInvitationCourse(){return p.ashbyCourse||p.willardCourse||p.departureCourse||p.quillCourse||p.wagerCourse||p.krellCourse||p.yardCourse||p.ondaCourse||p.kesselCourse||p.rescueCourse||p.lairCourse||p.evacCourse}
function invitedPort(){if(p.willardCourse&&p.chapter===2&&!p.mission&&p.system===kadeMeeting().system)return laneRoutePort(kadeMeeting().targetName);return p.evacCourse&&p.system==='Omicron Minor'?laneRoutePort('Toledo'):p.lairCourse&&p.system===lairCarrierSystem()?laneRoutePort(ferryName):p.rescueCourse&&p.system===rescueOriginSystem()?laneRoutePort(ferryName):(p.ondaCourse||p.kesselCourse||p.rescueCourse||p.lairCourse)&&p.system==='Chugoku'?yardPort():p.yardCourse&&p.system==='New Tokyo'?laneRoutePort('Shinagawa Station'):p.krellCourse&&p.system==='Leeds'?laneRoutePort('Leeds'): p.wagerCourse&&p.system==='Dublin'?laneRoutePort('Battleship Wager'):p.quillCourse&&p.system==='Cambridge'?laneRoutePort('Cambridge'):(p.ashbyCourse||p.departureCourse)&&laneRoutePort('Manhattan')}
function routeTarget(path){const address=fennLocalTarget();if(address)return address;const raceLane=wagerApproachLane()||yardApproachLane();if(raceLane)return raceLane;const posting=p.mission?.def?.terminalPassage&&terminalPassageTarget(routeEnd);if(posting)return posting;path??=chartedPath(p.system,routeEnd);return path.length>1?world.filter(e=>e.destination===path[1]).sort((a,b)=>(a.kind==='gate'?0:1)-(b.kind==='gate'?0:1)).find(e=>e.kind==='gate'||locationKnown(e)):null}
function buildCourierCourse(m,stage){
 const total=stage.count||8;
 let course=m.courierCourse;
 if(!course||course.step!==m.step||course.system!==p.system||!course.gates[m.n]){
  const gates=Array(m.n).fill(null),base=flight.yaw;
  const solids=world.filter(e=>!e.dead&&['station','planet','rock','gate','lane'].includes(e.kind));
  const legs=[620,960,1260,840,1380,1040,1160,920],turns=[0,.62,-.45,-.94,.18,.87,-.26,-.72],climbs=[.03,.15,.31,-.18,-.29,.08,.24,-.11];
  let origin=flight.pos.slice(),length=0;
  for(let i=m.n;i<total;i++){
   const k=i%legs.length,range=legs[k],pitch=clamp(flight.pitch*.35+climbs[k],-.65,.65);
   let best=null,bestGap=-Infinity;
   for(const turn of [0,.45,-.45,.9,-.9,1.55,-1.55,2.3,-2.3,Math.PI]){
    const yaw=base+turns[k]+turn,axis=V.basis(yaw,pitch)[2],pos=V.add(origin,V.mul(axis,range));
    let gap=Infinity;
    for(const body of solids){
     const size=hasFixedBerth(body)?berthBodyRadius(body)+50:Math.max(body.r,body.scale*2);
     // Allow a pilot to fly out of the clearance margin around their launch site.
     const leaving=V.dot(V.sub(origin,body.pos),axis)>0;
     const clearance=leaving?dist(pos,body.pos):segmentGap(origin,pos,body.pos);
     gap=Math.min(gap,clearance-size-65);
    }
    if(gap>bestGap){best={pos,yaw,pitch};bestGap=gap;}
    if(gap>=0)break;
   }
   if(i>0)length+=range;
   gates.push(best);origin=best.pos;
  }
  const pace={Cadet:92,Pilot:111,Ace:137}[prefs.difficulty]||111;
  const limit=Math.ceil(length/pace)+10;
  course=m.courierCourse={system:p.system,step:m.step,gates,limit,remaining:limit};
 }
 ringTime=course.remaining;
 let first=null;
 for(let i=m.n;i<total;i++){
  const gate=course.gates[i],e=add('ring',(stage.targetName||'Race gate')+' '+(i+1)+' / '+total,gate.pos.slice(),
   {r:32,scale:18,mission:true,courierGate:true,seq:i,yaw:gate.yaw,pitch:gate.pitch});
  first??=e;
 }
 return first;
}
function passedCourierGate(e,from,to){
 if(!from)return false;
 const axis=V.basis(e.yaw,e.pitch)[2],a=V.dot(V.sub(from,e.pos),axis),b=V.dot(V.sub(to,e.pos),axis);
 if(a>0||b<0||b-a<1e-6)return false;
 return dist(V.mix(from,to,-a/(b-a)),e.pos)<e.r;
}
function buildStage(announce=true,freshWorld=false){
 if(!freshWorld){rememberRegisterFleet();rememberClaimsFight()}
 rememberPost();rememberFennFlight();rememberCourierPacket();rememberSurveyRecorder();snapshotStrike();rememberBoardEscort();rememberRecovery();snapshotBounty();rememberWarrant();rememberDisposal();rememberArrest();rememberBorder();rememberDepotRally();
 const continuingConvoy=step()?.convoy;
 if(step()?.kind==='hunt'||step()?.livePod||reachWingAtStation())snapshotHunt();
 if(step()?.bondedManifest)snapshotCustoms();
 if(step()?.kind==='custody')snapshotCustody();
 if(step()?.kind==='witness')saveWitness();
 // A fresh world has no carriers yet. Snapshotting here would erase
 // the pilot’s saved formation before the roster can be rebuilt.
 if(step()?.barrera&&!freshWorld)savePassage();
 if(flightOfStrider())rememberReturnShips();
 if(step()?.stationDefense||p.mission?.passage?.stationOrders)saveDefense();
 if(step()?.escapeFlight)snapshotEscape();
 snapshotOutlaws();if(!freshWorld)snapshotExpedition();snapshotBell();snapshotWagerWing();
 if(step()?.patrol&&p.mission.patrol?.checkpointStep===p.mission.step)savePatrol();
 world=world.filter(e=>!e.mission||(e.huntRole&&!e.dead&&reachPatrol()&&(step()?.kind==='hunt'||reachWingAtStation()||recoveringAshby()))||(step()?.arrestReceipt&&e.arrestRole&&!e.dead)||(step()?.borderReceipt&&(e.borderRole||isBorderHardware(e))&&!e.dead)||(e.caseWing&&!e.dead&&p.mission?.ashbyRevision&&!step()?.briefing)||(e.patrolRole&&step()?.patrol&&p.mission.system===p.system&&!e.dead)||(continuingConvoy&&(e.freightSlot!==undefined||e.foundryWard)&&!e.dead));objectiveId=null;stageTime=0;ringTime=0;let m=p.mission,d=currentDef(),st=step();if(!m||!d||!st){const g=routeTarget()||invitedPort();if(g){focusId=g.id;if(hasInvitationCourse())objectiveId=g.id}return}
 if(m.terminalClosing)return;
 restoreGreyhavenWing();restoreWagerWing();
 if(bellLandingFlight())buildBell();
 if(st.arrestReceipt)arrestReturnTraffic();
 if(st.borderReceipt)restoreBorderTraffic();
 m.system=st.system||d.system||m.system;
 if(p.system!==m.system){routeEnd=m.system;let g=routeTarget();if(g)focusId=objectiveId=g.id;if(announce)say('Assignment route set. Travel to '+m.system+'.');return}
 if(routeEnd===p.system)routeEnd=null;
 if(d.terminalZone&&d.system===p.system)restoreTerminalSite(m);
 let n=(st.count||1)-m.n,e=st.kind==='boardBorder'?buildBorder(st):st.kind==='boardPrisoner'?buildArrest(st):st.kind==='boardDisposal'?buildDisposal(st):st.kind==='boardWarrant'?buildWarrant(st):st.kind==='boardStrike'?buildStrike(st):['courierLoad','courierCheck'].includes(st.kind)?buildCourier(st):st.kind==='escortRun'?buildBoardEscort(st):st.kind==='freightRecovery'?buildRecovery(st):st.kind==='bounty'?buildBounty(st):st.kind==='fieldSurvey'?buildFieldSurvey(st):buildSpecialContract(st);
 const convoy=st.convoy?buildFoundryConvoy(st):null;
 restorePittsburghCargo();
 if(convoy&&st.kind!=='kill')e=convoy;
 if(st.patrol)e=buildPatrol(st)||e;
 if(st.ashbyHandoff&&m.wardRelieved)restoreSlateDeparture();
 if(m.ashbyRevision&&!st.briefing&&!m.wardRelieved&&!(p.port&&outboundAshby()))buildAshbyWing();
 if(st.escapeFlight&&!p.port)e=buildEscape();
 if(st.wayfarer&&!p.port)e=buildOutlawGroup();
 if(st.expedition&&!p.port){world=world.filter(q=>!q.pastExpeditionRole);e=buildExpedition()}
 if(st.refugeRoom==='lantern'&&!p.port)buildLanternApproach();
 if(st.kind==='custody')e=custodyRouteTarget();
 if(st.kind==='witness')e=buildWitness();
 if(st.barrera)e=buildPassage();
 if(!st.barrera&&!st.stationDefense&&m.passage?.stationOrders&&p.system==='California')buildStationGuard();
 if(st.convoyStop&&m.passage?.stationOrders)restorePaleTraffic(m.passage);
 if(st.convoyStop&&m.passage?.landingRadio)restorePassageRadio(m.passage);
 if(st.stationDefense)e=buildDefense();else if(flightOfStrider())e=buildSunwardFlight();
 if(st.kind==='hunt')e=buildHunt();
 if(st.kind==='crossing'){
  if(outboundAshby())placedVigilant();
  restoreHomeContacts();e=homeboundTarget()||ashbyDepartureTarget()||world.find(q=>q.kind==='gate'&&q.destination===st.destination);
 }
 if(st.kind==='rescue')e=buildRescue(st);
 if(st.kind==='assault')e=buildDepotAssault(st);
 if(st.kind==='incident')e=buildIsarIncident();
 if(st.kind==='meet')e=buildWardMeeting();
 if(convoy&&st.kind==='kill'&&m.foundryRevision>=4)e=buildFoundryAmbush(convoy);
 else if(st.kind==='kill'&&!auctionLeg(m)&&!carbonLeg(m)){
  for(let i=0;i<Math.min(n,7);i++){
   let pos;
   if(convoy)pos=V.add(convoy.pos,[100*i+75,45,240]);
   else if(st.offset)pos=V.add(patrolAnchor(st),[180*i,0,0]);
   else pos=forwardPoint(230+i*55,(i%2?1:-1)*(i*35+12),i%2?18:-5);
   const enemy=makeEnemy(pos,true,i,st);
   if(claimsFight(m))restoreClaimsFighter(enemy,i,m);
   e??=enemy;
  }
 }
 if(carbonLeg(m))e=deployCarbonArray(m,st);
 else if(fareLeg(m))e=deployFareRoute(m,st);
 else if(auctionLeg(m))e=deployExchange(m,st);
 else if(underSealLeg(m))e=deploySealField(m,st);
 else if(crossingMarkerLeg(m)){
  const marker=placeCrossingMarker(m,st);
  if(marker)e=marker;
 }else if(longWardLeg(m))e=deployWard(m,st);
 else if(publicRelayLeg(m)){
  const relay=placePublicRelay(m);
  if(st.kind==='scan')e=relay;
 }else if(st.bondedManifest){e=buildCustoms()}else if(st.kind==='scan'){e=add('beacon',st.targetName||'Signal beacon',forwardPoint(410,10,6),{r:12,scale:5,mission:true})}
 if(recoveringAshby()){buildReachConvoy();fieldWing();buildAshbyReserves()}
 if(waterLeg(m))deployIceField(m,st);
 if(st.kind==='salvage'&&waterLeg(m))e=deployCylinders(m,st);
 else if(st.kind==='salvage'&&bearerLeg(m))e=placeBearerSeal(m,st);
 else if(st.kind==='salvage'&&!carbonLeg(m)&&!auctionLeg(m)&&!underSealLeg(m)&&!longWardLeg(m)&&!m.hunt?.recoveryFailed){for(let i=0;i<Math.min(n,10);i++){let pod=add('salvage',st.targetName||'Mission cargo',st.livePod&&m.casePod?m.casePod.slice():forwardPoint(220+i*62,(i-1)*18,8),{r:5,scale:3,mission:true,rescuePod:!!st.livePod});
  if(st.livePod&&Number.isFinite(m.hunt?.podHull))Object.assign(pod,{ashbyPod:true,health:m.hunt.podHull,maxHealth:ashbyPodMaxHull});
  if(st.livePod)restoreAshbyPod(pod);
  if(!e)e=pod}}
 if(st.kind==='escort'&&!convoy&&!st.barrera){
  const savedEscort=escortState();
  e=add('escort',st.targetName||'Convoy leader',forwardPoint(155,4,0),{r:13,scale:5.2,model:7,
   yaw:flight.yaw,pitch:flight.pitch,mission:true,health:savedEscort.health,maxHealth:savedEscort.maxHealth,progress:savedEscort.progress});
  e.axis=V.basis(e.yaw,e.pitch)[2];
  if(p.slot==='register'&&m.source==='story'&&m.index===6)e.sendaTender=true;
  if(fareLeg(m))positionReliefFreighter(m,e,savedEscort.progress);
  if(waterLeg(m))positionWaterTender(m,e,savedEscort);
  if(registerProtectionLeg()){
   if(m.index===1)Object.assign(e,{valeTug:true,scale:1,r:17});
   deployRegisterLead(e,savedEscort);
  }
  else if(p.chapter>0||m.source==='job')makeEnemy(forwardPoint(310,90,35),true,1);
 }
 if(m.reception&&!p.port&&['scan','dock'].includes(st.kind))musterRegister(null);
 if(st.bellFlight&&(!p.port||st.bellFlight==='convoy'&&p.port==='Bellwether Mine')){world=world.filter(q=>!q.pastBell);e=buildBell()}
 if(st.kind==='wagerRace')e=buildWagerRace();
 if(st.kind==='boardTrial')e=buildBoardTrial(st);
 if(st.kind==='race'&&m.source==='job'){e=buildCourierCourse(m,st)}
 else if(st.kind==='race'){const total=st.count||6;let j=m.n;let base=V.basis(flight.yaw,flight.pitch);for(let i=j;i<total;i++){let k=i-j+1;let way=forwardPoint(225*k,Math.sin(k*1.1)*Math.min(85,k*28),Math.sin(k*.9)*32);let ring=add('ring',(st.targetName||'Race gate')+' '+(i+1)+' / '+total,way,{r:45,scale:18,mission:true,seq:i,yaw:flight.yaw});if(!e)e=ring}ringTime=Math.max(24,(total-j)*8.5);}
 if(st.kind==='fennFlight')e=buildFennFlight();
 if(st.kind==='dock'){if(st.fieldHandoff&&m.fieldSurvey)buildFieldSurvey(st);e=m.source==='story'?campaignDockTarget(st):world.find(x=>x.name===st.targetName&&['station','planet'].includes(x.kind))}
 if(e){objectiveId=focusId=e.id}
 if(carbonLeg(m)&&st.kind==='kill'&&m.arraySite.focus!=null)
  focusId=world.find(q=>q.arraySlot===m.arraySite.focus&&!q.dead)?.id??focusId;
 if(e?.reliefFreighter&&m.escortState?.crossing?.locked)
  focusId=world.find(q=>q.registerRaider&&!q.dead)?.id??focusId;
 if(auctionLeg(m)&&st.kind==='kill'&&m.exchange.focus!=null)
  focusId=world.find(q=>q.cutterSlot===m.exchange.focus&&!q.dead)?.id??focusId;
 if(st.stationDefense&&m.sunwardFlight?.squadron)restorePaleBattleFocus(m.defense);
 if(st.homeward&&!m.patrol.wardDiverted)focusId=patrolActor('ward')?.id||objectiveId;
 if(announce&&st.kind!=='fennFlight'){if(m.def?.paleSearch)sound('scan');else if(st.convoy&&st.kind==='escape'&&m.convoy.hulls.some(h=>h<=0))foundryRadio('shortFlight');else if(!(st.convoyStop&&m.passage?.stationOrders||st.captainMeeting&&m.sunwardFlight?.shortcut)&&!st.evacRoom&&!st.lairRoom&&!st.rescueRoom&&!st.kesselRoom&&!st.archRoom&&!st.yardRoom&&!st.krellRoom&&!st.bellRoom&&!st.bellFlight&&st.kind!=='wagerRace'&&!st.wagerRoom&&!st.expedition&&!st.quillRoom&&!st.wayfarer&&!st.refugeRoom&&!st.escapeFlight&&!st.stationDefense&&!['returnPatrol','cruiserRun'].includes(st.kind)&&!st.custodyCrossing&&st.kind!=='custody'&&st.kind!=='witness'&&!announceRelayDefense(m,st)&&!holdWardCall(m,st)&&
  // Ward opens the Red Mesa watch himself a second later.
  !(st.bondedManifest&&surveyedRedMesa()))say(st.radio||st.text);
  // On arrival the concourse already names the meeting and gives the
  // pilot its direct action. A second alert would cover the station tabs.
  if(!(st.kesselRoom&&kesselRoom()===st.kesselRoom)&&!atWickDeck()&&!(p.port==='Bellwether Mine'&&st.bellFlight==='convoy')&&!(atWager()&&(st.wagerRoom||st.bellFlight==='station'||st.kind==='wagerRace'))&&(st.kind!=='returnPatrol'||!passageDeskAvailable()))notify(st.text,3500);
 }
}
function startMission(source,index,def){const d=source==='story'?allStory()[index]:def;
 if(source==='story'&&index===2&&p.copperWork){
  if(resumeCopperAssignment()){if(p.port)stationPage('concourse');else enterFlight(true,true,true);save()}return;
 }
 if(d.steps[0]?.briefing==='evac'){
  if(p.mission||p.slot!=='classic'||p.chapter!==12)return;
  if(!evacuationRoom()){
   p.evacCourse=true;const dest='Omicron Minor',path=systemPath(p.system,dest);learnPassagePath(path);p.knownSystems=[...new Set([...(p.knownSystems||[]),...path])];routeEnd=p.system===dest?null:dest;
   const e=routeTarget()||invitedPort();if(e)focusId=objectiveId=e.id;notify('Orrel is waiting at Juniper Beacon.');save();return;
  }
  if(!def?.signed){showEvacuationRoom();return}
 }
 if(d.steps[0]?.briefing==='lair'){
  if(p.mission||p.slot!=='classic'||p.chapter!==11)return;
  if(!lairRoom()){lairInvite();return}
  if(!def?.signed){showLairRoom();return}
 }
 if(d.steps[0]?.briefing==='president'){
  if(p.mission||p.slot!=='classic'||p.chapter!==10)return;
  if(!presidentialRoom()){plotRescueCourse();return}
  if(!def?.signed){showPresidentialRoom();return}
 }
 if(d.steps[0]?.briefing==='kessel'){
  if(p.mission||p.slot!=='classic'||p.chapter!==9)return;
  if(!atOndaMeeting()){plotKesselMeeting();return}
  if(!def?.signed){showKesselRoom();return}
  delete p.kesselCourse;
 }
 if(d.steps[0]?.briefing==='yard'){
  if(p.mission||waitingForHasumi())return false;
  if(!atYardOffer()){plotYardInvitation();return}
  if(!def?.signed){showYardRoom();return}
 }
 if(source==='story'&&index===8&&waitingForOnda()){notify('Onda is waiting for his scouts. The next dispatch opens at pilot rank 16.');return false}
 if(d.steps[0]?.briefing==='arch'){
  if(p.mission||p.chapter!==8)return false;
  if(!atOndaMeeting()){plotOndaReturn();return false}
  if(!def?.signed){showArchRoom();return}
  delete p.ondaCourse;
 }
 if(d.steps[0]?.briefing==='krell'){
  if(!atKrellOffer()){if(!p.mission)routeToKrellOffer();return}
  if(!def?.signed){showKrellRoom();return}
 }
 if(source==='story'&&index===7&&waitingForHasumi()){notify('Hasumi’s contact will be ready at pilot rank 14.');return false}
 if(source==='story'&&index===5&&waitingForHollis()){notify('Senet is working on the field prints. The next dispatch opens at pilot rank 11.');return false}
 if(source==='story'&&index===4&&waitingForQuill()){notify('Independent flight · Kade’s next dispatch opens at pilot rank 9.');return false}
 if(d.steps[0]?.briefing==='ashby'&&(awaitingAshby()||p.mission?.source==='job')){notify('Complete independent work before meeting Kade.');return false}
 if(d.steps[0]?.briefing==='ashby'&&p.chapter===1&&!p.mission&&(p.system!=='New York'||p.port!=='Manhattan')){
  plotAshbyCourse();notify('Course plotted · Hearth arrivals bar');save();return;
 }
 if(d.steps[0]?.briefing==='willard'&&awaitingKade()){notify('Independent flight · next dispatch at pilot rank 5.');return false}
 if(d.steps[0]?.briefing==='willard'&&p.chapter===2){
  if(p.mission)return false;
  const meeting=kadeMeeting();
  if(p.system!==meeting.system||p.port!==meeting.targetName){
   plotKadeMeeting();save();notify(p.willardBookmark?'Course plotted · terraforming station':'Course plotted · Hearth arrivals bar');return;
  }
 }
 if(d.steps[0]?.briefing==='departure'&&p.mission)return false;
 if(d.steps[0]?.briefing==='departure'&&waitingForDeparture()){notify('Independent flight · next dispatch at pilot rank 7.');return false}
 if(d.steps[0]?.briefing==='departure'&&(p.system!=='New York'||p.port!=='Manhattan')){
  p.departureInvited=true;delete p.departureWait;plotDepartureCourse();
  log('Course plotted · Kade is waiting on the Hearth apron.');notify('Kade will meet you on Hearth.');save();return;
 }
 if(d.steps[0]?.briefing==='wager'&&!atWager()){plotWagerCourse();return}
 if(d.steps[0]?.briefing==='quill'&&(p.system!=='Cambridge'||p.port!=='Cambridge')){plotQuillInvitation();return}
 if(source==='job'){const restriction=contractRestriction(d);if(restriction){notify(restriction);return false}}
 if(source==='story'&&index===3&&p.paleRepairs){delete p.paleRepairs;world=world.filter(e=>!e.paleRepairRole&&!e.paleRepairTorpedo)}
 if(source==='story'&&index===0&&p.slot==='classic'&&!p.foundryReturnSurvey){
  p.juniperGrid=p.slateSurvey=p.foundryReturnSurvey=1;spawnLocal(true);
 }
 cancelMailCourses();
 p.mission={source,index,employer:d.employer||portOwner(p.port),step:0,n:0,system:d.steps[0]?.system||d.system,def:source==='job'?d:null};
 if(d.barPatron)residentMissionOutcome(d,'active');
 if(source==='job'&&surveyPilotEligible()&&(p.port||p.builtGateSurveys?.[p.system]||p.jumpHoleSurveys?.[p.system])){
  p.mission.surveyedPassages=true;p.mission.texasFieldTraffic=true;
  if(p.system!=='Kepler'||chartedAster())p.mission.asterFieldTraffic=true;
  if(p.system!=='Dresden'||p.ashenwaldExtractionSurvey)p.mission.ashenwaldFreightChart=true;
 }
 if(d.steps[0]?.kind==='courierLoad')courierState();if(d.steps[0]?.kind==='boardStrike')strikeState();if(d.recoverySeed&&(!d.terminalZone||d.system===p.system))recoveryState(d.steps[0]);
 if(d.terminalPassage?.kind==='hole'){
  (p.knownPassages??={})[passageKey(d.terminalPassage.from,d.terminalPassage.to)]=true;
 }
 if(d.bountySeed){
  p.bountySerial=(p.bountySerial||0)+1;
  p.mission.bounty={sites:bountyLayout(d),registry:p.bountySerial};
 }
 if(source==='story'&&index===0&&p.slot==='classic')p.mission.foundryRevision=currentFoundryRevision;if(d.steps[0]?.briefing!=='wager')learnMissionRoutes();if(!['departure','wager'].includes(d.steps[0]?.briefing))log('Accepted · '+d.title);if(p.mission.courier)routeEnd=null;else if(p.system!==d.system)routeEnd=d.system;
 if(d.steps[0]?.briefing==='evac'){
  p.mission.evacRevision=2;p.mission.sphereRevision=1;p.mission.orbitChart=1;p.juniperSurvey=1;p.evacFerryMoored=true;p.mission.evacLine='sign';delete p.evacBookmark;delete p.evacDeferred;delete p.evacCourse;routeEnd=null;stationFerry(p.system);evacuationSector();showEvacuationRoom();save();return;
 }
 if(d.steps[0]?.briefing==='lair'){
  const m=p.mission;m.lairRevision=1;m.lairOrigin=p.system;m.system=p.system;m.lairLine='signed';routeEnd=null;
  delete p.lairBookmark;delete p.lairCourse;showLairRoom();return;
 }
 if(d.steps[0]?.briefing==='president'){
  const m=p.mission;m.rescueRevision=1;m.ferryOrigin=p.system;m.system=p.system;m.rescueLine='lead';
  if(p.ferryCrossed&&p.system==='Texas'){
   p.vigilSurvey=1;
   setCampaignStandings([['Liberty Security Force',-90],['Liberty Police, Inc.',-90],['Liberty Navy',-90],
    ['Corrupt Liberty Navy',-90],['Corrupt Rheinland Military',-90],['The Order',60],['Liberty Rogues',60]],'The Vigil’s presidential dispatch');
  }
  delete p.rescueCourse;delete p.rescueBookmark;delete p.rescueOfferOpen;routeEnd=null;rescueSector();showPresidentialRoom();return;
 }
 if(d.steps[0]?.briefing==='kessel'){
  p.mission.kesselRevision=p.brassSpireSurvey?2:1;p.mission.kesselLine='passport';
  if(p.kesselConversation==='return')p.mission.addressCopied=true;
  delete p.kesselBookmark;delete p.kesselConversation;routeEnd=null;
  setCampaignStandings([['Rheinland Military',0],['Rheinland Police',0]],'Hasumi’s border papers');
  showKesselRoom();return;
 }
 if(d.steps[0]?.briefing==='arch'){p.mission.archRevision=p.brassSpireSurvey?2:1;p.mission.archLine=archLines('map').indexOf('ask');delete p.archBookmark;showArchRoom();return}
 if(d.steps[0]?.briefing==='yard'){p.mission.yardRevision=p.hoshinSurvey?2:1;p.mission.yardLine=yardLines('offer').indexOf('toast');
  if(p.hoshinSurvey){const faction='Blood Dragons',before=factionStanding(faction);p.rep[faction]=60;p.reputationEvents??=[];if(before!==60)p.reputationEvents.unshift({faction,amount:60-before,reason:'Onda’s night watch'});p.reputationEvents.length=Math.min(20,p.reputationEvents.length)}
  delete p.yardBookmark;delete p.yardCourse;showYardRoom();return}
 if(d.steps[0]?.briefing==='krell'){p.mission.krellRevision=3;p.mission.krellLine=3;delete p.krellDeferred;delete p.krellBookmark;delete p.krellCourse;showKrellRoom();return}
 if(d.steps[0]?.briefing==='wager'){
  p.mission.wagerRevision=4;p.mission.wagerTrack='founders';p.mission.wagerReoffer=p.hollisBookmark!=null;p.mission.wagerLine=0;delete p.wagerCourse;delete p.wagerDispatch;showWagerRoom();return;
 }
 if(d.steps[0]?.briefing==='quill'){
  p.mission.quillRevision=1;p.mission.universityOffer=true;p.mission.quillReoffer=p.quillBookmark!=null;p.mission.quillLine=0;delete p.quillCourse;delete p.quillPath;delete p.quillPlotPending;showExpeditionRoom();return;
 }
 if(d.steps[0]?.briefing==='departure'){
  p.mission.departureRevision=2;p.mission.commandVariant=true;p.mission.cordonFittings=true;p.departureInvited=true;delete p.departureCourse;
  p.mission.departure=p.departureBookmark?{room:'reoffer',line:0}:{room:'ledger',line:0};delete p.departureBookmark;
  if(atDeparturePad())showDeparturePad();
  else if(p.port){stationPage('concourse');notify(step().text)}
  else{enterFlight();buildStage(true)}
  save();return;
 }
 if(d.steps[0]?.briefing==='willard'){
  p.mission.willardRevision=p.willardBookmark?(p.willardBookmark.revision||(p.copperSurvey?4:3)):7;p.willardInvited=true;
  if(p.mission.willardRevision>=6&&!p.borderSurvey){p.borderSurvey=1;p.copperSurvey=1;spawnLocal()}
  else if(p.mission.willardRevision>=4&&!p.copperSurvey){p.copperSurvey=1;spawnLocal()}
  delete p.willardCourse;
  if(p.willardBookmark){p.mission.step=p.willardBookmark.step;p.mission.warningLine=p.willardBookmark.line;p.mission.canteenPhase=p.willardBookmark.phase;p.mission.system=step().system;delete p.willardBookmark}
  routeEnd=p.system===p.mission.system?null:p.mission.system;
  if(atWillardMeeting())openWarningRoom();
  else if(p.port){stationPage('concourse');if(step().willardMeeting==='hearth')say(step().radio);notify(step().text);}
  else{enterFlight();buildStage(true)}
  save();return;
 }
 if(d.steps[0]?.briefing==='ashby'){
  p.mission.ashbyRevision=9;p.brasswaterSurvey=1;p.reachWorks=true;p.redMesaSurvey=1;delete p.ashbyCourse;
  if(!p.juniperGrid||!p.slateSurvey||!p.foundryReturnSurvey||!p.copperSurvey){
   p.juniperGrid=p.slateSurvey=p.foundryReturnSurvey=p.copperSurvey=1;spawnLocal();
  }
  p.mission.ashby={room:'bar',line:p.ashbyBookmark||0};delete p.ashbyBookmark;
  routeEnd=p.system===p.mission.system?null:p.mission.system;
  if(ashbyAtHearth())showAshbyRoom();
  else if(p.port){stationPage('concourse');notify('Kade is waiting at the Hearth arrivals bar.');}
  else{enterFlight();buildStage(true)}
  save();return;
 }
 if(source==='story'&&index===0&&p.recruitment){
  delete p.recruitment;hearthHarbour=null;
  stationPage('concourse');save();
  notify('Waylark released · launch to meet Ellis Ward');
  return;
 }
 if(source==='story'&&p.slot==='register'){
  p.mission.opening={index:0};save();playRegisterOpening();return;
 }
 save();
 if(source==='story')playScene(d.scenes,d,departOnMission);else departOnMission();
}
function departOnMission(){
 const port=world.find(e=>e.name===p.port);
 if(port)stationTransition('launch',port,()=>finishLaunch(true));
 else{enterFlight();flight.freshStart=true;buildStage(true);save()}
}
// The Second Register tells each turn of its story in the call before a
// flight and the call after it. Keep the current sentence with the pilot,
// so Continue resumes the call instead of dropping the rest of it.
function resumeRegisterScene(frames,d,index,done){
 playScene(frames,d,done,{index:Number.isInteger(index)&&index>0?index:0});
 cinema.shotIndex=cinema.index;
 while(cinema.shotIndex>0&&cinema.frames[cinema.shotIndex-1].shot===cinema.frames[cinema.index].shot)cinema.shotIndex--;
}
function playRegisterOpening(){
 const d=currentDef();
 resumeRegisterScene(d.scenes,d,p.mission.opening.index,()=>{delete p.mission.opening;departOnMission()});
}
function playRegisterDebrief(){
 const {chapter,index,balance,previousRank,unheard=[]}=p.registerDebrief,d=Story[chapter];
 resumeRegisterScene([...unheard,...d.outro],d,index,()=>{
  delete p.registerDebrief;save();
  missionReceipt(balance,previousRank);
  if(p.port)stationPage('dispatch');else{enterFlight();flight.freshStart=true}
 });
}
function rememberRegisterScene(){
 const place=p.registerDebrief||p.mission?.opening;
 if(p.slot!=='register'||!place||!Story.includes(cinema?.chapter))return;
 place.index=cinema.index;save();
}
function progressStage(arriving){const m=p.mission,st=step(),d=currentDef();if(!m||!st||m.terminalClosing||m.system!==p.system)return;if(st.convoy&&m.convoy?.breakups?.[0]!=null)return;m.n++;
 if(st.prison&&st.count===8&&m.intercept&&m.n===2){
  const craft=world.find(e=>e.rescue&&!e.dead);if(craft)callCinderReserve(st,craft);
 }
 if(m.n<(st.count||1)){const next=nearest(world.filter(e=>e.mission&&!e.dead&&(st.kind==='race'?e.kind==='ring'&&e.seq===m.n:st.kind==='contraband'?e.contraband:st.kind==='salvage'?e.kind==='salvage':e.kind==='enemy')));if(next)focusId=objectiveId=next.id;
 else if(st.kind==='rescue'){
  const craft=world.find(e=>e.rescue&&!e.dead);
  if(m.intercept&&st.prison){
   callCinderReserve(st,craft);
   focusId=objectiveId=nearest(world.filter(e=>e.rescueAttacker&&!e.dead))?.id;
  }else{
   const first=spawnRescueWave(st,craft);focusId=objectiveId=first.id;
   say(st.reinforcement||'Another flight just came out of the debris field!',craft.name);
  }
 }else buildStage(false);
 save();return}
 if(st.kind==='escape'){
  updateFoundryBounty();
  for(const e of world){
   if((e.freightSlot!==undefined||e.foundryWard)&&!e.dead){delete e.foundryWard;releasePatrolShip(e,st);}
   if(e.pursuer!==undefined){e.mission=false;e.fleeing=true;delete e.pursuer}
  }
  delete m.convoy;
 }
 if(st.kind==='rescue'){
  const survivor=world.find(e=>e.rescue);
  if(survivor)releasePatrolShip(survivor,st);
 }
 if(st.convoyStop&&m.willardRevision>=5&&!m.advancePaid){
  m.advancePaid=3000;p.credits+=m.advancePaid;log('Pale Reach · Convoy delivered. Escort payment received, 3,000 cr.');
 }
 if(st.convoyStop&&m.passage){delete m.passage.landingRadio;delete m.passage.berthShips;delete m.passage.resumeDock;delete m.passage.labShutters}
 if(st.landingBrief){
  if(st.landingBrief==='alder'){updateFoundryBounty(true);finishPittsburghCargo();p.foundrySearch=foundrySearchOrders()}
  m.landingBrief=st.landingBrief;
  m.advancePaid=st.installment;
  p.credits+=st.installment;
  log('Convoy payment · '+num(st.installment)+' cr');
 }
 delete m.intercept;delete m.rescueContacts;delete m.rescueHull;delete m.rescueEngaged;delete m.rescueDistance;
 if(st.kind==='escort'&&bearerLeg(m)){
  const courier=world.find(e=>e.kind==='escort'&&e.mission);
  if(courier)m.bearerDrop={pos:mountToWorld([22,7,-25],courier.pos,V.basis(courier.yaw,courier.pitch),1),yaw:courier.yaw};
 }
 m.step++;m.n=0;delete m.remaining;
 // The airlock handoff builds the city and saves after transforming the
 // ship. At this instant the outer lock still occupies the world's origin,
 // which is inside the star on the receiving side.
 if(st.expedition==='sphereBarrier'&&m.insideWall&&step()?.expedition==='sphereCity')return;
 if(st.expedition==='sphereCity'&&step()?.evacRoom==='home'){
  const reunion=step();p.system=m.system=reunion.system;p.port=reunion.targetName;p.loc=null;routeEnd=null;
  if(!p.visited.includes(p.system))p.visited.push(p.system);
  spawnLocal();showEvacuationRoom();return;
 }
 if(m.step<d.steps.length){
  // A crossing advances the mission in the old system. The receiving
  // side gives the local orders once its contacts have been restored.
  const entering=arriving&&arriving===(step().system||d.system||m.system);
  flight.auto=null;buildStage(!entering&&!m.landingBrief&&!st.briefing&&!['hunt','bounty'].includes(st.kind));save();return;
 }
 if(d.terminal&&d.terminalType){beginTerminalClosing(m);return}
 settleMission(m,st,d);
}
function missionReceipt(balance,previousRank,folio=false){
 const receipt=balance?'Mission complete · '+num(balance)+' credits':folio?'Meridian Folio delivered':'Mission complete · account settled';
 notify(previousRank&&p.rank>previousRank?receipt+' · Advanced to pilot rank '+p.rank:receipt,4500);
}
function playHomewardDebrief(){
 // The patrol is already paid and closed. Rebuild only its unheard lines
 // and restart the interrupted sentence, without running settlement twice.
 const {heard,index,balance,previousRank,shotAge}=p.homewardDebrief,d=ClassicStory[0];
 const calls=homewardCalls.slice(heard).map(([,speaker,line])=>({speaker,line}));
 const frames=[...calls,...d.outro].map((frame,i)=>({...frame,homeward:heard+i,shot:homewardShots[heard+i]}));
 primeHomeward(heard);
 playScene(frames,d,()=>{
  delete p.homewardDebrief;save();
  missionReceipt(balance,previousRank);stationPage('dispatch');
 },{index:Number.isInteger(index)&&index>0?index:0});
 // One tracking shot may span several speakers. Rewind to the beginning
 // of the saved sentence on that track, retaining its original bearing.
 cinema.shotIndex=cinema.index;
 while(cinema.shotIndex>0&&cinema.frames[cinema.shotIndex-1].shot===cinema.frames[cinema.index].shot)cinema.shotIndex--;
 cinema.shotAge=Number.isFinite(shotAge)&&shotAge>0?shotAge:0;
}
function settleMission(m,st,d){
 const deduction=st.kind==='standDown'&&(m.defense?.lost.includes('guard')||m.sunwardFlight?.lost.some(role=>role.startsWith('cruiser')))?1000:0;
 if(m.evacRevision&&p.folioMounted){p.folioMounted=false;p.cellCustody='Hypergate'}
 const previousRank=p.rank||1,folioDelivered=st.archRoom==='home'&&m.source==='story'&&m.index===8;
 const tidalDelivery=st.kesselRoom==='deck'&&m.source==='story'&&m.index===9;
 const delivery=folioDelivered||tidalDelivery?deliveryCommissions[m.index]:null;
 const paid=(m.advancePaid||0)+(m.balancePaid||0);
 const promised=m.legacyReward??(m.willardRevision&&m.willardRevision<5?7100:d.reward);
 const reward=delivery?Math.max(delivery.amount,promised,paid):promised,bonus=st.ashbyHandoff?800:0;
 const balance=reward+bonus-deduction-paid,wasStory=m.source==='story';
 if(st.kind==='standDown'&&m.sunwardFlight?.squadron&&p.paleRepairs)recordPaleWatch(m,balance+(m.balancePaid||0),deduction);
 if(carbonLeg(m))p.carbonBearing=m.arraySite?.bearing??carbonSignal.bearing;
 if(delivery)p[delivery.receipt]=reward;
 const unheard=sealPickupCall(m,st);
 if(st.ashbyHandoff)settleAshbyBounty(m,d,bonus);
 else if(st.homeward){
  payPatrolBalance();p.homewardRecorded=true;
  p.homewardDebrief={heard:m.patrol?.homeHeard||0,index:0,balance,paid:m.balancePaid,previousRank};
  if(m.patrol?.cinderSignal)p.cinderSlip=m.patrol.cinderSignal;
 }else p.credits+=balance;
 if(d.patrolCrew)filePatrolRoll(m);
 if(d.patrolCall)settlePatrolCall(m);
 if(d.fennFlight)fileFennStrip(m);
 if(d.relief){p.platformHearing.outcome=d.relief;p.platformHearing.tool=m.escortRun.tool}
 if(d.barPatron)residentMissionOutcome(d,'success');
 // The outro takes over the radio. A restored pickup reminder must not
 // cover the next dispatch when the pilot returns to the cockpit.
 if(bearerLeg(m)||longWardLeg(m)||waterLeg(m)||underSealLeg(m)||auctionLeg(m)||carbonLeg(m))radio=null;
 p.mission=null;if(st.kind==='standDown'&&m.sunwardFlight?.squadron)reliefStanding();else if(st.krellRoom==='ferry'&&p.azureSurvey&&m.krellRevision>=3)settleAzureAccord();else if(folioDelivered)settleSpireStandings('Meridian Folio delivered at Brass Spire');else if(!tidalDelivery&&st.refugeRoom!=='tobin'&&!m.spireSettlement&&!m.arrivalsPardon){const employer=m.employer||d.employer||sys().house;changeReputation(employer,factionEvent(employer,1,7),'Contract completed')};if(wasStory){p.chapter++;if(tidalDelivery)transferNightFerry();beginStoryInterval()}else p.contracts++;if(wasStory&&p.slot==='register'&&d.outro?.length)p.registerDebrief={chapter:m.index,index:0,balance,previousRank,...(unheard.length?{unheard}:{})};log('Completed · '+d.title+' · '+(st.archRoom==='home'&&!reward?'Meridian Folio recovered':num(reward+bonus-deduction)+' cr'));world=world.filter(e=>!e.mission);objectiveId=null;if(!wasStory){if(p.copperWork)resumeCopperAssignment();else if(p.willardCourse)plotKadeMeeting()}sound('reward');save();
 if(m.terminalClosing)return;
 if(st.homeward){playHomewardDebrief();return}
 if(p.registerDebrief){playRegisterDebrief();return}
 const end=()=>{
  missionReceipt(balance,wasStory&&previousRank,st.archRoom==='home');
  if(tidalDelivery)stationPage('concourse');else if(p.port)stationPage(d.fennFlight?'bar':st.evacRoom==='home'?'concourse':'dispatch');else if(st.kind==='boardDisposal')enterFlight(true,true,true);else if(st.kind==='standDown')enterFlight(true,true);else enterFlight()};
 if(wasStory&&d.outro?.length&&!st.ashbyHandoff&&st.kind!=='standDown')playScene([...unheard,...d.outro],d,()=>{flight.freshStart=true;end()});else end()
}
function enterFlight(keepCamera=false,preserveManeuver=false,continuousInput=false){
 const fromFlightMenu=mode==='menu'&&preserveManeuver;
 const fromSeat=mode==='approach'&&keepCamera&&ui.classList.contains('flight')&&ui.classList.contains('approaching');
 Art.cache(cockpitFit(ship()).path);mode='flight';page='';delete p.commodityBuyback;delete p.roundAt;delete p.quietBar;delete p.hearthBar;delete p.regionalBar;p.port=null;if(!preserveManeuver){flight.auto=null;flight.autoMode=null;flight.localCourse=null;flight.dockingWait=null;flight.portRequest=null;}if(!continuousInput){releaseInputs();mouse.x=mouse.y=0;}if(!keepCamera)flight.cam=null;
 // Rebuilding the HUD here would detach both the live deck and the projector
 // between the last frame on the rail and the first frame under pilot control.
 if(fromSeat){ui.classList.remove('approaching');updateHUD();if(navigator.maxTouchPoints>0)updateTouchControls()}
 else showHUD();
 if(fromFlightMenu){resumeWitnessCall(true);resumeCopperCall(true);resumeReturnTake(true)}
}
function startPilot(slot){
 // An in-flight order belongs to the previous pilot's mission object.
 // Resume the saved recording instead of letting that old order finish.
 if(radio){radio=null;AudioDeck.stopVoice()}
 let stored=readStore(slotKey(slot),null);const dockResume=stored?.slot===slot&&stored.loc?.queuedDock;p=Registry.pilot(stored?.slot===slot?stored:newPilot(slot));boardSeed=p.dispatchRefresh||0;if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===0&&!p.mission.foundryRevision){
  if(p.mission.step>=4)p.mission.step+=3;
  p.mission.foundryRevision=1;
 }
 if(stored&&p.mission?.source==='story')storySalvageReceipts(p.mission);
 if(stored&&p.residentHeard&&!p.barNotes)recoverBarNotes();
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===0&&p.mission.foundryRevision===1){
  if(p.mission.step>=4)p.mission.step++;
  p.mission.foundryRevision=2;
 }
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===0&&p.mission.foundryRevision===2){
  const m=p.mission;
  if(m.step>=7)m.relievedCinder=true;
  if(m.step>=8)m.step+=4;
  else if(m.step===7)m.step+=3;
  else if(m.step===6&&!m.landingBrief)m.step++;
  m.foundryRevision=3;
 }
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===0&&p.mission.foundryRevision===3&&p.mission.step<3)p.mission.foundryRevision=4;
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===0&&p.mission.foundryRevision===4&&p.mission.step<=7){
  if(p.mission.step===7)restoreCinderHull(p.mission);
  p.mission.foundryRevision=5;
 }
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===1&&!p.mission.ashbyRevision){
  p.mission.step+=2;p.mission.ashbyRevision=1;p.ashbyClearance=true;
  if(p.mission.step===5)p.mission.prisoner=true;
 }
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===1&&p.mission.ashbyRevision===1){
  // Already returning pilots keep their direct delivery and earned progress.
  if(p.mission.step>=5)p.mission.step+=2;
  p.mission.ashbyRevision=2;delete p.ashbyCourse;
 }
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===2&&!p.mission.willardRevision){
  p.mission.step+=3;p.mission.willardRevision=1;p.lonnerBulletin=true;
 }
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===2&&p.mission.willardRevision===1){
  const m=p.mission;if(m.step>3)m.step++;
  if(m.step===3&&m.escortState){const old=m.escortState,s=passageState();s.phase='travel';s.mark=old.progress>=8?2:1;
   const [_,x,y,z]=passageMarks[s.mark-1];s.poses.lead={pos:[x,y,z],health:clamp(460*(old.health??150)/150,1,460)};s.poses.wing={pos:[x+55,y+20,z-90]};delete m.escortState;}
  m.willardRevision=2;
 }
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===2&&p.mission.willardRevision===2){
  if(p.mission.step>=6){p.mission.step+=2;if(p.mission.step===8){const d=defenseState();for(let i=0;i<p.mission.n;i++)d.lost.push('fighter'+i);p.mission.n=0}}
  p.mission.willardRevision=3;
 }
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===3&&!p.mission.departureRevision){
  p.mission.step++;p.mission.departureRevision=1;p.departureInvited=true;
  if(p.mission.step===1){const s=escapeState();s.phase='siege';for(let i=0;i<p.mission.n;i++)s.lost.push('interceptor'+i);p.mission.n=0}
  p.havenStone??={witness:'Kez Marr',evidence:'stone'};
 }
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===3&&p.mission.departureRevision===1){
  const m=p.mission;
  if(m.step===3){delete m.escortState;m.n=0;p.beckfordReferral=true;
   if(!p.port&&p.system==='New York')p.loc={pos:V.add(beckfordPosition,[120,50,155]),yaw:.3,pitch:0};
  }
  m.departureRevision=2;
 }
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===4&&!p.mission.quillRevision){
  const m=p.mission,old=m.step;m.quillRevision=1;m.step=[2,4,6][old]??0;m.system=step().system;
  if(old===0){const s=expeditionState();s.phase='fight';s.contact=p.loc?.pos||[5100,20,-13700];for(let i=0;i<m.n;i++)s.lost.push('fighter'+i)}
  if(old===1&&m.escortState)m.expeditionHull={senet:Math.max(1,m.escortState.health)};
  if(old>=1)p.senetPrint=true;
  if(old===2){const s=expeditionState();for(let i=0;i<m.n;i++)s.lost.push('fighter'+i)}
  m.n=0;delete m.escortState;
 }
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===5&&!p.mission.wagerRevision){
  const m=p.mission,old=m.step;m.wagerRevision=1;m.step=[1,3,5][old]??0;m.system=step().system||currentDef().system;
  if(old===0&&m.n>0)m.legacyRaceGates=Math.min(4,m.n);
  if(old===1){const s=bellState();s.phase='battle';for(let i=0;i<Math.min(5,m.n||0);i++)s.lost.push('battle-'+i);
   if(!p.port&&p.system===m.system)p.loc={pos:V.add(outerOreSites.mine,[100,70,450]),yaw:0,pitch:0};
  }
  if(old===2){p.quillAgreed=true;if(Number.isFinite(m.escortState?.health))m.quillHull=clamp(m.escortState.health/150*950,1,950);
   if(!p.port&&p.system===m.system)p.loc={pos:V.add(outerOreSites.mine,[0,70,-440]),yaw:0,pitch:0};
  }
  delete m.escortState;m.n=0;
 }
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===6&&!p.mission.krellRevision){
  const m=p.mission,old=m.step;m.krellRevision=1;m.legacyReward=12000;m.step=[5,6,7][old]??0;m.system=step().system||currentDef().system;
  if(old===0){const s=expeditionState();s.phase='fleet';s.contact=krellFleetFix.slice();
   for(let i=0;i<Math.min(3,m.n||0);i++)s.lost.push('outerWing'+i);
   if(!p.port){p.system=m.system;p.loc={pos:V.add(krellFleetFix,[-180,55,-550]),yaw:0,pitch:0}}
  }
  if(old===1&&Number.isFinite(m.escortState?.health))m.expeditionHull={quill:clamp(m.escortState.health/150*950,1,950)};
  delete m.escortState;m.n=0;learnMissionRoutes();
 }
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===7&&!p.mission.yardRevision){
  const m=p.mission,old=m.step;m.yardRevision=1;m.step=old===2?3:2;m.system='Honshu';const s=expeditionState();
  s.phase=old===2?'escort':old===1?'board':'assault';s.checkpoint=old===2?yardRally.slice():V.add(yardLayout.Honshu['Yukawa Shipyard'],[-490,75,-470]);
  if(old<2){for(let i=0;i<(old===1?2:Math.min(2,m.n||0));i++)s.lost.push('battery'+i);
   if(old===1)for(let i=0;i<Math.min(3,m.n||0);i++)s.lost.push('escort'+i);
  }else if(Number.isFinite(m.escortState?.health))m.expeditionHull={heron:clamp(m.escortState.health/150*1320,1,1320)};
  if(!p.port&&p.system==='Honshu')p.loc={pos:s.checkpoint.slice(),yaw:0,pitch:0};
  if(old===2)s.origin=s.checkpoint.slice();m.n=0;delete m.escortState;learnMissionRoutes();
 }
 if(stored&&slot==='classic')restoreDeliveryCommissions();
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===8&&!p.mission.archRevision){
  const m=p.mission,old=m.step;m.step=2;m.system='Tohoku';m.archRevision=1;m.legacyReward??=15000;
  const s=expeditionState();s.phase=['patrol','siege','berth'][old]||'patrol';
  const prefix=old===0?'advance':'feed',count=old===2?4:Math.min(m.n||0,old===1?4:3);
  for(let i=0;i<count;i++)s.lost.push(prefix+i);
  s.checkpoint=old===0?oldArchChart.patrol.slice():V.add(oldArchChart.gallery,[-350,140,-420]);
  if(!p.port&&p.system===m.system)p.loc={pos:s.checkpoint.slice(),yaw:0,pitch:0};
  if(old===2){m.archLegacyBerth=true;m.galleryOpen=true;if(p.system===m.system&&p.port==="Takase's Arch")m.step=3}
  m.n=0;learnMissionRoutes();
 }
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===9&&!p.mission.kesselRevision)migrateKesselContract();
 if(stored&&slot==='classic'&&p.port===ferryName)boardNightFerry();
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===10&&!p.mission.rescueRevision)migratePresidentialRescue();
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===12&&!p.mission.evacRevision)migrateEvacuation();
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===12&&p.mission.evacRevision===1)p.mission.legacyReward??=30000;
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===12&&!p.mission.sphereRevision)migrateSphere();
 if(stored&&slot==='classic'&&p.mission?.insideWall)restoreSphereEntry();
 if(stored&&slot==='classic'&&p.chapter===11){restoreWardOrder();migrateWardVisit()}
 if(stored&&slot==='classic'&&p.mission?.source==='story'&&p.mission.index===11&&!p.mission.lairRevision)migrateLairContract();
 if(p.secondary===undefined)p.secondary=0;
 p.launcherOwned??=p.secondary===null?[]:[p.secondary];
 if(p.shieldCases)restoreShieldCases();
 routeEnd=p.route;spawnLocal(!!stored);if(stored&&p.port)terminalPrisonerDock(true);
 if(slot==='classic'&&p.homewardDebrief&&p.chapter===1&&p.port==='Pittsburgh'&&!p.mission){playHomewardDebrief();return}
 if(slot==='register'&&p.registerDebrief&&!p.mission&&p.chapter===p.registerDebrief.chapter+1){playRegisterDebrief();return}
 if(slot==='register'&&p.mission?.source==='story'&&p.mission.opening&&p.mission.step===0){playRegisterOpening();return}
 if(p.mission?.terminalClosing?.recording)playTerminalClosing(p.mission,p.mission.terminalClosing.recording);if(slot==='classic'&&p.hearthArrival){beginHearthArrival();return}if(slot==='classic'&&(!stored||p.havenOpening)){beginHavenOpening();return}if(!stored&&slot!=='free'){startMission('story',0);return}
 if(stored&&p.chapter===2&&p.willardInvited&&!p.willardCourse&&!p.willardBookmark&&!p.mission&&!routeEnd){
  plotKadeMeeting();save();
 }
 if(p.mission?.expeditionState?.prisonReturn?.recallFailed||p.mission?.expeditionState?.prisonEscape?.recallFailed||p.mission?.expeditionState?.prisonArrival?.recallFailed||p.mission?.expeditionState?.vigilArray?.recallFailed||p.mission?.expeditionState?.forgeSortie?.failed||p.mission?.expeditionState?.amberDefense?.failed||p.mission?.expeditionState?.forgeConvoy?.failed||p.mission?.expeditionState?.eisenmarkInspection?.failed||p.mission?.expeditionState?.eisenmarkApproach?.failed||p.mission?.expeditionState?.veilDeparture?.failed||p.mission?.expeditionState?.veilFleet?.failed){mode='dead';deathPage();return}
 if(p.mission?.passage?.depotLoss&&passageWatch()){mode='dead';deathPage();return}
 if(p.mission?.bellFlight?.transportLost||p.mission?.bellFlight?.windowLost||bellLeg()==='station'&&p.mission.bellFlight?.mineLost){mode='dead';deathPage();return}
 if(recoveringAshby()&&p.mission.hunt.recoveryFailed){podLossPage();return}
 if(p.mission?.slateDiverted){slateDiversionPage();return}
 if(stored&&(restoreBeckfordClearance()||resumeCobaltClearance()))return;
 if(p.mission?.warningOpen&&atWillardMeeting()){openWarningRoom();return}
 if(p.mission?.ashby?.open&&ashbyAtHearth()){showAshbyRoom();return}
 if(p.port&&wagerRoom()&&p.mission.wagerLine!=null){showWagerRoom();return}
 if(p.port&&p.evacVisit&&evacuationRoom()===p.evacVisit){showEvacuationRoom();return}
 if(p.port){if(p.lairVisit&&lairRoom()===p.lairVisit){showLairRoom();return}if(p.mission?.rescueVisit&&presidentialRoom()===p.mission.rescueVisit){showPresidentialRoom();return}if(p.mission?.ondaSheet&&archRoom()==='map'){showArchRoom();return}if(p.kesselAtTable&&kesselRoom()){showKesselRoom();return}if(p.mission?.cedarVisit&&archRoom()==='chamber'&&p.mission.archLine!=null){showArchRoom();return}if(bellRoom()==='mine'){showBellRoom();return}if(expeditionRoom()==='shop'&&p.mission.shopVisit){showTobinHome();return}if(expeditionRoom()==='darkroom'&&p.mission.wickVisit){showWickScene();return}if(expeditionRoom()==='dig'&&p.mission.goldenVisit){showGoldenScene();return}if(p.mission?.universityAtTable&&expeditionRoom()==='pub'){showExpeditionRoom();return}if(greyhavenApproach()?.counter){stationPage('outfit');return}if(greyhavenApproach()?.entered){showOutlawRoom();return}if(atDeparturePad()&&p.mission.departure?.onApron){showDeparturePad();return}if(atCaptainTable()&&p.mission.captainSeated){showCaptainTable();return}if(atBeckford()){showBeckford();return}if(outlawRoom()==='lantern'&&p.mission.seatPress||outlawRoom()==='tobin'&&p.mission.tobinBench){showOutlawRoom();return}if(step()?.ashbyHandoff&&p.mission.transferDeck&&p.port===step().targetName){beginCustodyHandoff();return}const visit=residentVisit();if(visit?.regulars&&['bar','news','dispatch'].includes(visit.tab)){stationPage(visit.tab);return}stationPage('concourse');return}enterFlight();if(stored){resumeHoleApproach();if(p.paleRepairs?.dock&&p.system==='California')maneuver('dock',defenseStation());resumeFieldFlight();resumeAshbyRide();resumeCopperRide();resumeReturnShortcut();resumeWitnessFollow();resumeHomebound();resumeWatchReceiver();resumePatrolFormation();resumeSaffronFormation();resumeRiftTraffic();resumeAsterFormation();resumeCopperfieldCourse();resumePacketFormation();resumeClaimFormation();resumeBorderTrail();resumeCourierFormation();resumeBoardEscort();resumeStrikeSight();resumeFoundryFormation();resumeEscapeLane();resumeCollectorHelm();resumeIceHelm();resumeExpeditionLane();resumeTexasLaneFlight();resumeYardPassage();restoreArchRoute();resumeBellLane();restoreWagerMotion();restoreFlightDock(dockResume);restoreNewgateOrder(stored?.loc?.newgateOrder);restoreReliefContact(stored.loc?.reliefContact);restoreChartHelm(stored.loc?.chartHelm);restoreFittingSight(stored.loc?.fittingSight)}if(!stored){say('Manhattan traffic welcomes you. Dock at a station for contracts, or plot your own course.');save()}else if(p.mission&&!p.mission.terminalClosing&&!wagerIsRunning()&&!bellLeg()&&!bellLandingFlight()&&!step()?.krell&&step()?.kind!=='boardTrial'&&!p.mission.strike&&!boardEscortActive()&&!resumePassageWatch()){
  // A live contract may have progressed through several objectives
  // under the same step. The initial tracker or freight log is behind us.
  if(p.mission.arrest||p.mission.recovery){notify('Flight log restored · Check Orders');return}
  // The receiver, regroup and mine passage share a single step.
  // Keep the radio free for the restored wing call and use the live order.
  if(step()?.president&&p.mission.expeditionState?.leg===step().expedition){
   notify('Flight log restored · '+rescueOrders()[0]);return;
  }
  // A restored wing can be waiting for clearance or already docking.
  // Keep the channel free for Marta and report the current manoeuvre.
  if(step()?.kessel&&p.mission.expeditionState?.leg===step().expedition&&p.mission.system===p.system){
   notify('Flight log restored · '+kesselOrders()[0]);return;
  }
  // The same step covers combat, clearance and landing. Keep the
  // restored radio channel free and use the pilot's current order.
  if(p.mission.expeditionState?.leg===step()?.expedition&&p.mission.system===p.system){
   const orders=step()?.lair?lairOrders:step()?.evac?evacuationOrders:step()?.sphere?sphereOrders:null;
   if(orders){notify('Flight log restored · '+orders()[0]);return}
  }
  const guide=quillFlightGuide();
  // Wick's unattended beacon has no controller. Orders keeps the live
  // docking command, including when Continue restores an active approach.
  if(guide&&step()?.quillRoom==='darkroom')notify('Flight log restored · Wick Sound');
  else say(VoiceBank.restored+' '+(guide?guide.title+' '+controlText(guide.hint):step().text));
 }
}
function gateTravel(dest){if(warp)return;flight.auto=null;flight.cruise=false;sound('jump');warp={age:0,dur:1.25,to:dest};notify('Jump clearance · '+dest)}
function arrive(dest,arrival=null){
 if(p.system==='Leeds'&&dest!==p.system)leaveShiftLine();
 if(arrival&&dest!==p.system)rememberAsterCall();
 // Adopt the surveyed orbit between sectors. Continue must restore the chart
 // an airborne pilot or an already signed contract was actually using.
 if(dest==='Omega-7'&&p.system!==dest&&independentExtractionPilot())p.saffronMiningSurvey=1;
 if(dest==='Leeds'&&p.system!==dest&&p.slot==='classic'&&p.chapter>=13&&p.mission?.source!=='story')p.greyhavenSurvey=1;
 if(dest==='Omicron Gamma'&&p.system!==dest&&!p.mission){p.gammaOrbitSurvey=1;if(p.slot==='free'||p.chapter>=13)p.planetRingSurvey=1}
 if(dest!==p.system){delete p.planetRingVisit;delete p.planetRingVisits;delete p.planetRingBay}
 if(dest!==p.system)rememberCourierPacket(true);rememberRepairShips();const inFlight=mode==='flight',steering=flight.mouseFlight;if(step()?.arrestReceipt)rememberArrest();if(step()?.borderReceipt)rememberBorder();if(dest!==p.system){saveWitness();saveWitnessDeparture()}if(dest!==p.system&&borderActive())failContract('The patrol left the active inspection.');if(dest!==p.system)interruptBoardTrial('Left the race system');if(dest!==p.system&&arrestInDanger())failContract('The prisoner was left in the encounter system.');if(dest!==p.system&&disposalActive())failContract('The cargo flight left the search net.');if(dest!==p.system&&warrantInDanger())failContract('The warrant flight was abandoned before confirmation.');if(dest!==p.system&&strikeActive())failContract('The strike flight lost cover on system departure.');if(dest!==p.system&&boardEscortActive())failContract('The convoy was left behind.');if(dest!==p.system&&recoveryInDanger())failContract('The recovery flight left the active sector.');if(dest!==p.system&&p.mission?.bounty?.active)failContract('Intercept abandoned on system departure.');if(wagerIsRunning()&&dest!==p.system&&wagerState().phase==='lap')wagerLose(true);if(dest!==p.system&&p.mission?.source==='job'&&p.system===p.mission.system&&['assassinate','capture'].includes(step()?.kind))failContract('Search area abandoned before the warrant was secured.');if(dest!==p.system)saveDeployedMines(true);p.system=dest;p.port=null;p.loc=null;if(!p.visited.includes(dest))p.visited.push(dest);const mailPort=secondCopyArrival(dest);
 // The optional round ends with Hearth selected. Leave the pilot free
 // to choose a different berth, just as on a charted local approach.
 const valePort=p.valeCourse&&!p.mission&&routeEnd===dest&&dest==='New York'&&valeRoundAvailable()&&!valeRoundMemory();
 if(valePort)delete p.valeCourse;
 if(routeEnd===dest)routeEnd=null;spawnLocal(false,arrival);flight.mouseFlight=steering;enterFlight(false,false,inFlight);if(p.mission?.system===dest||step()?.arrestReceipt||step()?.borderReceipt)buildStage(true);else{const g=routeTarget()||(mailPort&&laneRoutePort(mailPort))||(valePort&&laneRoutePort('Manhattan'));if(g)focusId=g.id;if(!arrival?.holePassage)say(VoiceBank.arrivalLine(dest),'Ship computer')}refitArrival(dest);save()}
function dockAt(e){if(wagerIsRunning()&&(wagerState().payout||wagerState().regrid||wagerState().closed)&&holdWagerBerth(e))return;observeContact(e,'Landing clearance');interruptBoardTrial('Left the course to land');if(borderActive())failContract('Landing ended the active border watch.');if(arrestInDanger())failContract('The arrest flight was abandoned before pickup.');if(disposalActive())failContract('The cargo flight broke contact while its pursuer landed.');if(warrantInDanger())failContract('The command flight cleared the sector while its pursuer was docked.');if(strikeActive())failContract('The strike flight lost cover when its pilot landed.');if(boardEscortActive())failContract('The escort landed before the freighter docked.');if(recoveryInDanger())failContract('The recovery flight landed before securing the consignment.');if(p.mission?.bounty?.active)failContract('Intercept abandoned on landing.');flight.auto=null;flight.cruise=false;p.port=e.name;
 freightArrival();
 const letterStop=p.secondCopy?.course||p.secondCopy?.berth;
 if(letterStop&&copyStops[letterStop]?.[1]===p.port)cancelSecondCopyCourse();
 delete p.riftPackets;
 if(p.nightRegister)registerLanding();
 if(fennAtCounter())cancelFennCourse();
 if(p.platformHearing&&!p.platformHearing.closed&&p.port!=='Denver')p.platformHearing.away=true;
 if(weighHouseHere()&&chart.selected===e.id)chart.selected=null;
 if(p.mission?.terminalClosing&&!p.mission.terminalClosing.reason&&!p.mission.terminalClosing.reported){delete p.mission.terminalClosing;failContract('The pilot landed before the operation was released.')}
 else terminalPrisonerDock();
 if(p.dispatchRevision||p.arrivalStandings){p.dispatchVisit=(p.dispatchVisit||0)+1;p.dispatchRefresh=boardSeed=0}
 flight.vel=[0,0,0];p.shield=maxShield();p.shieldRecovery=0;log('Docked · '+e.name);sound('dock');
 receiveAsterLots();
 receiveTobinPost(e.name);
 receiveWardPost(e.name);
 receiveLinnetPost(e.name);
 receiveRopePost(e.name);
 receiveGreyfinProof(e.name);
 if(!p.mission&&p.slot==='classic'&&p.chapter===3&&p.system==='New York'&&e.name==='Manhattan'&&!waitingForDeparture()){startMission('story',3);return}
 if(wagerIsRunning()&&wagerState().phase==='lap')wagerLose(true);
 if(wagerIsRunning()&&e.name==='Battleship Wager'&&wagerState().phase==='won')progressStage();
 if(wagerIsRunning()&&e.name==='Battleship Wager'&&wagerState().attempt>2&&wagerState().phase==='retry'){delete p.mission.wagerRace}
 if(step()?.yard&&expeditionLeg()==='yardHome'&&expeditionState().phase==='berth'&&e===yardPort()){
  const arrival=expeditionState().spireArrival;
  if(arrival){
   const heron=yardShip('heron');if(heron){heron.spireFreighter=true;recordSpireFreighter(heron)}
   p.mission.spireRecalled=arrival.calls.slice();paySpireArrival(p.mission);
  }
  finishExpeditionLeg();
 }
 if(step()?.arch&&e===archBerth()){
  if(e.cedarRetreat&&expeditionLeg()==='archAttack'&&p.mission.expeditionState.silverFlight?.battle)p.mission.cedarVisit={location:'corridor'};
  if(expeditionLeg()==='archReturn'){
   const m=p.mission,pending=(m.expeditionCalls||[]).slice();
   if(archTalk[m.archOnAir]?.[1]===radio?.line&&AudioDeck.isSpeaking())pending.unshift(m.archOnAir);
   if(m.expeditionState?.cedarEscort){
    const run=m.expeditionState.cedarEscort;
    pending.push(...run.calls);
   }
   const record=['back','road','hosts','ranks',...cedarHomeCalls,...cedarLandingCalls,'witness','doubt','answer'];
   m.archRecalled=[...new Set(pending.filter(k=>record.includes(k)))];m.expeditionCalls=[];
  }
  finishExpeditionLeg();
 }
 if(step()?.evac&&e===evacBerth())landEvacuationFlight();
 if(step()?.evacRoom&&evacuationRoom()){stationPage('concourse');save();return}
 if(step()?.lair&&e===cellBerth())landLairWing();
 if(step()?.lairRoom&&lairRoom()){stationPage('concourse');save();return}
 if(step()?.president&&e===rescueBerth())landRescueLeg();
 if(step()?.rescueRoom&&presidentialRoom()){stationPage('concourse');save();return}
 if(step()?.kessel&&e===kesselBerth()){rememberKesselCalls();finishExpeditionLeg()}
 if(kesselRoom()&&step()?.kesselRoom){boardNightFerry();stationPage('concourse');save();return}
 if(step()?.archRoom&&archRoom()){stationPage('concourse');save();return}
 if(step()?.yardRoom&&yardRoom()){stationPage('concourse');save();return}
 if(step()?.krell&&e===krellPort()&&['relayRun','refugeRun'].includes(expeditionLeg())&&krellArrived(e.pos,e.r+850))finishExpeditionLeg();
 if(step()?.krellRoom==='refuge'&&p.verdantSurvey&&krellRoom()){showKrellRoom();return}
 if(step()?.krellRoom&&krellRoom()){stationPage('concourse');save();return}
 if(bellRoom()==='mine'){showBellRoom();return}
 if(bellRoom()==='home'){
  const m=p.mission;
  if(m.balancePaid==null){
   m.balancePaid=m.legacyReward??currentDef().reward;
   p.credits+=m.balancePaid;log('Long Measure delivered · '+num(m.balancePaid)+' cr');
  }
  stationPage('concourse');save();return;
 }
 if(wagerRoom()==='winner'&&p.mission.wagerRevision>=3){showWagerRoom();return}
 if(wagerRoom()){stationPage('concourse');save();return}
 if(expeditionRoom()==='darkroom'&&beginWickVisit()){showWickScene();return}
 if(expeditionRoom()==='dig'&&beginGoldenVisit()){showGoldenScene();return}
 if(expeditionRoom()){stationPage('concourse');save();return}
 if(outlawRoom()){if(outlawRoom()==='lantern')recordLanternDeparture();stationPage('concourse');save();return}
 if(atBeckford()){showBeckford();save();return}
 if(atDeparturePad()){showDeparturePad();return}
 if(atCaptainTable()){sunwardFlight().visitedCanteenPort=true;stationPage('concourse');save();return}
 if(p.willardCourse&&!p.mission&&p.chapter===2&&p.port===kadeMeeting().targetName&&p.system===kadeMeeting().system){
  startMission('story',2);return;
 }
 if(atWillardMeeting()){
  if(step().willardMeeting==='moon'&&p.mission.willardRevision>=4)stationPage('concourse');else openWarningRoom();
  save();return;
 }
 if(ashbyAtHearth()){stationPage('concourse');save();return}
 if(p.mission?.system===p.system&&step()?.kind==='dock'&&(step().targetName?e.name===step().targetName:e.id===objectiveId)){if(step().ashbyHandoff){beginCustodyHandoff();return}if(borderDeskReady()||arrestDeskReady()||warrantReceiptReady()||trialDeskReady()||strikeReceiptReady()||courierDeskReady()||step().fieldHandoff||birthdayAtCounter()||atFreightDesk()){stationPage('dispatch');save();return}progressStage();if(mode==='cine'||mode==='station')return}stationPage('concourse');save()}
function launch(borderCleared=false){
 if(finishGreyhavenShop())return;
 if(borderBriefingAvailable()&&borderCleared!==true){stationPage('borderBrief');return}
 if(p.copperWork&&!p.mission)resumeCopperAssignment();
 if((step()?.evacRoom||p.evacDeferred)&&evacuationRoom()){showEvacuationRoom();return}
 if(step()?.lairRoom&&lairRoom()){showLairRoom();return}
 if(vigilOfferPlaying()||step()?.rescueRoom&&presidentialRoom()){showPresidentialRoom();return}
 if(step()?.kesselRoom&&kesselRoom()){showKesselRoom();return}
 if(step()?.archRoom&&archRoom()){showArchRoom();return}
 if(step()?.yardRoom&&yardRoom()){showYardRoom();return}
 if(step()?.krellRoom&&krellRoom()){showKrellRoom();return}
 if(bellRoom()){showBellRoom();return}
 if(wagerRoom()){showWagerRoom();return}
 if(expeditionRoom()){showExpeditionRoom();return}
 if(outlawRoom()){showOutlawRoom();return}
 if(p.recruitment){stationPage(p.recruitment.room);return}
 if(atBeckford()){showBeckford();return}
 if(atDeparturePad()&&p.mission.departure.room!=='ledger'){showDeparturePad();return}
 if(ashbyAtHearth()&&p.mission.ashby?.room&&p.mission.ashby.room!=='bar'){showAshbyRoom();return}
 if(wardOnPad()&&!p.wardReply){
  stationPage('concourse');
  const reply=ui.querySelector('[data-action="wardreply:warn"]');
  reply?.closest?.('.actions')?.scrollIntoView({block:'nearest'});
  reply?.focus?.({preventScroll:true});
  notify('Ward is waiting for your reply on the landing pad.');
  return;
 }
 startHearthSurvey();
 const port0=world.find(e=>e.name===p.port)||world[0];stationTransition('launch',port0,finishLaunch)}
function finishLaunch(announce=false){startChairRun();delete flight.broadcastReturn;flight.vel=V.mul(flight.direction[2],35);flight.speed=35;flight.throttle=35/ship().speed;const departingPatrol=wardOnPad(),departingHearth=p.port==='Manhattan'&&['meet','crossing'].includes(step()?.kind);
 if(p.port==='Manhattan'&&step()?.escapeFlight&&!p.mission.escapeFlight?.launchPilot&&!p.mission.hearthLaunchStandingApplied){
  // The native space-enter action activates general_triggers synchronously after the flyby starts.
  p.mission.hearthLaunchStandingApplied=true;setHearthSecurityStanding(-65);p.rep['Lane Hackers']=20;
 }
 if(p.port==='Mactan Base'&&outlawStage()==='raid'&&p.mission?.outlaw?.ice)recordLanternDeparture();
 const joiningStrider=step()?.kind==='cruiserRun'&&p.port==='California Minor'&&p.copperSurvey;
 if(joiningStrider)beginStriderFlight();
 const leavingPale=p.port==='Willard Research Station'&&step()?.kind==='returnPatrol'&&p.mission.passage?.stationOrders;
 const freightCallback=p.port==='Willard Research Station'&&p.passageStatement&&!p.heardFreightReceipt;
 const roadCall=p.copperWork||((step()?.kind==='witness')?p.mission:null);
 const sunwardCall=p.port==='Manhattan'&&roadCall&&!roadCall.heardSunward;
 if(leavingPale&&!sunwardFlight().shortcut)startReturnShortcut(sunwardFlight(),freightCallback);
 if(departingPatrol)delete p.mission.landingBrief;
 if(atSphereDeck())rememberSphereDeck();
 if(p.port===ferryName&&inLairPocket()&&p.mission.lairChart){
  // Coast clear on the launch impulse, then idle while the wing takes
  // bearings. The pilot can advance the throttle immediately.
  flight.throttle=0;
  // Record the pilot after shopping, while the launch berth is still known.
  const s=lairState();
  delete s.deckPilot;
  save();s.deckPilot=JSON.parse(JSON.stringify(p));
 }
 freightDeparture();
 enterFlight(true);flight.freshStart=true;
 if(!p.mission)beginRaiderWatch();
 if(p.yardCourse&&!p.mission)plotHoshinLanes();
 buildStage(announce||departingPatrol||departingHearth);prepareWagerCall(true);wagerDeparture();
 if(p.ternPost)releaseTern();
 if(p.saffronPatrols?.mailShift)releaseLonghand();
 if(p.box27?.booking!=null)releaseLetterBoat();
 populateNewgateDeparture();populateAsterArrival(flight.pos);populateHudsonArrival(flight.pos);populateFurnaceArrival(flight.pos);populateShelfArrival(flight.pos);populateDriftWatch(flight.pos);populateHollowWatch(flight.pos);
 if(departingHearth&&outboundAshby()&&!p.mission.outbound.met){
  p.mission.outbound.launchFilm=true;maneuver('formation',world.find(e=>e.caseWing&&!e.dead));p.mission.outbound.filmPilot=true;
 }
 if(surveyedBorder()&&passageState().phase==='border'){
  const s=passageState();if(!s.launched){s.launched=true;s.age=0;say(barreraRadio.launch[1],'Kade',2);focusId=objectiveId=borderEntry().id}
 }
 if(joiningStrider){flight.striderHelm=true;const s=sunwardFlight();s.squadron.launchPilot=shortcutCheckpoint();shortcutRadio(s,0)}
 if(leavingPale){
  const s=sunwardFlight();flight.shortcutHelm=true;s.departurePilot=shortcutCheckpoint();shortcutRadio(s,0);
 }
 saveCollarDeparture();saveWickDeparture();if(p.mission?.expeditionState?.prisonEscape)recordPrisonDeparture();
 if(freightCallback&&!leavingPale){p.heardFreightReceipt=true;const [speaker,line]=passageDeskLines[p.passageStatement==='read'?'filed':'kept'];say(line,speaker,1)}if(sunwardCall){roadCall.heardSunward=true;roadCall.copperOnContract=p.mission?.source==='job';say(ClassicStory[2].steps[1].radio,undefined,1)}if(p.launchTarget){if(p.valeCourse&&p.system==='New York')delete p.valeCourse;focusId=world.find(e=>e.name===p.launchTarget&&chartContactVisible(e))?.id||focusId;p.launchTarget=null;if(p.kestrelTable)delete p.kestrelTable.departureTarget;if(p.hearthPost?.card)delete p.hearthPost.card.departureTarget}save();sound('dock')}
function inInteractionRange(e,pos){
 if(surveyedBuiltGate(e))return builtGatePassageClear(e,pos);
 if(surveyedHolePassage(e))return insideHoleDock(e,pos);
 if(twinLaneRelay(e))return dist(pos,texasLaneApproach(e,pos))<=fieldRange(e);
 if(tractorSalvage(e))return dist(tractorOrigin(pos),e.pos)<=tractorReach;
 if(guildMoor(e)||e.wick)return nearBerthEntry(e,pos);
 if(e.recoveryFerry&&p.mission?.expeditionState?.phase!=='reveal')return nearRecoveryFerry(e,pos);
 if(e.cedarRetreat){
  const frame=berthFrame(e),local=localWeaponAxis(V.sub(pos,frame.mouth),frame.basis);
  return nearBerthEntry(e,pos)||local[2]>=0&&local[2]<=145&&Math.hypot(local[0],local[1])<=26;
 }
 if(e.planetRing)return nearBerthEntry(e,pos);
 if(e.landingRing)return dist(pos,e.landingRing)<=150||nearBerthEntry(e,pos);
 return dist(pos,e.pos)<=fieldRange(e)||nearBerthEntry(e,pos);
}
function fieldRange(e){if(tractorSalvage(e))return tractorReach;return e.r+(e.kind==='planet'?140:e.kind==='station'?85:e.kind==='gate'||e.kind==='hole'||e.kind==='lane'?75:e.kind==='salvage'?115:105)}
function navigate(e){
 if(!e||refuseVeilReturn(e))return;
 // The map and the out-of-range interaction also ask to dock. Get a
 // bay assignment before plotting the route, just as the Dock key does.
 // Re-selecting the current autopilot contact still cancels the order.
 if(flight.auto!==e.id&&(e.kind==='planet'||e.kind==='station')&&hasFixedBerth(e))return maneuver('dock',e);
 const hold=heldDockOrder();
 if(hold)delete hold.record[hold.key];
 navigateContact(e);
 if(hold)save();
}
function navigateContact(e){
 delete flight.builtApproach;delete flight.relayApproach;
 if(e.kind==='escort'||e.kind==='traffic')e=patrolFormationLeader(e)||e;
 if(flight.portRequest)clearPortRequest();flight.gateQueued=false;flight.berthQueued=false;flight.localCourse=null;if(e.kind==='enemy'||e.torpedoSerial){focusId=e.id;flight.autoMode='pursuit';flight.auto=flight.auto===e.id?null:e.id;notify(flight.auto?'Target pursuit engaged':'Manual flight');return}if(flight.auto===e.id){flight.auto=null;flight.autoMode=null;flight.cruise=false;notify('Manual flight');return}flight.auto=e.id;flight.autoMode=e.kind==='escort'||e.kind==='traffic'?'formation':'use';focusId=e.id;flight.engineKill=false;notify(e.kind==='escort'?'Joining formation':'Autopilot · '+e.name)}
function interact(e=target()||obj(),auto=false){
 if(e?.acousticArray&&!e.dead&&step()?.kind!=='scan'&&readCarbonArray(e))return;
 if(e?.routeRecorder&&!e.dead&&(step()?.kind==='escort'||e.recorded)&&readRouteRecorder(e))return;
 if(requestOuterLock(e))return;if(e?.dead)return;if(!e){notify('Select a contact with T');return}let d=dist(flight.pos,e.pos);
 if(guildMoor(e)){
  if(!checkDocking(e))return;
  if(inInteractionRange(e,flight.pos))stationTransition('dock',e,()=>dockAt(e));else if(!auto)maneuver('dock',e);
  return;
 }
 if(e.uninhabited||e.gasGiant){
  if(d>(e.surveyRange??(e.neutronStar?9200:e.r+1350))){if(!auto)maneuver('goto',e);return}
  observeContact(e,'Orbital survey');notify(e.name+' surveyed · open Rook’s notebook');return;
 }
 if(e.beckfordFix){if(!auto)maneuver('goto',e);return}
 if(isBorderHardware(e)){if(!auto)scanBorderDevice(e);return}
 if(e.arrestLead||e.arrestRole==='watch'){if(!auto)readArrestLead(e,e.arrestLead?'scan':'interact');return}
 if(e.warrantRole==='lead'){if(!auto)readWarrantLead(e,e.kind==='beacon'?'relay':'interact');return}
 if(e.escortCheckpoint){focusId=escortHauler()?.id;notify('Freight seal checkpoint · scan the lead transport here');return}
 if(strikeScan(e)||scanCourierRelay(e))return;
 if(e.recoveryLog){readRecoveryLog(e);return}
 if(e.surveySite){operateSurvey(e,true);return}
 if(e.yardWatch&&d<=650){signalYardWatch(e);return}
 if(!inInteractionRange(e,flight.pos)&&e.kind!=='traffic'&&e.kind!=='escort'&&e.kind!=='enemy'){if(!auto)navigate(e);return}
 switch(e.kind){
 case 'planet':case 'station':stationTransition('dock',e,()=>dockAt(e),auto&&flight.autoMode==='dock');break;
 case 'gate':case 'hole':case 'lane':
  // A manual gate request within range already has a withdrawal and
  // alignment curve. Let control register the clearance immediately.
  if(!auto&&e.kind==='lane'&&ringIntercept(e,flight))maneuver('dock',e);
  else transitStart(e);
  break;
 case 'wreck':searchWreck(e);break;
 case 'beacon':
  flight.auto=null;
  if(e.claimWreck||e.unreadSeal){scanSealField(e);break}
  if(readCarbonArray(e)||readRouteRecorder(e)||readExchange(e))break;
  if(e.crossingMarker){readCrossingMarker(e);break}
  sound('scan');if(e.wardRig==='berths'||e.wardOpen){notify(e.wardOpen?'Intake log copied · No occupied berths':'No pressure signatures · Scan the intake buoy');break}if(e.weatherRelay&&e.transmitting){notify('Public relay · Archive transmitting');break}if(e.laneJunction){notify(e.name+' · trade lane signal active');break}if(Number.isInteger(e.passageMark)){notify(e.name+' · navigation light operational');break}e.dead=true;if(e.mission&&step()?.kind==='scan')progressStage();break;
 case 'salvage':if(tractorSalvage(e)){startSalvageTractor(e);break}if(e.borderSample){takeBorderSample(e);break}if(e.arrestPod){takeArrestPod(e);break}if(e.disposalCase!==undefined){tractorDisposalCase(e);break}if(e.warrantDrum){recoverWarrantDrum(e);break}if(e.strikeEvidence){takeStrikeBook(e);break}if(e.lairCell){recoverLairCell(e);break}if(e.yardPatient){recoverYardPatient(e);break}if(e.repairSupply){recoverRepairSupply(e);break}if(Number.isInteger(e.equipmentIndex)){recoverEquipment(e);break}if(e.contraband){notify('Destruction order · fire on marked contraband');break}if(e.prisoner){recoverPrisoner(e);break}if(e.mission){if(step()?.livePod){if(!e.rescuePod||recoveringAshby()&&!finishPodRecovery())return;p.mission.prisoner=true}tractorEffect(e);e.dead=true;flight.auto=null;sound('tractor');progressStage()}else recoverCommodity(e);break;
 case 'traffic':case 'escort':case 'enemy':navigate(e);break;
 case 'rock':notify(e.ore===0?e.name+' · no recoverable ore':'Fire on the asteroid to release ore');break;
 case 'ring':if(!auto)navigate(e);break;
 default:break
 }}
function areaTractorCargo(e){return !e.dead&&e.kind==='salvage'&&!e.tractor&&!e.dallasTow&&!demandHasParcel(e)&&inTractorRange(e)}
function areaTractorWreck(e){
 return !e.dead&&e.kind==='wreck'&&!e.havenSection&&!e.salvaged&&!p.discovered?.[e.entry]&&dist(e.pos,flight.pos)<fieldRange(e);
}
function collect(selectedOnly=false){
 if(mode!=='flight'||warp||transit){notify('Tractor unavailable during transit');return}
 (flight.tractorSwitchTime??=[])[selectedOnly?0:1]=simTime;
 if((!selectedOnly||target()?.rescueBoat===2)&&towLittleMay(p.mission?.expeditionState))return;
 if(selectedOnly){
  const e=target();
  if(!e||!['salvage','wreck'].includes(e.kind)){notify('Select cargo or a wreck to tractor');return}
  if(e.dallasTow){notify('Another ship is tractoring this case');return}
  if(!inTractorRange(e)){notify('Selected salvage is outside tractor range');return}
  interact(e);return;
 }
 const parcels=world.filter(areaTractorCargo);
 if(!parcels.length){
  const wreck=world.find(areaTractorWreck);
  if(wreck)searchWreck(wreck);else notify('No salvage in tractor range');
  return;
 }
 for(const parcel of parcels){
  if(mode!=='flight'||!world.includes(parcel))break;
  interact(parcel);
 }
}
function launchBolt(pos,vel,opt){
 const damageOwner=opt.source!=null?combatAttackerId(getE(opt.source)):null;
 bolts.push(Object.assign({pos:pos.slice(),vel:vel.slice(),age:0,ttl:2,damageOwner,missileModel:!!opt.track,missileKind:opt.disrupt?'disruptor':'missile',damage:12,col:'#8be9ff',radius:1.5,who:'player',track:0},opt))}
function burst(pos,color,n=16,force=53){for(let i=0;i<n;i++){let v=V.unit([Math.random()-.5,Math.random()-.5,Math.random()-.5]);debris.push({pos:pos.slice(),vel:V.mul(v,force*(.2+Math.random())),age:0,ttl:.26+Math.random()*.58,col:color,size:2+Math.random()*5})}}
function weaponArcAllows(axis,turret,slot,basis=flight.direction){return turret?V.dot(axis,basis[1])*(slot%2?-1:1)>=-.06:V.dot(axis,basis[2])>=.5}
function consoleBearingReady(axis,desired,range,heldContact){
 const alignment=V.dot(desired,axis);
 if(alignment>=.99996)return true;
 // A held bank can keep firing across the inner half of a nearby
 // silhouette. Point taps and individual component selections stay precise.
 // This only gates the input. The visible barrel still determines the path.
 if(!heldContact||heldContact.trackedGun!=null||alignment<.999||touchShot)return false;
 return (1-alignment*alignment)*range*range<=(heldContact.r*.5)**2;
}
// Weapons are locked in cruise. The sight says so, or a held trigger reads as
// a broken gun.
function cruiseHoldsFire(){
 if(!(flight.cruise||flight.charge>0))return false;
 flight.cruiseShotAt=simTime;return true;
}
function firePrimary(singleMount=null,settled=false,heldContact=null){if(warp||transit||cruiseHoldsFire())return;const timers=flight.gunTimers||(flight.gunTimers=[]),frame=fireFrame(),hull=ship();const firedSounds=new Set();
 // A tracked bank can be full but waiting for a firing solution. Report
 // what held the shot using the same per-muzzle checks as the weapon.
 let trackingWait=null;
 const banks=[{items:p.mounts||[p.gun],turret:false},{items:p.turretMounts||[],turret:true}];
 for(const {items,turret} of banks){if(!turret&&flight.view==='turret')continue;for(let i=0;i<items.length;i++){const g=U.guns[items[i]],key=turret?'t'+i:i;if(!g||!!g.turret!==turret||g.tier>hull.weaponClass||i>=(turret?hull.turrets:hull.mounts)||(singleMount===null?!weaponEnabled(key):String(key)!==singleMount)||(timers[key]||0)>simTime)continue;
 const draw=pilotGunPowerPercent(g,hull);if(flight.energy<draw){flight.gunLimitedAt=simTime;continue}
 const mountPose=playerMountPose(i,turret,g),origin=mountPose.muzzle;
 const solution=aimAt(frame,g,origin);
 if(settled&&solution.blind){
  trackingWait??=solution.outOfRange?'OUT OF RANGE':'ALIGNING GUNS';
  continue;
 }
 if(settled)trackingWait='ALIGNING GUNS';
 const delta=V.sub(solution.hit,origin),desired=V.unit(delta),axis=mountPose.axis;
 if(settled&&!consoleBearingReady(axis,desired,V.len(delta),heldContact))continue;
 // Arc and hull blocking belong to the seat. A taller strut must not change them.
 const {bearing,seatMuzzle}=mountPose,sought=V.unit(V.sub(solution.hit,seatMuzzle));
 if(!weaponArcAllows(sought,turret,i,mountPose.socketBasis)||!weaponArcAllows(bearing,turret,i,mountPose.socketBasis))continue;
 if(turret&&(turretHullMask(ship().model,i,pilotHullScale,localWeaponAxis(bearing,flight.direction))||turretHullMask(ship().model,i,pilotHullScale,localWeaponAxis(sought,flight.direction))))continue;
 markMountFired(flight,key);flight.gunShotAt=simTime;flight.energy-=draw;timers[key]=simTime+1/g.rate;const speed=g.projectileSpeed||600;
 if(g.beam)fireBeam(origin,axis,g,key,mountPose.basis[0],desired,mountPose.shoe);else launchBolt(origin,V.mul(axis,speed),{patrolCrossfire:aimingAtPatrolEnemy(origin,axis,g,null,desired),ttl:g.range/speed,col:g.color,damage:g.damage,shieldDamage:g.shieldDamage,weaponKind:g.kind,radius:1.55,endpoint:V.add(origin,V.mul(axis,g.range))});firedSounds.add(weaponSound(g))}}
 if(firedSounds.size)flight.gunWait=null;
 else if(heldContact&&trackingWait)flight.gunWait={at:simTime,id:heldContact.id,text:trackingWait};
 if(firedSounds.size){for(const kind of firedSounds)sound(kind==='plasma'?'plasma':'laser',{kind,voices:firedSounds.size});wagerWeaponDischarge()}return firedSounds.size>0}
// A lane or a jump flies the ship. Say so when a control has no effect there.
function transitHasHelm(){return transit||warp?(notify(transit?.lane?'Trade lane has the helm · controls return at the exit':'Jump in progress · controls return on arrival'),true):false}
function secondary(){if(mode!=='flight'||transitHasHelm()||cruiseHoldsFire()||flight.missileCD>0)return;if(!U.secondaries[p.secondary]){notify('No launcher fitted');return}if(!p.missiles){notify('Missile rack empty');return}const spec=U.secondaries[p.secondary],t=missileTarget(),status=missileReadiness(t);if(status!=='MISSILE READY'){notify(status);return}
 const launchPosition=missileLaunchPosition(),slot=(flight.rackNext||0)%missileRackCapacity(),reload=secondaryRefire(spec);
 flight.rackShot={slot,time:simTime,secondary:p.secondary,reload};flight.rackNext=(slot+1)%missileRackCapacity();
 p.missiles--;wagerWeaponDischarge();flight.missileCD=reload;
 const railBasis=missileRackFrame().basis,{vel,...flown}=missileFlight(spec,railBasis[2],flight.vel);
 launchBolt(launchPosition,vel,{
  missileModel:true,railBasis,missileIndex:p.secondary,missileKind:spec.kind,
  col:spec.kind==='emp'?'#9aedff':'#ffa664',radius:3.6,damage:spec.damage,shieldDamage:spec.shieldDamage,
  weaponKind:spec.kind==='emp'?'emp':'explosive',track:spec.tracking,lock:t.id,...(sphereInterceptor(t)?{sphereLockRole:t.expeditionRole}:{}),...(t.lanternHeavy?{lanternHeavyLock:t.outlawRole}:{}),patrolCrossfire:aimingAtPatrolEnemy(launchPosition,null,spec,t),
  disrupt:spec.kind==='disruptor',...flown
 });sound('missile',{kind:spec.kind,pan:slot%2?.36:-.36})
}
function useSupply(k){
 if(k==='bot'||k==='bat'){deployRepairSupply(k==='bot');return}
 if(k!=='cm'&&k!=='mine')return;
 const type=k==='cm'?'countermeasure':'mine',field=ordnanceFields[type],spec=hardwareSpec(type);
 if(!p[field]){notify(k==='cm'?'Countermeasures empty':'Mine bay empty');return}
 if(simTime<(flight[type+'Ready']||0))return;
 if(k==='cm'&&spec.cartridge&&(transit||warp)){notify('Dispenser unavailable during transit');return}
 const draw=spec.powerUsage?gunPowerPercent(spec,ship()):0;
 if(flight.energy<draw){notify('Insufficient weapon energy');return}
 flight.energy-=draw;
 const rack=spec.cartridge?ordnanceRack(type):null;
 p[field]--;flight[type+'Ready']=simTime+(spec.refire||0);
 if(rack)flight[type+'Feed']=(flight[type+'Feed']||0)+1;
 if(k==='cm'){deployCountermeasure(null,spec,rack);sound('cm');notify('Countermeasures away')}
 else{
  wagerWeaponDischarge();
  const pos=rack?rack.outlet:forwardPoint(-18),vel=rack?V.add(flight.vel,V.mul(rack.aft,spec.ejection)):V.add(V.mul(flight.vel,.3),V.mul(flight.direction[2],-45));
  add('mine',spec.cartridge||'Proximity mine',pos,{owner:'player',vel,r:spec.cartridge?1.2:4,scale:spec.cartridge?.65:1.8,life:spec.lifetime,mineSpec:spec,armedAt:simTime+(spec.cartridge?0:spec.arming||1.2),safeUntil:simTime+(spec.ownerSafe||0)});
  sound('mine');notify('Mine deployed');
 }
 save();
}
// A hit lights the rim of the view for about a third of a second: shield blue
// while the shield holds, amber once the hull is struck. The middle of the
// view, where the pilot aims, stays clear even under sustained fire.
const hitFlashPeak=.28;
function hitFlashWash(w,h,level=flash,hull=flashHull){
 if(!(level>0))return null;
 const rgb=hull?'255,138,84':'73,152,243',strength=Math.min(hitFlashPeak,level);
 return {inner:Math.min(w,h)*.36,outer:Math.hypot(w,h)*.52,stops:[[0,'rgba('+rgb+',0)'],[.55,'rgba('+rgb+','+(strength*.35).toFixed(3)+')'],[1,'rgba('+rgb+','+strength.toFixed(3)+')']]};
}
function takeHit(n,kind,shieldPower=n,contact=null,exposedBlast=null){
 if(mode!=='flight'||warp||transit?.passagePhase||collectorCameraShot(p?.mission?.outlaw)==='final')return;
 if((p.mission?.expeditionState?.prisonEscape&&expeditionState().phase==='sacrifice'||p.mission?.expeditionState?.prisonReturn&&expeditionState().phase==='reveal')&&rescueCameraActive())return;
 if(exposedBlast&&!exposedBlast()&&!(n>0))return;
 if(flightBroadcastName())leaveFlightBroadcast('hit');
 flight.lastHit=simTime;
 const was=p.shield,gain=pilotDamageGain();
 const shieldDamage=shieldPower*gain*shieldFactor(hardwareSpec('shield').technology,kind);
 p.shield=Math.max(0,was-shieldDamage);shieldCollapsed(was);
 const hullFraction=was<=0?1:shieldDamage>was?1-was/shieldDamage:0;
 const damage=n*gain*hullFraction;
 let hullDamage=damage;
 if(contact?.mount&&was<=0){
  hullDamage=contact.mount.key==='launcher'?damagePilotLauncher(contact.mount,damage,contact.point):damagePilotGun(contact.mount,damage,contact.point);
 }
 if(was>p.shield&&contact?.point)fieldContact(flight,contact.point,3,true);
 if(was>p.shield||hullDamage>0)flight.projectorHitAt=simTime;
 if(hullDamage>0)damageProjector(hullDamage/maxHull());
 p.hull=Math.max(0,p.hull-hullDamage);
 shake=Math.max(shake,.35);flash=Math.min(hitFlashPeak,flash+.1);flashHull=hullDamage>0;sound(was>0?'shield':'hit');
 if(p.hull===0&&!depotFailure('pilot')){flight.auto=null;mode='dead';deathPage()}
}
function hurt(e,damage,shieldDamage,kind,playerCredit=true,patrolCrossfire=false,attacker=playerCredit?'player':null,exposedBlast=null,point=null){
 if(e.outerBattery!=null||e.plasmaBattery)return; // The fixed plinth remains after its fitted gun is destroyed.
 if(e.rescueAttacker&&e.foundryPass!==undefined&&!p.mission?.rescueEngaged)return;
 if(e.yardBattery&&e.depotSlot!=null&&p.mission?.assault?.rally?.surveyed&&!p.mission.assault.engaged)return;
 if(isWalkerRig(e)){if(playerCredit)angerWalkerRig(e);return}
 const selectedHostile=focusId===e.id&&isHostile(e);
 const priorHull=e.health;if(e.dead||e.docked||(e.plasmaGuard||e.colonyWatch!=null||e.ridgePatrol!=null||e.liftRaid!=null||e.gateRaid!=null||e.evacHeavy&&(p.mission?.expeditionState?.ridgeFlight||p.mission?.expeditionState?.liftRun||p.mission?.expeditionState?.gateSortie))&&e.cloak>=.99||e.plasmaBattery&&!isHostile(e)||e.lairFeed&&p.mission?.lairChart&&!plasmaFeedMarked(e)||e.prisonContact!=null&&e.cloak>=.99||(e.frostlineGuard||e.arrayInstallation&&e.frostlinePlatform==null||e.arrayAce)&&!isHostile(e)||e.silverPatrol!=null&&!silverContactHostile(e)||(e.yardScreen||e.heartwaterPlatform)&&!isHostile(e)||e.cobaltInterceptor&&e.krellLeaving||(e.sundialScreen||e.cedarFleet||e.digInterdictor||e.greyhavenExaminer)&&!isHostile(e)&&kind!=='shear-torpedo')return;if(playerCredit&&e.eisenmarkWatch&&(p.mission?.expeditionState?.eisenmarkApproach||p.mission?.expeditionState?.eisenmarkInspection||p.mission?.expeditionState?.forgeConvoy)){
 const approach=p.mission.expeditionState.eisenmarkApproach||p.mission.expeditionState.eisenmarkInspection||p.mission.expeditionState.forgeConvoy;
 if(!approach.challenged){approach.challenged=true;for(const contact of expeditionShips())if(contact.eisenmarkWatch)contact.retaliating=true}
 }if(playerCredit&&e.cedarFleet&&e.expeditionRole.startsWith('rearGun')){const run=expeditionState().cedarFlight;run.gunHits=(run.gunHits||0)+1}if(playerCredit&&e.icePilot)challengeIceWing(e);if(playerCredit&&e.raidPilot&&e.outlawFoe&&!p.mission.outlaw.engaged)armLanternRaid(outlawState());if((e.returnCruiser||e.defenseRole==='guard')&&p.mission?.sunwardFlight?.squadron&&(p.mission.defense?.rosterCleared||step()?.kind==='standDown')){effect3D('shield',e.pos,e.r);return}if(e.awaitingRelief&&e.gunboat){effect3D('shield',e.pos,e.r);return}if(e.huntFreight&&reachPatrol()&&(brasswaterPatrol()||p.mission.hunt?.phase==='signal')){effect3D('shield',e.pos,12);return}if(!playerCredit&&e.watchRole==='survey'&&p.mission?.customs?.phase==='statement'&&p.mission.customs.time<1.5)return;if(e.borderSlot!==undefined)borderShot(e,playerCredit);if(playerCredit&&e.warrantRole)breakWarrantClearance(e);if(playerCredit&&['lead','wing'].includes(e.strikeRole))alertStrikeScreen();if(e.bellFoe&&playerCredit&&p.mission?.bellFlight?.standoff)delete p.mission.bellFlight.standoff;
 const mineFloor=mineHullFloor(e);if(mineFloor&&mineFloor===e.maxHealth){if(e.cloak!==1)effect3D('shield',e.pos,e.r);return}if(e.bellFoe&&playerCredit&&p.mission?.bellFlight?.phase==='challenge'){setBellPhase('battle');bellCall('mayday','help')}if(e.depot){if(playerCredit)warnDepotGunner();effect3D('shield',e.pos,30);return}
 if(exposedBlast&&!exposedBlast()&&!(damage>0))return;
 prepareNpc(e);
 if(playerCredit&&e.openingWatch>simTime&&damage>0){
  e.fire=Math.min(e.fire,.62);
  delete e.openingWatch;
 }
 if(playerCredit&&!e.structure&&!e.capital)e.returnFireUntil=simTime+6;if(playerCredit&&e.returnPilot&&p.mission?.sunwardFlight?.phase==='hails'){p.mission.firstShot=true;flight.broadcastReturn={age:0,started:simTime,cam:renderer.cam};setReturnPhase('combat');returnCall('weapons')}if(playerCredit&&!(patrolCrossfire&&patrolWingmate(e))&&!isHostile(e)&&!emptyArrestHull(e)&&!e.foundryWard&&!striderAlly(e)&&!(e.caseWing&&surveyedCustody())&&!(e.watchRole==='survey'&&p.mission?.customs?.phase==='disable')){recordAggression(e);e.retaliating=true;} shieldDamage=(shieldDamage??damage)*shieldFactor(e.shieldType,kind);const shield=e.shield||0,hull=e.health;if(kind==='zone')e.health-=damage;else{e.shield=Math.max(0,shield-(shieldDamage||damage));if(e.shield<=0)e.health-=damage*(shield?Math.max(0,1-shield/(shieldDamage||damage)):1)}if(e.huntRole==='ashby'&&surveyedPursuit())ashbyDamage(e);if(e.health>0&&e.health<=e.maxHealth*.5&&e.watchRole==='survey'&&surveyedRedMesa()&&p.mission?.customs?.phase==='disable'){acceptSurveySurrender(e);return}if(playerCredit&&e.witnessDeparture)challengeDepartingWitness(e);
 // Strider loses his approach protection on reaching the station. Kade
 // retains the original ten-percent minimum against ordinary combat damage.
 if(p.mission?.sunwardFlight?.squadron&&(e.returnRole==='kade'||e.returnRole==='cruiser0'&&!p.mission.defense?.flagOnScene)){
  e.health=Math.max(e.health,Math.min(hull,e.maxHealth*.1));
  e.shield=Math.max(e.shield,Math.min(shield,e.maxShield*.1));
 }
 if(e.escortFit)collapseSphereEscortShield(e);
 else if(e.writFit||e.cutterFit||e.lanternHeavy||e.commandFit||patrolDefenderFit(e))collapseNpcField(e,e.writShield||e.cutterShield||e.lanternHeavy?.field||patrolDefenderFit(e)?.field||e.commandFit.field);
 if(mineFloor)e.health=Math.max(mineFloor,e.health);
 if(!playerCredit&&(e.foundryWard||e.patrolRole==='ward'&&p.mission?.assault?.rally?.wings&&p.mission.assault.engaged))
  e.health=Math.max(e.health,Math.min(priorHull,e.maxHealth*.099));
 const archRun=p.mission?.expeditionState;
 if(archRun?.innerFlight&&e.innerSlot&&e.innerGroup==null)e.health=Math.max(e.health,e.maxHealth*.05);
 if(archRun?.outerFlight&&e.outerSlot&&e.outerPair==null)e.health=Math.max(e.health,e.maxHealth*(e.expeditionRole==='orrel'?.9:.01));
 if(archRun?.gateSortie&&e.sortieSlot&&e.sortiePair==null)e.health=Math.max(e.health,e.maxHealth*(archRun.gateSortie.clock-(archRun.gateSortie.departAt??Infinity)>=15?.9:.01));
 if(archRun?.liftRun&&(e.evacTransport||e.expeditionRole==='kade'||e.liftWing===6||[1,2].includes(e.liftWing)&&!e.passSlot))e.health=Math.max(e.health,e.maxHealth*.9);
 if(archRun?.ridgeFlight){
  if(['ward','kiln','kade'].includes(e.expeditionRole))e.health=Math.max(e.maxHealth*.9,e.health);
  if(!playerCredit&&e.expeditionRole==='flagship')e.health=Math.max(Math.min(priorHull,.9*e.maxHealth),e.health);
 }
 if(archRun?.colonyRescue&&['ward','kade','otto'].includes(e.expeditionRole))e.health=Math.max(e.maxHealth*.01,e.health);
 if(archRun?.plasmaWatch&&['kade','ward'].includes(e.expeditionRole))shellWingDamage(archRun,e,priorHull,shield);
 if(archRun?.prisonReturn&&['kade','ward'].includes(e.expeditionRole))e.health=Math.max(e.health,Math.min(priorHull,e.maxHealth*.9));
 if(archRun?.prisonReturn&&e.recoveryCapital)e.health=Math.max(e.health,1);
 if(archRun?.prisonEscape&&e.expeditionRole==='tender')prisonHullHit(e,archRun);
 if(archRun?.prisonEscape&&(['kade','ward','strider','selvedge0','cruiserEscort0'].includes(e.expeditionRole)||
   e.expeditionRole==='tender'&&archRun.prisonEscape.blockedAt==null||e.prisonBlockship))e.health=Math.max(e.health,e.maxHealth*.9);
 if((archRun?.vigilArray||archRun?.prisonArrival||p.vigilSurvey&&['rescueDeparture','rescueAmbush','rescueShortcut'].includes(archRun?.leg))&&['ward','kade'].includes(e.expeditionRole))e.health=Math.max(e.health,e.maxHealth*.9);
 if((archRun?.vigilAmbush||archRun?.vigilFold||archRun?.vigilArray||archRun?.prisonArrival)&&e.watchSlot===0||(archRun?.vigilArray||archRun?.prisonArrival)&&e.rescueCapital&&!e.expeditionFoe)e.health=Math.max(e.health,e.maxHealth*.9);
 if(e.veilSlot!=null&&(archRun?.veilDeparture||archRun?.leg==='kesselVeil')&&
    (e.veilSlot<2||!archRun.veilFleet?.engaged))e.health=Math.max(e.health,e.maxHealth*(e.veilSlot===0?.3:e.veilSlot===1?.5:.9));
 if(archRun?.tidalFlight&&e.expeditionRole==='otto')e.health=Math.max(e.health,e.maxHealth*.8);
 if(archRun?.forgeSortie)forgeHullDamage(e,archRun,kind,point,priorHull,shield,playerCredit);
 if(kind!=='yard-fuse'&&archRun?.forgeSortie&&['survey','inbound'].includes(archRun.phase)&&Object.hasOwn(forgeEntryDelays,e.expeditionRole))e.health=Math.max(e.health,e.maxHealth*(e.expeditionRole.startsWith('rebel')?.99:.5));
 if(archRun?.amberDefense&&e.expeditionRole==='otto')e.health=Math.max(e.health,e.maxHealth*.9);
 if(archRun?.cedarEscort&&e.cedarPilot&&!e.cedarSlot)e.health=Math.max(e.health,e.maxHealth*.9);
 if(e.expeditionRole==='onda'&&(archRun?.archDeparture||archRun?.silverFlight))e.health=Math.max(e.maxHealth*.9,e.health);
 if(archRun?.silverFlight?.battle&&e.expeditionRole)applySilverBattleHit(e,archRun,damage);
 else if(archRun?.silverFlight&&(e.expeditionRole==='first0'||e.expeditionRole==='relief0'&&archRun.phase!=='siege'&&archRun.phase!=='berth'))e.health=Math.max(e.maxHealth*.99,e.health);
 if(outlawStage()==='siege'&&p.mission.outlaw?.collector){
  let minimum=0;
  if(e.collectorCruiser&&(!p.beckfordDestroyed||e.passSlot===2))minimum=.6;
  if(e.outlawRole==='kade')minimum=p.beckfordDestroyed?1:.1;
  if(minimum){
   e.health=Math.max(e.health,Math.min(hull,e.maxHealth*minimum));
   e.shield=Math.max(e.shield,Math.min(shield,e.maxShield*minimum));
  }
 }
 if(e.cedarIndependentFeed!=null)(p.cedarFeedDamage??={})[e.cedarIndependentFeed]=e.health<=0?{down:true}:{health:e.health,shield:e.shield};
 if(e.spireFreighter)recordSpireFreighter(e);
 if(e.lensLookout||e.rift41Lookout)recordRegionalLookout(e);
 if(e.shelfBattery&&!e.rockPlatform)(p.shelfBatteries??={})[e.name]=e.health<=0?{down:true}:{health:e.health,aggressed:e.aggressed,retaliating:e.retaliating};
 if(e.spireBattery)(p.spireBatteries??={})[e.spireBattery]=e.health<=0?{down:true}:{health:e.health,shield:e.shield};
 if(e.newgatePost&&e.health<=0)(p.newgatePolice??={})[e.newgatePost]={down:true};
 if(e.verdantBattery)(p.verdantBatteries??={})[e.verdantBattery]=e.health<=0?{down:true}:{health:e.health,shield:e.shield,aggressed:e.aggressed,retaliating:e.retaliating,...(e.fittingHealth&&{fittingHealth:{...e.fittingHealth}})};
 if(e.frostlinePlatform!=null)(p.frostlinePlatforms??={})[e.frostlinePlatform]=e.health<=0?{down:true}:{health:e.health,shield:e.shield};
 if(e.iceBattery!==undefined)(p.lanternBatteries??={})[e.iceBattery]=e.health<=0?{down:true}:{health:e.health,aggressed:e.aggressed,retaliating:e.retaliating,...(e.fittingHealth&&{fittingHealth:{...e.fittingHealth}})};
 if(e.raidPilot&&e.outlawRole==='kade')e.health=Math.max(e.health,e.maxHealth*.1);
 if(e.icePilot||e.lanternGuide)protectIceHull(e,hull);
 if(p.riftSurvey&&p.mission?.expeditionState?.leg==='field'&&p.mission.expeditionState.glassContact&&e.expeditionRole==='kade')e.health=Math.max(e.health,e.maxHealth*.10);
 if(e.expeditionRole==='flag'&&p.mission?.expeditionState?.margravineRun)e.health=Math.max(1,e.health);
 if(e.greyhavenSurrender!=null&&p.mission?.greyhavenWing)e.health=Math.max(e.health,e.maxHealth*.1);
 if(e.hiddenDefector&&p.mission?.expeditionState?.wickReturn)e.health=Math.max(e.health,e.maxHealth*.1);
 if((p.mission?.expeditionState?.escapeCollar||p.mission?.expeditionState?.wickAssault)&&['kade','senet'].includes(e.expeditionRole))e.health=Math.max(e.health,e.maxHealth*.1);
 if(p.hearthSurvey&&e.escapeRole)protectCordonHull(e,priorHull);
 if((e.witnessRole==='navy0'||e.witnessDeparture==='navy0')&&e.health<=e.maxHealth*.98){e.health=0;if(e.witnessDeparture)dropRellTurret(e)}
 if(e.feedIndex!=null&&playerCredit&&hull>e.health&&e.health>0)overloadOuterFeed(e);
 recordCombatDamage(e,attacker,Math.max(0,shield-e.shield)+Math.max(0,hull-Math.max(0,e.health)));
 if(e.health>0){
  if(point)vesselImpactLight(e,point,shield>e.shield,hull>e.health);
  else{effect3D('shield',e.pos,12);burst(e.pos,'#9ee4ff',3,18)}
  return;
 }
 const selected=target(),oldObjective=objectiveId,hostile=selected===e?selectedHostile:isHostile(e),mission=p.mission,previousStep=mission?.step;
 destroyShip(e,playerCredit);
 if(hostile&&mode==='flight'&&p.mission===mission&&mission?.step===previousStep)
  handOffLostTarget(e,selected,oldObjective);
}
function destroyShip(e,playerCredit){
 if(e.registerHull!=null&&registerReceptionLeg()){
  effect3D('detonation',e.pos,45);soundAt('explosion',e.pos,{size:45});
  retryRegisterFleet(e);return;
 }
 if(e.cedarHaul?.pump)loseShiftCase(e);
 if(e.chairRun&&p.chairRun?.phase==='flight'){closeChairRendezvous();p.chairRun.phase='lost'}
 if(e.fennPilot)failContract('Merrit’s beacon is down. Rescue is on its way.');
 if(e.hearthPacket)losePost();
 if(e.searchFor){
  const watch=p.foundryWrecks[e.searchFor].watch;
  watch.lost=true;delete watch.ship;
  notify(e.name+' lost · send any remaining fixes to the yard.',4500);
 }
 if(e.pittsburghSlot!=null&&p.mission?.pittsburghCargo)p.mission.pittsburghCargo.ships[e.pittsburghSlot]={lost:true};
 // Cargo is valued at destruction, before a bounty or a mission payout changes the pilot’s worth.
 if(playerEarnedPhantomLoot(e))e.salvageWorth=nearbyPilotWorth(e);
 e.dead=true;releasePatrolLeader(e);if(e.foundryWard){retryFoundryConvoy(e.name);return}if(e.wagerWing&&p.mission?.wagerRace?.rangeWing?.[e.wagerWing])p.mission.wagerRace.rangeWing[e.wagerWing].gone=true;if(e.escortRaider!==undefined&&p.mission?.escortRun)p.mission.escortRun.ships[e.escortRaider]={down:true};if(e.wagerPlatform!==undefined){(p.wagerRangeWrecks??=[]).push(e.wagerPlatform);save()}if(playerCredit&&e.faction)changeReputation(e.faction,factionEvent(e.faction,0,-2),'Ship destroyed');const blastSize=e.capital?115:e.structure?76:e.scale>4.5?54:35;
 if(!e.kesselHull||!forgeShellAvailable(p.mission?.expeditionState?.forgeSortie)){
  effect3D('detonation',e.pos,blastSize);burst(e.pos,'#ff9a4c',32,65);
 }
 soundAt('explosion',e.pos,{size:blastSize});if(e.warrantRole==='lead'&&warrantLoss(e,playerCredit)||bellLoss(e,playerCredit)||expeditionLoss(e,playerCredit)||outlawLoss(e,playerCredit)||escapeLoss(e,playerCredit)||defenseLoss(e,playerCredit)||returnLoss(e,playerCredit)||passageLoss(e,playerCredit)||witnessLoss(e,playerCredit)||retryAshbyContact(e)||retryTaggedFreight(e)||resetWatch(e))return;
 if(e.terminalSupportSlot!=null){loseTerminalSupport(e);save();return}
 if(e.watchRaider)dropStorySalvage(e,'watch',e.watchRole);
 if(firstWatchLoss(e)){
  if(e.ironmereScavenger)dropIronmereWreck(e,playerEarnedPhantomLoot(e));
  else if(!e.watchRaider&&playerEarnedPhantomLoot(e)){dropShipEquipment(e);dropPhantomLoot(e)}
  if(playerCredit){
   p.kills++;
   if(!(p.mission?.def?.terminal&&e.mission&&e.kind==='enemy'&&e.faction===p.mission.def.targetFaction)){
    const award=raiderBounty(e);p.credits+=award;
    if(p.freightBill&&!p.freightBill.destination)p.freightBill.awards+=award;
   }
  }
  if(!e.watchRaider)dropNpcCargo(e);
 }
 if(e.rescueAttacker&&p.mission?.rescueContacts)p.mission.rescueContacts[e.rescueSlot]={lost:true};if(huntLoss(e)||watchRaiderLost(e)||custodyLoss(e))return;if(e.patrolRole)patrolLoss(e);else if(e.pursuer!==undefined&&p.mission?.convoy){p.mission.convoy.down.push(e.pursuer);save()}else if(e.isarKey)recordIsarLoss(e);else if(depotRallyLoss(e))return;else if(e.searchWing&&p.mission?.assault){p.mission.assault.wingLost=true;save()}else if(Number.isInteger(e.depotSlot))recordDepotLoss(e);else if(borderLoss(e)||arrestLoss(e,playerCredit)||disposalLoss(e)||warrantLoss(e,playerCredit)||strikeLoss(e)||recoveryLoss(e)||bountyLoss(e)||contractTargetDestroyed(e)){}else if(e.mission&&(step()?.kind==='kill'||e.rescueAttacker&&step()?.kind==='rescue'))progressStage();
}
function segmentGap(a,b,point){const ab=V.sub(b,a),q=clamp(V.dot(V.sub(point,a),ab)/(V.dot(ab,ab)||1),0,1);return dist(V.add(a,V.mul(ab,q)),point)}
function respawn(){
 if(p.mission?.passage?.depotLoss&&passageWatch()){retryDepot();return}
 if(p.mission?.expeditionState?.innerCheckpoint){retryExpeditionFlight('innerCheckpoint');return}if(p.mission?.expeditionState?.outerCheckpoint){retryExpeditionFlight('outerCheckpoint');return}if(p.mission?.expeditionState?.sortieCheckpoint){retryExpeditionFlight('sortieCheckpoint');return}if(p.mission?.expeditionState?.liftCheckpoint){retryExpeditionFlight('liftCheckpoint');return}if(p.mission?.expeditionState?.ridgeCheckpoint){retryExpeditionFlight('ridgeCheckpoint');return}if(p.mission?.expeditionState?.colonyCheckpoint){retryExpeditionFlight('colonyCheckpoint');return}if(p.mission?.expeditionState?.coreCheckpoint){retryExpeditionFlight('coreCheckpoint');return}if(p.mission?.expeditionState?.homeCheckpoint){retryExpeditionFlight('homeCheckpoint');return}if(p.mission?.expeditionState?.prisonGateCheckpoint){retryPrisonGate();return}if(p.mission?.expeditionState?.prisonCheckpoint){retryExpeditionFlight('prisonCheckpoint');return}if(p.mission?.expeditionState?.frostlineCheckpoint){retryExpeditionFlight('frostlineCheckpoint');return}if(p.mission?.expeditionState?.tidalCheckpoint){retryExpeditionFlight('tidalCheckpoint');return}if(p.mission?.expeditionState?.forgeCheckpoint){retryExpeditionFlight('forgeCheckpoint');return}if(p.mission?.expeditionState?.amberCheckpoint){retryExpeditionFlight('amberCheckpoint');return}if(p.mission?.expeditionState?.inspectionCheckpoint){retryExpeditionFlight('inspectionCheckpoint');return}if(p.mission?.expeditionState?.eisenmarkCheckpoint){retryExpeditionFlight('eisenmarkCheckpoint');return}if(p.mission?.expeditionState?.veilBattleCheckpoint){retryExpeditionFlight('veilBattleCheckpoint');return}if(p.mission?.expeditionState?.veilCheckpoint){retryExpeditionFlight('veilCheckpoint');return}if(p.mission?.expeditionState?.cedarEscapeCheckpoint){retryExpeditionFlight('cedarEscapeCheckpoint');return}if(p.mission?.expeditionState?.silverCheckpoint){retryExpeditionFlight('silverCheckpoint');return}if(p.mission?.expeditionState?.heartwaterCheckpoint){retryExpeditionFlight('heartwaterCheckpoint');return}if(p.mission?.expeditionState?.serpentCheckpoint){retryExpeditionFlight('serpentCheckpoint');return}if(p.mission?.expeditionState?.verdantCheckpoint){retryExpeditionFlight('verdantCheckpoint');return}if(p.mission?.expeditionState?.fieldCheckpoint){retryExpeditionFlight('fieldCheckpoint');return}if(p.mission?.expeditionState?.hollowCheckpoint){retryExpeditionFlight('hollowCheckpoint');return}if(p.mission?.expeditionState?.cedarCheckpoint){retryExpeditionFlight('cedarCheckpoint');return}if(p.mission?.expeditionState?.driftCheckpoint){retryExpeditionFlight('driftCheckpoint');return}if(p.mission?.bellFlight?.returnEntry&&(bellLeg()==='inbound'||bellLandingFlight())){retryGreyhavenConvoy();return}if(p.mission?.bellFlight?.windowEntry){retryBellWindow();return}if(bellLeg()==='station'&&p.mission.bellFlight?.recorder){retryMineApproach();return}if(wagerIsRunning()&&wagerState().closed){retryWagerEntry();return}if(wagerIsRunning()&&wagerState().payout){retryWagerPayout();return}if(p.mission?.expeditionState?.margravineCheckpoint){retryExpeditionFlight('margravineCheckpoint');return}if(p.mission?.expeditionState?.wickCheckpoint){retryExpeditionFlight('wickCheckpoint');return}if(p.mission?.expeditionState?.digCheckpoint){retryDigApproach();return}if(outlawStage()==='raid'&&p.mission.outlaw?.raid){retryLanternRaid();return}if(outlawStage()==='hunters'&&p.mission.outlaw?.ice?.checkpoint){retryIceInterception();return}if(outlawStage()==='siege'&&p.mission.outlaw?.collector?.checkpoint){retryCollectorSiege();return}if(step()?.escapeFlight&&p.mission.escapeFlight?.academyCheckpoint){retryAcademy();return}if(cordonCheckpoint()){retryCordon();return}if(step()?.kind==='stationDefense'&&p.mission?.defense?.entryPilot){restartDefense('Pilot recovered');return}if(step()?.kind==='cruiserRun'&&p.mission.sunwardFlight?.squadron){retryStriderFlight();return}if(surveyedPursuit()&&p.mission.recoveryCheckpoint){retryAshbyRecovery();return}if(borderActive()||p.mission?.border?.result)failContract('The patrol lost its inspection record.');if(arrestInDanger())failContract('The arrest flight lost its pilot.');if(disposalActive())failContract('The disposal commission lost its pilot.');if(warrantInDanger()||p.mission?.warrant?.aboard)failContract('The warrant evidence was lost with its pilot.');if(strikeActive()||p.mission?.strike?.book)failContract('The installation commission was lost with its pilot.');if(courierLoad())failContract('The insured dispatch was lost with its ship.');if(boardEscortActive())failContract('The convoy lost its escort.');if(recoveryInDanger()||p.mission?.recovery?.aboard?.length)failContract('The recovery ship was lost.');if(p.mission?.bounty?.active)failContract('Pilot incapacitated during the intercept.');if(['assassinate','capture'].includes(step()?.kind)||p.mission?.prisoner)failContract('Pilot incapacitated. Warrant cancelled.');p.hull=maxHull();p.projectorIntegrity=1;p.shield=maxShield();p.shieldRecovery=0;p.credits=Math.max(0,p.credits-250);p.loc=null;p.port=null;const rescueRace=wagerIsRunning()&&wagerState().phase!=='won';
 if(rescueRace){const s=wagerState();if(s.phase==='lap')s.attempt++;s.phase='retry';s.time=0;delete s.motion;delete s.rivalPos}
 const pickup=depotPickupPoint();
 if(radio?.orderBook&&radio.orderBook===p.mission?.isar?.channel){
  rememberFlightOrderRecording();AudioDeck.stopVoice();radio=null;
 }
 spawnLocal();enterFlight();if(rescueRace)flight.pos=V.add(laneRoutePort('Battleship Wager').pos,[130,80,210]);
 if((step()?.evac||step()?.sphere)&&p.system===p.mission.system){const s=expeditionState();flight.pos=(s.protected?.point||s.origin||cellColony).slice()}
 if(p.mission?.lairRevision&&expeditionLeg()&&p.system===p.mission.system){
  const s=lairState();flight.pos=(s.checkpoint||(s.leg==='cellRaid'?V.add(cellDrop(),[0,110,190]):cellExit)).slice();
 }
 buildStage(!pickup);
 if(pickup)recoverDepotPilot(pickup);
 // A new flight, so the next raider allows time to get under way.
 if(!p.mission)spawnClock=Math.max(spawnClock,60);
 save();notify('Rescue complete · 250 cr recovery fee')}
// The original 31 flyable frames share a five-second engine spool.
const engineCruiseChargeTime=5;
function adjustPilotThrottle(value){
 if(!transit&&!warp&&!flight.sequence&&heldDockOrder())manualFlight();
 flight.throttle=clamp(value,0,1);
 flight.engineKill=false;
 if(flight.throttle===0){flight.charge=0;flight.cruise=false}
}
function foundersSpeedLimit(){
 return (flyingOpenHeat()||wagerIsRunning()&&wagerState().phase==='lap')&&foundersRace();
}
function pilotSpeedReading(f=flight){
 const speed=transit?.lane||!f.direction||!f.vel?f.speed:V.dot(f.vel,f.direction[2]);
 if(Math.abs(speed)<1)return Math.abs(speed)>1e-5?Math.sign(speed):0;
 return Math.trunc(speed);
}
// The normal speed tape is signed along the nose. Resolve the remaining
// motion in the banked ship frame so a sideways coast never looks stopped.
function pilotDriftReading(f=flight){
 if(!f.engineKill||f.boost||f.sequence||f.auto||transit||!f.direction||!f.vel)return '';
 const x=V.dot(f.direction[0],f.vel),y=V.dot(f.direction[1],f.vel);
 const slip=Math.round(Math.hypot(x,y));
 if(slip<2)return '';
 const octant=(Math.round(Math.atan2(y,x)*4/Math.PI)+8)%8;
 return '→↗↑↖←↙↓↘'[octant]+' '+slip+' m/s';
}
function pilotDriveRecord(){
 const f=flight;return {vel:f.vel.slice(),throttle:f.throttle,thruster:f.thruster,engineKill:f.engineKill,cruise:f.cruise,charge:f.charge};
}
function manualChartMark(e){
 return e&&!e.mission&&!e.dead&&!e.docked&&(e.waypointKey!=null||e.kind==='wreck'&&e.outerWreck&&locationKnown(e)||e.chalkCamera||e.clockField||e.ivoryCamera||['gate','hole','station','planet','lane'].includes(e.kind));
}
function savedManualDrive(){
 const f=flight;
 if(p.port||!['flight','menu'].includes(mode)||f.auto||f.sequence||warp||transit)return {};
 const manualDrive=pilotDriveRecord(),mark=target();
 if(!p.mission&&manualChartMark(mark)){
  manualDrive.system=p.system;manualDrive.focus=chartHelmContact(mark);
 }
 return {manualDrive};
}
function restoreManualDrive(d){
 if(!Array.isArray(d?.vel)||d.vel.length!==3||!d.vel.every(Number.isFinite)||![d.throttle,d.thruster,d.charge].every(Number.isFinite))return;
 Object.assign(flight,{vel:d.vel.slice(),speed:V.len(d.vel),throttle:clamp(d.throttle,0,1),
  thruster:clamp(d.thruster,0,100),engineKill:d.engineKill===true,cruise:d.cruise===true,charge:clamp(d.charge,0,engineCruiseChargeTime)});
}
function toggleCruise(){if(warp||transit||mode!=='flight')return;if(p.cruiseDisabled>0){notify('Cruise offline · '+Math.ceil(p.cruiseDisabled)+' seconds');return}if(heldDockOrder())manualFlight();flight.auto=null;flight.engineKill=false;if(flight.cruise||flight.charge){flight.cruise=false;flight.charge=0;notify('Cruise disengaged')}else{flight.charge=engineCruiseChargeTime;notify('Charging cruise engines')}}
function sensedHostiles(){
 return world.filter(e=>isHostile(e)&&!passageFreight(e)&&!(e.cloak>=.99)&&sensorVisible(e));
}
// Story ships whose hull can fall no further. Another round does nothing.
function spentShip(e){
 return !!e&&(!!e.recoveryCapital&&e.health<=1||!!e.prisonBlockship&&e.health<=e.maxHealth*.9+.5);
}
function nearestCombatTarget(contacts=sensedHostiles()){
 contacts=contacts.filter(e=>!spentShip(e));
 // A short window to intercept. Preserve the mission designation for N
 // while the nearest-hostile control can acquire a round crossing our nose.
 const marked=nearest(contacts.filter(contactObjective));
 const incoming=nearest(contacts.filter(e=>e.torpedoSerial));
 if(incoming&&dist(incoming.pos,flight.pos)<=gun().range&&(!marked||dist(incoming.pos,flight.pos)<dist(marked.pos,flight.pos)))return incoming;
 if(registerProtectionLeg()){
  const raider=contacts.find(e=>e.registerRaider);
  if(raider)return raider;
 }
 // Once the convoy's disruptor is down, the next marked fighter can
 // be kilometres away. R follows the nearest ship. N keeps the order.
 if(marked?.returnPilot||
    (marked?.bellFoe&&!marked.gunboat&&longMeasureWatch())||
    (p?.mission?.passage?.phase==='fight'&&passageWatch()))
  return nearest(contacts.filter(isFlightVessel))||marked;
 const s=p.mission?.expeditionState;
 // Shear is handling the flagship. R picks up the fighters making a
 // pass at us. N and the Orders panel still designate the command ship.
 if(s?.phase==='fleet'&&s.fieldDeparture?.battle&&marked?.sundialScreen){
  const attacker=nearest(contacts.filter(sundialInterceptor));
  if(attacker&&dist(attacker.pos,flight.pos)<dist(marked.pos,flight.pos))return attacker;
 }
 // The returning carrier handles the cruisers. Keep R and the cockpit
 // escort action on fighters during the short window before her reveal.
 if(recoveryDefense(s)){
  const fighter=nearest(contacts.filter(e=>e.recoveryPursuit));
  if(fighter)return fighter;
 }
 // Both blockade ships stay marked for identification. During the evacuation
 // the escort can actually draw the fighters off Downriver.
 if(marked?.prisonBlockship&&s?.prisonEscape&&(s.phase==='blockade'||s.phase==='evacuate')){
  const pursuit=contacts.filter(nearbyPrisonFighter);
  if(pursuit.length){
   const tender=expeditionShip('tender');
   return (tender&&nearest(pursuit.filter(e=>prisonPursuitTarget(e)===tender)))||nearest(pursuit);
  }
 }
 return marked||nearest(contacts.filter(isFlightVessel))||incoming;
}
function handOffLostTarget(lost,selected,oldObjective){
 const assigned=target();
 let next;
 if(selected===lost){
  // A mission can explicitly select a new contact, including an ejected pilot.
  const valid=assigned&&!(assigned.cloak>=.99)&&sensorVisible(assigned);
  if(valid&&assigned.id!==oldObjective)return;
  next=nearestCombatTarget()||(valid?assigned:null);
 }else{
  // Some kill counters also assign their next enemy to the target display.
  // Keep a separate manual selection (or a cleared display) during that fight.
  if(assigned===selected||assigned&&assigned.id!==oldObjective&&!isHostile(assigned))return;
  if(selected&&(getE(selected.id)!==selected||selected.cloak>=.99||!chartContactVisible(selected)))return;
  next=selected;
 }
 const id=next?.id??null;
 if(focusId===id)return;
 focusId=id;
 if(p.mission)save();
}
function findTarget(enemyOnly=false,direction=enemyOnly?0:1){
 const contacts=enemyOnly?sensedHostiles().filter(e=>!spentShip(e)):world.filter(e=>e.kind!=='rock'&&sensorVisible(e));
 let selected;
 if(direction===0){
  // The wall and city mark stationary power sources as enemies. Give R
  // the close attacker on the radio strip. N and automatic handoffs
  // retain the mission contact when the pilot wants the next supply.
  const incoming=enemyOnly&&(outerSphereActive()||innerSphereActive())&&nearest(contacts.filter(radioThreat));
  selected=incoming||(enemyOnly?nearestCombatTarget(contacts):nearest(contacts));
 }
 else if(contacts.length){
  const current=contacts.findIndex(e=>e.id===focusId);
  const next=current<0?(direction>0?0:contacts.length-1):(current+direction+contacts.length)%contacts.length;
  selected=contacts[next];
 }
 if(!selected){notify('Sensors clear');return}
 focusId=selected.id;notify(selected.name,1200);
}
function clearFlightTarget(){focusId=null;notify('Target cleared',1200)}
function scanTarget(){
 flight.scanSwitchTime=simTime;
 const t=target();if(!t){notify('Select a contact first');return}
 if(t.wreckLead){readWreckLead(t);return}
 if(reliefScan(t)||scanYardBell(t)||scanIvoryMark(t)||scanChalkMark(t)||scanClockField(t))return;
 if(t.watchAddress){signalYardWatch(t);return}
 if(!hasShipManifest(t)||inInspectionRange(t)){
  if(scanBorderDevice(t)||readArrestLead(t,'scan')||scanDisposalCase(t))return;
  if(t.warrantRole==='lead'&&t.kind==='beacon'&&readWarrantLead(t,'relay'))return;
  if(strikeScan(t))return;
 }
 if(readCarbonArray(t)||readRouteRecorder(t)||readExchange(t))return;
 if(t.kind==='brokenRelay'&&startWinterScan(t))return;
 if(t.fennPilot){scanFenn(t);return}
 if(stampPostcard(t))return;
 if(t.kind==='wreck'&&(copyLampTrace(t)||scanOrderTrack(t)||scanBreakfastSlip(t)))return;
 if(t.foundryWreck){scanFoundryBeacon(t);return}
 if(t.havenSection){inspectHavenSection(t);return}if(t.alborada){if(dist(flight.pos,t.pos)<=t.r+700)inspectAlborada(t);else notify('Approach the colony ship to survey it.');return}if(t.recoveryLog){readRecoveryLog(t);return}if(t.surveyFix){notify('Fly within 1.2 km of the carrier intersection to acquire the buoy.');return}if(t.surveySite){operateSurvey(t);return}if(t.kind==='beacon'||t.kind==='wreck'){interact(t);return}if(hasShipManifest(t)){if(scanShip(t))sound('scan');return}if(dist(t.pos,flight.pos)>700+t.r){notify('Scan range · 700 m');return}sound('scan');if(t.kind==='rock'&&t.ore===0){notify(t.name+' · no recoverable ore');return}if(t.recoveryCase!==undefined&&t.criticalId){observeContact(t,'Seal inspection');notify(recoveryItem(step())+' · archive seal '+t.criticalId+' · bonded locker');save();return}say(t.kind==='enemy'?'Hostile transponder. Shield strength '+Math.ceil(t.shield||0)+'.':t.kind==='traffic'?'Manifest shows '+U.goods[hash(t.name)%U.goods.length].name+'.':t.kind==='rock'?'Mineral seam detected. Break the rock with your guns and tractor the fragments.':t.name+' · transponder authenticated.','Scanner')}
function hail(){const e=target();
 if(e?.wick){notify('Wick Sound · automatic beacon only');return}
 if(!e){notify('Select a ship or port to hail');return}
 if(postHail(e)||(e.kind==='station'&&requestRiftWatch(e))||hailRiftLine(e)||hailFoundryTender(e)||hailFreightCrew(e)||hailWalkerRig(e)||hailFurnaceWatch(e)||hailBorder(e)||hailArrest(e)||readWarrantLead(e,'hail')||hailStrike(e)||hailCourier(e)||hailBoardEscort(e)||hailRecovery(e))return;if(silentPrison(e)){notify('No response from the prison');return;}if(radio?.time>0&&radio.priority>0){notify('Channel busy · hail when the call ends');return}const destination=e.kind==='traffic'&&!isHostile(e)&&getE(e.routeDestination);if(destination){const origin=getE(e.routePrevious);say((e.routeWait?'Holding near ':'En route to ')+destination.name+'.'+(origin?' Departed '+origin.name+'.':''),e.name);return}const role=isHostile(e)?(e.faction||localProfile.rival):e.faction||(e.kind==='traffic'?'merchant':'port');say(Voices.line(sys(),role,isHostile(e)?'hostile':'hail',standing(role),Math.floor(simTime/7)),e.name)}
// Steer the free-flight frame about its own axes. Euler angles are retained
// for saves, instruments and scripted approaches; they do not limit a turn.
function pilotAimError(frame,delta){
 const length=V.len(delta);if(length<1e-8)return [0,0];
 const right=V.dot(delta,frame[0]),up=V.dot(delta,frame[1]),forward=V.dot(delta,frame[2]);
 const lateral=Math.hypot(right,up);
 if(lateral<1e-9*length)return [forward<0?Math.PI:0,0];
 const angle=Math.atan2(lateral,forward);
 return [angle*right/lateral,angle*up/lateral];
}
function steerPilot(f,yaw,pitch,bank,dt){
 const previousBank=f.controlBank||0,blend=1-Math.exp(-dt*4);
 f.controlBank=previousBank+(bank-previousBank)*blend;
 // The seat pitches under the pilot. Use local angular velocity so a
 // loop through vertical or a change in frame rate cannot kick the eye.
 const rest=f.seatHeave||0;
 f.seatHeave=dt>0?rest+(-.002*Math.tanh(1.5*pitch/dt)-rest)*blend:rest;
 const [right,up,nose]=V.basis(f.yaw,f.pitch,f.roll-previousBank);
 const r=V.add(V.mul(right,Math.cos(yaw)),V.mul(nose,-Math.sin(yaw)));
 const heading=V.add(V.mul(nose,Math.cos(yaw)),V.mul(right,Math.sin(yaw)));
 const forward=V.add(V.mul(heading,Math.cos(pitch)),V.mul(up,Math.sin(pitch)));
 const horizontal=Math.hypot(forward[0],forward[2]);
 if(horizontal>1e-8)f.yaw=Math.atan2(forward[0],forward[2]);
 f.pitch=Math.atan2(forward[1],horizontal);
 const level=V.basis(f.yaw,f.pitch);
 f.roll=normAngle(Math.atan2(V.dot(r,level[1]),V.dot(r,level[0]))+f.controlBank);
 f.direction=V.basis(f.yaw,f.pitch,f.roll);
}
function updateFlight(dt){
 closeRegisterRefit();
 if(flight.freshStart){// Anything that has set the ship's position since the region was built has placed it.
  const unplaced=flight.freshStart==='unplaced'&&(!flight.spawnedAt||dist(flight.pos,flight.spawnedAt)<1);
  delete flight.freshStart;delete flight.spawnedAt;clearFlightStart(unplaced)}
 if(p.projectorIntegrity===0&&flight.projectorRestoreAt==null)primeProjector();
 ageRiftPackets(dt);
 if(p.ternPost)checkTern(dt);
 if(p.mailCrossing||mailEnds[p.system]||p.system==='Cambridge')checkLonghand(dt);
 ageAsterDispatches(dt);
 if(p.asterCrossing&&p.system==='Kepler')checkAsterClearance(p.asterCrossing);
 else if(p.asterCrossing?.back)checkAsterClearance(p.asterCrossing.back);
 if(activeSphereFilm()){updateSphereFlight(dt);return}
 flight.sideThrust=0;flight.turnThrust=0;
 const firePressed=mouse.firePressed;mouse.firePressed=false;
 if(jumpArrival){jumpArrival.age+=dt;if(jumpArrival.age>=1)jumpArrival=null;}
 pilotHoleTerminal();
 if(p.freightBill&&!p.freightBill.destination)p.freightBill.seconds+=dt;
 ageDistantMineFields(dt);updatePerishables(dt);p.cruiseDisabled=Math.max(0,(p.cruiseDisabled||0)-dt);simTime+=dt;beamShots=beamShots.filter(b=>simTime-b.born<b.life);worldClock+=dt;for(let v of eventsFX)v.age+=dt;eventsFX=eventsFX.filter(f=>f.age<f.ttl);stageTime+=dt;updateContract(dt);updateWarrant(dt);updateDisposal(dt);updateArrest(dt);updateBorder(dt);updateFieldSurvey(dt);updateBounty(dt);updateStrike(dt);updateRecovery(dt);monitorBoardEscort(dt);updateCourier(dt);if(!raiderInContact())spawnClock-=dt;updateRadio(dt);shake=Math.max(0,shake-dt*.65);flash=Math.max(0,flash-dt*.9);
 updateDepartureInvitation(dt);
 updateRegisterTalk(dt);
 if(flight.yardPickup)updateYardPickup(dt);
 if(p.swimSchool)updateSwimMail(dt);
 if(p.reliefSearch)updateReliefSearch(dt);
 const sphere=p.mission?.expeditionState;
 if(sphere?.innerFlight&&['coupling','stream'].includes(sphere.phase)){updateLocalWorld(dt);return}
 if(p.mission?.expeditionState?.outerFlight?.lock){updateSphereFlight(dt);return}
 if(p.mission?.expeditionState?.plasmaWatch?.lock){updateLairFlight(dt);return}
 if(p.chapter===5&&p.slot==='classic'&&!p.mission){
  if(!p.wagerDispatch&&!p.wagerCourse&&p.storyWork?.earned)prepareWagerCall(false);
  updateWagerCall(dt);
 }
 if((flightBroadcastName()&&!forgeDepartureBroadcast(p.mission?.expeditionState)&&!p.mission?.expeditionState?.tidalFlight&&!examinerCameraActive()&&!departureCameraActive()&&!wagerDepartureCameraActive()&&!wagerFinishCameraActive()&&!wagerRematchCameraActive()&&!(surveyedWagerStart()&&wagerGridCameraActive())&&!cordonCameraActive()&&collectorCameraShot(p.mission?.outlaw)!=='opening')||wagerIsRunning()&&wagerState().phase==='countdown'&&(!surveyedWagerStart()||wagerState().time<3)){flight.vel=V.mul(flight.vel,Math.exp(-3*dt));flight.pos=V.add(flight.pos,V.mul(flight.vel,dt));flight.speed=V.len(flight.vel);updateLocalWorld(dt);return}
 if(warp||transit)updateSalvageTractor(0);
 if((warp||transit)&&p.policeWatch?.order)clearPoliceOrder();
 ageBeringAttack(dt);updateLaneRepairs();if(!transit&&flight.localCourse?.nextLane&&(!getE(flight.localCourse.nextLane)||laneOffline(getE(flight.localCourse.nextLane))))advanceLocalCourse();const transitWorld=world;if(updateTransit(dt)){if(world===transitWorld&&mode==='flight'){flight.missileCD=Math.max(0,flight.missileCD-dt);flight.fireCD=Math.max(0,flight.fireCD-dt);flight.energy=clamp(flight.energy+dt*(13+4*p.up.reactor),0,100);updateShieldRecovery(dt);updateLocalWorld(dt);if(transit?.lane&&laneOffline(transit.e))releaseDisruptedLane();updateEnvironment(dt);updateDiscoveries();}return}ambient(dt);
 if(warp){warp.age+=dt;if(warp.age>=warp.dur){const w=warp;warp=null;if(w.to)arrive(w.to);else{flight.pos=V.add(w.lane,[0,20,110]);flight.auto=null;flight.cam=null;flight.vel=[0,0,0];save()}}return}
 const f=flight,model=ship(),turn=model.turn*prefs.sens;f.missileCD=Math.max(0,f.missileCD-dt);f.fireCD=Math.max(0,f.fireCD-dt);
 if(f.charge>0){f.charge-=dt;if(f.charge<=0){f.cruise=true;f.charge=0}}
 let yawInput=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0)+stick.x;
 let pitchInput=(keys.has('ArrowUp')?1:0)-(keys.has('ArrowDown')?1:0)-stick.y;
 if(tiltActive()){yawInput+=motionHelm.yaw;pitchInput+=motionHelm.pitch}
 if(f.view==='turret'&&mouse.inside){f.turretYaw=(f.turretYaw||0)+mouse.x*dt*1.8;f.turretPitch=clamp((f.turretPitch||0)-mouse.y*dt*1.4,-1.3,1.3)}
 if(f.view!=='turret'&&(f.mouseFlight&&!wasTouchAim||mouse.steer)&&mouse.inside&&!stick.active){const curve=a=>Math.sign(a)*Math.pow(Math.max(0,(Math.abs(a)-.055)/.945),1.2);yawInput+=curve(mouse.x)*1.25;pitchInput-=curve(mouse.y)*1.25}
 if(prefs.invert)pitchInput=-pitchInput;
 const throttleDelta=(pilotHeld('KeyW')?1:0)-(keys.has('KeyS')?1:0)+(stick.throttle||0);
 if(Math.abs(throttleDelta)>.001)adjustPilotThrottle(f.throttle+throttleDelta*dt);
 let strafe=(pilotHeld('KeyD')?1:0)-(pilotHeld('KeyA')?1:0)+stick.strafe,lift=(pilotHeld('KeyI')?1:0)-(pilotHeld('KeyK')?1:0)+stick.lift;
 if(f.engineKill&&(Math.abs(strafe)>.001||Math.abs(lift)>.001))f.engineKill=false;
 const fullDrive=model.speed*(1+p.up.drive*.13),reverse=pilotHeld('KeyX');
 let auto=getE(f.auto),desiredSpeed=f.throttle*fullDrive;
 // Cruise and manual helm input already released the order. Preserve the
 // pilot's new throttle or charge instead of treating it as sensor loss.
 if(f.autoMode==='track'&&f.auto==null)f.autoMode=null;
 if(f.autoMode==='track'&&(!canTrackContact(auto)||auto.id!==focusId)){
  // Never follow a replacement selection or a lost sensor return.
  f.auto=f.autoMode=f.trafficHold=auto=null;
  f.charge=f.throttle=desiredSpeed=0;f.cruise=false;
  notify('Tracking ended · manual flight');
 }
 if(reverse&&!auto){f.charge=0;f.cruise=false}
 if(f.auto&&!auto)f.auto=null;
 // Go To may lose a battery between ticks. A replacement objective is
 // only a selection. Clear the spent order until the pilot engages F2.
 if(f.autoMode==='goto'&&f.auto==null)f.autoMode=null;
 const awaitingBerth=auto&&f.autoMode==='dock'&&f.portRequest?.kind==='dock'&&f.portRequest.port===auto.id;
 if(awaitingBerth&&!portCorridorBusy(auto)){
  stationTransition('dock',auto,()=>dockAt(auto));if(mode!=='flight')return;
 }
 let berthUp,braking=false;
 // Track a fragment or an attacker over the trench with the attitude
 // jets alone. The outer wall still blocks automatic forward travel.
 if(auto&&f.autoMode==='track'&&(auto.miningDrifter||outerSphereActive())){
  const frame=V.basis(f.yaw,f.pitch,f.roll-(f.controlBank||0));
  const [yd,pd]=pilotAimError(frame,V.sub(aimSolution(auto)||auto.pos,f.pos));
  yawInput=clamp(yd*3,-1.8,1.8);pitchInput=clamp(pd*3,-1.8,1.8);
  desiredSpeed=0;
 }else if(auto){const tracking=f.autoMode==='track',stationary=f.autoMode==='goto',dock=f.autoMode==='dock',port=guildMoor(auto)||auto.kind==='station'||auto.kind==='planet';
 const builtDock=(dock||f.autoMode==='use')&&surveyedBuiltGate(auto);
 const relayDock=(dock||f.autoMode==='use')&&twinLaneRelay(auto);
 const escortAim=(dock||stationary)&&greyhavenRelayAim(auto);
 const ringDock=!escortAim&&(stationary||dock||f.autoMode==='use')&&(relayDock?approachOpening(auto,f):ringIntercept(auto,f));
 if(ringDock)f.relayApproach=ringDock;
 else delete f.relayApproach;
 let intended=escortAim||ringDock?.point||(builtDock?builtGateApproachPoint(auto,dt):f.autoMode==='trail'?borderTrailPoint(auto):navigationPoint(auto));
 const originalGoal=intended,flagshipSlot=f.autoMode==='formation'&&auto.returnCruiser===1&&p.mission?.sunwardFlight?.squadron;
 const heronSlot=f.autoMode==='formation'&&auto.expeditionRole==='heron'&&(p.mission?.expeditionState?.heronEscort||p.mission?.expeditionState?.spireArrival);
 const liftSlot=f.autoMode==='formation'&&auto.evacTransport;
 const alphaSlot=f.autoMode==='formation'&&leadingAlpha(auto);
 const testSlot=f.autoMode==='formation'&&auto.fennPilot;
 const relaySlot=f.autoMode==='formation'&&auto.witnessRole==='lighter'&&witnessAssignment()?.witness?.surveyed;
 const deliverySlot=f.autoMode==='formation'&&(auto.boardHauler||auto.riftLine||auto.deliveryPort||worksCarrier(auto)||auto.asterTrade&&['gate-entry','gate','cross','north','south'].includes(auto.asterLeg));
 const packetSlot=f.autoMode==='formation'&&!!auto.walkerPacket;
 const wickSlot=f.autoMode==='formation'&&auto.expeditionRole==='kade'&&p.mission?.expeditionState?.escapeCollar?.formation;
 const leadSlot=wickSlot||packetSlot||liftSlot||alphaSlot||testSlot||relaySlot||deliverySlot;
 const patrolSlot=f.autoMode==='formation'&&(auto.asterTrade?asterPlayerSeat(auto):auto.saffronPatrol&&currentPatrolRoute(auto.saffronPatrol)?.playerSlot);
 const viewing=patrolSlot&&asterViewingPosition(auto);
 // Go To a moving friendly vessel follows astern. Keep that same seat
 // through a traffic stop instead of suddenly aiming at its centre.
 const following=stationary&&canFollowContact(auto,f.followContact===auto.id);
 if(following){
  f.followContact=auto.id;
  intended=mountToWorld([-34,0,-Math.max(65,vesselReach(auto)+56)],auto.pos,V.basis(auto.yaw,auto.pitch,auto.roll),1);
 }else delete f.followContact;
 if(viewing)intended=viewing.point;
 else if(relaySlot)intended=V.add(auto.pos,witnessRelayOffset);
 else if(f.autoMode==='formation'){
  const slot=patrolSlot||(auto.registerLead&&registerReceptionLeg()?[0,0,-65]:auto.claimTrain?[-94,23,-128]:flagshipSlot?[0,50,-275]:heronSlot?[-52,12,16]:testSlot?[-18,5,-90]:liftSlot?surveyEscortOffset:alphaSlot?alphaEscortOffset:[-36,0,-54]);
  const banked=patrolSlot||(!leadSlot&&!flagshipSlot&&!heronSlot&&!auto.claimTrain);
  intended=mountToWorld(slot,auto.pos,V.basis(auto.yaw||0,auto.pitch||0,banked?auto.roll||0:0),1);
 }
 // Best path ends with Go To. Capture the same axis as Dock so a
 // pilot accepting clearance on arrival is already looking into the ring.
 // Retain the long arrival for a pilot rounding the globe, but never
 // send a local arrival back out to the distant orbital intercept.
 const intercept=dock&&auto.lanternMine||(stationary||dock)&&auto.orbitalChart?.berthOrigin&&f.orbitalIntercept===auto.id;
 const gallery=port&&auto.cedarRetreat&&(stationary||dock);
 const approach=gallery?cedarApproach(auto,f,intended):intercept?berthInterceptCourse(auto,f,intended):null;
 // Aim one second ahead of the moving slot. The vector to that point
 // gives both course and speed, including braking if we overtake Quill.
 const joining=following||f.autoMode==='trail'||(f.autoMode==='formation'&&!leadSlot&&!viewing);
 let assignedSeat=intended;
 if(following||f.autoMode==='formation'&&!viewing&&!relaySlot&&!wickSlot&&!heronSlot&&!flagshipSlot&&!patrolSlot){
  const clearance=vesselReach(auto)+pilotModelRadius()+9;
  assignedSeat=clearWingSeat(intended,auto,clearance);
  intended=wingJoinPoint(assignedSeat,auto,f,clearance);
 }
 if(joining)intended=safeWingSeat(intended,auto,f);
 const trim=(following||f.autoMode==='formation')&&intended===assignedSeat&&!viewing&&!relaySlot&&!wickSlot&&dist(f.pos,intended)<110;
 if(!trim)delete f.wingOffset;
 const seatVelocity=trim?wingSeatVelocity(f,auto,intended,dt):auto.vel;
 const d=dist(intended,f.pos);
 let entry=ringDock;
 if((stationary||dock)&&!gallery&&port&&d<5500&&hasFixedBerth(auto)){
  const berth=berthFrame(auto,f);
  if(dist(berth.exit,intended)<.1)entry={axis:V.mul(berth.axis,-1),up:berth.basis[1]};
 }
 const inbound=entry&&port&&dock&&!approach&&!awaitingBerth&&berthArrivalAim(f,entry,intended);
 const aim=(leadSlot||joining)&&!viewing?V.add(intended,seatVelocity):approach?.point||inbound||intended;
 const avoid=autopilotObstacle(auto,f,approach||inbound||flagshipSlot||heronSlot||auto.claimTrain||patrolSlot||leadSlot||joining?aim:originalGoal);
 // A queued pilot is already stopped. Keep the nose on the doors
 // instead of steering toward a detour around passing traffic.
 const arriving=stationary&&auto.prisonWard&&!avoid&&dist(intended,f.pos)<24;
 const holding=(awaitingBerth||arriving)&&(approach||(hasFixedBerth(auto)&&berthFrame(auto)));
 // Go To should hand the pilot a view through gate one, even on grids
 // where the launch bay is off to the side. Turn in place while braking.
 const outgoing=dock&&port&&!awaitingBerth&&finalBerthTraffic(auto,intended,d);
 const gridAim=stationary&&auto.trialGrid&&!avoid&&d<auto.r+74&&p.mission?.trial?.phase==='grid'&&p.mission.trial.gates[0].pos;
 // Sight the lower sill from the high freight holding point. Otherwise
 // the instrument brow hides ships as they pass directly below the nose.
 const sill=holding&&awaitingBerth&&isResearchBerth(auto)&&step()?.convoyStop&&
  mountToWorld([0,-.18,0],holding.mouth,holding.basis,holding.scale);
 const cue=gridAim||sill||(holding?holding.mouth:avoid||aim);
 f.director={id:auto.id,mode:f.autoMode,point:cue};
 const to=V.sub(cue,f.pos),aimD=V.len(to);
 if(holding)berthUp=holding.up||holding.basis[1];
 else if(viewing&&!avoid)berthUp=viewing.up;
 else if(approach&&!avoid&&d<5500)berthUp=approach.up;
  const frame=V.basis(f.yaw,f.pitch,f.roll-(f.controlBank||0)),[yd,pd]=pilotAimError(frame,to);
  yawInput=clamp(yd*3,-1.8,1.8);pitchInput=clamp(pd*3,-1.8,1.8);let stop=auto.kind==='escort'||auto.kind==='traffic'?70:auto.kind==='enemy'?110:auto.kind==='ring'?0:auto.r+16;
  if(stationary)stop=auto.archRoute||auto.lairFix?5:auto.r+56;if(stationary&&auto.wagerGrid)stop=34;if(stationary&&auto.witnessFix)stop=12;if(dock&&f.dockingWait===auto.id)stop=fieldRange(auto)-5;
  if(stationary&&(auto.claimWreck||auto.unreadSeal||auto.acousticArray||auto.routeRecorder||auto.exchangeRelay||auto.auctionShell&&!auto.bidCase))stop=fieldRange(auto)-12;
  if(stationary&&auto.riftSpike)stop=riftMineTriggerRadius(auto)+pilotModelRadius()+56;
  if(port||auto.oreAid)stop=stationary?6:0;
  // A sleeve reading needs a clear view of both rails. Do not steer
  // through the bore as we would when transiting an intact lane.
  if(stationary&&winterRelay(auto))stop=325;
  const cityHold=stationary&&cityHoldingCourse(auto);
  if(cityHold)stop=0;
  // Leave room for the launch to pull away from the tender and cross
  // our bow. The pilot can engage the tractor while still slowing down.
  if(stationary&&auto.rescueBoat===2&&littleMayRequest(p.mission?.expeditionState))stop=tractorReach*.65;
  if(stationary&&auto.plasmaFeed)stop=plasmaAttackRange();
  const holeDock=(dock||f.autoMode==='use')&&surveyedHolePassage(auto);
  if(ringDock||relayDock||holeDock||builtDock||f.autoMode==='formation')stop=0;
  if(tracking)stop=auto.r+220;
  desiredSpeed=clamp(((f.autoMode==='formation'?aimD:d)-stop)*1.1,0,d>680?570:model.speed*1.55)*clamp(1-Math.abs(yd)*.42-Math.abs(pd)*.3,.15,1);
  // MoveIdea stops at 60% of the sphere and only thrusts within 20°.
  // The granted terminal independently admits the ship's HpMount at 150 m.
  if(holeDock&&!avoid&&(d<holeDockArrivalRange||V.dot(frame[2],to)<=aimD*holeDockThrustCos))desiredSpeed=0;
  if(builtDock&&!avoid&&V.dot(frame[2],to)<aimD*builtGateDockHeading)desiredSpeed=0;
  if(!tracking&&!port&&(auto.kind==='escort'||auto.kind==='traffic')&&d<=110)desiredSpeed=V.len(auto.vel);
  // Brake before closing on a crossing ship. The nose can keep turning
  // inside the stand-off distance, but never chase through the blind side.
  if(tracking&&!avoid){
   const closing=V.dot(auto.vel,V.unit(to));
   desiredSpeed=V.dot(frame[2],to)>aimD*.65?clamp((d-stop)*1.1+closing,0,d>1600?570:model.speed*1.55):0;
  }
  // Orrel flies faster than normal drive. Match his velocity and correct
  // the remaining error without dropping cruise at the 680 m boundary.
  if(alphaSlot&&!avoid)desiredSpeed=clamp(V.dot(to,frame[2]),0,570);
  if(viewing&&!avoid&&d<130){
   const [yaw,pitch]=pilotAimError(frame,V.sub(viewing.sight,f.pos));
   yawInput=clamp(yaw*2,-1,1);pitchInput=clamp(pitch*2,-1,1);
   desiredSpeed=clamp(V.dot(to,frame[2]),-.2*fullDrive,fullDrive);
   strafe=clamp(V.dot(to,frame[0])/67,-1,1);
   lift=clamp(V.dot(to,frame[1])/64,-1,1);
  }
  else if(viewing)desiredSpeed=aimD*clamp(V.dot(frame[2],to)/Math.max(1,aimD),.12,1);
  else if(relaySlot&&!avoid&&d<170){
   // Let the lighter pass before accelerating. Match its velocity with
   // the main drive and trim sideways on the jets, keeping it in sight.
   const follow=V.add(auto.vel,V.mul(V.sub(intended,f.pos),.85));
   const [yaw,pitch]=pilotAimError(frame,witnessRelayHeading);
   yawInput=clamp(yaw*2,-1,1);pitchInput=clamp(pitch*2,-1,1);
   desiredSpeed=clamp(V.dot(follow,frame[2]),-.2*fullDrive,fullDrive);
   strafe=clamp(V.dot(follow,frame[0])/67,-1,1);
   lift=clamp(V.dot(follow,frame[1])/64,-1,1);
  }
  else if(wickSlot&&!avoid){
   // Track the moving seat as Kade brakes, but sight the gallery when
   // the lead stops. Never follow a metre of error into a full turn.
   const closing=V.add(auto.vel,V.mul(V.sub(intended,f.pos),.8));
   const sight=V.sub(wickSite(),f.pos);
   const braking=1-smoothStep(clamp((V.len(auto.vel)+d-55)/180,0,1));
   const direction=V.mix(V.unit(closing),V.unit(sight),braking);
   const [yaw,pitch]=pilotAimError(frame,direction);
   yawInput=clamp(yaw*2,-1.6,1.6);pitchInput=clamp(pitch*2,-1.6,1.6);
   desiredSpeed=clamp(V.dot(closing,frame[2]),-.2*fullDrive,610);
  }
  else if((joining||leadSlot&&d<110)&&!avoid){
   // Arrive beside the leader with matching velocity. Once within jet
   // range, trim the remaining error without turning to face the slot.
   const heading=V.basis(auto.yaw||0,auto.pitch||0,auto.roll||0);
   const velocity=V.add(seatVelocity,V.mul(V.sub(intended,f.pos),.95));
   // Back into a nearby seat rather than swinging around twice when
   // the leader brakes and the correction points straight aft.
   const aft=V.dot(heading[2],velocity)<0;
   const blend=smoothStep(clamp(aft?(d-85)/60:(d-25)/85,0,1));
   const sight=V.mix(heading[2],V.unit(velocity),blend);
   const [yaw,pitch]=pilotAimError(frame,sight);
   yawInput=clamp(yaw*3,-1.8,1.8);pitchInput=clamp(pitch*3,-1.8,1.8);
   desiredSpeed=clamp(V.dot(velocity,frame[2]),-.2*fullDrive,670);
   if(d<110){
    strafe=clamp(V.dot(velocity,frame[0])/67,-1,1);
    lift=clamp(V.dot(velocity,frame[1])/64,-1,1);
    if(d<45)berthUp=heading[1];
   }
  }
  else if(leadSlot)desiredSpeed=aimD*clamp(V.dot(frame[2],to)/Math.max(1,aimD),.12,1);
  // At a surveyed wreck's stand-off point the ship is already in position. Debris
  // between this point and the centre of the hull can still obstruct the longer ray.
  const atWreck=auto.kind==='wreck'&&locationKnown(auto)&&d>=auto.r;
  // Throttle down before a reversal. The straight ray to the objective
  // can be clear while the initial arc under forward thrust hits a rock.
  if(!avoid&&!joining&&!leadSlot&&!viewing&&desiredSpeed>0){
   const cosine=V.dot(frame[2],to)/Math.max(.001,aimD);
   desiredSpeed*=smoothStep(clamp((cosine-.28)/.55,0,1));
  }
  let galleryReady=!gallery&&!ringDock;
  // Retain the gallery's rock-clear course until the final leg. The
  // receiving lock then captures a moving ship like other fixed berths.
  if(gallery&&approach?.final&&!awaitingBerth)entry={axis:V.mul(approach.axis,-1),up:approach.up};
  if((!gallery||entry)&&!avoid&&!holding&&!outgoing&&d<5500){
   if(builtDock){
    const basis=V.basis(auto.yaw,auto.pitch,auto.roll);
    const route=f.builtApproach,fix=route.points[route.at];
    entry={axis:V.mul(basis[2],route.travelSign||1),up:basis[1],
     bypass:fix[0]!==builtGateDockMount[0]||fix[1]!==builtGateDockMount[1]};
   }
   if(entry){
    const {axis,up}=entry;
    // A diagonal can reach clearance while the pilot is still
    // banking. Let a ship that started inside the bore take an
    // immediate clearance when traffic moves out of the way.
    if(builtDock&&f.builtApproach.points.length>1)galleryReady=ringAttitudeReady(f.direction,axis,up);
    berthUp=inboundDeck(frame[2],axis,up);
    if(!entry.bypass&&d<145){
     const [yaw,pitch]=pilotAimError(frame,axis);
     yawInput=clamp(yaw*3,-1.8,1.8);pitchInput=clamp(pitch*3,-1.8,1.8);
     const error=V.sub(intended,f.pos);
     const through=builtDock&&f.builtApproach.at<f.builtApproach.points.length-1;
     const velocity=arrivalThrust(f,frame,axis,inbound?to:error,fullDrive,through);
     desiredSpeed=clamp(V.dot(velocity,frame[2]),-.2*fullDrive,through?fullDrive*1.55:fullDrive);
     strafe=clamp(V.dot(velocity,frame[0])/67,-1,1);
     lift=clamp(V.dot(velocity,frame[1])/64,-1,1);
     if(!builtDock){
      const settled=d<4&&f.speed<7;
      const moving=(dock||f.autoMode==='use')&&d<48&&inboundCapture(f,error,axis)&&inInteractionRange(auto,f.pos);
      galleryReady=(settled||moving)&&ringAttitudeReady(f.direction,axis,up);
     }
    }
   }
  }
  if((gridAim||arriving&&holding)&&V.dot(frame[2],to)<.999995*aimD){
   desiredSpeed=0;f.throttle=0;f.cruise=false;f.charge=0;
  }else if(galleryReady&&stationary&&!following&&d<stop+18&&(!avoid||atWreck)){f.arrived={id:auto.id,pos:f.pos.slice()};f.auto=null;f.autoMode=null;f.throttle=0;desiredSpeed=0;const routed=!!f.localCourse;f.localCourse=null;notify((routed?'Best path complete · ':'Go To complete · ')+auto.name)}
  if(avoid&&!f.orbitalDetour){
   const thrust=smoothStep(clamp((V.dot(frame[2],to)/Math.max(1,aimD)-.27)/.64,0,1));
   desiredSpeed=f.trafficHold?0:Math.min(170,Math.max(desiredSpeed,Math.min(aimD,fullDrive)))*thrust;
   // Inside braking distance the nose cannot turn before contact.
   // Fire the same lateral jets the pilot can use while turning.
   if(f.avoidJets&&!f.trafficHold&&!holding){
    const escape=V.unit(to);
    strafe=V.dot(escape,f.direction[0]);
    lift=V.dot(escape,f.direction[1]);
   }
  }
  if(gallery&&!approach){
   // Never substitute a mountain-wide tangent when the fitted ship has
   // no clear leg. Stop thrust and give manual control back immediately.
   manualFlight(false);desiredSpeed=yawInput=pitchInput=0;f.throttle=0;
   notify('Gallery approach blocked · back away from the structure and request docking again');
  }
  if(approach&&d<3500)desiredSpeed=Math.min(desiredSpeed,model.speed*1.55);
  if(gallery&&approach&&!approach.final&&!avoid&&aimD>0){
   // Brake at each bend. Wait for the nose to clear the masonry before
   // applying forward thrust, including the turn onto the final axis.
   const heading=V.dot(frame[2],to)/aimD;
   desiredSpeed=Math.min(desiredSpeed,aimD*.95)*smoothStep(clamp((heading-.78)/.21,0,1));
  }
  if(cityHold)desiredSpeed=Math.min(desiredSpeed,model.speed*1.55);
  // Read the spinning claim buoy under braking. Coasting through the
  // marker would put the wreck between the tractor and the pilot.
  if((auto.claimWreck||auto.unreadSeal||auto.acousticArray||auto.routeRecorder||auto.exchangeRelay||auto.auctionShell&&!auto.bidCase)&&!avoid&&d<550){
   desiredSpeed=Math.min(desiredSpeed,Math.max(0,(d-fieldRange(auto)+12)*.57));
   if(!stationary&&d<=fieldRange(auto)){desiredSpeed=f.throttle=f.charge=0;f.cruise=false}
  }
  // Decelerate before an automatic pickup. Holding cruise after the
  // latch would send the ship through the near end of its own tether.
  if(auto.acousticSample&&!avoid&&!stationary&&d<2400){
   desiredSpeed=Math.min(desiredSpeed,Math.max(0,(d-tractorReach+32)*.71));
   if(d<=tractorReach){desiredSpeed=f.throttle=f.charge=0;f.cruise=false}
  }
  if(auto.witnessFix)desiredSpeed=Math.min(desiredSpeed,54);
  if(flyingPatrolCourse(auto))desiredSpeed=Math.min(desiredSpeed,patrolCruiseSpeed);
  const chargingTogether=(f.autoMode==='formation'||following)&&
   (auto.cruiseCharge>0||auto.cruise||auto.veilCharge);
  // A convoy can clear the rock while its wing seat runs straight
  // into it. Drop to manoeuvring speed but retain drive charge so the
  // leader stays in scanner range while we rejoin behind the obstacle.
  const detour=avoid&&(f.rockPass||f.fleetPass||f.miningDetour);
  const coast=f.miningDetour&&(stationary||dock)&&d>3500&&desiredSpeed>=model.speed*.8||
   detour&&(following||f.autoMode==='formation')&&V.len(auto.vel)>model.speed*1.55;
  desiredSpeed=autopilotDriveSpeed(desiredSpeed,(!avoid||f.orbitalDetour)&&Math.abs(yd)<.4&&Math.abs(pd)<.3&&(chargingTogether||desiredSpeed>model.speed*1.55&&(d>680||f.autoMode==='formation'||following)),coast);
  if(awaitingBerth||f.autoMode==='formation'&&auto.packetPassage){desiredSpeed=0;f.charge=0;f.cruise=false}
  if(outgoing){desiredSpeed=0;f.trafficHold=outgoing.id;f.charge=0;f.cruise=false}
  if(f.auto!=null&&helmBrakeRequired(f,desiredSpeed)){
   braking=true;f.cruise=false;f.charge=0;
   desiredSpeed=0;
  }
  if(galleryReady&&!outgoing&&!awaitingBerth&&!stationary&&f.autoMode!=='formation'&&(holeDock||builtDock||relayDock?inInteractionRange(auto,f.pos):!avoid&&(auto.recoveryFerry?nearRecoveryFerry(auto,f.pos):d<(port?48:fieldRange(auto))))&&(guildMoor(auto)||['wreck','beacon','salvage','station','planet','lane','gate','hole'].includes(auto.kind))){f.auto=null;interact(auto,true);if(mode!=='flight'||warp||transit)return}
 }else if(f.cruise)desiredSpeed=565*(1+p.up.drive*.06);
 const thrust=hardwareSpec('thruster'),boostCommand=pilotHeld('Tab')||keys.has('ShiftLeft')||keys.has('ShiftRight')||stick.boost;
 if(!boostCommand)f.boostDrained=false;
 const boosting=thrust!==emptyThruster&&boostCommand&&!f.boostDrained&&f.thruster>0&&!auto&&!f.cruise;
 f.boost=boosting;
 f.thruster=clamp(f.thruster+dt*(boosting?-thrust.drain:thrust.recharge),0,100);
 if(reverse)desiredSpeed=-.2*fullDrive;
 if(boosting){
  if(f.thruster<=0)f.boostDrained=true;
  // A held thruster temporarily powers a cut engine. Releasing it leaves the drift latch intact.
  if(f.engineKill&&!reverse)desiredSpeed=fullDrive;
  desiredSpeed+=1.5*fullDrive*thrust.speed;
 }
 const raceLimited=foundersSpeedLimit();
 if(raceLimited)desiredSpeed=Math.min(desiredSpeed,300);
 // A queued landing releases drive control. Keep the receiving door in
 // sight during the wait, yielding the attitude controls to pilot input.
 const waitingPort=!auto&&!yawInput&&!pitchInput&&sphere?.tidalFlight?.waiting&&kesselBerth();
 if(waitingPort){
  const berth=berthFrame(waitingPort,f),frame=V.basis(f.yaw,f.pitch,f.roll-(f.controlBank||0));
  const [yaw,pitch]=pilotAimError(frame,V.sub(berth.mouth,f.pos));
  yawInput=yaw*3;pitchInput=pitch*3;berthUp=berth.basis[1];
 }
 const startBasis=f.direction,rate=turn*dt*(f.cruise?.52:1);
 steerPilot(f,clamp(yawInput,-1.8,1.8)*rate,clamp(pitchInput,-1.8,1.8)*rate*.85,
  clamp(-yawInput*.47-strafe*.17,-.86,.86),dt);
 if(berthUp&&(f.auto!=null||waitingPort)){
  // Match the deck during the turn onto final. At the slower formation
  // rate a banked pilot can sit motionless in the bore waiting to roll.
  const landing=auto&&(f.autoMode==='dock'||f.autoMode==='use')&&
   (surveyedBuiltGate(auto)||auto.kind==='lane'||hasFixedBerth(auto));
  levelWithBerth(f,berthUp,dt,landing||auto?.cedarRetreat?1.4:undefined);
 }
 const b=f.direction;
 const wish=V.add(V.mul(b[2],desiredSpeed),V.add(V.mul(b[0],strafe*67),V.mul(b[1],lift*64)));
 const mass=model.flightMass;
 if(!f.engineKill||auto||boosting||reverse){
  f.sideThrust=clamp(V.dot(V.sub(wish,f.vel),b[0])/67,-1,1);
  // Full counterthrust on imminent impact. Keep lateral jets and steering
  // live so the pilot can still clear the obstruction and resume the order.
  const response=braking?4.8:f.cruise?1.7:auto?2.4:600/mass;
  f.vel=V.mix(f.vel,wish,1-Math.exp(-dt*response));
 }else{
  // Killing the engine removes its 599 drag. The hull retains one unit of drag.
  f.vel=V.mul(f.vel,Math.exp(-dt/mass));
  f.sideThrust=0;
 }
 f.turnThrust=clamp(yawInput,-1,1)*(f.cruise?.52:1);
 if(raceLimited&&V.len(f.vel)>300)f.vel=V.mul(V.unit(f.vel),300);
 const oldPosition=f.pos;f.pos=V.add(f.pos,V.mul(f.vel,dt));sweepFlightSolids(oldPosition,f.pos,dt,null,startBasis);sweepLairHull(oldPosition,f.pos,dt);if(step()?.sphere&&p.system===p.mission.system)sweepSphereFlight(oldPosition);updateEnvironment(dt);updateDiscoveries();if(mode!=='flight')return;f.speed=V.len(f.vel);f.energy=clamp(f.energy+dt*(pilotReactorRate()+pilotAuxiliaryPower(f.energy)),0,100);
 updateShieldRecovery(dt);updatePlayerEquipment(dt);
 if(touchShot&&(simTime>=touchShot.expires||firePrimary(null,true)))touchShot=null;
 // A held assisted burst can span multiple hostile contacts, but
 // losing the mark must not silently turn it into fire at the convoy.
 if(!keys.has('KeyJ')||!prefs.assist)f.trackedBurst=false;
 if(firePressed||mouse.fire||keys.has('KeyJ')||stick.fire){
  const tracked=keyboardTrackSight();
  if(tracked||prefs.assist&&f.colonyMark!=null&&keys.has('KeyJ'))f.trackedBurst=true;
  if(f.trackedBurst&&!tracked&&!mouse.fire&&!firePressed&&!stick.fire&&!touchShot){
   // Selecting the next hostile isn't a firing solution. Keep the bank
   // charged until F2 reacquires it or the pilot releases J for free aim.
   const next=target(),resume=next&&isHostile(next)&&canTrackContact(next)&&!lookingBack();
   f.gunWait={at:simTime,id:focusId,text:resume?'F2 · TRACK TARGET':'RELEASE J · TRACK LOST',lost:true};
  }else firePrimary(null,!!tracked,tracked);
 }
 fireConsoleTriggers();
 for(const code of keys){const mount=triggerNumber(code);if(mount!==null)firePrimary(mount)}
 updateLocalWorld(dt,oldPosition);if(mode!=='flight')return;
 const workingClaim=updateClaimTraffic(dt),patrolArea=updateSaffronPatrols(dt),packetRun=updateWalkerPackets(dt),nativeArea=updateFurnaceAreas(dt);
 if(!(chartedAster()&&(insideAsterTrade(flight.pos)||insideAsterTrade(flight.pos,false)||insideAsterFreeport(flight.pos)||asterGateAt(flight.pos)||insideAsterGalileo(flight.pos)||insideAsterCobalt(flight.pos)))&&!packetRun&&!workingClaim&&!patrolArea&&!nativeArea&&!updateShelfTraffic(dt)&&!updateSiltPatrol(dt)&&!updateFrontierPatrol(dt)&&spawnClock<0&&!p.mission&&world.filter(e=>e.kind==='enemy'&&e.wagerPlatform===undefined).length<2&&dist(f.pos,world[0].pos)>260)introduceRaider();
 if(p.quillPlotPending&&mode==='flight')contactFromWayfarer();
 if((saveTime+=dt)>8&&mode==='flight'){saveTime=0;sendAshbyInvitation();followAshbyInvitation();contactFromKade();contactFromWayfarer();prepareWagerCall(false);sendYardInvitation();save()}
}

// Patrols can hold position after losing their target while their last
// commanded velocity is still set. Resolve the actual step of every wing.
function separateOuterTraffic(traffic,playerFrom,dt){
 if(!(dt>0))return;
 const wings=traffic.filter(([e])=>e.expeditionRole&&isFlightVessel(e));
 for(const [e,start] of wings)e.vel=V.mul(V.sub(e.pos,start),1/dt);
 separateRidgeTraffic(wings,playerFrom,dt);
 // A breakaway or separation impulse can drive a wing into the plate.
 // Use the patrols' swept clearance test against the actual surfaces,
 // including each of the moving petals, and slide along the first hit.
 const solids=world.filter(e=>e.spherePart&&!e.dead);
 for(const [e,start] of wings){
  const radius=vesselReach(e);
  if(Math.min(start[1],e.pos[1])>outerSpireLimit+radius)continue;
  const delta=V.sub(e.pos,start),length=V.len(delta);
  if(length<1e-6)continue;
  let first;
  for(const body of solids){
   if(dist(start,body.pos)>body.r+radius+length)continue;
   const hit=visitSphereHardware(body,(mesh,pos,basis,scale)=>sweepHullSphere(mesh,pos,V.sub(pos,delta),basis,scale,start,radius));
   if(hit&&(!first||hit.distance<first.distance))first=hit;
  }
  if(!first)continue;
  const travel=clamp((first.distance-.1)/length,0,1);
  const contact=V.mix(start,e.pos,travel);
  const tangent=V.sub(delta,V.mul(first.normal,V.dot(delta,first.normal)));
  const end=V.add(contact,V.mul(tangent,1-travel));
  e.pos=cityPatrolClear(start,end,solids,radius,true,true)?end:contact;
  e.vel=V.mul(V.sub(e.pos,start),1/dt);
 }
}

// Shared simulation for normal flight and transit; coupling changes player motion, not world time.
function updateLocalWorld(dt,playerFrom){
 if(p.saffronPatrols?.riftCall)updateRiftCall(dt);
 if(p.saffronPatrols?.laneHeadway)updateIronmereLaneHeadway(p.saffronPatrols.laneHeadway,dt);
 const depotCases=activeDepotState()?.cases?.some(lot=>lot.amount>0)
  ?world.filter(e=>e.coldStoreCase!=null&&!e.dead).map(e=>[e,e.pos]):null;
 advanceSealField(dt);
 advanceExchange(dt);
 if(carbonLeg(p.mission)&&p.mission.system===p.system&&p.mission.arraySite?.elapsed>=0)
  p.mission.arraySite.elapsed=Math.min(4,p.mission.arraySite.elapsed+dt);
 const prisonerTow=updateSalvageTractor(dt,true);
 if(depotCases)updateColdStoreCases(dt,depotCases);
 if(p.system==='Texas')updateDallasScavengers(dt);
 if(p.system==='Manchester'&&p.ironmereScavengerSurvey)updateIronmereScavengers(dt);
 if(p.system==='Tau-29')startHollowHaulage();
 if(p.nightRegister)updateNightRegister(dt);
 if(p.system==='Tau-23'){startBerylHaulage();if(p.saffronPatrols?.driftHeartbeat!=null)updateIronmereScavengers(dt)}
 updateAsterPopulation(dt);
 const f=flight,scene=world,traffic=[],retailMines=[],flyingFlares=[];updateFoundryBounty();advancePittsburghCargo(dt);updateMineWatch(dt);updateLanternClearance(dt);updateGreyhavenArrival();
 if(p.system==='Omega-3'&&p.digFractureAge<16){
  p.digFractureAge=Math.min(16,p.digFractureAge+dt);
  for(const e of world)if(e.digQuarter!==undefined)positionDigCollar(e);
 }
 if(p.system==='Omega-3'&&p.wickFractureAge<18){
  p.wickFractureAge=Math.min(18,p.wickFractureAge+dt);
  for(const e of world)if(e.wickPart!==undefined)positionWickFragment(e);
 }
 if(p.system==='New York'&&p.beckfordDestroyed){
  p.beckfordWreckAge+=dt;
  for(const e of world)if(e.collectorFragment)moveCollector(e);
 }
 if(p.isarWreckAge<16&&p.system==='New York'){
  p.isarWreckAge=Math.min(16,p.isarWreckAge+dt);
  for(const piece of world.filter(e=>e.kind==='isarWreck'))placeIsarFragment(piece,p.isarWreckAge);
 }
 if(p.foundryWrecks)for(const record of Object.values(p.foundryWrecks))if(record.system===p.system)record.age+=dt;
 let escort=world.find(e=>e.kind==='escort'&&e.mission&&!e.patrolRole&&!e.dead&&!e.docked);
 const reliefShips=p.mission?.def?.patrolCrew?world.filter(e=>e.terminalSupportSlot!=null):null;
 for(let e of [...flightActors()]){
  if(e.dead||mode!=='flight')continue;
  // Fixed basalt and ore cells are streamed by the environment. Their
  // surfaces stay in world for collision, mining, rendering and navigation.
  if(e.kind==='rock'&&(e.spireCell||e.silverCell))continue;
  advanceNpcWeapons(e,dt);let delta=V.sub(f.pos,e.pos),range=V.len(delta);
  if(e.cruiserFragment){traffic.push([e,e.pos.slice()]);continue}
  if(isFlightVessel(e)){
   traffic.push([e,e.pos.slice()]);
   if(e.trafficContact&&clearTrafficContact(e,dt))continue;
  }
  if(e.waitingForWater||e.fareBerthed)continue;
  if(e.registerRaider&&escort?.reliefFreighter&&escort.progress>=fareBreakaway){
   withdrawFareRaider(e,escort,dt);continue
  }
  if(e.acousticArray)pointCarbonArray(e,p.mission.arraySite,dt);
  if(e.routeRecorder&&e.recorded)p.mission.fareRoute.age=Math.min(2,p.mission.fareRoute.age+dt);
  if(e.registerHull!=null){advanceRegisterHull(e);continue}
  if(e.terminalSupportSlot!=null){flyTerminalSupport(e,dt);continue}
  if(e.asterVisit&&['approach','service','release'].includes(e.asterVisit.phase)){flyAsterPortVisit(e,dt);continue}
  if(e.pittsburghSlot!=null&&e.freightSlot==null)continue;
  if(e.foundryWreck){positionFoundryWreck(e);continue}
  if(e.fennPilot){flyFenn(e,dt);continue}
  if(e.hearthPacket){flyPost(e,dt);continue}
  if(e.searchFor){flyFoundryTender(e,dt);continue}
  if(e.lanternMine&&p.mission?.outlaw?.raid&&p.mission.outlaw.engaged)moveLanternBattery(e,dt);
  if(e.spireFreighter){unloadSpireFreighter(e,dt);continue}
  if(e.frostlinePlatform!=null&&!e.expeditionRole){if(isHostile(e)&&range<1200)updateDefenseBattery(e,flight,dt);continue}
  if(isWalkerRig(e)){
   if(isHostile(e)&&dist(e.pos,flight.pos)<1500)updateDefenseBattery(e,flight,dt);
   continue;
  }
  if(armedDockSolar(e)){updateBuiltGateGuns(e,dt);continue}
  if(isGasRefinery(e)||e.rift5Docks){updateRift5StationGuns(e,dt);continue}
  if(e.stationGuns||e.shelfBerth||e.shelfBattery&&!e.rockPlatform){
   const victim=e.stationGuns?asterStationOpponent(e):shelfOpponent(e);
   if(e.furnaceWatch)e.watchShutter=clamp((e.watchShutter||0)+(victim?dt:-dt)*.8,0,1);
   if(victim)updateDefenseBattery(e,victim,dt);continue;
  }
  if(e.companyPlatform){updateCompanyPlatform(e,dt);continue}
  if(e.lensLookout||e.rift41Lookout){const victim=regionalLookoutOpponent(e);if(victim)updateDefenseBattery(e,victim,dt);continue}
  if(e.spireBattery||e.verdantBattery){const enemy=isHostile(e)?flight:npcOpponent(e);if(enemy)updateDefenseBattery(e,enemy,dt);continue}
  if(e.iceBattery!==undefined){moveLanternBattery(e,dt);continue}
  if(e.yardBattery&&e.depotSlot!==undefined){updateDefenseBattery(e,depotBatteryTarget(e),dt);continue}
  if(e.strikeRole){
   if(!p.mission?.strike?.engaged||e.strikeRole==='support')continue;
   if(e.yardBattery){updateDefenseBattery(e,flight,dt);continue}
   if(e.kind==='enemy'&&!p.mission.strike.screen){moveStrikeReserve(e,p.mission.strike);continue}
  }
  if(e.courierRole){moveCourierVessel(e,p.mission?.courier);continue}
  if(e.boardHauler){moveBoardEscort(e,dt);continue}
  if(e.boardTender){moveEscortTender(e,dt);continue}
  if(e.commandFit)updateKadeCommand(e,dt);
  if(e.larchFit)updateLarchFighter(e,dt);
  if(e.cordonFit)updateCordonFighter(e,dt);
  if(e.lanternGuide){guideToLantern(e,dt);continue}
  if(e.cedarIndependentFeed!=null||e.mineWatchSlot!=null)continue;
  if(e.bellRole&&moveBell(e,dt))continue;
  if(e.bellCharge){if(!transit&&dist(e.pos,f.pos)<42)detonateBellCharge(e);continue}
  if(e.wagerWing){flyWagerWing(e,dt);continue}
  if(e.wagerRival||e.trialRival)continue;
  if(e.wagerPlatform!==undefined){fireWagerPlatform(e,dt);continue}
  if(e.greyhavenSurrender!=null&&moveGreyhavenWing(e,dt))continue;
  if(e.glassStandby!=null&&!e.retaliating)continue;
  if(e.expeditionRole&&moveExpedition(e,dt))continue;
  if(e.borderRole&&moveBorderShip(e,dt))continue;
  if(e.arrestRole&&moveArrestShip(e,dt))continue;
  if(e.disposalRole&&moveDisposalShip(e,dt))continue;
  if(e.warrantRole&&moveWarrantShip(e,dt))continue;
  if(e.outlawRole&&moveOutlaw(e,dt))continue;
  if(e.escapeRole&&step()?.escapeFlight&&moveEscapeShip(e,dt))continue;
  if(e.paleRepairRole&&!e.retaliating){moveRepairTraffic(e,dt);continue}
  if(e.reliefWatch>0&&!e.retaliating){e.reliefWatch-=dt;continue}
  if((e.torpedoSerial||e.defenseRole||e.returnRole&&step()?.stationDefense)&&moveDefenseShip(e,dt))continue;
  if(e.returnRole&&!step()?.stationDefense&&moveReturnActor(e,dt))continue;
  if(e.passageRole&&movePassageShip(e,dt))continue;
  if(e.witnessRole){moveWitness(e,dt);continue}
  if(e.witnessDeparture&&moveDepartingWitness(e,dt))continue;
  if(e.custodyRole&&(e.custodyAlly?moveCustodyWing(e,dt):moveRetrievalShip(e,dt)))continue;
  if(e.watchRaider&&holdReachPerimeter(e,dt))continue;
  if(e.huntRole&&moveHuntTraffic(e,dt))continue;
  if(e.watchRole&&moveWatchCivilian(e,dt))continue;
  if(e.gateWatch&&!npcOpponent(e))continue;
  if(e.caseWing&&(moveDepartureWing(e,dt)||moveInspectionWing(e,dt)||moveAshbyWing(e,dt)||moveHomeboundWing(e,dt)||flyCustodyLane(e,dt)))continue;
  if(e.caseWing&&!npcOpponent(e)){
   if(p.mission?.customs?.phase==='statement'&&watchShip('survey')){
     const craft=watchShip('survey'),basis=V.basis(craft.yaw,craft.pitch);
     steerPatrol(e,V.add(craft.pos,V.add(V.mul(basis[0],-31),V.mul(basis[2],-18))),80,dt);continue;
   }
   if(updateNpcLane(e,dt))continue;
   if(transit?.lane&&dist(e.pos,transit.e.pos)<230)startNpcLane(e,transit.e);
   else followWingSlot(e,dt);
   continue;
  }
  if(e.patrolRole==='cinder'||e.patrolRole==='kestrel'){continue}
  if(e.depot||e.scout||e.depotFlight!==undefined||e.isarGuide||e.bomber!==undefined)continue;
  if(e.depotSlot>=2&&holdDepotPerimeter(e,dt))continue;
  if(e.foundryWard){flyFoundryWard(e,dt);continue}
  if(e.freightSlot!==undefined){
   if(advanceFoundryBreakup(e,dt))continue;
   if(e.convoy)advanceFoundryConvoy(e,dt);
   if(e.freightSlot!==undefined)defendFoundryConvoy(e,dt);
   continue;
  }
  if(e===flight.inspector&&flyPoliceOrder(e,dt))continue;
  if(updateNpcPort(e,dt))continue;
  if(updateNpcLane(e,dt))continue;
  if(!e.commandFit&&!patrolDefenderFit(e))updateNpcCountermeasures(e,dt);
  if(e.asterTrade==='escort'||e.asterTrade==='freighter'||(e.asterHacker||e.asterCobalt)&&e.mineStock)layPatrolMine(e,dt,'mooring');
  // A friendly mail flight keeps to its timetable under fire. Use its
  // defensive mounts without pursuing a patrol away from the shipping cut.
  const mailRun=e.walkerPacket&&!e.packetPassage&&!isHostile(e)&&(e.packetHome||
   flight.autoMode==='formation'&&flight.auto===e.id&&riftPacketLink(e,laneRoutePort(packetRoute(e).fold)));
  if(e.claimTrain||e.asterTrade==='transport'||worksCarrier(e)||e.tern||e.longhand||mailRun){
   if(e.asterTrade==='transport'&&updateNpcEscape(e,dt)){defendNpcRetreat(e,dt);continue}
   const victim=npcOpponent(e)||(isHostile(e)&&range<1400?flight:null);
   const axis=victim?V.unit(V.sub(victim.pos,e.pos)):null;updateNpcEquipment(e,axis,dt,victim);
   if(victim&&range<3000)fireNpcGuns(e,axis,victim===flight?null:victim,true,victim.pos,dt);
   if(mailRun)flyWalkerPacket(e,dt);
   else if(e.tern)flyTern(e,dt);
   else if(e.longhand)flyLonghand(e,dt);
   else if(worksCarrier(e))flyWorksCarrier(e,dt);
   else if(e.asterTrade)flyAsterTrade(e,dt);else flyClaimTrain(e,dt);
   continue;
  }
  if(e.packetPassage){flyWalkerPacket(e,dt);continue}
  if(e.frontierGroup!=null&&flyFrontierPatrol(e,dt))continue;
  if(updateNpcEscape(e,dt)){defendNpcRetreat(e,dt);continue;}
  if(e.patrolRole&&returnToPrisonGuard(e)){movePatrolActor(e,dt);continue}
  const supportTarget=e.frontierGroup!=null?getE(e.frontierTarget):npcOpponent(e);
  const inWatchRange=!e.ironmereGuard||ironmereWatchCandidate(e,flight.pos);
  if((e.kind==='enemy'||e.kind==='traffic')&&((inWatchRange&&isHostile(e)&&!lettingPilotPass(e,range)&&(!(e.shelfRole||e.walkerPacket||e.claimEscort||e.saffronPatrol||e.asterTrade)||range<(e.patrolTargetRange??1500)))||supportTarget)){
   if(e.ironmereAssault)e.ironmereEngaged=true;
   prepareNpc(e);e.cruise=false;e.cruiseCharge=0;e.fire-=dt;e.slow=Math.max(0,e.slow-dt);
   const pred=V.add(f.pos,V.mul(f.vel,Math.min(.55,range/440)*.68));
   const laneVictim=!piratePursuer(e)&&getE(e.laneTarget);
   const freightTarget=e.pursuer!==undefined&&world.find(q=>q.freightSlot===e.pursuer%3&&!q.dead);
   const protecting=escort&&(e.mission&&escort.convoy||e.depotSlot>=4&&escort.bomber!==undefined);
   const assignedArchTarget=supportTarget&&p.mission?.expeditionState?.silverFlight?.battle&&(e.expeditionRole?.startsWith('advance')||e.cedarDefense);
   const guardOrder=e.defenseFoe&&supportTarget?.defenseRole==='guard'&&p.mission?.sunwardFlight?.squadron&&paleAttackGuard(e);
   const returningFire=inWatchRange&&e.cordonFit?.grade!=='ace'&&!assignedArchTarget&&!guardOrder&&e.wickPicket==null&&!(e.driftGallery&&e.health>e.maxHealth*.8&&!p.mission?.expeditionState?.driftBlockade?.diverted)&&isHostile(e)&&e.returnFireUntil>simTime&&range<680;
   const victim=e.ambushSlot!==undefined?foundryAmbushTarget(e,escort):e.depotSlot>=2&&p.mission?.assault?.rally?.wings?depotWingTarget(e):returningFire?null:e.strikeRole==='lead'&&escort?escort:e.stationStriker?watchPort():e.rescueAttacker?rescueRaiderTarget(e,escort):freightTarget||(e.escortRaider!==undefined&&escortRaiderTarget(e.escortRaider))||(protecting&&escort)||supportTarget||
     (laneVictim&&!laneOffline(laneVictim)&&laneVictim)||(reliefShips&&e.bountyLeg!=null?patrolCoverTarget(e,reliefShips,range):escort&&(!escort.registerLead||e.registerRaider)&&dist(escort.pos,e.pos)<range*.85&&escort);
   const dest=victim?.bellStation?berthFrame(victim).mouth:e.stationStriker&&victim===watchPort()&&reachWingAtStation()?reachLeakPoint(victim,e.passSlot):victim?.kind==='lane'?laneBrackets(victim)[0]:victim?victim.pos:pred,vec=V.sub(dest,e.pos),bearing=Math.atan2(vec[0],vec[2]),phase=simTime*.52+e.t0;
   const freeFlightPass=!p.mission&&!e.mission&&!e.structure&&!e.capital&&npcHullSpec(e);
   const start=e.pos;
   if(e.defenseFoe&&!e.bombRun&&p.mission?.sunwardFlight?.squadron)flyPaleAttackPass(e,dest,dt);
   else if(e.amberWing==='press')flyPressPass(e,dest,dt);
   else if(e.forgeInterceptor!=null)flyForgeInterceptor(e,dest,dt);
   else if(e.digInterdictor)flyDigPass(e,dest,dt);
   else if(e.expeditionRole&&p.mission?.expeditionState?.vigilAmbush&&p.mission.expeditionState.phase==='ambush')flyBadlandsPass(e,dest,dt);
   else if(e.registerRaider&&escort?.reliefFreighter)flyFareAttack(e,escort,dest,dt);
   else if(e.foundryPass!==undefined||freeFlightPass||e.wickPicket!=null||e.raidPilot||e.icePilot||e.collectorWing||e.academyWing||e.cordonFit||e.huntNavy&&brasswaterPatrol()||e.caseWing&&(supportTarget?.watchRaider||supportTarget?.huntFoe&&brasswaterPatrol())||e.patrolRole&&supportTarget||e.expeditionFoe&&(step()?.krell||step()?.yard||step()?.arch||step()?.kessel||step()?.president||step()?.lair)||e.strikeRole||e.escortRaider!==undefined||e.recoveryRole||(e.bountyLeg!==undefined&&!e.structure)||e.borderRole||e.arrestRole||e.disposalRole||e.warrantRole==='wing'||e.bellFoe||e.rescueAttacker||e.huntFoe||e.watchRaider||e.custodyRole||e.passageRole||e.returnRole||e.defenseRole)flyCombatPass(e,dest,dt,e.foundryPass??e.rescueSlot??e.passSlot??(e.patrolRole||freeFlightPass?e.id:undefined));
   else if(!e.structure){
    const desired=bearing+(range<95?1.65:range<240?.52*Math.sin(phase):.11*Math.sin(phase*1.5));
    const turn=dt*1.7,yaw=normAngle(e.yaw+clamp(normAngle(desired-e.yaw),-turn,turn));
    const angle=clamp(Math.atan2(vec[1],Math.hypot(vec[0],vec[2]))+.14*Math.sin(phase),-1,1);
    e.pitch+=(angle-e.pitch)*dt*2;e.roll=Math.sin(phase)*.35;
    const pace=(e.capital?10:range>480?94:range<65?69:40)*(e.slow?.25:1);
    e.yaw=e.veilSlot!=null&&supportTarget&&range<200?friendlyPassYaw(e,yaw,pace,turn):yaw;
    e.vel=V.mul(V.basis(e.yaw,e.pitch)[2],pace);e.pos=V.add(e.pos,V.mul(e.vel,dt));
   }
   if(e.ambientRaider&&freeFlightPass)clearCivilianTraffic(e,start,dt);
   if(e.expeditionRole&&!e.structure&&!e.capital&&e.rescueBoat==null){
    const s=p.mission?.expeditionState;
    if(s?.vigilArray?.gateWatch||s?.prisonEscape)clearFoldWing(e,start,dt,rescueGate());
    else if(s?.vigilArray&&s.phase==='scramble')clearFoldWing(e,start,dt);
    else if(s?.prisonReturn)clearRecoveryTraffic(e,start,dt,s.prisonReturn);
    else if(s?.plasmaWatch)clearPlasmaTraffic(e,start,dt);
    else if(s?.colonyRescue)clearColonyTraffic(e,start,dt);
   }
   const opponent=victim?.kind==='lane'||victim?.bellStation||victim&&e.stationStriker&&reachWingAtStation()?{pos:dest}:victim||f;
   if(e.perimeterWatch){updateDefenseBattery(e,opponent,dt);continue}
   updateNpcEquipment(e,V.unit(vec),dt,opponent);
   fireCombatSalvo(e,opponent.pos,victim,dt);
  }else if(e.asterTrade){updateNpcEquipment(e,null,dt);flyAsterTrade(e,dt)}else if(e.saffronPatrol){updateNpcEquipment(e,null,dt);flySaffronPatrol(e,dt)}else if(e.claimEscort){updateNpcEquipment(e,null,dt);flyClaimEscort(e,dt)}else if(e.walkerPacket){updateNpcEquipment(e,null,dt);flyWalkerPacket(e,dt)}else if(e.shelfRole){updateNpcEquipment(e,null,dt);sailShelfPilot(e,dt)}else if(e.patrolRole){movePatrolActor(e,dt)}else if(e.isarKey==='ward'&&p.mission?.isar?.phase==='lane'){
   if(transit?.lane&&dist(e.pos,transit.e.pos)<230)startNpcLane(e,transit.e);
   else followWingSlot(e,dt);
  }else if(e.searchWing){followWingSlot(e,dt)}else if(e.kind==='traffic'||e.kind==='enemy'){updateNpcEquipment(e,null,dt);if(updateNpcRoute(e,dt))continue;e.yaw+=dt*.043;e.vel=V.mul(V.basis(e.yaw,0)[2],e.pace||35);e.pos=V.add(e.pos,V.mul(e.vel,dt))}
  else if(e.rescue){updateRescueCraft(e,range,dt)}
  else if(e.awaitingRepair){e.vel=[0,0,0]}
  else if(e.reliefFreighter){if(advanceReliefFreighter(e,range,dt))break}
  else if(e.kind==='escort'){if(range<500){e.vel=V.mul(e.axis,27);e.pos=V.add(e.pos,V.mul(e.vel,dt));e.progress+=dt;rememberEscort(e);if(e.progress>=16){
   if(e.registerAxis&&registerReceptionLeg())p.mission.reception={pos:e.pos.slice(),yaw:e.yaw,pitch:e.pitch,side:e.registerAxis};
   progressStage();break
  }}else e.vel=[0,0,0]}
  else if(e.kind==='racer'){let ring=world.find(q=>q.kind==='ring'&&q.seq>=e.seq);if(ring){let v=V.sub(ring.pos,e.pos),l=V.len(v);e.vel=V.mul(V.unit(v),37);e.pos=V.add(e.pos,V.mul(e.vel,dt));e.yaw=Math.atan2(v[0],v[2]);e.pitch=Math.asin(clamp(v[1]/(l||1),-1,1));if(l<32)e.seq++}else e.vel=[0,0,0]}
  else if(e.kind==='ring'&&e.wagerGate===undefined&&e.wagerSurveyGate===undefined&&step()?.kind==='race'&&e.seq===p.mission?.n&&(e.courierGate?passedCourierGate(e,playerFrom,f.pos):range<e.r)){e.dead=true;sound('scan');progressStage();break}
  else if(e.kind==='mine'){if(e.mineSpec?.cartridge)retailMines.push(e);else updateMine(e,dt)}
  else if(e.kind==='decoy'){if(e.flareSpec)flyingFlares.push([e,e.pos.slice()]);updateCountermeasure(e,dt)}
  if(!transit&&e.special==='arch'&&!e.cedarRetreat&&range<900)collideArchRock(e);
  if(!transit&&((e.kind==='station'&&e.special==='arch'&&!hasFixedBerth(e)&&range<e.r+3)||(e.kind==='planet'&&range<e.r))){let normal=range>0?V.mul(delta,1/range):[0,1,0];f.pos=V.add(e.pos,V.mul(normal,e.r+5));const impact=V.dot(f.vel,normal);if(impact<0){f.vel=V.sub(f.vel,V.mul(normal,impact*1.5));if(f.speed>35&&simTime-f.lastHit>1.4)takeHit(Math.min(18,f.speed*.07))}}
 }
 // The carrier wings cross on the way to their assigned slots. They
 // hold still until Orrel gives the order, then separate through the gate.
 const sortie=p.mission?.expeditionState;
 if((sortie?.ridgeFlight||sortie?.gateSortie&&sortie.phase!=='start')&&mode==='flight'&&f===flight)separateRidgeTraffic(traffic,playerFrom,dt);
 if(sortie?.outerFlight&&mode==='flight'&&f===flight)separateOuterTraffic(traffic,playerFrom,dt);
 if(sortie?.innerFlight&&sortie.phase!=='portalFilm'&&mode==='flight'&&f===flight)separateInnerTraffic(traffic,playerFrom,dt);
 ageNpcCruiseDisruptions(dt);
 if(step()?.kind==='hunt'&&p.system===p.mission.system)updateHunt(dt);
 if(recoveringAshby()&&!prisonerTow){updatePodRecovery(dt);if(mode!=='flight')return}
 if(step()?.bondedManifest&&p.system===p.mission.system)updateCustoms(dt);
 if(step()?.kind==='crossing')updateAshbyGate(dt);
 if(step()?.kind==='custody'&&p.mission.system===p.system)updateCustodyEscort(dt);
 else if(step()?.ashbyHandoff&&p.system===p.mission.system)updateSlateHandoff();
 if(witnessAssignment())updateWitness(dt);
 const road=copperJourney()||p.copperWork;if(road&&(step()?.willardMeeting||p.system==='New York'||!road.witness?.started))copperComms(road);
 if(step()?.barrera&&p.mission.system===p.system)updatePassage(dt);
 if(['returnPatrol','cruiserRun'].includes(step()?.kind)&&p.mission.system===p.system)updateSunwardFlight(dt);
 if(step()?.stationDefense&&p.mission.system===p.system)updateDefense(dt);
 if(bellLeg()&&p.mission.system===p.system)updateBell(dt,playerFrom);else if(p.mission?.bellCalls)speakBell(dt);
 if(wagerIsRunning())updateWagerRace(dt);
 if(expeditionLeg()&&p.system===p.mission.system)updateExpedition(dt);else if(p.mission?.quillRevision||p.mission?.krellRevision||p.mission?.yardRevision||p.mission?.archRevision||p.mission?.kesselRevision||p.mission?.rescueRevision||p.mission?.lairRevision||p.mission?.evacRevision)speakExpedition();
 if(outlawStage()&&p.mission.system===p.system)updateOutlaw(dt);
 if(step()?.escapeFlight&&p.mission.system===p.system)updateEscapeFlight(dt);
 if(step()?.patrol&&p.system===p.mission.system)updatePatrol(step(),dt);
 if(step()?.kind==='meet'&&p.system===p.mission.system)updateWardMeeting(dt);
 if(step()?.kind==='incident'&&p.system===p.mission.system)updateIsarIncident(dt);
 if(step()?.kind==='assault'&&p.system===p.mission.system)updateDepotAssault(dt);
 if(step()?.kind==='boardTrial'&&p.system===p.mission.system)updateBoardTrial(dt,playerFrom);
 if(step()?.kind==='race'&&p.system===p.mission.system){
  const m=p.mission,c=m.source==='job'&&m.courierCourse;
  if(!c||m.n>0)ringTime-=dt;if(c)c.remaining=ringTime;
  if(ringTime<=0){m.n=0;if(c)c.remaining=c.limit;buildStage(false);notify(c?'Time expired. Return to the starting gate.':'Time expired. Course reset.',2600)}
 }
 if(mode==='flight'&&f===flight&&dt>0){
  const live=scene===world?traffic:traffic.filter(([e])=>world.includes(e));
  resolveMovingTraffic(live,playerFrom,dt);
  if(p.system==='Tohoku')clearCedarBore();
 }
 // A scripted jump or respawn has no path through the intervening space.
 vesselStepOrigins=new Map(traffic.filter(([e,before])=>{const moved=dist(e.pos,before);return moved>1e-9&&moved<=40+dt*(100+V.len(e.vel))*1.6}));
 for(const [flare,origin] of flyingFlares)vesselStepOrigins.set(flare,origin);
 if(depotCases)for(const [e,origin] of depotCases)vesselStepOrigins.set(e,origin);
 if(prisonerTow)prisonerTow.pod.towStep=prisonerTow;
 try{
  for(const mine of retailMines)if(!mine.dead&&mode==='flight'&&(scene===world||world.includes(mine)))updateMine(mine,dt,playerFrom);
  if(bolts.length>=4)volleyBounds=new Map();
  for(const b of bolts){
   if(mode!=='flight')break;
   updateProjectile(b,dt,playerFrom);
  }
 }finally{volleyBounds=null;vesselStepOrigins=null;if(prisonerTow)delete prisonerTow.pod.towStep}
 if(prisonerTow&&mode==='flight'&&!prisonerTow.pod.dead){
  if(prisonerTow.arrived)collectAshbyPod(prisonerTow.pod,prisonerTow.end);
  else if(recoveringAshby())updatePodRecovery(dt);
 }
 bolts=bolts.filter(b=>b.age<b.ttl);for(let q of debris){q.age+=dt;q.pos=V.add(q.pos,V.mul(q.vel,dt));q.vel=V.mul(q.vel,Math.exp(-dt*1.6))}debris=debris.filter(q=>q.age<q.ttl);bankTraffic(dt);updateHullBreaks(dt);breakLostHulls();if(world.some(e=>e.dead))world=world.filter(e=>!e.dead);
}
