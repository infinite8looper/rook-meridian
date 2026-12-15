'use strict';

// Silver Landing certifies a loader by the tally from the far end of
// the run. The receiving clerks, not the pilot's current hold, supply it.
const liftLines={
 mo:{
  offer:'My daughter can put a pallet through that hatch with an inch to spare. I’m the examiner. They took one look at our surnames and sent the form back.',
  help:'I can sign for what came off the ship. For what Pia put on, we need somebody at the other end. Uli used to examine me. He’ll do it.',
  phone:'You’ll get her on the hoist phone. Give it a minute. She has to take her gloves off to press the little button.',
  silver:'She brought her things up to my office. I went down for a coffee. When I got back my desk was facing the window. I’ve wanted it there for years.',
  cedar:'She rang from the spindle shop to ask how to turn on the heat. I let her look for the switch for a bit before I told her to start a lathe.'
 },
 pia:{
  phone:'I was fourteen when Dad let me run the empty hook. The first thing I picked up was his hat. I could hear him laughing all the way up the shaft.',
  shore:'Here I’d get the high lift and a class of six on Fridays. I’ve been saving my mistakes in a little book. Enough in there to keep them busy till winter.',
  float:'At Cedar I’d have to catch the pallet off a moving tug. Uli says I’d hate it for about a week. I keep dreaming about the second week.',
  silver:'One of the six has already got my hat. I told her I’d pass her if she could put it back.',
  cedar:'I missed the first pallet by a whole arm’s length. The tug came round again. The pilot held his coffee up to the glass and waited till I caught it.'
 },
 uli:{
  check:'The ship came in loaded and left loaded. She only ran the hook for one of those jobs. Which load am I signing for?',
  wrong:'That one came off at Silver Landing. I need the count we took off here. She’s been waiting quite long enough. Try again.',
  pass:'That’s my mark on the bottom. She’s passed. They’ll pay her fare to either post. You’ve seen both yards. Where would you send a good pair of hands?',
  silver:'I’ll send her my old chalks. When you see her, ask her to leave a little space on the board for the quiet ones.',
  cedar:'I’d best clear her a locker. There’s one with a pair of boots still in it. I’ll take them home tonight.'
 }
};
const liftOperator={
 id:'pia',name:'Pia Rill',role:'Certified lift operator',faction:'Bounty Hunters Guild',misn:[.900376,1.687204],
 intro:'Come up and have a look. If you stand just here, you can see the whole run of the cable.',
 returning:'Hands off the little blue lever. It rings the bell in the canteen.',rumors:[],
 missionReplies:{
  active:'I’ve moved the lesson indoors till you give us the all clear.',
  success:'You got the line open in time. I let the youngest one bring your bags in.',
  failed:'Come inside. There’s no sense both of us watching that red lamp.',
  abandoned:'I had to let the next shift go. A call would have helped.'
 }
};
const liftRoom=(()=>{
 const guild='Bounty Hunters Guild',freight='Universal Shipping',yard='Kishiro Technologies',food='Synth Foods';
 const people=[
  {id:'mo',name:'Mo Rill',role:'Canteen steward',faction:guild,rumors:[],
   intro:'That hook by the door is for coats. The one above the table takes a quarter of a ton. Please don’t mix them up.',
   returning:'We’ve put a little notice on the big one. People still hang their coats on it.'},
  {id:'iri',name:'Iri Tan',role:'Claims pilot',faction:guild,misn:[.900376,1.687204],rumors:[['liftRadio',0],['liftPad',1]],
   intro:'I used to sit by the window with a pair of field glasses. Now I get paid to go and see for myself.',
   returning:'I lent the glasses to the cook. She likes to know how many are coming.',
   missionReplies:{
    active:'Keep your receiver on. I’m working the desk until you get back.',
    success:'I wrote the time down twice. The second time I remembered to stop the clock.',
    failed:'They sent the relief out. Sit down before you fall down.',
    abandoned:'I’d already told the desk you were on your way. I had to go myself.'
   }},
  {id:'moss',name:'Cal Moss',role:'Guild quartermaster',faction:guild,bribes:[guild],rumors:[['liftChits',0]],
   intro:'Every Tuesday I issue six pairs of gloves. Every Wednesday I get eleven left ones back.',
   returning:'I’ve started issuing them on a string.',
   bribeLines:{[guild]:'I take the roll for the Guild. I can get you a hearing if you put up the bond.'},
   receipts:{[guild]:'There’s your mark. Pick your gloves up on Tuesday.'}},
  {id:'mei',name:'Mei Baird',role:'Rigging inspector',faction:yard,bribes:[yard],rumors:[['liftWire',0],['liftSound',1]],
   intro:'The end of the cable goes in my bag. I take it to the mill so they can see where it wore through.',
   returning:'They sent it back polished. It’s a paperweight now.',
   bribeLines:{[yard]:'Our yard takes a reference from any inspector. I can send one in with your fee.'},
   receipts:{[yard]:'They know your call sign now. They’ll still want a look at your cables.'}},
  {id:'orin',name:'Orin Dey',role:'Water carrier',faction:freight,rumors:[['liftWater',0]],
   intro:'I take water out and bring the empties home. Some days the empties make more noise than the engines.',
   returning:'I turned the empties upside down. Half a bath in the bottom of my hold.',
   knowledge:[['liftCedar',460,0]],reportLines:{liftCedar:'I keep a copy of the prices at Cedar Anchor. Want to see what the motor shop buys?'},
   reportReceipts:{liftCedar:'Keep that one. I’ll get another from the drivers.'}},
  {id:'suli',name:'Suli Kern',role:'Cold store clerk',faction:food,rumors:[['liftCake',0]],
   intro:'I’ve got a wedding cake in the cold store and two people with the same claim number.',
   returning:'They were marrying each other. I had to give them both a slice.',
   knowledge:[['liftMesa',680,0]],reportLines:{liftMesa:'I’ve got the rates for Verdant Reach. I marked the goods they can take cold.'},
   reportReceipts:{liftMesa:'The red pencil smudges. Wait a moment before you fold it.'}}
 ];
 return {port:'Deshima Station',key:'regionalBar',people,byId:new Map(people.map(q=>[q.id,q])),density:4,
  weights:[[guild,5],[freight,3],[yard,2],[food,2]],publicBroker:true,publicRound:true,
  liveBar:(...args)=>anchorBarBody(...args),aside:liftAside,speech:liftSpeech,
  bounds:[0,10,0,6],seats:{counter:[1,4,1,0],cage:[4,1,0,1],galley:[7,2,0,1],hook:[9,4,-1,0],phone:[4,5,0,-1]},
  seatNames:{counter:'Canteen hatch',cage:'Lift cage',galley:'Galley stool',hook:'Under the hook',phone:'Hoist phone'},
  reports:{liftCedar:['Kepler','Ames Research Station'],liftMesa:['Colorado','Pueblo Station']},
  lines:{
   liftRadio:'The Aster boats leave a receiver on in the canteen. You can hear their pilots call for the loading gang.',
   liftPad:'A loaded transport waits outside the door for its escort. That’s when I get close enough to read the hold.',
   liftChits:'The office signs for what actually came off the ship. Keep the scan. You can claim for the difference.',
   liftWire:'A bit of white wool tied to a stay tells me more about the fans than that whole row of gauges.',
   liftSound:'They play the shift bell over the old hoist phone. If it rings twice, somebody’s still in the cage.',
   liftWater:'Over at Cedar you can watch the water go straight from the freight tanks into the cooling loop.',
   liftCake:'The last cake went out on a passenger tug. They had to buy a seat for it.'
  }};
})();

// The licence takes effect on a later landing. Reserve the first shift
// until Rook meets Pia. Thereafter she draws a seat like any Guild regular.
for(const room of [liftRoom,spindleRoom])room.byId.set(liftOperator.id,liftOperator);
function liftShift(room){
 const s=p.liftBook;
 return s?.post&&room===(s.post==='silver'?liftRoom:spindleRoom)&&p.regionalBarArrivals?.[room.port]>s.after;
}
function liftWitness(person){
 if(person!==liftOperator||!liftShift(residentRoom())||!quietCanTalk(person)||p.liftBook.met)return;
 p.liftBook.met=true;
 log('A lift of her own · Pia is taking Guild work at '+p.port+'.');
}
function liftFullLoad(bill){
 return bill?.lines?.length&&bill.lines.every(row=>row.seen>0&&row.received===row.seen);
}
// Early signed loads recorded only the call sign and registration.
function liftSameShip(arrival,carrier,birth){
 return arrival?.carrier===carrier&&(arrival.hullBirth==null||birth==null||arrival.hullBirth===birth);
}
function liftIncoming(){
 // Saved scans outlive the six-row station log. Only the most recent
 // Silver arrival and a subsequent Cedar signature make a complete pair.
 const trips=[];
 for(const [registration,entry] of Object.entries(p.notebook||{})){
  if(!entry.waybills?.length)continue;
  const i=entry.waybills.findIndex(b=>b.port===liftRoom.port);
  if(i<0)continue;
  const arrival=entry.waybills[i],next=entry.waybills[i-1];
  if(!liftFullLoad(arrival))continue;
  const receipt=next?.port===spindleRoom.port&&liftFullLoad(next)&&liftSameShip(arrival,next.carrier,next.hullBirth)?next:null;
  trips.push({registration,arrival,receipt});
 }
 return trips;
}
function liftSign(registration,bill){
 const s=p.liftBook;
 if(!s||s.receipt||!liftFullLoad(bill))return;
 if(bill.port===liftRoom.port&&!s.arrival){
  Object.assign(s,{registration,arrival:bill});
  log('A lift of her own · '+bill.carrier+' unloaded at Silver Landing. Scan the same ship after it reloads.');
 }else if(bill.port===spindleRoom.port&&s.registration===registration&&liftSameShip(s.arrival,bill.carrier,bill.hullBirth)){
  s.receipt=bill;
  log('A lift of her own · Return load signed. Ask Uli Sorn in the Cedar Anchor bar to examine the sheets.');
  notify('Return load signed · Meet Uli at Cedar Anchor');
 }
}
function liftNote(){
 const s=p.liftBook;
 if(!s)return '';
 if(s.post){
  const port=s.post==='silver'?'Silver Landing':'Cedar Anchor';
  return s.met?'Pia Rill works the '+port+' lift. Look for her in the bar between jobs.':
   'Pia accepted the '+port+' post. Meet her in the bar on your next landing there.';
 }
 if(s.passed)return 'Pia passed. Recommend a post to Uli at Cedar Anchor.';
 if(s.receipt)return 'Both receipts are here. Show Uli Sorn at the Cedar Anchor bar the load Pia put aboard at Silver Landing.';
 if(!s.arrival)return 'In Aster scan a loaded transport bound for Silver Landing within 2 km. Join formation through the gate. Stay until it unloads.';
 return s.arrival.carrier+' · Scan its new load within 2 km after it leaves Silver Landing. Join formation to Cedar Anchor and stay until it unloads. If you miss it, take another inbound receipt to Mo.';
}
function liftCarrier(){
 const s=p.liftBook;
 if(!s?.arrival||s.receipt||p.port||transit||warp)return null;
 return world.find(e=>e.asterSerial!=null&&!e.dead&&!e.docked&&liftSameShip(s.arrival,e.name,e.hullBirth)&&
  JSON.stringify(['vessel',scannedVesselId(e)])===s.registration&&(e.backhaul||e.asterReceiptDue)&&sensorVisible(e));
}
function liftStubs(s){
 return [s.arrival,s.receipt].filter(Boolean).map(b=>'<h4>'+esc(DisplayNames.text(b.port+' · '+b.carrier))+'</h4>'+freightReceiptRows(b.lines)).join('');
}
function liftLog(){
 const s=p.liftBook;if(!s)return '';
 const e=liftCarrier();
 let controls='';
 if(e){
  controls=button('Select carrier','lock:'+e.id,'smallBtn');
  if(canScanShip(e))controls+=button('Scan load','lift:scan','smallBtn');
  if(e.scanReport)controls+=button('Join formation','contactwing:'+e.id,'smallBtn');
 }
 return '<details class="freight-bills lift-watch"><summary>A lift of her own · '+(s.post?'Posted':s.receipt?'Signed':'Witness')+'</summary><p>'+
  esc(DisplayNames.text(liftNote()))+'</p><div class="actions">'+controls+'</div>'+liftStubs(s)+'</details>';
}
function liftHost(){
 const room=residentRoom(),s=p.liftBook;
 if(!room)return;
 if(s?.post)return !s.met&&liftShift(room)?liftOperator:null;
 if(room===liftRoom&&!s?.receipt)return room.people[0];
 if(room===spindleRoom&&s?.receipt)return room.byId.get('uli');
}
function liftDesk(){
 const person=liftHost();if(!person)return '';
 const note=liftNote()||'Mo Rill needs an independent witness for his daughter’s lift licence. The Guild pays 1,350 cr for the two signed loads.';
 return '<article class="leftcard section"><span class="eyebrow">Canteen</span><h2>A lift of her own</h2><p>'+
  esc(DisplayNames.text(note))+'</p>'+button('Meet '+person.name+' at the bar','lift:meet','act')+'</article>';
}
function liftSpeech(person){
 const s=p.liftBook;
 if(person===liftOperator&&quietCanTalk(person)&&s?.post)return [liftLines.pia[s.post]];
 if(person===spindleRoom.byId.get('uli')&&s?.receipt)return [liftLines.uli[s.post||(s.passed?'pass':s.wrong?'wrong':'check')]];
 if(person!==liftRoom.people[0])return [];
 if(!s)return [liftLines.mo.offer];
 if(s.post)return [liftLines.mo[s.post]];
 return [liftLines.mo.help,s.question?{speaker:liftOperator.name,line:liftLines.pia[s.question]}:liftLines.mo.phone];
}
function liftAside(person){
 const lines=liftSpeech(person);if(!lines.length)return '';
 const s=p.liftBook,btn=(label,key)=>button(label,'lift:'+key,'act');
 let controls='',prompt='';
 if(person===liftRoom.people[0]&&!s?.post){
  if(!s){
   prompt='Witness both loads of one Silver Landing transport for Pia’s lift licence. The Guild pays 1,350 cr when she takes a post. You can keep your current assignment.';
   controls=btn('Take the witness book','take');
  }else{
   controls=btn('Call Pia','phone')+btn('Ask about teaching','shore')+btn('Ask about tug work','float');
   if(!s.receipt)liftIncoming().forEach((trip,i)=>{
    if(trip.registration!==s.registration||!liftSameShip(s.arrival,trip.arrival.carrier,trip.arrival.hullBirth))controls+=btn('Use '+DisplayNames.text(trip.arrival.carrier),'ship-'+i);
   });
   if(s.arrival&&!s.receipt)controls+=btn('Wait for the next inbound load','next');
  }
 }else if(person===spindleRoom.byId.get('uli')&&!s.post){
  if(!s.passed){
   prompt='Which tally is for the cargo Pia loaded at Silver Landing?';
   for(const [i,b] of [s.arrival,s.receipt].entries())controls+=btn(DisplayNames.text(b.port)+' · '+b.lines.map(row=>row.received+' × '+DisplayNames.text(row.name)).join(', '),'sheet-'+i);
  }else{
   prompt='Pia will take Guild work in the bar at the post you recommend. This is a permanent choice.';
   controls=btn('Teach at Silver Landing','silver')+btn('Work the tugs at Cedar Anchor','cedar');
  }
 }
 return '<section class="quay-letter lift-watch"><h3>A lift of her own</h3>'+lines.map(t=>'<p>'+esc(t.speaker?t.speaker+' · '+t.line:t)+'</p>').join('')+
  (s&&!s.post?'<p>'+esc(DisplayNames.text(liftNote()))+'</p>'+liftStubs(s):'')+
  (prompt?'<p>'+esc(prompt)+'</p>':'')+'<div class="actions">'+controls+'</div></section>';
}
function liftAction(key){
 const s=p.liftBook;
 if(key==='meet'&&mode==='station'&&lastPortTab==='concourse'){
  const person=liftHost();if(!person)return;
  stationPage('bar');quietBarAction('talkresident',person.id);
  ui.querySelectorAll('.lift-watch')[0]?.scrollIntoView?.({block:'nearest'});
  return;
 }
 if(key==='scan'&&mode==='menu'&&page==='log'){
  const e=liftCarrier();
  if(e&&canScanShip(e)&&scanShip(e)){
   sound('scan');logPage();
   const watch=ui.querySelectorAll('details.lift-watch')[0];
   if(watch){watch.open=true;watch.scrollIntoView?.({block:'nearest'})}
  }
  return;
 }
 if(mode!=='station'||lastPortTab!=='bar'||s?.post)return;
 const room=residentRoom(),v=residentVisit();
 if(!v?.selected)return;
 if(room===liftRoom&&v.selected==='mo'){
  if(!s&&key==='take'){
   const trips=liftIncoming();
   p.liftBook={...(trips.find(t=>t.receipt)||trips[0])};
   log('A lift of her own · '+liftNote());
  }else if(s&&['phone','shore','float'].includes(key))s.question=key;
  else if(s?.arrival&&!s.receipt&&key==='next'){
   delete s.registration;delete s.arrival;
   log('A lift of her own · '+liftNote());
  }else if(s&&!s.receipt&&/^ship-\d+$/.test(key)){
   const trip=liftIncoming()[Number(key.slice(5))];if(!trip)return;
   Object.assign(s,trip);
   log('A lift of her own · '+liftNote());
  }else return;
 }else if(room===spindleRoom&&v.selected==='uli'&&s?.receipt){
  if(!s.passed&&(key==='sheet-0'||key==='sheet-1')){
   if(key==='sheet-0')s.wrong=true;
   else {s.passed=true;delete s.wrong;log('A lift of her own · Uli stamped Pia’s licence.')}
  }else if(s.passed&&(key==='silver'||key==='cedar')){
   s.post=key;
   s.after=p.regionalBarArrivals?.[key==='silver'?liftRoom.port:spindleRoom.port]||0;
   p.credits+=1350;
   log('A lift of her own · 1,350 cr paid. '+liftNote());
   notify('Witness fee · 1,350 cr');
  }else return;
 }else return;
 save();stationPage('bar');
 ui.querySelectorAll('.lift-watch')[0]?.scrollIntoView?.({block:'nearest'});
 const takes=liftSpeech(room.byId.get(v.selected)).slice(-1);
 if(prefs.voice&&takes.length)AudioDeck.playConversation(room.byId.get(v.selected).name,takes);
}
