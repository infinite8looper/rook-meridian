'use strict';

// Greyhaven's quay. The bakery takes over the public house kitchen at
// midnight. The people who hire pilots eat here on their way off watch.
const quayRoom=(()=>{
 const watch='Bretonia Police',fleet='Bretonia Armed Forces',pit='Bretonia Mining and Manufacturing';
 const exchange='Border World Exports',carrier='Gateway Shipping';
 const people=[
  {id:'wynn',name:'Wynn Bell',role:'Quay baker',faction:exchange,
   intro:'Mind that stool. I put the dough there to rise and I never remember till somebody sits down.',
   returning:'Did you come for your tin? I put a little piece of pie in it to stop the lid rattling.',
   rumors:[['quayFlour',0],['quaySteam',0],['quaySlate',1]],
   bribes:[exchange,watch,carrier],
   bribeLines:{
    [exchange]:'The factor and I shared a room above a flour mill for eleven years. She’ll read a letter from me.',
    [watch]:'I take a tray to the watch office every morning. I can put your application on top.',
    [carrier]:'See that man queuing for the burnt bits? He decides who gets a freight licence.'},
   receipts:{[exchange]:'She sent me the old key. I suppose that means I’m forgiven too.',
    [watch]:'The sergeant’s signed it. Let the butter dry before you fold it.',
    [carrier]:'He says to come in by the scales. He’ll weigh you on your way out.'}},
  {id:'hobb',name:'Kit Hobb',role:'River patrol',faction:watch,misn:[.351002,.657737],
   intro:'I’ve been chasing that blue launch for a year. Yesterday a little girl waved from the back. My niece.',
   returning:'My sister wants to know how fast her boat goes. I told her I’ve no idea.',
   refusal:['I saw the order come in. Best we eat at different tables.','They’ve still got you on the board.'],
   rumors:[['quayFlood',0],['quayCurrent',1]],bribes:[watch],
   bribeLines:{[watch]:'I’ll give you my watch number. Ask for a hearing before they change shifts.'},
   knowledge:[['quayBorder',440,0]],reportLines:{quayBorder:'I can sell you the Juniper Crossing directory. It lists the shops inside the checkpoint too.'},
   missionReplies:{
    active:'The blue boat’s tied up till you come back. She’s our spare rescue launch.',
    success:'All the ferry lights came back on at once. For a second I thought the city had tipped into the river.',
    failed:'We’re taking people across in twos. My sister’s given us her boat.',
    abandoned:'I hung your headset on its nail. Someone else will need it tonight.'}},
  {id:'dunn',name:'Sella Dunn',role:'Watch dispatcher',faction:watch,misn:[.480486,.900376],
   intro:'I’ll give you a tip about our frequency. If you hear a canary, you’re speaking to me at home.',
   returning:'He can do the first three notes of the recall. Scares the life out of the new intake.',
   rumors:[['quayBird',0],['quayVane',1]],bribes:[fleet],
   bribeLines:{[fleet]:'The command ship borrows my relief crews. The flight office owes me a name on its list.'},
   missionReplies:{
    active:'We’re keeping your channel clear. Use the call sign on the sheet.',
    success:'I got to say “stand down” before anybody had to tell their children they’d be late.',
    failed:'There’s a chair here if you need one. I’ve had some bad nights on that line.',
    abandoned:'Next time, let me read the whole thing out before you put your hand up.'}},
  {id:'marsh',name:'Bryn Marsh',role:'Lift electrician',faction:pit,misn:[.351002,.657737],
   intro:'I wore these boots to my wedding. The little copper studs let me feel the cage coming up.',
   returning:'Here, put a boot on the rail. That’s the last cage before breakfast.',
   rumors:[['quayLift',0],['quayCage',1]],bribes:[pit],
   bribeLines:{[pit]:'My foreman needs another pilot. Let me tell him how long you waited with me for the lift.'},
   knowledge:[['quayCedar',530,0]],reportLines:{quayCedar:'I have a Cedar Crossing directory with the repair yard on it. Want a copy?'},
   missionReplies:{
    active:'Call me when you’re through. The cage is holding at the top.',
    success:'My wife came off shift on time. We ate together for the first time in a fortnight.',
    failed:'We slept in the cage. Toasted our bread on the brake drum.',
    abandoned:'I sent the apprentices home. It’s a long walk down.'}},
  {id:'ness',name:'Jory Ness',role:'Lamp inspector',faction:pit,
   intro:'When I close my eyes I can see the whole run to the pit. Even the one that’s out.',
   returning:'I replaced it. I still see a gap when I shut my eyes.',
   rumors:[['quayGlass',0],['quayHollow',1]],
   knowledge:[['quayCobalt',390,0],['quayCedar',410,1]],
   reportLines:{quayCobalt:'I can get you the Cobalt Crossing trade book from the pump crew.',quayCedar:'My copy of the Cedar book came down on the lamp run. I’ll part with it.'}},
  {id:'greaves',name:'Lio Greaves',role:'Stores lieutenant',faction:fleet,misn:[.657737,1.23],
   intro:'I can account for every cup aboard my ship except the one you’re drinking out of.',
   returning:'You can keep the cup. Turns out I’ve been counting the captain’s twice.',
   rumors:[['quayChina',0],['quayGalley',1]],bribes:[fleet,exchange],
   bribeLines:{[fleet]:'I have a dispatch pouch going up to Brass Crossing. Let me put in a word for you.',
    [exchange]:'The export office has a desk on our ship. I know when the clerk takes his tea.'},
   knowledge:[['quayBrass',640,0]],reportLines:{quayBrass:'The command ship’s civilian directory is for sale. I wrote the entry for the stores office.'},
   missionReplies:{
    active:'The captain wants a progress report. I told her you were busy.',
    success:'I’ve put you down as a supplier in good standing. You’ll get a card at midsummer.',
    failed:'We can replace the stock. I’d rather have you back here complaining about the tea.',
    abandoned:'I walked the whole length of the ship to tell the captain. She knew already.'}},
  {id:'fen',name:'Alys Fen',role:'Customs weigher',faction:exchange,misn:[.480486,.900376],
   intro:'I was eleven when I got this brass weight. Dad made me carry it in my pocket till I could tell a kilo by hand.',
   returning:'Pass me that loaf. A little light, I think. Don’t tell Wynn.',
   rumors:[['quayWeight',0],['quayIce',1]],bribes:[carrier],
   bribeLines:{[carrier]:'I’ll stand surety for your next shipment. They trust my scales.'},
   knowledge:[['quaySilver',560,0]],reportLines:{quaySilver:'I keep a spare Silver Crossing market sheet. It comes with the port directory.'},
   missionReplies:{
    active:'I’ve cleared a space by the scales. Your docket’s on the hook.',
    success:'The last wagon left on the dot. I let the driver ring the bell.',
    failed:'We got the bonded shed open. Some of the drivers are staying the night.',
    abandoned:'I had to tell the queue myself. They can see the colour of my apron from the back.'}},
  {id:'cors',name:'Hal Cors',role:'Night haulier',faction:carrier,
   intro:'My cab’s the green one under the clock. If it starts moving, shout. I’ve left the dog in it.',
   returning:'She’s asleep under the seat. I took the keys out this time.',
   rumors:[['quayDog',0],['quayFerry',1]],bribes:[exchange],
   bribeLines:{[exchange]:'I’m on the panel that hears appeals on freight rates. I’ll ask for a second look at your record.'}}
 ];
 return {port:'Leeds',key:'regionalBar',people,byId:new Map(people.map(q=>[q.id,q])),
  publicBroker:true,publicRound:true,publicRumor:true,liveBar:anchorBarBody,aside:quayAside,speech:quaySpeech,
  density:6,weights:[[watch,6],[pit,5],[exchange,3],[fleet,2],[carrier,3]],
  seats:{counter:[0,0,1,0],rail:[2,0,1,0],hatch:[3,2,1,0],stove:[1,4,0,-1],bench:[4,4,0,-1],clock:[6,2,-1,0]},
  seatNames:{counter:'Bread oven',rail:'Quay rail',hatch:'Serving hatch',stove:'By the stove',bench:'Boot bench',clock:'Under the clock'},
  reports:{quayBorder:['Leeds','Durham Border Station'],quayCedar:['Leeds','LD-14'],quayCobalt:['Leeds','Stokes Mining Station'],
   quayBrass:['Leeds','Battleship Ridings'],quaySilver:['Leeds','Glasgow Outpost']},
  lines:{
   quayFlour:'There was a flour strike when Elias was small. Tobin paid me in drill bits. I made the holes in these tins with them.',
   quaySteam:'The first loaf comes out when the steam hits the lower windows of the watch office. I haven’t wound that clock in years.',
   quaySlate:'We write the price on the underside of the slate. If you have to ask, it’s on me.',
   quayFlood:'At high water the watch launch draws less than the trams. That’s the only time we get a queue.',
   quayCurrent:'The current under the coal bridge runs both ways. Two of us spent a whole watch going round the same pile.',
   quayBird:'My canary came off a relief ship. He still sings at the hours they keep on Brass Crossing.',
   quayVane:'The arrow on the roof points at the wind. The little one underneath points at the man who’s meant to be on duty.',
   quayLift:'The cages carry letters on the outside. A rubber band round the rail means somebody down below has had a baby.',
   quayCage:'We found a row of names scratched in the roof of the old lift. It took us a minute to work out they’d been standing on coal.',
   quayGlass:'If the lamps come back with blue glass we know somebody’s patched one with the bottom of a bottle.',
   quayHollow:'One night all the lamps on the far side came on early. A cleaner had hung her coat on the light meter.',
   quayChina:'We stamp the ship’s name on the bottom of every cup. That way I can tell where my crew have been on leave.',
   quayGalley:'We bake on the way into port. If you’re coupling to the aft lock you can tell what’s for tea.',
   quayWeight:'We weigh the drivers with their wagons. The allowance goes up by a kilo the week Wynn starts making fruit pies.',
   quayIce:'Leave frozen freight by the tide clock. The inspectors over there carry their own towels.',
   quayDog:'A dock dog can smell a homebound crew. Mine’s at the gate before they light the landing ring.',
   quayFerry:'You can still take the old car ferry across on foot. Pay the fare at the far end if you enjoyed it.'
  }};
})();

// One hook. The names travel in the pilot's papers. Never put another
// consignment in the hold or replace an existing signed assignment.
const quayPit='LD-14';
const quayTinReplies={
 baker:'You’re the one who paid the bill. Tobin came down and paid it again. I’ve put his money towards two pairs of boots.',
 hold:'That crate of yours is still up there. I offered to bake the contents in a pie. Tobin went quite pale.',
 tobin:'Tobin settled up with me. Asked for eight separate receipts so they could each prove where they’d slept.'
};
const quayLines={
 bill:'Did you see my bill? Under the wiper, out on the concourse. Eight pies for the people above the shop.',
 lamps:'Remember the last two off the lamps at Golden Anchor? Evi does the wiring. Sol cuts the glass. They’re looking for work together.',
 apprentices:'My apprentices have given notice. Evi wired the oven light and Sol cut the glass. They’ve got their lamp tickets. I’d like to see them work together.',
 carry:'The pit at Cedar Crossing hires by the cage. Could you take their papers up?',
 take:'Evi goes down first. Sol follows ten minutes later in the same cage. They’ve done it that way for years.',
 sign:'Here’s the reference. Now the pit has to pay them from the first shift. I’ll tell them tonight.',
 check:'One hook on the board, two names. I know what that means. My dad used to leave his check on the nail till both men came up.',
 receipt:'I’ll hang it here by the till. Come and see me next time you’re in port. I should have a letter by then.',
 wages:'Come round behind the counter. Look at my feet! Evi bought me these with her first pay. Sol made me sign for them.',
 trial:'They got through the trial. See those slips above the oven? They’ve never had their own names on a pay packet before.'
};
function quaySpeech(person){
 if(person.id!=='wynn')return [];
 const s=p.quayPair;
 if(s?.returned)return [s.letter?(s.sponsor?quayLines.wages:quayLines.trial):quayLines.receipt];
 if(s?.filed)return [quayLines.check];
 if(s)return [s.sponsor?quayLines.sign:quayLines.take];
 const kind=quayApplicants();
 if(kind==='lamps')return [quayTinReplies[p.quayBreakfast.choice],quayLines.lamps,quayLines.carry];
 if(kind)return [quayLines.apprentices,quayLines.carry];
 return atTobinPantry()?[quayLines.bill]:[];
}
function quayReferee(){
 return quayRoom.people.find(q=>q.misn&&p.residentHistory?.Leeds?.[q.id]?.quayReference);
}
function quayApplicants(){
 if(p.slot==='classic'&&p.senetSheltered&&p.quayBreakfast?.choice)return 'lamps';
 if((p.slot==='free'||p.slot==='classic'&&p.chapter>=13)&&quayReferee())return 'apprentices';
}
function quayClock(minutes){
 const t=(minutes+1440)%1440;
 return [Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':');
}
function quayRoster(s){
 // Both work lists use station time. A single real cage crosses midnight.
 const time=23*60+45+5*(s.run%3),shaft=s.run%2?'East':'West',other=shaft==='East'?'West':'East';
 const rows=(offset,places)=>places.map(([name,delta])=>({shaft:name,time:time+offset+delta}));
 const wire=rows(0,[[shaft,0],[other,0],[shaft,20]]);
 const lens=rows(10,[[other,20],[shaft,0],[shaft,-5]]);
 const rotate=(a,k)=>a.slice(k).concat(a.slice(0,k));
 return {wire:rotate(wire,s.run%3),lens:rotate(lens,Math.floor(s.run/3)%3)};
}
function quayMatch(s){
 const list=quayRoster(s),a=list.wire[s.wire],b=list.lens[s.lens];
 if(!a||!b)return '';
 if(a.shaft!==b.shaft)return 'split';
 if(b.time-a.time!==10)return 'late';
 return 'together';
}
const quayCheckId='cedar-cage-check';
function quayStamp(){
 const s=p.quayPair;
 if(!s?.filed||quayMatch(s)!=='together')return;
 const roster=quayRoster(s),a=roster.wire[s.wire],b=roster.lens[s.lens];
 return {shaft:a.shaft,evi:quayClock(a.time),sol:quayClock(b.time)};
}
function fileQuayCheck(){
 const mark=quayStamp();
 if(mark)recordObservation('artifact',quayCheckId,'One hook · Cage check','Cedar Crossing pit office',mark,'Leeds');
}
function quayCheckNote(e){
 const where=p.quayPair?.returned?'I left the brass with Wynn. She let me take a rubbing first.':'The clerk put one check in my hand. I thought he’d forgotten the other.';
 return where+' '+e.shaft+' shaft. Evi at '+e.evi+', Sol at '+e.sol+'. The man upstairs counts hooks. The woman who runs the cage counts names.';
}
// Two whites. A pair on the live frame points towards the next timing
// plane. The same direction is used for the lights and the signed trace.
function quayLampAxis(gate,index){
 if(index>=wagerGateCount-1)return;
 const surveyed=gate.wagerSurveyGate!==undefined,get=surveyed?foundersGate:wagerGate;
 const next=get(index+1),entry=index?get(index-1)?.pos:surveyed?foundersGrid():wagerLongGrid();
 if(!next||!entry)return;
 // Sight through the centre from the previous gate. An oblique frame
 // can face beyond the bend, reversing a normal-based turn indication.
 // Project along the incoming leg so the pair lines up with the blue
 // ring in the pilot's field of view, including on a banked approach.
 const approach=V.unit(V.sub(gate.pos,entry)),n=gate.gateAxis,cos=V.dot(approach,n);
 if(Math.abs(cos)<1e-6)return;
 const d=V.sub(next.pos,gate.pos);
 const side=V.sub(d,V.mul(approach,V.dot(n,d)/cos));
 if(V.len(side)>.001)return V.unit(side);
}
function visitQuayLamps(e,eye,visit){
 const test=p?.quayPair?.lamps;
 if(!test||test.vote==='strip'||p.system!=='Dublin'||e.trialGate!==undefined)return;
 const lap=flyingOpenHeat()?p.mission.trial:wagerIsRunning()?p.mission.wagerRace:null;
 if(lap?.phase!=='lap')return;
 const axis=quayLampAxis(e,lap.passed);if(!axis)return;
 const across=V.cross(e.gateAxis,axis),face=V.dot(V.sub(eye,e.pos),e.gateAxis)>=0?.08:-.08;
 for(const sign of [-1,1]){
  const pos=V.add(e.pos,V.add(V.mul(axis,e.scale*1.07),V.mul(across,sign*e.scale*.115)));
  visit(pos,[axis,across,e.gateAxis],V.add(pos,V.mul(e.gateAxis,face*e.scale)));
 }
}
function quayLampCue(e,r,eye,range){
 visitQuayLamps(e,eye,(pos,basis,glass)=>{
  r.mesh('quay-lens',Landmarks.quayLens,pos,e.scale,basis);
  r.glow(glass,'#fffdeb',clamp(range*.008,6,16));
 });
}
function readQuayLamps(lap,gate,from,fraction){
 const test=p.quayPair?.lamps,index=lap.passed;
 if(!test||test.trace||index>=3||p.system!=='Dublin')return;
 const axis=quayLampAxis(gate,index);if(!axis)return;
 // A restart must never stitch together parts of two runs.
 if(!index)lap.whiteTrace=[];
 if(lap.whiteTrace?.length!==index)return;
 const offset=V.sub(V.mix(from,flight.pos,fraction),gate.pos);
 lap.whiteTrace.push(Math.round(V.dot(offset,axis)));
 if(index===2){
  test.trace=lap.whiteTrace.slice();
  test.course=gate.wagerSurveyGate!==undefined?'Founders’ circuit':'Long circuit';
  log('Two whites · Three crossings recorded. Send Evi and Sol your verdict from the pilot log.');
 }
}
function quayLampReply(atCounter=false){
 const t=p.quayPair?.lamps;
 if(!t?.reply)return '';
 const note=t.vote==='keep'?
  'You were right about the pair. We tried it in the pit. First cage up, old Bill could tell which branch his daughter was on before he could make out her number. He waved. He’s never done that before.':
  'We took them off the bend. Evi wouldn’t speak to me till dinner. Then she put both whites on the back of the last car. I can tell when she’s safely out now, even in the dust.';
 return '<details class="quay-letter"'+(atCounter?' open':'')+'><summary>Sol’s reply · Two whites</summary><p>'+note+'</p><p>'+
  (p.quayPair.sponsor?'P.S. Wynn, the new soles are meant to squeak. They’re pit boots.':'P.S. Wynn, turn the pay slips over. We drew the wiring on the back.')+'</p></details>';
}
function quayLampCard(deck){
 const s=p.quayPair;
 if(!s?.letter||!s.returned)return '';
 const t=s.lamps;
 const act=(title,key)=>button(title,'quay:'+key,'act');
 let body;
 if(!t)body=deck?
  '<p>Rook, we cut two white lenses for the timing crew. They mark the side of the amber ring you’ll turn towards next. Evi says you’ll see the bend sooner. I say you’ll fly into the lamps. Will you try them? — Sol</p>'+act('Fit the pair for Hollis’s race','fit'):
  '<p>There’s a parcel from Evi and Sol on the landing deck of Battleship Wager in Greenwater. Try their lamps when you race Hollis. They’ll work in an open heat too.</p>';
 else if(!t.trace)body='<p>Fly through the first three gates of one lap against Hollis. The twin whites show which way you’ll turn after the amber ring. Aim through the centre. Check your flight line here afterwards.</p>';
 else{
  const trace=t.trace.map((m,i)=>'<span>Gate '+(i+1)+' · '+(m===0?'centred':Math.abs(m)+' m '+(m>0?'towards':'away'))+'</span>').join('');
  body='<p>'+esc(t.course)+' · Distance from centre towards or away from the lights</p><div class="quay-trace">'+trace+'</div>'+
   (t.vote?'<p>'+(t.vote==='keep'?'You kept the turn lights.':'The timing crew removed the pair.')+(t.reply?' Sol wrote back.':' Check Wynn’s counter on your next visit to Greyhaven.')+'</p>':
   '<div class="quay-decision"><p>Did the lights help you turn or pull you off centre?</p><div class="actions">'+act('Keep the turn lights','keep')+act('Take them off','strip')+'</div></div>');
 }
 return '<section class="quay-pair quay-lamps'+(deck?' leftcard':'')+'"><h3>Two whites · Cedar Crossing</h3>'+body+'</section>';
}
function quayLampAction(key){
 const s=p.quayPair;
 if(!s?.letter||!s.returned)return;
 const deck=mode==='station'&&lastPortTab==='concourse'&&p.system==='Dublin'&&p.port==='Battleship Wager';
 if(key==='fit'){
  if(!deck||s.lamps)return;
  s.lamps={};
  log('Two whites · Fly the first three gates against Hollis. The pair marks the next bend.');
 }else{
  const t=s.lamps;
  if(!t?.trace||t.vote||(!deck&&!(mode==='menu'&&page==='log')))return;
  t.vote=key;t.sent=p.regionalBarArrivals?.Leeds||0;
  log('Two whites · Trace sent to Cedar Crossing. Ask Wynn for news when you return to Greyhaven.');
 }
 save();
 if(deck)stationPage('concourse');else logPage();
 if(deck&&s.lamps.vote&&openHeatAvailable()){
  notify('Trace sent to Cedar Crossing · Check Wynn’s counter next time you’re in Greyhaven.');
  ui.querySelector('.heat-board')?.scrollIntoView?.({block:'start',behavior:'instant'});
  return;
 }
 ui.querySelector('.quay-lamps')?.scrollIntoView?.({block:'nearest',behavior:'instant'});
}
function quayMail(atCounter=false){
 const s=p.quayPair;
 if(!s?.letter)return '';
 const letter=s.sponsor?
  'Wynn, the first week came in full. We meant to send you the money for the breakfasts. Then we saw the split behind your heel. Try the boots indoors first. Sol says I have to keep the receipt.':
  'Wynn, you can take our names off the bread book. The trial finished Friday. They asked which of us wanted to take the money home. Sol said we’d like two envelopes. We’ve sent you the tops.';
 const first='<details class="quay-letter"><summary>Letter from Evi · Cedar Crossing</summary><p>'+esc(letter)+'</p><p>We still come up together. Take care of yourself.</p><p>Evi</p>'+
  '<p>P.S. If Rook’s going to Greenwater, tell him we’ve got a parcel on the Wager. Ask for it on the landing deck. Sol wants a second opinion.</p></details>';
 return atCounter?quayLampReply(true)+first:first+quayLampReply();
}
function quayLetter(arrival){
 const s=p.quayPair;
 if(!s?.returned||arrival<=s.arrival)return;
 if(s.letter){
  const test=s.lamps;
  if(test?.vote&&!test.reply&&arrival>test.sent){
   test.reply=true;
   log('Two whites · A note in Sol’s hand is pinned to the bread book. See Wynn at Greyhaven.');
  }
  return;
 }
 s.letter=true;
 log('One hook · A letter from Cedar Crossing is waiting at Wynn’s counter.');
}
function quayNote(){
 const s=p.quayPair;if(!s)return '';
 if(s.returned&&!s.letter)return 'Wynn hung the brass check by the till. '+(s.sponsor?
  'The pair start on full wages.':'They start on trial pay.')+' Ask her for news next time you dock at Greyhaven.';
 if(s.returned)return s.sponsor?
  'The first pay came in. Evi bought Wynn a pair of boots. Sol made her sign for them.':
  'The two of them finished their trial. Wynn has their first wage slips on the wall beside the oven.';
 if(s.filed)return 'Evi and Sol have the same cage. Take the brass check back to Wynn at the Greyhaven bar.';
 return 'Carry Wynn’s two applications to Cedar Crossing Station in the Greyhaven system. At the concourse, put Evi and Sol on the same cage. Evi reports ten minutes before Sol.';
}
function quayDestination(){
 const s=p.quayPair;
 if(!s||p.port||p.mission||s.lamps?.reply)return;
 // The delivery is over when Wynn hangs the check. Her first letter sends
 // Rook to the Wager. After the recommendation, the answer comes home.
 const outbound=s.letter&&!s.lamps?.vote;
 if(outbound&&s.lamps?.trace)return;
 const system=outbound?'Dublin':'Leeds';
 const port=outbound?'Battleship Wager':s.filed||s.returned?'Leeds':quayPit;
 if(p.system===system)return world.find(e=>e.name===port&&isChartPort(e)&&canRouteToBerth(e));
 const exit=next=>next&&world.find(e=>e.destination===next&&['gate','hole'].includes(e.kind)&&canRouteToBerth(e));
 const plotted=exit(chartedPath(p.system,system)[1]);
 if(plotted)return plotted;
 // A pilot can know both systems without having found the local jump
 // hole. Offer the public gate instead. Never reveal an uncharted hole.
 return exit(systemPath(p.system,system,(a,b)=>PassageDetails[passageKey(a,b)]?.portals?.some(c=>c.kind==='gate'&&!c.restricted))[1]);
}
function quayLog(){
 const s=p.quayPair;if(!s)return '';
 const dest=quayDestination();
 const reason=dest?.destination?(s.letter&&!s.lamps?.vote?'To the Wager':'To Greyhaven'):'Show on chart';
 const link=dest?button(reason+' · '+DisplayNames.text(dest.name),'quay:locate','act'):'';
 return '<article class="section"><span class="eyebrow">Quay bakery · Greyhaven</span><h3>One hook</h3>'+link+'<p>'+esc(quayNote())+'</p>'+
  (s.sponsor?'<p>Work reference · '+esc(quayRoom.byId.get(s.sponsor).name)+'</p>':'')+
  (quayStamp()?button('Inspect the brass check','quay:inspect','smallBtn'):'')+quayMail()+quayLampCard(false)+'</article>';
}
function quayAside(person){
 if(!quietCanTalk(person))return '';
 const s=p.quayPair;
 if(person.id!=='wynn'){
  if(s?.sponsor===person.id)return '<p>“Have they kept my name on the back of that card? I said I’d stand by it.”</p>';
  return !s?.returned&&quayReferee()===person?'<p>“Tell Wynn I’ll sign for the pair. I’ve seen your work.”</p>':'';
 }
 const line=quaySpeech(person).join(' ');
 if(!line)return '';
 if(!s&&!quayApplicants())return '<p>'+esc(line)+'</p>';
 let actions='';
 if(!s){
  actions=button('Carry both applications','quay:take','act primary');
 }else if(s.filed&&!s.returned){
  actions=button('Give Wynn the brass check','quay:hand','act primary');
 }else if(!s.filed){
  const q=quayReferee();
  if(!s.sponsor&&q)actions=button('Enclose '+q.name+'’s reference','quay:sign','act');
 }
 return '<section class="quay-pair"><h3>One hook</h3><p>'+esc(line)+'</p>'+actions+quayMail(true)+
  (s&&!s.filed?'<p>'+esc(quayNote())+'</p>':'')+
  (!s?.filed?'<p class="small">'+(s?.sponsor?'Reference enclosed. Both will earn a full wage from the first shift.':
    'They can start on trial pay. Finish a personal job for someone in this bar and ask Wynn to attach a reference for full pay before you file.')+'</p>':'')+'</section>';
}
function quayRosterHint(match){
 return {split:'Those cages go down different shafts. Match East or West.',
  late:'Check the clocks. Evi needs ten minutes to isolate the circuit.',
  together:'Same cage, ten minutes apart. Ready to file.'}[match]||'Choose one time on each list.';
}
function quayOffice(){
 const s=p.quayPair;
 if(!s||s.returned||p.system!=='Leeds'||p.port!==quayPit)return '';
 const board=quayRoster(s),match=quayMatch(s);
 const row=(key,title)=>'<fieldset><legend>'+title+'</legend><div>'+board[key].map(({shaft,time},i)=>
  '<button type="button" data-action="quay:'+key+i+'" aria-pressed="'+(s[key]===i)+'">'+shaft+'<br>'+quayClock(time)+'</button>').join('')+'</div></fieldset>';
 return '<article class="section leftcard quay-pair"><header><span class="eyebrow">Cedar Crossing · Pit office</span><h2>One hook</h2></header>'+
  (s.filed?'<p>'+esc(quayNote())+'</p>':
   '<p>Same shaft. Evi signs in exactly ten minutes before Sol, even across midnight.</p>'+
   '<div class="quay-form">'+
   '<div class="quay-roster">'+row('wire','Evi · Wiring')+row('lens','Sol · Glass')+'</div>'+
   '<p role="status">'+quayRosterHint(match)+'</p><div class="quay-terms">'+
   (s.sponsor?'<p>Full wages from the first shift. Reference from '+esc(quayRoom.byId.get(s.sponsor).name)+'.</p>':
    '<p>One week on trial. For full pay, finish a Greyhaven bar job and ask Wynn for a reference before filing.</p>')+
   button(s.sponsor?'File at full pay':'File at trial pay','quay:file','act primary','',match!=='together')+'</div></div>')+'</article>';
}
function quayAction(key){
 const s=p.quayPair;
 if(['fit','keep','strip'].includes(key)){quayLampAction(key);return}
 if(key==='inspect'&&mode==='menu'&&page==='log'&&quayStamp()){
  fileQuayCheck();notebookGroup='artifact';notebookChoice=JSON.stringify(['artifact',quayCheckId]);
  openPage('notebook');
  $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});
  return;
 }
 if(key==='turn'&&page==='notebook'&&counter.view?.key===quayCheckId){
  const back=counter.view.turn?!counter.view.turn.back:Math.cos(counter.heading)*Math.cos(counter.tilt)>=0;
  turnFieldObject(back,'Cedar Crossing','quay:turn','Turn the check over');
  counter.view.turn.back=back;return;
 }
 if(key==='locate'&&mode==='menu'&&page==='log'){
  const dest=quayDestination();if(dest)showClassDestination(dest);return;
 }
 if(mode!=='station'||p.system!=='Leeds'||s?.returned)return;
 if(lastPortTab==='bar'&&p.port==='Leeds'&&residentVisit()?.selected==='wynn'){
  if(key==='take'&&!s&&quayApplicants()){
   p.quayPair={kind:quayApplicants(),run:Math.floor(seeded(residentVisit().key+'/pit')()*18)};
   const e=laneRoutePort(quayPit);if(e)rememberLocation(e,'Wynn’s applications');
  }else if(key==='sign'&&s&&!s.filed&&!s.sponsor&&quayReferee())s.sponsor=quayReferee().id;
  else if(key==='hand'&&s?.filed){
   s.returned=true;
   s.arrival=p.regionalBarArrivals.Leeds;
  }
  else return;
 }else if(s&&!s.filed&&p.port===quayPit&&lastPortTab==='concourse'){
  if(/^(wire|lens)[012]$/.test(key)){
   s[key.slice(0,-1)]=Number(key.at(-1));
   // Keep the pressed clock, focus and live region in place. Replacing the
   // concourse here scrolled the other worker's choices off short phones.
   const form=ui.querySelector('.quay-form'),clocks=form?.querySelectorAll('.quay-roster button');
   if(clocks?.length){
    const match=quayMatch(s);
    for(const b of clocks){
     const slot=b.dataset.action.slice(5);
     b.setAttribute('aria-pressed',String(s[slot.slice(0,-1)]===Number(slot.at(-1))));
    }
    form.querySelector('[role=status]').textContent=quayRosterHint(match);
    form.querySelector('[data-action="quay:file"]').disabled=match!=='together';
    form.scrollIntoView({block:'nearest',behavior:'instant'});
    save();return;
   }
  }
  else if(key==='file'&&quayMatch(s)==='together'){
   s.filed=true;fileQuayCheck();
   const home=laneRoutePort('Leeds');if(home)rememberLocation(home,'Wynn’s bakery');
  }else return;
 }else return;
 if(key==='sign')log('One hook · '+quayRoom.byId.get(s.sponsor).name+' signed for Evi and Sol.');
 else if(['take','file','hand'].includes(key))log('One hook · '+quayNote());
 save();stationPage(lastPortTab);
 if(lastPortTab==='bar')AudioDeck.playConversation('Wynn Bell',quaySpeech(quayRoom.people[0]));
 ui.querySelector('.quay-pair')?.scrollIntoView?.({block:'nearest',behavior:'instant'});
 setFocusAction('quay:'+key);
}
