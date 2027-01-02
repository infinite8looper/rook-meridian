'use strict';
const lairTalk={
 seal:['President Ivers','I have a message for each of the other colonies. Three offices have answered in exactly the same words. Even the mistake in the second sentence is the same.'],
 glass:['Kade','A year ago I could have told you which desk each of those letters went across. I wish I had something more useful to tell you now.'],
 messSlip:['Ward','See the thumbprint on this work order? First time I saw it you were standing at the Hearth repair counter. The clerk wanted a deposit and you were counting the coins twice.'],
 messDebt:['Rook','He let me fly. I always wondered what changed his mind.'],
 messSignature:['Ward','Turn it over. That’s my signature. I figured if you skipped town I’d at least get your wrench set.'],
 messSide:['Rook','I used to think the uniform made you a safe man to owe money. These days I look at the person wearing it first.'],
 messMugs:['Ward','You can keep the wrenches. I’d settle for having coffee with somebody who remembers me in that uniform.'],
 cupHome:['Ward','The families bought us a round. All three boats, one little bill. See those extra holes? Pella’s nephew got hold of the punch.'],
 cupFound:['Ward','This came from the yard clinic. They gave Pella her coat back. First thing she did was take that key and scratch our names on here.'],
 cupWatch:['Ward','The woman on the night desk sent these up. She says you can tell who’s waiting for a call. They let the coffee go cold.'],
 cupDesk:['Ward','Got a note from the night desk. They took the pot down to the phones. Now nobody has to give up a place in line.'],
 cupPocket:['Ward','You saved that ticket? Here, put the cup in my other hand. I can still feel my fingers on that one.'],
 messChair:['Kade','That chair’s mine. Ellis, give me a minute with him before you sell him anything else.'],
 messJob:['Rook','Pull up another chair. Every time you ask me to stand up we end up a long way from my coffee.'],
 messTerms:['Kade','One recovery flight. Senet thinks the Folio can show us how to stop the Choir, but it only wakes on one of their power cells. So we go into the cloud, take a live one with your tractor and bring it to Juniper Beacon. We don’t know who’s inside.'],
 messRefit:['Ward','I hung your cup on the hook by the galley door. Nobody signs for a ship while the repair clerk still has the keys. How did you get on?'],
 messReturn:['Rook','The clerk got paid this time. Tell me again where you want me to put that cradle.'],
 messUnpaid:['Rook','Tell me again where you want me to put that cradle.'],
 messList:['Rook','I have one condition. If a man in a white coat asks me to lie down for a minute, one of you stays by the door.'],
 messReceipt:['Ward','I’ll put that on the back of the order. There’s room under my name.'],
 messBench:['Kade','Mara and Rowan went ahead to the colony. They left a message on the bench circuit. Listen to what happens when they try to wake the Folio.'],
 messSize:['Rook','She burned through a whole lab supply? What do I tell the man downstairs when he asks how big a clamp we need?'],
 messCradle:['Ward','Tell him to leave both jaws loose. We’ll close them with the tractor running. If you knock the cell out with a gun, there won’t be anything left to take home.'],
 messRoute:['Kade','Once we have it, fly straight to the colony. Senet wants to take it off your hands in person. We can still get supplies on the flight deck before we go.'],
 bunk:['Ward','You used to ask me how much farther we could get on the money in your pocket, Elias. I miss having a question I could answer with arithmetic.'],
 pay:['Rook','I was wondering how far we could get with a borrowed carrier and a president who writes her own mail. I liked your old sums better.'],
 need:['Mara Senet','The brass leaves inside the Folio fit together. We can make it draw current off the bench for half a second. Then it reaches back and turns the whole bench off.'],
 source:['Orrel','Our survey found a power source across a hole near our home system. Nothing else in the cloud is giving a return. I can take the carrier in to drop you. I can’t hold the passage for you.'],
 offer:['Kade','Ward has a cradle that will hold the thing in your tractor well. Before he spends another hour under your ship, are you coming?'],
 signed:['Rook','I’ll bring it back in one piece. Make the cradle wide enough to get it out again. Our scientists are going to want their hands on it.'],
 aboard:['Ward','Come up on deck when you’re ready. I’d like both of my boots back from under your landing gear before you launch.'],
 coast:['Orrel','Long range puts the source at the centre of a large structure. The plasma screens out the rest. We have no signal from a ship or a gun. Sending you our last bearing.'],
 weight:['Kade','The hole is getting narrower. Will she fit through again?'],
 ferry:['Orrel','Only if I take her through now. It will carry a fighter for about ten minutes longer. Get back through it and meet us at home.'],
 flank:['Ward','You’ve got the middle, Elias. I’ll take your port wing and Nami has the other side. I can see our wake in the cloud.'],
 dropFix:['Orrel','Mark the return aperture now. You won’t see our lights to come back by. Juniper Beacon will keep a receiver open for your flight.'],
 dropKade:['Kade','I’ve got your exhaust in sight, Ellis. Keep it there. I’m taking the other quarter.'],
 dropEcho:['Ward','My rangefinder just gave me three different distances to the same target. The nearest one is the roof. Those other echoes are coming back from inside.'],
 dropTop:['Ward','There’s a second skin underneath the first. I’ve marked the feeds around the edge. When the last one goes dark, take the opening on top.'],
 halfMinute:['Ship computer','Thirty seconds to aperture collapse.'],
 shadow:['Kade','There’s a shadow beneath us. We’ve been picking up the roof and reading it as the floor. That’s how big it is.'],
 pulse:['Ward','Did you feel that through the seat? The whole surface moved. Those lights are turning towards us.'],
 awake:['Kade','Choir fighters coming off the hull. It was never empty. Three feeds on the outer rim are holding a field across the north vent. I’m sending their positions.'],
 two:['Ward','The near feed is out. I can see the other two through the cloud.'],
 one:['Kade','One live feed. The shield is still across the vent.'],
 vent:['Ward','The roof is clear. The bright rim at the northern end is hollow. Fly down inside it. Nami and I will keep their fighters up here.'],
 ribs:['Rook','The ribs are lit on the inside. There’s a regular beat to it. I thought I was hearing it on the radio until I turned the set down.'],
 kadeHull70:['Kade','I took one across the canopy. I can see through the cracks. Keep going.'],
 kadeHull40:['Kade','Ward, there’s daylight through my port tank. Take the fighter on that side, please.'],
 kadeHull10:['Kade','Elias, if my suit beacon comes on, bring the cell home first. That’s an order.'],
 wardHull70:['Ward','There goes the paint I paid a week’s wages for. Hull’s holding.'],
 wardHull40:['Ward','Nami, I’ve lost my starboard pedals. Call the break a little early for me.'],
 wardHull10:['Ward','My pressure gauge is on the stop. Keep talking, Elias. I can still hear your set.'],
 coreSignal:['Kade','Rook, the rock’s between us now. Key your transmitter twice if you can hear me.'],
 coreCount:['Ward','Two clicks. I’ve got him. Nami, carry on talking. He used to find our landing strip just by following the voice.'],
 coreLight:['Kade','Elias, the light ahead should go green when the collar’s close. Bring the cradle underneath it. We’ll meet you at the other end.'],
 keelRead:['Kade','There he is, underneath us. Ellis, do you see a cell on his belly?'],
 keelLoad:['Ward','Seated on both jaws. His landing lights are shining straight through it.'],
 keelGuard:['Kade','Then give him room to turn. I have a whole new flight climbing up the keel.'],
 keelLeave:['Ward','That’s our gap. Come round on my left and open your cruise drive.'],
 holeRequest:['Kade','Night Ferry, recovery flight returning. We have a live cell and company. Is your end of the passage clear?'],
 holeSignal:['Orrel','I can hear the cell on your signal. I’m holding the mouth open. I can’t keep the fighters from following.'],
 holeAnswer:['Kade','Let them follow us, then. My people are coming through together.'],
 coil:['Mara Senet','If you can hear me, there should be a collar around the source. Take the cell in the tractor. The structure itself is several million tons of bad company.'],
 cradle:['Rook','It’s in the cradle. That sound hasn’t stopped. I can hear it behind my head now.'],
 breakaway:['Kade','Straight back out of the vent. Get to the hole. The more we shoot down the more they send after us.'],
 out:['Ward','I see you! I’m taking the high side. Don’t wait for a clear shot. We need to cross while we can.'],
 failed:['Orrel','We’ve lost the aperture on this approach. I have your last clear fix. Bring the fighters back to my flight line and we’ll make another run.'],
 crossing:['Kade','Night Ferry, this is recovery flight. We have the cell. Give us a bearing to the colony, please. Night Ferry, do you read?'],
 jam:['Ward','The carrier isn’t answering. There’s a tone buried in every band. Nami, our six o’clock has just filled up.'],
 sight:['Kade','More inbound at twelve high. There’s a ship in among them with its running lights on.'],
 kessel:['von Kessel','Miss Kade, excuse the lights. Anja taught me that every pilot deserves to know who is shooting over his shoulder. Keep to my left.'],
 gunships:['Ward','Von Kessel has the heavy ships. There are fighters underneath them. Peel those off and keep the cradle clear.'],
 baronWing:['Ward','Otto? When I saw those running lights in the cloud I thought somebody had left a fishing boat out.'],
 baronRoom:['Kade','I can use a fishing boat. Can you get underneath the gunships? Their batteries can’t follow you that far down.'],
 baronAim:['von Kessel','Watch the silver rib behind the muzzle. Their barrels turn, but the feed stays in one place. Three rounds in the feed will do it.'],
 colonyRidge:['von Kessel','See the bare patch on the ridge? That’s Juniper. Anja never planted trees in front of an approach light.'],
 colonySignal:['Kade','I see a path in the snow, Otto. How many people did you bring through here?'],
 colonyNames:['von Kessel','I have a book of their names. One day I’d like to take it home and knock on every door in it.'],
 colonyPromise:['Kade','Let me have the first page when we’re down. I know some of those doors.'],
 colonyLamp:['von Kessel','I’ll find you on the apron. Blue lights are the landing ring. I’ll go ahead and tell them what’s on your ship.'],
 clear:['Kade','That was closer than I like. What made you come all the way out here?'],
 owe:['von Kessel','The water board used to send us out looking for crews who missed a shift. I thought there ought to be someone waiting when you came through.'],
 news:['Orrel','We’ve lost another listening post. The Choir are openly attacking in Crown space. I’m putting down at the colony. The scientists have a bench ready.'],
 snow:['Ward','There’s snow on the runway and heat coming up through it. Look for the dry strip. I think somebody wants us to land.'],
 place:['Rook','Who built all this? We were over the ridge before I saw a single roof.'],
 shore:['von Kessel','Those men and women did. Four months ago there was a weather box and a hole to keep the wind off a drill. There are children asleep under that runway now.'],
 unload:['Kade','The cradle’s under Rook’s ship. Keep the leads on the collar until Senet comes for it. It draws its own current if you give it the chance.'],
 shift:['Ward','Next time they ask if you’re coming, give me a little warning before you say yes. I’ve lost the skin off three knuckles to that blasted cradle.'],
 hand:['Mara Senet','I have it, Ellis. You can let the sling down now. Rowan, make a space beside the Folio. I want everyone to see what happens when we do this.'],
 record:['Rowan Quill','These are the field prints Mara carried out of the excavation. This is Lieutenant Onda’s Folio. Beside it is the ward recorder you brought the president. Each gives a different reading of the same interval.'],
 who:['Rook','The people who cut the stone at the dig built the prison machinery as well?'],
 care:['Mara Senet','No. The builders went away. The Choir learned to inhabit what they left behind. A pump, a signalling system, a living person. It was a kind of care once.'],
 gone:['President Ivers','If an entire people can vanish, I should like to know what the evidence is before I have to tell anyone else.'],
 trace:['Rowan Quill','We looked for scorched cities, burials, even an interruption to ordinary work. We found a tally for the next day at every site. And the next day never came.'],
 choose:['Mara Senet','Which would you like on the reader first, Elias? The photograph we carried in the rain or the sound from the hospital? They meet at the same place.'],
 print:['Rook','Start with the photograph. You had your thumb over that corner the first time you showed me. I wondered what you were hiding.'],
 corner:['Mara Senet','A figure I had read upside down. Rowan let me go on about it for three days before he turned the print over. There it is, the mark for a return path.'],
 tape:['Rook','Play the ward recording first. There are people in it. I’d like to hear a human voice in this room before we get the machine going.'],
 answer:['President Ivers','The woman reading those names is still waiting for someone to answer. Here, put my finger on the switch. Now she has an answer.'],
 sound:['Rowan Quill','The grooves are a score. When the reader sounds the intervals in order the crystal takes the last one up on its own. Mara, will you give us the first note?'],
 lit:['Mara Senet','Look at the little light beside my sleeve. That’s us. Move the cell on the table and the light stays exactly where it was. It knows where it is in space.'],
 net:['Rook','Those long lines go out beyond the glass. How far does it go?'],
 gates:['Rowan Quill','Beyond anything we have surveyed. Ordinary gates would take a lifetime to cross it. This is a map of a much faster network. It is also the instrument that can call the network back into service.'],
 supply:['Kade','And if we turned it on, the Choir would have to give up the power they’re drawing off the sleeping gates?'],
 risk:['Mara Senet','That’s the theory. We can measure what happens to the cell on this bench. What happens to everything living on the other end is a decision we have to make without measuring it first.'],
 lock:['President Ivers','A key needs a lock. Show us where this one goes.'],
 there:['Orrel','There. Beyond the far gate. That is where we have to take it. For tonight, keep the original in the lab with the people who learned to read it.']
};
const collapseWarnings=Array.from({length:9},(_,i)=>['Ship computer',(i+1===1?'One minute':(['','Two','Three','Four','Five','Six','Seven','Eight','Nine'][i]+' minutes'))+' to aperture collapse.']);
collapseWarnings.forEach((line,i)=>lairTalk['minute'+(i+1)]=line);
const lairRooms={
 offer:{title:'The recovery flight',place:'Night Ferry · watch mess',art:'night-ferry-mess',button:'Join Ward in the mess'},
 visit:{title:'The old work order',place:'Night Ferry · watch mess',art:'night-ferry-mess',button:'Spend the evening watch with Ward'},
 pad:{title:'The dry strip',place:'Juniper Beacon · valley runway',art:'juniper-runway',button:'Oversee the unloading'},
 lab:{title:'The next day',place:'Juniper Beacon · artifact laboratory',art:'folio-bench',button:'Join Senet at the reader'}
};
function lairRoom(){
 if(p.slot!=='classic')return null;
 if(p.lairVisit==='visit'&&wardVisitAvailable())return 'visit';
 if(!p.mission)return p.chapter===11&&p.port===ferryName&&p.system===lairCarrierSystem()?'offer':null;
 const st=step();return st?.lairRoom&&p.port===st.targetName&&p.system===st.system?st.lairRoom:null;
}
// The evening with Ward is an optional visit. It stays open until the pilot
// has heard it or Night Ferry sails, before or after signing for the flight.
function wardVisitAvailable(){
 return p?.slot==='classic'&&p.chapter===11&&!p.wardHeard&&p.port===ferryName&&p.system===lairCarrierSystem()&&
  (!p.mission||step()?.lairRoom==='offer');
}
const wardVisitKeys=['seal','glass','messSlip','messDebt','messSignature','bunk','pay','messSide','messMugs'];
function startWardVisit(){
 if(!wardVisitAvailable())return;
 p.lairVisit='visit';showLairRoom();
}
// Older saves heard this story on the way to the briefing. Put a pilot who
// stopped part way through back on the same line, and don't offer it twice.
function migrateWardVisit(){
 if(p.messRevision)return;
 p.messRevision=1;
 const key=p.lairBookmark;
 if(wardVisitKeys.includes(key)||Object.hasOwn(cupIssuers,key)){
  p.wardBookmark=key;delete p.lairBookmark;
  if(p.lairVisit)p.lairVisit='visit';
 }else if(key||p.lairDeferred||p.mission)p.wardHeard=true;
}
function lairCarrierSystem(){return p.campaignPorts?.find(q=>q.name===ferryName)?.system||'New York'}
// Freeze the issuer when the ticket comes out. A report arriving later
// must never change what Ward read across the table.
const cupIssuers={
 cupHome:['Downriver families','Three boats · Paid together'],
 cupFound:['Silver Harbor clinic','P. Hart · scratched with a key'],
 cupWatch:['Passenger enquiries','For the two on the late watch']
};
function messCupSource(){
 if(p.wardOrder?.cup)return p.wardOrder.cup.source;
 if(!nightListAvailable())return;
 const routes=downriverReturns();
 if(routes.some(r=>r.status==='unknown'))return;
 if(routes[1].status==='missing'&&p.downriverDesk?.answer)return 'cupFound';
 return routes.every(r=>r.status==='clear')?'cupHome':'cupWatch';
}
function messCupReturn(){
 const route=p.wardOrder?.cup?.route;
 return route==='desk'?'cupDesk':route==='pocket'?'cupPocket':null;
}
function lairLines(room){
 if(room==='offer'){
  // Keep an answer already on screen, including saves from before we tracked payment.
  const reply=['messReturn','messUnpaid'].includes(p.lairBookmark)?p.lairBookmark:p.lairServicePaid?'messReturn':'messUnpaid';
  return [...(p.lairDeferred?['messRefit',reply]:['messChair','messJob']),'messTerms','offer','signed','messList','messReceipt','messBench','need','messSize','source','messCradle','messRoute','aboard'];
 }
 if(room==='visit'){
  const cup=messCupSource();
  return cup?[...wardVisitKeys,cup]:wardVisitKeys;
 }
 if(room==='pad'){
  const cup=messCupReturn();
  return [...(p.mission.lairRecalled||[]),'place','shore',...(p.mission.colonyWing?['leaf']:[]),'unload','shift',...(cup?[cup]:[]),'hand'];
 }
 return ['record','who','care','gone','trace','choose',...(p.lairReading==='tape'?['tape','recorder','answer']:['print','negative','corner']),'sound','lit','net','gates','supply','risk','lock','there'];
}
function lairLine(room){
 if(room==='visit')return p.wardBookmark||wardVisitKeys[0];
 const key=p.mission?.lairLine||p.lairBookmark;
 // Older offers played the scientists' messages before the player signed.
 if(!p.mission&&room==='offer'&&['need','source'].includes(key))return 'messTerms';
 return key||lairLines(room)[0];
}
// The loose leaf travels with Kade. The register travels with the teacher's
// messenger. Keep the child's drawn signature identical on both documents.
const juniperGlider='<path d="M12 48L83 18 149 31 89 35 84 62 96 65 70 69 78 60 79 36 13 50 81 20 84 10 88 23 145 32"/><path d="M22 49L26 55M26 47L31 54M30 46L35 52"/>';
function juniperLeaf(register=false){
 const traced=p.juniperLeaf==='traced',wing=juniperGlider;
 return `<article class="eisenmark-slip juniper-leaf${register?' carbon':''}">
  <span>${register?'Ridge school &nbsp; / &nbsp; Outbound':'O. von Kessel &nbsp; / &nbsp; Arrivals &nbsp; 01'}</span>
  <strong>${register?'Mina &nbsp; · &nbsp; Class 2':'L. Venn &nbsp; + 1'}</strong>
  <div>${register?'Aboard the first lift with her father.':'Boiler Court, door 6. Knock low.'}</div>
  <svg viewBox="0 0 360 84" role="img" aria-label="A blue glider with three short stitches at the left wingtip${traced?', beside Rook’s pencil tracing':''}">
   <g stroke="#1c5593" stroke-width="3" stroke-linejoin="round" opacity=".89" fill="none" transform="translate(6 0) rotate(3 80 40)">${wing}</g>
   ${traced?'<g stroke="#473f40" fill="none" stroke-width="1.4" transform="translate(187 3) rotate(-4 80 40)">'+wing+'</g>':''}
  </svg>
  <small>${register?traced?'Checked against my copy. Three stitches.':'Nami laid the two pages together.':traced?'Pencil copy in my log.':'Mina made her own mark.'}</small>
 </article>`;
}
function juniperLeafLog(){
 if(!p.juniperLeaf)return '';
 const traced=p.juniperLeaf==='traced';
 const note=traced?'I held page one against the light and copied the glider. Three stitches on the left wing.':
  'Kade tucked Otto’s page inside her coat. I remember the last line. Boiler Court, door six. Knock low.';
 return '<details id="school-record" class="section"><summary>Juniper Beacon · Page one</summary><p>'+note+'</p>'+
  (p.juniperRegister?'<p>Quill brought the register down to the ramp. Mina and her father were on the first lift.</p>':'')+
  (p.schoolCall?.line?'<h3>The school line</h3><p>'+esc(schoolCallNote())+'</p>'+ropePlayer()+
   '<div class="actions">'+button('Ward at the phone','schoolrecord:ward','smallBtn')+
   button('Kade after the call','schoolrecord:kade','smallBtn')+button('Stop','schoolrecord:stop','smallBtn')+'</div>':'')+
  (traced||p.juniperRegister?'<div class="address-pages">'+juniperLeaf(!!p.juniperRegister)+'</div>':'')+'</details>';
}
// The pressure mark belongs to the old Hearth form. Ward adds the new
// condition in the margin only after Rook signs for the recovery flight.
function hearthWorkOrder(reverse=false,condition=false,turn=false){
 const header='<div class="ward-heading"><b>Hearth · Repair bay</b><span>H / 0417</span></div>';
 const signature='<svg viewBox="0 0 220 52" aria-label="Ellis Ward’s signature" role="img">'+
  '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d="M6 28 Q27 4 36 9 C45 14 2 17 29 21 C-16 35 13 46 39 30 C74 -11 38 8 36 32 C35 43 62 19 59 7 Q40 50 65 24 Q56 43 79 21 C72 28 85 34 69 37 L94 28 M69 17 l1 -2 M96 13 L102 39 Q125 -3 117 27 L116 38 C161 -8 142 4 138 21 M149 27 C128 19 124 44 144 31 L149 25 Q139 43 162 24 L159 34 Q166 18 175 24 C158 33 177 43 187 21 L195 7 Q174 44 204 29 L207 26 M202 37 Q135 42 67 44"/></svg>';
 const print='<svg class="ward-print" viewBox="0 0 82 100" role="img" aria-label="A greasy thumbprint across the corner">'+
  Array.from({length:17},(_,i)=>'<path d="M'+(5+2*i)+' 90 C'+(-6+2.4*i)+' '+(50-i)+' '+(3+2*i)+' '+(5+2*i)+' 40 '+(4+2.2*i)+' S'+(87-2.2*i)+' '+(40-i)+' '+(73-2*i)+' '+(86-i*.9)+'" stroke-dasharray="'+(30+i*4)+' 2 '+(13+i)+' 1" opacity="'+(.4+.26*Math.sin(i*8))+'"/>').join('')+'</svg>';
 const front='<div class="ward-face">'+header+
  '<strong>Work order</strong><div class="ward-row">Pilot <b>E. Rook</b></div><div class="ward-row">Deposit <b>Held over</b></div>'+
  '<div class="ward-foot">Release on second signature</div>'+print+'</div>';
 const back='<div class="ward-face ward-back">'+header+
  '<strong>Guarantee</strong><div>Charge my pay if the pilot defaults.</div><div class="ward-sign">E. Ward'+signature+'</div>'+
  '<div class="ward-foot">'+(condition?'Stay by the door. One of us.':'Accounts · Flight crew')+'</div></div>';
 return '<div class="ward-paper'+(turn?' ward-turn':'')+'">'+(turn?front.replace('class="ward-face"','class="ward-face" aria-hidden="true"'):'')+(reverse?back:front)+'</div>';
}
function restoreWardOrder(){
 // An old bookmark proves which side of the form Rook has seen. It
 // doesn't tell us what he bought. Never reconstruct prices from his kit.
 const m=p.mission,flight=m?.source==='story'&&m.index===11&&m.lairRevision;
 const keys=[...wardVisitKeys,...Object.keys(cupIssuers),...lairLines('offer')],key=flight?m.lairLine:p.lairBookmark;
 const past=mark=>keys.indexOf(mark)>=0&&keys.indexOf(key)>=keys.indexOf(mark);
 const signed=flight&&(m.lairChart||past('messReceipt'));
 // Since the visit became optional, only hearing it or Ward's note on the
 // back shows him the name.
 const seen=p.messRevision?p.wardHeard||signed:p.lairDeferred||signed||past('messSignature');
 if(!p.wardOrder&&p.chapter===11&&seen){
  p.wardOrder={guarantee:true};
  if(signed)p.wardOrder.condition=true;
 }
}
function messCupTicket(cup){
 const [issuer,note]=cupIssuers[cup.source];
 const stamp=cup.route==='desk'?'Telephone desk':cup.delivered?'Juniper · Served':cup.route==='pocket'?'Held for Ward':'One cup left';
 return '<div class="ward-paper coffee-ticket"><div class="coffee-stock '+cup.source+(cup.route==='desk'||cup.delivered?' spent':'')+'">'+
  '<div class="coffee-body"><div class="ward-heading">Night Ferry<span>№ 0486</span></div>'+
  '<div class="coffee-title">Watch mess</div><div class="coffee-credit">'+issuer+'</div><small>'+note+'</small>'+
  '<div class="coffee-names">E. Rook &amp; E. Ward</div></div>'+
  '<div class="coffee-stub"><small>COFFEE</small><div class="coffee-punches"><b>1</b><b>2</b></div>'+
  '<span class="coffee-status">'+stamp+'</span></div></div></div>';
}
function messCupLog(cup){
 if(!cup||!Object.hasOwn(cupIssuers,cup.source))return '';
 const note=cup.route==='pocket'?(cup.delivered?'I carried that ticket all the way through the cloud. Ellis took his coffee on the runway.':'I tucked the stub in my pocket. I owe Ellis a drink when we put down.'):
  cup.route==='desk'?'My coffee was paid for. I sent the other cup back to the phones.':'One punch left. Ellis pushed it across the table to me.';
 const reply=cup.delivered&&messCupReturn();
 return '<section id="coffee-record"><h3>The last cup</h3><p>'+note+'</p>'+messCupTicket(cup)+
  '<p>Ward in the mess · “'+lairTalk[cup.source][1]+'”</p>'+
  (reply?'<p>Ward at the sling · “'+lairTalk[reply][1]+'”</p>':'')+
  ropePlayer()+'<div class="actions">'+button('Play the mess recording','cuprecord:mess','smallBtn')+
  (reply?button('Play the runway recording','cuprecord:pad','smallBtn'):'')+
  button('Stop','cuprecord:stop','smallBtn')+'</div></section>';
}
function playMessCup(which){
 const cup=p.wardOrder?.cup;
 if(page!=='log'||!cup||!Object.hasOwn(cupIssuers,cup.source)||!ui.querySelector('#ward-order[open] #coffee-record'))return;
 if(which==='stop')return AudioDeck.stopConversation();
 const key=which==='mess'?cup.source:which==='pad'&&cup.delivered&&messCupReturn();
 if(!key)return;
 const [speaker,line]=lairTalk[key];
 AudioDeck.playConversation(speaker,[line]);
 readRopeStrip([speaker,line],'#coffee-record');
}
function wardOrderLog(){
 const order=p.wardOrder;
 if(p.slot!=='classic'||!order?.guarantee)return '';
 const memory={
  warn:'At Foundry I made him promise to tell me next time he was using a ship for bait. It never occurred to me to ask how long he’d been paying my bills.',
  iona:'I asked Iona about a boat she’d had to leave behind. She told me why they put a light at each end of a tow. Here’s Ellis, all this time at the other end of mine.',
  crew:'I asked him once if the crew of the Alder had a say. His daughter was on second watch. She’d voted to go. I wonder if she knows about this slip.'
 };
 const receipt=serviceReceipt(order,'Night Ferry · Purchases before signing');
 return '<details class="section" id="ward-order"><summary>Night Ferry · Ward’s work order</summary>'+
  '<p>I thought the clerk let me off the deposit because he liked me. Ellis had put his next pay on the line. He kept that piece of paper all the way from Hearth.</p>'+
  (Object.hasOwn(memory,p.wardReply)?'<p>'+memory[p.wardReply]+'</p>':'')+
  (order.condition?'<p>My turn to ask for something in writing. If the doctors put me on a table, one of the two of them stays by the door.</p>':'')+
  '<div class="ward-copies">'+hearthWorkOrder()+hearthWorkOrder(true,order.condition)+'</div>'+receipt+messCupLog(order.cup)+'</details>';
}
function lairRoomBrief(room){
 if(lastPortTab!=='lair')return room==='offer'?'Night Ferry → Concourse → Join Ward in the mess. The scientists have found a socket in the Folio.':
  'Juniper Beacon → Concourse → '+lairRooms[room].button+'.';
 const key=lairLine(room);
 if(key===lairLines(room).at(-1)&&!Object.hasOwn(cupIssuers,key))return 'Return to the concourse.';
 if(room==='visit'){
  if(key==='messDebt')return 'Turn the work order over to see who guaranteed the repairs.';
  if(key==='messSignature')return 'Put the signed order beside the cups.';
  if(Object.hasOwn(cupIssuers,key))return 'Send the spare cup to the phone desk or save it for Ward’s next landing.';
  return 'Sit with Ward. The recovery briefing will wait until you join it from the concourse.';
 }
 if(room==='offer'){
  if(key==='offer')return 'Rig the tractor cradle to take the job, or visit the dealer first.';
  return p.mission?'Listen to the recovery plan before Night Ferry enters the plasma cloud.':'Stay with Ward in the mess to hear what the scientists need for the Folio.';
 }
 if(room==='pad'){
  if(p.mission.lairRecalled?.includes(key))return 'Listen to the approach recording before unloading the cell.';
  if(key==='leaf')return p.juniperLeaf?'Give Kade the page.':'Give Kade the page. You can trace the glider first.';
  return 'Oversee the handover of the cell to Senet at the runway.';
 }
 if(key==='choose')return 'Choose the field print or the ward tape to help Senet read the Folio.';
 if(key==='recorder')return p.mission?.readerCue===1?
  'Mark this voice to hear the two notes beneath Ivers’s roll call.':
  'Let Ivers mark her voice to hear what was recorded beneath it.';
 if(key==='negative')return p.mission?.readerTurn===2?
  'Set the print in the reader to reveal the return mark.':
  'Let Rowan file the print to reveal the return mark.';
 if(key==='sound')return 'Sound the glyphs to test the reading.';
 return 'Stay with Senet and Quill at the reader.';
}
// The two sides of the slip, the spare cup and both commitments belong to the pilot.
// Measure the matching recording when possible, using its duration for silent reading.
const messSeconds={
 seal:10.64,glass:6.4,messSlip:9.76,messDebt:3.6,messSignature:7.2,bunk:7.68,pay:7.68,
 messSide:6.32,messMugs:6.24,cupHome:10,cupWatch:8.112,cupFound:8.352,messChair:3.44,
 messJob:5.92,messTerms:11.84,offer:6.24,messRefit:8.08,messReturn:4.48,messUnpaid:2.14,
 signed:6.96,messList:6.64,messReceipt:4.56,messBench:4.321,need:9.28,messSize:7.2,
 source:12.08,messCradle:10.24,messRoute:7.2,aboard:6.56
};
// The lab instruments and the school leaf are operated by the pilot. They
// have no dialogue clock, even when revisited from an older checkpoint.
const juniperSeconds={
 place:4.32,shore:9.6,unload:6.56,shift:9.28,cupDesk:8.16,cupPocket:6.64,hand:8.4,
 record:12.56,who:4.16,care:10.08,gone:6.88,trace:12,choose:8.48,print:7.12,
 corner:11.36,tape:7.76,answer:8.72,sound:9.68,lit:9.68,net:4.48,gates:12.96,
 supply:4.4,risk:10.32,lock:4.08,there:11.36,keelLeave:5.44,holeRequest:6.24,holeSignal:6.24,holeAnswer:3.28,
 gunships:7.12,news:9.52,snow:6.8
};
function lairSpeechDuration(key){
 return messSeconds[key]??juniperSeconds[key]??colonyCallSeconds[key]??Math.max(4,lairTalk[key][1].length*.07);
}
function lairSpeechCue(){
 return p?.mission?.juniperCue||p?.messCue;
}
function sampleLairSpeech(dt=0){
 const cue=lairSpeechCue();
 if(!cue||lastPortTab!=='lair')return;
 const room=lairRoom();
 if(!room||lairLine(room)!==cue.key||!lairTalk[cue.key])return;
 const [actor,line]=lairTalk[cue.key],time=AudioDeck.recordedTime?.(VoiceBank.key(line,actor));
 cue.age=Number.isFinite(time)?time:cue.age+dt;
 return cue;
}
function updateLairDialogue(dt){
 const cue=sampleLairSpeech(dt);if(!cue)return;
 const {key}=cue,length=lairSpeechDuration(key);
 // Stop on props, branch points, the last line at each location, and the
 // two chances to replay the sounds. Never select a default answer on timeout.
 if(Object.hasOwn(cupIssuers,key)||lairRoom()==='visit'&&key===lairLines('visit').at(-1)||['messDebt','messSignature','offer','aboard','hand','choose','sound','lit','answer','there'].includes(key)){
  cue.age=Math.min(cue.age,length);return;
 }
 if(cue.age>=length+.45&&!AudioDeck.isSpeaking())lairAction('next');
}
function startLairSpeech(room,key){
 const mission=p.mission;
 if(room==='offer'||room==='visit'){
  if(p.messCue?.key!==key)p.messCue={key,age:0};
 }else{
  if(['negative','recorder','leaf'].includes(key)){delete mission.juniperCue;return null}
  if(mission.juniperCue?.key!==key)mission.juniperCue={key,age:0};
 }
 const cue=lairSpeechCue();
 return cue.age>=lairSpeechDuration(key)?null:cue.age;
}
function watchMessScene(key,scene){
 const signals=key==='seal'||key==='glass';
 const shot=signals?(key==='seal'?'orders':'recorder'):
  ['messSlip','messDebt','messSignature','bunk','pay','messSide','messMugs'].includes(key)||Object.hasOwn(cupIssuers,key)?'guarantee':'briefing';
 const alt={orders:'Four dispatches on the desk in signals.',recorder:'Kade listens beside the portable recorder.',
  guarantee:'Rook and Ward sit over two coffees and a work order.',briefing:'Kade joins Rook and Ward with the bench recording.'};
 return {...scene,art:'night-ferry-'+shot,place:signals?'Night Ferry · signals office':scene.place,
  alt:alt[shot],unshaded:true,...(!scene.paper&&{layout:'story-illustration cedar-gallery watch-mess'})};
}
// Twenty-second dealer trial, extrapolated at point blank. Even a perfect
// run needs time to reach the shell, take the cell and get back out.
function plasmaFirepower(trial,kit){
 const hp=shellFeedHull*shellFeedTurns.length;
 const torpedoes=kit.fitted?(roundLimit-kit.missing)*kit.item.spec.damage:0;
 const remaining=Math.max(0,hp-torpedoes);
 if(trial.damage*15>=remaining)return '';
 const estimate=trial.damage?Math.ceil(remaining*20/trial.damage/60):Infinity;
 return (Number.isFinite(estimate)?'Allow about '+estimate+' min of direct hits on the three generators.':'Your weapons can’t clear all three generators.')+
  ' The whole flight lasts 10 min. '+(kit.fitted&&!kit.missing?'Upgrade your forward guns before launch.':'Fit stronger guns or load torpedoes before launch.');
}
function plasmaLoadout(){
 const torpedo=i=>U.secondaries[i]?.kind==='torpedo';
 const owned=ownership('launcher'),stock=dealerStock('launcher');
 const index=torpedo(p.secondary)?p.secondary:owned.find(torpedo)??stock.find(torpedo);
 const item=cartridges.get('launcher/'+index);
 if(!item)return {note:'Ask the dealer about torpedoes.',label:'Visit the dealer first'};
 const spec=item.spec,fitted=index===p.secondary,held=owned.includes(index);
 const count=roundsAboard(item),missing=roundLimit-count;
 const reason=(!held&&marketRestriction('launcher',spec))||(missing&&cartridgeRestriction(item));
 const cost=(held?0:spec.price)+missing*item.price;
 const note=(fitted?'':held?'Mount ':'Fit ')+spec.name+' · '+count+'/'+roundLimit+' torpedoes'+
  (reason?' · '+reason:cost?' · '+(held?'Refill ':'Kit + rounds ')+num(cost)+' cr'+(cost>p.credits?' (short '+num(cost-p.credits)+')':''):'');
 return {index,item,held,fitted,missing,note,label:fitted?(missing?'Inspect torpedoes':'Visit the dealer first'):'Inspect '+spec.name};
}
function inspectPlasmaKit(){
 const kit=plasmaLoadout();
 if(kit.fitted&&kit.missing){
  Object.assign(ammoDesk,{id:kit.item.id,selling:false,quantity:roundOffer(kit.item,false).limit||1});
  armTab='ammo';
 }else{
  counter.stock=kit.held?'hold':'dealer';
  counter.selected.launcher=kit.index;
  armTab=kit.fitted?'guns':'secondary';
 }
 stationPage('outfit');
}
const juniperShots={
 'juniper-arrivals':'At the hangar mouth Otto holds a leather register. Rook looks up at the snowbound ridge.',
 'juniper-cradle':'Ward holds the hoist control while Kade checks the cables on the recovered cell.',
 'juniper-sling':'Senet takes charge of the cell as Quill watches.',
 'juniper-reader':'A field print, the purple Folio and the ward recorder lie under one brass lamp.',
 'juniper-duty-book':'Ivers rests a hand on the open duty book beside the ward recorder.',
 'juniper-interval':'Senet and Quill examine the smudged corner of the field print.',
 'folio-bench':'Ivers, Senet and Quill at the crystal reader in the ice cavern.',
 'folio-network':'A projection rises from the Folio, tracing luminous paths across the cavern.'
};
function juniperShot(room,key){
 if(room==='pad'){
  if(key==='hand')return 'juniper-sling';
  if(['unload','shift','cupPocket','cupDesk'].includes(key))return 'juniper-cradle';
  return 'juniper-arrivals';
 }
 if(['record','choose','print','negative','tape','recorder','sound'].includes(key))return 'juniper-reader';
 if(['gone','answer'].includes(key))return 'juniper-duty-book';
 if(['trace','corner'].includes(key))return 'juniper-interval';
 if(['lit','net','gates','supply','risk','lock','there'].includes(key))return 'folio-network';
 return 'folio-bench';
}
function juniperScene(room,key){
 const art=juniperShot(room,key),keys=lairLines(room),next=keys[keys.indexOf(key)+1];
 if(next&&juniperShot(room,next)!==art)Art.cache('art/'+juniperShot(room,next)+'.webp');
 return {...lairRooms[room],art,alt:juniperShots[art],unshaded:true,
  layout:'story-illustration cedar-gallery juniper-reading'};
}
function showLairRoom(turnOrder=false){
 const room=lairRoom();if(!room)return;
 p.lairVisit=room;p.messRevision=1;
 const key=lairLine(room),keys=lairLines(room),act=(label,id,primary=false)=>button(label,'lair:'+id,primary?'act primary':'act');
 const offset=startLairSpeech(room,key);
 if(room==='lab'&&['negative','recorder'].includes(key))return showFolioEvidence(key);
 let actions=act(key===keys.at(-1)?'Return to the concourse':'Continue','next',true);
 if(room==='lab'&&key==='answer')actions+=act('Replay the two notes','listen');
 if(key==='offer')actions=act('Rig the tractor cradle','sign',true)+act(plasmaLoadout().label,'later');
 if(key==='choose')actions=act('Read the field print','print',true)+act('Play the ward tape','tape');
 if(key==='sound'){AudioDeck.prepareFolio?.();actions=act('Sound the glyphs','sound',true)}
 if(key==='lit')actions+=act('Sound them again','listen');
 let scene=room==='offer'||room==='visit'?lairRooms[room]:juniperScene(room,key);
 if(room==='visit'&&Object.hasOwn(cupIssuers,key)){
  const order=p.wardOrder??={guarantee:true};
  order.cup??={source:key};
  scene={...scene,title:'The last cup',paper:messCupTicket(order.cup)};
  actions=act('Send the spare cup to the phone desk','next',true)+act('Save it for Ward’s next landing','pocket');
 }
 if(room==='pad'&&key===messCupReturn()){
  const cup=p.wardOrder.cup;
  cup.delivered=true;
  scene={...scene,title:'The last cup',layout:'address-reading',paper:messCupTicket(cup)};
 }
 if(room==='pad'&&key==='leaf'){
  const traced=p.juniperLeaf==='traced';
  const note=traced?'The pencil went through the paper on the last stitch. Kade put her thumb over the hole.':
   'Otto tore out page one for Kade. She knew the address. Her aunt used to send her down there with the heating bill.';
  const buttons=act('Give Kade the page','next',true)+(traced?'':act('Trace the little glider','trace'));
  AudioDeck.stopVoice();
  return showPortDialogue('lair',{...scene,layout:'address-reading',paper:juniperLeaf()},['Rook’s notebook',note],buttons,null);
 }
 if(room==='pad'&&p.mission.lairRecalled?.includes(key))
  return showApproachRecording('lair',scene,lairTalk[key],keys.indexOf(key),p.mission.lairRecalled.length,offset);

 if(['offer','visit'].includes(room)&&['messSlip','messDebt','messSignature','messReceipt'].includes(key)){
  const reverse=key==='messSignature'||key==='messReceipt';
  if(key==='messSignature')p.wardOrder??={guarantee:true};
  // Ward writes on the back, so this is where a pilot who skipped the
  // visit first sees who guaranteed the repairs.
  if(key==='messReceipt'){p.wardOrder??={guarantee:true};p.wardOrder.condition=true}
  scene={...scene,paper:hearthWorkOrder(reverse,key==='messReceipt',key==='messSignature'&&turnOrder===true)};
  if(key==='messDebt')actions=act('Turn the work order over','next',true);
  if(key==='messSignature')actions=act('Put it beside the cups','next',true);
 }
 if(key==='hand')actions=act('Release the sling','next',true);
 if(key==='there')actions=act('Leave the Folio with Senet','next',true);
 if(room==='offer'||room==='visit'){
  scene=watchMessScene(key,scene);
  if(key==='aboard')actions=act('Take the carrier into the cloud','next',true);
 }
 const kit=key==='offer'&&plasmaLoadout();
 showPortDialogue('lair',scene,lairTalk[key],actions,offset,undefined,null,kit?[plasmaFirepower(forwardGunTrial(),kit),ferryPreflight(),kit.note].filter(Boolean).join(' '):'');
}
function lairAction(action){
 const room=lairRoom();if(!room||mode!=='station'||lastPortTab!=='lair')return;
 const m=p.mission,key=lairLine(room);
 if(room==='visit'&&Object.hasOwn(cupIssuers,key)){
  const cup=p.wardOrder?.cup;
  if(!cup||cup.route||cup.source!==key||!['next','pocket'].includes(action))return;
  cup.route=action==='pocket'?'pocket':'desk';
  log(cup.route==='pocket'?'Night Ferry · I kept the other coffee ticket for Ellis.':'Night Ferry · The spare coffee went to the phone desk.');
  action='next';
 }
 if(room==='lab'&&['negative','recorder'].includes(key)){
  if(!handleFolioEvidence(key,action))return;
  action='next';
 }
 if(room==='pad'&&key==='leaf'){
  if(action==='trace'&&!p.juniperLeaf){p.juniperLeaf='traced';showLairRoom();return}
  if(action!=='next')return;
  p.juniperLeaf??='passed';
  log(p.juniperLeaf==='traced'?'Juniper Beacon · I traced Mina’s glider before I gave Kade the page.':'Juniper Beacon · Kade took the first page of Otto’s book. Door six, Boiler Court.');
 }
 if(key==='offer'){
  if(action==='sign')startMission('story',11,{signed:true});
  if(action==='later'){p.lairDeferred=true;delete p.lairServicePaid;p.lairBookmark='messRefit';delete p.messCue;AudioDeck.stopVoice();inspectPlasmaKit();save()}return;
 }
 if(room==='lab'&&['lit','answer'].includes(key)&&action==='listen'){playFolioIntervals(key==='answer');return}
 if(key==='choose'){if(!['tape','print'].includes(action))return;p.lairReading=action}
 else if(key==='sound'){if(action!=='sound')return}
 else if(action!=='next')return;
 const keys=lairLines(room),next=keys[keys.indexOf(key)+1];
 if(next){
  if(room==='visit')p.wardBookmark=next;else if(m)m.lairLine=next;else p.lairBookmark=next;
  showLairRoom(key==='messDebt');
  if(room==='lab'&&key==='recorder')playFolioIntervals(true);
  if(room==='lab'&&key==='sound')playFolioIntervals();
  return;
 }
 if(room==='visit'){
  p.wardHeard=true;delete p.wardBookmark;delete p.lairVisit;delete p.messCue;AudioDeck.stopVoice();
  stationPage('concourse');save();return;
 }
 delete p.lairVisit;delete p.wardBookmark;delete m.lairLine;delete m.juniperCue;AudioDeck.stopVoice();
 if(room==='offer'){
  delete p.messCue;
  // The carrier carries the docked pilot to the isolated lair pocket.
  if(p.lairServicePaid||p.wardOrder?.charges?.length)m.clerkPaid=true;
  delete p.lairDeferred;delete p.lairServicePaid;m.ferryBerth=p.system;m.lairChart=2;m.plasmaRocks=2;m.plasmaDeck='ventral';m.step++;m.system=p.system='Omicron Beta';p.port=ferryName;stationFerry(p.system);
  if(!p.visited.includes(p.system))p.visited.push(p.system);
  routeEnd=null;spawnLocal();log('Night Ferry · engines secured in the plasma cloud.');
 }else{
  if(room==='pad'){p.cellCustody='Senet';delete m.lairRecalled}
  if(room==='lab'){p.folioAwake=true;p.rank=Math.max(20,p.rank||1);log('Juniper Beacon · the Meridian Folio projected a working hypergate map.')}
  progressStage();
 }
 stationPage('concourse');save();
}

const lairCenter=[3800,-800,36400],cellHole=[-1800,620,1300],cellLaunch=[-1370,725,1800],cellExit=[-17900,490,-35200],cellColony=[16200,-1800,22800];
// St02's MsnSolar supplies [.75,0,.60,0]. The native parent normalizes it.
const plasmaFerryQuaternion=[5/Math.sqrt(41),0,4/Math.sqrt(41),0];
const lairOffset=offset=>V.add(lairCenter,offset);
function inLairPocket(){return p?.mission?.lairRevision&&p.system==='Omicron Beta'&&expeditionLeg()==='cellRaid'}
function stationFerry(system){
 if(system==='Omicron Minor'&&inLairPocket()&&p.mission.lairChart){
  const note=p.notebook?.[JSON.stringify(['station',[p.system,ferryName]])];
  if(note)note.plasmaDeparture=true;
 }
 const record={name:ferryName,system,type:'station',owner:'The Order',carrier:true};
 p.campaignPorts=[...(p.campaignPorts||[]).filter(e=>e.name!==ferryName),record];
}
function setupPlasmaFerry(){
 const m=p.mission,s=lairState(),note=p.notebook?.[JSON.stringify(['station',[p.system,ferryName]])];
 if(m.ferryClear){if(note)note.plasmaDeparture=true;return}
 if(note)delete note.plasmaDeparture;
 const center=s.carrierPos||cellDrop(),port=add('station',ferryName,center.slice(),{r:88,scale:43,model:37,carrier:true,owner:'The Order',cellCarrier:true});
 if(!m.lairChart)return;
 const pose=tidehavenBearing(plasmaFerryQuaternion),prior=tidehavenBearing([.75,0,.6,0]);
 m.plasmaDeck??=!p.port&&besideLegacyFerry(p.loc?.pos,center,prior.yaw,pose.yaw)?'stern':'ventral';
 // A nearby pilot in an earlier save keeps the old hull and facing until it leaves.
 const physical=m.plasmaDeck==='ventral',bearing=physical?pose:prior;
 Object.assign(port,{recoveryFerry:physical,scale:physical?1:43,r:physical?242:88,yaw:bearing.yaw,pitch:bearing.pitch});
 if(physical)fitTidalGuns(port,s.plasmaWatch);
}
function setupLairSector(arrival){
 // A fresh independent visit gets the same planet and approaches as the
 // recovery flight. Keep an old airborne fix or signed job on its chart.
 if(p.slot==='free'&&p.system==='Omicron Minor'){
  if(!p.mission&&(p.port||!p.loc?.pos))p.juniperSurvey=1;
  if(chartedJuniper())placeJuniperColony(laneRoutePort('Toledo'));
  return;
 }
 if(p.slot!=='classic')return;
 if(!p.mission&&p.chapter===11&&p.system===lairCarrierSystem()&&!laneRoutePort(ferryName))campaignDockTarget({carrier:true,targetName:ferryName});
 if(inLairPocket()){
  if(inLairCore()){setupLairCore();return}
  world=[];hazardZones=[p.mission.lairChart?{name:'Silent plasma bank',kind:'nebula',pos:plasmaPoint(-941,0,-1476),
   r:50000,color:'#1e3728',visibility:3000,fogNear:125,plasmaCloud:true,cloudScatter:true,
   pockets:[{pos:plasmaPoint(-1441,0,-1406),r:7000,edge:.1,visibility:7000}]}:
   {name:'Silent plasma bank',kind:'mist',pos:lairCenter,r:18700}];
  add('hole','Folding passage',cellAperture().slice(),{r:55,scale:25,portalIndex:96,destination:'Omicron Minor',cellPortal:true});
  setupPlasmaFerry();
  add('lairHull','Choir lair',lairCenter.slice(),{r:lairExtent(),scale:1});
  if(p.mission.lairChart&&setupPlasmaRocks(arrival))return;
  const rand=seeded('Cold hearth plasma scree');
  for(let i=0;i<100;i++){
   const mid=V.mix(cellDrop(),lairCenter,rand()),a=rand()*Math.PI*2,d=680+rand()*4200,r=14+80*rand()**2;
   const pos=V.add(mid,[Math.cos(a)*d,(rand()-.5)*2100,Math.sin(a)*d]);
   if((!p.mission.lairChart||dist(pos,hazardZones[0].pockets[0].pos)>7000+r)&&dist(pos,lairCenter)>lairExtent()+150)add('rock','Plasma scree',pos,{fieldRock:true,model:i%12,r,scale:r,yaw:rand()*6,spin:.01*rand(),ore:2});
  }
 }
 if(p.system==='Omicron Minor'&&(p.mission?.lairRevision||p.folioAwake||p.juniperSurvey)){
  placeJuniperColony(laneRoutePort('Toledo'));
  if(expeditionLeg()==='cellHome')add('hole','Failing recovery aperture',p.mission.colonyWing?juniperFix(-5027,0,-18614):cellExit.slice(),{r:55,scale:25,portalIndex:96,destination:'Omicron Beta',cellPortal:true});
 }
}
function lairMark(label,offset){const e=expeditionMark(label,lairOffset(offset));e.lairFix=true;return e}
function cellBerth(){return expeditionLeg()==='cellHome'&&expeditionState().phase==='berth'?laneRoutePort('Toledo'):null}
function cellPortal(){return world.find(q=>q.cellPortal&&!q.dead)}
function cellPhase(phase,...calls){rescuePhase(phase,...calls)}
function lairState(){const s=expeditionState();s.timeLeft??=600;plasmaWatch(s);juniperRecovery(s);return s}
function lairFoes(prefix){return expeditionHostiles().filter(e=>e.expeditionRole.startsWith(prefix))}
function lairScreen(prefix,count,anchor){
 rescueWing(prefix,'Choir pursuit wing',count,anchor,38,{hull:185,faction:'Nomads',gunIndex:U.guns.findIndex(g=>g.kind==='nomad')});
}
function lairFeedPosition(i){
 if(p.mission?.lairChart)return plasmaPoint(...shellFeeds[i]);
 const a=i*Math.PI*2/3;return lairOffset([Math.sin(a)*791,12,Math.cos(a)*791]);
}
function buildLairFlight(){
 const s=lairState(),raid=s.leg==='cellRaid',phase=s.phase,home=s.checkpoint||(raid?cellDrop():cellExit);
 if(inLairCore())return buildLairCore(s);
 if(s.colonyRescue){buildColonyRescue(s);return colonyObjective(s)}
 if(s.plasmaWatch)buildPlasmaEscorts();else{
  rescueActor('kade','Nami Kade',6,V.add(home,[95,40,150]),900);
  rescueActor('ward','Ellis Ward',5,V.add(home,[-95,30,110]),830);
 }
 if(raid){
  if(s.plasmaWatch)buildShellDefense(s);
  else if(!['start','approach'].includes(phase)){
   for(let i=0;i<3;i++)rescueActor('feed'+i,'Lair shield generator '+(i+1),0,lairFeedPosition(i),485,true,{structure:true,lairFeed:true,r:31,scale:1,faction:'Nomads'});
   for(let i=0;i<=(s.wave||0);i++)lairScreen('sentinel'+i+'-',3,lairOffset([370,410,-490]));
  }
  if(phase==='core'&&!p.mission.cellTaken&&!world.some(e=>e.lairCell))add('salvage','Choir power cell',lairOffset([0,-82,0]),{mission:true,lairCell:true,r:7,scale:1});
 }else{
  if(['jam','fight','relief','berth'].includes(phase)){
   lairScreen('pursuer',5,V.add(cellExit,[200,190,710]));
   for(let i=0;i<2;i++)rescueActor('heavy'+i,'Choir siege gunship '+(i+1),39,V.add(cellExit,[(i-.5)*610,160,1040+i*320]),1460,true,{faction:'Nomads',capital:true,rescueCapital:true,blockadeFoe:true,gunIndex:reliefGunIndex(true),r:46,scale:27});
  }
  if(['relief','berth'].includes(phase)){
   rescueActor('otto','Otto von Kessel',15,V.add(cellExit,[-650,320,1200]),1100);
   for(let i=0;i<2;i++)rescueActor('relief'+i,'Amber Rest gunboat '+(i+1),35,V.add(cellExit,[i*530-240,280,850]),2800,false,{capital:true,cellGunboat:true,r:38,scale:19,gunIndex:reliefGunIndex(true)});
  }
 }
 return lairObjective();
}
function lairObjective(){
 const s=lairState(),phase=s.phase;
 if(s.colonyRescue)return colonyObjective(s);
 if(s.leg==='cellHome'){
  if(phase==='berth')return cellBerth();
  if(phase==='start')return expeditionShip('ward');
  return lairFoes('pursuer')[0]||lairFoes('heavy')[0]||expeditionShip('otto');
 }
 if(phase==='start')return p.mission.lairChart>=2?null:expeditionShip('kade');
 if(phase==='approach'){
  if(p.mission.lairChart>=2)return s.plasmaWatch.contactAt==null?lairMark('Plasma survey fix',plasmaLocal(-2502,1332,-52)):null;
  return lairMark('Plasma survey fix',s.plasmaWatch?[0,650,-660]:[0,930,-1670]);
 }
 if(phase==='feeds'){
  const feed=(s.feedTarget&&expeditionShip(s.feedTarget))||lairFoes('feed').sort((a,b)=>dist(flight.pos,a.pos)-dist(flight.pos,b.pos))[0];
  if(feed){s.feedTarget=feed.expeditionRole;return feed}
  return expeditionShip('kade');
 }
 if(inLairCore()){
  if(phase==='core')return world.find(e=>e.lairCell&&!e.dead);
  if(phase==='coreExit')return expeditionMark('Lower airlock',coreOutlet);
  return expeditionMark('Power cell chamber',coreBearing);
 }
 if(phase==='keel'){
  // The lift faces Kade, directly across the bow. Pass below her wing
  // before Ward calls the turn back toward the aperture.
  if(p.mission.lairChart>=2)return lairMark('Open space below the keel',[-2150,-3400,1800]);
  return expeditionShip('kade');
 }
 if(phase==='climb')return expeditionMark('Open space above the rim',s.climb);
 if(phase==='lip')return lairMark('Northern vent · approach light',[0,382,-12]);
 if(phase==='throat')return lairMark('Northern vent · inner lip',[0,127,10]);
 if(phase==='core')return world.find(q=>q.lairCell&&!q.dead);
 if(phase==='rise')return lairMark('Northern vent · upper throat',[0,158,-6]);
 if(phase==='clear')return lairMark('Open space outside the vent',[0,390,20]);
 return cellPortal();
}
function lairHelmControl(){
 const s=p.mission?.expeditionState,r=s?.plasmaWatch;
 if(!s||!step()?.lair||p.port||p.mission.system!==p.system||mode!=='flight'||transit||warp||flight.sequence||flight.dockingWait)return;
 const action=(key,id)=>'lairhelm:'+key+'/'+s.leg+'/'+s.phase+'/'+id;
 const e=obj();
 if(s.colonyRescue){
  if(!e||e.dead)return;
  const port=e===laneRoutePort('Toledo'),landing=port&&s.phase==='berth';
  if(port?s.phase!=='homeward'&&!landing:e.colonyWatch==null||e.cloak>=.15||e.fuseAt!=null)return;
  if(flight.auto===e.id&&(!landing||flight.autoMode==='dock'))return;
  if(target()!==e)return {label:'Select '+DisplayNames.text(e.name),action:action('KeyN',e.id)};
  if(!port&&!canTrackContact(e))return;
  const label=landing?'Request landing':port?'Approach Juniper Beacon':e.capital?'Track gunboat':'Pursue fighter';
  return {label,action:action(landing?'F3':'F2',e.id)};
 }
 if(!r||r.lock||!inLairPocket()||s.phase==='feeds'&&!e?.lairFeed)return;
 if(s.phase==='approach'&&r.contactAt!=null){
  // The survey bearing vanishes before Kade can mark the live generators.
  const threat=nearestCombatTarget();
  if(threat&&(!target()||target().dead||!isHostile(target())))return {label:'Target attacker',action:action('KeyR',threat.id)};
  return;
 }
 if(!e||e.dead||e.tractor)return;
 const routes={keel:'Clear the lower lock',approach:'Fly to survey fix',feeds:'Approach generator',climb:'Climb clear',lip:'Reach north vent',passage:'Enter chamber',core:'Approach cell',coreExit:'Leave chamber',open:'Reach passage'};
 let label=routes[s.phase],key='F2';
 if(!label)return;
 if(s.phase==='open'&&r.dockOrder){key='F3';label='Dock with passage'}
 if(s.phase==='core'&&inTractorRange(e)&&clearCoreTowSight(e,tractorOrigin())){key='KeyB';label='Tractor power cell'}
 if(target()!==e){key='KeyN';label='Select '+DisplayNames.text(e.name)}
 else if(key==='F2'&&(flight.auto===e.id||e.lairFeed&&dist(e.pos,flight.pos)<=gun().range))return;
 else if(key==='F3'&&flight.autoMode==='dock')return;
 return {label,action:action(key,e.id)};
}
function lairOrders(){
 const s=lairState(),text={approach:'Fly to the survey bearing in the cloud.',feeds:'Destroy the three shield generators.',climb:'Climb clear of the outer rim.',lip:'Fly over the open northern vent.',throat:'Descend through the vent.',core:'Tractor the cell from its collar.',rise:'Climb back through the throat.',clear:'Clear the lip before turning for the hole.',open:'Reach the folding passage.',jam:'Stay with the flight. The carrier channel is jammed.',fight:'Hold off the Choir pursuit.',relief:'Clear the pursuit with von Kessel’s flight.',berth:'Land at Juniper Beacon with the cell.'};
 if(s.colonyRescue){
  text.start='Stay with Kade. Check the aperture behind you.';
  text.fight='Fight off the Choir at the recovery aperture.';
  text.relief='Help von Kessel clear the remaining fighters.';
  text.homeward='Use Go To for Juniper Beacon. Approach the landing ring.';
  if(s.phase==='fight'||s.phase==='relief'){
   const e=colonyObjective(s);
   if(!visibleColonyFoe(e)&&flight.colonyMark!=null)return ['Waiting for a Choir contact.',flight.auto===flight.colonyMark?'Tracking on sight · hold J':'F2 to track on sight'];
   if(!visibleColonyFoe(e))return ['Stay with Kade.','Watch for ships breaking cloak.'];
   const cue=target()!==e?'N to select':flight.auto!==e.id?'F2 to track':dist(flight.pos,e.pos)>gun().range?'Closing on target':'Aim and fire';
   return [text[s.phase],DisplayNames.text(e.name)+' · '+cue];
  }
 }
 text.keel='Cover the flight beneath the lair.';if(s.plasmaWatch?.dockOrder)text.open='Dock with the folding passage.';
 text.passage='Follow the passage to the cell chamber.';text.coreExit='Fly to the lower airlock with the cell.';
 const countdown=apertureTime(s);
 if(p.mission.lairChart>=2&&s.leg==='cellRaid'){
  const r=s.plasmaWatch;
  if(r.lock)return [r.lock.exit?'Hold for the lower airlock.':'Hold for the vent to open.',countdown];
  if(s.phase==='start')return ['Stay near Night Ferry. Wait for Orrel’s survey fix.',countdown];
  if(s.phase==='approach'&&r.contactAt!=null)return ['Evade fire while Kade marks the generators.',countdown];
  text.approach='Use Go To on the survey fix. Watch for fighters.';
  if(s.phase==='feeds'){
   const left=lairFoes('feed').length;
   const feed=lairObjective();
   if(!left||!feed?.lairFeed)return ['Generators down. Clear the rim.',countdown];
   const gap=Math.ceil(dist(flight.pos,feed.pos)),integrity=Math.ceil(100*feed.health/feed.maxHealth);
   const cue=target()!==feed?'N to select':gap>gun().range?(flight.auto===feed.id?'Closing · '+gap+' m':'F2 to approach'):
    'Strafe and fire · '+integrity+'% hull'+(U.secondaries[p.secondary]?.kind==='torpedo'&&p.missiles?' · Q torpedo':'');
   return ['Destroy the shield generators · '+left+' of 3 left',countdown+' · '+DisplayNames.text(feed.name)+' · '+cue];
  }
  if(s.phase==='core'){
   const cell=lairObjective();
   text.core=cell?.tractor?'Keep the beam clear until the cell locks in.':
    cell&&inTractorRange(cell)&&clearCoreTowSight(cell,tractorOrigin())?'Tractor the power cell into the cradle.':'Approach the cell with a clear line of sight.';
  }
  if(s.phase==='keel')text.keel='Clear the lower lock. Ward will call the turn.';
  if(s.phase==='open'&&!r.dockOrder)text.open='Use Go To until the passage clears you to dock.';
 }
 const time=s.leg==='cellRaid'&&(s.phase!=='start'||s.plasmaWatch)?countdown+' · ':'';
 return [text[s.phase]||step().text,time+DisplayNames.text(lairObjective()?.name||'')];
}
function recoverLairCell(e){
 const s=lairState();if(s.phase!=='core'||e.dead||p.mission.cellTaken)return;
 const inside=inLairCore();
 if(inside){
  if(dist(tractorOrigin(),e.pos)>.01)return;
  s.plasmaWatch.cellTakenAt=s.plasmaWatch.clock;delete s.plasmaWatch.cellTow;
 }else{
  const q=V.sub(flight.pos,lairCenter),offset=V.sub(e.pos,flight.pos),range=V.len(offset);
  if(Math.hypot(q[0],q[2])>135||range>fieldRange(e)||range>.01&&lairSurface(flight.pos,V.unit(offset),range)){
   notify('Enter the chamber and approach the cell');return;
  }
  tractorEffect(e);
 }
 p.mission.cradleEngine=juniperEngine();
 e.dead=true;p.mission.cellTaken=true;p.cellCustody='Rook';dropExpeditionCalls('two','one','vent','coil');log('Choir power cell secured in the external tractor cradle.');if(inside){cellPhase('coreExit','cradle');maneuver('goto',lairObjective());save()}else cellPhase('rise','cradle','breakaway');
}
function apertureTime(s){
 if(s.plasmaWatch?.apertureHeld)return 'Aperture held';
 const left=Math.max(0,Math.ceil(s.timeLeft??600));
 return Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' to collapse';
}
function lairDeckRecord(){
 if(!inLairPocket()||!p.mission.lairChart)return null;
 const record=p.mission.expeditionState?.deckPilot;
 if(!validPilotRecord(record)||record.slot!==p.slot||record.port!==ferryName||record.system!==p.system||
    record.mission?.index!==p.mission.index||record.mission.step!==p.mission.step||record.mission.cellTaken)return null;
 return record;
}
function clearedFeeds(s){
 return (s.lost||[]).filter(role=>/^feed[0-2]$/.test(role)).length;
}
function lairRecoveryPage(record){
 const s=p.mission.expeditionState,core=s.coreCheckpoint;
 const stores=pilot=>'<div class="recorder-reserves">'+num(pilot.credits)+' cr · '+pilot.bots+' bots · '+pilot.bats+' batteries</div>';
 const custody=core?(p.mission.cellTaken?'You lost the ship with the cell aboard. Collect it again inside the chamber.':
  'Reenter the chamber before pickup. The cell is still inside.'):
  p.mission.cellTaken?'Recovery has your cradle. The cell stays with you.':
  s.plasmaWatch?.cellTow?'The tractor let go. Pick up the cell again.':'The cell is still in the chamber.';
 const cleared=clearedFeeds(s);
 const fee=Math.min(250,p.credits);
 $('#toast').classList.remove('show');delete flight.deckNotice;
 page='loss';shell('Night Ferry · Flight recorder','Escape pod recovered',
  '<div class="sphere-recorder lair-recorder"><article><div class="eyebrow">'+(core?'Upper lock':'Current flight')+'</div>'+
  '<h2>'+apertureTime(core?.mission.expeditionState||s)+'</h2><p>'+custody+'</p>'+
  (core?'<p>Restore the clock and stores at the lock. No recovery charge.</p>':
  '<p>Resume with hull and shields restored. Keep your progress and remaining supplies.</p>')+
  button(core?'Retry from the upper lock':'Recover ship · '+num(fee)+' cr','respawn','act primary')+stores(core||p)+'</article>'+
  '<article><div class="eyebrow">Before launch</div><h2>10:00 on departure</h2>'+
  '<p>Return to Night Ferry with your launch supplies and credits. You can refit on deck.</p>'+
  '<p>This undoes the recovery flight, including any cell pickup.</p>'+
  button('Restart from Night Ferry','lairdeck','act')+stores(record)+'</article>'+
  '<small>Shield generators cleared on this flight · '+cleared+' of 3</small></div>');
}
function atPlasmaDeck(){
 return p.slot==='classic'&&p.port===ferryName&&!!p.mission&&inLairPocket()&&!p.mission.cellTaken;
}
function plasmaDeckNote(){
 const m=p.mission,hull=ship(),worn=weakestFitting();
 const used=(p.mounts||[p.gun]).filter(Number.isInteger).length;
 const message=m.deckRetry?
  'Your place on the line is still open. Check the stores against my slip. We have ten minutes once we’re away.':
  m.apertureLost?
  'I’ve crossed out the time and signed us back in. The next ten minutes start when we launch. Take a look at the ship before you put your name under mine.':
  m.clerkPaid?
  'Your receipt’s under the clip. I checked both jaws twice. The old slip’s yours to keep. Fold it the other way this time. My name’s wearing off.':
  'Both boots accounted for. I’ve tied your wrench set to the cradle. You can pay me back by bringing the whole lot home.';
 const lines=['Forward mounts '+used+' / '+hull.mounts,'Shield batteries '+p.bats+' / '+hull.repairCapacity,'Nanobots '+p.bots+' / '+hull.repairCapacity];
 if(worn)lines.unshift(worn.name+' at '+worn.integrity+'% integrity');
 const low=[p.bots<hull.repairCapacity&&'nanobots',p.bats<hull.repairCapacity&&'shield batteries'].filter(Boolean);
 const radiation='<p><strong>Radiation damages the hull even with shields up.</strong> '+
  (low.length?'Use Repair &amp; resupply to stock up on '+low.join(' and ')+'. ':'')+
  'Save nanobots for the passage to the cell.</p>';
 const trial=forwardGunTrial();
 const gunnery=!trial.range?'Arm a forward gun before attacking the generators.':
  (trial.limited?'The reactor can’t sustain the full bank. Compare firing tests at the dealer. ':'')+
  'Keep moving across each generator while firing. All armed forward guns reach '+num(trial.range)+' m.';
 const last=m.lastApproach,kit=plasmaLoadout(),warning=plasmaFirepower(trial,kit);
 const summary=last?'<p><b>Last flight</b> · '+(last.cell?'Cell recovered before loss':last.core?'Reached the upper lock':
  'Shield generators cleared '+num(last.feeds)+' / 3')+' · '+(m.apertureLost?'Time ran out':last.held?'Aperture held':apertureTime(last))+
  '<br>Left aboard · '+num(last.bots)+(last.bots===1?' bot':' bots')+' · '+num(last.bats)+(last.bats===1?' battery':' batteries')+'</p>':'';
 return '<article class="dockbanner silver-wire"><span class="eyebrow">Night Ferry · '+(m.apertureLost?'Aperture lost':'Flight line')+'</span>'+
  '<h2>Ward’s work order</h2>'+(warning?'<p><strong>'+esc(warning)+'</strong></p>':'')+'<p>'+message+'</p>'+summary+'<p>'+(last?'Ready now · ':'')+lines.map(esc).join(' · ')+'</p>'+radiation+
  '<p>'+gunnery+' '+esc(navigator.maxTouchPoints?'Open Combat for torpedoes, batteries and repairs.':flightHint('Use Q for torpedoes, F for shields and G for hull repairs.'))+'</p>'+
  outboundGunNote()+'<p>'+esc(kit.note)+'. Use guns between shots. With 50 Starbreakers, budget 16 per generator and keep two in reserve.</p>'+
  (!kit.fitted||kit.missing?button(esc(kit.label),'plasmaKit','smallBtn'):'')+
  button('Visit equipment dealer','armtab:guns','smallBtn')+button('Repair & resupply','service','smallBtn')+
  (warning?button('Go back to '+esc(m.ferryBerth||'New York')+' and earn a refit','lairstanddown','smallBtn'):'')+
  (p.wardOrder?.guarantee?button(p.wardOrder.charges?.length?'Read the order and receipt':'Read the old work order','wardOrder','smallBtn'):'')+'</article>';
}
// The pocket has one way out, and a restart returns the credits carried at
// launch. A pilot who signed without the guns or the money to beat the clock
// can take the carrier back to its berth and sign again after a contract.
function standDownPlasma(){
 const m=p.mission;
 if(mode!=='station'||!atPlasmaDeck())return false;
 if(!plasmaFirepower(forwardGunTrial(),plasmaLoadout()))return false;
 const berth=m.ferryBerth||'New York';
 if(m.clerkPaid)p.lairServicePaid=true;
 p.mission=null;p.lairDeferred=true;p.lairBookmark='messRefit';
 delete p.messCue;delete p.lairVisit;
 objectiveId=null;focusId=null;routeEnd=null;AudioDeck.stopVoice();
 p.system=berth;p.port=ferryName;p.loc=null;stationFerry(berth);spawnLocal();
 log('Night Ferry · Back at '+berth+'. Ward will hold the work order until I have the guns for it.');
 stationPage('concourse');save();
 return true;
}
function restartLairRaid(fromRecorder=false){
 if(fromRecorder&&(mode!=='dead'||page!=='loss'||!lairDeckRecord()))return;
 if(p.mission.lairChart){
  // A fresh aperture needs a fresh departure. An older airborne save
  // has no receipt, but must still let its pilot reach the repair desk.
  const state=p.mission.expeditionState,point=state?.deckPilot;
  const last=state&&{timeLeft:state.timeLeft,feeds:clearedFeeds(state),core:!!state.coreCheckpoint,
   cell:!!p.mission.cellTaken,bots:p.bots,bats:p.bats,held:!!state.plasmaWatch?.apertureHeld};
  if(point)p=restoreStoryCombatPilot(point);
  const m=p.mission;
  delete m.expeditionState;delete m.ferryClear;delete m.cellTaken;delete p.cellCustody;
  delete m.expeditionHull;m.expeditionCalls=[];m.plasmaDeck='ventral';
  m.apertureLost=!fromRecorder;m.deckRetry=fromRecorder;
  m.lastApproach=last;
  releaseInputs();radio=null;AudioDeck.stopVoice();warp=null;stack.length=0;
  p.port=ferryName;routeEnd=null;stationFerry(p.system);spawnLocal();
  stationPage('concourse');
  if(!fromRecorder)say(lairTalk.failed[1],lairTalk.failed[0],2);
  save();return;
 }
 const m=p.mission;flight.pos=V.add(cellDrop(),[0,110,190]);flight.vel=[0,0,0];flight.auto=null;flight.cruise=false;flight.charge=0;bolts=[];transit=null;
 delete m.expeditionState;delete m.ferryClear;delete m.cellTaken;delete p.cellCustody;delete m.expeditionHull;m.expeditionCalls=[];
 stationFerry('Omicron Beta');setupLairSector();buildLairFlight();selectExpedition();say(lairTalk.failed[1],lairTalk.failed[0],2);notify('Aperture lost · flight-line checkpoint restored');save();
}
function updateLairFlight(dt){
 const s=lairState(),phase=s.phase;s.age+=dt;
 if(!inLairCore()||!s.plasmaWatch.calls.length)speakExpedition();
 const near=(e,d)=>e&&dist(flight.pos,e.pos)<d;
 if(s.colonyRescue){updateColonyRescue(s,dt);return}
 if(s.leg==='cellHome'){
  if(phase==='start'&&s.age>2)cellPhase('jam','crossing','jam');
  if(phase==='jam'&&s.age>=12)cellPhase('fight','sight');
  if(phase==='fight'&&(s.age>34||!lairFoes('pursuer').length))cellPhase('relief','kessel','gunships');
  if(phase==='relief'&&!expeditionHostiles().length)cellPhase('berth','clear','owe','news','snow');
  return;
 }
 if(s.plasmaWatch&&p.mission.plasmaRocks&&!inLairCore())updatePlasmaRocks(dt);
 if(s.plasmaWatch)updatePlasmaApproach(s,dt);
 else if(phase==='start'){if(near(expeditionShip('kade'),900))cellPhase('approach','coast','weight','ferry','flank');return}
 const prev=s.timeLeft;if(!s.plasmaWatch?.apertureHeld)s.timeLeft-=dt;
 for(let i=9;i>0;i--)if(prev>60*i&&s.timeLeft<=60*i)queueExpedition('minute'+i);
 if(s.plasmaWatch&&prev>30&&s.timeLeft<=30)queueExpedition('halfMinute');
 if(s.timeLeft<=0){restartLairRaid();return}
 if(s.plasmaWatch?.lock){updateCoreLock(s,dt);return}
 if(s.plasmaWatch?.exitAt!=null){updateCoreReturn(s);return}
 if(inLairCore()){
  if(s.plasmaWatch.clock-s.plasmaWatch.enteredAt>=2)queueFlightOrders(s.plasmaWatch,'coreSignal','coreCount','coreLight');
  if(phase==='passage'&&dist(flight.pos,coreBearing)<=700)cellPhase('core','coil');
  if(phase==='coreExit'&&dist(flight.pos,coreOutlet)<155)beginCoreLock(s,true);
  return;
 }
 const carrier=world.find(q=>q.cellCarrier&&!q.dead);
 if(carrier&&!s.plasmaWatch){
  const cleared=steerPatrol(carrier,cellHole,53,dt);s.carrierPos=carrier.pos.slice();
  if(cleared){effect3D('jump',carrier.pos,110);carrier.dead=true;p.mission.ferryClear=true;stationFerry('Omicron Minor');save()}
 }
 if(!s.plasmaWatch&&phase==='approach'&&near(lairObjective(),750))cellPhase('feeds','shadow','pulse','awake');
 if(phase==='feeds'){
  const left=lairFoes('feed').length;if(left<=2)queueExpedition('two');if(left<=1)queueExpedition('one');
  if(!left){
   if(s.plasmaWatch)s.plasmaWatch.shieldsDown??=s.plasmaWatch.clock;
   const q=V.sub(flight.pos,lairCenter),a=Math.atan2(q[0],q[2]),radius=lairExtent()+30;
   s.climb=lairOffset([Math.sin(a)*radius,439,Math.cos(a)*radius]);dropExpeditionCalls('two','one');cellPhase('climb','vent');
  }
 }
 if(!s.plasmaWatch&&!['start','approach','open'].includes(phase)&&s.timeLeft>50){
  s.reinforce=(s.reinforce||0)+dt;if(s.reinforce>42&&lairFoes('sentinel').length<3){
   s.reinforce=0;s.wave=(s.wave||0)+1;lairScreen('sentinel'+s.wave+'-',3,lairOffset([330,420,-470]));save();
  }
 }
 if(phase==='climb'&&near(lairObjective(),120))cellPhase('lip');
 if(phase==='lip'&&s.plasmaWatch&&!lairSealActive()&&dist(flight.pos,plasmaPoint(-1368,124,-1249))<=500&&flight.pos[1]>lairCenter[1]+200)beginCoreLock(s,false);
 else if(phase==='lip'&&!s.plasmaWatch&&near(lairObjective(),75)&&!lairSealActive())cellPhase('throat','ribs');
 if(phase==='throat'&&near(lairObjective(),55))cellPhase('core','coil');
 if(phase==='rise'&&near(lairObjective(),55))cellPhase('clear');
 if(phase==='clear'&&near(lairObjective(),74))cellPhase('open','out');
}
function lairVictim(e){
 const role=e.expeditionRole;
 if(e.lairFeed)return null;
 const s=expeditionState();
 if(s.colonyRescue){const foe=colonyVictim(e);return foe===flight?null:foe}
 if(s.plasmaWatch&&(e.plasmaGuard||e.plasmaBattery||role==='kade'||role==='ward')){
  const victim=plasmaVictim(e,s);return victim===flight?null:victim;
 }
 if(e.cellGunboat)return lairFoes('heavy')[0]||lairFoes('pursuer')[0];
 if(role.startsWith('sentinel')&&['throat','core','rise','clear'].includes(expeditionState().phase))return expeditionShip(e.passSlot%2?'ward':'kade');
 return rescueVictim(e);
}
function moveLairShip(e,dt){
 const s=lairState(),phase=s.phase,role=e.expeditionRole;
 if(s.colonyRescue)return moveColonyRescue(e,s,dt);
 if(s.plasmaWatch&&(e.plasmaGuard||e.plasmaBattery||e.plasmaEscort)){
  const start=e.pos;
  const moved=e.plasmaEscort?movePlasmaEscort(e,s,dt):movePlasmaDefense(e,s,dt);
  if(moved&&start!==e.pos)clearPlasmaTraffic(e,start,dt);
  return moved;
 }
 if(e.lairFeed)return true;
 if(e.cellGunboat||e.rescueCapital){
  const victim=lairVictim(e)||flight;
  if(e.cellGunboat&&dist(victim.pos,e.pos)>580)steerPatrol(e,victim.pos,100,dt);
  updateDefenseBattery(e,victim,dt);return true;
 }
 if(e.expeditionFoe)return false;
 if(['feeds','climb','lip','throat','core','rise','clear'].includes(phase)){
  if(lairVictim(e))return false;
  const at=lairOffset([role==='kade'?330:-330,330,-310]);steerPatrol(e,at,205,dt);return true;
 }
 if(['fight','jam','relief'].includes(phase)&&lairVictim(e))return false;
 followWingSlot(e,dt,role==='kade'?[78,35,90]:role==='otto'?[155,40,-150]:[-80,35,120]);return true;
}
function lairCasualty(e){
 const s=lairState(),role=e.expeditionRole;
 if(e.cellGunboat){s.lost.push(role);delete s.ships[role];save();return true}
 // Keep the countdown and destroyed objectives. Restore the escort at the last flight fix.
 snapshotExpedition();delete s.ships[role];if(p.mission.expeditionHull)delete p.mission.expeditionHull[role];
 const carrier=world.find(q=>q.cellCarrier&&q.recoveryFerry&&!q.dead);
 flight.pos=(s.checkpoint||(s.leg==='cellRaid'?(carrier?recoveryFerryFrame(carrier).exit:cellDrop()):cellExit)).slice();flight.vel=[0,0,0];flight.auto=null;flight.cruise=false;bolts=[];
 buildLairFlight();selectExpedition();notify(e.name+' lost · flight checkpoint restored');save();return true;
}
function migrateLairContract(){
 const m=p.mission,old=m.step,n=m.n;m.legacyReward=21400;m.lairRevision=1;m.step=old===3?2:1;m.n=0;m.system=step().system;
 if(p.system==='Omicron Beta'&&old===3){p.system='Omicron Minor';p.port=null;p.loc={pos:cellExit.slice()}}
 if(p.system==='Omicron Beta'){p.port=null;p.loc={pos:old===1?lairOffset([0,161,0]):old===2?V.mix(lairOffset([0,414,0]),cellHole,clamp(n/4,0,1)):lairOffset([0,600,-1150])}}
 const s=lairState();s.phase=['feeds','core','open','relief'][old]||'approach';
 for(let i=0;i<(old>0?3:Math.min(n,3));i++)s.lost.push('feed'+i);
 if(old>=2){m.cellTaken=true;p.cellCustody='Rook'}if(old===3)for(let i=0;i<n;i++)s.lost.push('pursuer'+i);
 m.ferryClear=true;stationFerry('Omicron Minor');learnMissionRoutes();
}

function lairExtent(){return p.mission?.lairChart?2380:850}
function lairSealHeight(lower){return p.mission?.lairChart?(lower?-284.47:284.47):214}
function lairSurface(from,axis,limit=Infinity){
 if(raySphere(from,axis,lairCenter,lairExtent())===null)return null;
 const origin=V.sub(from,lairCenter);
 let hit=meshContact(Landmarks.choirLair(!!p.mission?.lairChart),origin,axis,limit);
 if(Math.abs(axis[1])>1e-8)for(const lower of (p.mission?.lairChart?[false,true]:[false])){
  if(!lairSealActive(lower))continue;
  const t=(lairSealHeight(lower)-origin[1])/axis[1];
  if(t>=0&&t<=(hit?.distance??limit)&&Math.hypot(origin[0]+axis[0]*t,origin[2]+axis[2]*t)<136)hit={distance:t,normal:[0,-Math.sign(axis[1]),0]};
 }
 return hit;
}
function lairSealActive(lower=false){
 const r=p.mission?.expeditionState?.plasmaWatch;
 if(r)return shellBatteryAwake(r)&&(r.shieldsDown==null||r.clock-r.shieldsDown<(lower?15:5));
 return !lower&&['start','approach','feeds'].includes(p.mission?.expeditionState?.phase||'start');
}
// The ridges overhang long slots in the top of the shell. A pilot chasing a
// fighter can slide into one, where climbing straight out only presses the
// ship against the roof. Remember the way in from the last open sky.
function shellSky(pos){
 const height=lairCenter[1]+345-pos[1];
 return height<=0||!sweepHullSphere(Landmarks.choirLair(true),lairCenter,V.sub(lairCenter,[0,height,0]),V.basis(0),1,pos,8);
}
function recordShellTrail(dt){
 const s=p.mission.expeditionState?.plasmaWatch;if(!s)return;
 const at=V.sub(flight.pos,lairCenter);
 if(Math.hypot(at[0],at[2])>1700||at[1]<0||at[1]>=345){delete s.shellTrail;s.shellRoof=false;return}
 s.shellCheck=(s.shellCheck||0)-dt;
 if(s.shellCheck>0)return;
 s.shellCheck=.15;
 const mark=at.map(Math.round);
 s.shellRoof=!shellSky(flight.pos);
 // The track starts above the crest, so the way out ends clear of the ribs.
 if(!s.shellRoof){s.shellTrail=[[mark[0],350,mark[2]],mark];return}
 const trail=s.shellTrail;
 if(!trail){
  // An older save under the roof has no way in to retrace.
  flight.pos=lairOffset([at[0],350,at[2]]);flight.vel=[0,0,0];s.shellRoof=false;return true;
 }
 if(dist(trail.at(-1),at)<18)return;
 // Doubling back shortens the route instead of adding a second lap.
 const back=trail.findIndex((q,i)=>i&&dist(q,at)<18);
 if(back>0)trail.length=back+1;else if(trail.length<240)trail.push(mark);
}
function shellRetreat(){
 const s=p.mission?.expeditionState?.plasmaWatch,trail=s?.shellTrail;
 return s?.shellRoof&&trail&&inLairPocket()&&!inLairCore()?lairOffset(trail.at(-1)):null;
}
// The slots are barely wider than the ship, so an autopilot turning toward
// the way out keeps catching a rib. Draw back along the ship's own track.
function backOutOfShell(from,dt){
 const s=p.mission.expeditionState.plasmaWatch,trail=s.shellTrail;
 let pos=from,room=90*dt;
 while(room>0){
  const goal=lairOffset(trail.at(-1)),gap=dist(pos,goal);
  if(gap>room){pos=V.add(pos,V.mul(V.unit(V.sub(goal,pos)),room));break}
  pos=goal;room-=gap;
  if(trail.length<2){s.shellRoof=false;break}
  trail.pop();
 }
 flight.pos=pos;flight.vel=V.mul(V.sub(pos,from),1/dt);
}
function lairFeedDetour(target,pos,axis,distance){
 const retreat=shellRetreat();if(retreat)return retreat;
 if(!target.lairFeed)return null;
 const at=V.sub(pos,lairCenter),goal=V.sub(target.pos,lairCenter);
 const bearing=Math.atan2(at[0],at[2]),turn=normAngle(Math.atan2(goal[0],goal[2])-bearing);
 // From between the ridges a chord toward the outer rim can itself
 // intersect a plate. Clear the crest before turning across the shell.
 if(target.plasmaFeed&&at[1]>0&&at[1]<285&&Math.hypot(at[0],at[2])<1500)
  return lairOffset([at[0],345,at[2]]);
 // Do not cut the final corner just because a single ray between
 // ribs is clear. Approach the generator from outside its own sector.
 const crossing=target.plasmaFeed&&Math.abs(turn)>.22&&at[1]<600;
 if(!crossing&&!lairSurface(pos,axis,distance))return null;
 const next=bearing+clamp(turn,-.52,.52);
 const radius=lairExtent()+115;return lairOffset([Math.sin(next)*radius,Math.max(at[1],290),Math.cos(next)*radius]);
}
function sweepLairHull(from,to,dt=0){
 if(inLairCore()){
  if(surveyedLairChamber())sweepChamberPilot(from,to,dt);else sweepShipAgainst(from,to,coreSurface);
  return;
 }
 if(!inLairPocket()||dist(from,lairCenter)>lairExtent()+dist(from,to)+10)return;
 if(p.mission.lairChart){
  if(dt&&flight.auto!=null&&shellRetreat()){backOutOfShell(from,dt);return}
  if(dt&&recordShellTrail(dt))return;
  const at=V.sub(from,lairCenter),radius=Math.hypot(at[0],at[2]);
  if(radius>265&&radius<1600&&at[1]>0&&at[1]<330){
   const hull=Landmarks.choirLair(true),basis=V.basis(0);
   const craft=fittedPilotSweep(from,to);
   // A saved pilot can already overlap a rib. Only correct an actual
   // overlap, and clear the top plate before resuming the course.
   if(!flight.checkedShellFit){
    flight.checkedShellFit=true;
    const height=350-at[1];
    const seat=sweepHullSphere(hull,lairOffset([0,-height,0]),lairCenter,basis,1,from,craft.radius);
    if(seat&&height-seat.distance<45&&craft.mesh(hull,lairCenter,basis,1,true)?.embedded){
     flight.pos=V.add(from,[0,height-seat.distance+.3,0]);
     flight.vel[1]=Math.max(0,flight.vel[1]);return;
    }
   }
   const hit=craft.mesh(hull,lairCenter,basis,1);
   if(hit)resolveHullImpact(from,V.unit(V.sub(to,from)),hit);
   return;
  }
 }
 sweepShipAgainst(from,to,lairSurface);
}
function holdLairCourse(e){
 if(!step()?.lair||!['station','planet','hole','gate','lane'].includes(e.kind))return false;
 if(e===cellBerth()||expeditionCrossing(e))return false;
 flight.auto=null;flight.cruise=false;flight.throttle=0;notify(lairOrders()[0]);return true;
}
function lairInvite(){
 p.lairCourse=true;const dest=lairCarrierSystem(),path=systemPath(p.system,dest);
 learnPassagePath(path);p.knownSystems=[...new Set([...(p.knownSystems||[]),...path])];routeEnd=p.system===dest?null:dest;
 const target=routeTarget()||laneRoutePort(ferryName);if(target)focusId=objectiveId=target.id;notify('Meet the recovery flight aboard Night Ferry.');save();
}
function landLairWing(){
 const m=p.mission,r=lairState().colonyRescue;
 if(r&&m.balancePaid==null){
  m.balancePaid=currentDef().reward;p.credits+=m.balancePaid;p.cellCustody='Juniper receiving';
  // A flight saved before the recorder was fitted still arrives in the
  // recovery ship. Once on the pad the pilot can change hulls.
  p.cradleEngine=m.cradleEngine||juniperEngine();
  log('Juniper Beacon received the Choir cell · '+num(m.balancePaid)+' cr');
 }
 m.lairRecalled=(m.expeditionCalls||[]).slice();
 if(r)for(const key of r.calls){
  if(key===radio?.flightOrder&&radio.orderBook===r){
   // The carrier may touch down before the last sentence has played.
   if(radio.orderVoiced?!AudioDeck.isSpeaking():radio.time<=0)continue;
   rememberFlightOrderRecording();
   const rec=r.orderRecording;
   if(rec?.key===key){
    const age=rec.time??Math.max(0,lairSpeechDuration(key)+.35-rec.remaining);
    if(Number.isFinite(age))m.juniperCue={key,age};
   }
   m.lairRecalled.unshift(key);
  }else m.lairRecalled.push(key);
 }
 if(lairTalk[m.lairOnAir]&&lairTalk[m.lairOnAir][1]===radio?.line&&AudioDeck.isSpeaking())m.lairRecalled.unshift(m.lairOnAir);
 m.lairRecalled=[...new Set(m.lairRecalled)];
 m.expeditionCalls=[];finishExpeditionLeg();
}
