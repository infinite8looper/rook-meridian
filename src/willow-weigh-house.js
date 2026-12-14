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
 if(s.sent==='desk')return 'The weigh house kept the tally. There are six marks in chalk beside the door. Somebody drew a little handle on each one. '+willowChangeNote(s);
 if(s.collected)return 'The sixth fare was used. A cup came back to the arrivals bar at Hearth, wrapped in the ticket stub.';
 return 'The relief office accepted the corrected count. Check the arrivals bar at Hearth for the sixth fare.';
}
function atFareDesk(){
 return p.slot==='classic'&&p.weighHouse?.sent==='fare'&&p.system==='New York'&&p.port==='Manhattan';
}
const reliefStubId='sixth-fare';
function carriesReliefStub(){
 return p.slot==='classic'&&p.weighHouse?.sent==='fare'&&p.weighHouse.collected;
}
function fileReliefStub(){
 if(carriesReliefStub())recordObservation('artifact',reliefStubId,'The sixth fare','Hearth · Arrivals bar',{},'New York');
}
function reliefStubNote(){
 const s=p.weighHouse;
 if(!carriesReliefStub())return '';
 const office=s.disclosure==='count'?'Kade got the count. She kept the roll off her report.':
  s.disclosure==='private'?'I left the line on Kade’s form blank.':'The relief office issued one more fare.';
 const pencil=s.readStub?' On the back, in pencil. “'+willowVoices.back[1]+'”':' There’s pencil on the other side.';
 return office+' The punch went through the name. Whoever it was wound the stub round the handle of a cup.'+pencil;
}
function viewingReliefStub(){
 return mode==='menu'&&page==='notebook'&&carriesReliefStub()&&notebookChoice===JSON.stringify(['artifact',reliefStubId])&&counter.view?.key===reliefStubId;
}
function turnReliefStub(){
 if(!viewingReliefStub())return;
 const back=counter.view.turn?!counter.view.turn.back:Math.cos(counter.heading)*Math.cos(counter.tilt)>=0;
 turnFieldObject(back,'Hearth · Early boat','weigh:turn','Turn the stub over');
 counter.view.turn.back=back;
}
function readReliefStub(){
 if(!viewingReliefStub()||p.weighHouse.readStub||counter.view.turn||Math.cos(counter.heading)*Math.cos(counter.tilt)>-.82)return;
 p.weighHouse.readStub=true;
 const note=ui.querySelector('#fare-note');
 if(note)note.textContent=reliefStubNote();
 save();
}
// Keep the appointment on the helm. Opening a second address in the pilot
// log should neither start an autopilot nor take over the escort contract.
function weighHouseAddress(){
 const s=p.weighHouse;
 if(p.slot!=='classic'||!p.sunwardWitness||s?.sent&&!(s.sent==='desk'&&!s.ticket)||p.system!=='California'||weighHouseHere())return;
 if(p.mission&&!(p.mission.source==='story'&&p.mission.index===2&&step()?.willardMeeting==='moon'))return;
 const port=laneRoutePort('Los Angeles');
 return port&&chartContactVisible(port)?port:null;
}
// Resolve each leg again after a jump or Continue. A letter is an address,
// never permission to discover a hole or replace the active assignment.
function willowMailLeg(){
 const s=p.weighHouse;
 if(p.slot!=='classic'||!p.sunwardWitness||!s||p.mission)return;
 const waiting=s.sent==='fare'&&!s.collected||s.sent==='desk'&&s.ticket&&!s.post;
 if(!waiting&&!(p.chapter===2&&p.willardBookmark&&(s.collected||s.post)))return;
 const system=waiting?'New York':'California',port=waiting?'Manhattan':'California Minor';
 const stop=waiting?'Hearth arrivals bar':'Kade’s table at Copper Reach';
 if(p.system===system){
  const e=laneRoutePort(port);
  if(p.port!==port&&chartContactVisible(e))return {e,waiting,label:'Find '+stop};
  return;
 }
 const next=chartedPath(p.system,system)[1];
 if(!next)return;
 const e=['gate:','hole:'].map(prefix=>laneRoutePort(prefix+next)).find(q=>
  q&&chartContactVisible(q)&&!concordGateRestriction(q));
 if(e)return {e,waiting,label:'Next passage to '+stop+' · '+DisplayNames.text(next)};
}
function willowHelmAddress(){
 if(p.port||flight.sequence||transit||warp)return;
 const leg=willowMailLeg();
 if(leg)return {e:leg.e,caption:leg.waiting?'Mail · Chart':'Kade · Chart',label:leg.label};
 const e=weighHouseAddress();
 if(e)return {e,caption:'Scales · Chart',label:'Find the weigh house at Willow Reach'};
}
function willowNav(){
 const address=willowHelmAddress();
 return address?button(address.caption,'weigh:helm-'+address.e.id,'receiver-open',address.label):'';
}
function weighHouseLink(){
 if(weighHouseAddress())return button('Find the weigh house on Willow Reach','weigh:chart','act');
 const leg=willowMailLeg();
 return leg?button(leg.label,'weigh:mail','act'):'';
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
 if(atWillowPost())return willowPost(tab);
 if(tab==='bar'&&atFareDesk()&&p.weighHouse.collected)return '<details class="section sixth-fare"><summary>Hearth · The sixth fare</summary>'+
  '<p>On the back of the stub, in pencil. “'+esc(willowVoices.back[1])+'”</p>'+
  button('Examine the ticket','weigh:ticket','act')+willowListen()+'</details>';
 if(tab==='bar'&&atFareDesk())return '<article class="leftcard section"><span class="eyebrow">Hearth · Relief office</span><h2>One way</h2>'+
  '<p>The bartender slides a cup across the counter. A ticket stub is wound around the handle. The punch went right through the passenger’s name.</p>'+
  button('Unroll the stub','weigh:stub','act')+'</article>';
 if(!weighHouseHere())return '';
 const s=p.weighHouse,alive=p.sunwardWitness==='saved';
 if(tab==='concourse')return s?.sent&&(s.sent!=='desk'||s.ticket)?'':'<article class="leftcard section"><span class="eyebrow">Willow Reach · Fish market</span><h2>The weigh house</h2>'+
  button('Ask about the scales at the bar','dock:bar','act')+'</article>';
 if(tab!=='bar')return '';
 const speech=willowLines().map(willowQuote).join('');
 let body;
 if(s?.sent==='desk')return willowCounter(s,alive);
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
 if(key==='turn'){turnReliefStub();return}
 const helm=key.startsWith('helm-');
 if(helm||key==='chart'||key==='mail'){
  if(helm?(mode!=='flight'||flight.consolePage!=='Nav'):(mode!=='menu'||page!=='log'))return;
  const port=helm?willowHelmAddress()?.e:key==='mail'?willowMailLeg()?.e:weighHouseAddress();
  if(!port||helm&&key!=='helm-'+port.id)return;
  mapChoice=p.system;Object.assign(chart,{level:'local',selected:port.id,offset:[0,0],query:'',filter:'all',placingWaypoint:false,listOpen:false});
  chart.zoom=chartOverviewZoom();openPage('map');return;
 }
 if(mode!=='station'||lastPortTab!=='bar'||residentVisit()?.selected)return;
 if(atFareDesk()){
  if(p.weighHouse.collected){
   if(key==='listen')willowPlay('back');
   if(key==='ticket'){
    notebookGroup='artifact';notebookChoice=JSON.stringify(['artifact',reliefStubId]);openPage('notebook');
    $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});
   }
   return;
  }
  if(key!=='stub')return;
  p.weighHouse.collected=true;fileReliefStub();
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

// The private count stays in the market. The money belongs to the ward,
// never Rook's inventory or the relief office's passenger list.
const willowScaleId='willow-balance',willowMasses=[100,50,25,10,5];
function willowChangeNote(s){
 if(s?.post)return s.ticket==='supper'?
  'The sixth passenger came through Hearth. In his envelope I found a clean spoon wrapped in a napkin. “I put two chairs together and slept until they came round with the soup.”':
  'A rubbing of a brass token on the back of a Hearth arrival slip. “I got home.” Underneath, in the boy’s square hand, “I’ve started the next roll.”';
 if(s?.ticket)return 'One passage to Hearth. '+(s.ticket==='supper'?'I put the change on his meal card.':'The change went back to the boy.')+' Check for mail at the Hearth arrivals bar.';
 if(s?.roll)return 'Ista keeps this balance for the small stuff. Weigh the sealed roll at the Willow Reach bar. Paper weighs 5 g. Each token weighs 10 g.';
 return 'The boy from the ward left something at the Willow Reach bar. We promised to leave word under the third weight from the left.';
}
function willowCounter(s,alive){
 const rack=willowMasses.map((g,i)=>'<button type="button" data-action="brass:lift-'+i+'" aria-label="Lift weight '+(i+1)+', '+g+' grams">'+g+' g</button>').join('');
 const under=['An orange pip pressed flat.','The blue string runs on beneath the next weight.','',
  'A scrap of old ticket. The string leads left.','A ring of clean wood where the brass has worn it smooth.'];
 const family=alive?'Milo keeps a mug here now. It has two handles, one for each of us.':
  'They put Milo’s cup back on the hook by the scales. Ista washes it with the others every night.';
 const find='<p>A loop of blue string pokes out of the rack. '+(alive?'Milo':'Ista')+' taps the counter three times. Where did we agree to leave word?</p>'+
  '<div class="willow-weights" aria-label="Lift a weight">'+rack+'</div><p role="status">'+(under[s.lift]||'Lift one of the five weights.')+'</p>'+
  '<details><summary>Remember the promise</summary>'+willowQuote(alive?'promise':'memory')+'</details>';
 const slip='<div class="willow-slip">For the man who got off before the steps. We pooled our ferry tokens. Please keep the seal on or they won’t take them.<br>— Bed 4, window side</div>';
 return '<article class="leftcard section weigh-house"><span class="eyebrow">Willow Reach · The weigh house</span><h2>Small change</h2>'+
  (s.ticket?'<p>'+esc(willowChangeNote(s))+'</p>':s.roll?slip+button('Weigh the sealed roll','brass:open','act primary'):find)+
  '<p>'+family+'</p><details><summary>Ista’s arrangement</summary>'+willowQuote('desk')+willowListen()+'</details>'+button('Inspect the cup','weigh:inspect')+'</article>';
}
function atWillowPost(){
 return p.slot==='classic'&&p.weighHouse?.sent==='desk'&&!!p.weighHouse.ticket&&p.system==='New York'&&p.port==='Manhattan';
}
function willowPost(tab){
 const s=p.weighHouse;
 if(tab==='concourse'&&!s.post)return '<article class="leftcard section"><h2>Mail from the early boat</h2>'+button('Collect at the arrivals bar','dock:bar')+'</article>';
 if(tab!=='bar')return '';
 if(s.post)return '<details class="section willow-post"><summary>Hearth · Small change</summary><p>'+esc(willowChangeNote(s))+'</p></details>';
 return '<article class="leftcard section"><span class="eyebrow">Hearth · Arrivals</span><h2>Small change</h2><p>The postmark shows a little cup with a handle. Someone went over it six times.</p>'+
  button('Open the envelope','brass:post','act primary')+'</article>';
}
function willowMass(bits){
 return willowMasses.reduce((sum,g,i)=>sum+((bits>>i)&1?g:0),0);
}
const willowRollMass=135;
function willowScalePanel(){
 const s=p.weighHouse;
 if(!s?.roll||s.sent!=='desk')return '';
 if(s.ticket)return '<p class="willow-slip">Early boat · Willow Reach to Hearth<br>One seat paid in full · '+(s.ticket==='supper'?'Hot supper':'Change returned')+'</p>';
 if(!weighHouseHere())return '<p>Return to the weigh house on Willow Reach to use the brass weights.</p>';
 const mass=willowMass(s.bits),level=mass===willowRollMass;
 const weights=willowMasses.map((g,i)=>'<button type="button" data-action="brass:mass-'+i+'" aria-pressed="'+!!(s.bits&1<<i)+'">'+g+' g</button>').join('');
 const result=level?'Level. How many tokens are inside?':mass<willowRollMass?'Roll heavier. Add weight.':'Brass heavier. Remove weight.';
 const answer=[12,13,14].map(n=>button(n+' tokens','brass:count-'+n,'smallBtn')).join('');
 const hint=s.guess===12?'Only subtract the wrapper once.':s.guess===14?'The paper adds weight. Take it off the total before dividing.':'';
 if(s.countedRoll)return '<div class="willow-slip">13 tokens · Passage costs 12<br>The early boat leaves at six. One token left.</div><p>The boy wrote “for the crossing” on the roll.</p><div class="actions">'+
  button('Buy supper aboard','brass:supper')+button('Return the change','brass:return')+'</div>';
 return '<p>Balance the sealed roll. Tap to place a weight opposite the roll or take it off.</p>'+
  '<div class="willow-weights">'+weights+'</div><p aria-live="polite"><b>'+mass+' g</b> · '+result+'</p>'+
  (level?'<p>Paper 5 g · Each token 10 g</p><div class="actions">'+answer+'</div><p role="status">'+hint+'</p>':'');
}
function willowChangeAction(key){
 const s=p?.weighHouse,choice=JSON.stringify(['artifact',willowScaleId]);
 if(p?.slot!=='classic'||s?.sent!=='desk')return;
 if(mode==='station'&&lastPortTab==='bar'&&!residentVisit()?.selected){
  if(atWillowPost()&&!s.post&&key==='post'){
   s.post=true;log('Hearth · '+willowChangeNote(s));save();refreshStation();
   const reply=ui.querySelector('.willow-post');
   if(reply){reply.open=true;reply.scrollIntoView?.({block:'nearest'})}
   return;
  }
  if(!weighHouseHere()||s.ticket)return;
  if(/^lift-[0-4]$/.test(key)&&!s.roll){
   s.lift=Number(key.at(-1));
   if(s.lift===2){s.roll=true;s.bits=0;delete s.lift}
   save();refreshStation();setFocusAction(s.roll?'brass:open':'brass:'+key,true);
   ui.querySelector('.weigh-house')?.scrollIntoView?.({block:'nearest'});return;
  }
  if(key!=='open'||!s.roll)return;
  recordObservation('artifact',willowScaleId,'Ista’s balance','Willow Reach · Fish market');
  save();notebookGroup='artifact';notebookChoice=choice;openPage('notebook');
  const top=globalThis.matchMedia?.('(max-height:500px)').matches?'#modelbox':'.notebook-layout .product';
  $(top)?.scrollIntoView?.({block:'start'});return;
 }
 if(!s.roll||s.ticket||!weighHouseHere()||mode!=='menu'||page!=='notebook'||notebookChoice!==choice||counter.view?.key!==willowScaleId)return;
 const level=willowMass(s.bits)===willowRollMass;
 let focus=key;
 if(!s.countedRoll&&/^mass-[0-4]$/.test(key)){
  s.bits^=1<<Number(key.at(-1));delete s.guess;
 }else if(level&&!s.countedRoll&&/^count-1[234]$/.test(key)){
  const n=Number(key.slice(6));
  if(n===13){s.countedRoll=true;delete s.guess;focus='supper'}
  else s.guess=n;
 }else if(level&&s.countedRoll&&['supper','return'].includes(key)){
  s.ticket=key;log('Willow Reach · '+willowChangeNote(s));
 }else return;
 save();
 const panel=$('#willow-balance');
 if(panel){
  panel.innerHTML=willowScalePanel();
  setFocusAction('brass:'+focus,true);
  if(level||willowMass(s.bits)===willowRollMass||!key.startsWith('mass-'))panel.scrollIntoView?.({block:'nearest'});
 }
 const note=$('#brass-note');if(note)note.textContent=willowChangeNote(s);
}

// A Roberval balance. The two equal arms turn through the same angle, so
// the paired end posts stay upright and neither pan rotates with the beam.
const willowSeats=[[.162,-.105],[-.126,-.112],[.199,.141],[.013,.172],[-.19,.119]];
// +X points left from the notebook camera. Keep the largest weight on the left.
const willowRackX=i=>1.201-i*.274;
function buildWillowScales({mesh,box,tube,shade,grow}){
 const base=mesh(),arm=mesh(),pointer=mesh(),pan=mesh(),roll=mesh();
 const brass='#c59047',glint='#f1c989',patina='#655038',paint='#24615f',edge='#68948a',iron='#253134',wood='#70412a',paper='#e3cd99';
 const disk=(m,x,z,y,a,b,h,tint,n=32)=>tube(m,[x,y,z],[x,y+h,z],a,b,tint,n);
 const axle=(m,x,y,z,r,d,tint)=>tube(m,[x,y,z],[x,y,z+d],r,r,tint,24);
 const rand=grow(752);
 // Stepped iron casting, oak drawer with brass catches and a felt-lined rack.
 box(base,[0,-.679,.1],[2.76,.115,1.19],iron);
 box(base,[0,-.605,.1],[2.7,.05,1.15],edge);
 box(base,[0,-.554,.1],[2.65,.076,1.12],paint);
 for(const x of [-1.21,1.21])for(const z of [-.35,.55]){
  disk(base,x,z,-.79,.104,.088,.06,iron);
  disk(base,x,z,-.52,.034,.025,.018,brass,6);
 }
 box(base,[-.709,-.465,.532],[1.117,.109,.245],wood);
 for(let i=0;i<19;i++)box(base,[-.713,-.408,.43+i*.011],[1.08,.003,.008],shade(wood,.75+rand()*.6));
 for(const x of [-1.139,-.28]){
  box(base,[x,-.46,.534],[.054,.122,.26],brass);
  axle(base,x,-.46,.663,.014,.009,patina);
 }
 axle(base,-.71,-.464,.65,.046,.04,brass);
 box(base,[.647,-.466,.52],[1.39,.096,.318],patina);
 for(let i=0;i<5;i++){
  disk(base,willowRackX(i),.52,-.418,.131,.131,.009,brass);
  disk(base,willowRackX(i),.52,-.409,.122,.122,.009,iron);
 }
 for(const z of [-.18,.18]){
  tube(base,[0,-.52,z],[0,.37,z],.098,.058,paint,16);
  disk(base,0,z,-.516,.169,.116,.057,brass);
  disk(base,0,z,.32,.09,.09,.04,glint);
  for(const y of [-.314,-.049]){
   axle(base,0,y,z-.065,.079,.13,paint);
   axle(base,0,y,z+.064,.051,.022,brass);
   axle(base,0,y,z+.085,.026,.008,patina);
  }
 }
 // A porcelain dial behind the rotating index.
 axle(base,0,.467,-.235,.242,.126,paint);
 axle(base,0,.467,-.108,.221,.021,brass);
 axle(base,0,.467,-.087,.203,.012,paper);
 for(let i=-6;i<=6;i++){
  const a=i*.0305,sine=Math.sin(a),cos=Math.cos(a);
  const p=r=>[sine*r,cos*r-.049,-.069];
  tube(base,p(i%3?.626:.598),p(.665),i?.004:.009,.005,i?iron:'#aa451f',6);
 }
 axle(base,0,.467,-.075,.032,.013,brass);
 tube(pointer,[0,0,0],[0,.632,0],.024,.006,'#ae3821',9);
 box(arm,[0,0,0],[1.8,.069,.087],paint);
 for(const y of [-.039,.039])box(arm,[0,y,.028],[1.78,.012,.045],edge);
 for(const x of [-.9,.9]){
  axle(arm,x,0,-.075,.069,.15,patina);
  axle(arm,x,0,.075,.05,.039,brass);
  axle(arm,x,0,.114,.027,.012,glint);
 }
 // Each pan's local origin lies on the upper knife edge.
 for(const z of [-.082,.082])tube(pan,[0,-.318,z],[0,.218,z],.029,.037,edge,12);
 disk(pan,0,0,.132,.126,.124,.064,patina);
 disk(pan,0,0,.196,.123,.325,.063,brass);
 disk(pan,0,0,.259,.358,.414,.042,glint,52);
 disk(pan,0,0,.301,.414,.418,.012,patina,52);
 disk(pan,0,0,.313,.418,.41,.017,brass,52);
 disk(pan,0,0,.33,.395,.395,.004,glint,52);
 disk(pan,0,0,.334,.367,.367,.003,brass,52);
 // Folded paper sleeve, blue twine, wax seal and crimped ends.
 const wrap=(a,b,r,tint)=>tube(roll,[a,.115,0],[b,.115,0],r,r,tint,32);
 wrap(-.266,.266,.114,paper);
 for(const sign of [-1,1]){
  wrap(sign*.231,sign*.253,.115,'#a44b33');
  wrap(sign*.262,sign*.274,.116,'#af925d');
  wrap(sign*.274,sign*.276,.078,patina);
  wrap(sign*.068,sign*.08,.117,'#285577');
 }
 box(roll,[0,.11,.113],[.449,.01,.004],shade(paper,.72));
 disk(roll,0,0,.222,.062,.06,.022,'#a93823',15);
 disk(roll,0,0,.244,.043,.04,.004,'#d76438',15);
 const weights=willowMasses.map((g,i)=>{
  const m=mesh(),r=.117*Math.cbrt(g/100),h=r*1.56;
  const band=(a,b,c,d,color)=>disk(m,0,0,a*h,c*r,d*r,(b-a)*h,color,24);
  band(0,.07,.94,1,patina);band(.07,.13,1,1,glint);
  band(.13,.85,1,.94,shade(brass,1-i*.045));
  band(.85,.93,.94,.88,glint);band(.93,1,.88,.46,brass);
  band(1,1.22,.36,.31,patina);band(1.22,1.39,.37,.57,brass);
  band(1.39,1.51,.57,.53,glint);band(1.51,1.54,.53,.43,brass);
  for(let j=0;j<=i;j++)disk(m,(j-i*.5)*r*.144,0,h*1.54,.005,.005,.002,patina,8);
  return m;
 });
 return {base,arm,pointer,pan,roll,weights};
}
function willowScaleModel(r){
 const model=Landmarks.willowScales(),s=p.weighHouse||{};
 const goal=i=>s.bits>>i&1;
 const rig={steps:willowMasses.map((_,i)=>goal(i)),velocity:0,angle:willowTilt(willowMass(s.bits))};
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 function place(emit){
  const sn=Math.sin(rig.angle),cs=Math.cos(rig.angle),axes=[[cs,sn,0],[-sn,cs,0],[0,0,1]];
  for(const y of [-.314,-.049])emit('scale-arm',model.arm,[0,y,0],1,axes,35);
  emit('scale-pointer',model.pointer,[0,-.049,-.044],1,axes,35);
  for(const d of [-.9,.9])emit('scale-pan',model.pan,[d*cs,d*sn-.049,0],1,V.basis(),35);
  emit('scale-roll',model.roll,[-.9*cs,.288-.9*sn,0],1,V.basis(),35);
  model.weights.forEach((m,i)=>{
   const [x,z]=willowSeats[i],t=rig.steps[i],a=smoothStep(clamp((t-.3)/.4,0,1));
   const rack=[willowRackX(i),-.4,.52],end=[.9*cs+x,.288+.9*sn,z];
   const pos=V.mix(rack,end,a);
   pos[1]+=(.66-pos[1])*smoothStep(Math.min(1,t/.3,(1-t)/.3));
   emit('scale-weight-'+i,m,pos,1,V.basis(),35);
  });
 }
 return {key:willowScaleId,mesh:model.base,mode:35,depthTest:true,desk:true,fitOrbit:true,fov:.43,rig,inspectionParts:place,extra(){
  const time=performance.now(),dt=clamp((time-(rig.last??time))*.001,0,.1);rig.last=time;
  let load=0;
  for(let i=0;i<rig.steps.length;i++){
   const t=rig.steps[i],dest=goal(i);
   rig.steps[i]=still?dest:t+clamp(dest-t,-dt*2.5,dt*2.5);
   load+=willowMasses[i]*smoothStep(clamp((rig.steps[i]-.96)/.04,0,1));
  }
  const target=willowTilt(load);
  if(still)rig.angle=target;
  for(let left=dt;!still&&left>0;left-=.008){
   const step=Math.min(.008,left);
   rig.velocity+=((target-rig.angle)*290-rig.velocity*22)*step;
   rig.angle+=rig.velocity*step;
  }
  place((...args)=>r.mesh(...args));
 }};
}
function willowTilt(grams){return .16*Math.tanh((willowRollMass-grams)/24)}

// One sheet, in printer's coordinates. The left and right strips meet at
// the poles of the punch. Cut through both skins and close the paper edge
// so the desk shows through the torn fibres at every viewing angle.
const farePunch={x:194,y:333,r:65};
function buildReliefStub(parts){
 return punchedPaper(parts,'paper/sixth-fare',farePunch,[54,96],[284,344,426,474,496,508,512,519,535,555,610,682,743,788,808,818,836,870,911,946,975]);
}
function paperPoint([u,v],side){
  const x=(512-u)/232,y=(256-v)/232;
  const bend=.054*Math.abs(x)+.018*Math.exp(-32*Math.abs(x))+.01*x*y;
  const curl=.16*Math.max(0,-x-1.27)**2+.076*Math.max(0,x-y-2.25)**2;
  return [x,y,bend+curl+.018*Math.sin(y*4+x*2)+side*.009];
 }
function punchedPaper({mesh,quad,grow},atlas,{x,y,r},left,right){
 const m=mesh(),rand=grow(6404);
 m.surfaceAtlas=atlas;
 const rows=[];
 for(let v=9;v<y-r;v+=10)rows.push([v,0]);
 for(let i=0;i<=28;i++){
  const angle=Math.PI*i/28;
  rows.push([y-r*Math.cos(angle),i===28?0:(r+rand()*2-1)*Math.sin(angle)]);
 }
 for(let v=y+r+9;v<503;v+=10)rows.push([v,0]);
 rows.push([503,0]);
 const bands=[[],[]];
 for(const [i,[v,half]] of rows.entries()){
  const bevel=Math.max(0,25-Math.min(v,512-v));
  const torn=1011-(i%2?9:0)-rand()*4-bevel;
  bands[0].push([11+bevel,...left,x-half].map(u=>[u,v]));
  bands[1].push([x+half,...right,torn].map(u=>[u,v]));
 }
 const point=paperPoint;
 for(const side of [1,-1]){
  const start=m.p.length;
  for(const band of bands)for(let i=1;i<band.length;i++)for(let j=1;j<band[i].length;j++){
   const p=(a,b)=>point(band[a][b],side);
   quad(m,p(i-1,j-1),p(i-1,j),p(i,j),p(i,j-1),'#ecd4a3',0,[0,0,-side*5]);
  }
  mapSurfaceTriangles(m,start,m.p.length,(x,y)=>[.5-side*232*x/1024,(side===1?.25:.75)-232*y/1024]);
 }
 const edge=(a,b)=>quad(m,point(a,1),point(b,1),point(b,-1),point(a,-1),'#ac885c');
 for(const [index,band] of bands.entries()){
  for(const line of [band[0],band.at(-1)])for(let j=1;j<line.length;j++)edge(line[j-1],line[j]);
  for(let i=1;i<band.length;i++){
   const a=band[i-1],b=band[i],outside=index?-1:0,inside=index?0:-1;
   edge(a.at(outside),b.at(outside));
   if(rows[i][1]||rows[i-1][1])edge(a.at(inside),b.at(inside));
  }
 }
 return m;
}

function reliefStubPaper(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
 const g=canvas.getContext('2d'),rand=seeded('Hearth · early boat');
 const ink='#133d40',oxide='#913e2c',graphite='#253545';
 const block=(x,y,w,h,c=ink)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const type=(text,x,y,size,font='monospace',colour=ink,width=925)=>{
  g.fillStyle=colour;g.font=size+'px '+font;g.fillText(text,x,y,width);
 };
 for(const reverse of [false,true]){
  g.save();g.translate(0,reverse?1024:0);g.scale(2,2);
  const paper=g.createRadialGradient(450,235,32,520,277,590);
  for(const [t,c] of [[0,'#f6e6c0'],[.76,'#dfc69a'],[.93,'#d0ac76'],[1,'#987443']])paper.addColorStop(t,c);
  block(0,0,1024,512,paper);
  // Wavy engraved lines remain visible through the ink of the used stamp.
  g.lineWidth=1.25;g.strokeStyle='rgba(61,111,96,.17)';
  for(let j=-3;j<55;j++){
   g.beginPath();
   for(let i=0;i<=1024;i+=3)g.lineTo(i,j*10+10*Math.sin(i*.046+j*.27)+9*Math.sin(i*.062-j*.23));
   g.stroke();
  }
  const {x,y,r}=farePunch,cx=reverse?1024-x:x;
  if(!reverse){
   block(41,36,925,96);block(41,138,925,3);
   type('RELIEF   •   EARLY BOAT',72,101,'bold 53','Georgia,serif','#ffedc6',702);
   type('Nº  06',804,99,'bold 38','monospace','#ffedc6',142);
   type('Willow Reach',61,219,'bold 66','Georgia,serif',ink,430);
   type('→',524,216,'bold 56','sans-serif',oxide);
   type('Hearth',618,219,'bold 66','Georgia,serif',ink,305);
   block(45,245,919,2);block(45,416,919,2);
   type('NAME',52,286,'bold 24','monospace',ink);
   block(52,359,414,2,'#7f6947');
   // Only ends of the strokes survived the punch.
   g.lineWidth=5;g.strokeStyle=graphite;g.beginPath();g.moveTo(116,356);
   g.quadraticCurveTo(152,283,177,350);g.moveTo(240,356);g.quadraticCurveTo(275,310,260,342);
   g.lineTo(287,337);g.stroke();
   g.save();g.translate(715,331);g.rotate(-.055);
   g.strokeStyle=oxide;g.lineWidth=7;g.strokeRect(-199,-58,398,116);
   g.lineWidth=2;g.strokeRect(-189,-48,378,96);
   type('ADMITTED',-168,25,'bold 71','monospace',oxide,332);g.restore();
   type('ONE WAY   /   HAVEN   •   AFT BENCH',57,474,'bold 35','monospace',ink,875);
  }else{
   type('H E A R T H    /    A R R I V A L S',78,81,'bold 28','monospace',ink,858);
   block(73,100,875,2);
   for(const v of [193,272,351,430])block(84,v,839,2,'#b6a27a');
   g.save();g.translate(86,186);g.rotate(-.025);
   const hand='"Bradley Hand","Segoe Print","Comic Sans MS",cursive';
   const lines=['I took the early boat.','The clerk let me through','without asking where I’d been.','I’m home.'];
   lines.forEach((s,i)=>type(s,i===3?64:0,79*i,'bold 57',hand,graphite,i===0?835:650));
   g.beginPath();g.moveTo(75,253);g.quadraticCurveTo(174,241,306,251);
   g.lineWidth=3;g.strokeStyle=graphite;g.stroke();g.restore();
  }
  for(const flip of [0,1]){
   g.fillStyle=flip?'#fff4d4':'#573314';
   for(let i=0;i<10000;i++){
    g.globalAlpha=.04+rand()*.17;
    g.fillRect(rand()*1024,rand()*512,.6+rand()*4,.4+rand()*1.6);
   }
  }
  for(let i=0;i<1250;i++){
   const a=rand()*2*Math.PI,d=r+rand()*5;
   g.globalAlpha=.07+rand()*.52;
   block(cx+d*Math.cos(a),y+d*Math.sin(a),2,2,i%4?'#fff2cb':'#845128');
  }
  for(let i=0;i<950;i++){
   g.globalAlpha=rand()*.52;
   block(510+rand()*5,rand()*512,1,2+rand()*10,i%5?'#fff9de':'#775435');
  }
  g.restore();
 }
 return canvas;
}
