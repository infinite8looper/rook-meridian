'use strict';

// Silver Harbor. A vibration pickup in each cradle feeds a test channel.
// The ship can hear a hull through that channel even with the locks shut.
const yardBellLines={
 offer:'My daughter used to fall asleep to the sound of the yard. They cut the line to the houses on Tuesday. She’s been up every night since.',
 fox:'You brought my shirt back. She spent the whole ride home finishing that fox on the ticket.',
 parcel:'The tender pilot said you paid the fare for my shirt.',
 start:'I’ve got a little music box with three empty pins. Can you bring me the three notes from the night shift?',
 out:'The clocks on the cradles keep running when the power goes off. Take the time off the clock.',
 ready:'Have a go. She always liked the part where the late crew answers.',
 wrong:'That got the baby upstairs going. Let’s try it in the order the crews went home.',
 right:'There. She used to hum that last one with her cheek against the pipe.',
 home:'I left the box on her pillow. This morning she was still holding it.',
 wire:'We put it on the house line. I came home to find every kid on the stairs, waiting for the last note.'
};
const yardBellRoom=(()=>{
 const navy='Liberty Navy',union='Independent',carrier='Gateway Shipping';
 const people=[
  {id:'arlen',name:'Evan Arlen',role:'Cradle welder',faction:union,rumors:[],
   intro:'I put my cup down on this table in the spring. Somebody’s welded it there.',
   returning:'You can still drink out of it. Here, borrow my straw.'},
  {id:'kit',name:'Kit Linn',role:'Yard rigger',faction:navy,rumors:[['yardLift',0]],
   intro:'I can get from here to the laundry on one cup of tea if the pilot takes the bend right.',
   returning:'Still got half a cup left.',
   refusal:['Leave your pass at the desk.','The officer wants to see you first.'],
   bribes:[navy],bribeLines:{[navy]:'The watch officer’s upstairs. I can take your papers up with his tea.'},
   receipts:{[navy]:'He put your name back on the list in pencil.'}},
  {id:'fern',name:'Fern Dey',role:'Launch clerk',faction:carrier,rumors:[['yardTide',0]],
   intro:'I used to send people across the ice for a living. Now I have to ride along once a week.',
   returning:'I took the window seat this time.',
   refusal:['I remember what happened to the last load.','Talk to my supervisor.'],
   knowledge:[['yardTideBook',380,0]],
   reportLines:{yardTideBook:'Want the landing prices across the ice? I brought the carbon home in my shoe.'},
   reportReceipts:{yardTideBook:'The smudge is a seven. Sorry about that.'}},
  {id:'bren',name:'Bren Yeo',role:'Sounding technician',faction:union,rumors:[['yardTone',0]],
   intro:'Would you turn that spoon over for me? Every time the lift comes up, it rattles.',
   returning:'I put a bit of felt under the saucer.'}
 ];
 return {port:'Juneau Shipyard',key:'regionalBar',people,byId:new Map(people.map(q=>[q.id,q])),
  density:3,weights:[[navy,2],[union,3],[carrier,2]],
  lines:{yardLift:'On the medical boat I rode up front. It was the only seat where I couldn’t see the hole in the floor.',
   yardTide:'The tide reader at Cedar Harbor can tell you where to turn for the yard. I was her first passenger.',
   yardTone:'The sound comes up the test wire. Pull the plug and you can watch them knock all night in perfect silence.'},
  seats:{counter:[2,4,1,0],lift:[6,3,-1,0],bench:[8,2,-1,0]},
  seatNames:{counter:'Welders’ table',lift:'Freight lift',bench:'Sounding bench'},
  bounds:[0,10,0,6],reports:{yardTideBook:['Alaska','Alaska I']},
  publicBroker:true,publicRound:true,publicRumor:true,liveBar:anchorBarBody,aside:yardBellAside,speech:yardBellSpeech};
})();

function yardBellStage(){
 const s=p.yardBells;
 return !s?'start':s.ending||(!s.samples.every(Boolean)?'out':s.tuned?'right':s.missed?'wrong':'ready');
}
function yardBellSpeech(person){
 if(person.id!=='arlen')return [];
 const stage=yardBellStage(),lines=yardBellLines;
 if(yardBellJustSet())return [];
 if(stage!=='start')return [lines[stage]];
 const shirt=laundryStage();
 return [shirt==='ears'?lines.fox:['tender','receipt'].includes(shirt)?lines.parcel:lines.offer,lines.start];
}
function yardBellAside(person){
 if(person.id==='arlen'&&yardBellJustSet())return '<section class="quiet-offer yard-bells"><h3>When the crews go home</h3><p>'+
  (p.yardBells.ending==='wire'?'Arlen snakes a coil of wire under his coat. “I’ll need somebody upstairs to tell me when they can hear it.”':
   'Arlen winds the box, then stops the cylinder with his thumb. “I’ll wait till she’s tucked in.”')+
   '</p>'+yardBellBox()+'</section>';
 const lines=yardBellSpeech(person);
 if(!lines.length)return '';
 return '<section class="quiet-offer yard-bells"><h3>When the crews go home</h3>'+
  lines.map(line=>'<p>“'+esc(line)+'”</p>').join('')+yardBellBox()+'</section>';
}
function yardBellJustSet(){
 return p.yardBells?.ending&&p.yardBells.arrival===p.regionalBarArrivals?.[yardBellRoom.port];
}

// The order of the three lifts on the foreman's sheet differs from the
// clocks on the beams. Keep both orders on the pilot across ship trades.
const yardBellTimes=['21:15','22:40','23:55'],yardBellKeys=[55,60,64];
function newYardBells(){
 const roll=seeded('knocks/'+p.hullRegistry);
 const berths=[1,3,5].map(n=>n+Math.floor(roll()*2));
 const order=[[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]][Math.floor(roll()*5)];
 return {berths,order,samples:[false,false,false],pins:[]};
}
function yardBellNote(){
 const s=p.yardBells;if(!s)return '';
 if(yardBellJustSet())return 'Arlen saved a copy of the tune. Ask him how it went on the next visit to Silver Harbor Shipyard.';
 if(s.ending==='home')return 'Arlen’s daughter kept the music box. I can hear the tune again at his table.';
 if(s.ending==='wire')return 'The three notes play on the house line. Arlen saved me a copy at his table.';
 const missing=s.berths.filter((n,i)=>!s.samples[i]);
 return missing.length?'Silver Harbor Shipyard · Scan assembly '+(missing.length===1?'berth ':'berths ')+missing.join(', ')+
  ' in Frostline. Select objective (N), Go To (F2), then Scan (O). Stay within 380 m for three seconds. Return to Evan Arlen at the bar.':
  'Take the recordings to Evan Arlen at the Silver Harbor Shipyard bar. Set the pins from earliest to latest by the clocks on the beams.';
}
function yardBellLog(){
 return p.yardBells?'<article class="card"><h3>When the crews go home</h3><p>'+esc(yardBellNote())+'</p>'+yardBellSlips()+
  (p.yardBells.tuned?button('Play my copy','yardbell:copy','act'):'')+'</article>':'';
}
function yardBellRecord(e){
 if(e?.veilPart!=='Prison yard cradle'||!p.yardBells)return null;
 const s=p.yardBells,i=s.berths.indexOf(e.yardCradle);
 if(!s.samples[i])return null;
 return {slot:i,time:yardBellTimes[s.order.indexOf(i)]};
}
function yardBellOpen(){
 return p.system==='Alaska'&&(p.slot==='free'||p.slot==='classic'&&p.chapter>=13)&&chartedPrison();
}
function yardBellTarget(){
 const s=p.yardBells;
 if(!s||s.ending||!yardBellOpen()||p.mission||routeEnd||flight.localCourse)return null;
 const i=s.samples.indexOf(false);
 return i<0?laneRoutePort(laundryYard):world.find(e=>!e.dead&&e.yardCradle===s.berths[i]);
}
function yardBellOrders(){
 const e=yardBellTarget();
 if(!e)return null;
 if(flight.yardPickup)return ['Recording berth '+flight.yardPickup.berth+' · '+Math.floor(flight.yardPickup.time/3*100)+'%',
  'Stay within 380 m and keep the berth selected'];
 return e.yardCradle?['Record assembly berth '+e.yardCradle+' · '+p.yardBells.samples.filter(Boolean).length+'/3',
  'Select objective (N) · Go To (F2) · Scan (O) within 380 m']:
  ['Take the notes to Evan Arlen','Select objective (N) · Dock (F3) · Shipyard bar'];
}
function yardBellSlot(e){
 if(!e?.yardCradle||!p.yardBells||p.yardBells.ending||!yardBellOpen())return -1;
 return p.yardBells.berths.indexOf(e.yardCradle);
}
function scanYardBell(e){
 const i=yardBellSlot(e);
 if(i<0)return false;
 if(mode!=='flight'||warp||transit||flight.sequence)return true;
 if(dist(e.pos,flight.pos)>380){notify('Approach within 380 m to record the beam');return true}
 const s=p.yardBells;
 if(s.samples[i])sound('yard-bell',{notes:[yardBellKeys[i]]});
 else if(flight.yardPickup?.id!==e.id){
  flight.yardPickup={id:e.id,berth:e.yardCradle,time:0};
  notify('Recording · Hold this contact within 380 m for three seconds');
 }
 return true;
}
function updateYardPickup(dt){
 const r=flight.yardPickup,e=target(),i=yardBellSlot(e);
 if(i<0||r.id!==e.id||dist(e.pos,flight.pos)>380||mode!=='flight'||warp||transit||flight.sequence){
  delete flight.yardPickup;notify('Recording interrupted · select the berth and scan again');return;
 }
 r.time+=dt;if(r.time<3)return;
 delete flight.yardPickup;
 const s=p.yardBells,time=yardBellTimes[s.order.indexOf(i)];
 s.samples[i]=true;
 const next=s.samples.indexOf(false);
 const message='Berth '+e.yardCradle+' · '+time+' · '+(next<0?'Return to Arlen at the shipyard bar':'Next berth '+s.berths[next]+' · N to select');
 observeContact(e,'Sounding pickup');
 log(message);save();notify(message);sound('yard-bell',{notes:[yardBellKeys[i]]});
}
function yardBellScope(g,e,accent){
 const i=yardBellSlot(e),s=p.yardBells;
 if(i<0||flight.sequence)return false;
 const progress=flight.yardPickup?.id===e.id?flight.yardPickup.time/3:0,done=s.samples[i];
 const d=Math.round(dist(flight.pos,e.pos)),color=done?'#f9bd69':accent;
 deckText(g,'BEAM '+e.yardCradle+' / '+(done?yardBellTimes[s.order.indexOf(i)]:d+' M'),106,36,12,color);
 g.beginPath();
 for(let x=0;x<148;x++){
  const t=x/148,live=done||progress>t;
  const phase=t*18*(1+i*.28)-simTime*(done?0:7);
  const y=59+(live?14*Math.exp(-t)*Math.sin(phase)+3*Math.sin(phase*2.71):0);
  if(x)g.lineTo(x+106,y);else g.moveTo(106,y);
 }
 g.strokeStyle=color;g.lineWidth=1.5;g.stroke();
 deckText(g,done?'ON FILE · O TO REPLAY':progress?'RECORDING '+Math.floor(progress*100)+'%':d>380?'F2 · APPROACH 380 M':'O · RECORD FOR 3 S',106,91,10,color);
 return true;
}
function yardBellLamps(e,r,rot){
 // The inspection lights walk along both rails once per sample.
 const bay=flight.yardPickup.time*8/3;
 for(let i=0;i<=8;i++){
  const level=1-Math.abs(i-bay);
  if(level<=0)continue;
  for(const side of [-1,1]){
   const pos=mountToWorld([side*61,35.5,-152+i*38],e.pos,rot,e.scale);
   r.glow(pos,i%2?'#ffaf51':'#72ebff',level*13);
  }
 }
}
function yardBellSlips(){
 const s=p.yardBells;
 return '<div class="bell-slips">'+s.berths.map((n,i)=>'<span>Berth '+n+'<b>'+
  (s.samples[i]?yardBellTimes[s.order.indexOf(i)]:'—')+'</b></span>').join('')+'</div>';
}
function yardBellBox(){
 const s=p.yardBells,stage=yardBellStage();
 if(!s)return '<p>Launch and scan three assembly berths, then bring their recordings back to this table. You can take other work along the way.</p>'+
  button('Take the empty box','yardbell:start','act primary');
 if(stage==='out')return yardBellSlips()+'<p>'+esc(yardBellNote())+'</p>';
 const etched=s.pins.map(i=>s.berths[i]);
 const pins='<div class="bell-cylinder" role="img" aria-label="Pins in order, '+esc(etched.join(', ')||'none set')+'">'+
  [0,1,2].map(i=>'<b'+(i<etched.length?' class="set"':'')+'>'+(etched[i]??'·')+'</b>').join('')+'</div>';
 const play=button('Play the box','yardbell:play','act');
 if(s.ending)return pins+'<p>'+esc(yardBellNote())+'</p>'+play;
 if(s.tuned)return pins+'<p>Arlen has enough wire to run the tune into every flat on the landing. Or he can take the box home for his little girl.</p>'+
  '<div class="actions">'+button('Leave it by her pillow','yardbell:home','act primary')+button('Connect the house line','yardbell:wire','act')+play+'</div>';
 return '<p>Set the pins in clock order, earliest first. Each pin plays its own beam. Test all three together.</p>'+
  yardBellSlips()+pins+'<div class="actions">'+s.berths.map((n,i)=>s.pins.includes(i)?'':
   button('Pin '+n,'yardbell:pin'+i,'act')).join('')+
  (s.pins.length?button('Lift last pin','yardbell:lift','act'):'')+
  (s.pins.length===3?button('Test the tune','yardbell:test','act primary'):'')+'</div>';
}
function yardBellAction(key){
 if(key==='copy'&&page==='log'&&p.yardBells?.tuned){
  sound('yard-bell',{notes:p.yardBells.pins.map(i=>yardBellKeys[i])});return;
 }
 if(key==='beam'&&page==='notebook'){
  const record=yardBellRecord(p.notebook?.[notebookChoice]);
  if(record)sound('yard-bell',{notes:[yardBellKeys[record.slot]]});
  return;
 }
 if(mode!=='station'||lastPortTab!=='bar'||!yardBellOpen()||residentRoom()!==yardBellRoom||residentVisit()?.selected!=='arlen')return;
 const s=p.yardBells;
 if(!s){
  if(key!=='start')return;
  p.yardBells=newYardBells();
  log('When the crews go home · '+yardBellNote());
 }else if(s.tuned){
  if(key==='play'){sound('yard-bell',{notes:s.pins.map(i=>yardBellKeys[i])});return}
  if(s.ending||!['home','wire'].includes(key))return;
  s.ending=key;s.arrival=p.regionalBarArrivals[p.port];log('When the crews go home · '+yardBellNote());
 }else{
  if(!s.samples.every(Boolean))return;
  if(/^pin[012]$/.test(key)){
   const i=Number(key.slice(-1));if(s.pins.includes(i))return;
   s.pins.push(i);sound('yard-bell',{notes:[yardBellKeys[i]]});
  }else if(key==='lift'&&s.pins.length){s.pins.pop();s.missed=false}
  else if(key==='test'&&s.pins.length===3){
   s.tuned=s.pins.every((n,i)=>n===s.order[i]);s.missed=!s.tuned;
   sound('yard-bell',{notes:s.pins.map(i=>yardBellKeys[i])});
  }else return;
 }
 save();stationPage('bar');
 if(key==='lift'||key.startsWith('pin')||key==='test'){
  ui.querySelector('.yard-bells .actions')?.scrollIntoView({block:'nearest',behavior:'instant'});
 }
 if(['start','test'].includes(key))AudioDeck.playConversation('Evan Arlen',[yardBellLines[yardBellStage()]]);
}
