'use strict';

// The public house stays open while Kade waits at her table. The former
// observatory cleaner keeps the counter and lends out the teaching plates.
const scholarRoom=(()=>{
 const watch='Bretonia Police',ore='Independent Miners Guild',freight='Gateway Shipping',
  exchange='Border World Exports',carrier='Republican Shipping',clinic='Cryer Pharmaceuticals',guild='Bounty Hunters Guild';
 const people=[
  {id:'denby',name:'Ruth Denby',role:'Night tutor',faction:watch,
   rumors:[['reachSteps',0],['reachUmbrella',0],['reachFees',1],['reachBell',1],['reachExam',2]],
   bribes:[watch,exchange,freight,carrier,guild],
   bribeLines:{
    [watch]:'I taught half the watch to read a chart. I could ask them to hear you out.',
    [exchange]:'The exchange rents our roof. I can send a note up with the key.',
    [freight]:'I know who makes up the night roster. Would a letter from me help?',
    [carrier]:'The ferry captain was in my very first class. Shall I call her?',
    [guild]:'The warrant clerk comes in for lessons on Thursdays. I could put in a word.'},
   receipts:{
    [watch]:'They want you at the front desk. Use the door by the fountain.',
    [exchange]:'They sent the key back with your permit tied to it.',
    [freight]:'Your name went up on the board. Mine did too. I owe them a shift.',
    [carrier]:'She remembered me. She even remembered which questions she got wrong.',
    [guild]:'The clerk will see you after class. Bring both copies.'},
   intro:nightClassLines.hello,returning:nightClassLines.again},
  {id:'sey',name:'Arlo Sey',role:'Search pilot',faction:watch,misn:[.351002,.657737],
   rumors:[['chalk',0],['reachCall',0],['reachChoir',1],['reachSleeve',1],['reachIce',1],['reachWhistle',1]],
   refusal:['I know your registration. Leave the set on the table.','You’re still on the watch sheet.'],
   intro:'Can you whistle? I need somebody to test this new hearing aid before I take it up.',
   returning:'I could hear you coming from the other side of the quad.',
   missionReplies:{active:'Keep talking when you go in. I can pick your voice out now.',
    success:'Got every word of your call. I played it to the lad who made the earpiece.',
    failed:'You dropped out halfway through a word. I kept trying to fill it in.',
    abandoned:'I handed my set to the next watch. They get to wait this one out.'}},
  {id:'greve',name:'Asta Greve',role:'Patrol dispatcher',faction:watch,misn:[.351002,.657737],
   rumors:[['beacon',0],['reachKettle',0],['reachPaper',1],['reachEmpty',1],['reachMarker',1],['reachFlour',1]],
   refusal:['I saw what happened to the last patrol. I can’t give you their route.','You’ll have to ask at headquarters.'],
   intro:'I used to mark these charts on the kitchen table. My son thought there was a patrol route through his soup.',
   returning:'He’s taller than I am now. Still blows on his soup in case there’s a boat.',
   missionReplies:{active:'Your marker is the blue one. I keep it this side of my cup.',
    success:'There’s a little patch of bare table where your marker used to be. Nice to see the wood again.',
    failed:'I left your marker out. I knew you’d come back for it.',
    abandoned:'I rubbed your name off. You’ll have to tell the relief crew why.'}},
  {id:'finn',name:'Lo Finn',role:'Ferry glass polisher',faction:carrier,bribes:[ore,guild,carrier,freight,watch],
   rumors:[['grit',0],['reachBrass',0],['reachMirror',1]],
   refusal:['They have your face on a notice at the quarry.','I’d like to keep my bench, thanks.'],
   receipts:{[ore]:'They asked how steady your hands were. I said I’d seen you pour a drink.',[guild]:'I put your name on the inside of the lid. They’ll see it.',
    [carrier]:'They gave you a berth number. I wrote it in the dust there.',
    [freight]:'The agent says to come round when the next load of glass gets in.',
    [watch]:'He gave you the all clear. He wants me to look at his glasses again.'},
   reportReceipts:{classMine:'Try the lower number first. The top one rings in the blasting shed.'},
   intro:'Hold your hand out. That grey stuff in the creases is what we grind a mirror with.',
   returning:'It gets in your gloves even if you leave them at home.',
   bribeLines:{[ore]:'The quarry takes my word on a pilot.',[guild]:'I cut lenses for the warrant office. I can put a letter in the case.',
    [carrier]:'I work for the ferry line now. Want to meet the chief?',
    [freight]:'The freight agent is my sister. She still takes my calls.',
    [watch]:'I grind the lenses for the watch captain. I can take you along.'},
   knowledge:[['classMine',740,0]],reportLines:{classMine:'My last shipment came with a directory for Lantern Crossing. Need it?'}},
  {id:'adar',name:'Mai Adar',role:'Optics buyer',faction:exchange,bribes:[exchange,watch,freight,clinic],
   rumors:[['chalk',0],['reachSale',0],['reachBid',0],['reachSpare',1],['reachCrate',1],['reachEstate',2]],
   refusal:['I’ve had trouble collecting from your friends.','I’ll wait for the exchange to clear it.'],
   receipts:{[exchange]:'You’re on the books. I put you down as careful with glass.',[watch]:'They stamped both copies. Keep yours dry.',
    [freight]:'I had them put you down as a specialist in fragile cargo.',
    [clinic]:'Your pass came through. It even covers the night entrance.'},
   intro:'I’m bidding for the old telescope. I have a buyer for everything except the stairs.',
   returning:'I sold the stairs. The buyer’s coming to take measurements.',
   bribeLines:{[exchange]:'The exchange will want a reference. I could write you one.',[watch]:'I can walk your papers over to the watch office.',
    [freight]:'Half the dispatchers owe me a favor. Shall we collect one?',
    [clinic]:'The clinic buys all my small lenses. I can tell them about you.'}},
  {id:'toll',name:'Solly Toll',role:'Night courier',faction:freight,bribes:[freight,carrier,exchange,ore,guild],
   rumors:[['post',0],['reachSack',0],['reachInk',1]],
   refusal:['My dispatcher says we lost a whole bag on your last run.','Ask the night office to clear it.'],
   receipts:{[freight]:'She wants you on the early run. Take a pillow.',[carrier]:'I got a reply before I got back to my stool. They’ll take you.',
    [exchange]:'They put you on the list. Give your name to the porter.',
    [ore]:'The foreman sent a letter back. Go on, open it.',
    [guild]:'They want a pilot who can keep a secret. I said you could.'},
   intro:'I’ve got a sack of dissertations in the hold. The candidates keep asking to go down and change one word.',
   returning:'They’ve started slipping corrections under my door.',
   bribeLines:{[freight]:'I can ask the dispatcher to put you on our list.',[carrier]:'The carriers share our sorting bay. Want me to take a letter over?',
    [exchange]:'I deliver the sealed bids to the exchange. Want to come in with me?',
    [ore]:'I take the letters up to the quarry. I could carry one for you.',
    [guild]:'I can get a note to the warrant desk before the last boat.'}},
  {id:'row',name:'Neri Row',role:'Eye ward orderly',faction:clinic,bribes:[clinic,exchange,freight,carrier],
   rumors:[['lamps',0],['reachLift',0],['reachDark',1]],
   refusal:['I remember who came in on that last stretcher. Give me a minute.','I’m going back to the ward.'],
   receipts:{[clinic]:'She said she knows your name. She sounded pleased.',
    [exchange]:'He says you can come in any time before lunch.',
    [freight]:'Your pass is ready. Show it at the bottom of the ramp.',
    [carrier]:'She said yes. She wants you to know who asked for you.'},
   reportReceipts:{classLab:'It folds into a little square. We used to make boats out of them.'},
   intro:'We bring the patients out here on clear nights. They like to see how many moons they can count.',
   returning:'One woman counted twelve. We finally worked out she’d included the lamps.',
   bribeLines:{[clinic]:'I can get the ward sister to sign your clearance.',
    [exchange]:'My old supervisor works at the exchange. I could put you in touch.',
    [freight]:'We share a loading ramp with the freight line. I can get you a pass.',
    [carrier]:'We send a nurse on every ferry. I can ask the captain about you.'},
   knowledge:[['classLab',630,0]],reportLines:{classLab:'Our shuttle book lists every service on Slate Crossing. Take a look?'}}
 ];
 return {port:'Cambridge',key:'regionalBar',people,byId:new Map(people.map(person=>[person.id,person])),
  publicBroker:true,publicRound:true,density:6,liveBar:anchorBarBody,
  aside:person=>(person.id==='row'&&p.campusLights&&quietCanTalk(person)?'<p><b>Twelve moons</b> · '+esc(campusMessage())+'</p>':'')+bicycleBody(person)+(person.id==='denby'&&!paperClass()?.paper?nightClassBody():'')+seventhPaperBody(person),
  speech:person=>[...bicycleSpeech(person),...(person.id==='denby'?(paperClass()?.paper?[paperLine(person.id)]:nightClassSpeech()):[])],
  weights:[[watch,60],[carrier,10],[exchange,10],[freight,10],[clinic,10]],
  seats:{counter:[1,3,1,0],map:[3,4,0,1],window:[8,5,-1,0],stairs:[7,1,0,1],bench:[4,1,0,1],piano:[6,5,0,-1]},
  seatNames:{counter:'University public house',map:'Map table',window:'Observatory window',stairs:'Back stairs',bench:'Long bench',piano:'By the piano'},
  reports:{classLab:['Cambridge','Cambridge Research Station'],classMine:['Cambridge','Cardiff Mining Facility']},
  lines:{
   reachSteps:'There are two keys to the dome. The dean has one. The other one is in the sugar.',
   reachUmbrella:'On clear nights we turn the dome by hand. I use a long umbrella to reach the catch.',
   reachFees:'We used to charge for the class. I never did learn to ask a cleaner for an hour of her wages.',
   reachBell:'The bell on the roof is cracked. You can still feel it through the floor if you take your shoes off.',
   reachExam:'I took the entrance exam three times. The year I passed, they asked me to set it.',
   reachCall:'Listen to the traffic calls on the way in. You can tell when the watch changes by the way they say good morning.',
   reachChoir:'I lent my spare receiver to the choir. Now every time they rehearse I get a distress call.',
   reachSleeve:'My first search was for a boy in a silver suit. Found him asleep in a laundry cart.',
   reachIce:'I learned to fly in the ice fields. For a long time I thought every ship creaked like that.',
   reachWhistle:'My daughter whistles twice when she comes home. I can hear her now, even with the door shut.',
   reachKettle:'The little marks on the patrol map are where the kettle boiled over. We keep sending people out to check.',
   reachPaper:'You know what I miss about the paper charts? You could fold a quiet corner over the part that scared you.',
   reachEmpty:'We keep one berth empty on every watch. I never send a search boat out without somewhere to bring people back.',
   reachMarker:'There’s a green pin under the clock. That’s the first pilot I ever talked home.',
   reachFlour:'My son works in a bakery now. Every morning he sends me a picture of the sky in flour.',
   reachBrass:'The brass rim on the big telescope came off a ferry. I can still see the old cabin number.',
   reachMirror:'I left a thumbprint on a mirror once. They named a whole cloud after me before anyone thought to clean it.',
   reachSale:'They auction the old instruments here every spring. The students bid in pairs so they can share the sky.',
   reachBid:'Someone bid a month of dinners for the little telescope. The dean asked to see a menu.',
   reachSpare:'I always order a spare lens. If both arrive whole, one goes to the night school.',
   reachCrate:'One of my crates came back full of snow. The man on the dock asked if I wanted to count it.',
   reachEstate:'The old astronomer left me her notebooks. The last twelve pages are all drawings of the same kitchen window.',
   reachSack:'A letter with no address goes up to the dome. Someone there usually knows the handwriting.',
   reachInk:'I took a letter to my own door last week. My father had posted it before I was born.',
   reachLift:'The freight lift is the best place to watch a launch. We wheel the beds right down to the glass.',
   reachDark:'We keep the ward dark before the night class. You should see how many stars the patients find on the way over.',
   chalk:'They still let you up the observatory steps after dark. Follow the little chalk moons. The last step’s a long one.',
   beacon:'Take the lane out to Amber Crossing Command. You can see the convoy turn from the last ring.',
   grit:'Lantern Crossing sends the grit in little paper packets. We send it back in mirrors.',
   post:'A parcel for Greyhaven leaves here by the Crown gate. A letter in my pocket goes wherever I do.',
   lamps:'The eye ward keeps a room on Slate Crossing. The windows there are dark enough to see the dust between stars.'
  }};
})();

// The bicycle Kade saw a woman looking for outside Quill's laboratory.
// The mother knows its distinguishing mark. The regulars saw different
// parts of the evacuation. Keep both independent of the jobs on their seats.
const cycleTutor={
 early:'A woman came in with a bicycle pump. She stood it by the door and asked if anybody had seen the rest of it.',
 wait:'Your friend brought the boy’s mother in for tea. The bicycle has two bells. One for each hand, she says.',
 paper:'The pilot came back for his gloves. He wanted to know if the boy at the fire door got out. I wish I knew.',
 pilot:'I taught that pilot to read ice charts. He still sends me a card every winter, the day they gave him his licence back.',
 bells:'His mother showed me how he rings the two bells. Left hand for hello. Both hands for get out of my way.',
 wrong:'They checked. That one belongs to the post office. We can try the other tickets.',
 found:'They’ve rolled it round to the side door. Would you mind telling her? I promised myself I wouldn’t cry in front of the customers.',
 sent:'I put the ticket in her hand. She sat there turning it over until the tea went cold.',
 home:'They came up the hill together this morning. He was riding. She was on the back with her feet stuck straight out.',
 missed:'That bicycle went to the auction. The whole front row got up and walked out so his mother could buy it for a penny.'
};
const cycleWitness={
 sey:'I heard a little bell under the fire alarm. The tram crew were wheeling the bicycles into the old ticket hall.',
 greve:'We cleared the railings for the ambulances. I had the bicycles taken to the old ticket hall. Even the ones with flat tyres.',
 finn:'From the top of my ladder I could see into the old ticket hall. Bicycles all the way up the stairs.',
 adar:'They asked me to price a room full of bicycles for the auction. I told them to put a lost property sign on the old ticket hall.',
 toll:'I get through the old ticket hall with a mail cart most days. Had to carry the bags over a pile of bicycles today.',
 row:'We went in through the old ticket hall with the stretchers. The orderlies had to stack the bicycles against the wall.'
};
function bicyclePhase(){
 if(p.slot!=='classic')return;
 if(p.wickDestroyed||p.chapter>4)return p.bicycle?.started?'return':null;
 if(p.chapter!==4)return;
 if(p.vossQuestion&&p.mission?.universityOffer)return p.vossQuestion;
 if(p.quillBookmark!=null)return 'wait';
 if(p.tobinGift)return 'early';
}
// The flight history only holds fifty entries. Keep the family's story
// with Ruth, including the voices Rook actually met, through the evacuation.
function bicycleNote(){
 const s=p.bicycle;
 if(p.slot!=='classic'||!s?.started)return '';
 if(s.ending==='home')return 'Ruth saw them ride up the hill. His mother had her feet stuck straight out.';
 if(s.ending==='missed')return 'The auction crowd left the room. His mother got the bicycle for a penny.';
 if(p.chapter>4)return (s.sent?'Ruth passed on the ticket.':'I left without seeing the bicycle claimed.')+
  ' Ask Ruth Denby at the university bar on Scholar’s Reach what became of the boy and his mother.';
 if(s.sent)return 'Ruth gave the collection ticket to the boy’s mother. Next time I’m at the university I’ll ask how they got on.';
 if(p.wickDestroyed||p.system!=='Cambridge'||p.mission?.universityOffer&&!p.port)
  return 'I left the search for the bicycle unfinished. Ask Ruth when we get the crew to safety.';
 if(s.ticket==='found')return 'The bicycle is at the side door. Ask Ruth to give the boy’s mother the collection ticket.';
 if(s.heard.length)return 'The bicycles went to the old ticket hall. Compare the tickets with Ruth at the university counter.';
 return 'A bicycle with a bell on each handlebar. Ask the regulars at the university where the fire crew took it.';
}
function bicycleDestination(){
 if(p.slot!=='classic'||!p.bicycle?.started||p.bicycle.ending||p.chapter<5||p.port||p.mission)return;
 const next=chartedPath(p.system,'Cambridge')[1];
 return world.find(e=>(p.system==='Cambridge'?e.name==='Cambridge'&&isChartPort(e):
  next&&e.destination===next&&['gate','hole'].includes(e.kind))&&canRouteToBerth(e));
}
function bicycleRecords(){
 const s=p.bicycle;
 if(p.slot!=='classic'||!s?.started)return [];
 const records=[];
 for(const id of s.heard){
  const speaker=scholarRoom.byId.get(id)?.name,line=cycleWitness[id];
  if(speaker&&line)records.push({speaker,line});
 }
 if(s.sent)records.push({speaker:'Ruth Denby',line:cycleTutor.sent});
 if(s.ending)records.push({speaker:'Ruth Denby',line:cycleTutor[s.ending]});
 return records;
}
function bicycleLog(){
 const note=bicycleNote();
 if(!note)return '';
 const next=bicycleDestination(),records=bicycleRecords();
 const story=records.length?'<details><summary>At the public house</summary>'+
  records.map(({speaker,line})=>'<p><b>'+esc(speaker)+'</b> · '+esc(line)+'</p>').join('')+
  (prefs.voice?button('Listen','bicycle:listen','smallBtn')+button('Stop','bicycle:stop','smallBtn'):'')+'</details>':'';
 return '<article class="section bicycle-log"><h3>Two bells</h3><p>'+esc(note)+'</p>'+
  (p.bicycle.ending?button('Try the bells','bicycle:inspect','smallBtn'):'')+
  (next?button('Show '+DisplayNames.text(next.name)+' on chart','bicycle:locate','smallBtn'):'')+story+'</article>';
}
const cycleStudy='two-bells';
function rememberBicycle(){
 recordObservation('artifact',cycleStudy,'The boy’s bicycle bells','Ruth Denby · Notebook study',{},'Cambridge');
}
function bicycleStroke(age,index){
 if(age<0||age>=540)return 0;
 // Stop at the tangent of each bell's differently sized dome.
 const contact=index?.480:.473;
 if(age<92)return .38*smoothStep(age/92);
 if(age<140)return .38-(.38+contact)*((age-92)/48)**2;
 const t=(age-140)/1000;
 return -contact*Math.cos(48*t)*Math.exp(-15*t);
}
function ringBicycle(strikes,both){
 const now=instrumentTime();
 if(now-strikes[0]<310)return;
 for(let i=0;i<(both?2:1);i++){
  const delay=i*54;
  strikes[i]=now+delay;
  sound('bicycle-bell',{kind:i?'teal':'brass',pan:i?.29:-.29,delay:(140+delay)/1000});
 }
}
function bicycleStudy(r){
 const {frame,hammer,pivots}=Landmarks.bicycleBells(),strikes=[-Infinity,-Infinity];
 const demo={key:VoiceBank.key(cycleTutor.bells,'Ruth Denby'),next:null};
 return {key:cycleStudy,mesh:frame,mode:40,desk:true,fitOrbit:true,fov:.24,depthTest:true,strikes,demo,
  extra:()=>{
   // Follow the recording clock, including a delayed start or phone turn.
   // Let the hammers land just after “hello” and “way”.
   if(demo.next!==null){
    const at=AudioDeck.recordedTime(demo.key);
    if(at==null)demo.next=null;
    else if(at>=[4.01,5.86][demo.next]){
     ringBicycle(strikes,demo.next===1);
     demo.next=demo.next===0?1:null;
    }
   }
   const now=instrumentTime();
   for(const [i,pivot] of pivots.entries()){
    const angle=bicycleStroke(now-strikes[i],i),s=Math.sin(angle),c=Math.cos(angle);
    r.mesh('cycle-striker',hammer,pivot,1,[[1,0,0],[0,c,s],[0,-s,c]],40);
   }
  }};
}
function bicycleSpeech(person){
 const phase=bicyclePhase(),s=p.bicycle;
 if(!phase||!quietCanTalk(person))return [];
 if(person.id!=='denby')return phase!=='return'&&s?.heard?.includes(person.id)?[cycleWitness[person.id]]:[];
 if(phase==='return')return s.ending?[cycleTutor[s.ending]]:[];
 if(s?.sent)return s.heardFromRuth===phase&&phase!=='wait'?[cycleTutor[phase]]:[cycleTutor.sent];
 return [s?.heardFromRuth===phase&&cycleTutor[phase],s?.started&&phase!=='early'&&phase!=='wait'&&cycleTutor.bells,
  s?.ticket&&cycleTutor[s.ticket]].filter(Boolean);
}
function bicycleChoices(person){
 const phase=bicyclePhase(),s=p.bicycle,id=person.id;
 if(!phase||!quietCanTalk(person))return [];
 if(id!=='denby'){
  if(!s?.started||phase==='early'||phase==='return'||s.sent||s.ticket==='found'||s.heard.includes(id))return [];
  return [[id,'Where did the bicycles go?']];
 }
 if(phase==='return')return s.ending?[]:[['return','Did they find each other?']];
 if(s?.heardFromRuth!==phase)return [[phase,phase==='early'?'Ask about the pump by the door':
  phase==='wait'?'Ask about the missing bicycle':'Did the pilot come back?']];
 if(s.sent||phase==='early'||!s.heard.length)return [];
 if(s.ticket==='found')return [['sent','Ask Ruth to give her the ticket']];
 return [['rail','Railway shed · two bells'],['pair','Ticket hall · two bells'],['single','Ticket hall · one bell']];
}
function bicycleBody(person){
 const s=p.bicycle,choices=bicycleChoices(person),lines=bicycleSpeech(person);
 if(!choices.length&&!lines.length)return '';
 let note='';
 if(choices.some(([key])=>key==='pair'))note='Find the matching ticket. '+scholarRoom.byId.get(s.heard[0]).name+' saw the bicycles in the old ticket hall.';
 else if(person.id!=='denby'&&lines.length&&!s.sent&&s.ticket!=='found')note='Take this lead back to Ruth Denby at the counter.';
 else if(person.id==='denby'&&s?.started&&!s.heard.length&&bicyclePhase()!=='return')note='Ask a regular where the fire crew took the bicycles, then come back to Ruth.';
 const quotes=lines.map(line=>'<p>“'+esc(line)+'”</p>').join('');
 const controls=choices.map(([key,label])=>button(label,'bicycle:'+key,'smallBtn')).join('');
 return '<section class="bicycle-case"><h3>The missing bicycle</h3>'+quotes+(note?'<p>'+esc(note)+'</p>':'')+
  (controls?'<div class="actions">'+controls+'</div>':'')+'</section>';
}
function bicycleAction(action){
 if(mode==='menu'&&page==='notebook'&&counter.view?.key===cycleStudy&&p.bicycle?.ending){
  const {demo,strikes}=counter.view;
  if(action==='lesson'&&prefs.voice){
   demo.next=0;AudioDeck.playConversation('Ruth Denby',[cycleTutor.bells]);
  }else if(action==='left'||action==='both'){
   demo.next=null;AudioDeck.stopConversation();ringBicycle(strikes,action==='both');
  }
  return;
 }
 if(mode==='menu'&&page==='log'){
  if(action==='inspect'&&bicycleNote()&&p.bicycle.ending){
   AudioDeck.stopConversation();
   rememberBicycle();
   notebookGroup='artifact';notebookChoice=JSON.stringify(['artifact',cycleStudy]);openPage('notebook');
   $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});
  }
  if(action==='locate'){
   const next=bicycleDestination();
   if(next){AudioDeck.stopConversation();showClassDestination(next)}
  }
  if(action==='stop')AudioDeck.stopConversation();
  if(action==='listen'&&prefs.voice){
   const lines=bicycleRecords();
   if(lines.length)AudioDeck.playConversation('Ruth Denby',lines);
  }
  return;
 }
 if(mode!=='station'||lastPortTab!=='bar'||residentRoom()!==scholarRoom)return;
 const id=residentVisit()?.selected,person=scholarRoom.byId.get(id);
 if(!person||!quietOccupants().some(e=>e.id===id)||!bicycleChoices(person).some(([key])=>key===action))return;
 const s=p.bicycle??={heard:[]},phase=bicyclePhase();
 let lines;
 if(id!=='denby'){s.heard.push(id);lines=[cycleWitness[id]]}
 else if(phase==='return'){s.ending=s.sent?'home':'missed';lines=[cycleTutor[s.ending]];rememberBicycle()}
 else if(action===phase){
  s.heardFromRuth=phase;
  if(phase!=='early')s.started=true;
  lines=bicycleSpeech(person);
 }else if(action==='sent'){s.sent=true;lines=[cycleTutor.sent]}
 else {s.ticket=action==='pair'?'found':'wrong';lines=[cycleTutor[s.ticket]]}
 if(action!=='rail'&&action!=='single')log('Two bells · '+person.name+' · '+lines.join(' '));
 save();stationPage('bar');
 ui.querySelector('.bicycle-case')?.scrollIntoView?.({block:'center',behavior:'instant'});
 AudioDeck.playConversation(person.name,lines);
}

// Any five regulars include at least one witness from each pair.
const paperWitnesses={
 sey:['watch','I keep hearing the same call after the lesson. Six different voices, all asking for the next question.'],
 greve:['watch','The call comes from the hospital deck at Amber Crossing. Always at the change of watch.'],
 adar:['freight','Those little holes down the side? The freight office stitches the answer sheets into the mail bags.'],
 toll:['freight','The seventh paper goes back and forth in my bag. Every trip there’s another line in a different hand.'],
 finn:['ward','I put a reading lamp over the laundry sink on the hospital deck. Six cleaners paid for it between them.'],
 row:['ward','It’s the cleaning crew. They take turns doing the sums while the sheets are in the dryer.']
};
const seventhLines={
 ask:'I gave out six papers. Seven came back. Would you ask around before I put a mark on this one?',
 found:'Six cleaners sharing a single page. I used to do my sums on the backs of envelopes. Can we get them a class of their own?',
 air:'I can teach over the radio if you can find half an hour when all three shifts are free.',
 bag:'I’ll put a lesson in the mail bag. Someone on each shift has to pass it along.',
 live:'I asked them to turn their pages. For a moment I could hear the whole room, right down to the buttons in the dryer.',
 chain:'I got my first lesson back. They’d marked my arithmetic in red. Quite right, too.'
};

const paperDesks=['Wash','Press','Linen'];
function paperClass(){
 const s=nightClassState();
 return s?.told&&['dawn','echo'].includes(s.phase)?s:null;
}
function paperLeads(state){
 const leads={};
 for(const id of state.heard)leads[paperWitnesses[id][0]]=true;
 return Object.keys(leads).length;
}
function paperReady(s){return s?.delivered&&p.regionalBarArrivals?.Cambridge>s.arrival}
function paperNote(){
 const s=paperClass()?.paper;
 if(!s)return '';
 if(s.finish)return s.finish==='live'?'Six voices in the laundry at Amber Crossing. Ruth has a radio class now.':'The crew returned Ruth’s lesson in the mail bag. They caught a mistake in her sums.';
 if(s.delivered)return 'The roster is posted. Ask Ruth at the university bar on Scholar’s Reach how the first class went.';
 if(s.route)return 'Dock at Amber Crossing Command in Scholar’s Reach. On the concourse, '+(s.route==='air'?'book a radio lesson when all three crews are free.':'route the lesson through all three crews in time order.');
 return paperLeads(s)===3?'The hospital laundry crew shared the extra paper. Tell Ruth at the university bar.':
  'Ruth gave out six papers and got seven back. Ask the watch, the mail handlers and the hospital staff at the university bar on Scholar’s Reach. '+paperLeads(s)+' of 3 accounts.';
}
function paperAccounts(s){
 return s.heard.map(id=>'<p><b>'+esc(scholarRoom.byId.get(id).name)+'</b> · '+esc(paperWitnesses[id][1])+'</p>').join('');
}
function paperQuestions(s){
 const done=s.heard.map(id=>paperWitnesses[id][0]);
 const labels={watch:'Signal',freight:'Mail bag',ward:'Laundry'};
 return quietOccupants().map(({id})=>{
  const topic=paperWitnesses[id]?.[0];
  if(!topic||done.includes(topic))return '';
  const person=scholarRoom.byId.get(id);
  return button(labels[topic]+' · '+person.name,'talkresident:'+id,'smallBtn');
 }).join('');
}
function seventhLog(){
 const s=paperClass()?.paper;
 if(!s)return '';
 const next=paperDestination();
 return '<article class="section"><h3>The seventh paper</h3><p>'+esc(paperNote())+'</p>'+
  (next?button('Show '+DisplayNames.text(next.name)+' on chart','paper:locate','smallBtn'):'')+
  (s.heard.length?'<details><summary>Rook’s interviews</summary>'+paperAccounts(s)+'</details>':'')+'</article>';
}
function paperDestination(){
 const s=paperClass()?.paper;
 if(!s||s.finish||p.system!=='Cambridge')return;
 const name=s.route&&!s.delivered?'Battleship Broadland':'Cambridge';
 if(p.port!==name)return world.find(e=>e.name===name&&isChartPort(e)&&chartContactVisible(e));
}
function paperLine(id){
 const s=paperClass()?.paper;
 if(!s)return;
 if(id!=='denby')return s.heard.includes(id)?paperWitnesses[id][1]:null;
 return seventhLines[s.finish||s.route||(paperLeads(s)===3?'found':'ask')];
}
function seventhPaperBody(person){
 const lesson=paperClass(),id=person.id;
 if(!lesson||!quietCanTalk(person))return '';
 const s=lesson.paper,tutor=id==='denby',line=paperLine(id);
 const act=(key,label)=>button(label,'paper:'+key,'smallBtn');
 if(!tutor&&(!s||s.route&&!line))return '';
 let controls='',note='';
 if(!tutor){
  if(!line)controls=act('ask-'+id,'Ask about the seventh paper');
  else if(!s.route)note=paperLeads(s)===3?'All three accounts agree. Talk to Ruth.':'Accounts collected · '+paperLeads(s)+' of 3';
 }else if(!s)controls=act('start','Ask about the extra answer sheet');
 else if(s.finish)note=paperNote();
 else if(paperReady(s))controls=act('finish','How did the first lesson go?');
 else if(!s.route&&paperLeads(s)===3){
  controls=act('air','Teach live over the radio')+act('bag','Send a lesson by post');
 }else{
  note=s.route?paperNote():'Ask about the signal, mail bag and laundry. Accounts · '+paperLeads(s)+' of 3';
  if(!s.route)controls=paperQuestions(s);
 }
 if(!tutor&&line&&!s.route)controls=button('Back to Ruth','talkresident:denby','smallBtn');
 if(line)controls+=act('repeat-'+id,'Listen again');
 return '<section class="paper-case"><h3>The seventh paper <span>'+esc(person.name)+'</span></h3>'+
  (line?'<p>“'+esc(line)+'”</p>':'')+(note?'<p>'+esc(note)+'</p>':'')+
  '<div class="actions">'+controls+'</div></section>';
}
// One shared break and three distinct handover times. Derive them from
// the winter plate so a saved lesson has the same timetable after a reload.
function paperRoster(){
 const s=paperClass(),slots=[0,1,2,3,4,5],roll=seeded('laundry/'+s.paper.arrival+'/'+s.window+'/'+s.phase);
 const take=()=>slots.splice(Math.floor(roll()*slots.length),1)[0];
 return {breakAt:take(),handoffs:paperDesks.map(take)};
}
function paperAtHospital(){
 const s=paperClass()?.paper;
 return s?.route&&!s.finish&&p.system==='Cambridge'&&p.port==='Battleship Broadland';
}
function paperDesk(){
 if(!paperAtHospital())return '';
 const s=paperClass().paper,air=s.route==='air',r=paperRoster();
 const stamp=(key,label,disabled=false)=>button(label,'paper:'+key,'smallBtn','',disabled);
 const hours=['19:00','19:30','20:00','20:30','21:00','21:30'];
 if(s.delivered){
  const receipt=air?'Radio booked · '+hours[r.breakAt]:'Bag sealed · '+s.stamps.map(i=>paperDesks[i]).join(' → ');
  return '<article class="paper-case leftcard"><h2>'+receipt+' <span>Hospital laundry</span></h2>'+
   '<p>The crew signed for the lesson. Return to Ruth at the university bar on Scholar’s Reach.</p>'+
   '<p class="small">After launch, open Pilot log → The seventh paper to find the university.</p></article>';
 }
 let panel='<table><thead><tr><th>Deck</th>'+hours.map((time,i)=>'<th scope="col">'+
  (air?stamp('time'+i,time):time)+'</th>').join('')+'</tr></thead><tbody>';
 for(const [j,t] of r.handoffs.entries()){
  panel+='<tr><th scope="row">'+paperDesks[j]+'</th>'+hours.map((_,i)=>{
   const open=i===r.breakAt||i===t;
   return '<td'+(open?' class="paper-open"':'')+'>'+(open?'Free':'Duty')+'</td>';
  }).join('')+'</tr>';
 }
 panel+='</tbody></table>';
 const help=air?'Choose the half hour when all three crews are free.':
  'Stamp each crew in time order. Skip the shared break.';
 const retry=air?'That leaves a crew out. Find three free at once.':'Missed a handover. Find the earliest unstamped solo break.';
 const route=air?'':'<div class="actions">'+paperDesks.map((name,i)=>stamp('bag'+i,name,s.stamps.includes(i))).join('')+
  '<span aria-live="polite">'+(s.stamps.length?s.stamps.map(i=>paperDesks[i]).join(' → '):'Awaiting first stamp')+'</span></div>';
 return '<article class="paper-case leftcard"><h2>'+(air?'Book the radio':'Stamp the lesson bag')+
  ' <span>Hospital laundry</span></h2><p'+(s.retry?' role="status"':'')+'>'+(s.retry?retry:help)+'</p>'+panel+route+'</article>';
}
function seventhAction(key){
 const lesson=paperClass();
 if(!lesson)return;
 let s=lesson.paper;
 if(key==='locate'&&mode==='menu'&&page==='log'){
  const next=paperDestination();if(next)showClassDestination(next);
  return;
 }
 if(mode!=='station')return;
 if(lastPortTab==='concourse'&&paperAtHospital()&&!s.delivered){
  const r=paperRoster();
  if(s.route==='air'&&/^time[0-5]$/.test(key)){
   s.retry=Number(key.at(-1))!==r.breakAt;
   if(!s.retry)s.delivered=true;
  }else if(s.route==='bag'&&/^bag[0-2]$/.test(key)){
   const i=Number(key.at(-1));
   if(s.stamps.includes(i))return;
   s.retry=r.handoffs.some((t,j)=>!s.stamps.includes(j)&&t<r.handoffs[i]);
   if(!s.retry)s.stamps.push(i);
   if(s.stamps.length===3)s.delivered=true;
  }else return;
  if(s.delivered)log('The seventh paper · '+paperNote());
  save();stationPage('concourse');
  ui.querySelector('.paper-case')?.scrollIntoView?.({block:'nearest'});
  return;
 }
 if(lastPortTab!=='bar'||residentRoom()!==scholarRoom)return;
 const id=residentVisit()?.selected,person=scholarRoom.byId.get(id);
 if(!person||!quietCanTalk(person)||!quietOccupants().some(e=>e.id===id))return;
 const tutor=id==='denby';
 if(key==='repeat-'+id){
  const line=paperLine(id);if(line)AudioDeck.playConversation(person.name,[line]);
  return;
 }
 if(tutor&&key==='start'&&!s)lesson.paper={heard:[]};
 else if(!tutor&&key==='ask-'+id&&s&&!s.route&&!s.heard.includes(id))s.heard.push(id);
 else if(tutor&&s&&!s.route&&paperLeads(s)===3&&['air','bag'].includes(key)){
  s.route=key;s.arrival=p.regionalBarArrivals.Cambridge;s.stamps=[];
 }else if(tutor&&key==='finish'&&paperReady(s)&&!s.finish)s.finish=s.route==='air'?'live':'chain';
 else return;
 log('The seventh paper · '+paperNote());
 save();stationPage('bar');
 ui.querySelector('.paper-case')?.scrollIntoView?.({block:'nearest'});
 AudioDeck.playConversation(person.name,[paperLine(id)]);
}
