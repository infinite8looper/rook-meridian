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
  weights:[[hotel,5],[freight,3],[guild,4]],publicBroker:true,publicRound:true,liveBar:anchorBarBody,aside:anchorBellBody,speech:anchorBellSpeech,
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
 const tip=discoveryRumor();
 return '<div class="anchor-bar">'+talk+
  '<div class="leftcard">'+service+(tip?'<p>'+esc(tip)+'</p>':'')+
  '<div class="actions">'+(tip&&discoveryRumor(barIndex+1)!==tip?button('Hear another lead','rumor','act'):'')+barRoundButton()+'</div>'+
  '<p class="small">Standing with '+esc(portOwner(p.port))+' · '+standingText(factionStanding(portOwner(p.port)))+'</p></div></div>'+
  brokerBody()+chartBrokerBody();
}
