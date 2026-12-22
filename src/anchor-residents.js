'use strict';

// The porter works every night. Three other seats draw from the passengers,
// local staff and pilots between runs. A lift call can interrupt any offer.
const anchorRoom=(()=>{
 const hotel='Orbital Spa and Cruise',guild='Bounty Hunters Guild',freight='Gateway Shipping';
 const union='Universal Shipping',exchange='Border World Exports';
 const people=[
  {id:'paz',name:'Paz Orren',role:'Night porter',faction:hotel,rumors:[],
   bribes:[hotel],
   bribeLines:{[hotel]:'You know who decides which pilots get the hotel runs? The woman who counts the sheets. I can catch her before she goes upstairs.'},
   receipts:{[hotel]:'She asked if you could be trusted with a guest’s luggage. I said yes. Please make me right.'},
   intro:'Keep a thumb on the little brass button when you get in the lift. Otherwise you go wherever the last guest was going.',
   returning:'I could do that run blind. Three bumps past the kitchens, a long drop, then you can smell the sea through the doors.'},
  {id:'tess',name:'Tess Vey',role:'Linen steward',faction:hotel,rumors:[['anchorCuffs',0],['anchorPillow',1]],
   bribes:[exchange],
   bribeLines:{[exchange]:'My brother buys cloth by the kilometre. The Exchange lets him put two names on the collection docket. Want the spare line?'},
   receipts:{[exchange]:'He’s put you down in ink. We used to have to do the whole thing over every time it rained.'},
   intro:'Roll your sleeves up a little. I can get that stain out before you finish your drink.',
   returning:'I kept the cuff button. Here. You ought to have a spare.',
   cover:'I used to do his run. I can still get a loaded hamper into that lift on the first try.',
   call:'When the bell goes, Tess backs a cart into the lift without looking. Paz raises his fork in salute.'},
  {id:'min',name:'Min Rell',role:'Shuttle purser',faction:hotel,rumors:[['anchorWindow',0]],misn:[.48,.9],
   missionReplies:{
    active:'I’ve got a cabin full of people asking when we can leave. I told them to get comfortable.',
    success:'That little boy slept the whole way. His mum got to sit by the window for once.',
    failed:'We turned back. The little boy thought we’d been round the world. I let him.',
    abandoned:'I wish you’d called. I had to wake up every last passenger and walk them back inside.'
   },
   bribes:[freight,union],
   bribeLines:{[freight]:'I kept Threshold’s bags moving through a three-day lift strike. Their dispatcher still picks up when I call.',
    [union]:'We share a bunk room with the Longhaul crews. I can get the night steward to sign for you before my shift ends.'},
   receipts:{[freight]:'I could hear my old trolley squeaking down the line. She says you’re in.',
    [union]:'There’s your stamp. He did it with his eyes shut. Put the little cover back on the ink for him, would you?'},
   intro:'Could you move your bag? I need to put this child down. His mum’s looking for their room key.',
   returning:'They found the key. I had to put him down before we could get at his pocket.',
   cover:'I’m waiting for the morning shuttle. I could get half the hotel to the pad before boarding.',
   call:'Min takes a call for a family of seven. From the lift comes the sound of a small child announcing every floor.'},
  {id:'jo',name:'Jo Cin',role:'Manifest clerk',faction:freight,rumors:[['anchorFruit',0]],knowledge:[['anchorPort',850,0]],
   intro:'I keep a copy of the port directory in each boot. Learned that one after a purser sent my bag on ahead.',
   returning:'My bag caught up with me. Everything in it had been ironed, including my cap.',
   cover:'Hand me the bell. I shipped the last lot of luggage tags here. I’d like to see where they all went.',
   call:'Jo brings back a fistful of luggage tags. The hotel has been using them to label the teapots.'},
  {id:'vera',name:'Vera Pike',role:'Cargo pilot',faction:freight,rumors:[['anchorPallet',0]],knowledge:[['anchorMinor',650,0]],
   intro:'Try the oranges. My hold still smells of them. I’m taking air cylinders home and I bet they’ll smell of oranges too.',
   returning:'There’s a bowl of them on the counter. Help yourself.',
   cover:'All right. You stay here. If I hear you calling for room service I’ll know it’s a fix.',
   call:'Vera comes back with a bowl of oranges for the table. Paz slips two into his pockets for later.'},
  {id:'nel',name:'Nel Saal',role:'Recovery pilot',faction:guild,misn:[.48,.9],rumors:[['anchorSuit',0]],
   missionReplies:{
    active:'I’ve left my relief a note about you. She’ll keep a listening watch till you call in.',
    success:'Saw your lights on the way in. I put my boots back under the seat.',
    failed:'I was halfway into my suit when I heard your voice. Sit with me a minute.',
    abandoned:'My relief went out in your place. She was supposed to be home by now.'
   },
   bribes:[guild],
   bribeLines:{[guild]:'The Guild asks who you’d trust to bring you home. If you can cover the bond, I’ll give them your name.'},
   receipts:{[guild]:'You’re in the book. If you ever come out to fetch me, knock twice on the hatch. I’ll know it’s you.'},
   intro:'I got the window seat. From here you can count the lamps on the incoming boats.',
   returning:'Two lamps close together, one below. That’ll be my relief coming in.',
   cover:'Give it here. How far can somebody get between the time they call a lift and the time it arrives?',
   call:'Nel comes back alone. “Quite a distance, it turns out.” Paz nearly chokes on a piece of toast.'},
  {id:'dev',name:'Dev Naro',role:'Warrant officer',faction:guild,misn:[.48,.9],rumors:[['anchorWake',0]],
   missionReplies:{
    active:'I keep the open pages folded down. That corner there is yours.',
    success:'Hear that? First time in a month I’ve been able to shut this book flat.',
    failed:'I need you to tell me what happened. Take your time. We’ve got till dawn.',
    abandoned:'You can cross your name out yourself. I’ve had enough practice.'
   },
   bribes:[guild],
   bribeLines:{[guild]:'I take the warrant ledger back at dawn. There’s room for one more pilot under my seal.'},
   receipts:{[guild]:'I’ll leave the carbon with Paz. He’s the only man in the building with a dry drawer.'},
   intro:'I asked for a room with a bath. They’ve given me a room with a view of the baths.',
   returning:'Changed rooms. Same view, one floor lower.',
   cover:'I’ll trade him ten minutes if he’ll put a word in about my room.',
   call:'Dev vanishes upstairs. A minute later the desk calls to ask whether the porter has the authority to upgrade his own room.'}
 ];
 return {port:'Curacao',key:'regionalBar',people,byId:new Map(people.map(q=>[q.id,q])),density:4,
  weights:[[hotel,5],[freight,3],[guild,4]],publicBroker:true,publicRound:true,liveBar:anchorBarBody,
  aside:person=>anchorWatchBody(person)+anchorBellBody(person),
  speech:person=>[anchorWatchSpeech(person),...anchorBellSpeech(person)].filter(Boolean),
  bounds:[0,10,0,6],seats:{counter:[1.5,3,1,0],rail:[4,1,0,1],bow:[6,5,1,0],stern:[8.5,5,-1,0],lift:[8,1,0,1]},
  seatNames:{counter:'Lift bell',rail:'Brass rail',bow:'Window table',stern:'Window seat',lift:'By the doors'},
  reports:{anchorPort:['California','Los Angeles'],anchorMinor:['California','California Minor']},
  lines:{
   anchorCuffs:'You can tell who unloaded the ore boats. Even after a wash there’s a little line of red inside the cuffs.',
   anchorPillow:'We send a pillow out on the first shuttle. The pilot sleeps in the cabin until the last guest is aboard. Don’t tell his passengers.',
   anchorWindow:'We sell the left windows first. You get the whole sweep of the bay on the way down. Coming back it’s the right side.',
   anchorFruit:'Had to count a case of fruit twice. Someone had peeled one and put the skin back together.',
   anchorPallet:'The dockers here will buy a clean pallet off you before they ask what’s on it. The salt eats through everything.',
   anchorSuit:'A pilot I brought in last winter still sends me a card. Always asks for his suit back. I had to cut him out of it.',
   anchorWake:'Asked for a wake-up call at six. Got one at four. The clerk had looked up the time on my home port.'
  }};
})();

// Guild dispatch keeps ship time. The hotel camera keeps local time.
const anchorWatchLines={
 dev:{
  start:'They’ve docked the relief pilot a whole shift. Late by an hour and twelve minutes, according to this.',
  clock:'Six twelve on her boat. Take two hours off for the hotel. I learned that the hard way.',
  proof:'I can put one shift through the till now. If we want all six crews paid, the book goes on the morning boat.',
  cash:'Paid in full. She caught the boat home with about a minute to spare.',
  book:'I sent the whole book. They sent me a receipt for one book.',
  settled:'Six envelopes. Check the names for me, will you? I’ve been up all night.'
 },
 nel:{
  start:'My relief was here before five. I watched her come in from this chair. The hotel keeps the pictures.',
  lights:'Look for two lamps close together, with one underneath. I painted the little one myself.',
  proof:'That’s her. Look at the time under the picture. Can you take that over to the warrant officer?',
  cash:'Her little girl met her on the steps. I’m still trying to get the rest of us paid.',
  book:'She missed the boat home. I found her a bed upstairs. We’ll know more next time you’re in.',
  settled:'They paid every one of us. I’ve got just enough for two seats on the fast boat.'
 }
};
function anchorRelief(){
 return p.anchorBell==='rook'?'Rook':anchorRoom.byId.get(p.anchorBell)?.name;
}
function anchorBellNote(){
 if(!breakfastPilot()||!['send','post'].includes(p.anchorBreakfast))return '';
 if(p.anchorBell==='asked')return 'Paz has a chair but the lift keeps calling. Ask somebody in the Silver Anchor bar to take his bell, or take it myself.';
 const who=anchorRelief();
 return who?(who==='Rook'?'I took':who+' took')+' the bell so Paz could sit down. First time he’s eaten his eggs hot. '+
  (p.anchorTold?'Ilan’s writing a duty roster on the back of a menu.':'Tell Ilan at the Hearth arrivals bar.'):'';
}
const anchorBellLines={
 send:'I read your copy every morning while the cart charges. They gave me a chair, too. Watch.',
 post:'Dima showed me her dad’s menu. I’d have had two breakfasts at those prices. They gave me a chair, too. Watch.',
 asked:'Somebody at the bar could take this for ten minutes. I’d owe them one.',
 hot:'So that’s what they taste like hot.',
 next:'I put my name down for the next shift on the bell. It’s the cook’s turn to get ten minutes.',
 thanks:'Paz offered to take my next shift. I might hold him to it.'
};
function anchorBellSpeech(person){
 if(!breakfastPilot()||!['send','post'].includes(p.anchorBreakfast)||!quietCanTalk(person))return [];
 const lines=anchorBellLines,porter=person.id==='paz';
 if(anchorRelief()){
  if(!porter&&person.id!==p.anchorBell)return [];
  if(residentVisit().bellScene===person.id)return [porter?lines.hot:{speaker:'Paz Orren',line:lines.hot}];
  return [porter?lines.next:lines.thanks];
 }
 if(!porter)return p.anchorBell==='asked'?[person.cover]:[];
 return p.anchorBell==='asked'?[lines[p.anchorBreakfast],lines.asked]:[lines[p.anchorBreakfast]];
}
function anchorBellBody(person){
 const [line,ask]=anchorBellSpeech(person);if(!line)return '';
 const porter=person.id==='paz',who=anchorRelief();
 if(who){
  if(residentVisit().bellScene!==person.id)return '<p>“'+line+'”</p>';
  const call=p.anchorBell==='rook'?'The brass button buzzes against my palm. I spend ten minutes helping a couple search for a lost bag. We find it in the lift.':anchorRoom.byId.get(p.anchorBell).call;
  return '<div class="quiet-offer"><h3>Ten minutes off</h3><p>'+call+'</p><p>Paz scrapes his plate. “'+anchorBellLines.hot+'”</p></div>';
 }
 if(porter)return '<div class="quiet-offer"><h3>The lift bell</h3><p>'+
  '“'+line+'”</p><p>He sits down. Before he can pick up his fork the brass button on his belt starts to buzz.</p>'+
  (ask?'<p>“'+ask+'”</p>':
   button('Ask who could cover the lift','anchorbell:asked','act'))+button('Take the bell myself','anchorbell:rook','act primary')+'</div>';
 return '<div class="quiet-offer"><h3>Ten minutes for Paz</h3><p>“'+line+'”</p>'+
  button('Give '+person.name.split(' ')[0]+' the bell','anchorbell:'+person.id,'act primary')+'</div>';
}
function anchorBellAction(key){
 if(mode!=='station'||lastPortTab!=='bar'||residentRoom()!==anchorRoom||!breakfastPilot()||
    !['send','post'].includes(p.anchorBreakfast)||anchorRelief())return;
 const id=residentVisit()?.selected,person=anchorRoom.byId.get(id);
 if(!person||!quietOccupants().some(q=>q.id===id)||!quietCanTalk(person))return;
 if(id==='paz'){
  if(key!=='rook'&&(key!=='asked'||p.anchorBell))return;
 }else if(key!==id||p.anchorBell!=='asked')return;
 p.anchorBell=key;
 log(anchorBellNote());
 if(key==='asked'){quietBarAction('residentleave');return}
 residentVisit().bellScene=id;
 AudioDeck.playConversation('Paz Orren',[anchorBellLines.hot]);
 save();stationPage('bar');
}
function anchorBarBody(person,talk,service){
 if(person)return '<div class="anchor-bar">'+talk+'</div>';
 const local=residentRoom().publicRumor,owner=portOwner(p.port);
 const tip=local?localBarRumor(owner):discoveryRumor();
 return '<div class="anchor-bar">'+talk+
  '<div class="leftcard">'+service+(tip?'<p>'+esc(tip)+'</p>':'')+
  '<div class="actions">'+(local?wreckLeadButton(tip)+button('Hear another rumor','rumor','act'):tip&&discoveryRumor(barIndex+1)!==tip?button('Hear another lead','rumor','act'):'')+barRoundButton()+'</div>'+
  '<p class="small">Standing with '+esc(portOwner(p.port))+' · '+standingText(factionStanding(portOwner(p.port)))+'</p></div></div>'+
  brokerBody()+chartBrokerBody();
}

// Two witnesses, in either order. The office advances on an actual
// return to the hotel, independently of bar rotation and the paid job.
function anchorWatchEarned(id){
 const record=p.residentHistory?.Curacao?.[id];
 return record?.harborWatch||record?.missionResult==='success';
}
function anchorWatchStage(id){
 if(id!=='nel'&&id!=='dev')return;
 const watch=p.harborWatch;
 if(!watch&&!anchorWatchEarned(id))return;
 if(watch?.claim)return watch.claim;
 if(watch?.proof)return 'proof';
 const clue=id==='dev'?'clock':'lights';
 return watch?.[clue]?clue:'start';
}
function anchorWatchSpeech(person){
 if(quietCanTalk(person))return anchorWatchLines[person.id]?.[anchorWatchStage(person.id)];
}
function anchorWatchNote(){
 const w=p.harborWatch;
 if(!w){
  const who=anchorWatchEarned('nel')?'Nel Saal':anchorWatchEarned('dev')?'Dev Naro':'';
  return who?'Ask '+who+' about the missing shift at Silver Anchor.':'';
 }
 if(w.claim==='settled')return 'Six crews paid. Nel saved a seat for her relief on the fast boat.';
 if(w.claim==='book')return 'Dev sent the whole book on the morning boat. Check with him or Nel on my next landing at Silver Anchor.';
 if(w.claim==='cash')return 'The relief pilot caught the boat home with her pay. Five crews still have a fight on their hands.';
 if(w.proof)return 'I have the 04:12 arrival print. Take it to Dev Naro at Silver Anchor before he closes the book.';
 if(!w.clock)return 'Nel’s relief flies with two lamps above one. Ask Dev Naro for the time slip at Silver Anchor.';
 return 'The slip reads 06:12 on the boat. The hotel is two hours behind. '+(w.lights?'Compare the photographs':'Get the lamp pattern')+' with Nel Saal at Silver Anchor.';
}
function anchorWatchLog(){
 const note=anchorWatchNote();
 if(!note||['cash','settled'].includes(p.harborWatch?.claim))return '';
 return '<article class="card"><h3>The early boat</h3><p>'+note+'</p><p class="small">Page an absent witness at the hotel bar.</p></article>';
}
// The hotel keeps a fifth chair free. Calling a witness never replaces
// a guest, regenerates a job or rolls a second offer for the same person.
function anchorWatchSeat(id){
 const regulars=residentVisit()?.regulars;
 if(!regulars||!anchorWatchStage(id)||regulars.some(r=>r.id===id))return;
 return Object.keys(anchorRoom.seats).find(key=>key!=='counter'&&!regulars.some(r=>r.seat===key));
}
function anchorWatchDesk(){
 const note=anchorWatchNote();
 if(!note)return '';
 const w=p.harborWatch;
 const next=!w?(anchorWatchEarned('nel')?'nel':'dev'):(w.proof||!w.clock?'dev':'nel');
 const pages=(w?.claim?['nel','dev']:[next]).map(id=>{
  const page=anchorWatchSeat(id);
  return button((page?'Page ':'Speak to ')+anchorRoom.byId.get(id).name,
   page?'anchorwatch:page-'+id:'talkresident:'+id,'act');
 }).join('');
 const body='<p>'+note+'</p><div class="actions">'+pages+'</div>';
 if(w?.claim&&w.claim!=='book')return '<details class="leftcard section harbor-receipt"><summary>The early boat · Last word</summary>'+body+'</details>';
 return '<article class="leftcard section"><h3>The early boat</h3>'+body+'</article>';
}
const harborPlates=[
 {pier:'WEST',time:'04:12',pair:false},
 {pier:'SOUTH',time:'06:12',pair:true},
 {pier:'EAST',time:'04:12',pair:true}
];
function anchorWatchPlate(plate){
 const {pier,time,pair}=plate,pattern=pair?'Two lamps above one':'One lamp above two';
 // The three approach cameras photograph the same class of launch.
 // Lamps sit on the cabin side, below the row of passenger windows.
 const pose=pier==='WEST'?'translate(127 1) scale(-1 1)':pier==='SOUTH'?'translate(-14 -5) scale(1.22)':'translate(-12 4) scale(1.12)';
 const lights=(pair?[[48,45],[60,45],[54,54]]:[[54,45],[48,54],[60,54]])
  .map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.9"/>').join('');
 return '<button type="button" class="harbor-plate" data-action="anchorwatch:'+pier+'" aria-label="'+pier+' pier at '+time+' · '+pattern+'">'+
  '<svg viewBox="0 0 128 84" aria-hidden="true"><g transform="'+pose+'">'+
  '<image href="assets/art/traffic-shuttle.webp" x="-1" y="14" width="138" height="50"/>'+
  '<path d="M39 40H69L65 57H44Z" fill="#0a1723" stroke="#62635d"/>'+
  '<g fill="#fffcce">'+lights+'</g></g><path d="M6 13V6H14 M114 6H122V13 M6 71V78H14 M114 78H122V71" fill="none" stroke="#afffff88"/></svg>'+
  '<span>'+pier+' · '+time+'</span></button>';
}
function anchorWatchBody(person){
 const line=anchorWatchSpeech(person);
 if(!line)return '';
 const w=p.harborWatch,dev=person.id==='dev',stage=anchorWatchStage(person.id);
 const ask=(key,label)=>button(label,'anchorwatch:'+key,'act');
 let detail='';
 if(stage==='start')detail=dev?ask('clock','Read the disputed time slip'):ask('lights','Ask how to spot her boat');
 else if(stage==='lights'&&w.clock){
  const miss=w.miss==='WEST'?'Right time. The pair is on the bottom of this boat.':
   w.miss==='SOUTH'?'Right lamps. The hotel photographs are on local time.':'';
  detail='<p>Pick the arrival that proves she made the 05:00 handover. The ship logged 06:12, two hours ahead of the hotel.</p>'+
   '<div class="harbor-plates">'+harborPlates.map(anchorWatchPlate).join('')+'</div>'+
   (miss?'<p role="status">'+miss+' Try another print.</p>':'');
 }else if(stage==='clock'||stage==='lights')detail='<p class="small">'+anchorWatchNote()+'</p>';
 else if(stage==='proof'&&dev)detail='<p>The early boat leaves in ten minutes. A single adjustment buys her ticket home. A full review means staying here another night.</p>'+
  ask('cash','Release her pay from the till')+ask('book','File for all six crews');
 else if(stage==='settled'&&dev)detail='<p class="harbor-paid">PAID IN FULL<br>Saal · Noll · Tye · Kore · Ven · Oss</p>';
 return '<div class="quiet-offer harbor-watch"><h3>The early boat</h3><p>“'+line+'”</p>'+detail+'</div>';
}
function anchorWatchAction(key){
 if(mode!=='station'||lastPortTab!=='bar'||residentRoom()!==anchorRoom)return;
 if(key.startsWith('page-')){
  const guest=key.slice(5),seat=anchorWatchSeat(guest),visit=residentVisit();
  if(!seat||visit.selected)return;
  visit.paged={id:guest,seat};
  quietBarAction('talkresident',guest);
  return;
 }
 const id=residentVisit()?.selected,person=anchorRoom.byId.get(id);
 if(!person||!quietCanTalk(person)||!quietOccupants().some(q=>q.id===id))return;
 const stage=anchorWatchStage(id),w=p.harborWatch||{};
 if(stage==='start'&&key===(id==='dev'?'clock':'lights'))w[key]=true;
 else if(stage==='lights'&&w.clock&&harborPlates.some(plate=>plate.pier===key)){
  if(key!=='EAST'){
   w.miss=key;save();stationPage('bar');setFocusAction('anchorwatch:'+key);return;
  }
  delete w.miss;w.proof=true;
 }else if(stage==='proof'&&id==='dev'&&(key==='cash'||key==='book'))w.claim=key;
 else return;
 p.harborWatch=w;
 log('The early boat · '+anchorWatchNote());
 AudioDeck.playConversation(person.name,[anchorWatchSpeech(person)]);
 save();stationPage('bar');
}
