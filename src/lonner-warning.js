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
    ['Bartender','If it’s Nami you’re looking for, you just missed her. I’ve still got her change sitting here.'],
    ['Elias Rook','Somebody from Haven was out on the apron. Did he come in through here? Gray coat, favoring one leg.'],
    ['Bartender','I saw a coat go by the kitchen window. I kept washing my glasses. Sometimes all a man wants is to get to the street.'],
    ['Elias Rook','Did Kade leave a number?'],
    ['Bartender','A place. The terraforming station on California Minor. Said you’d know why she couldn’t say it on an open channel. Want something for the ride?'],
    ['Elias Rook','I’d better get going. Keep the change for her. She’ll come looking for it.']
  ]
};
const warningMemory={
  faces:['Silas Lonner','That little girl and her father made it off the ward. I heard her counting the steps again. That was how I knew.'],
  windows:['Silas Lonner','The one you could see the stars through. They showed me a print of it in the ward and asked me to mark the empty sky. Somebody else saw it too.']
};
const witnessReport={
  silence:['Elias Rook','Milo Rell sent his clearance. I heard the acknowledgment. They fired anyway. I’ve got the time and the flight numbers.'],
  saved:['Elias Rook','I got Milo Rell clear of three Navy ships. He’s carrying part of the Haven ledger. If we put his name in your report, they’ll be waiting when he lands.'],
  answer:['Kade','Use my personal receiver. I’ll keep the original with your signature. Nobody gets to correct a time stamp on your behalf.']
};
function atWillardMeeting(){
  const st=step();return !!st?.willardMeeting&&p.system===st.system&&p.port===st.targetName;
}
function warningDialogue(room){
  if(room==='moon'){
    const lines=currentDef().scenes.map(frame=>[frame.speaker,frame.line,frame.bulletin]),account=witnessReport[p.sunwardWitness];
    if(account)lines.splice(1,0,account,witnessReport.answer);
    return lines;
  }
  const lines=warningRooms[room].slice(),memory=warningMemory[p.ashbyQuestion];
  if(room==='apron'&&memory)lines.splice(5,0,memory);
  return lines;
}
function warningInvitation(){
  if(!atWillardMeeting())return '';
  const moon=step().willardMeeting==='moon',bar=p.mission.warningRoom==='bar';
  const label=moon?'Meet Kade at the terraforming station':bar?'Ask the bartender about Kade':'Speak to Lonner on the apron';
  return '<article class="leftcard section"><span class="eyebrow">Kade’s rendezvous</span><h2>'+label+'</h2>'+button('Continue','warning:open','act primary')+'</article>';
}
function openWarningRoom(){
  if(!atWillardMeeting())return;
  const m=p.mission;
  const moon=step().willardMeeting==='moon',room=moon?'moon':m.warningRoom||'apron';
  const lines=warningDialogue(room),i=m.warningLine||0,[speaker,line]=lines[i],bar=room==='bar';
  if(moon&&lines[i][2])p.lonnerBulletin=true;
  mode='station';page='station';lastPortTab='warning';
  setBackdrop(bar||moon?'bar':'dock');
  const art=moon?'sunward-briefing':bar?'hearth-bar':'hearth-apron-warning';
  backdrop.style.backgroundImage='linear-gradient(0deg,#051018 0%,transparent 45%),url("'+Art.url('art/'+art+'.webp')+'")';
  ui.className='hearth-meeting';
  const next=i<lines.length-1?'Continue':moon?'Take the convoy assignment':bar?'Plot the rendezvous':'Go to the arrivals bar';
  ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">'+esc(moon?DisplayNames.text('California Minor'):'Hearth spaceport')+'</span><h1>'+(moon?'Terraforming station':bar?'Arrivals bar':'Landing apron')+
    '</h1></div><nav>'+button('Concourse','dock:concourse','smallBtn')+button('Flight menu','pause','smallBtn')+'</nav></header>'+
    '<section class="hearth-dialogue"><span class="eyebrow">'+esc(speaker)+'</span><p>'+esc(DisplayNames.text(line))+'</p>'+
    '<div class="actions">'+button(next,'warning:next','act primary')+(moon?button('Take other work first','warning:later','act'):'')+'</div></section>';
  ensurePadFocus();AudioDeck.speak(line,speaker);save();
}
function warningAction(key){
  if(mode!=='station'||!atWillardMeeting())return;
  if(key==='open'){openWarningRoom();return}
  if(lastPortTab!=='warning')return;
  const m=p.mission,moon=step().willardMeeting==='moon',room=moon?'moon':m.warningRoom||'apron',last=warningDialogue(room).length-1;
  if(key==='later'&&moon){
    p.willardBookmark={step:m.step,line:m.warningLine||0};p.mission=null;objectiveId=null;routeEnd=null;
    AudioDeck.stopVoice();stationPage('bar');save();return;
  }
  if(key!=='next')return;
  if((m.warningLine||0)<last)m.warningLine=(m.warningLine||0)+1;
  else if(room==='apron'){
    m.warningRoom='bar';m.warningLine=0;log('Hearth apron · Lonner escaped the ward. He warned me to leave Concord space.');
  }else{
    AudioDeck.stopVoice();delete m.warningRoom;delete m.warningLine;progressStage();stationPage('concourse');save();return;
  }
  openWarningRoom();
}

function awaitingKade(){
  return p.slot==='classic'&&p.chapter===2&&!p.willardBookmark&&!p.willardInvited&&belowDispatchRank(5);
}
function kadeMeeting(){
  return ClassicStory[2].steps[p.willardBookmark?.step||0];
}
function plotKadeMeeting(){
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
