'use strict';

const departureTalk={
  ledger:[
    ['Kade','Look at the date on that sheet. I asked Records where Strider took the Greyfin after the relief. This is what they sent back.'],
    ['Elias Rook','Lost with all hands. Five years ago. Nami, we had supper with him yesterday.'],
    ['Kade','I went to ask Ashby who arranged his shipment. There was fresh paint on his cell door. The guards let me search it myself. Nobody on duty remembered taking a prisoner.'],
    ['Elias Rook','You waited on the receiving deck until somebody signed. What happened to your copy?'],
    ['Kade','It was paper. They can clear the entry from a machine. They still have to come and get the paper from me.'],
    ['Kade','I want to trace Greyfin back to her last berth in Sunward. I need someone who flew beside her to come with me. Will you?']
  ],
  captainDuty:['Elias Rook','I asked him whose orders I’d have to follow. How do you strike a whole ship off the books and still get orders to her bridge?'],
  captainFreedom:['Elias Rook','Strider gave me a civilian frequency. I tried it this morning. All I got was a little click like somebody had picked up.'],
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
    ['Shear One','Hands away from the coat. By order of the Concord executive, trafficking in artifacts carries a field sentence.'],
    ['Elias Rook','Kez! Nami, call a medic. He was showing me something. He hadn’t even let go of it.'],
    ['Kade','Officer, put him in my custody. I will take his statement and I will answer for it in court. Give me your name.'],
    ['Shear One','My orders include the pilot. Step clear, Commander.'],
    ['Elias Rook','You shot him. Nami, look at me. He’d already turned on you.'],
    ['Kade','I know what I did. He trained at my academy. I used to sign the late passes for his class. Is the man by the ladder breathing?'],
    ['Elias Rook','His name was Kez Marr. No. I can’t feel anything. The stone’s here, under my knee.'],
    ['Kade','Take it. There’s a scientist out in the badlands who used to examine seizures for us. I still know the way to his station.'],
    ['Elias Rook','All right. I’ll be on your wing.']
  ]
};
function atDeparturePad(){return step()?.briefing==='departure'&&p.port==='Manhattan'&&p.system==='New York'}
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
function departureDispatch(){
 if(waitingForDeparture())return '<article class="leftcard section"><span class="eyebrow">Independent flight</span><h2>Kade is tracing the Greyfin</h2><p>Local contracts, cargo sales and salvage count toward pilot rank 7.</p><p>'+esc(progressionSummary())+'</p></article>';
 return '<article class="leftcard section"><span class="eyebrow">Private dispatch · Nami Kade</span><h2>Hearth landing apron</h2><p>'+esc(ClassicStory[3].steps[0].radio.split(' — ')[1])+'</p>'+button(p.port==='Manhattan'?'Meet Kade by the ship':'Plot a course to Hearth','acceptstory','act primary')+'</article>';
}
function departureDialogue(s){
 const lines=departureTalk[s.room].slice();
 if(s.room==='ledger'&&p.striderReply)lines.splice(2,0,p.striderReply==='duty'?departureTalk.captainDuty:departureTalk.captainFreedom);
 if(s.room==='witness'&&s.question){
  lines.push(departureTalk[s.question+'Question'],departureTalk[s.question+'Answer']);
  if(p.sunwardWitness==='saved')lines.push(departureTalk.milo);
 }
 return lines;
}
function showDeparturePad(){
 if(!atDeparturePad())return;
 clearTimeout(notify.timer);$('#toast').classList.remove('show');
 const s=p.mission.departure,lines=departureDialogue(s),[speaker,line]=lines[s.line],last=s.line===lines.length-1;
 const ledger=s.room==='ledger',witness=s.room==='witness';
 const artwork=ledger?'hearth-casualty-roll':witness?'hearth-artifact':'hearth-pad-standoff';
 if(s.line===0&&(ledger||witness))Art.cache('art/'+(ledger?'hearth-artifact':'hearth-pad-standoff')+'.webp');
 let actions=button('Continue','departure:next','act primary');
 if(ledger&&last)actions=button('Fly with Kade','departure:join','act primary')+button('Finish business here first','departure:later');
 if(witness&&last&&!s.question)actions=button(departureTalk.ledgerQuestion[1],'departure:ledger')+button(departureTalk.buyerQuestion[1],'departure:buyer');
 if(!ledger&&!witness&&last)actions=button('Stow the stone and return to the ship','departure:leave','act primary');
 mode='station';page='station';lastPortTab='departure';setBackdrop('dock');
 backdrop.style.backgroundImage='linear-gradient(0deg,#051018 0%,transparent 42%),url("'+Art.url('art/'+artwork+'.webp')+'")';
 ui.className='hearth-meeting';
 const name=speaker==='Freeport survivor'?'Kez Marr':speaker==='Shear One'?'Concord patrol officer':speaker;
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Hearth spaceport</span><h1>Landing apron</h1></div><nav>'+button('Concourse','dock:concourse','smallBtn')+button('Flight menu','pause','smallBtn')+'</nav></header><section class="hearth-dialogue"><span class="eyebrow">'+esc(name)+'</span><p>'+esc(line)+'</p><div class="actions">'+actions+'</div></section>';
 ensurePadFocus();AudioDeck.speak(line,speaker);save();
}
function departureAction(key){
 if(mode!=='station'||!atDeparturePad())return;
 if(key==='open'){showDeparturePad();return}
 if(lastPortTab!=='departure')return;
 const s=p.mission.departure,last=s.line===departureDialogue(s).length-1;
 if(key==='next'&&s.room==='officer'&&[0,3].includes(s.line))sound('laser');
 if(key==='next'&&!last)s.line++;
 else if(key==='later'&&s.room==='ledger'&&last){
  p.departureBookmark={...s};p.mission=null;routeEnd=null;objectiveId=null;AudioDeck.stopVoice();stationPage('concourse');save();return;
 }else if(key==='join'&&s.room==='ledger'&&last){s.room='witness';s.line=0}
 else if(['buyer','ledger'].includes(key)&&s.room==='witness'&&!s.question&&last){s.question=key;s.line++}
 else if(key==='next'&&s.room==='witness'&&s.question&&last){s.room='officer';s.line=0}
 else if(key==='leave'&&s.room==='officer'&&last){
  p.havenStone={witness:'Kez Marr',evidence:s.question==='buyer'?'ticket':'ladder'};
  log(s.question==='buyer'?'Hearth · Kez Marr left me the stone and half the buyer’s tailor ticket.':'Hearth · Kez Marr identified my ladder from a description by another Haven survivor. I have his stone.');
  AudioDeck.stopVoice();progressStage();stationPage('concourse');save();return;
 }else return;
 showDeparturePad();
}
