'use strict';

const bellWatchRoster=[
 {name:'Tavi Moss',job:'Hoist electrician',note:'Pike says Moss can tell which skip is coming down by the whine on the radio.'},
 {name:'Bea North',job:'Assay-room sampler',note:'She keeps a piece of the first paying seam in the pocket of her flight suit.'},
 {name:'Ivo Page',job:'Night-shift dispatcher',note:'He bought the watch its spare receiver when the company stopped paying for parts.'},
 {name:'Mirela Hask',job:'Pressure-door fitter',note:'She fitted the doors we fought over. Her stamp is still on the inside latch.'}
];
// These three fly out with Quill. The four pilots on the shift roll above
// stay at Bellwether. The saved escort slots are also the call numbers.
const bellEscortRoster=[
 {name:'Orla Pike',call:'Lead',note:'Knows which gauge on Rowan’s panel sticks. She could reach over and set it right without looking up.'},
 {name:'Ned Carrow',call:'Two',note:'He mends the canvas sleeves on the ore chutes. Rowan’s map case has the same double row of yellow stitches.'},
 {name:'Dinah Holt',call:'Three',note:'She made me say my ship’s name twice for the card. Said her brother at the print shop would set it wrong if she let him guess.'}
];
// A call number stays with a ship, even after the wing splits up to fight.
// Quill's transport and Pike's pilots are distinct from the local shift.
function longMeasureWatch(){
 const leg=p?.mission?.bellFlight?.leg;
 return (leg==='convoy'||leg==='inbound')&&step()?.bellFlight===leg;
}
function longMeasureSlot(e){
 if(!e?.bellRole||e.bellFoe||e.dead||e.docked||!longMeasureWatch())return -1;
 if(e.bellRole==='quill')return 0;
 const i=bellEscortRoster.findIndex((_,slot)=>e.bellRole==='pike'+slot);
 return i<0||p.mission.lostWatch?.includes(i)?-1:i+1;
}
// The radio switch and the Returns page share the same roster. Patrols
// answering a distress call have their own channel and never take a slot.
function convoyWatch(){return longMeasureWatch()||passageWatch()}
function convoySlot(e){
 if(!e?.passageRole)return longMeasureSlot(e);
 if(!passageWatch()||e.dead||e.docked||e.passageFoe)return -1;
 return ['lead','wing','kade'].indexOf(e.passageRole);
}
function convoyHull(e){return Math.ceil(100*clamp(e.health/e.maxHealth,0,1))}
function convoyReading(e){
 const hull=convoyHull(e);
 const covered=e.passageRole&&p.mission?.passage?.cover===e.passageRole;
 return (covered?'Cover · ':e.driveOut?'Drive out · ':e.npcLane?'In lane · ':'')+hull+'% · '+displayDistance(dist(e.pos,flight.pos));
}
function longMeasureClass(e){
 const slot=longMeasureSlot(e);
 return slot<0?'':slot===0?(e.driveOut?'Transport · drive out':'Convoy transport'):'Escort · '+bellEscortRoster[slot-1].call;
}
function convoyFormation(e){
 return convoySlot(e)>=0&&sensorVisible(e)&&!heldDockOrder()&&!transit&&!e.npcLane&&!e.npcPort&&
  pilotControlState('wing',e,currentManeuver()).available;
}
function bellLandingCard(){
 const active=p.mission?.bellFlight;
 const landed=p.quillReturned||bellRoom()==='home';
 if(!landed&&!['convoy','inbound'].includes(active?.leg))return '';
 const lost=(p.quillReturned?p.mineWatchLost:p.mission.lostWatch)||[];
 const tally=bellEscortRoster.filter((_,i)=>!lost.includes(i)).length;
 const note=!landed?'':!lost.length?'Tobin counted three call signs and put the pencil back behind his ear.':
  lost.includes(2)?'Dinah had written the name of my ship in block capitals. I used the same hand for hers.':
  lost.includes(1)?'Rowan sat picking at a yellow stitch until Tobin put a hand on his wrist.':
  'I took Orla’s name down to the dispatch desk myself.';
 return '<details class="mine-watch-roll"><summary>Long Measure · '+(landed?'Landing card':'Escort roll')+' · '+tally+'/3</summary><dl>'+
  bellEscortRoster.map(({name,call,note},i)=>'<dt>'+call+' · '+name+' · '+(lost.includes(i)?'Lost on escort':landed?'Reached Greyhaven':'On escort')+'</dt><dd>'+note+'</dd>').join('')+
  '</dl>'+(note?'<p>'+note+'</p>':'')+'</details>';
}
function bellLossCaption(key){
 if(!['lostPike','lostWing','losses'].includes(key))return '';
 const names=bellEscortRoster.filter((_,i)=>p.mission.lostWatch?.includes(i)&&(key==='losses'||(key==='lostPike')===(i===0)));
 return names.length?'<div class="eyebrow">Lost on escort · '+names.map(e=>e.name).join(' · ')+'</div>':'';
}
// The shop has the crew's sealed envelopes. Rook can add a signed note
// to each one before launch. Ingrid forwards the answers at Juniper Hollow.
const bellMail=[
 {to:'Edie Pike',address:'Lamp room · third shift',subject:'Orla Pike',
  lead:'Edie, I flew with your sister Orla. We lost her on the way to Greyhaven.',
  memory:['The heater','When the old gauge jumped she knew just which bit of the panel to tap. Rowan still reaches over and does it her way.',
   'She told half that station to tap the gauge. The other half got the bill for fixing it. I needed to laugh tonight. Thank you.'],
  passage:['The watch','Orla brought us out of the mine. Both the doctor and his crew got through. I wanted you to hear that from someone who was there.',
   'I read your note to the watch at changeover. They had all stayed on after their shift. We put the second kettle on.']},
 {to:'Sal Carrow',address:'Canvas loft · west chute',subject:'Ned Carrow',
  lead:'Sal, I’m sorry to tell you your father died flying escort for the Long Measure.',
  memory:['The stitches','I know his work now. Two rows of yellow thread. Rowan has a map case with that seam and he takes it everywhere.',
   'I put in the second row. Dad would start a seam at his bench and pass it across to mine. I’ve got the spool in my pocket.'],
  passage:['The formation','Your dad flew Two. When I looked back for the research ship I could always find her by his light.',
   'I used to watch for that light through a split in the shutters. Will you tell the doctor somebody here still looks out for him?']},
 {to:'Len Holt',address:'Print shop · hoist level',subject:'Dinah Holt',
  lead:'Len, we lost Dinah on the flight out of Bellwether. I’m the pilot who signed the landing card.',
  memory:['The type','She checked the spelling of my ship’s name twice. She said you’d get it wrong if she let you guess.',
   'She was right. I’d already set it wrong. I’ve kept the line of type as she corrected it.'],
  passage:['The card','I copied her name onto the card in the same big square letters she used for mine. I’ve kept the carbon.',
   'Would you bring that carbon home someday? I have a drawer full of her corrections and nothing with her own name on it.']},
 {to:'The shift desk',address:'Bellwether · crew mess',subject:'All three accounted for',
  lead:'Orla, Ned and Dinah all made the crossing with us. Rowan is safe on Greyhaven.',
  memory:['The map case','Please tell the canvas loft that Ned’s yellow stitches are still holding. Rowan carries half a library in that case.',
   'Sal says the case will outlive all of us if the professor ever learns which end of a buckle to pull.'],
  passage:['The landing card','Tobin counted three names on the landing card and put his pencil away. No letters to write tonight.',
   'We pinned your card to the kettle so nobody coming off shift would have to ask. The corners have curled up in the steam.']}
];
function bellMailSlots(){
 const lost=bellEscortRoster.map((_,i)=>i).filter(i=>p.mineWatchLost?.includes(i));
 return lost.length?lost:[3];
}
// These are errands Rook keeps in his notebook. They never occupy the
// contract slot, and nobody has to fly back in the middle of the escape.
const bellVisits=[
 {view:'channel',
  memory:['Ask Edie for the repair bill','Edie found a spare gauge behind the lamp oil. On the back, in Orla’s hand, a price for parts and a much larger one for explaining how to fit them. Edie let me keep the bill.'],
  passage:['Stay for the second kettle','When the light came round, Edie tipped the last pot down the sink. We stood there until the next watch came in. She handed me a fresh pot and went home to sleep.']},
 {view:'berth',
  memory:['Find Sal at the canvas bench','Sal pushed a half-sewn sleeve across the bench. I managed about six inches of the second row before she took the needle away. She left my stitches in.'],
  passage:['Give Quill Sal’s message','Rowan turned out the chart room lights. We watched a freighter come in with a light just like Ned’s. He drew the view for Sal on the back of a chart.']},
 {view:'hoist',
  memory:['Pull a proof with Len','Len inked the line and I pulled the lever. He wrapped the type in a rag and put it back in the drawer, still set the way Dinah left it. I have the proof.'],
  passage:['Give Len the carbon','Len laid the carbon flat under the glass on his bench. He washed the ink off his fingers before he traced the square D. I left it there with him.']},
 {view:'berth',
  memory:['Take the case report to the loft','Sal made me draw the buckle from memory. A week’s pay says she’ll have a new strap on the next packet out.'],
  passage:['Join the mess at changeover','All three names were still pinned above the kettle. Someone had added a fourth in pencil. Mine.']}
];
function bellVisit(i){
 const post=p.bellPost,choice=post?.sent?.[i];
 if(p.slot!=='classic'||!p.quillReturned||!post?.read||!post.forwarded||!Array.isArray(p.mineWatchLost)||
    !bellMailSlots().includes(i)||!['memory','passage'].includes(choice))return null;
 const visit=bellVisits[i],chart=i===1&&choice==='passage';
 const [action,original]=visit[choice],view=chart?null:visit.view;
 const drawing=chart&&salPicture(post);
 const note=drawing?original+' '+drawing.kept:original;
 const place=chart?'Verdant Gate · Chart room':'Bellwether Mine · '+bellWindowViews[view];
 const here=chart?p.krellShelter&&p.system==='Tau-23'&&p.port==='Cali Base':p.system==='Dublin'&&p.port==='Bellwether Mine';
 return {action,note,place,view,here,chart,done:!!post.visits?.[i]};
}
const salChart={id:'sal-chart',name:'Quill’s drawing for Sal'};
const salPictures={
 loft:{prompt:'Draw the split in the shutters',reply:'“Here? I’ve always wondered why she never came out on the gantry.”',
  rook:'I told him how to find the split. He left the edges of the shutters so dark that you have to lean in, the way Sal did.',
  kept:'We sent her the view from the loft.',caption:'Through the shutters'},
 wing:{prompt:'Draw the view from my ship',reply:'“You were ahead. I’ll need you to mark where we were.”',
  rook:'I held my thumb on the paper for the Long Measure. He drew Ned’s light first and worked his way back to my thumb.',
  kept:'We sent her the view from my ship.',caption:'Looking aft'}
};
function salPicture(post=p?.bellPost){
 return post?.chart==='loft'||post?.chart==='wing'?salPictures[post.chart]:null;
}
function salDrawing(){
 return hasWatchCard()&&bellVisit(1)?.chart&&salPicture();
}
function salChartNote(){
 return salPicture().rook+(p.bellPost.visits?.[1]?' Sal has the original. I took a scan before I sealed it.':' The original is on the table in the chart room. We can still change it.');
}
function salDesk(v){
 const post=p.bellPost,drawing=salPicture();
 if(v.done&&!drawing)return '<p>'+v.note+'</p>';
 const open=button(v.done?'See the scan':'Examine the drawing','bellmail:look','act');
 if(v.done)return '<p>'+v.note+'</p>'+open;
 if(!drawing&&post.chart!=='desk')return '<p>Sal asked me to pass something on to Rowan.</p>'+button(v.action,'bellmail:visit-1','act');
 const letter='<p><b>Sal</b> · “'+bellMail[1].passage[2]+'”</p>';
 const choice=k=>button(salPictures[k].prompt,'bellmail:draw-'+k,'act');
 if(!drawing)return letter+
  '<p>Rowan turns off the chart lamp. A freighter is coming in. One small light shows through the mist on the glass.</p>'+
  (post.enclosed?.[1]?'<p>I tell him about the pocket Sal found in Ned’s lining, just the right size for her shears.</p>'+
   '<p><b>Quill</b> · “He cut that pocket out of the end of my map case. I gave him six inches. He took eight.”</p>':'')+
  '<p><b>Quill</b> · “That’s just how his light looked. Rook, if I draw it for her, where should I be standing?”</p>'+
  '<div class="row">'+choice('loft')+choice('wing')+'</div>';
 return '<p><b>Quill</b> · '+drawing.reply+'</p><p>'+drawing.rook+'</p>'+
  '<div class="row">'+open+choice(post.chart==='loft'?'wing':'loft')+'</div>'+
  '<p>Turn the sketch over to see what Rowan wrote. He’ll let me keep a scan.</p>'+
  button('Send the original to Sal','bellmail:send-chart','act primary');
}
function salDeskAction(action){
 const v=bellVisit(1);
 if(!v?.chart||!v.here||lastPortTab!=='dispatch')return;
 const post=p.bellPost;
 if(action==='look'&&salDrawing()){
  notebookGroup='artifact';notebookChoice=JSON.stringify(['artifact',salChart.id]);openPage('notebook');
  $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});return;
 }
 if(v.done)return;
 if(action==='visit-1'&&!post.chart)post.chart='desk';
 else if((post.chart==='desk'||salPicture())&&['draw-loft','draw-wing'].includes(action)){
  post.chart=action.slice(5);fileWatchCard();
 }else if(action==='send-chart'&&salPicture())return completeBellVisit(1);
 else return;
 save();stationPage('dispatch');
}
function turnSalChart(){
 if(page!=='notebook'||!salDrawing()||counter.view?.key!==salChart.id+'-'+p.bellPost.chart||counter.view.turn)return;
 turnFieldObject(Math.cos(counter.heading)*Math.cos(counter.tilt)>=0,'Verdant Gate · '+salPicture().caption,'bellmail:turn-chart','Turn the drawing over');
}
function bellVisitPanel(tab,view){
 if(!p.bellPost?.read)return '';
 if(tab==='concourse'){
  const stops=bellMailSlots().map(bellVisit).filter(v=>v?.here&&!v.done);
  if(!stops.length)return '';
  return '<article class="leftcard section bell-post"><div class="eyebrow">Long Measure · Personal calls</div>'+
   stops.map(v=>'<p>'+button(v.action,v.view?'dock:bellWindow-'+v.view:'dock:dispatch','act')+' '+v.place+'</p>').join('')+'</article>';
 }
 return bellMailSlots().map(i=>{
  const v=bellVisit(i);
  if(!v?.here||v.view!==view)return '';
  const content=v.chart?salDesk(v):v.done?'<p>'+v.note+'</p>':button(v.action,'bellmail:visit-'+i,'act');
  return '<article class="leftcard section bell-post"><div class="eyebrow">'+v.place+'</div>'+
   '<h2>'+bellMail[i].to+'</h2>'+content+'</article>';
 }).join('');
}
function completeBellVisit(i){
 const v=bellVisit(i);
 if(!v?.here||v.done||lastPortTab!==(v.view?'bellWindow-'+v.view:'dispatch'))return;
 (p.bellPost.visits??={})[i]=true;
 log(v.place+' · '+v.note);save();stationPage(lastPortTab);
}
function bellMailDesk(){
 if(p.slot!=='classic'||!p.quillReturned||!Array.isArray(p.mineWatchLost))return '';
 if(p.chapter===6&&p.system==='Leeds'&&p.port==='Leeds'&&p.mission?.index===6&&p.mission.step===1)return 'out';
 if(p.bellPost?.forwarded&&p.system==='Tau-29'&&p.port==='Shinkaku Station')return 'in';
 return '';
}
function bellMailCopy(i,choice){
 const letter=bellMail[i],version=letter[choice],v=bellVisit(i);
 const enclosed=p.bellPost.enclosed?.[i];
 return '<dt>'+letter.to+' · '+letter.address+'</dt><dd>'+letter.lead+' '+version[1]+'</dd>'+
  (enclosed?'<dd><b>Enclosed · </b>'+watchCardExcerpt(i)+'</dd>':'')+
  (p.bellPost.forwarded?'<dd><b>Reply · </b>'+version[2]+(enclosed?' '+watchLines[i][3]:'')+'</dd>':'')+
  (v?'<dd><b>'+v.place+' · </b>'+(v.done?v.note:v.action)+'</dd>':'');
}
function bellMailArchive(){
 if(!p.bellPost)return '';
 const sent=bellMailSlots().filter(i=>p.bellPost.sent[i]);
 return '<details class="mine-watch-roll"><summary>Private post · '+(p.bellPost.forwarded?'Juniper Hollow':'Greyhaven')+'</summary><dl>'+
  sent.map(i=>bellMailCopy(i,p.bellPost.sent[i])).join('')+'</dl></details>';
}
function bellMailPanel(tab){
 const desk=bellMailDesk();if(!desk)return bellVisitPanel(tab,null);
 const slots=bellMailSlots(),sent=p.bellPost?.sent||{};
 const i=slots.find(j=>!sent[j]),done=i===undefined;
 if(tab==='concourse'){
  if(desk==='out'&&done||desk==='in'&&p.bellPost.read)return '';
  return '<article class="leftcard section bell-post"><div class="eyebrow">Long Measure · Private post</div><h2>'+
   (desk==='in'?'Ingrid has mail from Bellwether':i===3?'Send word to the shift desk':'Before the landing list goes up')+
   '</h2>'+button(desk==='in'?'Collect replies':'Write to Bellwether','dock:dispatch','act')+'</article>';
 }
 if(tab!=='dispatch')return '';
 const card=(title,body)=>'<article class="leftcard section bell-post"><div class="eyebrow">Long Measure · Private post</div><h2>'+title+'</h2>'+
  button('Check the landing card','watchcard:open','act')+body+'</article>';
 if(desk==='in'||done){
  const received=desk==='in';
  return card(received?'From Bellwether':'Sent to Bellwether',
   '<dl>'+slots.filter(j=>sent[j]).map(j=>bellMailCopy(j,sent[j])).join('')+'</dl>'+
   (received&&!p.bellPost.read?button('Keep in Bellwether notes','bellmail:file','act primary'):
    button('Return to concourse','dock:concourse','act')));
 }
 const letter=bellMail[i];
 const side=choice=>{
  const [label,text]=letter[choice];
  return '<div><p>'+text+'</p>'+button('Send · '+label,'bellmail:'+i+'-'+choice,'act')+'</div>';
 };
 return card(letter.subject,'<div class="eyebrow">To '+letter.to+' · '+letter.address+'</div><p>'+letter.lead+'</p>'+
  (p.watchDraft===i?'<p>Enclosing · '+watchCardExcerpt(i)+'</p>'+button('Remove enclosure','watchcard:copy-'+i,'act'):'')+
  '<div class="bell-endings">'+side('memory')+side('passage')+'</div><small>Choose a closing paragraph. Your copy stays with the landing card.</small>');
}
function sendBellMail(action){
 if(action==='turn-chart')return turnSalChart();
 if(mode==='station'&&lastPortTab==='dispatch'&&['visit-1','draw-loft','draw-wing','look','send-chart'].includes(action))return salDeskAction(action);
 if(mode==='station'&&/^visit-[0-3]$/.test(action))return completeBellVisit(Number(action.at(-1)));
 if(mode!=='station'||lastPortTab!=='dispatch')return;
 const desk=bellMailDesk();
 if(desk==='in'&&action==='file'&&!p.bellPost.read){
  p.bellPost.read=true;save();stationPage('concourse');return;
 }
 if(desk!=='out')return;
 const i=bellMailSlots().find(j=>!p.bellPost?.sent[j]);
 if(i===undefined||![i+'-memory',i+'-passage'].includes(action))return;
 const choice=action.split('-')[1],letter=bellMail[i];
 (p.bellPost??={sent:{}}).sent[i]=choice;
 if(p.watchDraft===i)(p.bellPost.enclosed??={})[i]=true;
 delete p.watchDraft;
 log('Greyhaven · Private post to '+letter.to+' · '+letter[choice][0]);save();stationPage('dispatch');
}
function mineWatchNotes(entry){
 if(!Array.isArray(entry.watchRoll)||entry.watchRoll.length!==bellWatchRoster.length)return '';
 const states={lost:'Lost at Bellwether',returning:'Survived the defense',berthed:'Back aboard'};
 return '<details class="mine-watch-roll"><summary>Pike’s shift roll</summary><dl>'+bellWatchRoster.map(({name,job,note},i)=>
  '<dt>'+name+' · '+states[entry.watchRoll[i]]+'</dt><dd>'+job+'. '+note+'</dd>').join('')+'</dl></details>';
}
function bellWatchReport(){
 const roll=p.notebook?.[hollisChartKey]?.watchRoll;
 if(!Array.isArray(roll)||roll.length!==bellWatchRoster.length)return '';
 const missing=bellWatchRoster.filter((_,i)=>roll[i]==='lost').map(e=>e.name);
 return missing.length?'Lost at the pressure doors · '+missing.join(' · '):'All four watch pilots survived the attack.';
}
function releaseMineWatch(){
 const crew=world.filter(e=>!e.dead&&e.bellRole?.startsWith('mine'));
 p.bellMineFriend=true;
 recordObservation('station',['Dublin','Bellwether Mine'],'Bellwether Mine','Pike’s watch channel',{bellStation:true});
 p.notebook[hollisChartKey].watchRoll=bellWatchRoster.map((_,i)=>crew.some(e=>e.bellRole==='mine'+i)?'returning':'lost');
 const landing=p.mission.mineWatch={phase:crew.length?'orders':'landed',age:0,members:[]};
 for(const e of crew){
  const slot=Number(e.bellRole.slice(4));
  landing.members.push({slot,name:e.name});
  e.mineWatchSlot=slot;e.mission=false;delete e.bellRole;
 }
 rememberMineWatch();
}
function rememberMineWatch(){
 const watch=p?.mission?.mineWatch,port=watch&&p.system==='Dublin'&&bellPort();
 if(!port||watch.phase==='landed')return;
 for(const member of watch.members){
  const e=world.find(q=>q.mineWatchSlot===member.slot);
  if(!e)continue;
  member.lost=!!e.dead;member.landed=!!e.docked;
  const {pos,vel,yaw,pitch,roll,health,shield}=e;
  member.pose={pos,vel,yaw,pitch,roll,health,shield};
  member.berth=e.npcPort?{...e.npcPort,port:port.name}:null;
 }
 const cycle=port.shutterCycle;
 watch.shutters=cycle&&{from:cycle.from,start:cycle.start-worldClock,until:cycle.until-worldClock};
}
function restoreMineWatch(){
 const watch=p.mission?.mineWatch,port=watch&&p.system==='Dublin'&&bellPort();
 if(!port||watch.phase==='landed')return;
 const pending=watch.members.filter(m=>!m.landed&&!m.lost&&m.pose);
 for(const member of pending.sort((a,b)=>(a.berth?.ticket??Infinity)-(b.berth?.ticket??Infinity))){
  const e=add('traffic',member.name,member.pose.pos.slice(),{...member.pose,mineWatchSlot:member.slot,
   model:27,r:8,scale:3,maxHealth:160,gunSlots:2,turretSlots:0,fitClass:2,gunIndex:4,faction:'IMG'});
  if(member.berth)e.npcPort={...member.berth,port:port.id,ticket:++portQueueTicket};
 }
 if(watch.shutters){
  const {start,until,from}=watch.shutters;
  port.shutterCycle={from,start:worldClock+start,until:worldClock+until};
 }
}
function flyMineWatchSlot(e,point,margin,dt){
 const gap=dist(e.pos,point);
 if(gap<=margin)return true;
 const detour=npcSceneryDetour(e,null,V.unit(V.sub(point,e.pos)),gap);
 steerPatrol(e,detour?V.add(e.pos,V.mul(detour,180)):point,Math.min(132,Math.max(10,gap*.85)),dt);
 return false;
}
function updateMineWatch(dt){
 const watch=p?.mission?.mineWatch;
 if(!watch||watch.phase==='landed'||p.system!=='Dublin')return;
 const port=bellPort();if(!port)return;
 const ships=world.filter(e=>e.mineWatchSlot!=null&&!e.dead&&!e.docked);
 const roll=p.notebook?.[hollisChartKey]?.watchRoll;
 for(const m of watch.members){
  if(!m.landed&&!m.lost&&!ships.some(e=>e.mineWatchSlot===m.slot)){
   m.lost=true;if(roll)roll[m.slot]='lost';
  }
 }
 if(!ships.length){rememberMineWatch();watch.phase='landed';if(mode==='station'||mode==='flight')save();return}
 const initialPhase=watch.phase;let berthed=false;
 watch.age+=dt;
 if(watch.phase==='orders'&&watch.age>=3){watch.phase='rally';watch.age=0}
 const frame=berthFrame(port),slots=[[0,0,0],[45,0,14],[-45,0,14],[90,0,26]];
 const rally=mountToWorld([0,0,1000],port.pos,frame.basis,1);
 let assembled=true;
 for(const e of ships){
  const formationSlot=watch.members.filter(m=>!m.lost).findIndex(m=>m.slot===e.mineWatchSlot),slot=slots[formationSlot];
  if(watch.phase==='orders'){
   const decay=Math.exp(-dt*1.6);e.pos=V.add(e.pos,V.mul(e.vel,(1-decay)/1.6));e.vel=V.mul(e.vel,decay);
  }else if(watch.phase==='land'){
   const staging=mountToWorld([slot[0],42,245+slot[2]],frame.mouth,frame.basis,1);
   if(!e.npcPort&&flyMineWatchSlot(e,staging,12,dt))queueNpcBerth(e,port,true);
   if(e.npcPort)updateNpcPort(e,dt);
   if(e.docked){berthed=true;if(roll)roll[e.mineWatchSlot]='berthed';delete e.npcPort;watch.members.find(m=>m.slot===e.mineWatchSlot).landed=true}
  }else{
   const point=mountToWorld(slot,rally,frame.basis,1);
   if(!flyMineWatchSlot(e,point,6,dt))assembled=false;
   else{
    e.vel=[0,0,0];
    const inbound=V.mul(frame.axis,-1),blend=1-Math.exp(-dt*1.7);
    e.yaw+=normAngle(Math.atan2(inbound[0],inbound[2])-e.yaw)*blend;
    e.pitch+=(Math.asin(inbound[1])-e.pitch)*blend;e.roll*=1-blend;
   }
  }
 }
 if(watch.phase==='rally'&&assembled){watch.phase='hold';watch.age=0}
 else if(watch.phase==='hold'&&watch.age>=20){watch.phase='land';watch.age=0}
 if((berthed||initialPhase!==watch.phase)&&(mode==='station'||mode==='flight'))save();
}

// The crossing leaves one signed carbon. The carbon stays with Rook unless
// he gives it to Len. Dispatch can copy just one line for each addressee.
const watchCard={type:'artifact',id:'long-measure-card',name:'Long Measure landing card'};
const watchLines=[
 ['Edie','Spanner in the lamp tin.','Orla','Found the spanner. She’d wrapped it in my good handkerchief. I’ve been looking for that since winter.'],
 ['Sal','Blue shears in my coat.','Dad','There was a second pocket inside the lining. He stitched it to fit the blades. The points used to go straight through.'],
 ['Len','Keep the type standing.','D.','I’d started putting the letters away when your copy came. I set them up again. Her spacing was better.'],
 ['Shift desk','All three at Greyhaven.','E. Rook','Tavi took your signed copy round the hoist cabins. The night crew got to see it before they went home.']
];
function hasWatchCard(){
 return p.slot==='classic'&&p.quillReturned&&Array.isArray(p.mineWatchLost);
}
function watchCardMask(){
 return bellEscortRoster.reduce((mask,_,i)=>p.mineWatchLost.includes(i)?mask|(1<<i):mask,0);
}
function fileWatchCard(){
 if(hasWatchCard())recordObservation('artifact',watchCard.id,watchCard.name,'Long Measure',{},'Leeds');
 if(salDrawing())recordObservation('artifact',salChart.id,salChart.name,'Chart room',{},'Tau-23');
}
function watchCardNote(){
 const count=bellEscortRoster.filter((_,i)=>!p.mineWatchLost.includes(i)).length;
 const handover=p.bellPost?.sent?.[2]==='passage'&&p.bellPost.visits?.[2];
 const tally=['None of them came in.','I signed for one of the three.','I signed for two of the three.'];
 return (handover?'Len has the carbon under glass. This is my scan. ':'Tobin put the carbon in my hand. ')+
  (count===3?'All three checked in. I had to borrow his pencil to sign it.':
   tally[count]+' I went back and checked the count twice.')+
  ' They’d used the back for messages on the way out.';
}
function watchCardRecipient(){
 return bellMailDesk()==='out'?bellMailSlots().find(i=>!p.bellPost?.sent?.[i]):undefined;
}
function watchCardExcerpt(i){
 const [to,line,signature]=watchLines[i];
 return i===3?'Signed arrival list · Orla Pike, Ned Carrow, Dinah Holt':to+' — '+line+' '+signature;
}
function watchCardActions(read=false){
 const i=watchCardRecipient();
 const waiting=i!==undefined&&i!==3&&!read&&p.watchDraft!==i;
 return '<div class="row">'+button('Turn the card over','watchcard:turn','act')+
  (i===undefined||waiting?'':button(p.watchDraft===i?'Remove enclosure':i===3?'Copy the signed list for the shift desk':'Copy the line for '+bellMail[i].to,
    'watchcard:copy-'+i,'act'))+'</div>'+
  (waiting?'<p>Turn over the card to check for a message for '+bellMail[i].to+'.</p>':
   i===undefined?'':'<p>'+watchCardExcerpt(i)+' · '+(p.watchDraft===i?'Copy ready. ':'')+'Send with your letter at Dispatch.</p>')+
  (read?'<details class="mine-watch-roll"><summary>Read the handwriting</summary><dl>'+
    bellEscortRoster.map(({name},n)=>'<dt>'+name+'</dt><dd>'+watchCardExcerpt(n)+'</dd>').join('')+'</dl></details>':'');
}
function readWatchLines(){
 const view=counter.view;
 if(view.readLines||view.turn||Math.cos(counter.heading)*Math.cos(counter.tilt)>-.82)return;
 view.readLines=true;
 const area=$('#watch-card-actions');
 if(area){
  const focus=area.contains(document.activeElement);
  area.innerHTML=watchCardActions(true);
  if(focus)area.querySelector('button').focus({preventScroll:true});
 }
}
function watchCardAction(key){
 if(!hasWatchCard())return;
 const id=JSON.stringify(['artifact',watchCard.id]);
 const desk=mode==='station'&&lastPortTab==='dispatch'&&!!bellMailDesk();
 const book=page==='notebook'&&notebookChoice===id&&counter.view?.key===watchCard.id+'-'+watchCardMask();
 if(key==='open'&&desk){
  notebookGroup='artifact';notebookChoice=id;openPage('notebook');
  $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});return;
 }
 if(key==='turn'&&book&&!counter.view.turn){
  turnFieldObject(Math.cos(counter.heading)*Math.cos(counter.tilt)>=0,'Greyhaven · Long Measure','watchcard:turn','Turn the card over');return;
 }
 const i=watchCardRecipient();
 if(i===undefined||key!=='copy-'+i||!(book||desk&&p.watchDraft===i))return;
 if(i!==3&&p.watchDraft!==i&&!counter.view.readLines)return;
 if(p.watchDraft===i)delete p.watchDraft;else p.watchDraft=i;
 save();
 if(desk){stationPage('dispatch');return}
 const area=$('#watch-card-actions');
 if(area)area.innerHTML=watchCardActions(counter.view.readLines);
 setFocusAction('watchcard:copy-'+i);
}

// A stiff carbon on a three-part fold. The clipped corner, binding notches
// and bends belong to the sheet, so they reverse with the writing.
function buildWatchCard({mesh,quad},mask,chart=null){
 const m=mesh(),rows=72,cols=20;
 m.surfaceAtlas=chart?'paper/sal-chart-'+chart:'paper/watch-card-'+mask;
 function point(i,j,side){
  const y=1.29-2.58*i/rows;
  if(chart){
   // Torn from a bound atlas and folded down the meridian for the post.
   const x=4.4*(j/cols-.5)+(j===0?.019*(1+Math.sin(i*4.8)):0);
   return [-x,y,.086*Math.abs(x)+.033*Math.sin(3*x+y)+.10*Math.max(0,x+y-2.44)**2+side*.009];
  }
  const left=-2.2+.026*(i%3===1),right=2.2-Math.max(0,y-1.04);
  const x=left+(right-left)*j/cols;
  const crease=.23*(Math.max(0,y-.43)-Math.max(0,-y-.43));
  const curl=.15*Math.max(0,-x-y-2.63)**2+.031*Math.sin(2*x+y);
  return [-x,y,crease+curl+side*.009];
 }
 for(const side of [-1,1]){
  const first=m.p.length;
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++)
   quad(m,point(i,j,side),point(i,j+1,side),point(i+1,j+1,side),point(i+1,j,side),'#bcd3d3',0,[0,0,-side*5]);
  mapSurfaceTriangles(m,first,m.p.length,(x,y)=>[.5-side*x/4.44,(side===1?.25:.75)-y/5.25]);
 }
 const edge=(i,j,k,l)=>quad(m,point(i,j,1),point(k,l,1),point(k,l,-1),point(i,j,-1),'#677e8a',0,[0,0,0]);
 for(const i of [0,rows])for(let j=0;j<cols;j++)edge(i,j,i,j+1);
 for(const j of [0,cols])for(let i=0;i<rows;i++)edge(i,j,i+1,j);
 return m;
}
function watchCardPaper(mask){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=2048;
 const g=canvas.getContext('2d'),random=seeded('Greyhaven · Form 27');
 const ink='#193856',vermilion='#962f20';
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const text=(word,x,y,font,c=ink)=>{g.font=font;g.fillStyle=c;g.fillText(word,x,y)};
 for(const back of [false,true]){
  g.save();g.translate(0,back?1024:0);g.scale(1,1024/600);
  const stock=g.createLinearGradient(0,0,0,600);
  for(const [t,c] of [[0,'#adc2bc'],[.31,'#e4e5c9'],[.333,'#adc1b1'],[.34,'#ebeace'],[.64,'#c9dcd4'],[.667,'#f3eed4'],[.68,'#bbcfc5'],[1,'#abc2bc']])stock.addColorStop(t,c);
  rect(0,0,1024,600,stock);
  for(let y=28;y<600;y+=13)rect(back?977:45,y,2,7,'#3853659a');
  for(let i=0;i<82;i++)rect(80+i*3,37,1+Math.floor(random()*2),24,'#314a5e');
  text('GH · 27    /    LONG MEASURE',353,59,'bold 31px monospace');
  if(!back){
   text('GREYHAVEN',79,142,'bold 61px Georgia,serif');
   text('LANDING CARD',609,135,'bold 40px monospace');
   text('CALL',85,187,'bold 28px monospace');
   text('ESCORT',301,187,'bold 28px monospace');
   text('CHECK IN',707,187,'bold 28px monospace');
   for(let i=0;i<4;i++)rect(78,201+i*86,868,3,ink);
   for(const x of [78,265,651,946])rect(x,201,3,258,ink);
   for(const [i,{name,call}] of bellEscortRoster.entries()){
    const y=261+i*86,lost=mask&(1<<i);
    text(call.toUpperCase(),101,y,'bold 43px monospace');
    text(name.toUpperCase(),291,y,'bold 48px monospace');
    g.save();g.translate(681,y);g.rotate(lost?-.045:.017);
    text(lost?'LOST':'LANDED',lost?37:0,0,'bold 54px monospace',lost?vermilion:ink);
    if(lost)for(const dy of [-45,9])rect(12,dy,180,4,vermilion);
    g.restore();
   }
   text('CARBON  /  PILOT COPY',88,536,'bold 31px monospace');
   text('Elias Rook',616,541,'italic 63px Georgia,serif','#26305a');
   rect(593,550,336,2,ink);
  }else{
   text('For the next shift',88,150,'italic 74px Georgia,serif');
   for(let i=0;i<3;i++){
    const [name,line,who]=watchLines[i],y=251+i*132;
    rect(86,y+12,837,2,'#5b7876');
    signWatchLine(g,name+' — '+line,98,y,745,42,i,random);
    signWatchLine(g,who,773,y+(i===1?70:56),i===2?56:108,40,i,random);
   }
  }
  for(let i=0;i<16000;i++){
   g.globalAlpha=.04+random()*.19;
   rect(random()*1024,random()*600,random()*6,random()*2,i%4?'#fff9db':'#263941');
  }
  g.restore();
 }
 return canvas;
}

// Center lines for the pencil and fountain pen hands on the back of the
// carbon. Coordinates run up to the baseline at y=13, with room for tails.
// Dinah works in a print shop and fills out forms in square capitals.
const watchPen={
 ' ':[5,''],'.':[3,'M1 12.6l.1 .3'],'—':[14,'M1 9L12 8.7'],
 ',':[4,'M2 12Q3 14 0 16'],'’':[3,'M2 1L1 4'],
 I:[8,'M1 2Q5 0 8 1M5 2L4 13M0 13Q4 12 8 13'],
 N:[12,'M0 13Q2 11 2 1L10 13Q9 5 12 0'],
 R:[11,'M1 2L1 13M0 2C12 -3 14 7 2 8Q6 7 9 12L12 13'],
 b:[8,'M1 11Q0 5 2 0Q4 3 1 10C9 -2 11 18 1 12L9 10'],
 f:[7,'M8 2C3 -5 2 8 2 16C2 20 -2 17 3 13M0 7L7 6'],
 g:[9,'M7 6C2 3 -2 14 3 13L7 6Q8 20 2 18C-3 16 8 14 10 11'],
 k:[8,'M2 0Q1 6 1 13M7 5L2 10Q4 8 6 12L9 13'],
 v:[8,'M0 6L3 13Q8 8 6 6L9 7'],
 w:[12,'M0 6Q0 19 5 7Q6 20 10 6L13 7'],
 E:[9,'M8 1Q-1 -1 1 4Q1 6 6 6Q-2 7 0 12Q2 15 9 11'],
 O:[11,'M5 2C1 -1 -3 15 5 13C12 12 13 -3 4 1L2 3'],
 S:[10,'M8 4C13 -4 -3 1 4 6Q12 10 6 13Q2 15 0 11'],
 B:[11,'M2 2Q1 9 2 14M0 2C13 -3 11 5 3 7C13 3 12 14 1 13'],
 D:[11,'M2 1Q1 8 2 13M0 2C14 -5 14 15 0 13'],
 a:[8,'M6 6C0 3 -2 14 2 13Q5 12 6 6Q5 16 8 12'],
 c:[7,'M6 7Q4 3 1 8C-2 15 4 14 7 11'],
 d:[8,'M6 7C0 2 -2 15 3 13Q7 11 7 0Q5 17 9 12'],
 e:[7,'M0 10C10 8 5 2 2 6C-3 14 3 15 7 11'],
 h:[8,'M0 11Q5 3 2 0Q0 0 0 13C3 4 7 4 6 9Q5 15 9 12'],
 i:[4,'M1 6Q-1 16 4 12M1 2l.25 -.5'],
 l:[5,'M0 10Q5 3 2 0C0 -1 -2 17 5 12'],
 m:[12,'M0 6L0 13C2 4 6 3 5 13C7 4 11 4 10 9Q9 15 13 12'],
 n:[8,'M0 6L0 13C3 4 7 4 6 9Q5 15 9 12'],
 o:[8,'M6 7C4 3 -1 6 0 11C1 16 7 13 6 8Q4 4 4 7Q5 9 9 8'],
 p:[8,'M1 5Q0 10 1 18M1 10C4 -1 11 9 4 13L1 12'],
 r:[6,'M0 7L0 13Q1 4 6 6'],
 s:[7,'M6 6Q2 4 1 7Q1 9 5 10C8 12 2 15 0 12'],
 t:[6,'M2 2Q-2 17 6 12M0 6L6 5'],
 u:[8,'M1 6C-2 17 4 14 6 6Q5 15 9 12'],
 y:[8,'M0 6C-1 16 5 14 6 6Q7 20 2 18Q-2 16 9 11']
};
function signWatchLine(g,word,x,y,length,height,hand,rand){
 const ink=['#19304b','#46253b','#242045','#241c2c'][hand];
 const square=hand===2||typeof Path2D==='undefined'||[...word].some(c=>!watchPen[c]);
 const letters=[...(square?word.toUpperCase():word)];
 const width=c=>square?9:watchPen[c][0]+1;
 g.save();g.translate(x,y);g.rotate([-.017,.019,-.008,.007][hand]);
 g.scale(length/letters.reduce((n,c)=>n+width(c),0),height/13);
 g.transform(1,0,[-.34,-.08,.02,-.19][hand],1,0,0);
 g.lineCap=g.lineJoin='round';g.fillStyle=g.strokeStyle=ink;
 for(const c of letters){
  g.save();g.translate(0,.54*(rand()-.5));g.rotate((rand()-.5)*.082);
  g.scale(1,.94+rand()*.11);
  if(square){
   g.font='bold 15px monospace';g.globalAlpha=.84+.16*rand();g.fillText(c,0,0);
  }else if(c!==' '){
   const trace=new Path2D(watchPen[c][1]);
   g.translate(0,-13);
   g.lineWidth=(hand===0?1.31:1.58)+.21*rand();g.globalAlpha=.82+.16*rand();g.stroke(trace);
   g.translate(.3,.31);g.lineWidth=.67;g.globalAlpha=.38;g.stroke(trace);
  }
  g.restore();g.translate(width(c),0);
 }
 g.restore();
}

function salInscription(loft=p.bellPost.chart==='loft'){
 return ['Dear Sal,',...(loft?['I used to see a sliver of light','in the shutters on our way in.','Now I know who was up late.']:
  ['I never saw him take his place.','I’d look up from the tables,','and there he was.']),
  'I’ll look out for you, too.','Rowan'];
}
// A drypoint drawing in the blank space on the back of a coastal chart.
// Draw both versions on demand. No canvas or pixels go into the save.
function salChartPaper(loft){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=2048;
 const g=canvas.getContext('2d'),rand=seeded('Rowan · from the chart room');
 const pen='#2c2730',stock='#ead5a5',umber='#9f5d3a';
 function line(x,y,a,b,c,w=1){
  g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();
 }
 function dot(x,y,r,c){
  g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
 }
 function path(d,fill,stroke,w=1){
  const p=new Path2D(d);
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
 }
 function text(t,x,y,f,c=pen){g.fillStyle=c;g.font=f;g.fillText(t,x,y)}
 function ship(x,y,scale){
  g.save();g.translate(x,y);g.scale(scale,scale);
  path('M-170 3L-137 -12L-110 -14L-94 -28L-53 -29L-49 -40L4 -39L16 -24L102 -22L124 -12L158 -11L163 7L113 17L-97 20L-124 11Z',pen,stock,2);
  for(let i=0;i<8;i++){
   const a=-91+i*24;
   g.fillStyle=i%3?'#795849':'#ba8155';g.fillRect(a,-19,22,29);
   for(let j=0;j<5;j++)line(a+4*j,-17,a+4*j,8,pen,1.5);
   line(a,-19,a+19,-19,stock,2);
   line(a,3,a+19,3,pen,4);
  }
  for(let i=0;i<5;i++)line(-48+i*9,-34,-42+i*9,-34,stock,3);
  for(let i=0;i<3;i++)line(-145+i*11,-6,-139+i*11,-6,'#fff3c9',4);
  line(-17,-39,-17,-62,pen,3);line(-22,-53,-11,-53,pen,2);
  for(let i=0;i<4;i++)line(111,-8+i*5,152,-8+i*5,'#cb9568',2);
  g.restore();
 }
 for(const back of [false,true]){
  g.save();g.translate(0,back?1024:0);g.scale(1,1024/600);
  const wash=g.createLinearGradient(0,0,1024,380);
  for(const [t,c] of [[0,'#ae8a60'],[.15,stock],[.49,'#dec59d'],[.51,'#eddcb9'],[.92,'#dbc298'],[1,'#a7865b']])wash.addColorStop(t,c);
  g.fillStyle=wash;g.fillRect(0,0,1024,600);
  g.strokeStyle=umber;g.lineWidth=2;g.strokeRect(43,28,938,542);
  if(back){
   for(let i=0;i<23;i++)line(55+i*41,28,55+i*41,570,'#56523d48');
   for(let i=0;i<13;i++)line(43,52+i*41,981,52+i*41,'#56523d48');
   for(let i=1;i<7;i++){
    g.beginPath();g.arc(757,296,32*i,0,Math.PI*2);g.strokeStyle='#77423190';g.lineWidth=2;g.stroke();
   }
   for(let i=0;i<64;i++){
    const a=i*Math.PI/32,d=i%4?185:170;
    line(757+Math.cos(a)*d,296+Math.sin(a)*d,757+193*Math.cos(a),296+193*Math.sin(a),umber);
   }
   for(let i=0;i<190;i++)dot(60+899*rand(),45+500*rand(),rand()**3*3+.5,'#44493995');
   path('M64 393L240 263L408 299L626 137L755 295L848 212L946 248',null,umber,3);
   text('VERDANT GATE',685,332,'bold 23px monospace',umber);
   text('07  /  DRIFT-23',748,549,'bold 23px monospace');
   g.save();g.translate(75,93);g.rotate(-.054);
   g.fillStyle='#eedbb3ed';g.fillRect(-7,-31,595,447);
   salInscription(loft).forEach((t,j)=>{
    const width=[...t].reduce((n,c)=>n+(watchPen[c]?.[0]??8)+1,0);
    signWatchLine(g,t,j===5?335:18,42+j*64,Math.min(559,width*(j===5?3.1:2.36)),j===5?47:35,3,rand);
   });
   path('M324 379Q443 346 554 371',null,pen,2);
   g.restore();
  }else{
   g.save();g.beginPath();g.rect(61,46,902,435);g.clip();
   const night=g.createLinearGradient(0,50,0,481);
   night.addColorStop(0,'#272635');night.addColorStop(.56,'#655260');night.addColorStop(1,'#d59969');
   g.fillStyle=night;g.fillRect(61,46,902,435);
   for(let j=0;j<6400;j++){
    const x=54+rand()*909,y=45+rand()*440;
    line(x,y,x+4+rand()*39,y-3-6*rand(),j%4?'#1f152b3b':'#ffedbf45',1+rand());
   }
   for(let j=0;j<240;j++)dot(60+rand()*906,45+rand()*394,.5+rand()**3*2,'#fff2d9c9');
   if(loft){
    // The shutters overlook Bellwether's lit freight siding.
    path('M230 425V369H309V351H428V397H616V360H742V451Z','#3b3039');
    for(let j=0;j<36;j++)line(286+13*j,408,292+13*j,408,j%4?stock:umber,4);
    for(let j=0;j<4;j++)line(666+10*j,360,666+10*j,311,pen,5);
    line(588,315,742,305,pen,8);line(588,315,667,277,pen,3);
    line(667,277,667,316,pen,6);line(608,314,608,357,pen,3);
    path('M589 357H627L620 375H596Z',pen,stock,2);
    dot(667,277,4,'#ffe1a2');
    ship(537,260,.84);
    for(let i=0;i<2;i++){
     g.save();g.translate(i?1004:20,0);if(i)g.scale(-1,1);
     path('M0 0H290L242 241L276 600H0Z',pen,'#bd8d67',6);
     for(let j=0;j<12;j++){
      const y=42*j;
      line(0,y,243,y+26,'#796052',7);
      line(0,y+6,243,y+32,'#120f1b',5);
     }
     g.restore();
    }
    path('M60 428L968 415L980 500H60Z',pen,stock,3);
   }else{
    g.save();g.translate(355,251);g.rotate(-.16);ship(0,0,1.48);g.restore();
    path('M36 278Q289 434 535 426Q887 420 990 213L998 516H40Z',pen,stock,5);
    path('M87 40L211 407L251 419L138 40Z',pen,'#976e55',4);
    for(let i=0;i<17;i++)line(342+18*i,458,342+18*i,i%4?447:437,stock,2);
   }
   const x=loft?381:710,y=loft?181:237;
   g.save();g.translate(x,y);g.rotate(-.18);
   path('M-70 1L-26 -7L8 -9L28 -35L39 -34L33 -7L65 -5L51 5L22 9L-27 7Z',pen,stock,2);
   g.restore();
   const glow=g.createRadialGradient(x,y,0,x,y,75);
   glow.addColorStop(0,'#fff9cb');glow.addColorStop(.17,'#ffc44c99');glow.addColorStop(1,'#ffaf3100');
   dot(x,y,75,glow);dot(x,y,8,'#fffcea');
   line(x-50,y,x+50,y,'#ffeca4',2);line(x,y-32,x,y+32,'#ffeca4',2);
   g.restore();
   text('FOR SAL   /   '+salPictures[loft?'loft':'wing'].caption.toUpperCase(),73,540,'bold 29px monospace');
   text('R.Q.',835,541,'italic 44px Georgia,serif',umber);
  }
  for(let i=0;i<19000;i++){
   const x=rand()*1024,y=rand()*600;
   g.fillStyle=i%2?'#54352628':'#fff1c826';g.fillRect(x,y,1+rand()*5,1);
  }
  line(509,0,509,600,'#32131433',4);line(514,0,514,600,'#fff8e34a',2);
  g.restore();
 }
 return canvas;
}
