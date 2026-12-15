'use strict';

// Two clerks share a forwarding box. The player may have flown a whole
// route before ever hearing their story. Preserve the evidence, not a
// pointer into the rotating two-leg record of an individual hull.
const letterOffices=[
 {system:'Omega-7',port:'Freistadt Base',route:'east',clerk:'Nell Arco',owner:'Independent Miners Guild'},
 {system:'Omega-11',port:'Freital Base',route:'bw04/hessians3',clerk:'Dav Arco',owner:'Red Hessians'}
];
const letterPlans={
 lamps:{name:'Call lamps',good:'Engine Components',count:2,fee:900},
 keys:{name:'Private drawers',good:'Consumer Goods',count:3,fee:0}
};
function letterStop(){
 if(!p||p.mission||!surveyPilotEligible())return -1;
 return letterOffices.findIndex(v=>v.system===p.system&&(!p.port||v.port===p.port));
}
function letterProof(entry,leg){
 const to=letterOffices.findIndex(v=>v.port===leg?.to);
 if(to<0||entry?.type!=='vessel'||!entry.name||leg.from!==letterOffices[1-to].port||
    !leg.berthed||!leg.departure||leg.departure!==leg.arrival||leg.arrival==='Empty commodity hold')return;
 return {to,ship:entry.name,load:leg.arrival,seal:leg.seal};
}
function earlierLetter(to){
 for(const entry of Object.values(p.notebook||{})){
  if(!Array.isArray(entry?.courier))continue;
  for(const leg of entry.courier){
   const proof=letterProof(entry,leg);
   if(proof?.to===to)return proof;
  }
 }
}
// Only count a return shipment when the parts crossed with the scanned load.
function carryLetterParts(e){
 const s=p.box27,i=letterStop();
 if(i<0||s?.phase!=='return'||i===s.proof.to||!(e.packetSeal>s.since)||letterLoad(s).due)return;
 const leg=p.notebook?.[JSON.stringify(['vessel',scannedVesselId(e)])]?.courier?.[0];
 if(leg?.seal===e.packetSeal&&leg.departure)leg.parts=true;
}
function witnessLetterBag(entry,leg,e){
 const proof=letterProof(entry,leg),s=p.box27;
 if(!proof||proof.to!==letterStop()||!e?.cargo||proof.load!==scanCargoText(e))return;
 if(s?.phase==='open'){
  // A second landing cannot pay for the same stamp. Hold one unclaimed
  // consignment per desk, even when a third ship turns up.
  if(proof.seal>s.openedAt&&!s.waiting[proof.to]){
   s.waiting[proof.to]=proof;
   return 'Box 27 · '+letterOffices[proof.to].clerk+' has your '+(s.plan==='keys'?'parcel':'900 cr')+' at the bar.';
  }
 }else if(s?.phase==='return'&&proof.to!==s.proof.to&&proof.seal>s.since){
  if(!leg.parts||letterLoad(s).due)return 'Box 27 · Parts missing on the return leg. Carry them through the fold with a fresh bag.';
  s.reply=proof;s.phase='install';delete s.booking;
  return 'Box 27 · '+proof.ship+' came back with the reply. Meet '+letterOffices[proof.to].clerk+' at the bar.';
 }else if(s?.phase==='watch'){
  s.phase='receipt';s.proof=proof;delete s.booking;
  return 'Box 27 · '+proof.ship+' delivered '+proof.load+'. Take the two scans to '+letterOffices[proof.to].clerk+' at the bar.';
 }
}
function letterBlocker(){
 return letterOffices.map(v=>v.owner).find(k=>factionDisposition(factionStanding(k))==='Hostile'||policeHostileTo(k)||wantedByConcord(k));
}
function letterRestriction(group=letterBlocker()){
 if(!group)return '';
 const flag=DisplayNames.text(group)+' has flagged your ship. ';
 if(policeHostileTo(group)||wantedByConcord(group))return flag+'Clear the outstanding order before joining the mail run.';
 const raise='Raise your standing from '+standingText(factionStanding(group))+' to above '+(-factionThreshold())+'.';
 if(p.port&&brokerOffers().includes(group))return flag+raise+' The broker here also offers an introduction for '+num(reconciliationCost(group))+' cr.';
 return flag+raise;
}
// Book a place in the departure queue, never a ship at the far mouth.
// Only the real launch consumes the reservation, so a cancelled launch
// or a reload at the desk cannot leave a duplicate escort in the world.
function releaseLetterBoat(){
 const s=p.box27,i=letterStop();
 if(i<0||s?.booking!==i)return;
 delete s.booking;
 const stop=letterOffices[i],hub=laneRoutePort(stop.port);
 const route=localPacketRoutes().find(r=>r.id===stop.route);
 if(s.phase==='return'&&letterLoad(s).due){notify('Box 27 · Parts missing. Buy them and rebook at the bar.');return}
 if(!hub||!route||letterRestriction()||!riftPacketLink({walkerPacket:route.id},laneRoutePort(route.fold)))return;
 const state=p.walkerTraffic??={system:p.system,next:0,wait:{}};
 const e=walkerPacket(route,state.next++,hub.pos.slice(),0,true),frame=berthFrame(hub,e);
 Object.assign(e,{docked:true,pos:frame.inside.slice(),cargo:{},vel:[0,0,0],
  npcPort:{phase:'docked',age:0,duration:2,committed:true,port:hub.id,ticket:++portQueueTicket,
   axis:frame.axis,berthRoute:{frame}}});
 s.watch={system:p.system,slot:e.packetSlot,name:e.name};
 notify('Box 27 · Wait for '+e.name+' to launch. Open Pilot log to scan and follow.',7000);
}
function pendingLetter(i){
 const watch=p.box27?.watch;
 const packets=p.riftPackets?.filter(q=>q.to===letterOffices[1-i]?.system&&validRiftPacket(q));
 return packets?.find(q=>q.home.system===watch?.system&&q.home.slot===watch.slot&&q.home.name===watch.name)||
  packets?.find(q=>q.follow);
}
function letterShip(i){
 if(!letterOffices[i]||pendingLetter(i))return;
 const watch=p.box27?.watch;
 const ships=world.filter(e=>e.walkerPacket===letterOffices[i].route&&!e.dead);
 return ships.find(e=>watch&&(watch.system===p.system&&e.packetSlot===watch.slot||e.packetHome?.system===watch.system&&e.packetHome.slot===watch.slot)&&e.name===watch.name)||
  ships.find(e=>e.packetHome&&!e.packetOutbound&&!e.docked&&sensorVisible(e))||
  ships.find(e=>e.packetOutbound&&!e.docked&&sensorVisible(e));
}

const letterVoices=[
 {
  opening:'Two people signed for the same letter last Tuesday. One here, one at Brass. Both signed “Bess Arco.” I was at Bess’s funeral. I brought the chairs.',
  history:'Bess was my sister. Those men who never slept two nights on the same ship used our kitchen for an address. She kept their letters in the cutlery drawer. We ate every dinner with two forks between five of us.',
  reveal:'I took a job at the sorter to keep her box open. Then a woman in a flight suit turned up with her own key. My boy had given out thirty. The girl signed Bess’s name, same as I do.',
  question:'Dav used to ring the mess bell and read out the names. One night a foreman came down to collect a woman’s pay before she did. After that I unwired the bell.',
  lamps:'There’s an old man who can’t see the light from his bunk. The girls have run a lead through the wall for him. Goes on just above his pillow.',
  keys:'A little boy brought in a key on a red string today. Just tall enough to reach the bottom row. Inside was a drawing of his dad’s new ship.'
 },
 {
  opening:'My mother sent me my aunt’s death notice. The envelope came back here yesterday, signed for by my aunt. I’d like you to follow the next bag before the office closes her box.',
  history:'I was nine when Aunt Bess first let me take the bag upstairs. I thought a ship had to have its own house somewhere. Guess I thought the letter box was the front door.',
  reveal:'Aunt Bess used to say nobody should have to put a bunk number on a letter home. I cut keys for the whole shift when she died. Mum’s been answering for Bess at Slate. I do it here.',
  question:'I spent six months with a letter from my little girl sitting in that drawer. Nobody knew what ship I’d taken. She lost two teeth between the picture she sent me and the one I got next.',
  lamps:'Got a light on the washroom mirror. First time it came on, six of us left the room with soap in our hair.',
  keys:'Mum sent over a little tin of red string. I did the keys up like medals. The men wore them to supper.'
 }
];
function letterButton(label,key,disabled=false,cls='act'){
 return button(label,'box27:'+key,cls,'',disabled);
}
function letterJob(s,i){
 if(!s||s.phase==='watch')return i;
 if(s.phase==='receipt')return s.proof.to;
 if(s.phase==='return')return s.proof.to;
 if(s.phase==='install')return s.reply.to;
 return i;
}
function letterLoad(s){
 const plan=letterPlans[s.plan],index=U.goods.findIndex(g=>g.name===plan.good);
 const aboard=p.cargo[plan.good]||0,due=Math.max(0,plan.count-aboard);
 const price=p.port?counterQuote(U.goods[index]).buy:0;
 return {index,price,aboard,due,plan};
}
function letterSummary(s,i){
 if(!s)return 'Witness a mail run in each direction and help two clerks save a shared address. The offices pay 1,500 cr on the first run and 5,600 cr on completion. Allow up to three cargo spaces for parts.';
 if(s.phase==='open'){
  if(s.waiting[i])return s.waiting[i].ship+' has a delivery for you. Collect it at the bar.';
  return (s.plan==='keys'?'Private drawers · One Luxury Consumer Goods per witnessed run.':'Call lamps · 900 cr per witnessed run.')+' Collect at the receiving bar before making another delivery there.';
 }
 const dest=letterOffices[letterJob(s,i)],here=letterOffices[i];
 if(s.phase==='receipt')return 'Take both scans of '+s.proof.ship+' to '+dest.clerk+' in the bar at '+dest.port+'.';
 if(s.phase==='install'||s.phase==='return'){
  const {aboard,plan}=letterLoad(s);
  const parts=plan.good+' · '+aboard+' aboard, '+plan.count+' needed at '+letterOffices[1-s.proof.to].port+'.';
  if(s.phase==='install')return 'Take the signed reply to '+dest.clerk+' in the bar. '+parts;
  if(i!==s.proof.to)return 'The return bag must leave from '+dest.port+'. Book there and witness the run back. '+parts;
  return parts+' Witness the return bag all the way to the berth. The parts travel in your own hold.';
 }
 return 'Follow the mail from '+here.port+' to '+letterOffices[1-i].port+'. Scan the same hold on both sides of the fold. Stay in sensor range until the ship docks.';
}
function letterReceipt(proof){
 return '<div class="box27-stamp"><strong>'+esc(proof.ship)+'</strong> · '+esc(DisplayNames.text(proof.load))+
  '<br>'+esc(DisplayNames.text(letterOffices[1-proof.to].port+' → '+letterOffices[proof.to].port))+' · Both scans matched · Berthed</div>';
}
function letterOptions(i,s){
 if(s?.booking===i)return '<p>Mail flight booked. Launch first, then open Pilot log as the courier leaves the dock.</p>'+
  button('Launch','launch')+letterButton('Release booking','cancel',false,'smallBtn');
 const group=letterBlocker();
 if(group)return '<p>'+esc(letterRestriction(group))+'</p>'+
  (brokerOffers().includes(group)&&!policeHostileTo(group)&&!wantedByConcord(group)?letterButton('Review broker terms','broker'):'');
 const route=localPacketRoutes().find(r=>r.id===letterOffices[i].route);
 if(!route||!riftPacketLink({walkerPacket:route.id},laneRoutePort(route.fold)))return '<p>Cross into this system again to survey the mail route.</p>';
 return letterButton('Book '+route.name+' to '+DisplayNames.text(letterOffices[1-i].port),'book');
}
function letterDesk(tab){
 const i=letterStop();
 if(i<0||!p.port)return '';
 const s=p.box27,stop=letterOffices[i],voice=letterVoices[i],prior=(!s||s.phase==='watch')&&earlierLetter(i);
 if(tab==='concourse'){
  const detail=prior?prior.ship+' · You have a signed delivery. Show the two scans at the bar.':letterSummary(s,i);
  return '<article class="leftcard section"><span class="eyebrow">Forwarding office · '+stop.clerk+'</span><h2>Box 27</h2><p>'+
   esc(DisplayNames.text(detail))+'</p>'+button('Meet '+stop.clerk+' at the bar','dock:bar','act')+
   (s?.booking===i?button('Launch','launch'):'')+'</article>';
 }
 const say=text=>'<p><strong>'+stop.clerk+'</strong> &nbsp; “'+esc(text)+'”</p>';
 let lines='',controls='',brief=letterSummary(s,i);
 if(!s){
  lines=say(voice.opening);
  if(prior)controls=letterReceipt(prior)+letterButton('Show my signed delivery','proof');
  controls+=letterButton('Ask about Bess','ask');
 }else if(s.phase==='watch'){
  lines=say(voice.history);
  controls=(prior?letterReceipt(prior)+letterButton('Show my signed delivery','proof'):'')+letterOptions(i,s);
 }else if(s.phase==='receipt'&&i===s.proof.to){
  lines=letterReceipt(s.proof)+say(voice.reveal);
  if(!s.heard)controls=letterButton(i?'Did you ever miss a letter?':'Why did you cut the bell wire?','listen');
  else lines+=say(voice.question);
  brief='Choose one way to deliver the mail. Collect 1,500 cr now and carry the parts back with the reply.';
  controls+='<div class="box27-paths"><section><strong>Call lamps</strong><p>Alert the whole shift. Earn 900 cr on each later run.</p>'+
   letterButton('Wire lamps · 2 Engine Components','lamps')+
   '</section><section><strong>Private drawers</strong><p>Crews collect in private. Earn 1 × Luxury Consumer Goods on each later run.</p>'+
   letterButton('Cut keys · 3 Consumer Goods','keys')+'</section></div>';
 }else if(s.phase==='return'&&i===s.proof.to||s.phase==='install'&&i===s.reply.to){
  const {due,plan,price,index}=letterLoad(s);
  lines=s.reply?letterReceipt(s.reply):'';
  if(s.phase==='return'&&due)lines+=say(s.plan==='keys'?'The drawer fronts are the only part we can’t cut here. There’s a cabinet maker down at the market.':'We can make the lamps from old warning panels. Get the relays at the engine counter.');
  if(due&&standardDealerStock('goods').includes(index)){
   const total=price*due;
   controls+=letterButton('Buy '+due+' × '+plan.good+' · '+num(total)+' cr','buy',holdSize()-load()<due||p.credits<total);
   if(holdSize()-load()<due||p.credits<total)controls+='<p>Free '+due+' cargo spaces and bring '+num(total)+' cr, or source the parts elsewhere.</p>';
  }
  if(s.phase==='return'){
   if(!due)controls+=letterOptions(i,s);
   else if(s.booking===i)controls+=letterButton('Release booking','cancel',false,'smallBtn');
  }
  else controls+=letterButton('Install '+plan.name.toLowerCase()+' · deliver parts for 5,600 cr','install',!!due);
 }else if(s.phase==='open'){
  lines=say(voice[s.plan]);
  if(s.heard&&i===1-s.proof.to&&(!i||s.plan==='lamps'))lines+=say(i?'Mum told you about the foreman? We moved the lamp off the public stair. You have to be inside the mess to see it.':'You told me about the picture. I put a chair by the window so he can sit down and read the next one.');
  if(s.waiting[i]){
   const full=s.plan==='keys'&&load()>=holdSize();
   controls=letterReceipt(s.waiting[i])+letterButton(s.plan==='keys'?'Collect 1 × Luxury Consumer Goods':'Collect 900 cr','claim',full);
   if(full)controls+='<p>Free one cargo space. Your parcel will wait.</p>';
  }
  controls+=letterOptions(i,s);
 }else{
  lines=say('The other half of that bag is still across the Rift. I’ll be here when you get back.');
 }
 const intro='<p>'+esc(DisplayNames.text(brief))+'</p>';
 const actions='<div class="actions">'+controls+'</div>';
 const early=!s||s.phase==='watch'||s.phase==='return';
 return '<article class="leftcard section box27"><header><h2>Box 27</h2><span class="eyebrow">Mail office · '+stop.clerk+'</span></header>'+
  lines+(early?actions+intro:intro+actions)+'</article>';
}
function letterLog(){
 const s=p.box27,i=letterStop();
 if(!s||p.port||p.mission||!surveyPilotEligible())return '';
 const song=riftSongLead(s.song);
 if(i<0){
  if(s.phase==='open')return song?'<p>'+esc(song)+'</p>':'';
  const stop=letterOffices[s.phase==='install'?s.reply.to:s.proof?.to??0];
  return '<p>Box 27 · Resume at '+esc(DisplayNames.text(stop.port))+' in '+esc(DisplayNames.text(stop.system))+'.</p>';
 }
 let text=letterSummary(s,i),actions='';
 const home=letterOffices[i],port=laneRoutePort(home.port),e=letterShip(i);
 const fold=laneRoutePort('hole:'+letterOffices[1-i].system);
 const activeLeg=e&&p.notebook?.[JSON.stringify(['vessel',scannedVesselId(e)])]?.courier?.[0];
 const returning=e?.packetHome&&!e.packetOutbound&&!e.docked&&activeLeg?.parts&&activeLeg.seal===e.packetSeal;
 const cross=s.phase==='receipt'&&i!==s.proof.to||s.phase==='install'&&i!==s.reply.to||s.phase==='return'&&i!==s.proof.to&&!returning;
 const required=s.phase==='receipt'||s.phase==='install'||s.waiting?.[i];
 const goal=cross?fold:port;
 if(!transit&&!warp&&!flight.sequence){
  if(e&&!required&&!cross){
   const leg=activeLeg;
   const inbound=!e.packetOutbound&&e.packetHome&&e.npcPort?.phase!=='launch'&&e.routePrevious!==port?.id;
   const read=leg&&leg.seal===e.packetSeal&&!leg.berthed&&(inbound?leg.arrival:leg.departure);
   const visible=!e.docked&&sensorVisible(e);
   if(e.docked||e.npcPort?.phase==='launch'){
    text=e.name+' · Wait for departure. Scan after the ship clears the door.';
    if(leg?.berthed&&e.packetHome)text=e.name+' · Mail run ended. Dock to collect a receipt or book a fresh run.';
   }
   else if(!visible)text='Lost the signal. Return to the mail office or find another courier.';
   else{
    text=e.name+' · '+displayDistance(dist(flight.pos,e.pos))+' · '+(inbound?'Inbound':'Outbound')+' · '+(read||'Scan within 2 km')+'. ';
    text+=inbound?'Stay close until the courier berths. Then request your own clearance.':
     read?'Join formation and follow through the fold. Scan again on the far side.':'Scan before following. Match this load on the far side.';
    if(inbound&&(!leg?.departure||leg.seal!==e.packetSeal))text+=' The outbound stamp is missing. Witness a fresh run to earn a receipt.';
    if(!read)actions+=letterButton('Scan '+e.name,'scan',!canScanShip(e),'smallBtn');
    if(!e.npcPort&&!isHostile(e)&&flight.auto!==e.id)actions+=button('Follow '+e.name,'contactwing:'+e.id,'smallBtn');
    actions+=button('Select ship','lock:'+e.id,'smallBtn');
   }
  }
  const packet=pendingLetter(i);
  if(packet&&fold&&!required&&!cross){
   text=packet.home.name+' entered the fold. Follow within '+Math.ceil(45-packet.age)+' seconds.';
   if(flight.auto!==fold.id&&canRouteToBerth(fold))actions=letterButton('Follow through fold','cross',false,'smallBtn');
  }else if((!e||required||cross||e.docked||!sensorVisible(e))&&canRouteToBerth(goal))
   actions+=letterButton(cross?'Cross to '+DisplayNames.text(letterOffices[1-i].port):'Dock at '+DisplayNames.text(home.port),cross?'cross':'dock',false,'smallBtn');
 }else if(transit)text='Keep formation through the crossing. Scan again once clear.';
 return (song?'<p>'+esc(song)+'</p>':'')+'<details class="freight-bills" '+(s.phase!=='open'||s.waiting?.[i]||e?'open':'')+'><summary>Box 27 · '+home.clerk+
  '</summary><section>'+esc(DisplayNames.text(text))+'<div class="actions">'+actions+'</div></section></details>';
}
function letterAction(key){
 const i=letterStop(),s=p.box27;
 if(i<0||transit||warp||flight.sequence)return;
 const stop=letterOffices[i],here=s?.proof?.to===i;
 if(mode==='menu'&&page==='log'&&!p.port&&s){
  if(key==='scan'){
   const e=letterShip(i);
   if(!e||!canScanShip(e)||!scanShip(e))return;
   sound('scan');save();logPage();
  }else if(key==='dock'||key==='cross'){
   const goal=laneRoutePort(key==='dock'?stop.port:'hole:'+letterOffices[1-i].system);
   if(canRouteToBerth(goal)){stack.length=0;enterFlight();plotLocalCourse(goal,true)}
  }
  return;
 }
 if(mode!=='station'||p.port!==stop.port||lastPortTab!=='bar')return;
 if(key==='song')return riftSing(i);
 if(residentVisit()?.selected)return;
 if(key==='crew'){
  const seats=ui.querySelector('.quiet-people');
  seats?.querySelector('button')?.focus({preventScroll:true});seats?.scrollIntoView({block:'center'});
  return;
 }
 if(key==='broker'){
  const group=letterBlocker();
  if(!group||!brokerOffers().includes(group))return;
  const offer=ui.querySelector('[data-action="reconcile:'+encodeURIComponent(group)+'"]');
  const row=offer?.closest?.('.introduction-desk'),list=row?.closest('details');
  if(list){
   list.open=true;row.tabIndex=-1;row.focus({preventScroll:true});row.scrollIntoView({block:'center'});
  }
  return;
 }
 let line;
 if(!s&&key==='ask'){
  p.box27={phase:'watch'};
  line=letterVoices[i].history;
 }else if((!s||s.phase==='watch')&&key==='proof'){
  const proof=earlierLetter(i);if(!proof)return;
  p.box27={phase:'receipt',proof};
  line=letterVoices[i].reveal;
 }else if(key==='book'&&s&&(s.phase==='watch'||s.phase==='return'&&here&&!letterLoad(s).due||s.phase==='open')){
  const route=localPacketRoutes().find(r=>r.id===stop.route);
  if(!route||s.booking!=null||letterRestriction()||!riftPacketLink({walkerPacket:route.id},laneRoutePort(route.fold)))return;
  s.booking=i;
 }else if(key==='cancel'&&s?.booking===i){
  delete s.booking;
 }else if(key==='listen'&&s?.phase==='receipt'&&here&&!s.heard){
  s.heard=true;line=letterVoices[i].question;
 }else if(s?.phase==='receipt'&&here&&Object.hasOwn(letterPlans,key)){
  s.plan=key;s.phase='return';s.since=p.nextPacketSeal||0;
  p.credits+=1500;notify('Box 27 · 1,500 cr received for the first run');
 }else if(key==='buy'&&(s?.phase==='return'&&here||s?.phase==='install'&&s.reply.to===i)){
  const {index,due,plan}=letterLoad(s);
  if(!due||!tradeCommodity(index,due,false))return;
  observeCargo(plan.good,'Box 27');
 }else if(key==='install'&&s?.phase==='install'&&s.reply.to===i&&!here){
  const {plan,due}=letterLoad(s);if(due)return;
  handOverCargo(plan.good,plan.count);
  s.phase='open';s.waiting={};s.openedAt=p.nextPacketSeal||0;
  p.credits+=5600;notify('Box 27 · '+plan.name+' installed · 5,600 cr received');
  line=letterVoices[i][s.plan];
 }else if(key==='claim'&&s?.phase==='open'&&s.waiting[i]){
  const plan=letterPlans[s.plan],proof=s.waiting[i];
  if(plan.fee)p.credits+=plan.fee;
  else{
   if(load()>=holdSize())return;
   const good='Luxury Consumer Goods',n=p.cargo[good]||0;
   p.basis??={};p.basis[good]=(p.basis[good]||0)*n/(n+1);p.cargo[good]=n+1;
   observeCargo(good,'Box 27');
  }
  delete s.waiting[i];
  notify('Box 27 · '+proof.ship+' · '+(plan.fee?'900 cr paid':'Parcel loaded'));
 }else return;
 log('Box 27 · '+letterSummary(p.box27,i));
 save();stationPage('bar');
 if(line&&prefs.voice)AudioDeck.playConversation(stop.clerk,[line]);
}
