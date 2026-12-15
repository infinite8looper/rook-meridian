'use strict';

// The kitchen and the tug office share the freight lift. The dinner book
// stays with the pilot even when the chairs turn over or Dispatch takes a job.
const supperLines={
 kit:{
  offer:'See the two places at the end? That couple used to have supper here every night. Now one comes in as the other goes out.',
  start:'Ask them when they can get away. I can lend you the little room behind the kitchen. The door shuts, if you lift it.',
  half:'That’s one shift. Get the other one before you write anything in the book.',
  both:'I can keep a pan hot for twenty minutes. When can I have both of them here?',
  early:'He’ll still be in the cage. He has to bring the fitters back up before he can leave.',
  late:'She’ll have to go and count heads on the shuttle. They won’t close the doors without her.',
  booked:'Good. There’s a choice. I can set the little table, or put them out here with the band.',
  private:'I’ll move the flour sacks. I could do with one evening of peace myself.',
  music:'I’ll tell the accordion player to do the piece they had at the wedding. He owes me for a lot of soup.',
  quietEnd:'I went in for the plates. They’d pushed the table against the door. Had to leave the pudding on the step.',
  bandEnd:'They brought all the chairs out into the passage. Traffic control called down to ask if we could leave them a way through.',
  clock:'Nell brought me a new clock for the kitchen. First thing I did was set it five minutes fast.'
 },
 eben:{
  ask:'I finish at six. Takes me a quarter of an hour to bring the cage up and wash. Half past seven I have to go back down.',
  private:'She’d brought a screwdriver in her bag. We fixed the door together. Didn’t even get round to eating.',
  music:'The accordion player taught me the second part. Now I’m supposed to be back on Friday with an instrument.'
 },
 talla:{
  ask:'My shuttle gets in at five past six. I’m on the ramp again at ten to seven. I can run up here in five minutes each way.',
  private:'We walked home with the pudding in a paper bag. I haven’t walked home with him in a year.',
  music:'I danced right through the sole of my left shoe. Look. You can read the menu through it.'
 }
};
const verdantRoom=(()=>{
 const works='Ageira Technologies',union='Universal Shipping',freight='Gateway Shipping';
 const people=[
  {id:'kit',name:'Kit Avra',role:'Kitchen owner',faction:works,rumors:[],
   intro:'Mind the end of the counter. The freight lift comes up through it. Nearly lost a perfectly good pie that way.',
   returning:'I’ve put a rail round the lift. Now everybody hangs their coat on it.',
   bribes:[works],bribeLines:{[works]:'I do the lunches for the relay crews. Want me to slip your name in with the order?'},
   receipts:{[works]:'They sent the empty tins back. There’s a pass for you under the lid.'}},
  {id:'eben',name:'Eben Hale',role:'Lift operator',faction:works,rumors:[['cage',0],['boots',1]],misn:[.08,.24],
   intro:'That black line across my palm is from the old brake handle. I know a dozen people with the same line.',
   returning:'The new handle’s round. I can get a whole shift out of one pair of gloves.',
   missionReplies:{
    active:'Still waiting on the all clear. I’ve got a cage full of fitters sitting on their toolboxes.',
    success:'I took them down myself. First time in a week I’ve heard singing in that cage.',
    failed:'We came back up with all the tools. The office won’t let anybody out there tonight.',
    abandoned:'The foreman had to tell them. You might have put a call in.'
   }},
  {id:'talla',name:'Talla Saye',role:'Shuttle steward',faction:union,rumors:[['stairs',0],['seats',1]],
   intro:'Do you mind if I count the people in here? I do it everywhere. I even count them in the pictures on the wall.',
   returning:'Same number as last time. I let the little boy in the painting count as a half.',
   knowledge:[['quietLanding',520,0]],
   reportLines:{quietLanding:'I keep the Quiet Reach landing sheet in my bag. Do you want the freight rates as well?'},
   reportReceipts:{quietLanding:'I’ve circled the bays that let you unload straight onto the train.'}},
  {id:'runa',name:'Runa Shaw',role:'Relay inspector',faction:works,rumors:[['lamp',0],['relay',1]],
   intro:'I need to get the taste of solder out of my mouth. Would you pass the mustard?',
   returning:'I took your seat for a minute. You can see the relay lamps in the back of that spoon.',
   bribes:[union],bribeLines:{[union]:'My old crew still keeps a place for me on the union ferry. I could put your name on the list.'},
   receipts:{[union]:'There. They’ll know you when you call. Give them a minute to find the book.'}},
  {id:'iven',name:'Iven Kett',role:'Freight pilot',faction:freight,rumors:[['letters',0],['copper',1]],misn:[.08,.24],
   intro:'The office wants a receipt for every meal. I’ve just eaten half of mine. It was under the bread.',
   returning:'Kit writes the price on the outside of the bag for me now.',
   missionReplies:{
    active:'The hold’s sealed. All I need is your word and I can move.',
    success:'I was home for breakfast. My youngest thought it was a holiday.',
    failed:'I put the freight back in the shed. The cold stuff will keep till tomorrow.',
    abandoned:'I waited till the last tug went in. Next time tell me you’ve got something else on.'
   }},
  {id:'miri',name:'Miri Oakes',role:'Load planner',faction:freight,rumors:[['bell',0]],
   intro:'Would you hold this end of the string? I need to know if a piano will go through that door.',
   returning:'It went in on its side. Getting it out again is somebody else’s problem.',
   knowledge:[['foundryRates',650,0]],reportLines:{foundryRates:'I’ve got a copy of the Foundry rates. There’s money in bringing a full bin back.'},
   reportReceipts:{foundryRates:'Keep the sheet. I know those numbers better than I know my own address.'}}
 ];
 return {port:'Pueblo Station',key:'regionalBar',people,byId:new Map(people.map(q=>[q.id,q])),density:4,
  weights:[[works,4],[union,3],[freight,3]],publicBroker:true,publicRound:true,liveBar:(...args)=>anchorBarBody(...args),
  shareShift:(a,b)=>!Object.hasOwn(mealShifts,a.id)||!Object.hasOwn(mealShifts,b.id),
  aside:person=>chairAside(person)+reliefCard(person)+bellowsAside(person)+supperAside(person),
  speech:person=>[supperClock(person),supperSpeech(person),reliefReply(person),bellowsLine(person)].filter(Boolean),
  bounds:[0,10,0,6],seats:{counter:[1,3,1,0],lift:[3,1,0,1],window:[7,5,0,-1],piano:[9,3,-1,0],door:[6,1,0,1]},
  seatNames:{counter:'Pie counter',lift:'By the lift',window:'Window stool',piano:'Piano',door:'Kitchen door',call:'On the kitchen phone'},
  reports:{quietLanding:['Colorado','Denver'],foundryRates:['New York','Pittsburgh']},
  lines:{
   cage:'I can hear a tug coming in through the lift cable. A long hum, then a little click when the clamps catch.',
   boots:'A fitter once left his boots in the cage. For three shifts people kept getting in and apologising to them.',
   stairs:'The steps behind the kitchen used to go all the way to berth six. Now they stop at a wall with a handle on it.',
   seats:'There’s a row on the early shuttle that nobody books. The night crew pass those seats down like family silver.',
   lamp:'From here the two lights on the inbound line look like one. Put a finger over the glass and you can see them part.',
   relay:'The last relay before Quiet Reach always calls twice. The inspector who signed it off had a stutter. He loved that relay.',
   letters:'I once brought a whole sack of mail through from Hearth for one man. He’d won a competition and forgotten to collect the prize.',
   copper:'The copper comes back wound round a wooden drum. We send the drums home full of kitchen chairs.',
   bell:'They wired the old departure bell into the kitchen. The first time the soup came up, half the room went out to the docks.'
  }};
})();

// Minutes past 18:00 station time, including each person's walk to the kitchen.
// Minutes from 18:00. Both the paper slips and Kit's answers use this rota.
const mealShifts={
 eben:{start:0,end:90,inbound:15,outbound:0},
 talla:{start:5,end:50,inbound:5,outbound:5}
},mealLength=20;
function supperWindow({start,end,inbound,outbound}){return [start+inbound,end-outbound]}
const mealSlots=[0,20,35];
function supperTime(n){return (18+Math.floor(n/60))+':'+String(n%60).padStart(2,'0')}
function supperStage(s){
 if(!s)return 'offer';
 if(s.returned)return s.table==='private'?'quietEnd':'bandEnd';
 if(s.table)return s.table;
 if(s.time!=null)return 'booked';
 if(s.eben&&s.talla)return s.miss||'both';
 return s.eben||s.talla?'half':'start';
}
function advanceSupper(arrival){
 const s=p.verdantSupper;
 if(!s?.table||s.returned||!(arrival>s.arrival))return;
 s.returned=true;
 log('Two places · Supper is over. Ask Kit and the two guests how it went.');
}
function supperSpeech(person){
 const s=p.verdantSupper,id=person.id;
 if(id==='kit')return supperLines.kit[supperStage(s)];
 if(!quietCanTalk(person)||!Object.hasOwn(mealShifts,id))return;
 if(s?.returned)return supperLines[id][s.table];
 if(s?.[id]&&!s.table)return supperLines[id].ask;
}
function supperVisit(person){
 const s=p.verdantSupper;
 if(s?.returned&&supperSpeech(person))(s.heard??={})[person.id]=true;
}
function supperClock(person){
 return person.id==='kit'&&p.fennClaim?.inquiry&&!p.verdantSupper?supperLines.kit.clock:null;
}
function supperBook(s,reveal=false){
 const row=id=>{
  const person=verdantRoom.byId.get(id),shift=mealShifts[id];
  const walk=shift.inbound+' min '+(id==='eben'?'to come up and wash':'each way');
  const [a,b]=reveal?supperWindow(shift):[shift.start,shift.end];
  const times=supperTime(a)+' – '+supperTime(b);
  return '<div><span>'+person.name+'</span><b>'+(s[id]?times:'Ask about break')+'</b>'+
   (s[id]&&!reveal?'<small>'+walk+'</small>':'')+'</div>';
 };
 return '<div class="supper-ticket"><b>VERDANT REACH · STATION TIME</b>'+row('eben')+row('talla')+
  '<div>Kitchen · '+mealLength+' min'+(s.time!=null?'<b>'+supperTime(s.time)+' – '+supperTime(s.time+mealLength)+'</b>':'')+'</div></div>';
}
function supperNote(s){
 if(s.returned)return s.table==='private'?'They fixed the kitchen door together.':'They danced out into the passage.';
 if(s.table)return 'Kit booked '+(s.table==='private'?'the quiet table':'two places by the band')+' for '+supperTime(s.time)+'. Ask about supper next time I land at Verdant Reach.';
 if(s.time!=null)return 'Kit wants to know where to set the table.';
 if(s.eben&&s.talla)return 'Take the two slips to Kit. Allow for the walk from each shift.';
 return 'Find Eben and Talla in the Verdant Reach bar. Kit can reach either of them on the kitchen phone.';
}
function supperLog(){
 const s=p.verdantSupper;
 if(!s)return '';
 return '<details class="section"><summary>Two places · Verdant Reach</summary><p>'+supperNote(s)+'</p>'+
  supperBook(s,!!s.table)+(s.returned?['kit','eben','talla'].filter(id=>s.heard?.[id]).map(id=>
   '<p>'+verdantRoom.byId.get(id).name+' · '+esc(id==='kit'?supperLines.kit[supperStage(s)]:supperLines[id][s.table])+'</p>').join(''):'')+'</details>';
}
function supperChoices(person){
 const s=p.verdantSupper,id=person.id,choices=[];
 if(!quietCanTalk(person))return choices;
 if(id==='kit'){
  if(!s)choices.push(['start','Can I help them meet?']);
  else if(!s.eben||!s.talla||s.returned){
   for(const guest of Object.keys(mealShifts)){
    if(s.returned?s.heard?.[guest]:s[guest])continue;
    const q=verdantRoom.byId.get(guest),here=quietOccupants().some(r=>r.id===guest);
    choices.push(['ask-'+guest,(here?'Go over to ':'Phone ')+q.name]);
   }
  }else if(s.time==null){
   for(const n of mealSlots)choices.push(['slot-'+n,supperTime(n)]);
  }else if(!s.table)choices.push(['private','The quiet table'],['music','Out by the band']);
 }else if(s&&Object.hasOwn(mealShifts,id)){
  if(!s[id])choices.push(['shift','When can you get away?']);
  else choices.push(['counter','Back to Kit']);
 }
 return choices;
}
function supperAside(person){
 const s=p.verdantSupper,line=supperSpeech(person),choices=supperChoices(person);
 if(!line&&!choices.length)return '';
 const slips=s&&!s.returned&&person.id==='kit'?supperBook(s,s.time!=null):'';
 const clock=supperClock(person);
 return '<section class="quiet-offer supper"><h3>Two places</h3>'+(clock?'<p>'+esc(clock)+'</p>':'')+(line?'<p>'+esc(line)+'</p>':'')+slips+
  choices.map(([key,label])=>button(label,'supper:'+key,'act')).join('')+'</section>';
}
function supperAction(key){
 if(mode!=='station'||lastPortTab!=='bar'||residentRoom()!==verdantRoom)return;
 const v=residentVisit(),id=v?.selected,person=verdantRoom.byId.get(id);
 if(!person||!v.regulars||!quietOccupants().some(q=>q.id===id)||!supperChoices(person).some(([k])=>k===key))return;
 if(key==='counter'||key.startsWith('ask-')){
  const guest=key==='counter'?'kit':key.slice(4);
  delete v.paged;
  if(!quietOccupants().some(q=>q.id===guest))v.paged={id:guest,seat:'call'};
  quietBarAction('talkresident',guest);
  if(key==='counter')ui.querySelector?.('.supper')?.scrollIntoView?.({block:'start'});
  return;
 }
 const s=p.verdantSupper??={};
 if(key==='shift')s[id]=true;
 if(key.startsWith('slot-')){
  const time=Number(key.slice(5)),ranges=Object.values(mealShifts).map(supperWindow);
  if(ranges.some(([a])=>time<a))s.miss='early';
  else if(ranges.some(([,b])=>time+mealLength>b))s.miss='late';
  else{delete s.miss;s.time=time}
 }
 if(key==='private'||key==='music'){
  s.table=key;s.arrival=p.regionalBarArrivals[p.port];
 }
 if(key==='start'||s.table||key==='shift'&&s.eben&&s.talla)log('Two places · '+supperNote(s));
 save();stationPage('bar');
 ui.querySelector?.('.supper')?.scrollIntoView?.({block:'nearest'});
 AudioDeck.playConversation(person.name,[supperSpeech(person)]);
}
