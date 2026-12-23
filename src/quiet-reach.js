'use strict';

// The station kitchen and the bar under the Quiet Reach platforms share
// an instrument. The loan survives a change of seats, jobs and ships.
const bellowsRoom=(()=>{
 const line='Universal Shipping',watch='Liberty Police, Inc.',guild='Bounty Hunters Guild';
 const relay='Ageira Technologies',excursions='Orbital Spa and Cruise';
 const people=[
  {id:'nessa',name:'Nessa Brel',role:'Platform bartender',faction:line,rumors:[['platformSteam',0]],
   intro:'If you want tea, wait for the express. I run the kettle off the steam line under platform three.',
   returning:'The driver gave us an extra minute this morning. Enough for a second pot.',
   bribes:[line],bribeLines:{[line]:'Our union secretary learnt her scales on that box. I can ask her for a seat at the next meeting.'},
   receipts:{[line]:'She’s put you down as my guest. You’ll have to help stack chairs afterwards.'}},
  {id:'leda',name:'Leda Vale',role:'Sleeping car attendant',faction:excursions,rumors:[['platformBerth',0],['platformBlinds',1]],
   intro:'I used to wake the whole car trying to get the corner of a sheet over a mattress. Watch. One hand.',
   returning:'I kept your window seat. Someone’s put a little vase of peas on the sill.',
   knowledge:[['platformRates',480,0]],reportLines:{platformRates:'I’ve got a spare landing circular for Verdant Reach. There’s a freight sheet folded inside.'},
   reportReceipts:{platformRates:'The ink runs if it gets wet. I’ve slipped it into a menu cover for you.'}},
  {id:'basil',name:'Basil Lent',role:'Signal fitter',faction:relay,rumors:[['platformBrush',0],['platformWire',1]],
   intro:'Leave that bit of toast. I’m using the crumbs to find the draught under the door.',
   returning:'I found the draught. It comes through the keyhole when the cars pull out.',
   bribes:[relay],bribeLines:{[relay]:'I train the new signal crews. Want an introduction to the yard superintendent?'},
   receipts:{[relay]:'You’ll find her name beside yours on the next shift sheet.'}},
  {id:'dora',name:'Dora Hest',role:'Transit officer',faction:watch,rumors:[['platformHats',0]],misn:[.0821,.205129],
   intro:'My old dog still goes round the luggage racks every morning. He retired three years ago.',
   returning:'He found a whole roast chicken yesterday. We’re discussing his pension.',
   missionReplies:{
    active:'I’m holding the mail car for your call. How much longer do you reckon?',
    success:'I let the car go. My son was driving it. That’s why I stayed on past the change of shift.',
    failed:'We’ll keep the post here overnight. Can you give me a hand with the bags?',
    abandoned:'The drivers heard before I did. Tell me first next time.'
   }},
  {id:'pell',name:'Pell Dain',role:'Warrant clerk',faction:guild,rumors:[['platformClock',0]],misn:[.0821,.205129],
   intro:'We used to take statements in here. Half the witnesses gave us their breakfast orders too.',
   returning:'I still remember how some of them took their eggs.',
   missionReplies:{
    active:'The office wants a time for your return. I left that box blank.',
    success:'See the girl in the ticket booth? She gave us the lead. I made sure she got paid.',
    failed:'I’ve put a fresh sheet in the machine. Take your time telling me what happened.',
    abandoned:'I tore up the carbon. The top copy had already gone upstairs.'
   }},
  {id:'ora',name:'Ora Linn',role:'Shuttle driver',faction:line,rumors:[['platformRow',0],['platformCount',1]],
   intro:'These little holes in the cuff are where the ticket punch caught me. Talla used to darn them on the way down.',
   returning:'I cut the cuffs off in the end. Now I catch my watch strap.'}
 ];
 return {port:'Denver',key:'regionalBar',people,byId:new Map(people.map(q=>[q.id,q])),density:4,
  weights:[[watch,38],[guild,14],[line,24],[relay,16],[excursions,18]],publicBroker:true,publicRound:true,
  liveBar:(...args)=>anchorBarBody(...args),aside:person=>platformResult(person)+reliefCard(person)+bellowsAside(person),
  speech:person=>[platformReply(person),reliefReply(person),bellowsLine(person)].filter(Boolean),
  reports:{platformRates:['Colorado','Pueblo Station']},bounds:[0,10,0,6],
  seats:{counter:[1,3,1,0],clock:[4,5,0,-1],rack:[8,5,0,-1],window:[8,1,-1,0],step:[4,1,0,1]},
  seatNames:{counter:'Tea urn',clock:'Under the clock',rack:'Luggage rack',window:'Platform window',step:'Stage steps'},
  lines:{
   platformSteam:'The drivers used to whistle for a cup. Then one did it in the tunnel and the whole line stopped for an hour.',
   platformBerth:'There’s one bunk on the upper deck with a little hollow in the wall. A cellist paid the carpenter to make it.',
   platformBlinds:'We shut the blinds on the descent. Last year a boy counted all the towns on the night side and kept everybody up.',
   platformBrush:'The brushes on the uphill line wear down on one side. We turn them round and put them on the downhill line.',
   platformWire:'The lift operator up at Verdant Reach can hear a loose wire through his boots. I wish I could get him down here.',
   platformHats:'There’s a shelf at lost property with a hat from every company on the line. They take it to the schools on career day.',
   platformClock:'The station master left his clock five minutes fast for thirty years. He retired on a Tuesday and missed his train on Wednesday.',
   platformRow:'The night crew get the back row on the early shuttle. I’ve seen three generations of the same family asleep in that row.',
   platformCount:'Talla counts everyone twice when she brings a school party up. Once on the ramp, once when the windows fill up with noses.'
  }};
})();

// A local lead belongs to one unsigned warrant. A later shift must never
// inherit another passenger's check, even when the same clerk offers it.
const platformLines={
 ora:{
  check:'They say the pilot took the mail pouch. I saw the guard sign it back in before we left. My half has the car number and the weight. The guard’s copy will have the time.',
  filed:'Keep the carbon. They’ve got me down to give evidence on the early shift. I’ll need to find someone to take my car.',
  after:'The court sent the stub back. Look at the fold in it. I carried it in my shoe for two whole shifts.'
 },
 dora:{
  filed:'My son’s going back through the mail car tonight. If he finds that bag, I’ll have him bring it straight to the hearing.',
  after:'They dropped the charge. My boy found the pouch behind the guard’s seat. He brought it into court with the seal still on.'
 },
 pell:{
  filed:'I’ve put the guard down as a witness. He’ll have to explain that signature to the bench in the morning.',
  after:'I went with the pilot to the hearing. I’ve never seen a case end so quickly. We still had half an hour on the parking meter.'
 }
};
function platformWarrant(job){
 return job?.barPatron?.base==='Denver'&&['dora','pell'].includes(job.barPatron.id)&&
  job.terminalType==='return'&&job.steps[0].variant===0;
}
function platformReply(person){
 const r=p.platformHearing;
 if(!r||!quietCanTalk(person)||person.id!=='ora'&&person.id!==r.issuer)return;
 return platformLines[person.id][r.closed?'after':'filed'];
}
function platformArrival(arrival){
 const r=p.platformHearing;
 if(!r?.away||r.closed||arrival<=r.arrival)return;
 r.closed=true;r.verdictArrival=arrival;
 log('The return half · '+r.pilot+' cleared of theft. '+bellowsRoom.byId.get(r.issuer).name+' is waiting under the platforms.');
}
function platformGuest(){
 if(p.mission?.terminalClosing&&!p.mission.terminalClosing.reason&&p.mission.arrest?.mailAgreed)return p.mission.def.barPatron.id;
 const r=p.platformHearing;
 if(r&&p.regionalBarArrivals.Denver===(r.verdictArrival||r.arrival))return r.issuer;
}
function platformResult(person){
 const line=platformReply(person);
 return line?'<section class="quiet-offer"><h3>'+esc(p.platformHearing.pilot)+' · The return half</h3><p>'+esc(line)+'</p></section>':'';
}
function platformReceipt(job){
 const seed=hash(job.key+'/platform');
 return {car:1+seed%8,weight:11+(seed>>>5)%18,minute:(seed>>>11)%47,slot:(seed>>>19)%3};
}
// Older pilots kept the verdict without a ship position. Let a new
// posting supply a real ship once that hearing has finished.
function platformCaseReserved(){
 const r=p.platformHearing;
 return !!r&&(!r.closed||!!r.hull);
}
function platformEvidence(job){
 if(platformCaseReserved()||!platformWarrant(job))return '';
 const slip=job.platformSlip;
 if(!slip&&!quietCanTalk(bellowsRoom.byId.get('ora')))return '<p>Ora drove the last shuttle. She won’t discuss the pouch until you’re neutral with Universal Shipping.</p>';
 if(!slip)return '<p>Ora Linn drove the last shuttle. Ask about the missing mail pouch before accepting. Signing starts the flight.</p>'+
  button('Ask Ora about the pouch','mailcheck:ask','act');
 return '<div class="supper-ticket"><b>ORA LINN · CAR '+slip.car+' · '+slip.weight+' KG</b><p>'+esc(platformLines.ora.check)+'</p></div>'+
  '<p>Scan the departure buoy. Open Pilot log to match Ora’s stub before you hail the pilot.</p>';
}
function platformReports(slip){
 return [0,1,2].map(i=>{
  const offset=(i+3-slip.slot)%3;
  return {car:offset===1?slip.car%8+1:slip.car,weight:slip.weight+(offset===2?3:0),
   time:'06:'+String(slip.minute+i*5).padStart(2,'0')};
 });
}
function platformLog(){
 const job=p.mission?.def,slip=job?.platformSlip,s=p.mission?.arrest;
 if(!slip||!platformWarrant(job)||!s||p.mission.terminalClosing){
  const r=p.platformHearing;
  if(!r)return '';
  return '<article class="card"><span class="eyebrow">Quiet Reach · Court register · '+esc(r.seal)+'</span><h3>'+esc(r.pilot)+'</h3><p>Car '+r.car+' · '+r.weight+' kg · Received '+r.time+'<br>'+
   (r.closed?'Theft charge dismissed.':r.away?'The hearing is underway. Return to Quiet Reach for the verdict.':'Receipt filed. Visit another port and come back for the verdict.')+' Ask '+bellowsRoom.byId.get(r.issuer).name+' or Ora Linn under the platforms.</p>'+reliefLog(r)+'</article>';
 }
 const heading='<article class="section"><h3>The return half · '+esc(job.steps[0].pilot)+'</h3>';
 if(s.phase==='lead')return heading+'<p>Scan the departure log buoy to find the guard’s receipt for Ora’s mail pouch.</p></article>';
 if(s.mailAgreed&&s.phase==='pod')return heading+'<p>Tractor the live capsule before its oxygen runs out. '+Math.ceil(s.pod.oxygen)+' seconds remaining.</p></article>';
 if(s.mailAgreed&&s.phase==='aboard')return heading+'<p>Deliver the passenger and the matching receipt to Quiet Reach.</p></article>';
 if(!['travel','contact'].includes(s.phase)||s.offered)return '';
 if(s.mailDeclined)return heading+'<p>That receipt belonged to another bag. The pilot has gone off the channel. The original warrant still stands.</p></article>';
 return heading+'<p>Ora kept the stub for car '+slip.car+', '+slip.weight+' kg. Match both entries to prove the guard signed for the pouch. Hailing sends your selection once.</p>'+
  '<div class="actions">'+platformReports(slip).map((q,i)=>button(q.time+' · Car '+q.car+' · '+q.weight+' kg'+(s.mailChoice===i?' ✓':''),
   'mailcheck:'+i,s.mailChoice===i?'act primary':'act')).join('')+'</div><p>'+
  (s.mailChoice==null?'Choose a receipt. You can change it until you hail.':'Receipt ready. Hail the named pilot within 700 m.')+'</p></article>';
}
function platformAction(key){
 if(Object.hasOwn(seatQuestions,key)){seatAnswer(key);return}
 if(['meet','kitchen','line'].includes(key)){reliefSign(key);return}
 if(key==='ask'){
  if(platformCaseReserved())return;
  if(mode!=='station'||lastPortTab!=='bar'||residentRoom()!==bellowsRoom)return;
  const v=residentVisit(),seat=v?.regulars?.find(q=>q.id===v.selected);
  if(!seat||!quietCanTalk(bellowsRoom.byId.get('ora')))return;
  const job=quietAvailableOffer(bellowsRoom.byId.get(seat.id),seat.offer)?.job;
  if(!platformWarrant(job)||job.platformSlip||job.barPatron.id!==seat.id)return;
  job.platformSlip=platformReceipt(job);
  meetFaction(bellowsRoom.byId.get('ora').faction);
  save();stationPage('bar');
  ui.querySelector?.('[data-action="residentaccept:'+seat.id+'"]')?.scrollIntoView?.({block:'nearest'});
  AudioDeck.playConversation('Ora Linn',[platformLines.ora.check]);
  return;
 }
 const job=p.mission?.def,s=p.mission?.arrest;
 if(mode!=='menu'||page!=='log'||!job?.platformSlip||!platformWarrant(job)||p.mission.terminalClosing||
   !['travel','contact'].includes(s?.phase)||s.offered||s.mailDeclined||!/^[012]$/.test(key))return;
 s.mailChoice=Number(key);save();logPage();
}
function platformHailReady(){
 const s=p.mission?.arrest;
 return s?.phase==='contact'&&!!p.mission.def?.platformSlip&&s.mailChoice!=null&&!s.mailDeclined&&!s.offered;
}
function offerPlatformReceipt(e){
 if(!platformHailReady())return false;
 const s=p.mission.arrest,slip=p.mission.def.platformSlip;
 if(s.mailChoice!==slip.slot){
  s.mailDeclined=true;
  const line=seatScript.refused;
  seatCall('refused',arrestJob().pilot);log(arrestJob().pilot+' · '+line);save();return true;
 }
 s.mailAgreed=true;
 s.livery={finish:npcHullFinish(e),tint:skinFor(e),scale:e.scale,r:e.r};
 log(arrestJob().pilot+' · The guard signed at '+platformReports(slip)[slip.slot].time+'. I’ll tell them what happened. Put the receipt in with my statement.');
 releaseArrestPod(e,false);return true;
}
function recordPlatformHearing(job){
 if(!platformWarrant(job)||!p.mission?.arrest?.mailAgreed)return;
 const st=job.steps[0],slip=job.platformSlip;
 p.platformHearing={issuer:job.barPatron.id,pilot:st.pilot,seal:st.seal,arrival:p.regionalBarArrivals.Denver,
  car:slip.car,weight:slip.weight,time:platformReports(slip)[slip.slot].time};
 const hull=p.mission.arrest.ships.subject;
 if(hull?.pos&&!hull.down){
  const {model,pos,yaw,pitch,roll,health,maxHealth}=hull;
  p.platformHearing.hull={model,pos:pos.slice(),yaw,pitch,roll,health,maxHealth,...p.mission.arrest.livery};
 }
 log('The return half · '+st.pilot+' · Receipt filed at Quiet Reach. Ask Ora or '+job.barPatron.name+' about the hearing.');
}

// Three buttons, two pitches per button. The old lesson card is readable
// without audio. Its notes, the player's keys and the duet share one score.
const reedNames=['D','F♯','A','E','G','B'],reedKeys=[62,66,69,64,67,71];
const reedScores={
 music:{title:'Wedding steps',lead:[0,1,2,5,2,1,3,0],bass:[50,45,47,50]},
 private:{title:'The kitchen waltz',lead:[2,1,3,0,4,1,3,0],bass:[50,47,43,50]}
};
function reedScore(){return reedScores[p.verdantSupper?.table]}
const bellowsLines={
 nessa:{
  address:'That little accordion belonged to the back row of the night shuttle. Ask Kit at Verdant Reach about the two empty places. One of them’s my old pupil.',
  first:'Eben used to sit on my knee and work the bellows. He gave up when his hands got too big for two of us to play. Try his part before you take the box up.',
  learn:'Push and pull give you different notes on the same button. I’ve written the names above the keys. Play the top strip from the left.',
  tuned:'Take it to Kit’s counter at Verdant Reach. Ask Eben to put his part on this little spool. I’d like to hear what he sounds like on his own.',
  spool:'Is that his hand on the casing at the start? He always gave it a little knock for luck. Let me put the other part on.',
  lift:'I had to play sitting down. He’s got that lift going so fast now. The fitters sent us a recording of their boots on the floor.',
  car:'Ora played it on the way down. Nobody got out at the first stop, so she took them round again.',
  liftSent:'I gave the casing a knock back. I’ll send the spool up to the lift. Tell me if you can hear us when the cage comes up.',
  carSent:'I gave the casing a knock back. Ora can have the spool when she gets in. Listen for us next time you come down on the shuttle.'
 },
 kit:{
  music:'Eben promised the band he’d come back with an instrument. Nessa keeps his little accordion under the tea urn at Quiet Reach.',
  private:'There’s a tune they used to play while they washed up. Nessa at Quiet Reach has the little accordion. We’ve room to play it now the door shuts.',
  record:'Eben’s got the box on his knee. He can keep time with the lift or play it slow enough for Talla to sing on the shuttle. Which take shall I keep?',
  spool:'I’ve wound it back to the little knock at the start. Take the spool down to Nessa at Quiet Reach.',
  lift:'They play it between decks now. I can tell which floor the cage is on by the bit of the tune coming up the shaft.',
  car:'The night shuttle rang up for a copy of the words. I didn’t know there were words.',
  booked:'I’m going to need a tune for after supper. Nessa keeps a little accordion at the tea urn on Quiet Reach. Ask her about Eben.',
  carSent:'I’ve put a copy on the night shuttle. I’d give a week’s tips to hear Talla sing it all the way down.'
 },
 eben:{
  both:'I thought she’d take the knock out. She put one of her own in right after it.'
 },
 talla:{
  car:'I can count a whole car without losing my place in the song.',
  lift:'The lift doors open on the last beat. He spent a week getting that right.'
 },
 ora:{
  car:'The back row did the high part. You should have seen Talla’s face.',
  lift:'We could hear the stamping from the shuttle. I thought a coupling had gone.'
 }
};
function bellowsLine(person){
 const s=p.secondPart,score=reedScore(),lines=bellowsLines[person.id];
 if(person.id==='nessa'){
  if(!score)return lines.address;
  if(!s?.notes)return lines.first;
  if(!s.tuned)return lines.learn;
  if(!s.cut)return lines.tuned;
  if(!s.played)return lines.spool;
  return lines[s.encore?s.cut:s.cut+'Sent'];
 }
 if(!score)return;
 if(person.id==='kit'){
  if(!p.verdantSupper.returned)return lines.booked;
  if(!s?.tuned)return lines[p.verdantSupper.table];
  if(!s.cut)return lines.record;
  if(!s.played)return lines.spool;
  return lines[s.encore?s.cut:'carSent'];
 }
 if(s?.encore&&lines&&quietCanTalk(person))return lines.both||lines[s.cut];
}
function bellowsNote(){
 const s=p.secondPart;
 if(s.played&&!s.encore)return s.cut==='car'?'Listen for the duet next time I land at Quiet Reach.':'Listen for the duet on my next landing at Verdant Reach Station.';
 if(s.played)return s.cut==='car'?'Nessa and Eben’s duet plays on the night shuttle.':'The lift crew play the duet between decks.';
 if(s.cut)return 'Bring Eben’s spool to Nessa in the Quiet Reach bar. She wants to play along.';
 if(s.tuned)return 'Take the accordion to Kit in the Verdant Reach Station bar. Pick a take for Nessa.';
 if(!reedScore())return 'Ask Kit in the Verdant Reach Station bar to arrange supper for Eben and Talla.';
 return 'Find Nessa at the tea urn in the Quiet Reach bar. Ask her to play Eben’s part.';
}
function bellowsLog(){
 if(!p.secondPart)return '';
 return '<details class="section"><summary>The second part · '+(reedScore()?.title||'Quiet Reach')+'</summary><p>'+bellowsNote()+'</p></details>';
}
function bellowsChoices(person){
 const s=p.secondPart,score=reedScore();
 if(person.id==='nessa'){
  if(!score)return s?[]:[['lead','Note Kit’s address']];
  if(!s?.tuned){
   const play=['nessa','Let Nessa play Eben’s part'];
   return s?.notes?[play,['listen','Hear the tune'],['undo','Undo'],['clear','Start over']]:[play,['learn','Try the accordion myself']];
  }
  if(s.cut&&!s.played)return [['play','Record the duet']];
 }else if(person.id==='kit'){
  if(!score)return [];
  if(!s)return [['lead','Note Nessa’s address']];
  if(s.tuned&&!s.cut)return [['try-lift','Hear lift'],['try-car','Hear shuttle'],['lift','Keep the lift take'],['car','Keep the shuttle take']];
 }else return [];
 if(s.played)return [['listen','Hear the duet']];
 return s.tuned?[['listen',s.cut?'Hear Eben’s part':'Hear the tune']]:[];
}
function reedStatus(s){
 return s.miss!=null?'Heard '+reedNames[s.miss]+'. Try '+reedNames[reedScore().lead[s.notes.length]]+' next.':
  s.notes.length+' of '+reedScore().lead.length+' notes';
}
function reedMark(s,i){
 return i<s.notes.length?'played':i===s.notes.length?'next':'';
}
function updateReedKeys(s,note){
 // Never rebuild the whole bar between notes. On a phone this also keeps
 // the finger on the same button as the lesson advances.
 const panel=ui.querySelector?.('.reed-desk');
 if(!panel?.querySelector?.('[role="status"]'))return false;
 panel.querySelector('[role="status"]').textContent=reedStatus(s);
 panel.querySelectorAll('.reed-strip b').forEach((b,i)=>b.className=reedMark(s,i));
 if(note!=null){
  const folds=panel.querySelector('.reed-folds');
  folds.style.transform='scaleX('+(note<3?.46:.94)+')';
 }
 return true;
}
function bellowsAside(person){
 const line=bellowsLine(person);
 if(!line)return '';
 const s=p.secondPart,score=reedScore(),learning=person.id==='nessa'&&s?.notes&&!s.tuned;
 const panel=learning?'<div class="reed-desk"><div class="reed-strip">'+score.lead.map((note,i)=>
  '<b class="'+reedMark(s,i)+'">'+reedNames[note]+'</b>').join('')+'</div><div class="reed-folds" aria-hidden="true"></div>'+
  ['Push','Pull'].map((label,row)=>'<div class="reed-row"><span>'+label+'</span>'+reedNames.slice(row*3,row*3+3).map((name,i)=>
   button(name,'bellows:key'+(i+3*row),'act',label+' '+name)).join('')+'</div>').join('')+
  '<p role="status">'+reedStatus(s)+'</p></div>':'';
 return '<section class="quiet-offer reed-lesson"><h3>The second part'+(score?' · '+score.title:'')+'</h3><p>'+esc(line)+'</p>'+panel+
  bellowsChoices(person).map(([key,label])=>button(label,'bellows:'+key,'act')).join('')+'</section>';
}
function playReeds(note,take=p.secondPart.cut){
 const score=reedScore(),s=p.secondPart;
 const solo=note!=null,car=take==='car';
 sound('platform-reeds',{kind:solo?'key'+note:'take',keys:solo?[reedKeys[note]]:score.lead.map(i=>reedKeys[i]),
  bass:!solo&&s.played?score.bass:[],beat:car?.46:.34,knock:!solo&&!!take});
}
function bellowsArrival(room){
 const s=p.secondPart;
 if(!s?.played||room!==(s.cut==='car'?bellowsRoom:verdantRoom))return;
 if(!s.encore){s.encore=true;log('The second part · '+bellowsNote())}
 playReeds();
}
function bellowsAction(key){
 if(mode!=='station'||lastPortTab!=='bar'||![bellowsRoom,verdantRoom].includes(residentRoom()))return;
 const v=residentVisit(),person=residentRoom().byId.get(v?.selected);
 if(!person||!v.regulars||!quietOccupants().some(q=>q.id===person.id))return;
 const score=reedScore(),playing=/^key[0-5]$/.test(key);
 if(playing){
  if(person.id!=='nessa'||!score||!p.secondPart?.notes||p.secondPart.tuned)return;
 }else if(!bellowsChoices(person).some(([k])=>k===key))return;
 const s=p.secondPart??={};
 AudioDeck.stopConversation();
 if(key==='listen'){playReeds();return}
 if(key.startsWith('try-')){playReeds(null,key.slice(4));return}
 if(key==='nessa'){s.notes=score.lead.slice();s.tuned=true}
 if(key==='learn'||key==='clear')s.notes=[];
 if(key==='undo')s.notes.pop();
 delete s.miss;
 if(playing){
  const note=Number(key.at(-1));
  if(note===score.lead[s.notes.length])s.notes.push(note);else s.miss=note;
  if(s.notes.length===score.lead.length)s.tuned=true;
 }else if(key==='lift'||key==='car')s.cut=key;
 else if(key==='play')s.played=true;
 const editing=(playing&&!s.tuned)||key==='undo'||key==='clear';
 if(!editing)log('The second part · '+bellowsNote());
 save();
 const note=playing?Number(key.at(-1)):null;
 if(playing)playReeds(note);
 if(editing&&updateReedKeys(s,note))return;
 stationPage('bar');
 const panel=ui.querySelector?.('.reed-lesson');
 if(playing&&!s.tuned){
  panel?.querySelector?.('[data-action="bellows:'+key+'"]')?.focus?.({preventScroll:true});
 }else (panel?.querySelector?.('.reed-desk')||panel)?.scrollIntoView?.({block:'nearest'});
 if(key==='nessa'){
  // Queue the reply before sounding the first note. Changing speaker or
  // leaving the bar cancels both on the conversation channel.
  AudioDeck.playConversation(person.name,[bellowsLine(person)],(score.lead.length-1)*340+950);
  playReeds();
 }else if(!playing&&s.cut)playReeds();
}
