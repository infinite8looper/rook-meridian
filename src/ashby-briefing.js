'use strict';

const ashbyRooms={
  bar:[
    ['Kade','Sit where you can see the door. Ward will be a minute. I went to see Lena this morning. She’s teaching the night nurse to play cribbage.'],
    ['Elias Rook','How much has the nurse lost?'],
    ['Kade','Two breakfasts. Rook, that depot you broke was storing artifacts for a man named Ashby. Somebody in uniform waves his freighters through. I need a pilot from outside the patrol to bring him in.'],
    ['Ward','Sorry I’m late. We had to get the customs key signed out in person. See this little nick in the case? Somebody tried to pry it open with a spoon.'],
    ['Kade','That key lets your scanner read bonded manifests. The tractor gets a rescue channel for live pods. Both settings are yours for this job.'],
    ['Elias Rook','If I bring him in, can I get past the other Concord gates? There’s a lot of freight I can’t bid on from here.'],
    ['Kade','Bring him to me alive and I’ll sign the rest. For now you get the Colorado crossing. And Rook, if he surrenders, take your finger off the trigger.']
  ],
  pad:[
    ['Silas Lonner','Don’t call my name. The ramp crew knows you. Just come down one more step.'],
    ['Elias Rook','Silas? I called the ward twice. They said you were sleeping. Where are your shoes?'],
    ['Silas Lonner','Under the bed. People look at the shoes before they pull the curtain. It bought me enough time to get down the service stairs.'],
    ['Elias Rook','Your wrist is bleeding. Give me the paper. I can hold that for you.'],
    ['Silas Lonner','It’s the shuttle manifest. They came round with a copy. No flowers, no relatives. One of them read the names and the other looked at our faces.']
  ],
  after:[
    ['Silas Lonner','The lift. That man was on my ward. Go back up the steps, Rook. Please.'],
    ['Elias Rook','Silas, wait. I can take you to somebody I know.'],
  ],
  witness:[
    ['Equipment clerk','Easy. Sit on the step a minute. I found you flat on your back. You’ve got a lump the size of a bearing.'],
    ['Elias Rook','There was a man here. A patient, in a gray coat. Did you see where he went?'],
    ['Equipment clerk','I saw a laundry cart go out and two men follow it. I didn’t see who got on. Here’s the paper you had in your hand.'],
    ['Elias Rook','It’s the boarding list from the rescue boat. There’s a mark by my name. They’re looking for the people who got off Haven.']
  ]
};
const ashbyQuestions={
  faces:{ask:'Which names did they recognize?',reply:'They stopped at the little girl who gave us her blanket. Her father took her to the washroom. I watched the men wait outside it.'},
  windows:{ask:'What did you see from the shuttle?',reply:'Three ships. I could see the stars right through the one that turned. When I told the doctor, he asked how much morphine I’d had. I hadn’t had any.'}
};
const ashbyHandoff={
  faces:['Kade','The father and the girl are off the passenger lists. I took their names out myself. Now I need to find out who printed the first copy.'],
  windows:['Kade','I pulled the shuttle camera from stores. Nine seconds are gone. I’d have written it off as a bad reel if you hadn’t told me what Lonner saw.']
};

function ashbyDialogue(room){
  if(room==='bar'){
    const lines=[...ashbyRooms.bar];
    const kade=Object.hasOwn(hearthConcerns,p.hearthConcern)&&hearthConcerns[p.hearthConcern];
    const ward=Object.hasOwn(wardReplies,p.wardReply)&&wardReplies[p.wardReply];
    // Keep the nurse question and "Two breakfasts" together. Pilots
    // saved partway through the old exchange retain their original order.
    if(kade)lines.splice(p.ashbyOldOrder?2:3,0,['Kade',kade.callback]);
    if(ward)lines.splice(kade?5:4,0,['Ward',ward.callback]);
    return lines;
  }
  if(room==='after'){
    const question=ashbyQuestions[p.ashbyQuestion];
    return [['Elias Rook',question.ask],['Silas Lonner',question.reply],...ashbyRooms.after];
  }
  return ashbyRooms[room];
}

function ashbyAtHearth(){
  return p?.port==='Manhattan'&&p.system==='New York'&&step()?.briefing==='ashby';
}

function awaitingAshby(){
 return p.chapter===1&&currentStoryWork()?.target!=null&&belowDispatchRank(3);
}
// The first free-flight interval is a net-worth requirement, not a timer.
// Leave custom courses and contracts in charge of Orders while flying them.
function ashbyIntervalOrders(){
 const work=currentStoryWork();
 if(p.mission||p.chapter!==1||work?.target==null)return null;
 if(!work.earned){
  const gap=work.target-pilotWorth();
  if(gap>0)return ['Earn '+num(gap)+' cr more in net worth for Kade’s next call.',
    'Take a local contract at Dispatch, trade cargo or sell salvage.'];
  return ['Net worth reached.','Finish the current radio call and listen for Kade.'];
 }
 if(p.port==='Manhattan')return ['Meet Kade and Ward in the Hearth arrivals bar.','Open the bar and select “Meet Kade and Ward”.'];
 if(p.ashbyCourse)return ['Meet Kade and Ward at the Hearth arrivals bar.',
   p.port?'Launch to follow the plotted course.':p.system==='New York'?'Objective (N) → Dock (F3) at Hearth':'Objective (N) → Dock (F3) at the marked gate'];
 return ['Kade and Ward are waiting in the Hearth arrivals bar.',
  p.port?'Open Dispatch → Plot a course to Hearth.':'Dock and open Dispatch to plot a course to Hearth.'];
}
function ashbyIntervalBrief(){
 const orders=ashbyIntervalOrders();
 if(!orders)return;
 const recap=currentStoryWork().earned?'Lena, the pilot you rescued at the towers, is in medical.':'Ward took Lena’s flight recorder to Kade. She’s tracing the paperwork. You can keep flying the Waylark while she works.';
 return recap+' '+orders.join(' ');
}

function plotAshbyCourse(){
 cancelMailCourses();p.ashbyCourse=true;routeEnd=p.system==='New York'?null:'New York';
 const dest=routeTarget()||invitedPort();if(dest)focusId=objectiveId=dest.id;
}
// Kade's call comes in flight, so the way to the bar has to be on the plate
// as well. A route or an errand the pilot has already chosen comes first.
function followAshbyInvitation(){
 if(p.slot!=='classic'||p.chapter!==1||!p.ashbyInvited||p.ashbyCourse||p.mission||mode!=='flight'||p.port||awaitingAshby())return;
 if(routeEnd||flight.localCourse||flight.autoMode==='dock'||p.hearthPost?.card?.departureTarget||p.fennClaim?.course||p.kestrelTable?.departureTarget||p.secondCopy?.course)return;
 const marked=getE(focusId);plotAshbyCourse();
 // Leave the sights on an attacker.
 if(marked&&!marked.dead&&isHostile(marked))focusId=marked.id;
 notify('Course plotted · Hearth arrivals bar');save();
}
function sendAshbyInvitation(){
 if(p.slot!=='classic'||p.chapter!==1||!currentStoryWork()||p.mission||p.ashbyInvited||awaitingAshby())return;
 if(mode==='flight'&&radio?.time>0)return;
 p.ashbyInvited=true;
 log('Private dispatch · Kade and Ward are waiting in the Hearth arrivals bar.');
 say(ClassicStory[1].steps[0].radio,undefined,1);
 save();followAshbyInvitation();
}

// Share the current radio instructions across the cockpit, log and Pause.
// The dockside conversation has its own actions and can outlast the flight.
// Add the reason in the log and on Pause. Only recap evidence already
// available to this pilot. In particular, keep the mistaken identity open.
function ashbyCaseNote(st){
 const m=p.mission,s=m.customs;
 if(st.bondedManifest&&s){
  if(s.phase==='post'||s.phase==='inspect')return 'Kade thinks Ashby’s buyers can wave freight through customs. Your key lets you compare a ship’s declaration with its hold.';
  if(s.phase==='order'||s.phase==='disable')return (s.wardScan?'Ward’s scan':'Your scan')+' found twenty excavation pieces. Ward wants the pilot alive to explain the license.';
  if(s.phase==='statement')return s.line>=(surveyedRedMesa()?3:2)?
   'The name on the license is Merrit Fenn. Ward called him Ashby. Fenn says his wife signed for the cargo.':
   'The gray fighter has stopped. Ward still needs to identify the pilot.';
  if(s.phase==='report')return 'The station crew survived. Rook wants to know how two loaded ships slipped past the watch.';
  return 'Fenn had a valid license. Kade spotted Ashby at Verdant Reach just before the station went silent.';
 }
 if(st.kind==='hunt'){
  if(['chase','duel','reacquire'].includes(m.hunt?.phase))return 'Ward identified Ashby as he left the loading hatch. Kade needs his testimony about the buyers.';
  return 'A tug at Verdant Reach tagged the second transport. Its signal is the only lead to Ashby’s buyer.';
 }
 if(st.livePod)return 'Ashby ejected. His beacon works, but the air pump has failed.';
 if(st.custodyCrossing)return 'Ashby is in the rescue cradle. Ward needs his custody beacon cleared for the return crossing.';
 if(st.kind==='custody'||st.ashbyHandoff)return 'The prisoner transport never arrived at Hearth. Kade moved the handoff to the battleship at Slate Reach.';
 if(outboundAshby())return 'Kade has your lead on Lonner. She needs an independent pilot to check the freight coming through Red Mesa.';
 return '';
}

// The customs receiver can be looking at a freighter while Ward has a
// different ship marked. Select the case objective first. Each later tap
// must still belong to this step, phase and contact when it reaches input.
function ashbyHelmControl(){
 const m=p?.mission;
 if(p?.slot!=='classic'||m?.source!=='story'||m.index!==1||m.system!==p.system||
    mode!=='flight'||p.port||warp||transit||flight.sequence||flight.dockingWait||flight.gateQueued)return;
 const st=step(),e=obj();
 if(!st||!e||e.dead||e.tractor)return;
 const c=m.customs,h=m.hunt,t=m.transport,home=homeboundState();
 const phase=st.bondedManifest?c?.phase:st.kind==='hunt'?h?.phase:t?.phase??st.kind;
 const control=(key,label)=>({key,label,action:['ashbyhelm:'+key,m.step,phase,e.id].join('/')});
 const select=label=>target()!==e?control('KeyN','Select '+label):undefined;
 function order(key,label,contact){
   const id=key==='F3'?'dock':key==='F4'?'wing':'goto';
   const hold=heldDockOrder(),active=currentManeuver(hold);
   if(active===id&&selectedManeuverTarget(id,e,hold))return;
   if(!pilotControlState(id,e,active,hold).available)return;
   return select(contact)||control(key,label);
 }
 function interceptControl(label){
   if(target()!==e)return select(label);
   if(canTrackContact(e))return order('F2','Track '+label,label);
 }
 const dock=()=>order('F3',e.kind==='lane'?'Enter lane':'Dock at '+DisplayNames.text(e.name),e.kind==='lane'?'marked relay':DisplayNames.text(e.name));
 if(st.briefing==='ashby'||st.ashbyHandoff||outboundAshby())return dock();
 if(st.bondedManifest&&c){
   if(c.phase==='post'&&dist(flight.pos,watchAxes().post)>(surveyedRedMesa()?200:310))return order('F2','Go to customs','customs post');
   if(c.phase==='inspect'&&e.watchRole&&e.watchArrival==null&&(!surveyedRedMesa()||c.release!=null)){
     const label=e.watchRole==='survey'?'gray escort':'freighter';
     if(target()!==e)return select(label);
     if(inInspectionRange(e))return control('KeyO','Scan declaration');
     return order('F2','Close to 700 m',label);
   }
   if(c.phase==='order'&&!c.breakaway)return order('F4','Follow the escort','gray escort');
   if(c.phase==='disable'||c.phase==='order'&&c.breakaway){
     // Wait for the first movement update to establish the breakaway.
     if(c.breakaway&&c.runTime===0)return;
     return order('F2',canTrackContact(e)?'Track the escort':'Follow the escort','gray escort');
   }
   if(c.phase==='relief')return dock();
   if(c.phase==='defend'&&e.watchRaider)return interceptControl('station attacker');
   return;
 }
 if(st.kind==='hunt'){
   if(phase==='signal'||phase==='reacquire')return order('F2','Go to tracker','tracker');
   if(phase==='trail')return order('F4','Follow the cargo','tagged freighter');
   if(phase==='screen'&&e.huntFoe)return interceptControl('picket');
   if(phase==='chase'||phase==='duel')return order('F2','Track Ashby','Ashby');
 }
 if(st.livePod){
   if(inTractorRange(e))return select('live pod')||control('KeyB','Tractor live pod');
   return order('F2','Approach live pod','live pod');
 }
 if(st.custodyCrossing){
   if(home&&!home.marked)return e.caseWing?order('F4','Follow Ward','Ward'):undefined;
   return home&&!home.docking?order('F2','Approach gate','Meridian gate'):dock();
 }
 if(st.kind==='custody'&&t){
   if(t.phase==='ambush'&&e.kind==='enemy')return interceptControl('interceptor');
   if(!t.leg&&(t.phase==='outbound'||t.phase==='inbound'&&(!home||home.laneMarked)))return dock();
 }
}

function ashbyFlightOrders(st){
 const m=p.mission;
 if(st.bondedManifest&&m.customs)return customsOrders();
 if(st.kind==='hunt')return [st.text,huntHint()||'Follow the marked contact.'];
 if(st.livePod){
  const pod=obj(),air=recoveringAshby()?' · Air '+podAirClock():'';
  const title='Recover Ashby alive'+air;
  if(pod?.tractor)return [title,'Tractor attached · Stay in range until the pod is aboard'];
  if(!pod||!inTractorRange(pod))return [title,'Objective (N) → Go To (F2)'+(pod?' · Close to '+displayDistance(fieldRange(pod)):'')];
  return [title,'Tractor (B) · The rescue cradle takes no cargo space'];
 }
 if(st.custodyCrossing||st.kind==='custody')return custodyOrders();
 if(st.ashbyHandoff)return ['Deliver Ashby to Slate Reach Command.','Bay three cleared · Objective (N) → Dock (F3)'];
 if(st.kind==='crossing'&&outboundAshby()&&m.outbound)return ashbyDepartureHud();
 return null;
}

function ashbyBrief(){
 const scene=p.mission.ashby;
 if(!ashbyAtHearth())return 'Meet Kade and Ward at the Hearth arrivals bar.';
 if(!scene||scene.room==='bar')return 'Lena is Kestrel Four, the pilot you rescued. Meet Kade and Ward in the arrivals bar.';
 if(scene.room==='pad')return 'You have the customs key. A man in a gray hospital coat is waiting for you on the service stairs by the landing apron. See him before you fly with Ward.';
 if(scene.room==='after')return 'Lonner slipped out of the ward with the shuttle manifest. Return to the service stairs and follow him.';
 return 'Lonner is missing. Talk to the equipment clerk on the service stairs, then send Kade the lead.';
}

function ashbyInvitation(){
  const room=p.mission?.ashby?.room||'bar';
  if(room==='bar')windowBooth.preload(true,'case');else stairsTalk.preload(room);
  const where=room==='bar'?'Hearth arrivals bar':'Service stairs · landing apron';
  const action=room==='bar'?'Meet Kade and Ward':room==='witness'?'Talk to the equipment clerk':'Return to the service stairs';
  return '<article class="leftcard section"><span class="eyebrow">Ashby</span><h2>'+where+'</h2>'+button(action,p.mission?'ashby:open':'acceptstory','act primary')+'</article>';
}

function showAshbyRoom(){
  if(!ashbyAtHearth())return;
  const s=p.mission.ashby??={room:'bar',line:0};
  if(s.room==='bar'&&s.line>1&&p.ashbyOldOrder==null)p.ashbyOldOrder=true;
  p.ashbyOldOrder??=false;
  const room=s.room,lines=ashbyDialogue(room);
  const [speaker,line]=lines[s.line];
  const bar=room==='bar',witness=room==='witness';
  let actions=button('Continue','ashby:next','act primary');
  if(s.line===lines.length-1){
    if(bar)actions=button('Take the customs key','ashby:accept','act primary');
    if(room==='pad')actions=Object.entries(ashbyQuestions).map(([id,q])=>button(q.ask,'ashby:'+id)).join('');
    if(room==='after')actions=button('Follow Lonner','ashby:follow','act primary');
    if(witness)actions=button('Send Kade the lead and return to the ship','ashby:leave','act primary');
  }
  s.open=true;lastPortTab='case';mode='station';page='station';
  const id=ashbyProp(room,line);
  if(bar){
    Art.cache(SlateCase.art);Art.cache('art/ashby-counter.webp');
  }else{
    Art.cache(HearthLift.open);Art.cache(HearthLift.shut);
    Art.cache('art/ashby-manifest.webp');Art.cache('art/ashby-paper.webp');
  }
  const conversation=ashbyStage;
  ashbyStage=null;
  showAshbyProp(id);
  if(bar&&!id){
    windowBooth.preload(true,'case');
    ashbyStage=windowBooth.open(speaker,line,lines,conversation);
    setBackdrop('');overlay.style.display='none';
    if(!conversation)cutPicture();
  }else if(!id){
    stairsTalk.preload(room);
    ashbyStage=stairsTalk.open(room,speaker,line,conversation);
    setBackdrop('');overlay.style.display='none';
    if(!conversation||witness&&s.line===0)cutPicture();
  }
  // The clerk is a separate download. Fetch her while Lonner is talking.
  if(room==='after')stairsTalk.preload('witness');
  if(s.line===0){if(bar)for(const art of ['hearth-bar','hearth-customs-key'])Art.cache('art/'+art+'.webp');if(room==='pad')for(const art of ['hearth-service-stairs','hearth-witness'])Art.cache('art/'+art+'.webp')}
  ui.className='hearth-meeting ashby-meeting'+(id?' ashby-close':'');
  ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Hearth spaceport</span><h1>'+
    (bar?'Arrivals bar':witness?'Equipment bay':'Service stairs')+'</h1></div><details><summary class="smallBtn">Menu</summary><nav>'+
    (bar?button('Take other work first','ashby:later','smallBtn'):'')+button('Concourse','dock:concourse','smallBtn')+button('Flight menu','pause','smallBtn')+'</nav></details></header>'+
    '<section class="hearth-dialogue"><span class="eyebrow">'+esc(speaker)+'</span><p>'+esc(line)+'</p><div class="actions">'+actions+'</div></section>';
  if(!globalThis.matchMedia?.('(max-height:560px), (max-width:870px)').matches)
    ui.querySelector('details')?.setAttribute('open','');
  ensurePadFocus();AudioDeck.speak(line,speaker);save();
}

function ashbyAction(action){
  if(mode!=='station'||!ashbyAtHearth())return;
  if(action==='open'){showAshbyRoom();return}
  const s=p.mission.ashby;
  if(!s||lastPortTab!=='case')return;
  if(action==='later'&&s.room==='bar'){
    ashbyInsert=ashbyStage=null;p.ashbyBookmark=s.line;p.mission=null;objectiveId=null;routeEnd=null;
    AudioDeck.stopVoice();stationPage('bar');save();return;
  }
  const length=ashbyDialogue(s.room).length;
  if(action==='next'&&s.line<length-1)s.line++;
  else if(s.line!==length-1)return;
  else if(s.room==='bar'&&action==='accept'){
    delete p.ashbyOldOrder;s.room='pad';s.line=0;p.ashbyClearance=true;Art.cache('art/hearth-service-stairs.webp');
    log('Hearth customs · Colorado gate approval, bonded cargo scanner and rescue transponder issued.');
    AudioDeck.stopVoice();stationPage('concourse');save();return;
  }else if(s.room==='pad'&&Object.hasOwn(ashbyQuestions,action)){
    p.ashbyQuestion=action;s.room='after';s.line=0;
  }else if(s.room==='after'&&action==='follow'){
    sound('hit');s.room='witness';s.line=0;
  }else if(s.room==='witness'&&action==='leave'){
    log('Private message to Kade · '+ashbyQuestions[p.ashbyQuestion].reply);
    progressStage();stationPage('concourse');save();return;
  }else return;
  showAshbyRoom();
}

const ashbyGateRadio={
  request:['Ward','Gate control, Gamma Six and one independent ship on my wing. Run the customs key against both hulls.'],
  granted:['Lane control','Key received. Two hulls on the docket. Follow the green lights through to Colorado.']
};

function ashbyCrossing(e){
  const st=step();
  return st?.kind==='crossing'&&p.system===st.system&&e?.kind==='gate'&&e.destination===st.destination;
}

function updateAshbyGate(dt){
  if(step()?.custodyCrossing){updateCustodyCrossing(dt);return}
  if(updateAshbyDeparture(dt))return;
  const gate=obj(),m=p.mission;
  if(!ashbyCrossing(gate)||transit||dist(flight.pos,gate.pos)>(outboundAshby()?3200:1000))return;
  if(outboundAshby()){
   const s=m.outbound;
   if(m.gateWait==null){m.gateWait=0;departureCall('challenge')}
   m.gateWait=Math.min(28,m.gateWait+dt);
   if(m.gateWait>=7&&!s.request){s.request=true;departureCall('request')}
   if(m.gateWait>=15&&!m.gateCleared){m.gateCleared=true;departureCall('granted')}
   if(m.gateWait>=23)departureCall('proceed');
   playDepartureCalls(s);
   if(flight.gateQueued&&m.gateWait>=28&&!departurePending(s)&&dist(flight.pos,gate.pos)<=fieldRange(gate)){flight.gateQueued=false;transitStart(gate)}
   return;
  }
  if(m.gateWait==null){m.gateWait=0;say(ashbyGateRadio.request[1],ashbyGateRadio.request[0]);save()}
  m.gateWait=Math.min(15,m.gateWait+dt);
  if(!m.gateCleared&&m.gateWait>=9){
    m.gateCleared=true;say(ashbyGateRadio.granted[1],ashbyGateRadio.granted[0]);save();
  }
  if(flight.gateQueued&&m.gateWait>=15){
    delete flight.gateQueued;
    if(dist(flight.pos,gate.pos)<=fieldRange(gate))transitStart(gate);
  }
}

function holdAtAshbyGate(e){
  if(!ashbyCrossing(e)||step()?.custodyCrossing&&homeboundState())return false;
  if(outboundAshby()&&p.mission.outbound.leg<2){
   flight.auto=null;flight.gateQueued=false;notify('Vigilant control · follow the marked patrol lane');return true;
  }
  if(step().custodyCrossing?custodyState().gateTime>=28:p.mission.gateWait>=(outboundAshby()?28:15)&&!departurePending(outboundAshby()?.outbound))return false;
  flight.gateQueued=true;flight.auto=null;flight.cruise=false;flight.throttle=0;
  flight.charge=0;flight.engineKill=false;flight.boost=false;
  notify(step().custodyCrossing?'Hold for prisoner beacon clearance':'Hold for the customs key check');return true;
}

// Derive the file from the surviving case state. In particular a license
// alone does not prove who was in the cockpit when Ward made the stop.
function ashbyEvidence(){
 const m=p.mission?.source==='story'&&p.mission.index===1?p.mission:null;
 const s=m?.customs,notes=[];
 if(p.ashbyQuestion){
  const room=m?.ashby;
  if(!room||room.room==='witness'&&room.line>=3||m.step>0)
    notes.push('The clerk gave me back the Haven Seven boarding list. Someone circled my name.'+
      (room&&m.step===0?'':' I sent Kade what Lonner told me.'));
  else if(room.room==='witness')notes.push('I lost Lonner at the service lift. The equipment clerk found me on the steps.');
 }
 if(p.fennTestimony){
   notes.push('Ward detained Merrit Fenn by mistake. His license covered all twenty pieces. Kade spotted Ashby at Verdant Reach while we were taking Fenn’s statement.');
 }else if(s?.phase==='statement'&&s.line>=(surveyedRedMesa()?3:2)){
   notes.push('The pilot gave his name as Merrit Fenn. Ward is checking his account against the license.');
 }else if(m?.bondedReport){
   notes.push((s?.wardScan?'Ward sent me his scan.':'I read the declaration.')+' Twenty excavation pieces in a fighter. We still need to hear from the pilot.');
 }
 const tagged=m?.hunt&&(!s||s.phase==='report'&&s.line>=5);
 if(tagged||m?.prisoner||p.fennTestimony&&p.concordClearance)
   notes.push('Verdant Reach was watching the lane. The transports came in under the works. A deckhand on the tug tagged the second ship for us.');
 if(m?.prisoner||p.concordClearance)notes.push(p.concordClearance?'Ashby arrived alive at Slate Reach Command. The medic signed for the pod.':'Ashby is aboard. His pod number is on the same page as Fenn’s repair claim.');
 return notes.map(note=>'<p>'+note+'</p>').join('');
}

function ashbyLogEntry(){
  if(!p.ashbyClearance)return '';
  const scene=p.mission?.ashby;
  const choice=Object.hasOwn(ashbyQuestions,p.ashbyQuestion)&&ashbyQuestions[p.ashbyQuestion];
  const reply=choice&&p.chapter>=2&&p.concordClearance&&ashbyHandoff[p.ashbyQuestion];
  return '<details class="section"><summary>Hearth · Ashby investigation</summary><p>Customs key issued for the Colorado gate. Bonded manifests and the rescue transponder are available.</p>'+
    (p.concordClearance?'<p>All Concord domestic gate codes released on prisoner transfer.</p>':'')+
    (choice?'<p><b>Elias Rook</b> '+esc(choice.ask)+'</p>'+
      (scene?.room==='after'&&scene.line===0?'':'<p><b>Silas Lonner</b> '+esc(choice.reply)+'</p>'):'')+
    ashbyEvidence()+(reply?'<p><b>Kade · Slate Reach</b> '+esc(reply[1])+'</p>':'')+'</details>';
}

function onMeridianPermit(){
 return !!currentStoryWork()&&p.chapter<2&&!p.concordClearance&&p.system===homeSys;
}
function concordGateRestriction(e){
 if(onMeridianPermit()&&(e?.kind==='gate'||e?.kind==='hole')){
  if(p.ashbyClearance&&p.mission?.source==='story'&&ashbyCrossing(e))return '';
  return e.kind==='hole'?'Jump transit unavailable · Meridian flight permit':'Outbound gate closed · Meridian flight permit';
 }
 if(currentStoryWork()&&p.chapter===1&&p.system==='Colorado'&&!p.concordClearance&&['gate','hole'].includes(e?.kind)){
  if(step()?.custodyCrossing&&ashbyCrossing(e))return '';
  return 'Customs watch active · prisoner transfer clearance required';
 }
  if(p?.slot==='classic'&&e?.kind==='gate'&&p.chapter<4&&!p.beckfordReferral&&!p.mission?.outlaw&&
    (p.system==='New York'&&e.destination==='Magellan'||p.system==='Magellan'&&e.destination==='New York'))return 'Survey gate offline · Beckford authorization required';
  if(!p||p.slot!=='classic'||e?.kind!=='gate'||sys().house!=='Liberty'||systemByName(e.destination)?.house!=='Liberty')return '';
  if(p.concordClearance||p.chapter>=2||p.visited.includes(e.destination)||e.destination===homeSys)return '';
  if(p.ashbyClearance&&e.destination==='Colorado')return '';
  if(p.mission?.source==='job'&&currentDef().steps.some(st=>(st.system||currentDef().system)===e.destination))return '';
  return 'Gate code required · Concord customs';
}

function buildAshbyWing(){
  if(p.mission.slateDiverted==='juniper')return;
  if(outboundAshby())prepareAshbyTraffic();
  if(world.some(e=>e.caseWing&&!e.dead))return;
  const stored=p.mission.ashbyWing;
  const pose=stored?.system===p.system?stored:{};
  add('traffic','Ellis Ward · Gamma Six',forwardPoint(75,35,8),{mission:true,caseWing:true,
    vesselClass:'Search patrol',model:6,r:7,scale:3,maxHealth:120,health:stored?.health??120,
    shield:stored?.shield??40,...pose});
}

function saveAshbyWing(){
  rememberSlateDeparture();
  const ward=world.find(e=>e.caseWing&&!e.dead);
  if(ward)rememberAshbyRide(ward);
  if(ward&&p.mission?.ashbyRevision)p.mission.ashbyWing={system:p.system,pos:ward.pos.slice(),
    vel:ward.vel.slice(),yaw:ward.yaw,pitch:ward.pitch,health:ward.health,shield:ward.shield};
}

function retryAshbyContact(e){
  const departure=outboundAshby()?.outbound;
  if(!e.caseWing&&!(e.gateWatch&&departure))return false;
  if(e.caseWing&&surveyedCustody()&&custodyState().phase==='ambush'&&p.mission.juniperCheckpoint){
    return failJuniperEscort();
  }
  if(departure){
    delete departure.request;
    for(const key of ['challenge','request','granted','proceed'])delete departure.calls[key];
    if(departure.channel){
      for(const list of ['calls','heard'])departure.channel[list]=departure.channel[list].filter(key=>departure.calls[key]);
    }
    if(e.gateWatch){delete departure.watch;placedVigilant()}
    if(e.caseWing){delete departure.wardLane;delete departure.following;departure.sailed=departure.leg-1}
  }
  delete p.mission.gateWait;delete p.mission.gateCleared;
  if(e.caseWing)delete p.mission.ashbyWing;
  flight.gateQueued=false;flight.auto=null;
  // Clear rounds in flight so the recovered ship is not hit by the same volley.
  bolts=bolts.filter(b=>b.source!==e.id&&b.victim!==e.id&&b.who!=='player');
  buildStage(false);save();notify(e.name+' lost · investigation checkpoint restored');
  return true;
}
