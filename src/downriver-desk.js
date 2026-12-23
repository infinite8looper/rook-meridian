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

const ropeRoomLines={
 request:'I spoke to Lew’s dad. He taught them both. He wants something he can play in the rope room tomorrow. Would you send him the captain’s last call, or the bit I told you about Lew?',
 captain:'He played her voice twice and asked me to wind it back. When she said she could get it from her end, the whole class answered her. We’ve got this end, Captain.',
 watch:'He took my strip down to the beginners’ class. Made them all put one hand in a pocket. He says the boy on the end got it first try.'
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
function ropeRoomReady(){
 const s=p.downriverDesk;
 // Little May cannot sail before Rusk makes her cast-off call. A gap in
 // Ward's ledger says nothing about the boat or the people aboard her.
 return nightListAvailable()&&s?.sent&&s.read===7&&downriverReturns()[2].status==='lost';
}
function ropeRoomStrip(id){
 return id==='captain'?rescueTalk.downriverLast:['Ellis Ward',nightListLines.knot];
}
async function readRopeStrip([speaker,line],selector='#rope-room'){
 const panel=ui.querySelector(selector+' .strip-player');
 if(!panel)return;
 const key=VoiceBank.key(line,speaker);
 const take=panel.track=Symbol();
 const strip=await AudioDeck.voiceStrip(key);
 if(!strip||!panel.isConnected||panel.track!==take)return;
 const canvas=panel.querySelector('canvas'),g=canvas.getContext('2d');
 const reel=panel.querySelector('time'),{width:w,height:h}=canvas;
 const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 let last=-1;
 function draw(){
  if(!panel.isConnected||panel.track!==take)return;
  const t=AudioDeck.recordedTime(key),at=t??(last>0?strip.seconds:0);
  const x=Math.min(1,at/strip.seconds)*w;
  if(last!==at){
   last=at;
   reel.textContent=at.toFixed(1)+' / '+strip.seconds.toFixed(1)+' s';
   g.clearRect(0,0,w,h);g.fillStyle='#83b9bd80';
   for(let j=0;j<w;j+=8)g.fillRect(j,0,1,j%40?4:10);
   const step=w/strip.levels.length;
   strip.levels.forEach((v,i)=>{
    const height=Math.max(2,v*(h-20));
    g.fillStyle=i*step<x?'#f5cf8b':'#8edbd7';
    g.fillRect(i*step,(h-height)/2,step-1,height);
   });
   g.fillStyle='#fff3c8';g.fillRect(Math.min(w-2,x),0,2,h);
  }
  if(t!=null){
   if(reduce)setTimeout(draw,250);
   else requestAnimationFrame(draw);
  }
 }
 draw();
}
function ropePlayer(){
 return '<div class="strip-player" aria-hidden="true"><canvas width="768" height="80"></canvas><time>STANDBY</time></div>';
}
function ropeRoomPanel(s,logOnly=false){
 if(!ropeRoomReady())return '';
 const room=s.ropeRoom||{};
 let html='<section id="rope-room"><h3>Little May · The rope room</h3>';
 if(room.sent){
  const [speaker,line]=ropeRoomStrip(room.sent);
  html+='<p>For Lew’s father · '+speaker+'</p><p>“'+line+'”</p>';
  if(room.reply)html+='<p>Ward called back at '+esc(room.reply)+'</p><p>“'+ropeRoomLines[room.sent]+'”</p>'+
   ropePlayer()+button('Play Ward’s reply','ropereply','smallBtn');
  else html+='<p>Check the pilot log after landing at another port.</p>';
 }else if(logOnly)html+='<p>Ward left two recordings at Hearth for me to choose between.</p>';
 else{
  html+='<p>Ward · “'+ropeRoomLines.request+'”</p>'+button('Play Ward’s request','nightList:request','smallBtn')+
   '<p>Check both strips. Choose one for the class to hear.</p><div class="actions">';
  for(const [i,id] of ['captain','watch'].entries()){
   html+=button((room.checked&(1<<i)?'✓ ':'')+ropeRoomStrip(id)[0],'nightList:'+id,'smallBtn'+(room.selected===id?' active':''));
  }
  html+='</div>'+ropePlayer();
  if(room.selected){
   const [speaker,line]=ropeRoomStrip(room.selected);
   html+='<p aria-live="polite">'+speaker+' · “'+line+'”</p>'+
    button('Send '+speaker+'’s strip','nightList:strip','act primary','',room.checked!==3);
  }
 }
 return html+'</section>';
}
function receiveRopePost(port){
 const room=p.downriverDesk?.ropeRoom;
 if(!room?.sent||room.reply||!port||port==='Manhattan'||!ropeRoomReady())return;
 room.reply=port;
 log('The rope room · Ward has a reply from Lew’s father. Open The night list.');
}
function playRopeReply(){
 const room=p.downriverDesk?.ropeRoom;
 if(page==='log'&&room?.reply&&ropeRoomReady())playRopeStrip(['Ellis Ward',ropeRoomLines[room.sent]]);
}
function playRopeStrip(strip){
 AudioDeck.playConversation(strip[0],[strip[1]]);
 readRopeStrip(strip);
}
function nightListNext(){
 const s=p.downriverDesk;
 if(!s?.sent)return 'Ward can check your flight record and send the passenger list to Hearth.';
 if(s.read===7){
  if(ropeRoomReady()&&!s.ropeRoom?.sent)return 'Choose a recording for Lew’s father at Hearth passenger enquiries.';
  if(linnetPlotReady()&&!s.dispatch)return 'Ask the search crew at Hearth to plot Linnet’s course.';
  if(s.dispatch&&!s.answer)return 'The search crew has the course. Check the pilot log after landing at another port.';
  return 'All three replies are in my pilot log.';
 }
 return 'Collect the replies at Hearth passenger enquiries. '+(3-nightListCrew.filter((_,i)=>s.read&(1<<i)).length)+' waiting.';
}
function nightListInvitation(){
 if(!atNightList())return '';
 const s=p.downriverDesk;
 if(s?.read===7&&(!linnetPlotReady()||s.dispatch)&&(!ropeRoomReady()||s.ropeRoom?.sent))return '';
 return '<article class="leftcard section"><span class="eyebrow">Optional · Passenger enquiries</span><h2>The night list</h2><p>'+
  nightListNext()+'</p>'+button('Open the night list','nightList:start','act')+'</article>';
}
function nightListReport(i,returns){
 const crew=nightListCrew[i],boat=returns[crew.boat];
 const result={clear:'Through the gate',missing:p.downriverDesk.answer?'Found · Silver Harbor clinic':'Last seen in the ice · Search open',lost:'Boat lost · Search open',unknown:'Record incomplete · Check requested'}[boat.status];
 let note=boat.status==='clear'?crew.reply:crew.trace;
 if(boat.status==='clear'&&crew.boat===1&&p.downriverBoats.linnet?.outcome==='guided')
  note+=' Pella asked me to tell the pilot with the lamp that her nephew has learnt the signal. He keeps turning the kitchen light off.';
 if(boat.status==='clear'&&crew.boat===2&&p.downriverBoats.mayTowed===true)
  note+=' Then Lew came back on. “Tell Dad it was the reel that stuck. The knot was fine.” He wanted the name of the pilot on the tractor.';
 return '<h3>'+crew.name+' · '+boat.name+'</h3><b>'+result+'</b>'+
  (p.downriverDesk.read&(1<<i)?'<p>'+note+'</p>':'');
}
function nightListLog(){
 if(!nightListAvailable())return '';
 const s=p.downriverDesk,returns=downriverReturns();
 return '<details class="section" id="night-list"><summary>Downriver · The night list</summary><p>'+nightListNext()+'</p>'+
  (s?.sent?nightListCrew.map((_,i)=>nightListReport(i,returns)).join(''):
   '<p>Passenger enquiries · Night Ferry or Hearth concourse</p>'+nightListCrew.map(({clue},i)=>s?.heard&(1<<i)?'<p>'+nightListLines[clue]+'</p>':'').join(''))+
  ropeRoomPanel(s,true)+(s?.answer?linnetReply():'')+'</details>';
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
  if(nightListHome()&&s.read!==7)html+=button('Collect all replies','nightList:collect','act primary');
  for(const [i,person] of nightListCrew.entries()){
   html+='<section id="night-read'+i+'">'+nightListReport(i,returns)+(nightListHome()&&!(s.read&(1<<i))?
    button('Read the reply for '+person.name,'nightList:read'+i,'smallBtn'):'')+'</section>';
  }
  if(nightListHome()&&ropeRoomReady()&&!s.ropeRoom?.sent)html+=ropeRoomPanel(s);
  if(nightListHome()&&linnetPlotReady()&&!s.dispatch)html+=linnetBoard(s);
 }else{
  html+='<p>'+nightListNext()+'</p>'+
   '<ol class="night-boats">'+returns.map(({name,status})=>'<li>'+name+'<small>'+({clear:'Through',missing:'Missing',lost:'Boat lost',unknown:'No record'})[status]+'</small></li>').join('')+'</ol>';
  html+=button('Let Ward check and send the list','nightList:verify','act primary');
  html+='<details class="section"'+(s.heard?' open':'')+'><summary>Optional · Review the recordings yourself</summary>'+
   '<p>Listen to Ward. Assign one person to each boat in launch order, then check the list.</p>';
  for(const [i,person] of nightListCrew.entries()){
   const heard=s.heard&(1<<i);
   html+='<section id="night-hear'+i+'"><div class="night-row"><h3>'+person.name+' <small>'+person.job+'</small></h3>'+
    button(heard?'Replay':'Listen','nightList:hear'+i,'smallBtn',(heard?'Replay':'Listen to')+' Ward on '+person.name)+'</div>';
   if(heard)html+='<p>'+nightListLines[person.clue]+'</p><div class="night-switches">'+returns.map(({name},j)=>
    '<button type="button" aria-label="'+person.name+' on '+name+'" aria-pressed="'+(s.seats[i]===j)+'" data-action="nightList:set'+i+j+'">'+(j+1)+' · '+name+'</button>').join('')+'</div>';
   html+='</section>';
  }
  const ready=s.heard===7&&!s.seats.includes(null);
  html+='<footer>'+button('Check and send','nightList:send','act','',!ready)+
   '<span role="status">'+(s.missed?'Nothing sent. '+nightListLines.again:s.seats.filter(n=>n!==null).length+' of 3 assigned')+'</span></footer></details>';
 }
 return html+'</article>';
}
function nightListAction(key){
 if(mode!=='station'||!atNightList())return;
 let s=p.downriverDesk,line,strip;
 if(key==='start'&&lastPortTab==='concourse'){
  if(!s){s=p.downriverDesk={heard:0,seats:[null,null,null],read:0};line='open'}
 }else if(lastPortTab!=='nightList'||!s)return;
 else if(key==='play')line=nightListMessage(s,downriverReturns());
 else if(nightListHome()&&ropeRoomReady()&&!s.ropeRoom?.sent&&['request','captain','watch','strip'].includes(key)){
  if(key==='request'){playRopeStrip(['Ellis Ward',ropeRoomLines.request]);return}
  if(key==='strip'){
   const room=s.ropeRoom;
   if(room?.checked!==3||!['captain','watch'].includes(room.selected))return;
   room.sent=room.selected;
   log('Hearth · I sent '+ropeRoomStrip(room.sent)[0]+'’s voice to Lew’s father.');
  }else{
   const room=s.ropeRoom??={};
   room.selected=key;room.checked=(room.checked||0)|(key==='captain'?1:2);
   strip=ropeRoomStrip(key);
  }
 }
 else if(s.sent&&nightListHome()&&linnetPlotReady()&&!s.dispatch&&/^(plan|profile|plot|echo[0-3])$/.test(key)){
  if(key==='plot'){
   const index=linnetEchoes().findIndex(e=>!e.side&&!e.rise);
   if(index<0)return;
   key='echo'+index;s.views=3;
  }
  if(key==='plan'||key==='profile'){
   s.view=key;s.views=(s.views||0)|(key==='plan'?1:2);
  }else{
   if(s.views!==3)return;
   const i=Number(key[4]),echo=linnetEchoes()[i];
   if(echo.side||echo.rise)s.redo=echo.side?'plan':'profile';
   else{
    s.dispatch=echo.pos;delete s.redo;
    log('Hearth · I sent the search crew Linnet’s course and the name on Pella’s coat.');
   }
  }
 }else if(s.sent){
  if(!nightListHome()||!/^(collect|read[0-2])$/.test(key))return;
  const bits=key==='collect'?7:1<<Number(key[4]);
  if((s.read&bits)===bits)return;
  s.read|=bits;
  if(s.read===7){
   log('Hearth · I put all three replies in my book.');
   if(linnetPlotReady())s.views=1;
  }
 }else if(/^hear[0-2]$/.test(key)){
  const i=Number(key[4]);s.heard|=1<<i;line=nightListCrew[i].clue;
 }else if(/^set[0-2][0-2]$/.test(key)){
  const i=Number(key[3]),j=Number(key[4]);
  if(!(s.heard&(1<<i)))return;
  // Moving a plug frees the old socket. Never silently assign the displaced name.
  s.seats=s.seats.map((seat,k)=>k===i?j:seat===j?null:seat);s.missed=false;
 }else if(key==='verify'||key==='send'&&s.heard===7&&s.seats.every(Number.isInteger)){
  if(key==='verify'){
   s.seats=nightListCrew.map(person=>person.boat);
   key='send';
  }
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
   const plot=key==='plan'||key==='profile'||key.startsWith('echo');
   const anchor=strip?'#rope-room':key==='collect'||key==='strip'||plot&&s.dispatch?'.night-list header':plot?'.linnet-board':key==='send'?'.night-list footer':'#night-'+key;
   if(!key.startsWith('set'))ui.querySelector(anchor)?.scrollIntoView({block:'nearest',behavior:'instant'});
   setFocusAction(key==='collect'||plot&&s.dispatch?'dock:concourse':'nightList:'+key);
  }
 }
 if(line)AudioDeck.playConversation('Ellis Ward',[nightListLines[line]]);
 if(strip)playRopeStrip(strip);
 else if(s.ropeRoom?.selected&&!s.ropeRoom.sent)readRopeStrip(ropeRoomStrip(s.ropeRoom.selected));
}

// The gate recorded a position, not a death. Compare both orthographic
// projections of the drift before forwarding an echo to the watch.
function linnetPlotReady(){
 const s=p.downriverDesk,fix=p.downriverBoats?.linnet?.fix;
 return nightListAvailable()&&s?.sent&&s.read===7&&downriverReturns()[1].status==='missing'&&
  Array.isArray(fix)&&fix.length===3&&fix.every(Number.isFinite);
}
function linnetEchoes(){
 const {fix,drift}=p.downriverBoats.linnet;
 // The first radios saved just the fix. Recover their outbound heading
 // from the same point in the ice the launch was heading for.
 const recorded=Array.isArray(drift)&&drift.length===3&&drift.every(Number.isFinite)&&V.len(drift)>.01;
 const heading=recorded?drift:V.sub(V.add(frostlineReturnGate,[4900,1550,-600]),fix);
 const axis=V.len(heading)>.01?V.unit(heading):[1,0,0];
 const shift=Math.abs(Math.round(fix[2]))%4;
 return [620,1120,1620,2120].map((range,i)=>{
  const offset=(i+shift)%4,side=offset&1?(i%2?410:-410):0,rise=offset&2?(i%2?-420:420):0;
  return {side,rise,pos:V.add(V.add(fix,V.mul(axis,range)),[0,rise,side])};
 });
}
function linnetBoard(s){
 const profile=s.view==='profile',fix=p.downriverBoats.linnet.fix,echoes=linnetEchoes();
 const project=pos=>[28+(pos[0]-fix[0])*.188,profile?168-(pos[1]-fix[1])*.122:111-(pos[2]-fix[2])*.122];
 const [x,y]=project(fix),end=project(V.sub(echoes[3].pos,[0,echoes[3].rise,echoes[3].side]));
 const seen=s.views||0;
 let svg='<svg viewBox="0 0 450 230" aria-label="Linnet’s last course and four returns" role="img">'+
  '<path d="M'+x+' '+y+' L'+end[0]+' '+end[1]+'" stroke="#ffce8c" stroke-width="2.5"/>'+
  '<circle cx="'+x+'" cy="'+y+'" r="5" fill="#ffce8c"/><text x="12" y="'+(y+28)+'" fill="#ffce8c">FIX</text>';
 let keys='';
 for(const [i,echo] of echoes.entries()){
  const [u,v]=project(echo.pos),letter='ABCD'[i];
  const off=profile?echo.rise:echo.side;
  svg+='<g transform="translate('+u+' '+v+')" fill="#a7edf2"><circle stroke="#a7edf2" fill="none" r="10"/><circle r="3"/>'+
   '<text x="-6" y="'+(v<34?32:-16)+'">'+letter+'</text></g>';
  keys+=button(letter,'nightList:echo'+i,'smallBtn','Echo '+letter+' · '+(off?'off course':'on course')+' in this view',seen!==3);
 }
 return '<section class="linnet-board"><h3>The last bearing</h3><p>Linnet lost her receiver in the ice. The search crew can use her last fix to find her.</p>'+
  button('Have the crew plot the intercept','nightList:plot','act primary')+
  '<details class="section"'+(s.view||s.redo?' open':'')+'><summary>Optional · Plot the course yourself</summary>'+
  '<p>Four echoes came back after her last fix. Send the echo on her gold course in <b>both</b> views.</p><div class="actions">'+
  button((seen&1?'✓ ':'')+'From above','nightList:plan','smallBtn'+(!profile?' active':''))+
  button((seen&2?'✓ ':'')+'From the side','nightList:profile','smallBtn'+(profile?' active':''))+'</div>'+
  svg+'</svg><div class="night-echoes">'+keys+'</div><small role="status">'+
  (s.redo?'Held at the desk. Check the view from '+(s.redo==='plan'?'above.':'the side.'):
   seen===3?'Select the matching echo.':'Open each view to check the course.')+'</small></details></section>';
}
function receiveLinnetPost(port){
 if(!linnetPlotReady()||!p.downriverDesk.dispatch||p.downriverDesk.answer||!port||port==='Manhattan')return;
 p.downriverDesk.answer=port;
 log('Linnet · The search crew called back. Their message is in The night list.');
}
function linnetReply(){
 return '<h3>Search crew · '+esc(p.downriverDesk.answer)+'</h3>'+
  '<p>They found the launch tied off in the lee of the ice. Everyone aboard was taken to the yard clinic. They had Pella down as her brother until she handed them the bakehouse key.</p>'+
  '<p>He rang back while I was writing this. His little boy wanted to know if she could bring him the end of a loaf. The end with the bubbles in it.</p>';
}
