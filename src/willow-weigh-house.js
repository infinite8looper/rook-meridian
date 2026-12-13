'use strict';

const willowVoices={
 landed:['Elias Rook','Milo made it home. We met at the fish market. He still has his half of the ledger. Leave his name off the report, will you?'],
 live:['Milo Rell','Hold this end, would you? The string gets tighter every time it gets wet. My sister used to tie my boots like that to keep me home.'],
 packet:['Ista Dorn','He left this here before he took the lighter out. Said the man who came for it would know why there’s a cup in it.'],
 rescue:['Milo Rell','Remember? I dropped mine. You held the next one to my mouth. You were shaking just as badly as I was.'],
 dent:['Elias Rook','I remember that dent. It hit the deck under my seat. When they gave Milo another cup, I held it for him.'],
 sister:['Milo Rell','Ista runs the scales. When I was little she’d weigh me every Friday. If I’d put on anything at all, we’d have cake.'],
 brother:['Ista Dorn','He was my little brother. I weighed him on these scales the day we moved in. Twenty kilos in his boots. He made me write him a ticket.'],
 stamp:['Milo Rell','I heard the girl in traffic read my number back. She had no idea what she’d done. I sent her a box of oranges.'],
 escape:['Milo Rell','I slept in the engine room all the way in. There’s a corner down there where you can’t see out.'],
 held:['Ista Dorn','You kept a copy of his permit? Good. They told me he never had one. Would you read me just the number?'],
 number:['Ista Dorn','I know that number. He used it to pick his horses on Saturdays. Never won a thing.'],
 silence:['Ista Dorn','They called me to ask how much his ship weighed empty. I made them say his name first.'],
 ward:['Ista Dorn','The ward clerk took her list at the door of the hospital. Our launch had already been tied up for twenty minutes.'],
 cups:['Ista Dorn','The galley kept a roll like this one. Tear off a strip for every cup of water, even if you have to give somebody a replacement.'],
 counted:['Elias Rook','Six people on our bench. Five went up the steps to the ward. Somebody got off while we were still tied up.'],
 fare:['Ista Dorn','A ticket for the early boat. I’ll put it under the third weight from the left. Anybody who slept on that bench will know where to look.'],
 desk:['Ista Dorn','I’ll keep it under the pan. There’s a boy from the ward who comes in on Fridays. I’ll show him the tally.'],
 promise:['Milo Rell','We said if we got separated, we’d leave word under the third weight. I made everybody repeat it. I thought I was keeping them awake.'],
 memory:['Ista Dorn','My brother sent a message from the boat. He made me promise to check under the third weight every morning.'],
 back:['Elias Rook','I took the early boat. The clerk let me through without asking where I’d been. I’m home.'],
 tally:['Elias Rook','I found the galley roll. One more than the hospital counted made it off our launch. The relief office has the number.'],
 protect:['Kade','Then they can issue a fare. Keep the roll out of this. I only want your account of what happened at the gate.'],
 kept:['Kade','You left a space there. Good. Whatever happened on the rescue boat can stay between you and the other passengers.']
};


// Rell named the old weighing room on the approach to Sunward. Even a pilot
// who comes back after the pardon can still follow that invitation.
function fileHavenCup(){
 if(p.slot==='classic'&&p.weighHouse)recordObservation('artifact','haven-cup','Dented galley cup','Willow Reach · Weigh house',{},'California');
}
function havenCupNote(){
 const owner=p.sunwardWitness==='saved'?'Milo set this on the scales himself.':'Ista kept this in Milo’s packet for me.';
 const clue=' I can still feel the dent under my thumb. Turn it around. The red VOID stamp means it went back through the hatch for a replacement.';
 return owner+clue+(p.weighHouse?.counted?' We used two cups for one passenger.':'');
}
function weighHouseHere(){
 return p.slot==='classic'&&!!p.sunwardWitness&&p.system==='California'&&p.port==='Los Angeles';
}
function weighHouseNote(){
 const s=p.weighHouse;
 if(!s?.sent)return 'Milo named the old fish market at Willow Reach in Sunward. Ask for the weigh house at the bar.';
 if(s.sent==='desk')return 'The weigh house kept the tally. In the morning there were six marks in chalk beside the door. Somebody had drawn a little handle on each one.';
 if(s.collected)return 'The sixth fare was used. A cup came back to the arrivals bar at Hearth, wrapped in the ticket stub.';
 return 'The relief office accepted the corrected count. Check the arrivals bar at Hearth for the sixth fare.';
}
function atFareDesk(){
 return p.slot==='classic'&&p.weighHouse?.sent==='fare'&&p.system==='New York'&&p.port==='Manhattan';
}
// Keep the appointment on the helm. Opening a second address in the pilot
// log should neither start an autopilot nor take over the escort contract.
function weighHouseAddress(){
 if(p.slot!=='classic'||!p.sunwardWitness||p.weighHouse?.sent||p.system!=='California'||weighHouseHere())return;
 if(p.mission&&!(p.mission.source==='story'&&p.mission.index===2&&step()?.willardMeeting==='moon'))return;
 const port=laneRoutePort('Los Angeles');
 return port&&chartContactVisible(port)?port:null;
}
function weighHouseLink(){
 return weighHouseAddress()?button('Find the weigh house on Willow Reach','weigh:chart','act'):'';
}
function willowPlay(...keys){
 if(!prefs.voice)return;
 AudioDeck.playConversation('Ista Dorn',keys.map(key=>{
  const [speaker,line]=willowVoices[key];return {speaker,line};
 }));
}
function willowQuote(key){
 const [speaker,line]=willowVoices[key];
 return '<p><b>'+speaker+'</b> “'+esc(line)+'”</p>';
}
function willowListen(){
 return prefs.voice?button('Listen again','weigh:listen','act'):'';
}
function willowPermit(){
 if(p.sunwardWitness==='saved')return p.rellReceipt?'stamp':'escape';
 return p.rellCopy?'held':'silence';
}
function willowLines(){
 const s=p.weighHouse,live=p.sunwardWitness==='saved';
 if(!s)return [live?'live':'packet'];
 if(s.sent)return [s.sent];
 if(s.counted)return ['counted',live?'promise':'memory'];
 if(s.reply)return [s.reply];
 return [live?'rescue':'dent'];
}
function willowEvidence(s){
 const item=(id,text,mark)=>'<button type="button" data-action="weigh:'+id+'" aria-pressed="'+!!s[id]+'">'+
  '<strong>'+text+'</strong><span>'+mark+'</span></button>';
 return '<section class="willow-roll" aria-label="Rescue launch records"><header>HAVEN · RESCUE LAUNCH<br>AFT BENCH</header>'+
  item('ward','Ward admissions','5 admitted')+item('cups','Galley roll','7 cups issued')+
  '<div>One cup per passenger<br>Hatch returns · 1 crushed cup, exchanged</div></section>';
}
function willowInterview(s,alive){
 const who=alive?'sister':'brother',permit=willowPermit();
 const ask=(title,key)=>button(title,'weigh:'+key,'act');
 const extra=s.reply==='held'&&p.rellCopy?ask('Read permit '+p.rellCopy+' aloud','number'):'';
 return '<div class="actions">'+ask(alive?'Who runs the scales?':'How did you know Milo?',who)+
  ask(alive?'How did you get home?':'Ask about the clearance',permit)+extra+'</div>';
}
function weighHouseBody(tab){
 if(tab==='bar'&&residentVisit()?.selected)return '';
 if(tab==='bar'&&atFareDesk()&&p.weighHouse.collected)return '<details class="section sixth-fare"><summary>Hearth · The sixth fare</summary>'+
  '<p>On the back of the stub, in pencil. “'+esc(willowVoices.back[1])+'”</p>'+willowListen()+'</details>';
 if(tab==='bar'&&atFareDesk())return '<article class="leftcard section"><span class="eyebrow">Hearth · Relief office</span><h2>One way</h2>'+
  '<p>The bartender slides a cup across the counter. A ticket stub is wound around the handle. The punch went right through the passenger’s name.</p>'+
  button('Unroll the stub','weigh:stub','act')+'</article>';
 if(!weighHouseHere())return '';
 const s=p.weighHouse,alive=p.sunwardWitness==='saved';
 if(tab==='concourse')return s?.sent?'':'<article class="leftcard section"><span class="eyebrow">Willow Reach · Fish market</span><h2>The weigh house</h2>'+
  button('Ask about the scales at the bar','dock:bar','act')+'</article>';
 if(tab!=='bar')return '';
 const speech=willowLines().map(willowQuote).join('');
 let body;
 if(s?.sent){
  body='<p>'+esc(weighHouseNote())+'</p>'+speech+'<p>'+(alive?'Milo keeps a mug here now. It has two handles, one for each of us.':
    'They put Milo’s cup back on the hook by the scales. The woman behind the counter washes it with the others every night.')+'</p>';
 }else if(!s){
  body='<p>'+(alive?'Milo has a roll of damp paper on his lap. He’s working on a knot in the string with a fish knife.':
    'The woman at the scales brings out a packet tied with blue string.')+'</p>'+speech+
    button(alive?'Take the string':'Untie the packet','weigh:open','act primary');
 }else if(!s.counted){
  const clue=alive?'Milo puts a dented cup on the scales.':'I remember it hitting the deck. The dent is still there.';
  body='<p>'+clue+'</p>'+speech+willowInterview(s,alive)+
    '<p>Check both tickets. How many people actually sat on our bench?</p>'+willowEvidence(s)+
    (s.tried?'<p role="status">'+(s.tried===5?'The ward counted people who came through its door. What did the galley count?':'One man needed two cups. We only count him once.')+'</p>':'')+
    '<div class="actions">'+[5,6,7].map(n=>button(n+' passengers','weigh:'+n,'act')).join('')+'</div>';
 }else{
  body=speech+'<p>'+(p.rellStatement?.signed?'Kade has the signed account from the gate. I can send the bare count on the same channel.':
     'The relief office accepts the count with a pilot’s signature. I can leave the names here.')+'</p>'+
    '<div class="actions">'+button('Send the count for a relief fare','weigh:fare','act primary')+button('Leave the tally here','weigh:desk','act')+'</div>';
 }
 return '<article class="leftcard section weigh-house"><span class="eyebrow">Willow Reach · The weigh house</span><h2>A cup for the crossing</h2>'+body+(s?button('Inspect the cup','weigh:inspect','act'):'')+willowListen()+'</article>';
}
function weighHouseAction(key){
 if(key==='chart'&&mode==='menu'&&page==='log'){
  const port=weighHouseAddress();if(!port)return;
  mapChoice=p.system;Object.assign(chart,{level:'local',selected:port.id,offset:[0,0],query:'',filter:'all',placingWaypoint:false,listOpen:false});
  chart.zoom=chartOverviewZoom();openPage('map');return;
 }
 if(mode!=='station'||lastPortTab!=='bar'||residentVisit()?.selected)return;
 if(atFareDesk()){
  if(p.weighHouse.collected){if(key==='listen')willowPlay('back');return}
  if(key!=='stub')return;
  p.weighHouse.collected=true;
  log('Hearth · '+weighHouseNote());
  save();refreshStation();const stub=ui.querySelector('.sixth-fare');if(stub)stub.open=true;
  willowPlay('back');return;
 }
 if(!weighHouseHere())return;
 if(key==='inspect'&&p.weighHouse){
  notebookGroup='artifact';notebookChoice=JSON.stringify(['artifact','haven-cup']);openPage('notebook');
  $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});return;
 }
 if(key==='listen'){willowPlay(...willowLines());return}
 const s=p.weighHouse;
 if(s?.sent)return;
 let play=true;
 if(!s&&key==='open'){p.weighHouse={};fileHavenCup()}
 else if(s&&!s.counted){
  const family=p.sunwardWitness==='saved'?'sister':'brother';
  if(['ward','cups',family,willowPermit()].includes(key)||key==='number'&&p.rellCopy&&s.reply==='held'){
   s.reply=key;s[key]=true;
  }else if(['5','6','7'].includes(key)){
   if(key==='6'){s.counted=true;delete s.tried;delete s.reply}
   else{s.tried=Number(key);play=false}
  }else return;
 }else if(s?.counted&&['desk','fare'].includes(key)){
  s.sent=key;
  log('Willow Reach · '+weighHouseNote());
 }else return;
 save();refreshStation();ui.querySelector('.weigh-house')?.scrollIntoView?.({block:'center'});
 if(play)willowPlay(...willowLines());
}
