'use strict';

// Each room belongs to a real stop on the packet route. The office is a
// public service, so neither clerk has to win a seat in the shift lottery.
const riftRooms=letterOffices.map(({port},i)=>{
 const guild=letterOffices[0].owner,legion=letterOffices[1].owner;
 const people=i?[
  {id:'edda',name:'Edda Wen',role:'Mess cook',faction:legion,
   intro:'Mind the kettle. That handle gets hot enough to take your prints off. You’ll have to sign for supper with your other hand.',
   returning:'Been keeping a bowl warm. You can take your gloves off in here.',
   rumors:[['messcup',0],['washday',0]]},
  {id:'fen',name:'Fen Sorel',role:'Shelter steward',faction:legion,
   intro:'Those curtains are lead cloth. You can borrow my bunk when the siren goes. I’ll be up here counting heads.',
   returning:'Left a coat on the peg for you. There’s a new filter in the pocket.',
   rumors:[['roomcount',0]],misn:[18,32],
   missionReplies:{active:'I’ll save you a place until you get back.',success:'That was the last flight on my board. Tonight I get to sleep in my own bed.',failure:'I counted twice. I know who’s missing.'}},
  {id:'pike',name:'Lio Pike',role:'Drawer fitter',faction:guild,
   intro:'See how those drawers are all different colours? We moved them here one at a time, in a lift the size of a coffin.',
   returning:'Got the squeak out of number six. Pity. It was the only one I could find in the dark.',
   rumors:[['drawer',0]],knowledge:[['slateDesk',680,0]],
   reportLines:{slateDesk:'I have the last buying sheet from Slate Gate. You can check their prices before you put a load together.'}},
  {id:'ove',name:'Ove Miro',role:'Relief pilot',faction:guild,
   intro:'I fly the seats nobody wants. Get a good look out that window. Sometimes that’s the whole of my shore leave.',
   returning:'I’ve got eleven minutes. Sit.',
   rumors:[['rove',0]],bribes:[legion],bribeLines:{[legion]:'Fen owes me seven nights of sleep. I can ask for your name on the relief list instead.'},
   receipts:{[legion]:'You’re on the sheet. Hope they give you a better chair than mine.'}},
  {id:'sula',name:'Sula Beck',role:'Dispatch rider',faction:legion,
   intro:'I get paid by the trip. My brother gets paid by the hour. Guess which of us wants to hear the long version.',
   returning:'Got a minute until the next bag goes up.',
   rumors:[['cuff',0]],misn:[18,34],
   missionReplies:{success:'He timed you. Says I owe him a week of breakfasts.',failure:'I’ll take the long way around on my next run.'}}
 ]:[
  {id:'joss',name:'Joss Wen',role:'Night cook',faction:guild,
   intro:'Do you take sugar? Now think carefully. If you say yes I’ve got to go up two decks and ask my mother for the tin.',
   returning:'Take the end stool. It’s the only one I’ve got level.',
   rumors:[['tin',0],['sac',0]]},
  {id:'rell',name:'Rell Vey',role:'Outbound sorter',faction:'Gateway Shipping',
   intro:'I used to sort by surname. Then a whole family turned up off the same boat. Now I sort by handwriting.',
   returning:'I’d know that signature in my sleep.',
   rumors:[['postmark',0]],knowledge:[['brassDesk',680,0]],
   reportLines:{brassDesk:'A buyer at Brass sent me their current sheet. You can have a copy, with the approach sector marked.'}},
  {id:'ira',name:'Ira Stem',role:'Rock surveyor',faction:guild,
   intro:'Don’t lean on my bag. I’ve got an egg in there. First proper egg I’ve seen in three trips.',
   returning:'Another breakfast shift together. You ever see the day crew?',
   rumors:[['egg',0]],misn:[16,26],
   missionReplies:{active:'Your flight’s on my board. Give me a call when you’re clear.',success:'We got a whole survey crew out behind you. Come and meet them next shift.',failure:'The crew came back down the lift. I hate that sound.'}},
  {id:'kye',name:'Kye Noll',role:'Scale keeper',faction:guild,
   intro:'A letter weighs next to nothing. A sack of them will put your back out. I learned that at nineteen.',
   returning:'Still lifting with your knees, I hope.',
   rumors:[['tare',0]],bribes:[legion],bribeLines:{[legion]:'I weigh their freight too. I can get the Ash Legion to countersign a pass for you.'},
   receipts:{[legion]:'They’ve countersigned. Keep clear of trouble and that pass will last you.'}},
  {id:'amba',name:'Amba Venn',role:'Shift marshal',faction:'Bounty Hunters Guild',
   intro:'The last man who sat there tried to serve me a warrant. It was for my father. Same first initial.',
   returning:'I’ve started signing with my middle name.',
   rumors:[['bench',0]],misn:[16,27],
   missionReplies:{success:'I watched you come home through that glass. I was beginning to worry.',failure:'I’ll go tell the families. Let me finish my tea.'}}
 ];
 return {port,key:'regionalBar',people,byId:new Map(people.map(person=>[person.id,person])),
  publicBroker:true,publicRound:true,publicRumor:true,liveBar:anchorBarBody,aside:riftSongCard,
  title:i?'The Red Kettle':'End Stool',plate:i?'art/brass-post.webp':'art/slate-post.webp',
  density:4,weights:i?[[legion,3],[guild,2]]:[[guild,4],['Gateway Shipping',2],['Bounty Hunters Guild',2]],
  seats:{counter:[0,0,1,0],window:[1,0,1,0],booth:[2,0,1,0],rail:[3,0,1,0]},
  seatNames:{counter:i?'Hot plate':'Parcel scale',window:i?'Mail drawers':'Round window',booth:'Back booth',rail:i?'Coat hooks':'Cutlery shelf'},
  reports:i?{slateDesk:['Omega-7',letterOffices[0].port]}:{brassDesk:['Omega-11',letterOffices[1].port]},
  lines:i?{
   messcup:'Dav drinks from a chipped cup. His aunt glued it up for him when he was six. He won’t let me put it through the wash.',
   washday:'When those red curtains come down for cleaning you can see the ships coming before the sorter hears a thing.',
   roomcount:'We built for eighty. Last alarm I counted eighty-one. A baby, three hours old, in a towel from the washroom.',
   drawer:'Every bottom drawer has a false back. We used to keep the keys in there until Dav started handing them out.',
   rove:'You want the same ship on both scans. Catch its name on the way out, then check the hold again before the doors close here.',
   cuff:'My brother writes the departure times inside his cuff. On laundry day the whole shift runs late.'
  }:{
   tin:'Mum keeps her sugar in a blasting cap tin. Twenty years on this rock and nobody’s pinched so much as a spoonful.',
   sac:'Nell turns the empty sacks inside out after every run. Found three marriage proposals in the seams. All to the same man.',
   postmark:'You can take an old pair of matching scans to Nell. She’ll take your word for the crossing if the same boat signed at both ends.',
   egg:'A miner brought hens up on the food lift. They’re living two decks over the kitchen. They know when the lights are due to change.',
   tare:'Nell puts a weight on the pan every time a boat clears the lock. When the bag lands at Brass she takes it off.',
   bench:'My father’s warrant was for taking a bench off the platform. He brought it home so Mum could sit down halfway up the stairs.'
  }};
});
function riftRoomAt(system,port){
 const i=letterOffices.findIndex(stop=>stop.system===system&&stop.port===port);
 return i>=0&&surveyPilotEligible()?riftRooms[i]:null;
}

// A tune the two cooks learned in alternate watches. Either end can
// start it. Carry the missing line back without paying for another run.
const riftVerse=['Leave a spoon in the pot for the last boat in.','Turn the cup on its side when the tide goes out.'];
function riftSongCard(person){
 const i=letterStop(),s=p.box27;
 if(i<0||s?.phase!=='open'||person!==riftRooms[i].people[0])return '';
 const song=s.song;
 let line,buttonLabel;
 if(!song){
  line='“'+riftVerse[i]+'” I’ve been singing that half a song for years. My '+(i?'brother at Slate':'sister at Brass')+' used to sing the other half.';
  buttonLabel='Take the line to '+riftRooms[1-i].people[0].name;
 }else if(song.finished){
  line='“'+riftVerse.join(' ')+'” '+(s.plan==='lamps'?'We sing it when the mail light goes on.':'We tap the time out with the keys.');
 }else if(song.from===i){
  if(song.reply){line='That’s it! And here I’ve been trying to rhyme it with “in.”';buttonLabel='Sing both lines together'}
  else line='Ask '+riftRooms[1-i].people[0].name+' for the other line at '+DisplayNames.text(letterOffices[1-i].port)+'.';
 }else{
  line='“'+riftVerse[i]+'” Our mum sang it on the ferry. Never occurred to us to ask what a tide was.';
  if(!song.reply)buttonLabel='Carry the answer back';
  else line+=' Take it back to '+riftRooms[song.from].people[0].name+'.';
 }
 return '<section class="quiet-offer"><h3>Last boat in</h3><p>'+esc(line)+'</p>'+(buttonLabel?letterButton(buttonLabel,'song'):'')+'</section>';
}
function riftSongLead(song){
 if(!song||song.finished)return '';
 const next=riftRooms[song.reply?song.from:1-song.from];
 return 'Last boat in · Find '+next.people[0].name+' at the bar on '+DisplayNames.text(next.port)+'.';
}
function riftSing(i){
 const s=p.box27,room=riftRooms[i];
 if(!room||s?.phase!=='open'||residentVisit()?.selected!==room.people[0].id)return;
 const song=s.song;
 if(!song)s.song={from:i};
 else if(!song.reply&&song.from!==i)song.reply=true;
 else if(song.reply&&!song.finished&&song.from===i)song.finished=true;
 else return;
 log(s.song.finished?'Last boat in · '+riftVerse.join(' '):riftSongLead(s.song));
 save();stationPage('bar');
}

function riftBarCamera(port,plan,room){
 // The window is above the midpoint of each painting. Level the
 // gallery sightline so outbound ships cross the glass above the sill.
 return portApronCamera(port,{...plan,mirror:false},room===riftRooms[1] ? .055 : .09);
}
// The room and gasket scale as one. The mask removes only the glass.
// The full-size, live 3D scene stays on the flight canvas beneath it.
function openRiftBar(room){
 const frame=document.createElement('div'),brass=room===riftRooms[1];
 frame.className='rift-canteen '+(brass?'red-kettle':'end-stool');
 frame.setAttribute('aria-hidden','true');
 const image=document.createElement('img');image.alt='';
 frame.appendChild(image);backdrop.appendChild(frame);
 const s=p.box27;
 if(s?.phase==='open'){
  const signal=document.createElement('div');
  const waiting=!!s.waiting?.[brass?1:0];
  signal.className='rift-signal '+s.plan+(waiting?' waiting':'');
  signal.innerHTML='<b>27</b><i></i>';
  frame.appendChild(signal);
 }
 const port=world.find(e=>e.name===room.port&&e.kind==='station');
 if(port&&renderer?.canvas?.getContext&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  const plan=portVistaPlan(sys(),port,portVistaRecord(port.name));
  // Use the port side of the lock. The far rail then crosses the
  // right half of the field, where the two windows actually are.
  const camera=riftBarCamera(port,plan,room);
  prepareGalleryTraffic(camera);
  stageDepartureHull(port,renderer);
  dockVista={port,plan,camera,frame,canteen:room,elapsed:0,clock:0};
  renderPortVista();
  image.onload=()=>{
   if(dockVista?.frame!==frame||!frame.isConnected)return;
   frame.classList.add('live');
   backdrop.style.backgroundImage='none';
   $('#space').style.visibility='visible';
  };
 }
 image.src=Art.url(room.plate);
}
