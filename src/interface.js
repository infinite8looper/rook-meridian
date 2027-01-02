'use strict';
const stack=[];let selectedShip=0,selectedGun=0,gunTier=1,armTab='guns',marketBatch=1,barIndex=0,boardSeed=0,quickHint='',padActive=false,importBusy=false;
function button(label,action,cls='act',title='',disabled=false){return '<button type="button" data-action="'+esc(action)+'" class="'+cls+'"'+(title?' title="'+esc(title)+'" aria-label="'+esc(title)+'"':'')+(disabled?' disabled':'')+'>'+esc(label)+'</button>'}
let storyBackdrop=null;
const storyCastPositions={
 'night-ferry-letter':{'President Ivers':24,Kade:45},
 'night-ferry-mess':{Ward:18,Rook:51,Kade:84},
 'juniper-requisition':{'President Ivers':33,Orrel:64},
 'night-ferry-introduction':{'President Ivers':30,Orrel:68},
 'prison-shutter':{Rook:26,Kade:59},
 'prison-rescue':{'President Ivers':32,Kade:68},
 'prison-ward':{'President Ivers':14,'Chancellor Vey':91},
 'spire-border-papers':{'Elias Rook':28,Hasumi:53,Kade:84},
 'arch-bar-chart':{'Elias Rook':26,Onda:64},
 'arch-supper-chart':{'Elias Rook':27,Onda:69},
 'hearth-border-envoy':{'Elias Rook':24,'Nami Kade':50,'Petra Ilan':78},
 'hearth-afterwatch':{'Elias Rook':23,'Nami Kade':51,'Ellis Ward':83},
 'hearth-last-booth':{'Elias Rook':22,Orrel:78}
};
// Horizontal background positions for a narrow crop. These differ from
// the zoom pivot. Listen on the other actor when a voice is off camera.
const storyPortraitPositions={
 'badlands-roster':{Rook:24,listener:80},
 'prison-rescue':{'President Ivers':19,listener:81},
 'prison-ward':{'Chancellor Vey':91,listener:0},
 'night-ferry-letter':{Kade:45,listener:17},
 'night-ferry-mess':{Ward:11,Rook:52,Kade:96,listener:52},
 'hearth-afterwatch':{'Elias Rook':14,'Nami Kade':58,'Ellis Ward':97,listener:14},
 'hearth-last-booth':{'Elias Rook':17,Orrel:94,listener:94},
 'hearth-border-envoy':{'Elias Rook':15,'Nami Kade':50,'Petra Ilan':88,listener:50},
 'night-ferry-introduction':{Orrel:76,listener:24}
};
function frameStorySpeaker(art,speaker){
 const shot=backdrop.querySelector('.story-camera');if(!shot)return;
 // The flight deck uses full radio names. The mess was blocked using
 // surnames, including for the steam anchored to each person's cup.
 if(art==='night-ferry-mess')speaker=({'Ellis Ward':'Ward','Elias Rook':'Rook','Nami Kade':'Kade'})[speaker]||speaker;
 const cast=storyCastPositions[art],focus=cast?.[speaker],crop=storyPortraitPositions[art];
 shot.style.setProperty('--subject',(focus??50)+'%');
 shot.style.setProperty('--framing',focus!=null?1.10:1.035);
 if(crop)shot.style.setProperty('--portrait-focus',(crop[speaker]??crop.listener)+'%');
}
function showPortWindow(prefix,view,labels,place,title,returnLabel,returnTab,visit=''){
 mode='station';page='station';lastPortTab=prefix+view;
 setBackdrop('');overlay.style.display='none';ui.className='hearth-meeting';
 const switches=Object.entries(labels).map(([key,label])=>button(label,'dock:'+prefix+key,key===view?'act primary':'act','',key===view)).join('');
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">'+esc(place)+'</span><h1>'+esc(title)+'</h1></div></header>'+visit+'<nav class="wager-windows">'+switches+button(returnLabel,'dock:'+returnTab,'act')+'</nav>';
 ensurePadFocus();
}
function openPaintedRoomMotion(camera,art,shade,drawRoom,keepProps=false){
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if((still&&!keepProps)||!camera.isConnected)return;
 const el=document.createElement('div');el.setAttribute('aria-hidden','true');
 el.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none';camera.appendChild(el);
 const tint=document.createElement('div');tint.style.cssText='position:absolute;inset:0;pointer-events:none';tint.style.backgroundImage=shade;
 camera.style.backgroundImage='url("'+Art.url('art/'+art+'.webp')+'")';camera.appendChild(tint);
 portMotion={el,camera,art,t:0,frame:-1,drawRoom,still};drawRoom(portMotion,0);
}
function setStoryBackdrop(art,{alt,unshaded,cut=false}={}){
 if(storyBackdrop===art)return;
 const previous=storyBackdrop?backdrop.style.backgroundImage:null;
 // Preserve the actual prop pose and framing through the crossfade.
 const detail=(storyBackdrop==='cedar-valve-mark'||storyBackdrop==='cedar-frost'||storyBackdrop==='arch-recorder'||storyBackdrop==='spire-sunday')&&backdrop.querySelector('.story-camera');
 setBackdrop('dock');storyBackdrop=art;
 const shade=art==='arch-supper-chart'||art==='arch-bar-chart'||art.startsWith('brass-spire-')||art.startsWith('slate-night-')||art==='slate-noodle-counter'?'linear-gradient(0deg,#05101838,transparent 20%)':'linear-gradient(0deg,#051018 0%,transparent 42%)';
 backdrop.style.backgroundImage=(unshaded?'':shade+',')+'url("'+Art.url('art/'+art+'.webp')+'")';
 const camera=document.createElement('div');camera.className='story-camera';camera.style.backgroundImage=backdrop.style.backgroundImage;backdrop.appendChild(camera);
 if(alt){camera.setAttribute('role','img');camera.setAttribute('aria-label',alt)}
 if(art==='folio-network')lightFolioNetwork(camera);
 if(art==='juniper-hatch'){
  camera.classList.add('evac-camera');
  openPaintedRoomMotion(camera,art,shade,drawJuniperApron,true);
 }
 if(art==='juniper-tower')openPaintedRoomMotion(camera,art,'none',drawJuniperTower,true);
 if(art==='juniper-runway')openPaintedRoomMotion(camera,art,shade,drawJuniperRunway,true);
 if(art==='juniper-pump')openTerraceWater(camera,unshaded?'none':shade);
 if(art==='night-ferry-mess')openPaintedRoomMotion(camera,art,shade,drawSlateSteam);
 if(previous&&!cut&&backdrop.animate&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  const still=document.createElement('div');still.className='story-dissolve';still.style.backgroundImage=previous;backdrop.appendChild(still);
  if(detail){
   still.style.backgroundSize=detail.style.backgroundSize;
   still.style.backgroundPosition=detail.style.backgroundPosition;
   const live=detail.querySelector('.cedar-inspection');
   if(live)still.appendChild(live);
  }
  const animation=still.animate([{opacity:1},{opacity:0}],{duration:560,easing:'ease-out'});animation.onfinish=()=>still.remove();
 }
}
function setBackdrop(cls,port=null){
 if(portMotion?.drawRoom)portMotion=null;
 storyBackdrop=null;dockVista=null;
 backdrop.querySelectorAll('.story-dissolve,.story-camera,.wick-frame,.rift-canteen,.willow-saloon,.port-apron,.apron-stencil,.apron-shadows,.apron-craft').forEach(el=>el.remove());
 backdrop.className=cls;backdrop.style.backgroundImage='';backdrop.style.display=cls?'block':'none';
 overlay.style.display=cls?'none':'block';
 $('#space').style.visibility=['home','dock','bar'].includes(cls)?'hidden':'visible';
 if(cls==='landing')openPortVista(port);
}
// A phone has no mouse or keyboard: name the input the pilot actually has.
function inputStatusLabel(){if(padActive)return 'CONTROLLER CONNECTED';return globalThis.matchMedia?.('(pointer:coarse)').matches&&navigator.maxTouchPoints>0?'TOUCH SCREEN':'MOUSE + KEYBOARD'}
// iPhone Safari has no element fullscreen at all: do not offer a control that cannot work.
function fullscreenAvailable(){const el=document.documentElement;return !!(el.requestFullscreen||el.webkitRequestFullscreen)}
function fullscreen(){const el=document.documentElement;try{let v;if(document.fullscreenElement||document.webkitFullscreenElement){v=document.exitFullscreen?document.exitFullscreen():document.webkitExitFullscreen()}else if(el.requestFullscreen)v=el.requestFullscreen();else if(el.webkitRequestFullscreen)v=el.webkitRequestFullscreen();else notify('Use the green fullscreen button on your Mac window.');if(v?.catch)v.catch(()=>notify('Use the green fullscreen button on your Mac window.'))}catch{notify('Use the green fullscreen button on your Mac window.')}}
function showHome(){mode='home';page='home';stack.length=0;flight&&(flight.auto=null);resetFlightPointer();setBackdrop('home');ui.className='';ui.innerHTML='<div class="shell"><div class="topline"><div class="mark"><i></i>SIRIUS SECTOR</div><div class="util">'+button(prefs.music?'♪  Music on':'♪  Music off','musichome','iconbtn','Toggle music')+button(prefs.voice?'Voices on':'Voices off','voicehome','iconbtn','Toggle dialogue voices')+(fullscreenAvailable()?button('⛶  Fullscreen','full','iconbtn','Toggle fullscreen'):'')+'</div></div><div class="homebody"><div class="overline">Spaceflight simulator</div><h1 class="wordmark">Rook Meridian</h1><div class="menustack">'+[['Campaign','campaigns','▸',true],['Free flight','slot:free','✧'],['Saved pilots','saves','≡'],['Flight manual','manual','≡'],['Options','options','⚙']].map(([s,a,g,pri])=>'<button class="menubtn '+(pri?'primary':'')+'" data-action="'+a+'"><span class="glyph">'+g+'</span>'+s+'</button>').join('')+'</div></div><footer class="footline"><div><i class="led"></i> <a class="studio-credit" href="https://infinite8looper.github.io/" target="_blank" rel="noopener">infinite8looper studios</a></div><div><span id="inputstatus">'+inputStatusLabel()+'</span> &nbsp; '+button('About','about','smallBtn')+'</div></footer></div>';ensurePadFocus()}
function serviceNavigation(){
 return '<button type="button" class="smallBtn bay-menu" data-action="baymenu" aria-expanded="false">Station menu</button>';
}
function shell(label,title,body,foot='',tabs='',bg='menu'){setBackdrop(bg);ui.className='';ui.innerHTML='<section class="panel"><header class="viewhead"><div><div class="eyebrow">'+esc(label)+'</div><h1>'+esc(title)+'</h1></div><div class="row">'+(p&&mode!=='home'&&page!=='campaigns'?' <span class="wealth">'+num(p.credits)+' cr</span>':'')+(mode==='station'&&body?.includes?.('data-service-inspection')?serviceNavigation():'')+button(mode==='station'?'Launch':'Back',mode==='station'?'launch':'back','back')+'</div></header>'+tabs+'<div class="panelmain">'+body+'</div>'+(foot?'<footer class="panelFoot">'+foot+'</footer>':'')+'</section>';ensurePadFocus()}
function descriptor(){return mode==='station'?'station:'+lastPortTab:mode==='menu'?page:mode}
function openPage(key,push=true){
 if(page==='notebook')releaseNotebookOrbit();
 if(push)stack.push(descriptor());
 if(mode==='flight'||key==='log'){
  clearTimeout(notify.timer);$('#toast').classList.remove('show');
 }
 if(mode==='flight'){
  save();
  const bell=p.mission?.bellFlight?.recording;
  if(radio&&AudioDeck.isSpeaking()&&(radio.orderBook&&radio.orderVoiced||bell?.voice&&bell.voice===VoiceBank.key(radio.line,radio.speaker)))radio=null;
 }
 if(radio?.terminalClosing===p?.mission?.terminalClosing&&radio?.terminalClosing){
  if(mode==='station')save();
  if(radio.terminalClosing.recording)radio.terminalPaused=true;
 }
 resetFlightPointer();AudioDeck.stopVoice();mode='menu';page=key;
 if(key==='tradeBids'){tradeBidsPage();return}
 if(key==='saves')pilotSavesPage();else if(key==='cargo')cargoPage();else if(key==='campaigns')campaignPage();else if(key==='pause')pausePage();else if(key==='manual')manualPage();else if(key==='options')optionsPage();else if(key==='bindings')bindingsPage();else if(key==='map'){mapChoice=mapChoice&&systemByName(mapChoice)?mapChoice:routeEnd||p.system;mapPage()}else if(key==='targetstatus')targetStatusPage();else if(key==='contacts'){if(push){navChoice=target()?.id||world[0]?.id;contactBand='All'}contactsPage()}else if(key==='notebook')notebookPage();else if(key==='recorder'){if(push)recorderOffset=0;recorderPage()}else if(key==='log')logPage();else if(key==='addresses')addressBookPage(push);else if(key==='about'||key==='references')referencePage()}
function back(){
 if(mode==='station'&&flight.portRequest?.kind==='launch'){doAction('launch');return}
 if(page==='log'||page==='addresses')AudioDeck.stopConversation();
 if(page==='notebook')releaseNotebookOrbit();
 if(mode==='station'&&counter.view?.apron){closeApronInspection();return}if(mode==='station'&&ui.classList.contains('apron-view')){toggleApronView();return}if(page==='shipExchange'){stationPage('ships');return}if(page==='wagerStart'){acceptWagerStart();return}if(page==='podLoss'){showHome();return}if(mode==='cine'){advanceScene(true);return}if(mode==='flight'){openPage('pause');return}if(mode==='station'){if(lastPortTab!=='concourse')stationPage('concourse');else openPage('pause');return}if(mode==='dead'){respawn();return}let prev=stack.pop()||'home';if(prev==='flight'){enterFlight(true,true);return}if(prev==='home'){showHome();return}if(prev.startsWith('station:')){stationPage(prev.slice(8));return}openPage(prev,false)}
function campaignPage(){
 if(!readStore(slotKey('classic'),null))for(const path of havenMaterials)Art.image(path);
 let parts=[['classic','The Hollow Choir','Haven Seven cost Elias Rook his ship. The man who owes him a fortune is in hospital. Nami Kade has a convoy job for him.'],['register','The Second Register','Dock Control says tug captain Kojo Vale is dead. He just called Kade. As Rook, follow his trail to a fleet of vanished ships.']];
 shell('Pilot records','Campaigns','<div class="cards campaign-slots">'+parts.map(([id,name,brief])=>{let slot=readStore(slotKey(id),null);return '<article class="card"><div class="eyebrow">'+(id==='classic'?'Elias Rook':'Elias Rook · The Vale case')+'</div><h2>'+esc(name)+'</h2><p>'+esc(brief)+'</p><p class="small">'+(slot?'Pilot saved · '+esc(slot.system)+' · '+num(slot.credits)+' cr':'13 chapters · separate pilot save')+'</p>'+button(slot?'Continue campaign':'Begin campaign','slot:'+id,'act '+(id==='classic'?'primary':''))+(slot?button('Restart campaign','restart:'+id,'smallBtn'):'')+'</article>'}).join('')+'</div>',button('About Rook Meridian','about','smallBtn'))}
function kesselLaunchBrief(st){
  if(!st?.kessel||p.mission.system!==p.system)return;
  if(st.expedition==='kesselYard'&&p.port==='Bruchsal Base')return 'Launch from Amber Rest with the plans. Follow Otto to the staging light outside the minefield.';
  if(st.expedition==='kesselRelief'&&p.port==='Holstein')return 'Launch from Juniper Rest. Meet von Kessel above the terraces for the flight to Amber Rest.';
  if(st.expedition==='kesselPapers'&&p.port==='New Berlin')return 'Launch from Eisenmark and listen for Marta Seifert aboard Tin Kettle.';
  if(st.expedition==='kesselDepart'&&p.port==='Kyoto Base')return 'Launch from Brass Spire. Join Hasumi outside the port for the crossing to Veil-13.';
}
function assignmentText(){
 return controlText(assignmentBrief());
}
function assignmentBrief(){
 const st=step();
 if(p.slot==='register'&&p.mission?.source==='story'&&st){
   const stop=p.port&&valeServiceNeed();
   const next=p.port?(stop?stop+'. Repair & resupply at the Concourse, then launch for '+p.mission.system+'.':'Launch to resume the assignment.'):p.system!==p.mission.system?'Follow the marked route to '+p.mission.system+' (N → F3).':registerHint(st);
   return currentDef().brief+' '+st.text+' '+next;
 }
 if(st&&p.mission.courier&&!p.mission.def.chairPayroll)return courierBrief(st);
 if(boardEscortActive())return boardEscortOrders().slice(0,2).join(' · ');
 if(p.mission?.strike){
  const guide=strikeGuide();
  if(guide)return guide.title+' '+guide.hint;
 }
 if(p.mission?.trial){
  const guide=trialGuide();
  if(guide)return guide.title+' '+guide.hint;
 }
 if(arrestJob()){
  const guide=custodyGuide();
  return guide.title+' '+guide.hint;
 }
 if(p.mission?.recovery&&p.system===p.mission.system)return recoveryOrders().join(' ');
 if(st?.fieldHandoff&&surveyDeskReady())return surveyDeliveryBrief();
 if(!p.port&&st&&p.system===p.mission.system){
  if(st.kind==='fieldSurvey')return surveyOrders(true).join(' ');
  if(st.fieldHandoff&&p.mission.fieldSurvey)return surveyLandingOrders(st).join(' · ');
  if(st.kind==='bounty')return bountyOrders().join(' ');
 }
 if(st?.willardMeeting||st?.kind==='witness'){
  const travel=copperTravelTarget();if(travel)return copperTravelOrders(travel).join(' ');
 }
 if(st?.willardMeeting)return willardMeetingBrief(st);
 if(st?.kind==='witness'){
  if(p.port||p.system!==p.mission.system)return 'The bartender sent you to Copper Reach. '+(p.port?'Launch and follow the marked route.':'Objective (N) → Dock (F3) at the Sunward gate.');
  return witnessOrders().join(' ');
 }
 if(st&&p.slot==='classic'&&p.mission.source==='story'&&p.mission.index===2&&p.mission.system===p.system){
  const brief=researchBrief(st);
  if(brief)return brief;
 }
 if(st?.briefing==='departure')return departureBrief();
 if(st?.escapeFlight&&p.system===p.mission.system)return escapeBrief();
 if(st?.labMeeting&&p.system===p.mission.system)return beckfordBrief();
 if(st?.refugeRoom==='lantern'&&p.system===p.mission.system)return lanternBrief();
 if(st?.refugeRoom==='tobin'&&p.system===p.mission.system)return greyhavenBrief();
 if(st?.wayfarer==='raid'&&p.port==='Mactan Base')return 'Mair gave you two routes out. Make any repairs now, then launch to rejoin Kade outside Lantern Anchor.';
 if(st?.wayfarer&&!p.port&&p.system===p.mission.system){
  const purpose=st.wayfarer==='siege'?'Van Esch referred you to Rowan Quill. The patrol has found the lab. ':
    p.mission.outlaw?.raid&&p.mission.outlaw.open?'Split up to lose the patrol. Kade will look for Quill. Take shelter with Tobin. ':'';
  return purpose+outlawOrders().join(' ');
 }
 if(st&&p.slot==='classic'&&p.mission.source==='story'&&p.mission.index===4&&p.mission.system===p.system){
  const brief=quillBrief(st);
  if(brief)return brief;
 }
 if(st&&p.slot==='classic'&&p.mission.source==='story'&&p.mission.index===5&&p.mission.system===p.system){
  const brief=wagerBrief(st)||bellBrief(st);
  if(brief)return brief;
 }
 if(st&&p.slot==='classic'&&p.mission.source==='story'&&p.mission.index===6&&p.mission.system===p.system){
  const brief=krellDepartureBrief(st);
  if(brief)return brief;
 }
 if(st?.yardRoom==='hold'&&yardRoom()==='hold')return heronHoldBrief();
 if(st?.sphere&&!p.port&&p.mission.system===p.system&&p.mission.expeditionState?.leg===st.expedition)
  return sphereOrders().filter(Boolean).map(line=>DisplayNames.text(line)).join(' ');
 if(st?.evac&&p.mission.system===p.system){
  if(p.port==='Toledo'&&st.expedition==='juniperDefense')return 'Launch from Juniper Beacon. Join Amber flight above the ridge to protect the runway.';
  if(p.port==='Toledo'&&st.expedition==='juniperLift')return 'Launch from Juniper Beacon and meet the survey lighter carrying Quill and Senet.';
  if(p.port===ferryName&&st.expedition==='choirIngress')return 'Launch from Night Ferry. Form up within 320 m of Orrel.';
  if(!p.port&&p.mission.expeditionState?.leg===st.expedition)return evacuationOrders().map(line=>DisplayNames.text(line||'')).join(' ');
 }
 if(st?.evacRoom&&evacuationRoom()===st.evacRoom)return evacuationBrief(st.evacRoom);
 if(st?.lairRoom&&lairRoom()===st.lairRoom)return lairRoomBrief(st.lairRoom);
 if(st?.expedition==='cellRaid'&&p.port===ferryName)return 'Launch from Night Ferry into the plasma cloud. Wait for Orrel’s survey fix, then use Go To.';
 if(st?.lair&&!p.port&&p.mission.system===p.system&&p.mission.expeditionState?.leg===st.expedition)return lairOrders().join(' ');
 if(st?.rescueRoom&&presidentialRoom()===st.rescueRoom)return rescueRoomBrief(st.rescueRoom);
 if(st?.expedition==='rescueEscape'&&p.port==='Prison Station Mitchell'){
  const cap=ship().repairCapacity;
  const check=p.hull<maxHull()||projectorIntegrity()<1||p.bats<cap||p.bots<cap;
  return (check?'Consider Repair & resupply in the hangar before launch. Batteries '+p.bats+'/'+cap+' · Nanobots '+p.bots+'/'+cap+'. ':'')+
   'Launch from the infirmary. President Ivers is aboard Kade’s fighter. Follow Greyfin to the return gate.';
 }
 if(st?.expedition==='rescueShortcut'&&p.port==='Buffalo Base')return 'Launch from the repair berth. Wait for Strider to split the flight before taking the inner fold.';
 if(st?.president&&!p.port&&p.mission.system===p.system&&p.mission.expeditionState?.leg===st.expedition)return rescueOrders().join(' ');
 if(st?.expedition==='rescueDeparture'&&p.port===ferryName)return 'Launch from Night Ferry. Follow Kade and Ward to the Badlands passage.';
 if(st?.kesselRoom&&kesselRoom()===st.kesselRoom)return kesselTableBrief(st.kesselRoom);
 if(st?.kessel&&p.mission.system===p.system){
  const departure=kesselLaunchBrief(st);if(departure)return departure;
  const s=p.mission.expeditionState;
  if(!p.port&&s?.leg===st.expedition&&(s.veilDeparture||s.veilFleet||s.eisenmarkApproach||s.eisenmarkInspection||s.forgeConvoy||s.amberDefense||s.forgeSortie||s.tidalFlight))return kesselOrders().join(' ');
 }
 if(st?.archRoom&&archRoom()===st.archRoom)return st.archRoom==='map'?ondaTableBrief():folioRoomBrief(st.archRoom);
 if(st?.briefing==='yard'&&yardRoom()==='offer')return slateOfferBrief();
 if(st?.arch&&p.mission.system===p.system){
  if(st.expedition==='archDeparture'&&p.port==='Kyoto Base')return 'Launch from Brass Spire. Listen to Onda on the old yard frequency for the eastern passage.';
  const s=p.mission.expeditionState;
  if(!p.port&&s?.leg===st.expedition&&(s.archDeparture||s.cedarEscort||s.silverFlight))return archOrders().join(' ');
 }
 if(st?.yard&&p.mission.system===p.system){
  if(st.expedition==='yardOutbound'&&p.port==='Shinagawa Station')return 'Launch from Slate Landing. Take point for Onda and Kade on the way to Glass Heron.';
  const s=p.mission.expeditionState;
  if(!p.port&&s?.leg===st.expedition&&(s.serpentFlight||s.heartwaterFlight||s.heronEscort||s.spireArrival))return yardOrders().join(' ');
 }
 if(st?.briefing==='ashby')return ashbyBrief();
 if(st&&p.mission.source==='story'&&p.slot==='classic'&&p.mission.index===1&&p.system===p.mission.system){
  if(p.port){
   if(st.ashbyHandoff&&p.mission.transferDeck)return p.mission.custodySigned?
    'Slate Reach signed for Ashby. Stay for Kade’s reply to your lead from Hearth.':
    'Ashby is on the receiving deck at Slate Reach. Wait for the medic and the signed transfer.';
   if(outboundAshby()&&p.port==='Manhattan')return 'Kade has your lead on Lonner. Launch with Ward to check bonded cargo at the Red Mesa crossing.';
   return 'Launch to resume the investigation. '+st.text;
  }
  const orders=ashbyFlightOrders(st);
  if(orders)return [ashbyCaseNote(st),...orders].filter(Boolean).join(' ');
 }
 if(st?.kind==='meet'&&p.system===p.mission.system)return wardBrief();
 if(st?.patrol&&p.system===p.mission.system)return st.text+' '+patrolHint(st);
 if(st?.kind==='incident'&&p.system===p.mission.system&&!p.port)return isarBrief(st);
 if(st?.convoy&&st.kind!=='kill'&&p.mission.convoy&&!p.port)return st.text+' '+foundryHint();
 return st?.text;
}
function pausePage(){let object=p?.recruitment?'After Haven Seven':p?.mission?currentDef().title:p?.system;const body='<div class="leftcard"><span class="eyebrow">'+esc(p?.port||p?.system||'Pilot')+'</span><h2>'+esc(object||'Flight deck')+'</h2><p>'+esc(p?.recruitment?controlText(hearthBrief()):p?.mission?assignmentText():controlText(independentBrief())||'Your pilot record saves automatically at checkpoints.')+'</p>'+reasonNote(reasonBelow()&&'lead')+'<div class="actions">'+button('Resume','back','act primary')+button('Nav map','map')+button('Pilot log','log')+button('Cargo manifest','cargo')+button('Flight manual','manual')+button('Options','options')+button('Save / load game','saves')+button('Quick save','quicksave')+button('Export pilot','export')+button('Save & main menu','home')+button('Restart game','restart:'+p.slot)+'</div>'+(reasonBelow()?reasonNote('rest'):'')+'</div>';shell('Flight suspended','Paused',body)}
function setFocusAction(a,restore=padActive){if(!restore)return;const b=Array.from(ui.querySelectorAll('button:not(:disabled)')).find(v=>v.dataset.action===a);b?.focus({preventScroll:true})}
// The same handbook for a pilot with no keyboard or controller.
const touchManual=[['Flight',[['Steer','Drag across the windshield'],['Tilt steering','Controls → Helm → Use tilt'],['Fire once','Tap the windshield'],['Fire while steering','Tap with a second finger'],['Keep firing','Controls → Combat → hold Fire bank'],['Throttle / boost / cruise','Controls → Helm'],['Strafe / lift','Controls → Helm'],['Cockpit / chase','Controls → Ship → Change view'],['Look back','Controls → Ship → Look back'],['Pause','Ⅱ at the top of the screen']]],
 ['Tactical',[['Carry out the current order','Tap the order plate'],['Select a contact','Tap it, or Controls → Nav → Pick on windshield'],['Closest hostile','Controls → Combat → Nearest hostile'],['Launcher / mine / decoy','Controls → Combat'],['Shield battery / nanobots','SHLD and HULL switches, or Controls → Combat'],['Go To / Dock / Formation','Switches beside the order plate, or Controls → Nav'],['Cancel autopilot','Controls → Helm → Free flight'],['Tractor / scan / hail','Controls → Nav'],['Guns by hardpoint','Controls → Mounts']]],
 ['Flight computer',[['Inspect your ship or target','Ship and Target at the top of the screen'],['Navigation chart / contacts','Controls → Ship'],['Pilot log / cargo','Controls → Ship'],['Next cinematic line','Tap Next'],['Leave a cinematic','Tap Skip scene']]]];
function manualPage(){
 if(taskInput()==='touch'){
  shell('Pilot handbook','Flight manual','<div class="section"><h2>Your first sortie</h2><p>The plate under the windshield shows the current order. When it says TAP, tap it to carry the order out. When it says HOLD, keep your finger on it. Drag across the windshield to steer and tap to fire. The remaining switches are under Controls.</p><p>When raiders arrive, select one, turn until the aiming circle covers the small lead marker, then fire. Dock at the highlighted port to collect your pay.</p><p><b>Travel and trade.</b> Go To approaches the selected object and stops. Dock lands at a station or planet, rides a trade lane, or crosses a gate or jump hole. At a port, open the Commodity market to buy and sell cargo.</p></div><div class="manual">'+
   touchManual.map(([name,rows])=>'<div><h2>'+name+'</h2>'+rows.map(([a,b])=>'<div class="binding"><span>'+esc(a)+'</span><span class="small">'+esc(b)+'</span></div>').join('')+'</div>').join('')+'</div>',button('About Rook Meridian','about','smallBtn'));
  return;
 }
 let groups=[['Flight',[['Steer / aim','Left drag / mouse · left stick'],['Throttle','W / S · D-pad ↑ / ↓'],['Strafe / lift','A D / I K · right stick'],['Fire guns','Right mouse / J · R2'],['Target under cursor','Left mouse · L1 + R1 (center)'],['Afterburner','Tab / Shift · L2'],['Cruise engines','C / Shift+W · L3'],['Engine kill / drift','Z'],['Toggle mouse flight','Space'],['Cockpit / chase','F5 · R3'],['Minimize / expand flight panels','Backspace · Ship controls for each panel'],['Look back','Hold V'],['Acknowledge aft warning','[ · either rear lamp'],['Quick manual','?'],['Roll / pitch in showroom','Drag / focus + arrows · right stick']]],['Tactical',[['Carry out the order plate','Enter · L1 + L3'],['Closest hostile','R · △'],['Previous / next hostile','Shift+R / .'],['Previous / next contact','Shift+T / T · R1 next'],['Clear target','Delete'],['Mission target','N · D-pad ←'],['Use target','E · ×'],['Go To / hold range','F2 · L1 + D-pad ↑'],['Dock / transit','F3 · L1 + D-pad ↓'],['Join formation','F4 · L1 + D-pad →'],['Cancel autopilot','Esc · L1 + D-pad ←'],['Launch secondary','Q · □'],['Tractor all nearby loot','B · ○'],['Tractor selected target','Shift+B · target panel'],['Nanobots / battery','G / F · L1 + □ / ×'],['Drop mine / decoy','H / Y · L1 + ○ / △'],['Scan / hail','O / P'],['Flash signal lamp','] · cockpit lamp / Nav console'],['Arm / stand by a gun or turret',altKeyName()+'+1–9 · click Weapons list'],['Fire one hardpoint','Numpad 1–0 or hold the backquote key (`) + 1–0'],['Turret view','U']]],['Flight computer',[['Navigation chart','M · touchpad / Share'],['Sensor contacts','L · D-pad →'],['Pause','Esc (twice on autopilot or cruise) · Options'],['Move in menus','Tab / arrows · D-pad'],['Choose / back','Enter / Esc · × / ○'],['Next cinematic line','Enter / click Next · ×'],['Skip cinematic','Esc · ○ / Options']]]];
 shell('Pilot handbook','Flight manual','<div class="section"><h2>Your first sortie</h2><p>Launches start in the cockpit. Some flights offer a live exterior camera under Controls → Ship. Choose Return to flight to leave the broadcast. Hold the left mouse button and drag to steer. While steering, hold the right button to fire. <kbd>'+esc(pilotKey('Space'))+'</kbd> toggles continuous mouse flight and <kbd>'+esc(pilotKey('F5'))+'</kbd> switches between cockpit and chase views. The order plate under the windshield shows what to do next. Press <kbd>Enter</kbd> when the plate asks for it. The flight displays print keys in square brackets, so “Dock '+esc(keyCue('F3'))+'” means press <kbd>'+esc(pilotKey('F3'))+'</kbd>. The cockpit projector outlines contacts behind the canopy frame with wireframes and range labels. Hits interrupt its raster. Heavy hull damage can disable it until you pay for repairs at a station. If the glass goes dark, select a contact and open Target. The standby dial shows how far to turn from the nose. An amber diamond on the rim means the contact is behind you. Use Projector check on the Ship panel or press backslash to check its condition. Hold <kbd>'+esc(pilotKey('KeyV'))+'</kbd> to look out the rear cockpit window, or choose Look back on the Ship panel. Tap ↶ FWD on the lower sill to face forward. Right-click fires toward the cursor. Follow the amber brackets to the departure beacon. Press <kbd>'+esc(pilotKey('KeyE'))+'</kbd> or <kbd>×</kbd> once to approach and interact automatically. When raiders arrive, press <kbd>'+esc(pilotKey('KeyR'))+'</kbd> or <kbd>△</kbd> to acquire one. Place the aiming circle on the small lead marker and hold the right mouse button or R2. Each hardpoint converges on the aiming circle. Left-click selects the contact under your cursor. Dock at the highlighted port to collect your pay.</p><p>Pair your DualSense or DualShock 4 to your Mac over Bluetooth, then press a face button while this game is open. Use the D-pad to navigate menus and cross to choose. Hold L1 in flight for maneuver and supply commands.</p><p><b>Travel and trade.</b> On the sector chart, select a system and plot a course. Choose Go To to approach the selected object and stop. Choose Dock to land at a station or planet, ride a trade lane, or cross the first marked gate or jump hole. The local chart shows stations and both ends of the trade lane. At a port, select Dealer stock to buy, or Your inventory / Cargo hold to sell. Drag a model to rotate it. Compare the quote, hardpoint class, and cargo capacity before purchasing.</p></div><div class="manual">'+groups.map(([name,rows])=>'<div><h2>'+name+'</h2>'+rows.map(([a,b])=>'<div class="binding"><span>'+esc(a)+'</span><span class="small">'+esc(a==='Move in menus'?b:flightHint(b,true))+'</span></div>').join('')+'</div>').join('')+'</div>',button('About Rook Meridian','about','smallBtn'))}
function referencePage(){
 if($('#aboutDialog'))return;const dlg=document.createElement('dialog');dlg.id='aboutDialog';dlg.className='aboutbox';
 dlg.innerHTML='<header class="viewhead"><div><div class="eyebrow">About</div><h1>Rook Meridian</h1></div><button class="smallBtn" id="closeAbout">Close</button></header><p>A browser spaceflight game by <a href="https://infinite8looper.github.io/" target="_blank" rel="noopener">infinite8looper studios</a>, based on Digital Anvil’s 2003 game <a href="https://www.mobygames.com/game/8565/freelancer/" target="_blank" rel="noopener">Freelancer</a>.</p><p>Take a contract out of Waystation Nine, run freight across the trade lanes, or follow Elias Rook into the Hollow Choir. The Second Register follows Kojo Vale as he traces a fleet of missing ships.</p><h2>Open source</h2><p>Explore the game code, build a ship, or contribute a new assignment. The project is released under the MIT license. Font notices are included in the repository.</p><div class="aboutlinks"><a href="https://github.com/infinite8looper/rook-meridian" rel="noopener" target="_blank">Rook Meridian on GitHub</a><a href="https://github.com/infinite8looper/rook-meridian/blob/main/CONTRIBUTING.md" rel="noopener" target="_blank">Contributing guide</a></div>';
 document.body.appendChild(dlg);dlg.showModal();dlg.querySelector('button').onclick=()=>dlg.close();dlg.onclose=()=>{dlg.remove();ensurePadFocus()};dlg.onclick=e=>{if(e.target===dlg){let r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}}
}
function optionsPage(){let item=(name,detail,controls)=>'<div class="equiprow"><div><b>'+name+'</b><small>'+detail+'</small></div><div class="actions">'+controls+'</div></div>',on=v=>v?'On':'Off';
 let body='<div class="optionsgroup">'+item('Flight keys','Change controls and their flight prompts.',button('Edit keys','bindings','smallBtn'))+item('Master volume','Engine, music and radio mix.',button('−','option:vol-','smallBtn')+'<span>'+Math.round(prefs.volume*100)+'%</span>'+button('+','option:vol+','smallBtn'))+item('Music','Scores for exploration, danger, and combat.',button(on(prefs.music),'option:music','smallBtn'))+item('Voiced radio','Play prerecorded dialogue. Captions remain available for unrecorded lines.',button(on(prefs.voice),'option:voice','smallBtn')+button('Test voice','testvoice','smallBtn'))+item('Device voice fallback','Optional system speech for missing recordings. Off preserves a consistent recorded cast.',button(on(prefs.voiceFallback),'option:voiceFallback','smallBtn'))+item('Difficulty','Adjust hostile resilience and incoming damage.',button(prefs.difficulty,'option:difficulty','smallBtn'))+item('Aim assistance','Guns converge near the sight. With Track engaged, hold '+esc(keyCue('KeyJ'))+' to lead the selected fighter.',button(on(prefs.assist),'option:assist','smallBtn'))+item('Flight sensitivity','Applies to mouse and controller.',button(prefs.sens.toFixed(2)+'×','option:sens','smallBtn'))+(phoneDisplay()?item('Tilt steering','Tilt the phone to steer. Dragging works when tilt is off.',button(tiltLabel(),'tilthelm','smallBtn')):'')+item('Invert pitch','Reverse vertical steering.',button(on(prefs.invert),'option:invert','smallBtn'))+item('Render resolution','Native uses your display’s physical pixels. Lower the setting for a smoother frame rate.',button(({native:'Native',1:'High',0.8:'Medium',0.6:'Low'})[prefs.quality],'option:quality','smallBtn'))+(fullscreenAvailable()?item('Fullscreen','Use the entire display.',button('Toggle','full','smallBtn')):'')+item('Restore exported pilot','Import a backup into its matching save slot.',button('Import pilot','restore','smallBtn'))+'</div>';shell('Flight computer','Options',body)}
function changeOption(k){let lists={sens:[.75,1,1.25,1.5],difficulty:['Cadet','Pilot','Ace'],quality:[1,'native',.8,.6]};if(k==='vol+'||k==='vol-')prefs.volume=clamp(Math.round((prefs.volume+(k==='vol+'?.1:-.1))*10)/10,0,1);else if(lists[k]){const v=lists[k];prefs[k]=v[(v.indexOf(prefs[k])+1)%v.length]}else prefs[k]=!prefs[k];cfg();optionsPage();setFocusAction('option:'+k)}
function stationTabs(){
 const destinations=[['concourse','Concourse'],['dispatch','Dispatch'],['market','Commodity market'],['ships','Ship dealer'],['outfit','Equipment'],['bar','Bar'],['news','News']];
 const tabs=destinations.map(([id,n])=>button(n,'dock:'+id,'tab '+(id===lastPortTab?'active':''))).join('');
 const repairs=p.hull<maxHull()||projectorIntegrity()<1||p.shieldCases&&shieldCaseList().some(c=>c.wear>0)||p.thrusterLocker?.cases?.some(c=>c.wear>0)||Object.values(p.gunWear||{}).some(copies=>copies.some(damage=>damage>0))||p.launcherWear?.some(wear=>wear>0);
 const wrench=!projectorOnline()?button('Repair HUD','service','tab holo-repair','Open repair service · primary HUD projector offline'):
  repairs?button('🔧︎ Repairs','service','tab','Open repair service for hull, projector and equipment'):
  arrivalReserveOrder()?button('Reserves','service','tab','Replace reserves used on this flight'):'';
 return '<div class="tabs">'+tabs+wrench+'</div>';
}
// Rook walks out to a borrowed ship here. Nobody has docked yet.
function firstApron(){return p.slot==='classic'&&p.mission?.source==='story'&&p.mission.index===0&&p.mission.step===0}
function stationPage(tab,receipt){
 if(tab!=='outfit'||armTab!=='guns')delete counter.outbound;
 // A lingering arrival order should not cover the service estimate.
 if(tab==='outfit'&&lastPortTab!=='outfit'&&armTab==='upgrades'){
  clearTimeout(notify.timer);$('#toast').classList.remove('show');
 }
 if(p.system==='Leeds')startShiftLines();
 if(p.system==='Tau-23')startBerylHaulage();
 if(p.system==='Cambridge'){startCampusFerry();startMillShift()}
 if(mailEnds[p.system])startLonghand();
 if(p.system==='Tau-29')startHollowHaulage();
 const previousTab=lastPortTab,previousPool=portMotion?.drawRoom===drawSablePool?portMotion:null;
 // A direct visit still starts the interview. Give the counter, its
 // terminals and Continue a way back into the same room without signing on.
 const atCounter=tab==='universityCounter'||tab==='bar'&&residentVisit()?.regulars;
 if(tab==='universityCounter')tab='bar';
 hullExchange=null;const refinery=dockedVeil19Field();if(refinery){showVeil19FuelCounter(refinery);return}const moor=dockedWalkerRig();if(moor){showWalkerMoor(moor,tab);return}if(tab!=='outfit'&&finishGreyhavenShop())return;mode='station';page='station';lastPortTab=tab;quietEnterRoom(tab);sendAshbyInvitation();resetFlightPointer();flight.auto=null;let body='';
 if(tab!=='warning'&&p.mission?.warningOpen){
  delete p.mission.warningOpen;copperInsert=copperStage=null;AudioDeck.stopVoice();save();
 }
 if(!['warning','captain'].includes(tab)||tab!==previousTab)copperStage=null;
 if(tab!=='evac')reunionStage=null;
 if(tab!=='departure')apronStage=null;
 if(tab!=='case'&&p.mission?.ashby?.open){
  ashbyInsert=ashbyStage=null;delete p.mission.ashby.open;AudioDeck.stopVoice();save();
 }
 if(previousTab==='nightList'&&tab!=='nightList')AudioDeck.stopVoice();
 if(previousTab!==tab&&(previousTab==='dispatch'||previousTab==='paleWatch'))AudioDeck.stopConversation();
 if(p.evacVisit&&!['bar','evac'].includes(tab)){delete p.evacVisit;AudioDeck.stopVoice();save()}
 if(p.lairVisit&&!['bar','lair'].includes(tab)){delete p.lairVisit;AudioDeck.stopVoice();save()}
 if(p.mission?.rescueVisit&&!['bar','president'].includes(tab)){delete p.mission.rescueVisit;AudioDeck.stopVoice();save()}
 if(p.kesselAtTable&&!['bar','kessel'].includes(tab)){delete p.kesselAtTable;AudioDeck.stopVoice();save()}
 if(p.mission?.departure?.onApron&&tab!=='departure'){delete p.mission.departure.onApron;AudioDeck.stopVoice();save()}
 if(p.mission?.captainSeated&&tab!=='captain'){delete p.mission.captainSeated;AudioDeck.stopVoice();save()}
 if((tab==='concourse'||tab==='wickDeck')&&atWickDeck()){showWickDeck();return}
 if(tab.startsWith('cedarWindow-')&&p.port==="Takase's Arch"&&archPort()?.cedarRetreat){showCedarWindow(tab.slice('cedarWindow-'.length));return}
 if(tab.startsWith('silverWindow-')&&surveyedSilentArch()&&p.port==='Ryuku Base'){showSilverWindow(tab.slice('silverWindow-'.length));return}
 if(tab.startsWith('spireWindow-')&&p.port==='Kyoto Base'){showSpireWindow(tab.slice('spireWindow-'.length));return}
 if(tab.startsWith('bellWindow-')&&p.port==='Bellwether Mine'){showBellWindow(tab.slice('bellWindow-'.length));return}
 if(tab.startsWith('wagerWindow-')&&p.port==='Battleship Wager'){showWagerWindows(tab.slice(12));return}
 if(p.recruitment){recruitmentPage(tab==='concourse'?p.recruitment.room:tab);return}
 if(tab==='kesselVisit'&&kesselVisit()){showKesselVisit();return}
 if(tab==='yardVisit'&&yardVisit()){showYardVisit();return}
 if(tab==='krellVisit'&&krellVisit()){showKrellRoom(true);return}
 if(tab==='captain'&&atCaptainTable()){showCaptainTable();return}
 if(evacuationRoom()&&(['evac','bar'].includes(tab)||tab==='concourse'&&evacuationRoom()==='home'||tab==='market'&&evacuationRoom()==='offer'&&['counter','secondLook'].includes(evacuationLine('offer')))){showEvacuationRoom();return}
 if(tab==='wardVisit'&&wardVisitAvailable()){startWardVisit();return}
 if(lairRoom()&&['lair','bar'].includes(tab)){showLairRoom();return}
 if(presidentialRoom()&&(['president','bar'].includes(tab)||tab==='concourse'&&(presidentialRoom()==='roster'||vigilOfferPlaying()))){showPresidentialRoom();return}
 if(kesselRoom()&&['kessel','bar'].includes(tab)){showKesselRoom();return}
 // Onda is at a private table. The posting that earned his invitation
 // can also have a letter waiting at the counter.
 if(archRoom()&&(tab==='arch'||tab==='bar'&&(p.mission||archRoom()!=='map'))){showArchRoom();return}
 if(yardRoom()&&['yard','bar'].includes(tab)){showYardRoom(previousTab?.startsWith('spireWindow-'));return}
 if(krellRoom()&&(tab==='krell'||tab==='bar'&&krellRoom()!=='farewell'||tab==='outfit'&&krellRoom()==='farewell'&&p.krellBookmark!==2)){showKrellRoom();return}
 if(bellRoom()&&['bell','bar','outfit'].includes(tab)){showBellRoom();return}
 if(canMeetHollis()&&['bar','wager'].includes(tab)){startMission('story',5);return}
 if(wagerRoom()&&['bar','wager'].includes(tab)){showWagerRoom();return}
 if(canMeetVoss()&&(tab==='expedition'||tab==='bar'&&!atCounter)){startMission('story',4);return}
 if(expeditionRoom()&&(tab==='expedition'||tab==='bar'&&expeditionRoom()==='pub'||tab==='outfit'&&expeditionRoom()==='shop')){showExpeditionRoom();return}
 if(outlawRoom()&&(tab==='refuge'||tab==='outfit'&&outlawRoom()==='tobin')){showOutlawRoom();return}
 if(atBeckford()){showBeckford();return}
 if(tab==='departure'&&atDeparturePad()){showDeparturePad();return}
 if(tab==='warning'&&atWillardMeeting()){openWarningRoom();return}
 if(tab==='case'&&ashbyAtHearth()){showAshbyRoom();return}
 const watch=tab==='concourse'&&p.port===ferryName&&inLairPocket()&&p.mission.lairChart;
 if(tab==='concourse'){
  const port=sys().ports?.find(q=>q.name===p.port)||campaignPortRecords().find(q=>q.name===p.port);
  const interval=controlText(independentBrief()),work=currentStoryWork();
  const waiting=!p.mission&&(waitingForHollis()||!!interval&&work?.target!=null&&!work.earned);
  const next=p.mission?currentDef().title:p.slot==='free'?'Local contracts':waiting?'Independent flight':allStory()[p.chapter]?.title||'Independent contracts';
  const freeCaptain=p.slot==='classic'&&p.chapter===13&&p.pardonGranted;
  const detail=p.mission?assignmentText():interval||(waiting?progressionSummary():freeCaptain?
   'Your ship is yours again. Pick up paid work at Dispatch, check personal mail at the bar or launch on your own.':
   'Review story briefings and local contracts.');
  const notice=p.port&&laneRoutePort(p.port)?.concourseNotice;
  const departure=kesselLaunchBrief(step());
  const welcome=departure?
   '<div class="dockbanner next-sortie" role="status"><span class="eyebrow">'+esc(port?.owner||sys().house)+'</span><h2>Flight orders</h2><p>'+esc(departure)+'</p></div>':
   '<div class="dockbanner"><span class="eyebrow">'+esc(port?.owner||sys().house)+'</span><h2>'+(firstApron()?'Ready to launch.':'Docking complete.')+'</h2><p>'+esc(notice||lanternConcourse()||sunwardConcourse()||scholarLanding()||sys().description)+'</p></div>';
  const showShift=p.port==='Leeds'&&p.quayBreakfast||p.port===pumpPort&&(!p.quayBreakfast?.reply||p.quayBreakfast.read);
  const shift=showShift?nightShiftCard():'',car=lastCarPost();
  const post=orderLanding()+chairDesk(receipt)+asterLandingCard()+quayOffice()+tobinPantryCard()+(p.lastCar?.reply?car+shift:shift+car);
  const banner=watch?plasmaDeckNote()+nightListInvitation():silverDepartureDesk()?silverDepartureNote():post&&!notice?'':welcome;
  // The same stage announcement can still be over the station tabs.
  // Keep the specific launch instruction in view and preserve other alerts.
  if(departure&&banner===welcome&&$('#toast').textContent===DisplayNames.text(step().text)){
   clearTimeout(notify.timer);$('#toast').classList.remove('show');
  }
  const desk='<div class="card"><span class="eyebrow">Mission desk</span><h2>'+esc(next)+'</h2><p>'+esc(departure&&banner===welcome?step().text:detail)+'</p>'+reasonNote()+button('Visit dispatch','dock:dispatch','smallBtn')+'</div>';
  // After Voss or Hasumi, keep the rank objective above optional mail
  // until the next dispatch, even on a short landscape display.
  const nextJob=!p.mission&&(p.port===pumpPort&&p.shiftSettled&&waitingForHollis()||
   p.system==='Kyushu'&&p.port==='Kyushu'&&waitingForHasumi());
  body=(nextJob?'<div class="dockgrid cobalt-desk">'+desk+'</div>':'')+post+banner+'<div class="dockgrid">'+
   '<div class="card"><span class="eyebrow">Hangar</span><h2>'+esc(ship().name)+'</h2><p>Hull '+num(100*p.hull/maxHull())+'% · Cargo '+load()+' / '+holdSize()+' units</p>'+
   button('Repair & resupply','service','smallBtn')+button('View apron','apron','smallBtn')+(atFlightLine()?storyRefitNote():outboundGunNote(true))+'</div>'+
   (nextJob?'':desk)+'</div>';
 }
 if(['concourse','bar'].includes(tab)&&kesselVisit())body='<article class="leftcard section"><h2>The families’ desk</h2>'+button(kesselVisit()==='claim'?'Show Greta the gas-fleet counterfoil':'Collect Marta’s letter','dock:kesselVisit','act primary')+'</article>'+body;
 if(tab==='concourse'&&evacuationRoom()){const d=evacuationRooms[evacuationRoom()];body='<article class="leftcard section"><h2>'+d.title+'</h2>'+button(evacuationButton(evacuationRoom()),'dock:evac','act primary')+'</article>'+body}
 if(atPaleWatch()){
  if(tab==='concourse')body='<div class="dockbanner">'+button('Read the relief register','dock:paleWatch','act')+'</div>'+body;
  if(tab==='paleWatch')body=paleWatchDesk();
 }
 if(tab==='concourse'&&carrierBroker(p.port)&&lairRoom())body+=brokerBody();
 if(tab==='concourse'&&lairRoom()){const d=lairRooms[lairRoom()];body='<article class="leftcard section"><h2>'+d.title+'</h2>'+button(d.button,'dock:lair','act primary')+'</article>'+(wardVisitAvailable()?'<article class="leftcard section"><span class="eyebrow">Optional visit</span><h2>'+lairRooms.visit.title+'</h2>'+button(lairRooms.visit.button,'dock:wardVisit')+'</article>':'')+body}
 if(tab==='concourse'&&presidentialRoom()){
  const room=presidentialRoom(),d=presidentialRooms[room];
  const boats=room==='report'&&downriverBoatLog()?button('Ward’s boat list','downriverCopy','act'):'';
  body='<article class="leftcard section"><h2>'+d.title+'</h2><div class="actions">'+button(d.button,'dock:president','act primary')+boats+'</div></article>'+body;
 }
 if(tab==='concourse'&&kesselRoom()){const d=kesselRooms[kesselRoom()];body='<article class="leftcard section"><h2>'+d.title+'</h2>'+button(d.button,'dock:kessel','act primary')+'</article>'+body}
 if(tab==='concourse'&&archRoom()){const d=archRooms[archRoom()];body='<article class="leftcard section"><h2>'+d.title+'</h2>'+button(d.button,'dock:arch','act primary')+'</article>'+body}
 if(tab==='concourse'&&yardRoom()){const d=yardRooms[yardRoom()];body='<article class="leftcard section"><h2>'+d.title+'</h2>'+button(d.button,'dock:yard','act primary')+'</article>'+body}
 if(tab==='concourse'&&tideLetterWaiting())body='<article class="leftcard section"><span class="eyebrow">Personal mail · Azure Coast</span><p>'+esc(tideLetter())+'</p>'+button('File in the Azure Coast notebook','tidemail','smallBtn')+'</article>'+body;
 if(tab==='concourse'&&krellRoom()){const d=krellRooms[krellRoom()];body='<article class="leftcard section"><h2>'+d.title+'</h2>'+button(d.button,'dock:krell','act primary')+'</article>'+body}
 if(tab==='concourse'&&bellRoom())body='<article class="leftcard section"><h2>'+(bellRoom()==='mine'?'Someone on the loading apron wants a word':'Tobin is waiting at the shop')+'</h2>'+(bellRoom()==='home'&&p.mission.balancePaid?'<p>Transport delivery payment received · '+num(p.mission.balancePaid)+' cr</p>':'')+button(bellRoom()==='mine'?'Meet the mine crew':'Go to the equipment shop','dock:bell','act primary')+'</article>'+body;
 if(tab==='concourse'&&p.port==="Takase's Arch"&&archPort()?.cedarRetreat)body=button('Visit the receiving gallery','dock:cedarWindow-terrace','act')+body;
 if(tab==='concourse'&&surveyedSilentArch()&&p.port==='Ryuku Base')body=button('Visit the ore lift desk','dock:silverWindow-lift','act')+body;
 if(tab==='concourse'&&chartedBrassSpire()&&p.port==='Kyoto Base')body=button('Visit the watch gallery','dock:spireWindow-quay','act')+body;
 if(tab==='concourse'&&p.port==='Bellwether Mine'){
  body=button('Visit the weighhouse','dock:bellWindow-hoist','act')+body;
  if(step()?.bellFlight==='convoy'){
   const watch=bellWatchReport();
   body='<article class="leftcard section wager-entry"><h2>Escort the Long Measure</h2><p>'+esc(bellBrief(step()))+'</p>'+
    (watch?'<p>'+esc(watch)+'</p>':'')+button('Check supplies','service','act')+button('Launch with Quill','launch','act primary')+'</article>'+body;
  }
 }
 if(tab==='concourse'&&p.port==='Battleship Wager'){
  const lamps=quayLampCard(true),heats=openHeatDesk();
  const route=atWager()&&step()?.bellFlight==='station'&&p.mission.wagerRevision>=4?
   '<article class="leftcard section wager-entry"><h2>Hollis’s map</h2><p>'+esc(controlText(wagerBrief(step())))+'</p>'+button('Launch for Bellwether','launch','act primary')+'</article>':'';
  body=route+wagerCourseDesk()+(p.quayPair?.lamps?.vote?heats+lamps:lamps+heats)+button('Visit the observation deck','dock:wagerWindow-grid','act')+body;
 }
 if(tab==='concourse'&&(canMeetHollis()||wagerRoom()))body='<article class="leftcard section"><h2>'+(wagerRoom()==='winner'?'Hollis is on the landing deck':'The Wager’s observation lounge')+'</h2>'+button(wagerRoom()==='winner'?'Meet Hollis beside his ship':'Visit the lounge bar','dock:wager','act primary')+'</article>'+body;
 if(tab==='concourse'&&(expeditionRoom()||canMeetVoss())){
  const room=quillRooms[expeditionRoom()||'pub'];
  body='<article class="leftcard section"><h2>'+esc(room.title)+'</h2><div class="actions">'+
   button(canMeetVoss()?'Join Kade at the table':'Visit '+room.title,'dock:expedition','act primary')+
   (canMeetVoss()?button('Talk to the regulars','dock:universityCounter','act'):'')+'</div></article>'+body;
 }
 if(tab==='concourse')body=paperDesk()+nightClassDesk()+chalkDesk()+pumpDesk()+clockDesk()+body;
 if(tab==='concourse'&&outlawRoom())body='<article class="leftcard section"><h2>'+(outlawRoom()==='tobin'?'Tobin left the shop door open':'Mair Bell is working on Kade’s ejector seat')+'</h2>'+button(outlawRoom()==='tobin'?'Visit Tobin’s equipment shop':'Go to the repair press','dock:refuge','act primary')+'</article>'+body;
 if(tab==='concourse'&&wardOnPad())body=wardBriefingBody()+body;
 if(tab==='borderBrief'&&borderBriefingAvailable()){
  clearTimeout(notify.timer);$('#toast').classList.remove('show');
  shell(p.system+' / '+sys().house,p.port,borderBriefingBody(),'','','landing');
  mountViewer();return;
 }
 if(tab==='news')body=portNewsBody();
 if(tab==='dispatch')body=pumpReceiptBody()+dispatchBody();if(tab==='market')body=counterBody('goods')+baseInformationBody();if(tab==='ships')body=counterBody('ship');if(tab==='outfit')body=['upgrades','hardware','ammo'].includes(armTab)?outfitBody():counterBody(armTab==='secondary'?'launcher':'gun');if(tab==='bar')body=residentRoom()?quietBarBody():barBody();
 if((tab==='concourse'||tab==='bar')&&yardVisit())body='<article class="leftcard section"><h2>'+yardVisitRoom.title+'</h2>'+button(yardVisit()==='punch'?'Show Sumi the time punch':yardVisit()==='wake'?'Share supper with Sumi':'Visit Sumi after shift','dock:yardVisit','act')+'</article>'+body;
 if((tab==='concourse'||tab==='bar')&&krellVisit()){const d=krellRooms[krellVisit()];body='<article class="leftcard section"><h2>'+d.title+'</h2>'+button(d.button,'dock:krellVisit','act')+'</article>'+body}
 if(tab==='bar'&&archRoom()==='map'){
  const d=archRooms.map;
  body='<article class="leftcard section"><h2>'+d.title+'</h2>'+button(d.button,'dock:arch','act primary')+'</article>'+body;
 }
 if(['concourse','bar'].includes(tab)){
  if(tab==='concourse'&&!watch){
   const mail=nightListInvitation()+greyfinMail();
   body=p.mission?body+mail:mail+body;
  }
  if(atGreyfinDesk())body=greyfinDesk()+body;
  else if(receipt==='greyfin'&&p.port==='Manhattan'&&greyfinMemory())body=greyfinReceipt(tab)+body;
 }
 if(['concourse','bar'].includes(tab)&&amberKeyReturn())body='<article class="leftcard section"><span class="eyebrow">Morning shift</span><h2>The print room</h2><p>A woman in a blue apron is trying to slip the latch with a printer’s rule. She has Anja’s hands.</p>'+button('Give Niko’s key to Anja’s sister','returnAmberKey','act primary')+'</article>'+body;
 const atSupper=tab==='bar'&&residentRoom()===verdantRoom&&residentVisit()?.selected;
 if(tab==='bar')body=(atSupper?'':tugOfficeReply())+postWindow()+birthdayReturn()+patrolMail()+searchDesk()+body;
 if(tab==='bar'||tab==='concourse')body=weighHouseBody(tab)+body;
 if(tab==='bar')body=(!residentVisit()?.selected?brokerChartReceipt():'')+lampBody()+eyeletDesk()+body;
 if(['bar','concourse'].includes(tab))body=swimBody(tab)+breakfastBody(tab)+kestrelBody(tab)+secondCopyBody(tab)+(atSupper?'':fennCounter(tab))+body;
 if(tab==='concourse'){
  const shift=hollowDesk(),clerk=registerDesk();
  const post=ternDesk()+longhandDesk(),freight=riftWatchDesk()+couplingDesk()+berylDesk()+millDesk()+campusDesk()+(p.nightRegister?clerk+shift:shift+clerk);
  body=(p.ternPost&&p.ternPost.phase!=='paid'?post+freight:freight+post)+breadDesk()+liftDesk()+body;
 }
 if(tab==='concourse'||tab==='bar'&&!residentVisit()?.selected)body=letterDesk(tab)+body;
 if(tab==='bar'&&residentRoom()===anchorRoom&&!residentVisit()?.selected)body=anchorWatchDesk()+body;
 if(tab==='bar'&&canMeetVoss()&&!residentVisit()?.selected)body='<div class="actions">'+button('Join Kade at the table','dock:expedition','act primary')+'</div>'+body;
 if(passageDeskAvailable()&&['bar','concourse'].includes(tab))body=passageDeskBody()+body;
 if(atDeparturePad()&&['concourse','dispatch'].includes(tab))body='<article class="leftcard section"><h2>Kade is waiting on the apron</h2>'+button('Return to the ship','departure:open','act primary')+'</article>'+body;
 if(!p.mission&&p.slot==='classic'&&p.chapter===3&&p.port==='Manhattan'&&tab==='concourse'&&!waitingForDeparture())body=departureDispatch()+body;
 if(atCaptainTable()&&['bar','concourse','dispatch'].includes(tab))body=captainInvitation()+body;
 if(['bar','concourse','dispatch'].includes(tab))body=warningInvitation(tab)+body;
 if(ashbyAtHearth()&&['bar','concourse','dispatch'].includes(tab))body=ashbyInvitation()+body;
 if(!p.mission&&p.slot==='classic'&&p.chapter===1&&!awaitingAshby()&&p.port==='Manhattan'&&['bar','concourse'].includes(tab))body=ashbyInvitation()+body;
 if(tab==='concourse'||tab==='dispatch')body=cinderDesk(tab)+bellMailPanel(tab)+body;
 if(tab==='concourse')body=schoolParcelCard()+wardInbox()+laundryDesk()+body;
 if(['concourse','dispatch','bar'].includes(tab))body=valeRoundCard(tab)+body;
 if(['concourse','dispatch'].includes(tab))body=registerRefitCard()+body;
 // A new shift letter can arrive at the same moment as the escort order.
 // Keep the order within the first screen even after reloading at the port.
 if(tab==='concourse'&&p.port==='Leeds'&&step()?.expedition==='greyRun'){
  body='<article class="leftcard section wager-entry"><span class="eyebrow">Flight orders · Greyhaven</span>'+
   '<h2>Launch with Kade</h2><p>Escort Quill and Senet across the border. Join Kade’s formation above Greyhaven.</p>'+
   button('Check supplies','service','act')+button('Launch with Kade','launch','act primary')+'</article>'+body;
 }
 // A return to port can reopen mid-sortie. Put the live launch order
 // before every optional message, even in a short landscape viewport.
 if(tab==='concourse'&&step()?.evac&&p.system===p.mission.system){
  const launchOrder=evacuationLaunchOrder();
  if(launchOrder){
   const [name,order]=launchOrder,bank=p.mounts||[p.gun];
   const spares=bank.filter(Number.isInteger).length<=1&&lockerGuns(ship(),bank).length;
   body='<div class="dockgrid sortie-desk"><article class="card"><span class="eyebrow">Flight orders</span>'+
    '<h2>'+name+'</h2><p>'+order+'</p>'+button('Launch','launch','act primary')+
    (spares?' '+button('Review spare guns','lockerReview','smallBtn'):'')+
    (atSphereDeck()?'<p class="small">Last stop before the gate, the outer wall and the city. Check guns, bots and batteries.</p>'+
     button('Check supplies','service','smallBtn')+outboundGunNote():'')+'</article></div>'+body;
  }
 }
 if(tab==='nightList')body=nightListDesk();
 const canteen=tab==='bar'&&riftRoomAt(p.system,p.port);
 if(canteen)body='<div class="actions rift-actions">'+button('Look around '+canteen.title,'apron','smallBtn willow-look')+
  (!residentVisit()?.selected&&letterStop()>=0?letterButton('Meet the shift','crew',false,'smallBtn willow-look'):'')+'</div>'+body;
 if(atWillowSaloon(tab))body=button('Look out over Azure Coast','apron','smallBtn willow-look')+body;
 shell(p.system+' / '+sys().house,p.port||sys().base,body,'<div class="small">'+esc(ship().name)+' &nbsp; / &nbsp; '+load()+' of '+holdSize()+' cargo'+
  (!projectorOnline()?'<strong class="holo-warning" role="status">Primary projector offline · HUD will launch on backup power</strong>':'')+
  '</div><div class="actions">'+button('Nav map','map','smallBtn')+button('Pilot log','log','smallBtn')+button('Flight menu','pause','smallBtn')+'</div>',stationTabs(),tab==='bar'?(residentRoom()&&!residentRoom().liveBar?'menu':'bar'):'landing');
 if(tab==='concourse')ui.classList.add('landing-concourse');
 if(tab==='bar'&&atQuietHollow())mountQuietWindow();
 if(atWillowSaloon(tab))openWillowSaloon();
 if(canteen)openRiftBar(canteen);
 if(tab==='bar'&&p.system==='Galileo'&&p.port==='Padua Base')openSablePool(previousPool);
 if(tab==='bar'&&previousTab!=='bar')playSwimSpeech();
 if(tab==='dispatch'){
  paintBountyCharts();
  if(p.mission?.def?.tideBoard&&surveyDeskReady())mountTideTable(p.mission);
 }
 if(tab==='bar'&&residentVisit()?.glasses&&ordersAtBar()){
  if(counter.view?.key!==glassDeckId)Object.assign(counter,glassDeckAngle);
  mountViewer({type:'artifact',id:glassDeckId});
 }else mountViewer();
 // On a short screen, return to the open case after a witness or a
 // reload. Keep unrelated greetings and the original lesson in place.
 if(tab==='bar'&&residentRoom()===scholarRoom&&residentVisit()?.selected==='denby'&&globalThis.innerHeight<=540){
  const paper=paperClass()?.paper;
  if(paper&&!paper.finish&&(!paper.route||paperReady(paper)))
   ui.querySelector('.paper-case')?.scrollIntoView?.({block:'center',behavior:'instant'});
  else if(p.bicycle?.started&&!p.bicycle.sent&&!p.bicycle.ending&&bicyclePhase()!=='return')
   ui.querySelector('.bicycle-case')?.scrollIntoView?.({block:'center',behavior:'instant'});
 }
}
// A legacy desk has no resident requirement. An empty list closes hiring.
function commissionResidents(port){
 return p.arrivalStandings&&dispatchVendorRows[port]?.[1]>0?dispatchEmployers(port):null;
}
// Voss answers the log on the Low Water job. In the campaign Kade introduces
// him in chapter 5, so until then the desk posts another lost cargo instead.
// An accepted job keeps the variant saved with its steps.
function boardVariant(k,seed){
 const i=seed%3;
 return k===1&&i===2&&p.slot==='classic'&&p.chapter<5?Math.floor(seed/3)%2:i;
}
function jobs(){const rand=seeded(p.system+p.port+boardSeed+p.contracts),kinds=['Bounty','Salvage','Escort','Courier','Survey','Recon sweep','Installation strike','Time trial','Assassination','Prisoner recovery','Contraband destruction','Border interdiction'];let picks=[[0,1,3,4,7][Math.floor(rand()*5)],0,0];picks[1]=(picks[0]+1+Math.floor(rand()*2))%kinds.length;picks[2]=Array.from({length:kinds.length},(_,i)=>i).filter(k=>!picks.slice(0,2).includes(k))[Math.floor(rand()*(kinds.length-2))];if(onMeridianPermit()){
 // Early warrants cover the home system. Keep representative local offers at every port.
 const local=[0,1,2,4,5,7];
 const used=new Set(picks.filter(k=>local.includes(k)));
 picks=picks.map(k=>{
  if(local.includes(k))return k;
  const available=local.filter(choice=>!used.has(choice));
  const replacement=available[Math.floor(rand()*available.length)];used.add(replacement);return replacement;
 });
}
// The expanded commission desk shares resident issuers at campaign ports.
 const residents=commissionResidents(p.port),localSponsors=residents!==null;
 if(localSponsors&&!residents.length)return [];
 function posting(k,slot,shift=false){
 // A time trial's purse is its main fee. It earns half the ordinary retainer.
 const boardKey=shift?'night-shift/'+k:[p.system,p.port,boardSeed,p.contracts,k,slot].join('/');
 const sealed=!shift&&(k===1||k===10)&&(hash(boardKey+'/sealed')>>>16)%4===0;
 const i=shift?2:boardVariant(sealed?-1:k,hash(boardKey));
 const dest=shift?(k===1?p.system:'Manchester'):(k===3||k>=8&&!(k===10&&i===0))?sys().links[Math.floor(rand()*sys().links.length)]||p.system:p.system,place=systemByName(dest);
 let employer=portOwner(p.port),targetFaction=Regions.profile(place).rival;
 if(localSponsors){
  const peaceful=[4,5,7].includes(k);
  const candidates=peaceful?residents:residents.filter(([index])=>dispatchRivals(factionLedgerNames[index],dest).length);
  if(!candidates.length)return null;
  employer=factionLedgerNames[drawDispatchEmployer(candidates,seeded(boardKey+'/sponsor'))[0]];
  const rivals=dispatchRivals(employer,dest);
  targetFaction=rivals[Math.floor(seeded(boardKey+'/opponent')()*rivals.length)]||null;
 }
 const ct=shift?3:2+Math.floor(rand()*2),writNumber=1+Math.floor(rand()*90),steps=[
 bountySteps(ct),
 k===1?[recoveryStep(sealed?3:i,sealed?1:ct,boardKey)]:[],
 k===2?[boardEscortStep(escortOrigin(p.port)||world.find(hasFixedBerth),i)]:[],
 k===3?courierSteps(i,p.system,p.port,dest,place.base,[p.system,p.port,dest,boardSeed,p.contracts,slot].join('/')):[],
 fieldSurveySteps(false),
 fieldSurveySteps(true),
 k===6?strikeSteps(i,p.port,p.system,[p.port,p.system,boardSeed,p.contracts,slot].join('/')):[],
 k===7?trialSteps(i,p.port,p.system):[],
 k===8?warrantSteps(i,p.system,p.port,dest,[p.system,p.port,dest,boardSeed,p.contracts,slot].join('/')):[],
 k===9?arrestSteps(i,p.system,p.port,dest,shift?boardKey:[p.system,p.port,dest,boardSeed,p.contracts,slot,writNumber].join('/')):[],
 k===10?[disposalStep(sealed?3:i,p.system,p.port,dest,[p.system,p.port,dest,boardSeed,p.contracts,slot].join('/'))]:[],
 k===11?borderSteps(i,p.system,p.port,dest,[p.system,p.port,dest,boardSeed,p.contracts,slot].join('/')):[]][k].slice();
 for(const stage of steps)stage.system??=dest;
 if([1,4,5].includes(k))steps.push({kind:'dock',...(k===1?{radio:'Lane control — '+recoveryRadio.return}:{}),...([4,5].includes(k)?{fieldHandoff:true}:{}),system:p.system,targetName:p.port,text:'Return to '+p.port+' for payment.'});
 return {title:sealed?criticalFreight[steps[0].criticalId][0]:[['Dead reckoning','Clear the approach','Broken formation'],['Black-box recovery','Cold cargo','Lost consignment'],['Precious freight','Short-haul escort','Convoy watch'],['Sealed manifest','Priority courier','Diplomatic pouch'],['Silent relay','Signal drift','Telemetry sweep'],['Three-point fix','Deep-field echoes','Survey chain'],['Silence the battery','Clear the siege','Gun platform'],['Courier circuit','Thread the needle','Against the clock'],['Marked commander','Flight leader warrant','Command interception'],['Live warrant','Prisoner transfer','Bring them back'],['Burn the cache','Contraband purge','Evidence disposal'],['Across the border','Relay interdiction','Foreign pursuit']][k][i],brief:['Freight crews reported an attack beyond the rings. Fly to their last fix, identify the marked raiders and clear the route. Dispatch pays on confirmation in space.',k===1?recoveryBrief(steps[0]):'',escortBriefs[i]+' Protect the run to '+steps[0].destination+(steps[0].inspection?' via the outer freight seal checkpoint':'')+'. Form up with '+steps[0].ship+' (N → F4). Stay outside, within 2.5 km of the convoy at handoff. Dispatch pays in space.',courierJobs[i].brief+' Deliver to '+place.base+' in '+dest+'. Reserve one cargo unit.','A repeater is corrupting traffic timestamps. Calibrate against the time standard, test both clocks, isolate the faulty unit and return its recorder. Reserve one cargo unit.','A missing weather buoy is still transmitting. Take bearings at three listening posts, locate the buoy and bring its weather archive back to dispatch.',strikeBriefs[i],boardTrials[i].brief,warrantCases[i].lead+' '+(k===8?'Trace '+steps[0].commander+' in '+DisplayNames.text(dest)+'. ':'')+(i===2?'Reserve one cargo unit and return the original drum here.':'Dispatch settles in space on confirmation.'),k===9?arrestBrief(steps[0])+' '+steps[0].pilot+' is wanted alive. Bring the escape pod aboard with your tractor. The receiving desk at '+p.port+' holds your payment.':'',k===10?disposalBrief(steps[0]):'',borderBriefs[i]+' File the inspection at '+p.port+' for payment.'][k],kind:kinds[k],rankRequired:[1,1,2,1,1,2,5,1,6,6,3,5][k],employer,targetFaction,system:dest,reward:shift?(k===1?2850:8150):Math.round(((1400+k*90+ct*270+rand()*700)*regionalPayScale(dest,[3,4,5,7].includes(k))*(k===7?.5:1)+(steps[0].allowance||0))/50)*50,...(k===1?{issuer:p.port,recoverySeed:shift?boardKey:[dest,p.port,boardSeed,p.contracts,i].join('/')} : {}),...(k===0?{issuer:p.port,bountySeed:[dest,p.port,boardSeed,p.contracts,i].join('/')}:{}),...(k===4||k===5?{fieldSeed:[dest,p.port,boardSeed,p.contracts,i].join('/')} : {}),steps}
 }
 const offers=picks.map((k,slot)=>posting(k,slot)).filter(Boolean);
 // Keep all three random slots. Only supply a missing lead, through the
 // same resident sponsors, opposition and standing rules as the other jobs.
 if(p.port===pumpPort){
  const lead=nightShiftLead(),k=lead==='bearings'?1:lead==='payroll'?9:0;
  if(k&&!offers.some(o=>nightShiftPosting(o,lead))){
   const extra=posting(k,'shift',true);
   if(extra)offers.push(extra);
  }
 }
 const extra=berthInquiry()||paleSearchJob()||noonCopyJob()||birthdayJob()||tideBoardJob();
 const payroll=chairPayrollJob();
 return [payroll,extra,...offers].filter(Boolean);
}
function canCharterToMission(){
 const m=p.mission;
 return m?.source==='story'&&m.system!==p.system&&
  !(m.ashbyRevision||m.willardRevision||m.departureRevision||m.quillRevision||
    m.wagerRevision||m.krellRevision||m.yardRevision||m.archRevision||m.kesselRevision||m.rescueRevision||m.lairRevision||m.evacRevision);
}
function dispatchBody(){if(birthdayAtCounter())return birthdayDesk();if(borderDeskReady())return '<article class="leftcard">'+borderRegister()+button('File border inspection','borderreceipt','act primary')+'</article>';if(arrestDeskReady())return arrestDeskBody();if(warrantReceiptReady())return '<article class="leftcard">'+warrantDossier()+button('File dispatch drum','warrantreceipt','act primary')+'</article>';if(trialDeskReady())return trialDeskBody();if(strikeReceiptReady())return '<article class="leftcard">'+strikeRegister()+button('File original with Tolliver Renwick','strikereceipt','act primary')+'</article>';if(courierDeskReady())return courierDeskBody();if(atFreightDesk())return freightDeskBody();if(surveyDeskReady())return surveyDeskBody();if(p.mission){let d=currentDef();return '<article class="leftcard"><span class="eyebrow">Active assignment / '+esc(p.mission.system)+'</span><h2>'+esc(d.title)+'</h2><p>'+esc(assignmentText())+'</p>'+reasonNote()+recoveryPrep(d,-1,'active')+'<div class="actions">'+button('Return to flight','launch','act primary')+(canCharterToMission()?button('Charter to mission system','transfer'):'')+(p.mission.source==='job'&&!p.mission.terminalClosing?button(p.mission.fieldSurvey?.survivor?'Leave survivor with local medics · forfeit fee':'Abandon contract','abandon'):'')+'</div></article>'}
 let story=p.slot!=='free'?allStory()[p.chapter]:null,main=story?'<article class="leftcard section"><span class="eyebrow">Chapter '+story.number+' / '+esc(story.system)+'</span><h2>'+esc(story.title)+'</h2><p>'+esc(story.brief)+'</p><div class="actions">'+button(story.system===p.system?'Attend briefing':'Accept & plot route','acceptstory','act primary')+(story.system!==p.system?button('Rendezvous in '+story.system,'charterstory'):'')+'</div></article>':p.slot!=='free'?'<div class="leftcard section"><span class="eyebrow">Campaign complete</span><h2>Independent flight</h2><p>Keep your ship and explore the sector. Local employers choose crews based on rank and standing.</p></div>':'';
 if(story?.steps[0]?.briefing==='willard')main='<article class="leftcard section"><span class="eyebrow">Private dispatch · Nami Kade</span><h2>Meet me at Hearth</h2><p>'+esc(story.steps[0].radio.split(' — ')[1])+'</p>'+button(p.port==='Manhattan'?'Go to the landing apron':'Plot the return to Hearth','acceptstory','act primary')+'</article>';
 if(story?.steps[0]?.briefing==='willard'&&p.willardBookmark)main='<article class="leftcard section"><span class="eyebrow">Private dispatch · Nami Kade</span><h2>Terraforming station</h2><p>Kade is waiting aboard California Minor.</p>'+button('Resume the rendezvous','acceptstory','act primary')+'</article>';
 if(story?.steps[0]?.briefing==='willard'&&awaitingKade())main='<article class="leftcard section"><span class="eyebrow">Independent flight</span><h2>Kade is away on assignment</h2><p>Fly contracts, trade or recover salvage while she follows Ashby’s lead. Your next dispatch opens at pilot rank 5.</p><p>'+esc(progressionSummary())+'</p>'+outboundGunNote(true)+'</article>';
 if(p.copperWork)main='<article class="leftcard section"><h2>Kade’s rendezvous</h2><p>The bartender left you directions to the terraformers’ canteen.</p>'+button('Resume the trip to Copper Reach','acceptstory','act primary')+'</article>';
 if(story?.steps[0]?.briefing==='ashby')main='<article class="leftcard section"><span class="eyebrow">Chapter 2 · Hearth</span><h2>'+esc(story.title)+'</h2><p>Kade has a name for the man whose freight was in that depot. She wants you in the Hearth arrivals bar.</p>'+button(p.port==='Manhattan'?'Meet Kade in the bar':'Plot a course to Hearth','acceptstory','act primary')+'</article>';
 if(awaitingAshby())main='<article class="leftcard section"><span class="eyebrow">Independent flight</span><h2>Ward has closed the patrol</h2><p>Take work from the board or a bar contact, trade cargo or bring in salvage. Kade will call when the next assignment is ready.</p><p>'+esc(progressionSummary())+'</p>'+outboundGunNote(true)+'</article>';
 const fitting=storyRefitNote()?'':outboundGunNote(),refit=fitting||p.mission||p.recruitment||p.chapter>=Story.length?'':outboundGunNote(true);
 if(story?.steps[0]?.briefing==='quill')main='<article class="leftcard section outbound-briefing"><span class="eyebrow">Private dispatch · Kade</span><h2>Meet at the university bar</h2><p>'+esc(quillTalk.invitation[1])+'</p>'+button(canMeetVoss()?'Go to the bar':'Plot a course to Scholar’s Reach','acceptstory','act primary')+fitting+'</article>';
 if(story?.steps[0]?.briefing==='yard')main='<article class="leftcard section"><h2>Meet Kade at Slate Landing</h2><p>'+esc(yardTalk.invitation[1])+'</p>'+button(atYardOffer()?'Go to the noodle counter':'Plot a course to Slate Landing','acceptstory','act primary')+'</article>';
 if(story?.steps[0]?.briefing==='evac')main='<article class="leftcard section"><h2>Juniper Beacon flight line</h2><p>Orrel is waiting for a pilot to carry the Folio.</p>'+button(evacuationRoom()?evacuationButton(evacuationRoom()):'Plot a course to Juniper Beacon','acceptstory','act primary')+'</article>';
 if(story?.steps[0]?.briefing==='lair')main='<article class="leftcard section"><h2>The recovery flight</h2><p>The scientists have found a socket in the Folio. Kade and Ward are waiting aboard Night Ferry.</p>'+button(lairRoom()?'Join the watch':'Plot a course to Night Ferry','acceptstory','act primary')+'</article>';
 if(story?.steps[0]?.briefing==='president')main='<article class="leftcard section"><h2>The laundry ticket</h2><p>A message from a prison infirmary reached Night Ferry. Orrel wants Kade to look at the signature.</p>'+button(presidentialRoom()?'Meet Orrel on the flight line':'Plot a course to Night Ferry','acceptstory','act primary')+'</article>';
 if(story?.steps[0]?.briefing==='kessel')main='<article class="leftcard section"><h2>A call for Hasumi</h2><p>His informant in the Directorate has broken silence. Hasumi wants to see you at Brass Spire.</p>'+button(atOndaMeeting()?'Sit with Kade and Hasumi':'Plot a course to Brass Spire','acceptstory','act primary')+'</article>';
 if(story?.steps[0]?.briefing==='arch')main='<article class="leftcard section"><h2>Meet Onda at Brass Spire</h2><p>'+esc(yardTalk.next[1])+'</p>'+button(atOndaMeeting()?'Hear the scouts’ report':'Plot a course to Brass Spire','acceptstory','act primary')+'</article>';
 if(waitingForOnda())main='<article class="leftcard section"><h2>Onda’s scouts are away</h2><p>Find work while the Serpents trace the shipment. His next dispatch opens at pilot rank 16.</p><p>'+esc(progressionSummary())+'</p>'+outboundGunNote(true)+'</article>';
 if(story?.steps[0]?.briefing==='krell')main='<article class="leftcard section"><h2>Return to Tobin’s shop</h2><p>The officials who questioned Tobin have been seen near the landing pad.</p>'+button(atKrellOffer()?'Join Kade and the scientists':'Plot a course to Greyhaven','acceptstory','act primary')+'</article>';
 if(story?.steps[0]?.briefing==='wager')main='<article class="leftcard section outbound-briefing"><span class="eyebrow">Private dispatch · Nami Kade</span><h2>Find Quill’s passenger pilot</h2><p>'+esc(wagerTalk.summons[1])+'</p>'+button(atWager()?'Meet Hollis in the bar':'Plot a course to the Wager','acceptstory','act primary')+fitting+'</article>';
 if(story?.steps[0]?.briefing==='wager'&&p.hollisBookmark!=null)main='<article class="leftcard section outbound-briefing"><span class="eyebrow">Wager race book</span><h2>Your place on the grid is open</h2><p>Hollis is holding the other berth. Return to the observation lounge when you’re ready to race.</p>'+button(atWager()?'Return to the table':'Plot a course to the Wager','acceptstory','act primary')+fitting+'</article>';
 if(waitingForHasumi())main='<article class="leftcard section"><h2>Hasumi is tracing the museum case</h2><p>Trade, fly a contract or recover salvage while Hasumi reaches his contact. Kade’s dispatch opens at pilot rank 14.</p><p>'+esc(progressionSummary())+'</p>'+outboundGunNote(true)+'</article>';
 if(waitingForHollis()){
  const work=currentStoryWork(),gap=work?.target!=null&&!work.earned?Math.max(0,work.target-pilotWorth()):0;
  main='<article class="leftcard section senet-dispatch"><span class="eyebrow">Independent flight · Rank '+pilotRank()+' → 11</span>'+
   '<h2>Senet is developing the field prints</h2><p>Take contracts or trade while Senet works at Tobin’s. '+
   (gap?'<strong>Gain '+num(gap)+' cr in net worth.</strong> ':'')+'Kade will call at pilot rank 11.</p></article>';
 }
 const commissions=jobs(),postings=terminalJobs();
 if(waitingForQuill()){
  const fee=commissions.find(job=>job.noonCopies)?.reward,worth=pilotWorth();
  const threshold=currentStoryWork()?.target??rankThresholds[8];
  main='<article class="leftcard section quill-work"><span class="eyebrow">Freelance · Rank '+pilotRank()+' → 9</span>'+
   '<h2>Kade is looking for Quill</h2><p><strong>Grow your net worth by '+num(threshold-worth)+' cr.</strong> Trade, sell salvage or take a contract. Finish any open job, then listen for Kade in flight.</p>'+
   '<p class="small">Net worth '+num(worth)+' / '+num(threshold)+' cr · Repairs and other expenses count against the gain.</p>'+
   (fee?'<div class="els-lead"><span>Els Venn wants to know if Van Esch left a message in his last weather report.</span>'+
    button('Read Els’s offer · '+num(fee)+' cr','elsbrief','smallBtn')+'</div>':'')+'</article>';
 }
 const departure=story?.steps[0]?.briefing==='departure';
 if(departure)main=departureDispatch(paleWorkLink(commissions,postings));
 const launchOrder=plottedInvitation();
 if(launchOrder)main='<article class="leftcard section outbound-briefing"><span class="eyebrow">Course plotted</span><h2>'+esc(story.title)+'</h2><p>'+esc(story.steps[0].text)+'</p>'+button(launchOrder,'launch','act primary')+fitting+'</article>';

 // Every invitation opens with its cause. The cards above say where to go.
 if(story)main=(reasonBelow()?main.replace('</article>',reasonNote('rest')+'</article>'):main).replace('</h2>','</h2>'+reasonNote(reasonBelow()&&'lead'));
 const receipt=surveyReceiptBody(),shift=nightShiftCard(commissions);
 // The call from Voss and the current rank goal belong ahead of a
 // previous survey's payout. Keep the receipt available below both.
 const header=shift?main+shift+receipt:departure&&atPaleWatch()&&!p.paleWatch.rescue?main+receipt:receipt+main;
 return header+(refit&&!header.includes('"refitlater"')?'<article class="leftcard section">'+refit+'</article>':'')+terminalDeskBody(postings)+'<div class="section row" id="commission-heading"><h2>Local contracts</h2>'+button('Refresh board','refreshjobs','smallBtn')+'</div>'+(!commissions.length?emptyCommissionDesk():'')+'<div class="cards">'+commissions.map((j,i)=>'<article class="card"><span class="eyebrow">'+esc(j.kind)+' · '+esc(j.employer)+'</span><h3>'+esc(j.title)+'</h3><p>'+esc(controlText(j.brief))+'</p>'+bountyAdvice(j)+commissionChart(j)+'<b class="wealth">'+num(j.reward)+' cr</b>'+'<p class="small">'+esc(contractRestriction(j)||'Pilot rank '+j.rankRequired+' · cleared for acceptance')+'</p>'+(!contractRestriction(j,true)?recoveryPrep(j,i):'')+'<div class="actions">'+button('Read briefing','commission:'+i,'smallBtn')+button('Accept contract','job:'+i,'smallBtn','',!!contractRestriction(j))+veteranAction(j,i)+'</div></article>').join('')+'</div>'
}
function hullListPrice(i){
 const hull=U.ships[i];return (p.port==='Battleship Night Ferry'||p.port==='Toledo'&&p.slot==='classic'&&p.chapter===12)&&hull.registry==='Anubis'?1100:hull.price;
}
function hullAllowance(){return Math.floor((p.discountedHull===p.ship?1100:ship().price)*.62)}
function shipCost(i){return Math.max(0,hullListPrice(i)-hullAllowance())}
function purchaseShip(exchange=null){
 const s=U.ships[selectedShip],cost=shipCost(selectedShip),restriction=marketRestriction('ship',s);
 if(restriction){notify(restriction);return}
 if(!repairStoresFit(s)){notify('Sell excess nanobots or shield batteries before changing hulls.');return}
 const quote=exchange||hullExchangeQuote(selectedShip,{});
 if(p.ship===selectedShip||hullExchangeProblem(quote,s))return;
 for(const line of quote.lines)if(line.sell)tradeCommodity(line.id,line.sell,true);
 const worth=pilotWorth();
 exchangeShieldPackage();inventoryCounts();payServiceDesk(cost,'Hull exchange · '+s.name);p.hullSerial=(p.hullSerial||0)+1;
 preloadFlightDeck(s);
 if(hullListPrice(selectedShip)<s.price)p.discountedHull=selectedShip;else delete p.discountedHull;
 p.ship=selectedShip;p.shipyardFittings=true;p.weaponStandby={};
 p.turretMounts=quote.fit.turrets;p.mounts=quote.fit.forward;
 if(quote.fit.starter){
  p.gunStock[0]=Math.max(1,p.gunStock[0]||0);
  if(!p.gunOwned.includes(0))p.gunOwned.push(0);
 }
 p.gun=p.mounts[0];p.hull=maxHull();p.projectorIntegrity=1;p.shield=maxShield();p.shieldRecovery=0;if(p.slot==='classic'&&p.chapter===4&&p.tobinGift&&!p.warrantHullChanged){
 p.warrantHullChanged=true;if(factionStanding('Bounty Hunters Guild')<0)p.rep['Bounty Hunters Guild']=0;
 log('New hull registered · the Warrant Guild no longer recognizes my ship.');
 }refitKeepsTarget(worth);log('Acquired · '+s.name);save();sound('reward');stationPage('ships')}
const upgrades={armor:['Armor plating','22% additional hull resilience',900],shield:['Shield generator','26% additional shield capacity',950],drive:['Drive tuning','13% additional engine speed',750],reactor:['Power plant','4 more energy units per second',850],hold:['Cargo expansion','6 extra units of cargo space',640]};
function conditionMeter(label,value,max){
  const fraction=clamp(value/Math.max(1,max),0,1);
  return '<div class="bay-meter'+(fraction<.5?' caution':'')+'"><span>'+label+'</span><b>'+Math.floor(fraction*100)+'%</b>'+
   '<i style="--fill:'+fraction*100+'%"></i></div>';
}
function billedService(plan){
 const bill=landedFreight(),restock=arrivalReserveOrder();
 const quote=plan.total+(restock?.total||0);
 const total=bill&&freightTotals(bill);
 const result=(label,value)=>'<div><span>'+label+'</span><b'+(value<0?' class="loss"':'')+'>'+tradeSpread(value)+'</b></div>';
 let status='';
 if(bill){
  if(total.remaining)status='<p>'+num(total.remaining)+(total.remaining===1?' unit':' units')+' still aboard · unsold cargo excluded</p>';
  if(total.net!==null){
   status+=result(total.remaining?'Net on settled cargo':'Flight net',total.net);
   if(quote)status+=result('After '+(plan.total&&restock?'repairs and reserves':restock?'reserves':'repairs'),total.net-quote);
  }
  if(bill.repairs||bill.stores)status+='<p>Paid this stop · '+num(bill.repairs+bill.stores)+' cr</p>';
 }
 const repair=plan.total?button('Repair all · '+num(plan.total)+' cr','allrepairs:'+plan.token,'smallBtn',
  'Repair the entire ship and all damaged items in the locker · '+num(plan.total)+' cr',plan.total>p.credits):'';
 const replace=restock?button('Replace reserves · '+num(restock.total)+' cr','replaceused:'+restock.token,'smallBtn',
  'Replace reserves used on this flight · '+num(restock.total)+' cr',restock.total>p.credits):'';
 if(!status&&!repair&&!replace)return '';
 const detail=[plan.total?'All repairs include locker equipment':'',
  restock?'To replace · '+restock.items.map(item=>item.label).join(' and '):''].filter(Boolean).join('. ');
 return '<div class="service-quote">'+status+(detail?'<p>'+esc(detail)+'</p>':'')+
  (repair||replace?'<nav class="actions">'+repair+replace+'</nav>':'')+'</div>';
}
// A destroyed gun can leave a gap in the bank or shorten it. Count actual
// forward sockets against the hull, excluding turrets and locker spares.
function forwardBankCheck(){
 const bank=p.mounts||[p.gun],capacity=ship().mounts,empty=[];
 for(let i=0;i<capacity;i++)if(!Number.isInteger(bank[i]))empty.push(i+1);
 const warning=empty.length?'Gun '+(empty.length===1?'mount '+empty[0]+' is':'mounts '+empty.join(', ')+' are')+
  ' empty. Repairs won’t replace lost guns. Fit a spare or buy a replacement.':'';
 return {count:capacity-empty.length,warning};
}
// Short enough to share the briefing header with the mission title on a phone.
// A gun lost in flight needs a separate visit to the dealer even after repairs.
function ferryPreflight(){
 const hull=ship(),cap=hull.repairCapacity,{count,warning}=forwardBankCheck();
 const needsService=p.hull<maxHull()||projectorIntegrity()<1||wornFittings().length||p.bats<cap||p.bots<cap;
 const visit=[warning&&'Guns',needsService&&'Repairs'].filter(Boolean);
 return hull.name+' · Guns '+count+'/'+hull.mounts+' · Batteries '+p.bats+'/'+cap+' · Nanobots '+p.bots+'/'+cap+
  (visit.length?' · Check '+visit.join(' and ')+' before launch.':'');
}
function silverPreflight(){
 const {count,warning}=forwardBankCheck(),hull=ship(),cap=hull.repairCapacity;
 const faults=wornFittings().map(part=>part.name+' '+part.integrity+'%');
 if(p.hull<maxHull())faults.unshift('Hull '+Math.floor(100*p.hull/maxHull())+'%');
 if(projectorIntegrity()<1)faults.push('Projector '+Math.floor(100*projectorIntegrity())+'%');
 return '<div class="preflight"><strong>'+esc(hull.name)+' · Forward guns '+count+' / '+hull.mounts+'</strong>'+
  (warning?'<p class="service-alert">'+warning+'</p>':'')+
  (faults.length?'<p class="service-alert">Damage · '+esc(faults.join(' · '))+'</p>':'')+
  '<p>Batteries '+p.bats+' / '+cap+' · Nanobots '+p.bots+' / '+cap+'</p></div>';
}
function serviceBody(){
 const offers=supplies(),hull=ship();
 const meter=conditionMeter;
 const service=k=>{
  const [name,price,reason]=offers[k],disabled=!!reason||p.credits<price||k==='repair'&&!price;
  const label=k==='repair'&&!price?'No hull work':num(price)+' cr';
  return '<div class="equiprow"><span>'+esc(name)+(reason?' · '+esc(reason):'')+'</span>'+
   button(label,'supply:'+k,'smallBtn',name+' · '+label,disabled)+'</div>';
 };
 const stock=k=>{
  const {count,price}=repairSupplyOffer(k),each=repairSupplyPrice[k],aboard=p[k]||0;
  const name=k==='bots'?'Nanobots':'Shield batteries';
  return '<div class="bay-stock"><div><b>'+name+'</b> <span>'+aboard+' / '+hull.repairCapacity+'</span></div><div class="bay-trade">'+
   button('Sell 1 · '+num(each),'sellsupply:'+k,'smallBtn','Sell one · '+name+' · '+num(each)+' cr',!aboard)+
   (count>1?button('Buy 1 · '+num(each),'onesupply:'+k,'smallBtn','Buy one · '+name+' · '+num(each)+' cr',p.credits<each):'')+
   button(count?'Buy '+count+' · '+num(price):'Full','supply:'+k,'smallBtn',name+(count?' · buy '+count+' for '+num(price)+' cr':' · full'),!count||p.credits<price)+'</div></div>';
 };
 const systems=Object.entries(upgrades).map(([k,[label,detail,c]])=>{
  const lvl=p.up[k],price=c*(lvl+1);
  return '<div class="equiprow"><div><b>'+esc(label)+' · '+lvl+' / 5</b><div class="small">'+esc(detail)+'</div></div>'+
   button(lvl>=5?'Maximum':num(price)+' cr','upgrade:'+k,'smallBtn',label+(lvl>=5?' · Maximum':' · '+num(price)+' cr'),lvl>=5||price>p.credits)+'</div>';
 }).join('');
 const {count:sockets,warning}=forwardBankCheck();
 const worn=weakestFitting(),parts=shieldCaseRows()+gunRepairRows()+launcherRepairRows()+thrusterCaseRows(null,true);
 const needsService=offers.repair[1]>0||!!parts;
 return '<div class="bay-panels"><section class="bay-work bay-inspection" data-service-inspection>'+
  '<div class="bay-vessel">'+modelViewerControls(hull.name)+'</div>'+
  '<div class="bay-damage"><div class="bay-condition"><span class="eyebrow">Service bay</span>'+
  '<strong role="status" class="'+(needsService?'due':'clear')+'">'+(needsService?'Repairs due':'No repairs due')+'</strong></div>'+
  '<div class="bay-readings">'+meter('Hull',p.hull,maxHull())+meter('Projector',projectorIntegrity(),1)+'</div>'+
  (worn?meter('Lowest fitted integrity · '+esc(worn.name),worn.integrity,100):'')+
  (!projectorOnline()?'<p class="holo-warning">Projector offline. Backup power keeps sights and labels working. Repair the primary for a clear, full-rate HUD.</p>':'')+
  billedService(serviceRepairPlan())+service('repair')+parts+'</div></section>'+
  '<section class="bay-work" id="flight-reserves"><span class="eyebrow">Flight reserves / cr</span>'+stock('bats')+stock('bots')+
  '<h2>Ammunition</h2>'+['missiles','mines','cm'].map(service).join('')+nullRoundCounter()+'</section>'+
  '<section class="bay-work"><span class="eyebrow">Ship systems / Upgrades</span>'+systems+
  '<div class="equiprow"><span>Forward mounts · '+sockets+' / '+hull.mounts+' fitted</span>'+button('Inspect bank','armtab:guns','smallBtn')+'</div>'+
  (warning?'<p class="service-alert">'+warning+'</p>':'')+'</section></div>';
}
function outfitBody(){const tabs='<div class="tabs">'+[['guns','Guns'],['secondary','Launchers'],['ammo','Ammunition'],['hardware','Ship hardware'],['upgrades','Systems & supplies']].map(([id,n])=>button(n,'armtab:'+id,'smallBtn '+(id===armTab?'active':''))).join('')+'</div>';let body='';
 if(armTab==='upgrades')body=serviceBody();
 if(armTab==='hardware')body=hardwareBody();
 if(armTab==='ammo')body=ammunitionBody();
 return '<h2>Equipment dealer</h2>'+tabs+body}
function ammoRestriction(spec){
 if(spec.expansion||!p.port)return '';
 if(LauncherMarkets.stock(p.port)?.length===0)return 'No munitions counter at this berth';
 return marketRestriction('ammo',spec);
}
function magazineSupply(type){
 const field=ordnanceFields[type],spec=hardwareSpec(type);
 if(!spec.cartridge)return type==='mine'?['3 proximity mines ('+p.mines+' aboard)',145]:['6 countermeasure decoys ('+p.cm+' aboard)',100];
 const offer=ordnanceOffer(type,spec);
 return [offer.count+' rounds · '+spec.cartridge+' ('+p[field]+' aboard)',offer.price,offer.restriction,offer.count];
}
function missileSupply(){
 const item=cartridges.get('launcher/'+p.secondary);
 if(!item)return ['Launcher ammunition',0,'No launcher fitted',0];
 const count=Math.min(4,Math.max(0,roundLimit-roundsAboard(item)));
 return [count+' rounds · '+item.spec.name+' ('+p.missiles+' aboard)',item.price*count,ammoRestriction(item.spec)||(count?'':'Magazine full'),count];
}
function supplies(){return {repair:['Repair hull and cockpit projector',Math.max(0,Math.ceil((maxHull()-p.hull)*2+(1-projectorIntegrity())*120))],missiles:missileSupply(),mines:magazineSupply('mine'),cm:magazineSupply('countermeasure'),bots:repairSupplyRow('bots'),bats:repairSupplyRow('bats')}}
function equipAction(a,k){
 if(a==='supply'){
  if(k==='repair'){if(settleRepairs('hull'))refreshStation();return}
  const q=supplies()[k];if(!q||q[2]||p.credits<q[1])return;
  payServiceDesk(q[1],q[0].split(' (')[0],'stores');
  const count=q[3]??(['bots','bats'].includes(k)?repairSupplyOffer(k).count:{mines:3,cm:6}[k]);
  if(k==='bots'||k==='bats')recordReservePurchase(k,count);
  p[k]+=count;
 }
 else if(a==='upgrade'){const spec=upgrades[k],level=p.up[k],price=spec[2]*(1+level);if(p.credits<price||level>=5)return;payServiceDesk(price,spec[0]+' · '+(level+1));p.up[k]++;if(k==='armor')p.hull=maxHull();if(k==='shield')p.shield=maxShield()}
 sound('select');save();refreshStation()}
function refreshStation(){const sc=$('.panelmain')?.scrollTop||0,act=document.activeElement?.dataset.action;stationPage(lastPortTab);if($('.panelmain'))$('.panelmain').scrollTop=sc;if(act)setFocusAction(act)}
function localBarRumor(owner){
 return localSearchRumor()||Voices.line(sys(),owner,'bar',standing(owner),barIndex);
}
function barBody(){
 const port=sys().ports?.find(o=>o.name===p.port),owner=port?.owner||localProfile.faction;
 const place=port?.type==='planet'?(p.port==='Kyushu'?'Ferry bar':'Port bar'):'Station bar';
 const rumor=localBarRumor(owner);
 const line=rumor.includes('“')?rumor:'“'+rumor+'”';
 const rep=factionStanding(owner);return '<article class="leftcard"><span class="eyebrow">'+place+' / local channel</span><h2>'+esc(['Dock mechanic','Off-duty pilot','Freight captain','Market broker'][barIndex%4])+'</h2><p>'+esc(line)+'</p><div class="actions">'+button('Job board','dock:dispatch','act')+wreckLeadButton(rumor)+button('Hear another rumor','rumor','act primary')+barRoundButton()+'</div><p class="small">Standing with '+esc(owner)+' · '+standingText(rep)+'</p></article>'+brokerBody()+chartBrokerBody()}
let recorderOffset=0,recorderLines;
// The cockpit and recorder identify the caller. Keep the original performer
// on the transmission so saved clip IDs and mid-sentence offsets still match.
// The Dispatch desks borrow four performers from the main story. A new pilot
// can take these jobs before meeting Voss, Fenn, Pike or Hollis, so the
// contacts carry names of their own. Voss keeps his calls about the pump.
const contractNames={Voss:'Tolliver Renwick','Merrit Fenn':'Jonah Garrick','Orla Pike':'Dilys Roe','Denny Hollis':'Costa Amery'};
function contractCaller(speaker,line){
 const name=contractNames[speaker];if(!name||line===arrestTalk.brass[1]||line===arrestTalk.drawer[1])return null;
 const calls=[courierTalk,strikeTalk,borderTalk,arrestTalk,warrantTalk].flatMap(Object.values);
 if(calls.some(call=>call[0]===speaker&&call[1]===line))return name;
 if(speaker==='Merrit Fenn'&&Object.values(escortCalls).includes(line))return name;
 return recoveryLogs.some((log,i)=>i<2&&log[0]===speaker&&(log[1]===line||recoveryReplies[i]===line))?name:null;
}
function transmissionCaption(speaker,line){
 const caller=contractCaller(speaker,line);if(caller)return caller;
 // Krell's wingman and the Concord officers share a clip key. Only the
 // wingman flies as Shear, so a new pilot never mistakes him for the patrol.
 if(speaker==='Shear One'&&!Object.values(krellTalk).some(call=>call[0]===speaker&&call[1]===line))
  return line===escapeRadio.arrest[1]?'Hearth control':'Red One';
 // A man at the Wager’s windows shares Kez Marr’s recorded voice. Kez is dead by then.
 if(speaker==='Freeport survivor'&&Object.values(wagerTalk).some(call=>call[0]===speaker&&call[1]===line))return 'Gallery regular';
 return speaker===krellTalk.sail[0]&&line===krellTalk.sail[1]?'Ingrid · Relay operator':speaker;
}
function recordTransmission(line,speaker){
 if(!p)return;
 const file=VoiceBank.clips[VoiceBank.key(line,speaker)];if(!file)return;
 const id=file.split('/').pop().replace(/\.mp3$/,'');
 const entries=p.transmissions??=[];
 if(!entries.some(entry=>entry[0]===id))entries.push([id,p.system]);
}
function recorderEntry(index){
 const entry=p.transmissions?.[index];if(!Array.isArray(entry))return null;
 if(!recorderLines){
  recorderLines=new Map();
  for(const [key,file] of Object.entries(VoiceBank.clips)){
   const split=key.indexOf('\n');if(split<0)continue;
   recorderLines.set(file.split('/').pop().replace(/\.mp3$/,''),[key.slice(0,split),key.slice(split+1)]);
  }
 }
 return recorderLines.get(entry[0]);
}
// Only cross-reference the calls once Senet has identified the pilot.
// The recorder is the source of truth, including for older or imported saves.
function wickRecordings(){
 const entries=p.transmissions;
 if(!entries?.length)return '';
 const track=key=>{
  const [speaker,line]=quillTalk[key],file=VoiceBank.clips[VoiceBank.key(line,speaker)];
  if(!file)return -1;
  const id=file.split('/').pop().replace(/\.mp3$/,'');
  return entries.findIndex(entry=>entry?.[0]===id);
 };
 const witness=track('vollWitness'),refusal=track('wickRefusal'),hail=track('defect');
 if(witness<0||refusal<0||hail<0)return '';
 return '<section class="courier-waybill"><span class="eyebrow">Rook’s notes · Wick Sound</span><h3>The voice on the perimeter channel</h3>'+
  '<p>Mara knew her before I did. Listen to how she says “hold fire” the second time. She already knew what it would cost her.</p>'+
  '<div class="actions">'+button('Wick Sound · Open channel','playcomm:'+refusal,'act')+
  button('Amber Crossing · Voll','playcomm:'+hail,'act')+button('Senet’s reply','playcomm:'+witness,'act')+'</div></section>';
}
function recorderPage(){
 const entries=p.transmissions||[],limit=12;
 recorderOffset=clamp(recorderOffset,0,Math.max(0,entries.length-1));
 let rows='';
 for(let i=entries.length-1-recorderOffset;i>=Math.max(0,entries.length-recorderOffset-limit);i--){
  const clip=recorderEntry(i);if(!clip)continue;
  rows+='<article class="card"><span class="eyebrow">'+esc(DisplayNames.text(entries[i][1]))+'</span><h3>'+esc(transmissionCaption(clip[0],clip[1]))+'</h3><p>'+esc(DisplayNames.text(clip[1]))+'</p>'+button('Play recording','playcomm:'+i,'act')+'</article>';
 }
 const foot=(recorderOffset?button('Newer calls','commnew','act'):'')+(entries.length>recorderOffset+limit?button('Older calls','commold','act'):'');
 shell('Pilot log','Radio recordings',(recorderOffset?'':wickRecordings())+'<div class="cards">'+rows+'</div>',foot);
}
// Derive the evidence from completed chapters. Older pilots keep their
// notes even after the last fifty flight history entries have rolled off.
const valeNotes=[
 'Vale and twenty-seven more ships were listed lost with all hands, and then he rang Kade for a drink. A whole minute has been cut from the beacon that logged them. The claims office wants that forgotten. I know what it is to argue with a list that says you’re dead. Next: get his crew to the clerk at Pueblo, in Colorado, because they saw who did the shooting.',
 'Second Shift is the only ship of twenty-eight that got away. Ada says somebody bought the salvage rights before the first shot, so somebody gets paid if the rest never come home. Whoever sold them put a stamp on the claim buoy. Next: find its pieces in California.',
 'One stamp for twenty-eight ships, sold together six hours before they left port. The seller knew. Her name is Marta Yarrow, and she is auctioning the cargo in New London. Next: see what she’s selling. I don’t know yet where the other twenty-seven ships are.',
 'Lot seven is the infirmary launch Vale’s niece was working on. Yarrow asked what route he filed for it. He said Leeds, but that’s only where it loaded. Next: meet him there and see what the convoy was really carrying.',
 'Families. They rode for half fare as spare pumps, because no insurer would move them. No public book has their names, so nobody is looking for them. The night shift kept a second register in pencil aboard the launch. Next: ask Ena Senda in Cambridge, who can pick out one ship by its sound in a gate.',
 'Ena found the loose plate on the infirmary launch in a gate recording. Vale asked her to play it again. The other ships were with it. They crossed to New Tokyo under their own power, so somebody was alive to fly them after the attack. Next: get the customs file that says where they went.',
 'Customs sent all twenty-seven into quarantine at Kyushu, and nobody ever sent a doctor. I still don’t know who the third Vale is. Next: go and look. I haven’t asked Vale what he thinks we’ll find.',
 'The berths were empty, and that was good news. Four crossbars on a pair of sevens: Vale’s niece Nell is the third Vale. She signed the transfer herself and got everyone out ahead of the cutters. The captains left word of how to reach them with a bond courier. Next: New Berlin, before Yarrow gets there.',
 'Yarrow guaranteed the freight with her own money. If the ships stay missing, the auction pays her bond. If they come home, she owes all of it. That’s what the cutters are for. We have the seal. It took me weeks to get my own name off a list of the dead. No public list even has these families on it. Next: put it on a public relay and ask the convoy to answer.',
 'We called on the weather channel. Families rang in, and then Nell did. They’re alive, all of them, out in the border worlds with a dead water plant. Next: get them a condenser without leading the cutters to their door.',
 'The condenser is running. Vale offered a tow home. The reply from the refuge was two words. “Bring cups.” Next: open the way for them. A voice on the radio can’t cancel a claim. A ship in port can, and Yarrow can’t afford to let one through.',
 'Vale counted twenty-seven ships at the beacon. He pulled Second Shift into line and made it twenty-eight. They crossed in two columns. Kade put her own name down to answer for their entry. Next: see them counted in at Alaska. Until then they’re still dead on paper.',
 'Twenty-eight hulls and 619 people on the register at last. The newest passenger is down as “Baby”.'
];
function valeDispatch(){
 if(p?.slot!=='register'||p.mission||!p.chapter)return;
 const next=Story[p.chapter];
 if(!next)return;
 // Ena is still on the channel after identifying Vale’s launch. A pilot can
 // answer here, or make a service stop before accepting at any Dispatch.
 const linked=p.chapter===6&&p.system===Story[5].system;
 const berth=p.port||linked?null:valeBerth();
 const where=p.port?'Open Dispatch':linked?'Ena is on the line. Accept by radio':berth?'Dock at a port and open Dispatch':'No known berth available. Accept by radio';
 return {berth,title:next.title,hint:where+' → '+next.title+' · '+DisplayNames.text(next.system)+'.'};
}
// The first call and last invitation frame a small, optional visit.
// The bar docket is a written keepsake. The route never takes a job slot.
function valeRoundAvailable(){
 return p?.slot==='register'&&p.chapter===Story.length;
}
function valeRoundMemory(){
 if(p.valeRound==='keep')return 'I kept the carbon. Nell made me spell my name twice. She says I write like a man who never had to read a passenger list.';
 if(p.valeRound==='give')return 'Nell tucked the carbon inside the cover of the register. The next time she has to count us, she can start with the people at that table.';
 return '';
}
function valeRoundHome(){
 return p.system==='New York'&&p.port==='Manhattan';
}
function valeRoundLeg(){
 if(p.port||p.mission||!valeRoundAvailable()||valeRoundMemory())return;
 return tradeLeadDestination({system:'New York',port:'Manhattan'});
}
// The convoy came home, so Yarrow has to answer the claims she settled.
function yarrowHearingCard(){
 return '<article class="leftcard section"><span class="eyebrow">Frostline · Notice of hearing</span><h3>Twenty-eight claims reopened</h3>'+
  '<p>Every claim Marta Yarrow settled on the Second Shift convoy is open again. The ships are home, so the auction cannot cover her bond. Twenty-eight claimants will sit across the table from her.</p>'+
  '<p>Her husband came home with the convoy. When Ada took his statement, she asked who lent Marta the money for the bond. He turned the ledger around and signed his own name on the line marked “Lender”. Ada wrote it in both books.</p></article>';
}
function valeRoundCard(tab){
 if(!valeRoundAvailable())return '';
 if(tab==='log')return yarrowHearingCard()+valeRoundReceipt(tab);
 if((tab==='concourse'||tab==='dispatch')&&p.port==='Juneau Shipyard')return yarrowHearingCard()+valeRoundReceipt(tab);
 return valeRoundReceipt(tab);
}
function valeRoundReceipt(tab){
 const memory=valeRoundMemory(),here=valeRoundHome();
 const table=copy=>tab!=='bar'?copy:'<div class="vale-table section"><img src="'+Art.url('art/hearth-second-shift.webp')+'" width="1672" height="941" alt="Nell writes on the slip beside Kojo Vale and his wife. Rook and Kade share the booth.">'+copy+'</div>';
 if(memory){
  if(tab!=='log'&&!(tab==='bar'&&here))return '';
  return table('<article class="leftcard section"><span class="eyebrow">Hearth · Bar receipt</span><h3>Paid in full</h3><p>'+memory+'</p></article>');
 }
 if(tab==='bar'&&here&&!p.mission){
  return table('<article class="leftcard section"><div class="vale-story"><span class="eyebrow">Hearth · Arrivals bar</span><h2>Two drinks</h2>'+
   '<p>Vale’s wife pulls up a chair for me. Kade has the bar slip pinned under her thumb. Two drinks on her tab, two on Vale’s. Nell brings a pot of tea and five cups.</p>'+
   '<p>There’s a blank for the name of the party. Vale prints <strong>SECOND SHIFT</strong>. Nell turns the slip over and starts a list in pencil. She leaves the last line for me.</p>'+
   '<p class="small">Sign your name. There’s one carbon copy.</p></div><div class="actions">'+
   button('Give Nell the copy','valeround:give','act')+button('Keep the copy','valeround:keep')+'</div></article>');
 }
 if(tab!=='log'&&tab!=='dispatch'&&!(here&&tab==='concourse'))return '';
 const leg=tab==='log'&&valeRoundLeg();
 const plot=tab==='dispatch'&&p.port&&!here&&!p.mission&&!routeEnd&&!p.launchTarget&&
  (p.system==='New York'||chartedPath(p.system,'New York').length>1);
 const hint=p.mission?'Finish your current contract first.':here?'Join them in the bar.':
  p.valeCourse?'Follow the plotted course to Hearth.':plot?'Set a course here, then launch when you’re ready.':
  p.port?'After launch, open the pilot log for directions.':leg?'Use the chart to fly the next leg. Open the log again after crossing.':'Check the local chart for a passage and landing clearance.';
 const control=here&&!p.mission&&tab!=='log'?button('Meet Vale in the bar','dock:bar'):
  plot?button('Set course for Hearth','valeround:plot'):leg?button('Chart '+DisplayNames.text(leg.name),'valeround:chart/'+leg.id):'';
 return '<article class="leftcard section"><span class="eyebrow">Optional visit · Hearth</span><h3>Two drinks</h3>'+
  '<p>Kojo Vale invited me back to the bar on Hearth. Kade still owes him a round. '+hint+'</p>'+control+'</article>';
}
function valeRoundAction(key){
 if(!valeRoundAvailable()||p.mission||valeRoundMemory())return;
 if(key==='plot'&&mode==='station'&&lastPortTab==='dispatch'&&p.port&&!valeRoundHome()&&!routeEnd&&!p.launchTarget){
  const local=p.system==='New York';
  const next=local?laneRoutePort('Manhattan'):routeTarget(chartedPath(p.system,'New York'));
  if(!next||!chartContactVisible(next)){notify('No charted departure for Hearth');return}
  cancelMailCourses();p.valeCourse=next.name;p.launchTarget=next.name;
  if(!local)routeEnd='New York';
  focusId=next.id;save();stationPage('dispatch');notify('Course plotted · Hearth');return;
 }
 if(mode==='menu'&&page==='log'){
  const leg=valeRoundLeg();
  if(leg&&key==='chart/'+leg.id)showClassDestination(leg);
  return;
 }
 if(mode!=='station'||lastPortTab!=='bar'||!valeRoundHome()||!['keep','give'].includes(key))return;
 p.valeRound=key;
 log('Two drinks · '+valeRoundMemory());
 save();stationPage('bar');
}
function valeLog(){
 if(p?.slot!=='register'||!p.chapter)return '';
 const offer=valeServiceOffer();
 const stop=offer?'<article class="leftcard section"><span class="eyebrow">Optional stop · '+esc(offer.need)+'</span>'+
  '<h3>'+esc(DisplayNames.text(offer.berth.name))+'</h3><p>Use Repair &amp; resupply on the Concourse. Pay for what you need, then launch and follow Orders to '+
  esc(DisplayNames.text(p.mission.system))+'.</p>'+button('Show on local chart',offer.chart)+'</article>':'';
 const evidence=valeNotes.slice(0,p.chapter);
 if(valeRoundAvailable())evidence[evidence.length-1]+=valeRoundMemory()?' Vale settled up at Hearth.':' Vale still owes me that drink.';
 if(p.chapter>=6)evidence[5]+=' Bearing '+String(p.carbonBearing??carbonSignal.bearing).padStart(3,'0')+'°. I used to hate that rattle. I could listen to it all night.';
 const notes=evidence.map((note,i)=>'<h3>'+esc(Story[i].title)+'</h3><p>'+esc(DisplayNames.text(note))+'</p>'+
  (i===5?button('Play Ena’s recording','carbonplay','smallBtn'):'')).reverse();
 return stop+'<article class="card section"><span class="eyebrow">The Second Register · Rook’s notes</span>'+notes[0]+
  (notes.length>1?'<details><summary>Earlier evidence</summary>'+notes.slice(1).join('')+'</details>':'')+'</article>';
}
function logPage(){let d=currentDef(),aff=knownFactionStandings();const bands=['Friendly','Neutral','Hostile'].map(b=>aff.filter(([,v])=>factionDisposition(v)===b).length+' '+b.toLowerCase());shell('Neural net','Pilot log',storySoFar()+valeLog()+letterLog()+longhandLog()+ternLog()+couplingLog()+driftWatchLog()+registerLog()+worksLog()+platformLog()+chairLog()+breadLog()+asterFreightLog()+button('Rook’s notebook','notebook','act primary')+button('Address book','addresses','act')+(p.transmissions?.length?button('Radio recordings','recorder','act'):'')+asterWaybillLog()+tradeLeadCard()+freightStatement()+veilFlightCard(true)+pressWatchLog(true)+yardBellLog()+swimLog()+knockLog()+ivoryLog()+clockLog()+chalkLog()+winterLog()+cylinderLog()+bicycleLog()+quayLog()+seventhLog()+nightClassLog()+nightShiftCard()+blackoutLog()+anchorWatchLog()+coatLog()+(p.amberKey==='aboard'?'<article class="card"><h3>Niko’s key</h3><p>Take it to Anja’s sister on the day shift. Amber Rest print room · Forge Vale.</p></article>':'')+borderRegister()+arrestRegister()+warrantDossier()+'<div class="cards"><div class="card"><span class="eyebrow">Pilot record</span><h3>'+esc(p.recruitment?'No ship assigned':ship().name)+'</h3><p>'+esc(progressionSummary())+'<br>'+p.kills+' confirmed kills · '+p.contracts+' contracts<br>'+p.visited.length+' systems visited · '+p.chapter+' story chapters complete</p></div><div class="card"><span class="eyebrow">Active assignment</span><h3>'+esc(p.recruitment?'After Haven Seven':d?.title||'Independent flight')+'</h3><p>'+esc(p.recruitment?controlText(hearthBrief()):d?assignmentText():controlText(independentBrief())||'Local dispatch desks issue work throughout Sirius.')+'</p></div><div class="card"><span class="eyebrow">Reputation</span><p>'+esc(aff.length?bands.join(' · '):'No factions encountered.')+'</p></div></div>'+valeRoundCard('log')+hearthLogEntry()+wardLogEntry()+homewardLogEntry()+cinderLog()+kestrelLog()+postcardLog()+ashbyLogEntry()+fennLog()+bellowsLog()+supperLog()+liftLog()+rellStatementLog()+patrolClockLog()+eyeletLog()+railOrderLog()+wardReport()+paleWatchLog()+clippingArchive()+folioLog()+kesselLog()+vigilRescueLog()+wardOrderLog()+ridgePassLog()+juniperLeafLog()+hearthReunionLog()+breakfastLog()+lampLog()+orderLog()+searchLog()+secondCopyLog()+reputationBody()+artifactArchive()+'<div class="section"><h2>Flight history</h2>'+p.log.map(l=>'<div class="equiprow">'+esc(withoutKeys(l))+'</div>').join('')+'</div>',button('Export pilot','export','smallBtn'))}
function mapPage(){chartPanel()}
function drawChart(){paintChart()}
function spireLossPage(s){
 if(!s)return false;
 const entry=s.silverCheckpoint||s.cedarEscapeCheckpoint||s.heartwaterCheckpoint||s.serpentCheckpoint;
 if(!entry)return false;
 const place=s.silverCheckpoint?'Silver Spire ore lift':s.cedarEscapeCheckpoint?'gallery escape':
  s.heartwaterCheckpoint?(entry.mission.expeditionState.phase==='watch'?'yard roll call':'old freight hole'):'Slate Landing launch';
 const regroup=s.silverCheckpoint&&s.leg==='archAttack'&&s.galleryRecord?.pilot;
 const card=(pilot,title,action,primary)=>'<article class="leftcard"><h2>'+title+'</h2>'+
  conditionMeter('Hull',pilot.hull,maxHull())+conditionMeter('Shield',pilot.shield,maxShield())+
  '<p>Nanobots '+pilot.bots+' · Shield batteries '+pilot.bats+'</p>'+
  button('Retry from '+title,action,primary?'act primary':'act')+'</article>';
 page='loss';
 shell('Flight recorder','Ship lost · restore a flight recording',
  '<p>Retry restores your ship, cargo, credits and wing to the saved point at no charge.</p>'+
  (regroup?card(regroup,'Cedar Spire formation','retrygallery',true):'')+card(entry,place,'respawn',!regroup));
 return true;
}
function deathPage(){
 if(spireLossPage(p.mission?.expeditionState))return;
 if(p.mission?.passage?.depotLoss&&passageWatch()){depotRecorderPage(p.mission.passage.depotLoss);return}
 const deck=lairDeckRecord();
 if(deck)return lairRecoveryPage(deck);
 if(p.mission?.expeditionState?.innerCheckpoint){page='loss';shell('Inner city flight recorder','Ship lost inside the sphere',sphereRetryOptions(p.mission.expeditionState));return}if(p.mission?.expeditionState?.outerCheckpoint){page='loss';shell('Sphere flight recorder','Ship lost at the outer wall',sphereRetryOptions(p.mission.expeditionState));return}if(p.mission?.expeditionState?.sortieCheckpoint){page='loss';shell('Night Ferry flight recorder','Ship lost on the gate sortie',button('Retry from the carrier','respawn','act primary')+sphereDeckOption());return}if(p.mission?.expeditionState?.liftCheckpoint){page='loss';shell('Juniper flight recorder','Ship lost on the evacuation flight',button(p.mission.expeditionState.liftRun.arrival?'Retry the carrier approach':'Retry from the launch ring','respawn','act primary'));return}if(p.mission?.expeditionState?.ridgeCheckpoint){page='loss';shell('Juniper flight recorder','Ship lost on the orbital line',button('Retry from the launch ring','respawn','act primary'));return}if(p.mission?.expeditionState?.colonyCheckpoint){page='loss';shell('Juniper flight recorder','Ship lost during the return to Juniper Beacon',button('Retry from the folding passage','respawn','act primary'));return}if(p.mission?.expeditionState?.coreCheckpoint){page='loss';shell('Core flight recorder','Ship lost on the recovery flight',button('Retry from the inner airlock','respawn','act primary'));return}if(p.mission?.expeditionState?.homeCheckpoint){
 const failure=p.mission.expeditionState.prisonReturn?.recallFailed;
 page='loss';shell('Meridian flight recorder',frostlineRecallFailure[failure]||'Ship lost on the return from Frostline',button('Retry from the receiving gate','respawn','act primary'));return
 }if(p.mission?.expeditionState?.prisonCheckpoint){
 const failure=p.mission.expeditionState.prisonEscape?.recallFailed;
 page='loss';shell('Prison flight recorder',frostlineRecallFailure[failure]||'Ship lost during the prison escape',p.mission.expeditionState.prisonGateCheckpoint?
  button('Retry from the Frostline gate','respawn','act primary')+button('Retry the whole prison escape','retryprison'):
  button('Retry the prison escape','respawn','act primary'));return
 }if(p.mission?.expeditionState?.frostlineCheckpoint){
 const s=p.mission.expeditionState,reason=s.prisonArrival?.recallFailed||s.vigilArray?.recallFailed;
 const title=s.prisonArrival?'Ship lost on the prison approach':'Ship lost on the approach to the restricted gate';
 const retry=s.frostlineCheckpoint.system==='Alaska'?'Retry the prison approach':'Retry from the cruiser rendezvous';
 page='loss';shell('Frostline flight recorder',frostlineRecallFailure[reason]||title,button(retry,'respawn','act primary'));return
 }if(p.mission?.expeditionState?.tidalCheckpoint){
 page='loss';shell('Tidehaven flight recorder',p.mission.expeditionState.tidalFlight.failed?'Lost contact with Otto outside the passage':'Lost at the Tidehaven crossing',button('Retry the crossing','respawn','act primary'));return
 }if(p.mission?.expeditionState?.forgeCheckpoint){
 page='loss';shell('Press flight recorder',({cover:'Otto disappeared into the minefield',late:'The border passage closed'})[p.mission.expeditionState.forgeSortie.failed]||'Ship lost in the shipyard perimeter',button('Retry the strike flight','respawn','act primary'));return
 }if(p.mission?.expeditionState?.amberCheckpoint){
 const abandoned=p.mission.expeditionState.amberDefense.failed;page='loss';shell('Amber Rest flight recorder',abandoned?'Otto lost fighter cover':'Ship lost on the Amber Rest sortie',button('Retry from Juniper Rest','respawn','act primary'));return
 }if(p.mission?.expeditionState?.inspectionCheckpoint){
 const water=p.mission.expeditionState.forgeConvoy;
 if(water){page='loss';shell('Tin Kettle flight recorder',water.failed?'Tin Kettle was lost in Forge Vale':'Ship lost during the waterworks run',button('Retry at the inbound gate','respawn','act primary'));return}
 page='loss';shell('Tin Kettle flight recorder',p.mission.expeditionState.eisenmarkInspection?.failed?'Tin Kettle was lost before the convoy cleared the gate':'Ship lost on the freight inspection run',button('Retry from the receiving ring','respawn','act primary'));return
 }if(p.mission?.expeditionState?.eisenmarkCheckpoint){
 const missed=p.mission.expeditionState.eisenmarkApproach?.failed;
 page='loss';shell('Eisenmark approach recorder',missed?'The Vahls’ receiving window closed':'Ship lost on the capital approach',button('Retry from the Eisenmark passage','respawn','act primary'));return
 }if(p.mission?.expeditionState?.veilBattleCheckpoint){
 const reason=p.mission.expeditionState.veilFleet?.failed;
 page='loss';shell('Veil-13 flight recorder',reason==='closed'?'The Directorate closed the Eisenmark passage':reason==='separated'?'Hasumi was lost beyond fighter cover':'Ship lost in the gas field',button('Retry from the Veil crossing','respawn','act primary'));return
 }if(p.mission?.expeditionState?.veilCheckpoint){
 const missed=p.mission.expeditionState.veilDeparture?.failed;
 page='loss';shell('Brass Spire flight recorder',missed?'The Directorate picket has closed the passage':'Ship lost on the Veil approach',button('Retry from the Brass Spire launch','respawn','act primary'));return
 }if(p.mission?.bellFlight?.returnEntry&&(bellLeg()==='inbound'||bellLandingFlight())){
 page='loss';shell('Greyhaven approach',p.mission.bellFlight.transportLost?'The Long Measure was lost':'Ship lost on the convoy approach',button('Retry from the Greyhaven passage','respawn','act primary'));return
 }if(p.mission?.bellFlight?.windowEntry){
 const s=p.mission.bellFlight,reason=s.missedWindow?'The Greyhaven passage closed':s.windowLost?'The Long Measure was lost':'Ship lost at the Greyhaven passage';
 page='loss';shell('Long Measure flight recorder',reason,button('Retry from the cleared jump hole','respawn','act primary'));return
 }if(bellLeg()==='station'&&p.mission.bellFlight?.recorder){
 page='loss';shell('Bellwether flight recorder',p.mission.bellFlight.mineLost?'Bellwether’s pressure doors were lost':'Ship lost defending Bellwether',button('Retry from the mine’s first hail','respawn','act primary'));return
 }if(wagerIsRunning()&&wagerState().closed){
 page='loss';shell('Wager flight recorder','Hollis keeps Quill’s berth private',button('Retry from the Wager flight deck','respawn','act primary'));return
 }if(wagerIsRunning()&&wagerState().payout){
 page='loss';shell('Wager flight recorder',wagerState().payout.failed?'Missed the rendezvous with Hollis':'Ship lost on the return flight',button('Resume at the finish line','respawn','act primary'));return
 }if(p.mission?.expeditionState?.margravineCheckpoint){
 page='loss';shell('Flight recorder','Ship lost at the Greyhaven passage',button('Retry from the Margravine approach','respawn','act primary'));return
 }if(p.mission?.expeditionState?.wickCheckpoint){
 page='loss';shell('Flight recorder','Ship lost at Wick Sound',button('Retry from the Wick Sound launch','respawn','act primary'));return
 }if(p.mission?.expeditionState?.digCheckpoint){
 const departure=p.mission.expeditionState.escapeCollar;
 page='loss';shell('Flight recorder',departure?'Ship lost during the evacuation':'Ship lost on the Golden Anchor approach',button(departure?'Retry from the Golden Anchor launch':'Retry from Glass Anchor','respawn','act primary'));return
 }if(outlawStage()==='raid'&&p.mission.outlaw?.raid){page='loss';shell('Flight recorder',flight.iceFailure||'Ship lost at Lantern Anchor',button('Retry from Lantern Anchor','respawn','act primary'));return}if(outlawStage()==='hunters'&&p.mission.outlaw?.ice?.checkpoint){
 page='loss';shell('Flight recorder',flight.iceFailure||'Ship lost in the ice field',button('Retry from the survey gate','respawn','act primary'));return
 }if(outlawStage()==='siege'&&p.mission.outlaw?.collector?.checkpoint){
 page='loss';shell('Flight recorder',flight.collectorLost?'Lost contact with the Beckford flight':'Ship lost at Beckford',button('Retry from the lower collar','respawn','act primary'));return
 }if(step()?.escapeFlight&&p.mission.escapeFlight?.academyCheckpoint){
 page='loss';
 const restart=canRetryHearthLaunch()?'<p>Low on repairs? Return to Hearth with your launch supplies and fly the blockade and rescue again.</p>'+
  button('Retry from Hearth launch','retryhearth','act'):'';
 shell('Flight recorder',flight.leftAcademy?'Lost contact with the escape flight':'Ship lost in the academy corridor',
  button('Retry from the last ring','respawn','act primary')+restart);return
 }if(cordonCheckpoint()){
 page='loss';shell('Flight recorder',flight.leftCordon?'Kade lost your wing':'Ship lost at the blockade',button('Retry the orbital escape','respawn','act primary'));return
 }if(surveyedPursuit()&&p.mission.recoveryCheckpoint){page='loss';shell('Flight recorder','Ship lost',button('Retry interception','retryashbypod','act primary'));return}page='loss';shell('Emergency beacon','Escape pod recovered','<article class="leftcard"><h2>Search and rescue has your signal.</h2><p>Return to this system with your ship repaired. Your active assignment resumes at its current objective.</p>'+button('Recover ship · 250 cr','respawn','act primary')+'</article>')}
function exportPilot(){save();let u=URL.createObjectURL(new Blob([JSON.stringify({format:'rook-meridian-pilot-3',pilot:p},null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=u;a.download='Rook-Meridian-'+p.slot+'-pilot.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
function restorePilot(){const input=document.createElement('input');input.type='file';input.accept='application/json,.json';input.onchange=async()=>{try{const file=input.files[0];if(!file||file.size>1000000)throw Error('Choose a Sirius pilot backup.');let v=JSON.parse(await file.text()),s=v.pilot;if(!['sirius-pilot-3','rook-meridian-pilot-3'].includes(v.format)||!['classic','register','free'].includes(s?.slot)||!systemByName(s.system)||!U.ships[s.ship]||!U.guns[s.gun]||!Number.isFinite(s.credits)||s.credits<0||!s.up||!Array.isArray(s.visited)||!Array.isArray(s.log)||!s.cargo||!s.gunOwned?.every(i=>U.guns[i])||!(s.chapter>=0&&s.chapter<=13))throw Error('This backup is not a recognized pilot record.');if(readStore(slotKey(s.slot),null)&&!confirm('Replace your '+s.slot+' pilot with this backup?'))return;localStorage.setItem(slotKey(s.slot),JSON.stringify(s));p=null;showHome();notify('Pilot restored. Choose the matching campaign to continue.')}catch(e){notify(e.message||'Unable to read pilot file.')}};input.click()}
function doAction(action){if(!action)return;
 if(action==='bindings'){openPage('bindings');return}
 if(page==='bindings'&&action==='defaultkeys'){delete prefs.flightKeys;cfg();bindingsPage();return}
 if(page==='bindings'&&action.startsWith('bind:')){
  const code=action.slice(5);
  if(!Object.hasOwn(pilotBindings,code))return;
  for(const btn of ui.querySelectorAll('[data-action^="bind:"]')){
   if(btn.dataset.action===action){btn.dataset.awaitKey=code;btn.querySelector('kbd').textContent='Press key'}
   else if(btn.dataset.awaitKey){btn.querySelector('kbd').textContent=pilotKey(btn.dataset.awaitKey);delete btn.dataset.awaitKey}
  }
  return;
 }
 AudioDeck.unlock();let sep=action.indexOf(':'),a=sep<0?action:action.slice(0,sep),k=sep<0?'':action.slice(sep+1);
 if(a==='retryhearth'){if(canRetryHearthLaunch())retryCordon();return}
 if(a==='valeround'){valeRoundAction(k);return}
 if(a==='checkgun'||a==='hangargun'){inspectOutboundGun(+k,a==='hangargun');return}
 if(a==='spheredeck'){restartSphereSortie();return}
 if(a==='registerrefit'){registerRefitAction(k);return}
 if(a==='storyrefit'){storyRefitAction(k);return}
 if(a==='refitlater'){dismissRefit();return}
 if(a==='tradehelm'){
  const offer=tradeHelmGuide();
  if(offer?.control?.action!==action)return;
  if(offer.dest.destination)showClassDestination(offer.dest);
  else plotLocalCourse(offer.dest,true);
  return;
 }
 if(a==='tradebid'){tradeBidAction(k);return}
 if(a==='depotretry'){retryDepot(k);return}
 if(a==='depotpeak'&&mode==='dead'&&p.mission?.passage?.depotLoss){
  const bar=$('#depotTimebar');bar.value=bar.dataset.peak;bar.oninput();bar.focus();return;
 }
 if(a==='aproninspect'){if(k==='back')closeApronInspection();else if(k==='prev'||k==='next')changeApronPart(k==='next'?1:-1);else openApronInspection();return}
 if(a==='apron'){toggleApronView();return}
 if(mode==='station'&&flight.portRequest?.kind==='launch'){
  clearPortRequest();if(a==='launch'){notify('Launch request canceled');return;}
 }
 if(mode==='approach'&&a!=='skipapproach'&&a!=='deckpage')return;
 if(a==='police'){respondPoliceOrder(k);return}
 if(a==='resumeflightview'){leaveFlightBroadcast();return}
 if(a==='taskselect'||a==='taskwing'){markTaskContact(Number(k),a==='taskwing');return}
 if(a==='sync'){tunePatrolClock(k);return}
 if(a==='rell'){rellLinkAction(k);return}
 if(a==='weigh'){weighHouseAction(k);return}
 if(a==='brass'){willowChangeAction(k);return}
 if(a==='kestrel'){kestrelAction(k);return}
 if(a==='cinder'){cinderAction(k);return}
 if(a==='visitberth'){
  const leg=independentBerthGuide();
  if(leg?.control.action===action)plotLocalCourse(leg.port,true);
  return;
 }
 if(a==='dispatchlead'||a==='dispatchbroker'){dispatchLead(action);return}
 if(a==='sectorleg'){
  const leg=sectorLegGuide();
  if(leg?.control?.action!==action)return;
  if(leg.direct)maneuver('dock',leg.goal);
  else plotLocalCourse(leg.goal,true);
  return;
 }
 if(a==='copycourse'){plotSecondCopy();return}
 if(a==='copyhelm'){
  const guide=secondCopyGuide(),control=guide?.control;
  if(control?.action!==action)return;
  if(control.key==='route')plotLocalCourse(guide.goal,true);
  else keyFlight(control.key,{});
  return;
 }
 if(a==='swim'){swimAction(k);return}
 if(a==='glass'){orderAction(k);return}
 if(a==='lamplog'){lampAction(k);return}
 if(a==='breakfast'){breakfastAction(k);return}
 if(a==='coat'){coatAction(k);return}
 if(a==='blackout'){blackoutAction(k);return}
 if(a==='winter'){winterAction(k);return}
 if(a==='glider'){schoolBenchAction(k);return}
 if(a==='classplate'){nightClassAction(k);return}
 if(a==='bicycle'){bicycleAction(k);return}
 if(a==='chair'){chairAction(k);return}
 if(a==='quay'){quayAction(k);return}
 if(a==='paper'){seventhAction(k);return}
 if(a==='cylinder'){cylinderAction(k);return}
 if(a==='sorn'){knockAction(k);return}
 if(a==='anchorwatch'){anchorWatchAction(k);return}
 if(a==='lift'){liftAction(k);return}
 if(a==='relief'){couplingAction(k);return}
 if(a==='box27'){letterAction(k);return}
 if(a==='longhand'){longhandAction(k);return}
 if(a==='tern'){ternAction(k);return}
 if(a==='register'){registerAction(k);return}
 if(a==='driftscan'){scanDriftWorker(+k);return}
 if(a==='clock'){clockAction(k);return}
 if(a==='pump'){pumpAction(k);return}
 if(a==='escorthelm'){greyhavenEscortHelm(k);return}
 if(a==='serpenthelm'){serpentHelm(k);return}
 if(a==='ashbyhelm'){
  const control=ashbyHelmControl();
  if(control?.action===action)keyFlight(control.key,{shiftKey:control.key==='KeyB'});
  return;
 }
 if(a==='valeservice'||a==='valeservicechart'){
  const offer=valeServiceOffer();
  if(mode==='flight'&&offer?.action===action)maneuver('dock',offer.berth);
  if(mode==='menu'&&offer?.chart===action)showClassDestination(offer.berth);
  return;
 }
 if(a==='carbonplay'){
  if(p?.slot==='register'&&p.chapter>=6&&page==='log')sound('carbonPlate');
  return;
 }
 if(a==='valehelm'){
  const control=valeHelmControl();
  if(control?.action!==action)return;
  if(control.key==='route')plotLocalCourse(obj(),true);
  else if(control.key==='radio')startMission('story',p.chapter);
  else if(control.key==='port')focusId=control.id;
  else keyFlight(control.key,{});
  return;
 }
 if(a==='passagehelm'){
  const control=passageHelmControl();
  if(control?.action!==action)return;
  if(control.key==='select')focusId=control.id;
  else keyFlight(control.key,{});
  return;
 }
 if(a==='copperhelm'){
  const control=copperHelmControl();
  if(control?.action!==action)return;
  if(control.key==='course')plotLocalCourse(obj());
  else keyFlight(control.key,{});
  return;
 }
 if(a==='kadereturn'){
  if(kadeReturnControl()?.action===action)plotLocalCourse(obj(),true);
  return;
 }
 if(a==='wrecklead'){plotWreckLead(decodeURIComponent(k));return}
 if(a==='wreckhelm'){wreckLeadHelm(action);return}
 if(a==='boardescorthelm'){boardEscortHelm(action);return}
 if(a==='courierhelm'){
  const control=courierHelmControl();
  if(control?.action!==action)return;
  if(control.key==='course')plotLocalCourse(obj());
  else if(control.key==='nav')setConsolePage('Nav');
  else keyFlight(control.key,{shiftKey:control.key==='KeyB'});
  return;
 }
 if(a==='wayfarerhelm'){
  const control=wayfarerHelmControl();
  if(control?.action!==action)return;
  if(control.key!=='manual')focusId=control.id;
  pilotCommand(control.key);
  return;
 }
 if(a==='escapehelm'){
  const control=escapeHelmControl();
  if(control?.action!==action)return;
  if(control.key==='locate')locateLifeboat();
  else if(control.key==='tow')collect(true);
  else{focusId=control.id;pilotCommand(control.key)}
  return;
 }
 if(a==='postdock'){
  const control=birthdayHelm();
  if(control?.action===action){focusId=control.id;pilotCommand('dock')}
  return;
 }
 if(a==='postroute'||a==='university'||a==='departurehelm'){
  const control=a==='postroute'?birthdayDiversion():a==='university'?universityControl():departureHelmControl();
  if(control?.action!==action)return;
  if(a==='postroute')setConsolePage('close');
  plotLocalCourse(getE(control.id),true);
  return;
 }
 if(a==='patrolhelm'){
  const control=patrolHelmControl();
  if(control?.action!==action)return;
  if(control.key==='course')consoleCommand('intercept');
  else if(control.key==='select')focusId=control.id;
  else if(control.key==='goto')pilotCommand('goto');
  else if(control.key==='exposed')selectSpireGun(target());
  else if(control.key==='battery'){
   if(scanShip(target()))flight.showSchematic=true;
  }else scanShip(target());
  return;
 }
 if(a==='wagercoursehelm'){
  const leg=wagerCourseControl();
  if(leg?.action===action)keyFlight(leg.key,{});
  return;
 }
 if(a==='shiftberth'){
  if(nightShiftApproach()?.control?.action===action)keyFlight('F3',{});
  return;
 }
 if(a==='strikehelm'||a==='recoveryhelm'||a==='custodyhelm'||a==='trialhelm'||a==='warranthelm'){
  const guide=a==='strikehelm'?strikeGuide():a==='warranthelm'?warrantGuide():a==='trialhelm'?trialGuide():a==='custodyhelm'?custodyGuide():recoveryGuide();
  const control=guide?.control;
  if(control?.action!==action)return;
  if(control.key==='course')consoleCommand('intercept');
  else if(control.key==='route')plotLocalCourse(obj());
  else keyFlight(control.key,{shiftKey:control.key==='KeyB'});
  return;
 }
 if(a==='surveyhelm'){
  const control=surveyHelmControl();
  if(control?.action!==action)return;
  if(control.key==='Receiver')setConsolePage('Receiver');
  else keyFlight(control.key,{shiftKey:control.key==='KeyB'});
  return;
 }
 if(a==='spherehelm'){
  const control=sphereHelmControl();
  if(control?.action!==action)return;
  if(control.key==='wing')focusId=expeditionShip('kade').id;
  if(control.key==='manual'||control.key==='wing')pilotCommand(control.key);
  else keyFlight(control.key,{});
  return;
 }
 if(a==='evachelm'){if(evacuationHelmControl()?.action===action)keyFlight(k.split('/')[0],{});return}
 if(a==='lairhelm'){
  const key=k.split('/')[0];
  if(lairHelmControl()?.action===action)keyFlight(key,{shiftKey:key==='KeyB'});
  return;
 }
 if(a==='rescuehelm'){if(rescueHelmControl()?.action===action)keyFlight(k.split('/')[0],{});return}
 if(a==='kesselhelm'){if(kesselHelmControl()?.action===action)keyFlight(k.split('/')[0],{});return}
 if(a==='pressdivert'){
  const offer=pressDiversion();
  if(offer?.action===action)maneuver('goto',offer.pod);
  return;
 }
 if(a==='archhelm'){if(archHelmControl()?.action===action)keyFlight(k.split('/')[0],{});return}
 if(a==='spirehelm'){spireHelm(k);return}
 if(a==='slatehelm'){slateHelm(k);return}
 if(a==='krellhelm'){krellHelm(k);return}
 if(a==='convoyhelm'){bellConvoyHelm(k);return}
 if(a==='minehelm'){bellMineHelm(k);return}
 if(a==='wagerhelm'){wagerHelm(k);return}
 if(a==='wardhelm'){wardHelm(k);return}
 if(a==='quillhelm'){quillHelm(k);return}
 if(a==='pumphelm'){pumpHelm(k);return}
 if(a==='chalk'){chalkAction(k);return}
 if(a==='mill'){if(k==='receipt')collectMillFee();else millOrder(k);return}
 if(a==='campus'){campusChoice(k);return}
 if(a==='shiftscan'||a==='campusscan'||a==='berylscan'||a==='hollowscan'){scanWorksFreight(+k);return}
 if(a==='bread'){breadAction(k);return}
 if(a==='supper'){supperAction(k);return}
 if(a==='bellows'){bellowsAction(k);return}
 if(a==='mailcheck'){platformAction(k);return}
 if(a==='anchorbell'){anchorBellAction(k);return}
 if(a==='copydesk'){secondCopyAction(k);return}
 if(a==='larch'){larchAction(k);return}
 if(a==='palecopy'){keepPaleCopy(k);return}
 if(a==='freightdesk'){passageDeskAction(k);return}
 if(a==='captain'){captainAction(k);return}
 if(a==='eyelet'){openEyeletReply(k);return}
 if(a==='yardVisit'&&k==='next'){advanceYardVisit();return}
 if(a==='tilthelm'){toggleMotionHelm();return}
 if(a==='tiltdrag'){dragToSteer();return}
 if(a==='tiltcenter'){centerMotionHelm();notify('Hold the phone at your neutral flight angle');return}
 if(a==='wardTransfer'){traceWardTransfer();return}
 if(a==='wardroll'){wardRollAction(k);return}
 if(a==='yardbell'){yardBellAction(k);return}
 if(a==='ivory'){ivoryAction(k);return}
 if(a==='laundry'){laundryAction(k);return}
 if(a==='wardfollow'){followWardSignal();return}
 if(page==='log'&&a==='silverroll'&&silverRollRows(p.notebook?.[ondaBookKey]).length){
  notebookGroup='station';notebookChoice=ondaBookKey;openPage('notebook');
  const roll=ui.querySelector('.silver-roll');
  if(roll){
   roll.open=true;
   const note=roll.querySelector('.lift-reply')||roll.querySelector('summary');
   note.focus({preventScroll:true});note.scrollIntoView({block:'center'});
  }
  return;
 }
 if(page==='recorder'){
  if(a==='commnew'||a==='commold'){recorderOffset+=a==='commnew'?-12:12;recorderPage();return}
  if(a==='playcomm'){const line=recorderEntry(Number(k));if(line)AudioDeck.speak(line[1],line[0]);return}
 }
 if(a==='ticket'){ticketAction(k);return}
 if(a==='watchcard'){watchCardAction(k);return}
 if(a==='lastcar'){lastCarAction(k);return}
 if(a==='flyleaf'){greyfinBookAction(k);return}
 if(page==='notebook'){
  if(a==='pumpplay'){playPumpArchive();return}
  if(a==='hollispin'){markHollisFix(Number(k));return}
  if(a==='shiprecord'||a==='recoveryentry'){
   const entry=p.notebook[notebookChoice];
   const link=a==='shiprecord'?relatedShipEntry(entry):recoveryLinks(entry).find(row=>encodeURIComponent(row.key)===k);
   if(!link||!validNotebookEntry(p.notebook[link.key]))return;
   notebookChoice=link.key;notebookGroup=p.notebook[link.key].type;
   notebookPage();
   $('.notebook-layout .catalogItem.active')?.scrollIntoView?.({block:'nearest'});
   $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});
   setFocusAction('booklist');
   return;
  }
  if(a==='bookgroup'){notebookGroup=k;notebookPage();return}
  if(a==='booklist'){
   const row=$('.notebook-layout .catalogItem.active');
   row?.focus?.({preventScroll:true});row?.scrollIntoView?.({block:'center'});return;
  }
  if(a==='bookentry'&&notebookRows[+k]){
   const y=$('.catalogList').scrollTop;
   notebookChoice=notebookRows[+k][0];notebookPage();$('.catalogList').scrollTop=y;
   if(innerWidth<=760||$('.notebook-layout .notebook-return')?.offsetWidth){
    setFocusAction('booklist',true);
    $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});
   }else setFocusAction(action);
   return;
  }
  if(a==='orbit'){if(k==='spin'){setModelSpin(!counter.spin)}else if(k==='left'||k==='right'){setModelSpin(false);counter.heading+=k==='left'?-.32:.32}else counter.zoom=clamp(counter.zoom*(k==='in'?1.17:.855),.65,1.85);return}
 }
 if(a==='borderreceipt'){fileBorderInspection();return}
 if(a==='payledger'){wageInspection();return}
 if(a==='arrestreceipt'){signArrestReceipt(k);return}
 if(a==='warrantreceipt'){fileWarrantDrum();return}
 if(a==='trialreceipt'){fileTrialReceipt();return}
 if(a==='hollisheat'){enterOpenHeat(k);return}
 if(a==='strikereceipt'){strikeReceipt();return}
 if(a==='courierdesk'){courierDeskAction(k);return}
 if(a==='courierseal'){transmitCourierSeal();return}
 if(a==='recoveryhandoff'){freightHandoff(k);return}
 if(a==='birthday'){birthdayAction(k);return}
 if(a==='postreply'){postBirthdayReply();return}
 if(a==='surveyhandoff'){surveyHandoff(k);return}
 if(a==='olt'){replayOltMessage(k);return}
 if(a==='reliefsearch'){searchAction(k);return}
 if(a==='patrolmail'){filePatrolMail(k);return}
 if(a==='tidemail'&&mode==='station'&&lastPortTab==='concourse'&&tideLetterWaiting()){
  p.tideBook.letter=tideLetter();log(p.tideBook.letter);stationPage('concourse');save();return;
 }
 if(a==='post'){postCommand(k);return}
 if(a==='postcard'){postcardAction(k);return}
 if(a==='surveyplot'){surveyPlot(k);return}
 if(a==='console'){setConsolePage(k);return}
 if(a==='sensorcmd'){
  if(mode==='flight'&&target()?.id===$('#sensortarget').contactId){if(k==='seal')transmitCourierSeal();else consoleCommand(k)}
  return;
 }
 if(quietBarAction(a,k))return;
 if(a==='hudpanel'){toggleFlightPanels(k);return}
 if(a==='flightcmd'){consoleCommand(k);return}
 if(a==='flighthold'){return}
 if(a==='decklamp'){pressCockpitLamp(k);return}
 if(a==='deckinstrument'){operateDeckInstrument(k);return}
 if(a==='deckpage'){deckPage(k);return}
 if(a==='archroute'){steerArchApproach();return}
 if(a==='carrierscan'){scanPassageCargo();return}
 if(a==='kesselVisit'&&k==='next'){advanceKesselVisit();return}
 if(a==='evac'){evacuationAction(k);return}
 if(a==='plasmaKit'&&mode==='station'&&lastPortTab==='concourse'&&p.port===ferryName&&inLairPocket()){inspectPlasmaKit();return}
 if(a==='lair'){lairAction(k);return}
 if(a==='president'){presidentialAction(k);return}
 if(mode==='station'&&(a==='greyfinCopy'&&greyfinMemory()||
   a==='downriverCopy'&&lastPortTab==='concourse'&&presidentialRoom()==='report'&&downriverBoatLog())){
  openPage('log');
  const copy=$(a==='downriverCopy'?'#vigil-evacuation':'#greyfin-letter');
  if(copy){copy.open=true;copy.querySelector?.('summary')?.focus?.({preventScroll:true});copy.scrollIntoView?.({block:'start'})}
  return;
 }
 if(a==='wardOrder'&&mode==='station'&&p.port===ferryName&&inLairPocket()&&p.wardOrder?.guarantee){
  openPage('log');
  const entry=$('#ward-order');
  if(entry){entry.open=true;entry.querySelector?.('summary')?.focus?.({preventScroll:true});entry.scrollIntoView?.({block:'start'})}
  return;
 }
 if(a==='nightList'){nightListAction(k);return}
 if(a==='ropereply'){playRopeReply();return}
 if(a==='cuprecord'){playMessCup(k);return}
 if(a==='schoolrecord'){playSchoolRecord(k);return}
 if(a==='greyfinPost'){answerGreyfinPost(k);return}
 if(a==='returnAmberKey'){returnAmberKey();return}
 if(a==='kessel'){kesselRoomAction(k);return}
 if(a==='arch'){archRoomAction(k);return}
 if(a==='yard'){yardRoomAction(k);return}
 if(a==='krell'){krellRoomAction(k);return}
 if(a==='bellmail'){sendBellMail(k);return}
 if(['exchangeless','exchangemore','exchangecancel','exchangecomplete'].includes(a)){hullExchangeAction(a,k);return}
 if(a==='bell'){bellRoomAction(k);return}
 if(a==='wager'){wagerRoomAction(k);return}
 if(a==='expedition'){expeditionRoomAction(k);return}
 if(a==='shiftchart'){showPumpPort();return}
 if(a==='pantry'){answerTobinBill(k);return}
 if(a==='refuge'){outlawRoomAction(k);return}
 if(a==='beckford'){beckfordAction(k);return}
 if(a==='departure'){departureAction(k);return}
 if(a==='borderlaunch'){if(mode==='station'&&lastPortTab==='borderBrief'&&borderBriefingAvailable())launch(true);return}
 if(a==='warning'){warningAction(k);return}
 if(a==='ashby'){ashbyAction(k);return}
 if(a==='hearth'){hearthAction(k);return}
 if(a==='wardreply'){answerWard(k);return}
 if(a==='buybaseinfo'){if(buyBaseInformation(k))stationPage(lastPortTab);return}
 if(a==='buyfix'){if(buyPassageTip(k))stationPage('bar');return}
 if(a==='thruster'){const [command,key]=k.split('/');if(servicePilotThruster(command,key))refreshStation();return}
 if(a==='baymenu'&&mode==='station'){
  const toggle=ui.querySelector('.bay-menu');
  if(!toggle)return;
  const open=toggle.getAttribute('aria-expanded')!=='true';
  toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'Back to repairs':'Station menu';
  return;
 }
 if(a==='shieldcase'){const [command,key]=k.split('/');if(shieldCaseOrder(command,key))refreshStation();return}
 if(a==='unmountshield'){unmountShield(k);refreshStation();return}
 if(a==='refitfactoryshield'){installShield(shieldFallback.id,false);refreshStation();return}
 if(a==='chartreceipt'){reviewBrokerChart(decodeURIComponent(k));return}
 if(a==='buychart'){buyChart(decodeURIComponent(k));stationPage('bar');return}if(a==='reconcile'){reconcileFaction(decodeURIComponent(k));stationPage(lastPortTab==='concourse'&&carrierBroker(p.port)?'concourse':'bar');return}if(a==='hardwaresection'&&Object.hasOwn(hardwareSections,k)){hardwareSection=k;hardwareInventory='dealer';inspectedHardware=null;stationPage('outfit');setFocusAction(action);return}if(a==='hardwarestock'&&['dealer','ammo','workshop','locker'].includes(k)){hardwareInventory=k;inspectedHardware=null;stationPage('outfit');setFocusAction(action);return}if(a==='inspecthardware'){inspectedHardware=k;refreshCounter();setFocusAction(action);return}if(a==='nullround'){nullRoundTrade(k==='sell');return}if(a==='sellhardware'){
  const [type,id]=k.split('/'),spec=Hardware[type]?.find(o=>o.id===id);
  if(type==='shield'){sellLooseShield(id);refreshStation();return}
  if(type==='thruster'){
   const live=fittedPilotThruster(),spare=pilotThrusterLocker().cases.find(c=>c.id===id&&c!==live);
   if(spare&&servicePilotThruster('sell',spare.key))refreshStation();
   return;
  }
  if(mode==='station'&&spec&&p.hardwareSpares?.[id]>0){p.hardwareSpares[id]--;p.credits+=Math.floor(spec.price*.6);save();refreshStation()}return
 }if(a==='ordnance'){const [type,id]=k.split('/');buyOrdnance(type,id);refreshStation();return}if(a==='hardware'){const [type,id]=k.split('/');fitHardware(type,id,hardwareInventory==='locker');refreshStation();return}if(a==='jettisongun'){jettisonEquipment(+k);cargoPage();return}if(a==='jettison'){
  const index=Number(k);if(!Number.isInteger(index)||!U.goods[index])return;
  const quantity=Number(document.getElementById('eject-quantity-'+index)?.value??1);
  jettison(index,quantity);cargoPage();return;
 }
 if(a==='freightbook'&&mode==='menu'&&page==='log'){
  const registration=p.asterWaybills?.[+k]?.registration;
  if(p.notebook?.[registration]?.waybills){
   notebookGroup='vessel';notebookChoice=registration;openPage('notebook');
   $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});
  }
  return;
 }
 if(a==='freightfix'&&mode==='menu'&&(page==='log'||page==='notebook')){
  const entry=page==='notebook'&&p.notebook?.[notebookChoice];
  if(page==='notebook'&&!entry?.waybills)return;
  const fix=asterFreightFixes(entry?.name).get(+k);
  if(fix)showClassDestination(fix.dest);
  return;
 }
 if(a==='manifestlot'&&mode==='station'&&U.goods[+k]&&buybackLot(U.goods[+k])?.carrier){
  counter.stock='dealer';counter.selected.goods=+k;counter.qty=1;stationPage('market');return;
 }
 if(navigationAction(a,k))return;if(['stock','pickware','lot','orbit','fit','unfit','sellware','transact'].includes(a)&&mode==='station'){checkout(a,k);return}
 if(weaponBankAction(a,k))return;
 if(a==='restart'){restartPilotPage(k);return}
 if(a==='confirmrestart'){restartPilot(k);return}
 if(a==='quicksave'&&page==='pause'){createNamedPilotSave();return}
 if(a==='savepilot'){if(page==='saves'&&createNamedPilotSave($('#saveName')?.value))pilotSavesPage();return}
 if(a==='loadpilot'){loadNamedPilotSave(k);return}if(a==='deletepilot'){deleteNamedPilotSave(k);pilotSavesPage();return}
 if(a==='tractortarget'){collect(true);return}
 if(a==='maytow'&&mode==='flight'&&!warp&&!transit&&!flight.sequence){
  const s=p.mission?.expeditionState;
  if(littleMayRequest(s)){
   if(dist(tractorOrigin(),expeditionShip('boat2').pos)>tractorReach)towLittleMay(s,true);
   else collect();
  }
  return;
 }
 if(a==='resumecourse'||a==='dropcourse'){releasedCourseAction(a==='resumecourse');return}
 if(a==='skipapproach'){finishApproach();return}if(a.startsWith('hud')&&pilotControls.some(([id])=>id===a.slice(3))){pilotCommand(a.slice(3));return}
 if(a==='slot'){
  stack.length=0;startPilot(k);
  // A busy apron can take longer to build than a traffic step. Start its
  // clock once the saved scene is ready, with the crew still on the rail.
  if(mode==='station'&&dockVista&&globalThis.performance?.now)lastRender=performance.now();
  return;
 }
 if(a==='about'||a==='references'){referencePage();return}if(['saves','cargo','campaigns','manual','options','map','contacts','log','addresses','notebook','recorder','pause','references','about'].includes(a)){openPage(a);return}
 if(a==='voicehome'){prefs.voice=!prefs.voice;cfg();showHome();if(prefs.voice)AudioDeck.speak('Voice channel ready.','Ship computer');return}if(a==='testvoice'){if(!prefs.voice){prefs.voice=true;cfg();optionsPage()}const sample=Object.keys(VoiceBank.clips).find(key=>key.startsWith('Ward\n'))||Object.keys(VoiceBank.clips)[0];if(sample){const split=sample.indexOf('\n');AudioDeck.speak(sample.slice(split+1),sample.slice(0,split))}else notify('No recorded dialogue available.');return}if(a==='full'){fullscreen();return}if(a==='back'){back();return}if(a==='home'){save();p=null;showHome();return}if(a==='musichome'){prefs.music=!prefs.music;cfg();showHome();return}if(a==='option'){changeOption(k);return}
 if(a==='next'||a==='skip'){advanceScene(a==='skip');return}if(a==='service'){armTab='upgrades';stationPage('outfit');if(!p.bats||!p.bots)ui.querySelector?.('#flight-reserves')?.scrollIntoView?.({block:'center'});return}if(a==='dock'){if(p.lairVisit==='visit'&&k!=='wardVisit'){delete p.lairVisit;AudioDeck.stopVoice()}if(lastPortTab!==k){counter.stock='dealer';counter.qty=1}stationPage(k);return}if(a==='launch'){launch();return}if(a==='export'){exportPilot();return}if(a==='restore'){restorePilot();return}
 if(a==='silverhull'){inspectSilverHull();return}
 if(a==='retryslatedock'){retrySlateApproach();return}
 if(terminalDeskAction(a,k))return;
 if(a==='clearhold'){sellRecoveryLot(k);return}
 if(a==='elsbrief'){
  const i=jobs().findIndex(job=>job.noonCopies);
  if(i>=0)showCommissionBrief(i);
  return;
 }
 if(a==='commission'){showCommissionBrief(Number(k));return}
 if(a==='lairdeck'){restartLairRaid(true);return}
 if(a==='lairstanddown'){standDownPlasma();return}
 if(a==='retryashbypod'){retryAshbyRecovery();return}if(a==='retryprison'){retryExpeditionFlight('prisonCheckpoint');return}if(a==='retrysphere'){retrySphereProgress();return}if(a==='retrygallery'){retryGalleryFlight();return}if(a==='respawn'){respawn();return}if(a==='refreshjobs'){inspectedPosting=0;boardSeed++;if(p.dispatchRevision||p.arrivalStandings){p.dispatchRefresh=(p.dispatchRefresh||0)+1;save()}stationPage('dispatch');return}if(a==='job'){const offer=jobs()[+k];if(offer)startMission('job',0,offer);return}if(a==='abandon'){if(abandonContract())stationPage('dispatch');return}
 if(a==='charterstory'||a==='acceptstory'){const d=allStory()[p.chapter];if(!d||waitingForQuill()||waitingForHollis()||waitingForHasumi()||waitingForOnda())return;if(a==='charterstory'&&!d.steps[0]?.briefing&&!returningToOnda()){p.system=d.system;p.port=null;p.loc=null;if(!p.visited.includes(d.system))p.visited.push(d.system);spawnLocal()}
  startMission('story',p.chapter);
  if(mode==='station'&&lastPortTab==='dispatch'&&plottedInvitation(true)){
   // An explicit plot supersedes a previously selected local launch target.
   if(p.launchTarget){delete p.launchTarget;save()}
   // The refreshed dispatch names the destination. Keep the tabs clear.
   clearTimeout(notify.timer);$('#toast').classList.remove('show');
   stationPage('dispatch');
  }
  return}
 if(a==='transfer'){if(canCharterToMission())arrive(p.mission.system);return}


 if(mode==='station'&&armTab==='ammo'&&lastPortTab==='outfit'){
  if(a==='ammopick'||a==='ammoside'){if(a==='ammopick')ammoDesk.id=k;else ammoDesk.selling=k==='sell';ammoDesk.quantity=1;refreshCounter();setFocusAction(action);return}
  if(a==='ammotrade'){if(tradeRounds(ammoDesk.id,ammoDesk.quantity,ammoDesk.selling))sound('select');refreshCounter();setFocusAction(action);return}
 }
 if(a==='allrepairs'){if(settleRepairs('all',k))refreshStation();return}
 if(a==='replaceused'){replaceArrivalReserves(k);return}
 if(a==='onesupply'){buySingleRepairSupply(k);return}
 if(a==='lockerReview'&&mode==='station'&&p.port&&lastPortTab==='concourse'){
  counter.stock='hold';counter.qty=1;counter.selected.gun=p.gun;armTab='guns';stationPage('outfit');return;
 }
 if(a==='tier'){gunTier=+k;stationPage('outfit');setFocusAction(action);return}if(a==='armtab'){counter.stock='dealer';armTab=k;stationPage('outfit');setFocusAction(action);return}if(a==='sellsupply'){sellRepairSupply(k);return}if(['supply','upgrade'].includes(a)){equipAction(a,k);return}
 if(a==='fenn'){fennClaimAction(k);return}
 if(a==='readnews'||a==='clipnews'){portNewsAction(a,k);return}
 if(a==='rumor'||a==='round'){barRoundAction(a);return}
 if(a==='addressmap'||a==='addressview'||a==='addressplay'){addressBookAction(a,k);return}
 if(a==='veilreturn'){callVeilPilot(k);return}
 if(a==='presstow'){towPressPilot(k);return}
 if(a==='system'){const sc=$('.listbox')?.scrollTop||0;mapChoice=k;mapPage();$('.listbox').scrollTop=sc;setFocusAction(action);return}if(a==='route'){if(!chartedPath(p.system,mapChoice).length){notify('No charted route. Visit a survey broker or explore connected systems.');return}cancelMailCourses();routeEnd=mapChoice;let e=routeTarget();if(e)focusId=e.id;save();notify('Course plotted · '+routeEnd);back();return}if(a==='clearroute'){if(chart.level==='local')manualFlight();else{routeEnd=null;cancelMailCourses();}save();mapPage();return}
 if(a==='localcourse'||a==='lanedock'){
  const destination=getE(+k),dock=a==='lanedock';
  if(transit?.passagePhase)return queueArrivalOrder(destination,a);
  if(dock&&(page!=='map'||!canRouteToBerth(destination)))return;
  stack.length=0;enterFlight();plotLocalCourse(destination,dock);return
 }
 if(a==='liveband'&&flight.consolePage==='Returns'&&(k==='Formation'||receiverBands().includes(k))){flight.sensorBand=k;updateFlightConsole();return}
 if(a==='livereturn'&&mode==='flight'&&flight.consolePage==='Returns'){
  const e=getE(+k);if(sensorVisible(e)){focusId=e.id;updateTargetPanel();updateFlightConsole()}return;
 }
 if(a==='contactband'&&contactBands.includes(k)){contactBand=k;contactsPage();setFocusAction(action);return}
 if(a==='status'){openTargetStatus(k);return}
 if(a==='statusview'&&page==='targetstatus'&&['Oblique','Plan','Profile'].includes(k)){statusProjection=k;targetStatusPage();setFocusAction(action);return}
 if(a==='inspectship'&&mode==='flight'){showSchematic(k==='self'?flight:target());return}
 if(a==='inspectmount'&&mode==='flight'){
  const [id,key]=k.split(':'),e=target();
  if(e&&e.id===+id)showSchematic(e,null,key);
  return;
 }
 if(a==='hudschematic'&&mode==='flight'){flight.showSchematic=!flight.showSchematic;updateTargetPanel();const panel=$('#sensortarget').closest('.targetpanel');panel.scrollTop=0;const deck=panel.closest('.deck-scroll');if(deck)deck.scrollTop=0;return}
 if(a==='statuscycle'&&page==='targetstatus'&&(k==='prev'||k==='next')){
  if(cycleTargetFitting(k==='prev'?-1:1,getE(navChoice))){targetStatusPage();setFocusAction(action)}
  return;
 }
 if(a==='trackgun'){
  const [id,key]=k.split(':'),e=getE(+id);
  if(!e||!sensorVisible(e))return;
  const mount=schematicMounts(e).find(m=>m.key===key);
  if(!mount)return;
  if(mount.integrity===0){notify('Fitting lost · refresh scan');return}
  if(mode!=='flight'){stack.length=0;flight.consolePage=null;enterFlight(true,true)}selectTargetFitting(e,mount);return;
 }
 if(a==='repairlauncher'){if(repairLauncher(Number(k)))refreshStation();return}
 if(a==='repairgun'){const [index,copy]=k.split(':').map(Number);if(repairGun(index,copy))refreshStation();return}
 if(a==='contactscan'){const e=getE(+k);if(scanShip(e))sound('scan');if(page==='targetstatus')targetStatusPage();else contactsPage();return}
 if(a==='contact'){selectContact(k);return}
 if(a==='contactpull'){pullContact(k);return}
 if(a==='contactdock'||a==='contactwing'||a==='goto'||a==='lock'){
  if(transit?.passagePhase&&(a==='goto'||a==='contactdock'))return queueArrivalOrder(getE(+k),a);
  const e=getE(+k);if(!e||!(a==='goto'?chartContactVisible(e):sensorVisible(e))){notify('Contact is outside sensor range');return}
  stack.length=0;
  if(a==='contactdock'||a==='contactwing'){enterFlight();maneuver(a==='contactdock'?'dock':'formation',e);return}
  enterFlight(true,a==='lock');focusId=e.id;delete e.trackedGun;if(a==='goto')maneuver('goto',e);return;
 }
}
ui.addEventListener('click',e=>{
 const b=e.target.closest('button[data-action]');
 if(!b||b.disabled)return;
 if(!['next','skip','musichome'].includes(b.dataset.action)&&!b.classList.contains('swim-key'))sound('select');
 doAction(b.dataset.action);
});

ui.addEventListener('dblclick',event=>{
 const row=event.target.closest('.contact-returns [data-action]');
 if(row&&page==='contacts')openTargetStatus(row.dataset.action.slice('contact:'.length));
 if(mode==='flight'&&event.target.closest('.live-returns button'))setConsolePage('Target');
});
