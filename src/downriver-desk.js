// Ward's night watch. The drill sheet gives the wrong berths. Only the pilot's
// flight record can say what happened after a boat left the ship.
const nightListLines={
 open:'That list on the wall is for boat drill. Three people changed places that night. I’ve got their families on the line at Hearth.',
 rail:'I saw Pella catch the key on the rail. She was still on deck when the first boat pulled away.',
 knot:'Lew cast off Pella’s boat. He could tie that knot with one hand. His dad taught Captain Rusk the same way.',
 key:'Fara threw the bakehouse key back through the hatch of the first boat. Said the morning shift would need it at six.',
 again:'Hold the line. Who was still on deck to cast off the next boat?',
 clear:'All three through. Let me give them the line. They can tell their people themselves.',
 search:'I’ll take the search calls here. Write down the name of the boat, and keep the line free for the families.'
};

const nightListCrew=[
 {name:'Pella Hart',job:'Deck hand',clue:'rail',boat:1,
  reply:'Pella’s brother put his little boy on the phone. He’d been told his aunt had a key to a whole bakery. Could she bring him the end of a loaf? The end with the bubbles in it.',
  trace:'Her brother wants the search crew to know she has a brass key on a blue cord. The name on her oilskins is his.'},
 {name:'Lew Pace',job:'Rigger',clue:'knot',boat:2,
  reply:'Lew’s father only wanted to know if the knot came loose first pull. “Of course it did,” said Lew. They stayed on the line another nine minutes.',
  trace:'His father drew the knot Lew uses on a tow. The search crew have a copy in case they find a raft tied on behind a boat.'},
 {name:'Fara Teel',job:'Night cook',clue:'key',boat:0,
  reply:'Fara asked if they’d got in at six. Her wife had to tell her about the ship all over again. I heard her put the kettle on. She stayed with Fara till it boiled.',
  trace:'Her wife has moved the telephone into the kitchen. She’ll be there all night. Ring twice and let it go, then ring again.'}
];
function nightListAvailable(){
 const boats=p.downriverBoats;
 return p.slot==='classic'&&p.chapter>=11&&p.wardRecorder==='Vigil'&&
  Array.isArray(boats?.escaped)&&Array.isArray(boats?.lost);
}
function nightListHome(){return p.port==='Manhattan'&&p.system==='New York'}
function atNightList(){return nightListAvailable()&&(nightListHome()||p.port===ferryName)}
function nightListMessage(s,returns){
 if(s.sent)return returns.every(r=>r.status==='clear')?'clear':'search';
 return s.missed?'again':'open';
}
function nightListNext(){
 const s=p.downriverDesk;
 if(!s?.sent)return 'Match the three names to the boats before anyone calls home. Ward left three recordings.';
 if(s.read===7)return 'All three replies are in my pilot log.';
 return 'Collect the replies at Hearth passenger enquiries. '+(3-nightListCrew.filter((_,i)=>s.read&(1<<i)).length)+' waiting.';
}
function nightListInvitation(){
 if(!atNightList()||p.downriverDesk?.read===7)return '';
 return '<article class="leftcard section"><span class="eyebrow">Downriver · Passenger enquiries</span><h2>The night list</h2><p>'+
  nightListNext()+'</p>'+button('Open the night list','nightList:start','act')+'</article>';
}
function nightListReport(i,returns){
 const crew=nightListCrew[i],boat=returns[crew.boat];
 const result={clear:'Through the gate',lost:'Boat lost · Search open',unknown:'Record incomplete · Check requested'}[boat.status];
 const note=boat.status==='clear'?crew.reply:crew.trace;
 return '<h3>'+crew.name+' · '+boat.name+'</h3><b>'+result+'</b>'+
  (p.downriverDesk.read&(1<<i)?'<p>'+note+'</p>':'');
}
function nightListLog(){
 if(!nightListAvailable())return '';
 const s=p.downriverDesk,returns=downriverReturns();
 return '<details class="section" id="night-list"><summary>Downriver · The night list</summary><p>'+nightListNext()+'</p>'+
  (s?.sent?nightListCrew.map((_,i)=>nightListReport(i,returns)).join(''):
   '<p>Passenger enquiries · Night Ferry or Hearth concourse</p>'+nightListCrew.map(({clue},i)=>s?.heard&(1<<i)?'<p>'+nightListLines[clue]+'</p>':'').join(''))+'</details>';
}
function nightListDesk(){
 const s=p.downriverDesk;
 if(!atNightList()||!s)return button('Concourse','dock:concourse');
 const returns=downriverReturns();
 const line=nightListLines[nightListMessage(s,returns)];
 let html='<article class="night-list"><header><div><span class="eyebrow">Downriver &nbsp; / &nbsp; Passenger enquiries</span><h2>The night list</h2></div>'+
  button('Concourse','dock:concourse','smallBtn')+'</header><div class="night-message"><p>“'+line+'”</p>'+button('Play Ward’s message','nightList:play','smallBtn')+'</div>';
 if(s.sent){
  html+='<p>'+nightListNext()+'</p>';
  for(const [i,person] of nightListCrew.entries()){
   html+='<section id="night-read'+i+'">'+nightListReport(i,returns)+(nightListHome()&&!(s.read&(1<<i))?
    button('Read the reply for '+person.name,'nightList:read'+i,'act primary'):'')+'</section>';
  }
 }else{
  html+='<p>Open each recording. Assign one person to each boat in launch order. Check the list before it goes to Hearth.</p>'+
   '<ol class="night-boats">'+returns.map(({name,status})=>'<li>'+name+'<small>'+({clear:'Through',lost:'Boat lost',unknown:'No record'})[status]+'</small></li>').join('')+'</ol>';
  for(const [i,person] of nightListCrew.entries()){
   const heard=s.heard&(1<<i);
   html+='<section id="night-hear'+i+'"><div class="night-row"><h3>'+person.name+' <small>'+person.job+'</small></h3>'+
    button(heard?'Replay':'Listen','nightList:hear'+i,'smallBtn',(heard?'Replay':'Listen to')+' Ward on '+person.name)+'</div>';
   if(heard)html+='<p>'+nightListLines[person.clue]+'</p><div class="night-switches">'+returns.map(({name},j)=>
    '<button type="button" aria-label="'+person.name+' on '+name+'" aria-pressed="'+(s.seats[i]===j)+'" data-action="nightList:set'+i+j+'">'+(j+1)+' · '+name+'</button>').join('')+'</div>';
   html+='</section>';
  }
  const ready=s.heard===7&&!s.seats.includes(null);
  html+='<footer>'+button('Check and send','nightList:send','act primary','',!ready)+
   '<span role="status">'+(s.missed?'Nothing sent. '+nightListLines.again:s.seats.filter(n=>n!==null).length+' of 3 assigned')+'</span></footer>';
 }
 return html+'</article>';
}
function nightListAction(key){
 if(mode!=='station'||!atNightList())return;
 let s=p.downriverDesk,line;
 if(key==='start'&&lastPortTab==='concourse'){
  if(!s){p.downriverDesk={heard:0,seats:[null,null,null],read:0};line='open'}
 }else if(lastPortTab!=='nightList'||!s)return;
 else if(key==='play')line=nightListMessage(s,downriverReturns());
 else if(s.sent){
  if(!nightListHome()||!/^read[0-2]$/.test(key))return;
  const bit=1<<Number(key[4]);
  if(s.read&bit)return;
  s.read|=bit;
  if(s.read===7)log('Hearth · I put all three replies in my book.');
 }else if(/^hear[0-2]$/.test(key)){
  const i=Number(key[4]);s.heard|=1<<i;line=nightListCrew[i].clue;
 }else if(/^set[0-2][0-2]$/.test(key)){
  const i=Number(key[3]),j=Number(key[4]);
  if(!(s.heard&(1<<i)))return;
  // Moving a plug frees the old socket. Never silently assign the displaced name.
  s.seats=s.seats.map((seat,k)=>k===i?j:seat===j?null:seat);s.missed=false;
 }else if(key==='send'&&s.heard===7&&s.seats.every(Number.isInteger)){
  s.missed=!nightListCrew.every((person,i)=>s.seats[i]===person.boat);
  if(!s.missed){s.sent=true;log('Downriver · Sent the corrected night list to Hearth.')}
  line=nightListMessage(s,downriverReturns());
 }else return;
 if(key!=='play'){
  const scroll=ui.querySelector('.panelmain')?.scrollTop||0;
  save();stationPage('nightList');
  if(key!=='start'&&!(key==='send'&&s.sent)){
   const panel=ui.querySelector('.panelmain');if(panel)panel.scrollTop=scroll;
   // Each expanded recording and each handwritten reply grows below the
   // key that opened it. Bring the whole new entry inside a short panel.
   if(!key.startsWith('set'))ui.querySelector(key==='send'?'.night-list footer':'#night-'+key)?.scrollIntoView({block:'nearest',behavior:'instant'});
   setFocusAction(key);
  }
 }
 if(line)AudioDeck.playConversation('Ellis Ward',[nightListLines[line]]);
}
