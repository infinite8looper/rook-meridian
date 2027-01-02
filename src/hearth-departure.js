'use strict';

const departureTalk={
  ledger:[
    ['Kade','Look at the date on that sheet. I asked Records where Strider took the Greyfin after the relief. This is what they sent back.'],
    ['Elias Rook','Lost with all hands. Five years ago. Nami, we sat at a table with him.'],
    ['Kade','I went to ask Ashby who arranged his shipment. There was fresh paint on his cell door. The guards let me search it myself. Nobody on duty remembered taking a prisoner.'],
    ['Elias Rook','You waited on the receiving deck until somebody signed. What happened to your copy?'],
    ['Kade','It was paper. They can clear the entry from a machine. They still have to come and get the paper from me.'],
    ['Kade','I want to trace Greyfin back to her last berth in Sunward. I need someone who flew beside her to come with me. Will you?']
  ],
  captainDuty:['Elias Rook','I asked him whose orders I’d have to follow. How do you strike a whole ship off the books and still get orders to her bridge?'],
  captainFreedom:['Elias Rook','Strider gave me a civilian frequency. I tried it this morning. All I got was a little click like somebody had picked up.'],
  decline:[
    ['Elias Rook','Keep my name off the flight plan for now. I have a ship to look after too.'],
    ['Kade','All right. I’ll be here until the shift changes. If you come back, come straight to the apron.']
  ],
  reoffer:[
    ['Kade','I called the berth office again. Someone picked up, heard my name, and put the receiver down.'],
    ['Elias Rook','Let me see that flight plan again. Where did they last have Greyfin?']
  ],
  accepted:[
    ['Elias Rook','Put me down as your second ship. If anyone asks who saw Greyfin, send them to me.'],
    ['Kade','I’d forgotten what it was like to have somebody else sign one of these. Here. That copy’s yours.']
  ],
  witness:[
    ['Kade','I’ll get my flight bag. Watch the ships for me a minute.'],
    ['Freeport survivor','You kept a place on the bench for a man with a bad leg. I stood up the whole way in. Remember? Kez Marr. I worked the Haven cargo lifts.'],
    ['Elias Rook','You were wearing that same coat. Sit down, Kez. What happened to your hand?'],
    ['Freeport survivor','Burned it on the lift brake. We’d lost the motor. I lowered the last car by hand. Then I went back for the one thing I should have left there.'],
    ['Freeport survivor','The lining comes away here. I took this stone on a private delivery. I do that sometimes. A man with a lift key can take the long way round customs.'],
    ['Elias Rook','You think somebody destroyed Haven for what you had in your pocket?'],
    ['Freeport survivor','My buyer never came. The men who searched the rescue boat knew the stitch where I’d opened my coat. Someone gave them the tailor’s bill.']
  ],
  ledgerQuestion:['Elias Rook','How did you find my ship?'],
  ledgerAnswer:['Freeport survivor','I knew your ship by a bent rung on the ladder. The little girl from the shuttle told me her father caught his sleeve on it.'],
  buyerQuestion:['Elias Rook','Who was supposed to sign for the stone?'],
  buyerAnswer:['Freeport survivor','Nobody gave me a name. They gave me half a tailor’s ticket. The buyer was meant to fit the torn edge to mine. Here. You keep my half.'],
  milo:['Elias Rook','Milo Rell got his lighter clear. There’s at least one other person who can put you on that shuttle.'],
  officer:[
    ['Concord patrol officer','Hands away from the coat. By order of the Concord executive, trafficking in artifacts carries a field sentence.'],
    ['Elias Rook','Kez! Nami, call a medic. He was showing me something. He hadn’t even let go of it.'],
    ['Kade','Officer, put him in my custody. I will take his statement and I will answer for it in court. Give me your name.'],
    ['Concord patrol officer','My orders include the pilot. Step clear, Commander.'],
    ['Elias Rook','You shot him. Nami, look at me. He’d already turned on you.'],
    ['Kade','I know what I did. He trained at my academy. I used to sign the late passes for his class. Is the man by the ladder breathing?'],
    ['Elias Rook','His name was Kez Marr. No. I can’t feel anything. The stone’s here, under my knee.'],
    ['Kade','Take it. There’s a scientist out in the badlands who used to examine seizures for us. I still know the way to his station.'],
    ['Elias Rook','All right. I’ll be on your wing.']
  ]
};
function departureBrief(){
 if(!atDeparturePad())return p.port?'Launch to meet Kade on the Hearth apron.':'Meet Kade on the Hearth apron. Objective (N) → Dock (F3).';
 const s=p.mission.departure;
 if(!s)return 'Meet Kade beside your ship on the Hearth landing apron.';
 const action=s.onApron?'':'Concourse → Return to the ship. ';
 const last=s.line===departureDialogue(s).length-1;
 switch(s.room){
  case 'ledger':
   return (s.line>0?'The casualty roll says Greyfin went down five years ago. You flew with Strider yesterday. ':'Kade has a casualty report for you. ')+action+
    (last?'Read Kade’s flight plan.':'Read the report with Kade.');
  case 'reoffer':return 'Kade still needs a witness who flew with Greyfin. '+action+'Review her flight plan.';
  case 'offer':return 'Trace Greyfin to her last berth in Sunward. '+action+
   (s.message?'Tune the rescue cradle or go back to the flight plan.':'Sign the flight plan or decline and return later. The 7,000 cr is a proposed fee.');
  case 'decline':return 'Kade is holding the plan for you. '+action+'Finish the conversation to take independent work.';
  case 'accepted':return 'You agreed to trace Greyfin. '+action+'Collect your copy of the plan from Kade.';
  case 'witness':
   if(!s.line)return 'Kade is getting her flight bag. '+action+'Wait by the ship.';
   return 'Kez Marr survived Haven Seven. '+action+(last&&!s.question?'Ask how he found you or who wanted the stone.':'Hear his account before leaving.');
  case 'officer':return action+(last?'Stow Kez’s stone and return to the ship.':'Stay by the ladder and follow the exchange with the patrol officer.');
 }
}
function escapeBrief(){
 if(p.port){
  const clue=p.havenStone?.evidence==='ticket'?'You have half the buyer’s tailor ticket. ':
   p.havenStone?.evidence==='ladder'?'Another survivor identified your ship by a bent ladder rung. ':'';
  const stores=!p.bats&&!p.bots?'shield batteries or nanobots':!p.bats?'shield batteries':!p.bots?'nanobots':'';
  const reminder=stores&&ship().repairCapacity?' You have no '+stores+' left. Restock at Repairs before launch.':'';
  return clue+'Kez is dead and the officer had orders to take you too. The search for Greyfin has to wait. Launch with Kade to take the stone to a scientist in the badlands.'+reminder;
 }
 const s=p.mission.escapeFlight;
 const reason=s?.phase==='launch'?'Take Kez’s stone to the scientist in the badlands. ':
  s?.phase==='siege'?'The warrant closed Juniper. Kade is trying to get help at the academy ring. ':
  s?.phase==='rescue'?'Strider answered despite the warrant. The academy ring stays closed while the Resolute blocks it. ':'';
 return reason+escapeOrders().join(' ');
}
function atDeparturePad(){return step()?.briefing==='departure'&&p.port==='Manhattan'&&p.system==='New York'}
// A lead for an independent pilot, never an assigned waypoint. Leave
// manually plotted routes, other contracts and a pending dispatch alone.
function paleRescueLead(){
 if(p?.slot!=='classic'||p.chapter!==3||p.system!=='California'||!p.paleWatch||p.paleWatch.rescue||
    p.mission||p.departureBookmark||p.departureCourse||p.departureInvited||routeEnd||
    p.port||mode!=='flight'||flight.localCourse||flight.auto||flight.sequence||warp||transit)return;
 const work=currentStoryWork();
 if(work?.earned||work?.target==null||pilotWorth()>=work.target)return;
 const port=defenseStation();
 if(port&&dist(flight.pos,port.pos)<=12000&&canRouteToBerth(port)&&commissionResidents(port.name)?.length!==0)return port;
}
function departureHelmControl(){
 if(p?.slot!=='classic'||p.chapter!==3||p.mission||p.port||mode!=='flight'||warp||transit||flight.sequence||
    flight.dockingWait||flight.berthQueued||flight.gateQueued||heldDockOrder()||flight.localCourse||flight.auto)return;
 let e,label;
 if(!p.departureCourse){
  e=paleRescueLead();
  if(!e)return;
  label='Dock for rescue work';
 }else{
  e=obj();
  if(!e||!canRouteToBerth(e))return;
  if(p.system==='New York'){
   if(routeEnd||e!==invitedPort())return;
  }else if(routeEnd!=='New York'||!e.destination||e!==routeTarget())return;
  label='Route and dock · '+DisplayNames.text(e.name);
 }
 return {label,id:e.id,action:'departurehelm:'+p.system+'/'+e.id};
}
function departureIntervalOrders(){
 if(p?.slot!=='classic'||p.chapter!==3||p.mission)return null;
 const work=currentStoryWork();
 if(!p.departureBookmark&&!p.departureInvited&&!work?.earned){
  const left=(work?.target??rankThresholds[6])-pilotWorth();
  if(left>0&&(work?.target!=null||p.rank<7)){
   const title='Earn '+num(left)+' cr more in net worth for pilot rank 7.';
   if(atPaleWatch()&&!p.paleWatch.rescue&&commissionResidents(p.port)?.length!==0)return [title,'Kade is asking who sent Strider away. Dispatch → A borrowed suit · optional rescue.'];
   if(paleRescueLead())return [title,'Kade is asking who sent Strider away. Pale Reach has an unclaimed suit signal.'];
   return [title,'Kade is asking who sent Strider away · take contracts, trade cargo or sell salvage.'];
  }
 }
 const title=p.departureBookmark?'Return to Kade about her private flight plan.':'Meet Kade on the Hearth landing apron.';
 if(p.system==='New York'&&p.port==='Manhattan')return [title,'Concourse → Meet Kade by the ship'];
 if(p.departureCourse)return [title,p.port?'Launch to follow the plotted course.':
  'Objective (N) → Dock (F3) at '+(p.system==='New York'?'Hearth':'the marked gate')];
 if(p.port)return [title,'Dispatch → Plot a course to Hearth'];
 if(p.departureBookmark)return [title,'Dock and open Dispatch to plot the return to Hearth.'];
 return ['Listen for Kade’s private dispatch.','Stay in flight until the channel clears or dock and open Dispatch.'];
}
function waitingForDeparture(){return p.slot==='classic'&&p.chapter===3&&!p.departureInvited&&!p.departureBookmark&&belowDispatchRank(7)}
function plotDepartureCourse(){
 p.departureCourse=true;
 routeEnd=p.system==='New York'?null:'New York';
 if(routeEnd&&!chartedPath(p.system,routeEnd).length){
  const path=systemPath(p.system,routeEnd);
  learnPassagePath(path);p.knownSystems=[...new Set([...(p.knownSystems||[]),...path])];
 }
 const destination=routeTarget()||invitedPort();
 if(destination)focusId=objectiveId=destination.id;
}
function updateDepartureInvitation(dt){
 if(mode!=='flight'||p.slot!=='classic'||p.chapter!==3||p.mission||p.departureBookmark||p.departureCourse)return;
 if(!p.departureInvited){
  if(p.rank<7)return;
  p.departureWait=Math.min(7,(p.departureWait||0)+dt);
  if(p.departureWait<7||radio?.time>0||waitingForDeparture())return;
  delete p.departureWait;
  p.departureInvited=true;
  log('Private dispatch · Kade asked me to meet her by the ship on the Hearth landing apron.');
 }
 if(radio?.hearthPilot===p){
  if(radio.voiced?AudioDeck.isSpeaking():radio.time>0)return;
  plotDepartureCourse();notify('Course plotted · Hearth landing apron');save();return;
 }
 if(radio?.time>0)return;
 Art.cache('art/hearth-casualty-roll.webp');
 say(ClassicStory[3].steps[0].radio,undefined,1);
 radio.hearthPilot=p;radio.voiced=AudioDeck.isSpeaking();save();
}
function paleWorkLink(offers,postings){
 if(!atPaleWatch()||p.mission)return '';
 const search=offers.findIndex(job=>job.paleSearch);
 if(search>=0){
  const job=offers[search];
  return '<p>The rescue desk has one suit signal left. The woman it was issued to is already here.</p>'+
   button(job.title+' · '+num(job.reward)+' cr','commission:'+search,'act');
 }
 const flight=postings.findIndex(job=>job.patrolCall?.ward);
 if(flight<0)return '';
 const job=postings[flight];
 return '<p>Agnes and Jori are booked on '+esc(job.patrolCall.ship)+'. The ferry has two conflicting clearances.</p>'+
  button('Review ferry patrol · '+num(job.reward)+' cr','reviewferry:'+flight,'act');
}
function departureDispatch(workLink=''){
 if(waitingForDeparture())return '<article class="leftcard section"><span class="eyebrow">Independent flight</span><h2>Kade is asking who sent Strider away</h2><p>Trade, sell salvage or fly a contract. Kade will call on a clear channel at pilot rank 7.</p><p>'+esc(progressionSummary())+'</p>'+workLink+'</article>';
 const message=p.departureBookmark?'I still have the flight plan. Come back to the apron when you’re ready to trace Greyfin’s last berth with me.':ClassicStory[3].steps[0].radio.split(' — ')[1];
 return '<article class="leftcard section"><span class="eyebrow">Private dispatch · Nami Kade</span><h2>Hearth landing apron</h2><p>'+esc(message)+'</p>'+button(p.port==='Manhattan'?'Meet Kade by the ship':'Plot a course to Hearth','acceptstory','act primary')+'</article>';
}
function departureDialogue(s){
 if(s.room==='offer')return [];
 const lines=departureTalk[s.room].slice();
 if(s.room==='ledger'&&p.striderReply)lines.splice(2,0,p.striderReply==='duty'?departureTalk.captainDuty:departureTalk.captainFreedom);
 if(s.room==='witness'&&s.question){
  lines.push(departureTalk[s.question+'Question'],departureTalk[s.question+'Answer']);
  if(p.sunwardWitness==='saved')lines.push(departureTalk.milo);
 }
 return lines;
}
function departureShot(room,line){
 if(room==='offer'||room==='decline'||room==='accepted')return 'private-plan';
 if(room==='officer'){
  if(line===0)return 'officer-entrance';
  if(line<4)return 'pad-standoff';
  return line<7?'kade-reaction':'apron-aftermath';
 }
 if(room==='witness'&&line>0)return line===4?'stone-reveal':'kez-arrival';
 return 'casualty-roll';
}
const apronShotDescription={
 'private-plan':'The two pilots review the flight plan beneath the hangar canopy.',
 'casualty-roll':'Kade shows Rook the casualty ledger beside their ship.',
 'kez-arrival':'Kez Marr speaks to Rook beside the ship’s ladder.',
 'stone-reveal':'Kez opens his coat lining and shows Rook the violet stone in his palm.',
 'officer-entrance':'A uniformed patrol officer steps out of the hangar and raises his hand.',
 'kade-reaction':'Kade looks down beside the landing gear as Rook checks on Kez.',
 'pad-standoff':'Rook kneels beside Kez while Kade faces the patrol officer.',
 'apron-aftermath':'Kade and Rook crouch beside the landing gear with the stone.'
};
function hasOltMail(s){
 return s.room==='offer'&&p.paleWatch?.rescue&&!p.paleWatch.transfer&&!p.paleWatch.receiver;
}
function oltGreeting(){
 const {ferry,greeting}=p.paleWatch;
 // The ferry may fly after Rook tuned the cradle. Keep the original take.
 if(['wash','pie','ferry'].includes(greeting))return greeting;
 return !ferry?'wash':ferry.early?'pie':'ferry';
}
function oltLetter(greeting=oltGreeting()){
 const jori=oltLines['Jori Olt'];
 return [jori[greeting],jori.signal,jori.cradle];
}
function archivedOltLetter(){
 const w=p.paleWatch;
 if(!w?.rescue||w.transfer)return;
 // A message already heard is correspondence, even if Rook left the
 // cradle alone. Older saves only kept the take chosen when tuning.
 if(w.receiver)return oltLetter();
 if(['wash','pie','ferry'].includes(w.openedGreeting))return oltLetter(w.openedGreeting);
}
function replayOltMessage(key){
 const w=p.paleWatch;
 if(!w?.rescue||w.transfer)return;
 const inBook=mode==='menu'&&page==='log'||mode==='station'&&lastPortTab==='paleWatch'&&atPaleWatch();
 if(key==='phone'){
  const receipt=mode==='station'&&lastPortTab==='dispatch'&&atPaleWatch()&&p.lastFieldReport?.line===oltLines['Mina Olt'].phone;
  if(receipt||inBook)AudioDeck.playConversation('Mina Olt',[oltLines['Mina Olt'].phone]);
 }
 if(key==='mail'&&inBook){
  const letter=archivedOltLetter();
  if(letter)AudioDeck.playConversation('Jori Olt',letter);
 }
}
function oltMessage(){
 const strip=suitTaps.map(t=>{
  const x=12+t*160;
  return '<path d="M'+x+' 9l2 15 3 -10 6 -4 9 -1" fill="none" stroke="currentColor" stroke-width="2"/>';
 }).join('');
 return '<span class="eyebrow">Personal mail / Jori Olt</span><h2>Three taps, then wait</h2>'+
  oltLetter().map(line=>'<p>'+esc(line)+'</p>').join('')+
  '<aside class="timing-strip">Suit 16 · Valve telemetry'+
  '<svg class="suit-trace" viewBox="0 0 320 32" role="img" aria-label="Three pressure drops, a pause, then three more"><path d="M0 9h320M0 24h320" opacity=".25" stroke="currentColor"/>'+strip+'</svg>'+
  controlText('Fit this pattern to locate the nearest drifting lifeboat with Shift + N or Controls → Nav.')+'</aside>';
}
// Kez's account and the officer's arrival are acted beside the stairs.
let apronStage=null;
function clearApronPainting(){
 setBackdrop('');overlay.style.display='none';ui.className='hearth-meeting ashby-meeting';ui.querySelector('.dialogue-frame')?.remove();apronStage.live=true;
 // The same folding menu as the other live rooms leaves a phone's sky clear.
 const nav=ui.querySelector('.hearth-top>nav');
 if(nav){
  const open=globalThis.matchMedia?.('(max-height:560px), (max-width:870px)').matches?'':' open';
  nav.outerHTML='<details'+open+'><summary class="smallBtn">Menu</summary>'+nav.outerHTML+'</details>';
 }
}
function renderApron(dt){
 if(!apronStage.live){if(!stairsTalk.ready(apronStage.room))return;clearApronPainting()}
 stairsTalk.render(apronStage,dt);
}
function showDeparturePad(){
 const conversation=apronStage;apronStage=null;
 if(!atDeparturePad())return;
 clearTimeout(notify.timer);$('#toast').classList.remove('show');
 const s=p.mission.departure,lines=departureDialogue(s),[speaker,line]=lines[s.line]||[],last=s.line===lines.length-1;
 const witness=s.room==='witness',officer=s.room==='officer',offer=s.room==='offer';
 const shot=departureShot(s.room,s.line),art=Art.url('art/hearth-'+shot+'.webp');
 if((s.room==='ledger'||s.room==='reoffer')&&last)Art.cache('art/hearth-private-plan.webp');
 if(s.room==='accepted'&&last)Art.cache('art/hearth-kez-arrival.webp');
 if(witness||officer){
  const upcoming=departureShot(s.room,s.line+1);
  if(upcoming!==shot)Art.cache('art/hearth-'+upcoming+'.webp');
  if(witness&&s.question)Art.cache('art/hearth-officer-entrance.webp');
  stairsTalk.preload('officer');
 }
 let actions=button('Continue','departure:next','act primary');
 if((s.room==='ledger'||s.room==='reoffer')&&last)actions=button('Read Kade’s flight plan','departure:review','act primary');
 if(offer)actions=button('Sign the flight plan','departure:join','act primary')+button('Decline','departure:later');
 const mail=hasOltMail(s);
 if(mail)actions=s.message?button('Tune the rescue cradle','departure:tune','act primary')+button('Back to flight plan','departure:close'):
   actions+button('Message from Jori Olt','departure:message');
 if(mail&&s.message&&prefs.voice)actions+=button('Listen again','departure:listen','smallBtn');
 if(mail&&s.message)actions+=button('Play valve signal','departure:signal','smallBtn');
 if(s.room==='decline'&&last)actions=button('Return to the concourse','departure:next','act primary');
 if(witness&&last&&!s.question)actions=button(departureTalk.ledgerQuestion[1],'departure:ledger')+button(departureTalk.buyerQuestion[1],'departure:buyer');
 if(officer&&last)actions=button('Stow the stone and return to the ship','departure:leave','act primary');
 s.onApron=true;
 mode='station';page='station';lastPortTab='departure';setBackdrop('dock');
 if(offer&&railEvidenceAvailable()){
  if(s.railOpen){showRailOrder(art);return}
  if(!s.message)actions+=button(p.bunkRail?.copy?'Read the fitter’s order':p.bunkRail?'Finish the pencil rubbing':'Examine the watch sheet','departure:paper','act');
 }
 if(offer)backdrop.style.backgroundImage='linear-gradient(0deg,#051018 0%,transparent 42%),url("'+art+'")';
 ui.className=offer?'hearth-meeting apron-offer':'hearth-meeting dialogue-stage departure-apron';
 const frame=offer?'':'<img class="dialogue-frame" data-shot="'+shot+'" src="'+art+'" alt="'+esc(apronShotDescription[shot])+'">';
 const name=speaker==='Freeport survivor'?'Kez Marr':speaker;
 const slip=s.room==='ledger'&&s.line===0&&p.greyfinTrace?.signed?'<aside class="timing-strip">I lay the patrol strip beside the casualty roll. Strider signed it yesterday. According to Records, his hand has been still for five years.</aside>':
  s.room==='ledger'&&s.line===1?paleWatchEvidence():
  offer&&p.paleWatch?.receiver?'<aside class="timing-strip">'+controlText('Rescue cradle tuned · Shift + N or Controls → Nav to locate a lifeboat.')+'</aside>':
  witness&&s.line===4&&p.paleWatch?.rescue&&!p.paleWatch.transfer?
   '<aside class="timing-strip">The stitches are as long as the ones in Jori’s cuff. Somebody had to do this in a hurry.</aside>':'';
 const details=offer?'<span class="eyebrow">Private flight plan · Nami Kade</span><h2>Trace the Greyfin</h2><dl><dt>Objective</dt><dd>Fly with Kade to Sunward. Trace the cruiser from its last recorded berth near Copper Reach.</dd><dt>Flight intelligence</dt><dd>Threat level unknown. Concord Security has issued no briefing for this flight.</dd><dt>Proposed fee</dt><dd>7,000 credits</dd></dl>':'<span class="eyebrow">'+esc(name)+'</span><p>'+esc(line)+'</p>';
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Hearth spaceport</span><h1>Landing apron</h1></div><nav>'+button('Concourse','dock:concourse','smallBtn')+button('Flight menu','pause','smallBtn')+'</nav></header>'+frame+'<section class="hearth-dialogue">'+(mail&&s.message?oltMessage():details)+slip+'<div class="actions">'+actions+'</div></section>';
 if((officer||witness)&&stairsTalk.acted(line)){
  apronStage=stairsTalk.open(officer?'officer':'kez',speaker,line,conversation);
  // Keep the painting up until everybody can be drawn.
  if(stairsTalk.ready(apronStage.room)){if(!conversation?.live)cutPicture();clearApronPainting()}
 }
 ensurePadFocus();
 if(offer){
  AudioDeck.stopVoice();
  if(mail&&s.message){
   p.paleWatch.openedGreeting=oltGreeting();
   AudioDeck.playConversation('Jori Olt',oltLetter());
  }
 }else AudioDeck.speak(line,speaker);
 save();
}
function departureAction(key){
 if(mode!=='station'||!atDeparturePad())return;
 if(key==='open'){showDeparturePad();return}
 if(lastPortTab!=='departure')return;
 const s=p.mission.departure,last=s.line===departureDialogue(s).length-1;
 if(s.room==='offer'&&!s.message&&railEvidenceAvailable()&&(key==='paper'||s.railOpen)){
  railOrderAction(s,key);return;
 }
 if(hasOltMail(s)){
  if(s.message){
   if(key==='signal'){
    AudioDeck.stopConversation();
    playSuitValve();
    const trace=ui.querySelector('.suit-trace');
    if(trace&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
     trace.querySelectorAll('path[fill]').forEach((pulse,i)=>{
      pulse.getAnimations().forEach(a=>a.cancel());
      pulse.animate([{stroke:'#fff',strokeWidth:4},{stroke:'currentColor',strokeWidth:2}],{duration:200,delay:suitTaps[i]*1000});
     });
    }
    return;
   }
   if(key==='listen'){AudioDeck.playConversation('Jori Olt',oltLetter());return}
   if(key!=='tune'&&key!=='close')return;
   if(key==='tune'){
    playSuitValve();
    p.paleWatch.greeting=oltGreeting();
    delete p.paleWatch.openedGreeting;
    p.paleWatch.receiver=true;
    log('Suit 16 · Tuned my rescue cradle to Jori’s valve signal. Shift + N or Controls → Nav to locate a lifeboat.');
   }
   delete s.message;showDeparturePad();return;
  }
  if(key==='message'){s.message=true;showDeparturePad();return}
 }
 if(key==='next'&&s.room==='officer'&&[0,3].includes(s.line))sound('laser');
 if(key==='review'&&last&&['ledger','reoffer'].includes(s.room)){s.room='offer';s.line=0}
 else if(key==='join'&&s.room==='offer'){
  setHearthSecurityStanding(-60);s.room='accepted';s.line=0;log('Signed · Kade’s private flight plan to trace Greyfin in Sunward. Proposed fee 7,000 cr.');
 }else if(key==='later'&&s.room==='offer'){
  s.room='decline';s.line=0;log('Declined · Kade will hold the flight plan on the Hearth apron.');
 }else if(key==='next'&&s.room==='decline'&&last){
  p.departureBookmark={room:'reoffer',line:0};p.mission=null;routeEnd=null;objectiveId=null;AudioDeck.stopVoice();stationPage('concourse');save();return;
 }else if(key==='next'&&s.room==='accepted'&&last){s.room='witness';s.line=0}
 else if(key==='next'&&s.room!=='offer'&&!last)s.line++;
 else if(['buyer','ledger'].includes(key)&&s.room==='witness'&&!s.question&&last){s.question=key;s.line++}
 else if(key==='next'&&s.room==='witness'&&s.question&&last){s.room='officer';s.line=0}
 else if(key==='leave'&&s.room==='officer'&&last){
  p.havenStone={witness:'Kez Marr',evidence:s.question==='buyer'?'ticket':'ladder'};
  recordKezTicket();
  log(s.question==='buyer'?'Hearth · Kez Marr left me the stone and half the buyer’s tailor ticket.':'Hearth · Kez Marr identified my ladder from a description by another Haven survivor. I have his stone.');
  AudioDeck.stopVoice();progressStage();stationPage('concourse');save();return;
 }else return;
 showDeparturePad();
}

// The watch is frozen before the ships enter the repair yard. The figures
// on this sheet must still agree with it after repairs, deferral or reload.
function railEvidenceAvailable(){
 const watch=p.paleWatch;
 return ['yard','control'].includes(watch?.copy)&&watch.hulls?.cruiser0>0;
}
function railShips(){
 const hulls=p.paleWatch.hulls;
 return ['Greyfin','Downriver','Mercer'].map((name,i)=>({name,hull:hulls['cruiser'+i],i}))
  .filter(row=>Number.isFinite(row.hull)).sort((a,b)=>a.hull-b.hull||a.name.localeCompare(b.name));
}
function railOrderLines(){
 const hull=p.paleWatch.hulls.cruiser0;
 const tie=railShips().some(row=>row.i!==0&&row.hull===hull);
 return ['Yesterday   /   Cruiser '+(tie?'G——':'———')+'   /   '+hull+'% hull',
  'Brass hooks for the bunk rail',
  'Keep the old plates.   L. Orr'];
}
function railOrderNote(){
 return 'Greyfin came in at '+p.paleWatch.hulls.cruiser0+'% hull. The order for brass hooks came through yesterday. Records says the ship went down five years ago. '+
  (p.bunkRail.copy==='signed'?'Kade kept the signature. She can find the fitter, but so can anyone who takes her bag.':
  'I tore off the name. Kade can show the order to anyone now. She can’t ask the fitter who placed it.');
}
function railOrderLog(){
 if(!p.bunkRail?.copy||!railEvidenceAvailable())return '';
 return '<details class="section"><summary>Hearth · The brass hooks</summary><p>'+railOrderNote()+'</p><p>'+bunkHookNote()+'</p></details>';
}
function bunkHookNote(){
 if(!p.bunkRail?.found)return p.bunkRail?.stamp?
  'G.47, punched into the back. The G went in twice. Was the deck moving? If that’s a bunk number, why did they want the old plates back?':
  'A brass sample was clipped to the backing sheet. There’s a 47 on the face. I can feel a burr on the back. Turn it over.';
 if(p.bunkRail.stamp)return p.bunkRail.copy==='signed'?
  'Orr wrote back to Kade. He double-struck every G in the batch. I found the same little crescent of brass on the empty hook above Strider’s bunk. G.47. His plate was in his pocket.':
  'I knew the double strike before I saw the number. G.47, just like the sample. Strider slipped his plate into his pocket. The fitter’s name stayed out of it.';
 return p.bunkRail.copy==='signed'?
  'Orr wrote back to Kade. The G was for Greyfin. On the rail above bunk 47 there’s an empty hook. Strider’s plate is in his pocket.':
  'Nobody had to answer for making the hooks. When Strider took his plate down I turned the sample over. Same stamp as the empty hook above his bunk. G.47.';
}
function railOrderAction(s,key){
 if(key==='paper'){
  s.railOpen=true;p.bunkRail??={marks:0};
 }else if(key==='fold')delete s.railOpen;
 else if(key==='inspect'&&p.bunkRail?.copy){
  notebookGroup='artifact';notebookChoice=JSON.stringify(['artifact','bunk-hook']);openPage('notebook');
  $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});return;
 }else{
  const r=p.bunkRail;
  if(!s.railOpen||!r||r.copy)return;
  if(/^shade[012]$/.test(key)&&r.marks!==7){
   const bit=1<<Number(key.at(-1));if(r.marks&bit)return;
   r.marks|=bit;
  }else if(r.marks===7&&!r.matched&&/^hull[012]$/.test(key)){
   const row=railShips().find(row=>row.i===Number(key.at(-1)));
   if(!row||!row.hull)return;
   if(row.i===0){r.matched=true;delete r.miss}
   else r.miss=row.i;
  }else if(r.matched&&['signed','torn'].includes(key)){
   r.copy=key;log('Hearth · '+railOrderNote());
   recordObservation('artifact','bunk-hook','Brass bunk hook','Hearth · Landing apron');
  }else return;
 }
 showDeparturePad();
}
function showRailOrder(art){
 const r=p.bunkRail,complete=r.marks===7;
 const rows=railOrderLines().map((line,i)=>{
  const redacted=i===2&&r.copy==='torn',shaded=r.marks&(1<<i);
  const ink=redacted?'Keep the old plates.':line;
  return '<button type="button" class="rail-row'+(shaded?' shaded':'')+(redacted?' torn':'')+'" data-action="departure:shade'+i+'" '+
   (shaded?'disabled':'aria-label="Shade line '+(i+1)+'"')+'><span>'+ink+'</span></button>';
 }).join('');
 const action=(label,key)=>button(label,'departure:'+key,'act');
 const pencil=p.eyelet?.choice==='pocket'?'Strider’s pencil':'Kade’s pencil';
 let text=(p.paleWatch.copy==='control'?'My copy of the watch register has dents on the back.':'I kept the backing sheet when the carbon went out with the freight. There are dents in it.')+
  ' Somebody wrote on the page above it. Drag '+pencil+' down the lines or tap each one to see what they wrote.';
 let actions='';
 if(r.copy){
  text=railOrderNote()+' A brass sample was clipped to the sheet.';
  actions=action('Inspect the hook','inspect');
 }
 else if(r.matched){
  text='Greyfin. Five years after she sank, somebody on board still wanted those hooks. The fitter signed the order. If we leave the name on, Kade can trace it. So can the patrol.';
  actions=action('Give Kade the signed sheet','signed')+action('Tear off the name','torn');
 }else if(complete){
  const ships=railShips(),miss=ships.find(row=>row.i===r.miss);
  text=miss?(miss.hull===p.paleWatch.hulls.cruiser0?'Two ships came in with the same damage. The first letter survived.':
    miss.name+' came in at '+miss.hull+'%. Check the figure after the ship’s name.'):'Compare the order with the relief register. Which cruiser sent for the hooks?';
  actions=ships.map(row=>button(row.name+' · '+(row.hull?row.hull+'%':'Missing'),'departure:hull'+row.i,'act','',!row.hull)).join('');
 }
 backdrop.style.backgroundImage='linear-gradient(#03101980,#031019d9),url("'+art+'")';
 ui.className='hearth-meeting rail-study';
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Hearth · Landing apron</span><h1>The brass hooks</h1></div>'+
  '<nav>'+button('Concourse','dock:concourse','smallBtn')+button('Flight menu','pause','smallBtn')+'</nav></header>'+
  '<section class="rail-page"><div class="rail-paper"><header>Pale Reach<span>Yard · Fittings</span></header>'+
  '<div class="rail-rubbing">'+rows+'</div><footer>Stores &nbsp; / &nbsp; second sheet <b>RECEIVED</b></footer></div></section>'+
  '<section class="hearth-dialogue"><span class="eyebrow">'+(r.copy?'Pilot log':r.matched?'The signature':complete?'Relief register':'Pencil rubbing')+'</span>'+
  '<p role="status">'+text+'</p><div class="actions">'+actions+action('Back to flight plan','fold')+'</div></section>';
 if(!complete)bindRailPencil(ui.querySelector('.rail-rubbing'),r);
 ensurePadFocus();save();
}
function bindRailPencil(sheet,r){
 if(!sheet)return;
 let pointer=null,previous;
 const rub=e=>{
  const rows=sheet.querySelectorAll('.rail-row');
  const y=e.clientY;
  rows.forEach((row,i)=>{
   const box=row.getBoundingClientRect();
   if(Math.max(previous,y)<box.top||Math.min(previous,y)>box.bottom)return;
   if(!(r.marks&(1<<i))){
    r.marks|=1<<i;
    row.classList.add('shaded');row.removeAttribute('aria-label');
   }
  });
  previous=y;
 };
 sheet.onpointerdown=e=>{
  if(pointer!==null||e.button!==0)return;
  pointer=e.pointerId;previous=e.clientY;
  sheet.setPointerCapture(pointer);rub(e);
 };
 sheet.onpointermove=e=>{if(e.pointerId===pointer)rub(e)};
 sheet.onpointerup=sheet.onpointercancel=sheet.onlostpointercapture=e=>{
  if(pointer!==e.pointerId)return;
  pointer=null;
  if(sheet.isConnected&&p.bunkRail===r&&p.mission?.departure?.railOpen)showDeparturePad();
 };
}
