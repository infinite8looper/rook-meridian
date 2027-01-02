'use strict';

const warningRooms={
  apron:[
    ['Silas Lonner','Hands on the side of the ship, Rook. I need you to listen a minute.'],
    ['Elias Rook','Silas? I went back to the hospital. They’d stripped your bed.'],
    ['Silas Lonner','They put my coat on a dead man and wheeled him past the ward desk. I followed the orderly down to the laundry. He saw me there. I killed him getting out.'],
    ['Elias Rook','Put that thing down. Whatever happened in there, I can take you to Kade.'],
    ['Silas Lonner','One of them had a patrol badge. I spent thirty years clearing freight at this port. I know a real seal when I see one.'],
    ['Elias Rook','Why did you wait for me here?'],
    ['Silas Lonner','On the rescue boat you took off your belt and strapped my leg to the bench. I could still walk on it when I needed to. I owe you for that.'],
    ['Silas Lonner','The people buying those stones knew which beds to empty at Haven. Get out of Concord space while your name still opens a gate. Please let me go.']
  ],
  bar:[
    ['Olin Marr','If it’s Nami you’re looking for, you just missed her. I’ve still got her change sitting here.'],
    ['Elias Rook','Somebody from Haven was out on the apron. Did he come in through here? Gray coat, favoring one leg.'],
    ['Olin Marr','I saw a coat go by the kitchen window. I kept washing my glasses. Sometimes all a man wants is to get to the street.'],
    ['Elias Rook','Did Kade leave a number?'],
    ['Olin Marr','A place. The terraforming station on California Minor. Said you’d know why she couldn’t say it on an open channel. Want something for the ride?'],
    ['Elias Rook','I’d better get going. Keep the change for her. She’ll come looking for it.']
  ]
};
const warningMemory={
  faces:['Silas Lonner','That little girl and her father made it off the ward. I heard her counting the steps again. That was how I knew.'],
  windows:['Silas Lonner','The one you could see the stars through. They showed me a print of it in the ward and asked me to mark the empty sky. Somebody else saw it too.']
};
const witnessReport={
  silence:['Elias Rook','Milo Rell was on the Haven boat with me. He sent his clearance and they fired anyway. That’s two of us now. I’ve got the time and the flight numbers.'],
  saved:['Elias Rook','I got Milo Rell clear of three Navy ships. He’s carrying part of the Haven ledger. If we put his name in your report, they’ll be waiting when he lands.'],
  answer:['Kade','Use my personal receiver. I’ll keep the original with your signature. Nobody gets to correct a time stamp on your behalf.']
};
const canteenTalk={
  sign:['Elias Rook','I’ll take the escort. Give me the flight numbers. I want to know who’s on the other end when I call.'],
  manifest:['Kade','Alder has the lead transport. Iona has the second. They asked me to keep their names off the public manifest. Wait a second. Turn up that screen.'],
  decline:['Kade','I’ll hold the flight plan here. If you change your mind, come back to this table before you go looking for those ships.'],
  reoffer:['Kade','Alder checked in while you were away. Both transports are loaded. I still have an empty line on the escort roster. Is it yours?']
};
function atWillardMeeting(){
  const st=step();return !!st?.willardMeeting&&p.system===st.system&&p.port===st.targetName;
}
function crossingAccount(){
  return p.sunwardWitness==='saved'&&p.weighHouse?willowVoices.landed:witnessReport[p.sunwardWitness];
}
function warningDialogue(room){
  if(room==='moon'){
    const lines=currentDef().scenes.map(frame=>[frame.speaker,frame.line,frame.bulletin,frame.escortOffer]),account=crossingAccount();
    if(account){
      // Only a choice at the table inserts lines. Visiting Willow with
      // a bookmark partway through this meeting cannot shift the bookmark.
      const disclosure=p.weighHouse?.disclosure;
      const reply=disclosure==='count'?[willowVoices.tally,willowVoices.protect]:
        disclosure==='private'?[willowVoices.kept]:[];
      // Rook came here to report the shooting. Keep his question about
      // who cleared the convoy next to Kade's claim about the early order.
      // Books in progress still index the old exchange.
      lines.splice(p.mission.willardRevision>=7?0:1,0,account,...reply,witnessReport.answer);
    }
    if(p.mission.willardRevision>=5){
      const phase=p.mission.canteenPhase,news=lines.findIndex(row=>row[2]);
      if(phase==='decline'||phase==='reoffer')return [canteenTalk[phase]];
      if(phase==='accepted')return [canteenTalk.sign,canteenTalk.manifest,...lines.slice(news).filter(row=>!row[3]&&row[0]!=='Strider')];
      return [...lines.slice(0,news),lines.find(row=>row[3])];
    }
    return lines;
  }
  const lines=warningRooms[room].slice(),memory=warningMemory[p.ashbyQuestion];
  if(room==='apron'&&memory)lines.splice(5,0,memory);
  return lines;
}
function rellAccount(){
  const saved=p.sunwardWitness==='saved';
  if(p.rellReceipt)return 'Sunward traffic witnessed permit '+p.rellReceipt.seal+'. The lighter was released. Passenger names withheld.';
  if(saved)return 'A civilian lighter escaped the interception. The pilot still has the passenger ledger. Name withheld.';
  return 'A civilian lighter sent its clearance twice. Red flight fired after the second transmission. The channel went silent.';
}
function rellStatementLog(){
  if(!p.sunwardWitness)return '';
  const filed=p.rellStatement;
  const note=!filed?'I kept the flight record from the crossing.':filed.signed?
    'Kade has my signed account on her personal receiver. I kept the passenger names off it.':
    'I kept the only copy aboard. Kade listened and put her receiver away.';
  const copy=p.rellCopy?'<p>Permit '+esc(p.rellCopy)+' stayed on my ship.</p>':'';
  const told=p.weighHouse?.disclosure;
  const bench=told?'<p>'+(told==='count'?'Kade heard the count. No names, no galley roll.':'I left the bench out of our conversation.')+'</p>':'';
  return '<details class="section night-lighter"><summary>Sunward · The night lighter</summary><p>'+esc(rellAccount())+'</p>'+copy+'<p>'+note+'</p><p>'+esc(weighHouseNote())+'</p>'+bench+weighHouseLink()+'</details>';
}
function canDiscussBench(row){
  return p.weighHouse?.sent==='fare'&&!p.weighHouse.disclosure&&!p.rellStatement&&
    row===crossingAccount();
}
// The card, the current step and the station header all read this one line.
function warningErrand(stage=step()){
  return stage.willardMeeting==='moon'?'Meet Kade at the terraforming station':
    p.mission.warningRoom==='bar'?'Ask the bartender about Kade':'Speak to Lonner on the apron';
}
function warningInvitation(tab){
  if(!p.mission&&p.willardBookmark&&p.system==='California'&&p.port==='California Minor'&&tab==='bar')
    return '<article class="leftcard section"><h2>Nami Kade</h2>'+button('Return to Kade’s table','acceptstory','act primary')+'</article>';
  if(!atWillardMeeting())return '';
  const moon=step().willardMeeting==='moon',bar=p.mission.warningRoom==='bar';
  const label=warningErrand();
  if(p.mission.willardRevision>=4&&(bar||moon)){
    if(tab!=='bar')return button(moon?'Visit the terraformers’ canteen':'Visit the arrivals bar','dock:bar','act primary');
    return '<article class="leftcard section"><h2>'+esc(moon?'Nami Kade':'Olin Marr · Bartender')+'</h2>'+button(label,'warning:open','act primary')+'</article>';
  }
  return '<article class="leftcard section"><span class="eyebrow">Kade’s rendezvous</span><h2>'+label+'</h2>'+button(moon?'Meet Kade':bar?'Ask the bartender':'Speak to Lonner','warning:open','act primary')+'</article>';
}
function canteenNewsScreen(){
  return '<div class="canteen-camera"><div class="canteen-set" style="background-image:url('+Art.url('art/copper-wire.webp')+')">'+
    '<figure class="canteen-wire" aria-label="Canteen television showing a Concord Security photograph of Silas Lonner">'+
    '<div class="canteen-wire-image" style="background-image:url('+Art.url('art/lonner-file.webp')+')"><span>Meridian Wire</span></div>'+
    '<figcaption>Silas Lonner <small>Concord Security file</small></figcaption></figure></div></div>';
}
function fitCanteenScreen(){
  const room=document.querySelector('.canteen-set'),screen=room?.querySelector('.canteen-wire');
  if(!screen||!room.getBoundingClientRect)return;
  const scale=room.getBoundingClientRect().width/900;
  const corners=[[729,39],[864,14],[864,104],[729,116]].map(([x,y])=>[x*scale,y*scale]);
  screen.style.transform='matrix3d('+deckProjection(corners,480,280).join(',')+')';
}
let copperInsert=null;
// Kade's table is played live. The painting and the drawn television stay up
// until the room and both of its people can be shown.
let copperStage=null;
function clearCopperPainting(){
  setBackdrop('');overlay.style.display='none';copperStage.live=true;
  // The set on the canteen wall now carries the picture. Keep its description.
  const drawn=ui.querySelector('.canteen-camera'),captain=ui.querySelector('.captain-frame');
  if(captain){ui.querySelector('.hearth-dialogue').setAttribute('aria-description',captain.alt);ui.querySelector('.captain-picture').remove();ui.classList.remove('dialogue-stage');ui.classList.add('copper-meeting','captain-live')}
  if(drawn){ui.querySelector('.hearth-dialogue')?.setAttribute('aria-description',drawn.querySelector('.canteen-wire').ariaLabel);drawn.remove()}
}
function renderCopperTable(dt){
  if(!copperStage.live){if(!copperStage.scene.ready())return;clearCopperPainting()}
  copperStage.scene.render(copperStage,dt);
}
function receiverShot(lines,i){
  // Optional Willow testimony changes the length of the exchange.
  if(lines[i]===witnessReport.answer&&!p.rellStatement)return 'record';
  if(lines[i-1]===witnessReport.answer&&p.rellStatement)return p.rellStatement.signed?'sign':'withhold';
  return null;
}
function showReceiver(id){
  const track=copperInsert;
  copperInsert=id?{id,age:0,elapsed:track?.elapsed||0}:null;
  if(!id)return;
  setBackdrop('');overlay.style.display='none';
  if(!track)cutPicture();
}
function updateCopperInsert(dt){
  copperInsert.elapsed+=dt;copperInsert.age+=dt;
  renderCopperReceiver(copperInsert);
}
function openWarningRoom(){
  const conversation=copperStage;copperStage=null;
  if(!atWillardMeeting())return;
  const m=p.mission;
  const moon=step().willardMeeting==='moon',room=moon?'moon':m.warningRoom||'apron';
  const lines=warningDialogue(room);
  // Strider's call used to end this table scene. A save parked on it resumes at Kade's last line.
  if(m.warningLine>=lines.length)m.warningLine=lines.length-1;
  const i=m.warningLine||0,[speaker,line]=lines[i],bar=room==='bar';
  const decision=moon&&m.willardRevision>=5,offer=decision&&m.canteenPhase==='offer';
  if(moon&&!offer&&lines[i][2])p.lonnerBulletin=true;
  mode='station';page='station';lastPortTab='warning';m.warningOpen=true;
  if(moon){
    Art.cache('art/copper-receiver.webp');
    Art.cache('art/copper-wire.webp');
    Art.cache('art/lonner-file.webp');
    copperTalk.preload();
  }
  setBackdrop(bar||moon?'bar':'dock');
  const receiver=moon&&receiverShot(lines,i);
  const onAir=decision&&!offer&&lines[i][2];
  const art=moon?(onAir||lines[i]===canteenTalk.manifest?'copper-wire':'copper-table'):bar?'hearth-counter-dry':'hearth-apron-warning';
  backdrop.style.backgroundImage='linear-gradient(0deg,#051018 0%,transparent 45%),url("'+Art.url('art/'+art+'.webp')+'")';
  showReceiver(receiver);
  ui.className='hearth-meeting'+(moon?' copper-meeting':'')+(receiver?' receiver-shot':'')+(offer?' escort-offer':'');
  const boardWork=bar&&i===lines.length-1&&m.willardRevision>=4;
  const bench=moon&&canDiscussBench(lines[i]);
  const report=moon&&lines[i]===witnessReport.answer&&!p.rellStatement;
  const privateNote=report&&p.rellCopy?'<p>Signing sends Kade the account above. Permit '+esc(p.rellCopy)+' stays on your ship either way.</p>':'';
  const next=decision&&i===lines.length-1?(m.canteenPhase==='accepted'?'Meet Kade in orbit':m.canteenPhase==='decline'?'Return to the canteen':'Review the escort contract'):i<lines.length-1?'Continue':moon?'Take the convoy assignment':bar?'Plot the rendezvous':'Go to the arrivals bar';
  ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">'+esc(moon?DisplayNames.text('California Minor'):'Hearth spaceport')+'</span><h1>'+(moon?'Terraforming station':bar?'Arrivals bar':'Landing apron')+
    '</h1></div><nav>'+button('Concourse','dock:concourse','smallBtn')+button('Flight menu','pause','smallBtn')+'</nav></header>'+
    (onAir?canteenNewsScreen():'')+
    (offer?'<section class="hearth-dialogue"><span class="eyebrow">Concord Security · Escort contract</span><h2>Research convoy</h2><p>Escort two transports carrying the recovered artifacts from the border gate to Pale Reach Research Station.</p><p><b>High risk</b> · Intelligence expects an attack on the convoy.</p><p><b>3,000 credits</b> payable on delivery at Pale Reach.</p><div class="actions">'+button('Accept','warning:accept','act primary')+button('Decline','warning:decline','act')+'</div></section>':
    '<section class="hearth-dialogue"><span class="eyebrow">'+esc(speaker)+'</span><p>'+esc(DisplayNames.text(line))+'</p>'+
    (report?'<aside class="rell-record"><b>PERSONAL RECEIVER · N. KADE</b> '+esc(rellAccount())+privateNote+'</aside>':'')+
    '<div class="actions">'+button(report?'Sign the account':bench?'Tell Kade the count only':next,bench?'warning:count':'warning:next','act primary')+
    (bench?button('Leave the bench out of it','warning:private','act'):'')+
    (report?button('Keep my copy aboard','warning:withhold','act'):'')+
    (boardWork?button('Check the job board first','warning:work','act'):'')+
    (moon&&(!decision||!m.canteenPhase)?button('Take other work first','warning:later','act'):'')+'</div></section>');
  if(onAir)fitCanteenScreen();
  if(bar){
    barReturn.preload();
    copperStage=barReturn.open(speaker,line,conversation);
    if(barReturn.ready()){if(!conversation?.live)cutPicture();clearCopperPainting()}
  }
  if(moon){
    copperStage=offer?copperTalk.open(null,null,conversation):copperTalk.open(speaker,line,conversation);
    if(offer)copperStage.after=true;
    if(copperTalk.ready()&&!receiver){if(!conversation?.live)cutPicture();clearCopperPainting()}
  }
  ensurePadFocus();if(offer)AudioDeck.stopVoice();else AudioDeck.speak(line,speaker);save();
}
function warningAction(key){
  if(mode!=='station'||!atWillardMeeting())return;
  if(key==='open'){openWarningRoom();return}
  if(lastPortTab!=='warning')return;
  const m=p.mission,moon=step().willardMeeting==='moon',room=moon?'moon':m.warningRoom||'apron',last=warningDialogue(room).length-1;
  if(moon&&canDiscussBench(warningDialogue(room)[m.warningLine||0])&&key!=='later'){
    if(key!=='count'&&key!=='private')return;
    p.weighHouse.disclosure=key;
    key='next';
  }else if(key==='count'||key==='private')return;
  if(moon&&!p.rellStatement&&warningDialogue(room)[m.warningLine||0]===witnessReport.answer&&['next','withhold'].includes(key)){
    p.rellStatement={signed:key==='next'};
    log(p.rellStatement.signed?'Copper Reach · Signed an account for Kade’s private receiver.':'Copper Reach · Kept the Sunward account aboard.');
    key='next';
  }
  if(moon&&m.willardRevision>=5){
    if(m.canteenPhase==='offer'){
      if(key!=='accept'&&key!=='decline')return;
      m.canteenPhase=key==='accept'?'accepted':'decline';m.warningLine=0;
      log(key==='accept'?'Signed · Research convoy escort, 3,000 cr on delivery.':'Declined · Kade will hold the escort roster at Copper Reach.');
      openWarningRoom();return;
    }
    if(key==='next'&&(m.warningLine||0)===last){
      if(m.canteenPhase==='decline'){m.canteenPhase='reoffer';key='later'}
      else if(m.canteenPhase!=='accepted'){m.canteenPhase='offer';m.warningLine=0;openWarningRoom();return}
    }
    if(key==='later'&&m.canteenPhase&&m.canteenPhase!=='reoffer')return;
  }
  if(key==='later'&&moon){
    copperInsert=copperStage=null;delete m.warningOpen;
    p.willardBookmark={step:m.step,line:m.warningLine||0,revision:m.willardRevision,phase:m.canteenPhase};p.mission=null;objectiveId=null;routeEnd=null;
    AudioDeck.stopVoice();stationPage('bar');save();return;
  }
  if(key==='work'&&room==='bar'&&m.willardRevision>=4&&m.warningLine===last){
    AudioDeck.stopVoice();delete m.warningOpen;delete m.warningLine;delete m.warningRoom;
    progressStage();p.copperWork=m;p.mission=null;objectiveId=null;routeEnd=null;
    stationPage('dispatch');save();return;
  }
  if(key!=='next')return;
  if((m.warningLine||0)<last)m.warningLine=(m.warningLine||0)+1;
  else if(room==='apron'){
    m.warningRoom='bar';m.warningLine=0;log('Hearth apron · Lonner escaped the ward. He warned me to leave Concord space.');
    if(m.willardRevision>=4){AudioDeck.stopVoice();stationPage('bar');save();return}
  }else{
    AudioDeck.stopVoice();delete m.warningRoom;delete m.warningLine;progressStage();stationPage('concourse');save();return;
  }
  openWarningRoom();
}

// Kade can call between contracts, and the pilot can postpone the trip
// again at the bar or the canteen. Keep those three reasons distinct.
// Dispatch sets the meeting, while the pilot requests each local leg.
// A manually plotted destination or another job retains control of Orders.
function kadeReturnControl(){
 if(!p?.willardCourse||p.slot!=='classic'||p.chapter!==2||p.mission||p.copperWork||p.port||
    mode!=='flight'||warp||transit||flight.sequence||flight.dockingWait||flight.gateQueued||flight.localCourse)return;
 const e=obj(),meeting=kadeMeeting();
 if(!e||e.dead||flight.auto===e.id&&flight.autoMode==='dock')return;
 if(p.system===meeting.system){
  if(routeEnd||e.name!==meeting.targetName)return;
 }else if(routeEnd!==meeting.system||!e.destination||routeTarget()!==e)return;
 if(!canRouteToBerth(e))return;
 return {action:'kadereturn:'+p.system+'/'+e.id,label:'Route and dock · '+DisplayNames.text(e.name)};
}

function kadeIntervalOrders(){
 if(p?.slot!=='classic'||p.chapter!==2||p.mission)return null;
 if(p.copperWork)return ['The bartender sent you to Copper Reach.',p.port?
   'Dispatch → Resume the trip to Copper Reach':'Dock and open Dispatch to resume Kade’s trip.'];
 const work=currentStoryWork();
 if(!p.willardInvited&&!p.willardBookmark&&work?.target!=null&&!work.earned){
  const left=work.target-pilotWorth();
  if(left>0)return ['Earn '+num(left)+' cr more in net worth for Kade’s next call.',
   'Take work at Dispatch, trade cargo or sell salvage.'];
 }
 if(!work&&!p.willardCourse&&!p.willardInvited&&!p.willardBookmark)return null;
 const meeting=kadeMeeting(),moon=meeting.willardMeeting==='moon';
 const title=moon?'Return to Kade at Copper Reach.':'Meet Kade at Hearth about Ashby’s case.';
 if(p.system===meeting.system&&p.port===meeting.targetName)return [title,moon?
   'Visit the canteen → Return to Kade’s table':'Dispatch → Go to the landing apron'];
 if(p.willardCourse)return [title,p.port?'Launch to follow Kade’s course.':
   'Objective (N) → Dock (F3) at '+(p.system!==meeting.system?'the marked gate':moon?'Copper Reach':'Hearth')];
 if(p.port)return [title,moon?'Dispatch → Resume the rendezvous':'Dispatch → Plot the return to Hearth'];
 return [title,'Listen for Kade’s call or dock and open Dispatch.'];
}

function independentBrief(){
 const search=p&&!p.mission&&(orderFlightGuide()||wreckLeadGuide());
 if(search)return search.title+' · '+search.hint;
 if(p?.slot==='register'&&!p.mission){
  const next=valeDispatch();
  return next?DisplayNames.text(valeNotes[p.chapter-1])+' '+next.hint:null;
 }
 if(p&&presidentialRoom()==='brief')return flightLineBrief();
 if(p&&!p.mission&&evacuationRoom()==='offer')return evacuationBrief('offer');
 if(p&&!p.mission&&['offer','visit'].includes(lairRoom()))return lairRoomBrief(lairRoom());
 const orders=kadeIntervalOrders()||departureIntervalOrders()||quillIntervalOrders()||wagerIntervalOrders()||krellIntervalOrders()||hasumiIntervalOrders()||ondaIntervalOrders()||kesselIntervalOrders();
 if(!orders)return ashbyIntervalBrief();
 const work=currentStoryWork();
 const note=p.chapter===2&&work?.target!=null&&!work.earned&&!p.willardInvited&&!p.willardBookmark&&!p.copperWork?
   'Ashby is in custody. Kade is following up on his buyers. ':'';
 // Some in-flight orders carry a button after the two lines of copy.
 return note+orders.filter(line=>typeof line==='string'&&line).join(' ');
}

function willardMeetingBrief(st){
 const m=p.mission;
 if(!atWillardMeeting()){
  const destination=st.willardMeeting==='moon'?'Copper Reach':'Hearth';
  return p.port?'Launch and follow the marked route to '+destination+'.':
    'Meet Kade at '+destination+'. Objective (N) → Dock (F3).';
 }
 if(st.willardMeeting==='hearth'){
  if(m.warningRoom==='bar')return 'Lonner warned you to leave Concord space. Visit the arrivals bar and ask the bartender about Kade.';
  return 'Lonner has found you at Hearth. Speak to him on the landing apron before looking for Kade.';
 }
 if(m.canteenPhase==='offer')return 'Return to Kade in the terraformers’ canteen to decide whether to escort the research convoy.';
 if(m.canteenPhase==='accepted')return 'You agreed to escort Alder and Iona. Finish the briefing with Kade in the terraformers’ canteen.';
 return 'Visit the terraformers’ canteen and meet Kade about Ashby’s cargo.'+(p.sunwardWitness?' You have a flight record from the crossing.':'');
}

function awaitingKade(){
  return p.slot==='classic'&&p.chapter===2&&!p.willardBookmark&&!p.willardInvited&&belowDispatchRank(5);
}
function resumeCopperAssignment(){
 if(!p.copperWork||p.mission)return false;
 p.mission=p.copperWork;delete p.copperWork;
 routeEnd=p.system===p.mission.system?null:p.mission.system;
 buildStage(false);
 return true;
}
function kadeMeeting(){
  return ClassicStory[2].steps[p.willardBookmark?.step||0];
}
function plotKadeMeeting(){
  cancelFennCourse();
  const meeting=kadeMeeting();p.willardCourse=true;
  routeEnd=p.system===meeting.system?null:meeting.system;
  if(routeEnd&&!chartedPath(p.system,routeEnd).length){
    const path=systemPath(p.system,routeEnd);
    learnPassagePath(path);p.knownSystems=[...new Set([...(p.knownSystems||[]),...path])];
  }
  const dest=routeTarget()||invitedPort();if(dest)focusId=objectiveId=dest.id;
}
function contactFromKade(){
  if(p.slot!=='classic'||p.chapter!==2||p.mission||p.willardInvited||p.willardBookmark||radio?.time>0||awaitingKade())return;
  p.willardInvited=true;log('Private dispatch · Kade asked me to meet her at the Hearth arrivals bar.');
  plotKadeMeeting();say(ClassicStory[2].steps[0].radio,undefined,1);save();
}

const copperRoads=[
 ['Manhattan','West Point Military Academy',[-33356,-25834],[-35542,26621]],
 ['West Point Military Academy','gate:California',[-37646,28999],[-80170,43719]],
 ['gate:New York','Copper Junction',[57737,-41516],[25958,-21608]],
 ['Copper Junction','California Minor',[24528,-19829],[3805,36479]]
];
function copperSurveyPoint(x,z){
 // Keep the Sable Passage district and its convoy launch clear of the moon.
 return p.system==='New York'?slateSurveyPoint(x,0,z):[-17000+x-4954,400,6000+z-40214];
}
function placeCopperRoad(){
 if(!p.copperSurvey)return;
 if(p.system==='New York'){
  if(!p.hearthSurvey)laneRoutePort('West Point Military Academy').pos=copperSurveyPoint(-35488,28321);
  laneRoutePort('gate:California').pos=copperSurveyPoint(-83176,44831);
 }else if(p.system==='California'){
  Object.assign(laneRoutePort('gate:New York'),{pos:copperSurveyPoint(60762,-43411),yaw:125*Math.PI/180,pitch:0,roll:0});
  const moon=laneRoutePort('California Minor');
  moon.pos=copperSurveyPoint(4954,40214);moon.landingRing=copperSurveyPoint(3619,37853);
  moon.r=moon.scale=2500;moon.texture='ice';
  add('beacon','Copper Junction',copperSurveyPoint(24990,-20250),{laneJunction:true,r:9,scale:3});
 }
}
function copperRoadPath(from,to){
 if(!p.copperSurvey||!['California','New York'].includes(p.system))return null;
 if(p.borderSurvey&&from==='California Minor'&&to==='San Diego Border Station')return [borderRings[0],borderRings.at(-1)].map(([x,z])=>copperSurveyPoint(x,z));
 const road=copperRoads.find(([a,b])=>a===from&&b===to);
 return road&&road.slice(2).map(([x,z])=>copperSurveyPoint(x,z));
}
const copperRoadRadio={
 move:['Kade','I had a room booked on Hearth. When I got there, somebody had already signed my name in the register. I took the first transport out.'],
 apron:['Elias Rook','I met Silas out on the apron. I could have put my hand on his shoulder. He was that close. He thinks the people who cleared Haven are wearing our uniforms.'],
 docket:['Elias Rook','I took a job on Hearth. The customer has my transponder number. If I turn off the set, they will come looking for me.'],
 hold:['Kade','Then keep the appointment. I can wait. Come to the terraformers’ canteen when your docket is clear.'],
 private:['Kade','Save the rest for the table. Ask for me at the terraformers’ canteen on Copper Reach. The cook knows me.'],
 outer:['Kade','I can see your transponder on the weather plot. Those white ridges are the ice works. The landing ring is on their northern edge.'],
 inner:['Kade','There you are. Leave your flight bag on the ship. I have a table by the news screen and two bowls going cold.']
};
function copperJourney(){
 const m=p?.mission,st=step();
 return m?.willardRevision>=4&&(st?.kind==='witness'||st?.willardMeeting==='moon')?m:null;
}
// Only the two travel legs have a route button. The receiver owns the
// encounter itself, including the decision whether to share the permit.
function copperTravelTarget(){
 if(p?.slot!=='classic'||!p.copperSurvey||p.port||mode!=='flight'||!copperJourney())return;
 const st=step(),e=obj();
 if(!e||e.dead)return;
 if(st.kind==='witness'&&p.system==='New York'&&e.destination==='California')return e;
 if(st.willardMeeting==='moon'&&p.system===st.system&&e.name===st.targetName)return e;
}
function copperHelmControl(){
 const e=copperTravelTarget();
 if(!e||flight.sequence||transit||warp||flight.dockingWait||flight.gateQueued||
    flight.localCourse?.nextLane||flight.auto===e.id&&flight.autoMode==='dock')return;
 const name=e.destination?'Sunward gate':'Copper Reach';
 const control=(key,label)=>({key,label,action:['copperhelm:'+key,p.system,p.mission.step,e.id].join('/')});
 if(dist(flight.pos,navigationPoint(e))>2400){
  if(flight.auto!==e.id&&!flight.localCourse&&chartContactVisible(e))return control('course','Plot course to '+name);
  return;
 }
 return target()!==e?control('KeyN','Select '+name):control('F3','Dock at '+name);
}
function copperTravelOrders(e){
 const gate=!!e.destination,name=gate?'the Sunward gate':'Copper Reach';
 const goal=gate?'Kade left Hearth. Follow her to Copper Reach.':'Meet Kade at the terraformers’ canteen on Copper Reach.';
 if(gate&&transit&&!transit.lane)return [goal,'Crossing the Sunward gate · Listen for a hail on the far side.'];
 if(flight.auto===e.id&&flight.autoMode==='dock')return [goal,'Approaching '+name+' · Docking control engaged'];
 if(flight.localCourse?.destination===e.id&&(flight.localCourse.nextLane||transit?.lane))
   return [goal,'Following the trade lanes to '+name+' · Esc cancels the course'];
 const control=copperHelmControl();
 return [goal,control?.key==='course'?control.label+' or use Objective (N) → Dock (F3).':'Objective (N) → Dock (F3) at '+name+'.'];
}

// The last lane carries Rook from Kade’s outer hail to the landing ring
// in about nine seconds. Record playback separately from the caption clock.
function rememberCopperCall(s){
 const key=s?.queue[0];
 if(!key||radio?.copper!==key)return;
 const voice=VoiceBank.key(radio.line,radio.speaker),time=AudioDeck.recordedTime?.(voice);
 if(Number.isFinite(time))radio.copperVoiced=true;
 if(radio.copperVoiced?time==null&&!AudioDeck.isSpeaking():radio.time<=0){
  radio.time=0;delete s.recording;s.heard.push(s.queue.shift());
  return true;
 }
 const rec=s.recording??={key};
 rec.remaining=radio.time;
 if(Number.isFinite(time)){rec.voice=voice;rec.time=time}
}
function playCopperCall(s){
 const key=s.queue[0],rec=s.recording;
 const [speaker,line]=copperRoadRadio[key];
 say(line,speaker,2,rec);
 radio.copper=key;
 if(Number.isFinite(rec?.remaining))radio.time=clamp(rec.remaining,0,radio.time);
 rememberCopperCall(s);
}
function resumeCopperCall(fromMenu=false){
 const m=copperJourney()||p.copperWork,s=m?.copperComms,rec=s?.recording,key=s?.queue[0];
 if(!key||m.witness?.started&&!step()?.willardMeeting)return;
 if(fromMenu){
  // The menu stops speech but keeps the caption. Don't replace a warning
  // or replay a line already finished before the menu opened.
  if(rec?.key===key&&radio?.copper===key&&rec.voice===VoiceBank.key(radio.line,radio.speaker)&&!AudioDeck.isSpeaking())
   AudioDeck.speak(radio.line,radio.speaker,rec.time);
 }else if(!radio?.time&&(rec?.key===key||key==='outer'||key==='inner'))copperComms(m);
}
function copperComms(m){
 const s=m.copperComms??={heard:[],queue:[]};
 const answer=m.copperOnContract?['move','docket','hold']:['move','apron','private'];
 if(m.heardSunward)for(const k of answer)if(!s.heard.includes(k)&&!s.queue.includes(k))s.queue.push(k);
 if(p.system==='California'&&step()?.willardMeeting==='moon'){
  const d=dist(flight.pos,laneRoutePort('California Minor').pos);
  for(const [key,radius] of [['outer',26000],['inner',4000]])if(d<=radius&&!s.heard.includes(key)&&!s.queue.includes(key))s.queue.push(key);
 }
 const key=s.queue[0];if(!key)return;
 if(radio?.copper===key){
  if(rememberCopperCall(s))save();
  return;
 }
 if(radio?.time>0)return;
 if(s.recording?.key!==key)delete s.recording;
 playCopperCall(s);
}
function rememberCopperRide(){
 if((mode==='flight'||mode==='approach')&&radio?.copper)
  rememberCopperCall((copperJourney()||p.copperWork)?.copperComms);
 const m=copperJourney()||(surveyedBorder()?p.mission:null);if(!m||p.port)return;
 const t=transit,c=flight.localCourse,dest=c&&getE(c.destination);
 if(dest)m.copperCourse={system:p.system,name:dest.name,used:c.used.map(id=>escortLaneKey(getE(id))).filter(Boolean)};
 else delete m.copperCourse;
 if(!t||t.formation){delete m.copperRide;return}
 const {e,gate,path,follow,formation,...motion}=t;
 if(t.lane&&e.gridRings){
  m.copperRide={system:p.system,ring:gridKey(e),motion};
  if(borderLaneRide(e))m.copperRide.sight=chartHelmContact(target());
 }
 else if(!t.lane&&e.kind==='gate')m.copperRide={system:p.system,gate:e.destination,motion};
 else delete m.copperRide;
}
function resumeCopperRide(){
 resumeCopperCall();
 if(step()?.convoyStop&&p.mission.passage?.resumeDock){
  // enterFlight clears old requests after restorePaleTraffic has
  // reassigned the tickets. Rejoin before checking a nearby corridor.
  const port=defenseStation(),ticket=p.mission.passage.berthTicket;
  if(Number.isFinite(ticket))reservePaleBerth(port,ticket);
  maneuver('dock',port);return;
 }
 const m=copperJourney()||(surveyedBorder()?p.mission:null);if(!m)return;
 if(surveyedBorder()&&m.passage?.pendingBerth){
  if(m.passage.approachCall&&!m.passage.holdingStill&&['travel','hold'].includes(m.passage.phase))followPassageBerth(defenseStation());
  else if(m.passage.holdingStill)flight.throttle=0;
  flight.berthQueued=true;return;
 }
 if(passageWatch()){
  const s=m.passage,selected=s.selectedRole&&passageShip(s.selectedRole);
  const marked=s.phase==='fight'&&s.convoyOrders&&selected?.passageFoe&&sensorVisible(selected);
  if(s.formationRole){
   const leader=passageShip(s.formationRole);
   if(convoyFormation(leader)){
    maneuver('formation',leader);
    if(marked||convoySlot(selected)>=0)focusId=selected.id;
    return;
   }
  }
  if(marked)focusId=selected.id;
 }
 const r=m.copperRide,c=m.copperCourse;
 const dest=c?.system===p.system&&world.find(e=>e.name===c.name);
 const entry=r?.system===p.system&&(r.gate?laneRoutePort('gate:'+r.gate):gridRing(r.ring));
 if(dest)flight.localCourse={destination:dest.id,used:c.used.map(escortRing).filter(Boolean).map(e=>e.id),itinerary:[],nextLane:null};
 if(entry){
  transit={...r.motion,e:entry,gate:entry.id};
  if(dest&&r.ring){flight.localCourse.nextLane=entry.id;focusId=entry.id}
  if(r.ring&&borderLaneRide(entry))restoreBorderSight(r.sight);
 }else if(dest)advanceLocalCourse();
}
