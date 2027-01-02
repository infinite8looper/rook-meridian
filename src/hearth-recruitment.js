'use strict';

// These conversations take place before flight. The pilot can step away from
// either counter and return to the same line, even after loading the game.
const hearthMeetings={
  bar:[
    ['Olin Marr','The woman by the window is Kade. Take your change with you, pilot. Last man who left money on my counter never came back for it.'],
    ['Elias Rook','You work the patrol desk? The hospital says I need a local address before they’ll tell me anything about my passenger.'],
    ['Kade','I work missing freight. That wristband is from the Haven shuttle. What was your passenger’s name?'],
    ['Elias Rook','Silas Lonner. We weren’t on my ship when it happened. I’d just signed over the load. He was reaching for his pen.'],
    ['Kade','Then you’re the man who got him onto the shuttle. The rescue sheet had your thumbprint where a signature should have been.'],
    ['Elias Rook','Somebody was holding a dressing on his mouth. Might have been me.']
  ],
  outfit:[
    ['Kade','Mind the step. The deck plate comes up with your boot if you catch the corner. I put in for a new one when I was a cadet.'],
    ['Elias Rook','That your ship under the crane?'],
    ['Kade','Motor pool’s. Waylark, one serviceable gun, no clearance for a jump. I picked her because I know which mechanic put the engine back in.'],
    ['Elias Rook','And what do I owe that mechanic?'],
    ['Kade','A circuit with Ellis Ward. Three civilian boats, food and medical freight. Meet Ward above the docking ring. His transport captains decide when they’re ready to go.']
  ]
};
const hearthConcerns={
  lonner:{ask:'Can you get word to Lonner?',answer:'I can leave your name with the night nurse. My mother used to work that desk. If a patient squeezed her hand she wrote down the time, even when the doctors weren’t asking.',returnLine:'I left a pencil and paper by his bed. The nurse said she’d call us the minute he could hold it.',callback:'Remember the pencil I left by Lonner’s bed? The nurse found a list in his handwriting. All names. Rook, when you see him, ask him where he got them.'},
  ship:{ask:'Do you have work for someone without a ship?',answer:'I did my first six months on loaners. I still remember sitting in the dispatch hall with my helmet on my lap, hoping the next name off the board was mine. Come see me at Equipment.',returnLine:'I signed for the engine myself. When you bring her back you can sign the log under my name.',callback:'The mechanic brought me the Waylark’s log. Saw your name under mine. He’s stopped calling her my loaner.'}
};

const hearthCounterLines={
  waiting:['Equipment clerk','Officer Kade hasn’t left a requisition. She usually gets her coffee downstairs.'],
  concern:['Kade','What do you need first, Rook?'],
  offer:['Kade','Raiders keep hitting his convoys, and Ward wants a second pair of eyes. The Waylark is yours for the run. It pays, and the ward can reach you on my channel.']
};

function beginHearthRecruitment(){
 hearthSeated.preload();
 motorCast.preload(['fitter']);
  p.port='Manhattan';
  p.recruitment={bar:0,outfit:0,room:'bar',barPlace:'entrance'};
  hearthBarVisit=null;
  stationPage('bar');
}

// Derive these prompts from the interaction itself. A skipped conversation,
// an old checkpoint and a return from another room need the same next step.
function hearthBrief(){
 const r=p.recruitment,invited=Object.hasOwn(hearthConcerns,p.hearthConcern);
 if(r.patrons)return 'Return to the arrivals bar when you’re ready to '+(invited?'meet Kade at Equipment.':'ask about the ward.');
 if(r.room==='outfit'){
   if(!invited)return 'Go to the bar to find Kade. She can sign out a ship for you.';
   if(r.outfit===hearthMeetings.outfit.length)return 'Ask to see the assignment. Ellis Ward needs an escort for three freighters.';
   if(r.outfit>hearthMeetings.outfit.length)return 'Borrow the Waylark to escort three freighters with Ellis Ward. Accept or come back later.';
   return 'Continue with Kade to arrange a loaner. Inspecting the ship is optional.';
 }
 if(invited){
   if(r.outfit>hearthMeetings.outfit.length)return 'Ward’s escort job is still open. Meet Kade at Equipment to accept it.';
   return p.hearthConcern==='lonner'?'Kade can get hospital calls to you on duty. Meet her at Equipment about a loaner.':'Follow Kade to Equipment to see which ship she can lend you.';
 }
 if(r.bar>=hearthMeetings.bar.length)return 'Kade handles missing freight. Ask about Lonner or a ship. Either way, you can hear her offer.';
 if(r.barPlace==='entrance')return 'Ask the bartender who’s sitting at the last table.';
 if(!r.bar)return 'Walk to Kade’s table by the window overlooking admissions.';
 if(r.barPlace==='aisle')return 'Sit with Kade to find a way to stay in touch with the ward.';
 return 'Tell Kade about Silas Lonner and the evacuation from Haven Seven.';
}

function wardBrief(){
 if(p.port)return 'Launch to meet Ellis Ward above Hearth. The Waylark is on loan for his convoy escort.';
 if(p.mission.meeting?.met)return flight.autoMode==='formation'&&getE(flight.auto)?.isarGuide?
   'On Ward’s wing · Listen to his briefing.':'Stay with Ward · Objective (N) → Formation (F4)';
 if(flight.auto!=null&&getE(flight.auto)?.isarGuide)return 'Closing on Ward · He’ll call within 240 m.';
 return 'Objective (N) → Go To (F2) · Close to 240 m.';
}

// The first trip should be flyable directly from Orders. Recompute the
// action at press time so a late tap cannot cancel formation or start a dock.
function wardControl(st){
 if(!st||mode!=='flight'||p.slot!=='classic'||p.mission?.source!=='story'||p.mission.index!==0||
    p.mission.system!==p.system||transit||warp||flight.sequence||flight.dockingWait)return;
 const e=obj();
 if(!e||e.dead)return;
 const buttonFor=(command,label,auto)=>{
  if(flight.auto===e.id&&flight.autoMode===auto)return;
  if(target()!==e)return {label:'Select '+DisplayNames.text(e.name),action:'wardhelm:KeyN/'+e.id};
  return {label,action:'wardhelm:'+command+'/'+e.id};
 };
 if(st.kind==='meet'&&e.isarGuide)return p.mission.meeting?.met?
  buttonFor('F4','Join Ward’s formation','formation'):buttonFor('F2','Go To Ward','goto');
 if(st.kind==='incident'){
  const state=p.mission.isar;
  if(state?.phase==='approach'&&e.isarRole==='cruiser')return buttonFor('F2','Go To Isar','goto');
  if(state?.phase==='lane'&&e===isarLaneEntry(state.leg))return buttonFor('F3','Dock with convoy lane','dock');
 }
 if(st.convoy&&p.mission.convoy?.phase==='form'&&e.freightSlot!=null){
  if(flight.autoMode==='formation'&&getE(flight.auto)?.freightSlot!=null)return;
  return buttonFor('F4','Join '+DisplayNames.text(e.name),'formation');
 }
}
function wardHelm(key){
 if(mode==='flight'&&wardControl(step())?.action==='wardhelm:'+key)keyFlight(key.split('/')[0],{});
}

function recruitmentPage(tab,question=null){
  const r=p.recruitment;
  const room=tab==='outfit'?'outfit':'bar';
  r.room=room;lastPortTab=room;
  if(room!=='bar')delete r.patrons;
  if(r.patrons){
    setBackdrop('menu');ui.className='';ui.innerHTML='<section class="panel"><header class="viewhead"><div><span class="eyebrow">Hearth spaceport</span><h1>Arrivals bar</h1></div>'+button('Flight menu','pause','smallBtn')+'</header><div class="panelmain"><p>'+esc(controlText(hearthBrief()))+'</p>'+quietBarBody()+'</div></section>';ensurePadFocus();save();return;
  }
  const bar=room==='bar',invited=Object.hasOwn(hearthConcerns,p.hearthConcern);
  const concern=invited&&hearthConcerns[p.hearthConcern];
  if(!bar&&invited)r.visitedBay=true;
  const pageNumber=r[room];
  // Earlier pilots already stood at the counter or had reached Kade.
  const place=r.barPlace||((r.bar||invited)?'booth':'counter');
  const script=hearthMeetings[room];
  let speaker,line,actions;
  if(bar&&place==='entrance'){
    speaker='Arrivals bar';line='My ship went down with Haven Seven. I can’t collect for our cargo until Silas Lonner wakes up. The nurse needs somewhere to call. That last table overlooks the admissions door, but it’s taken.';
    actions=button('Walk to the counter','hearth:next','act primary')+button('Skip conversation','hearth:skip','smallBtn');
  }else if(bar&&place==='aisle'){
    speaker='The last table';line='A patrol badge. If Kade puts me on a duty roster, the night nurse can reach me even when I’m flying.';
    actions=button('Sit with Kade','hearth:next','act primary')+button('Skip conversation','hearth:skip','smallBtn');
  }else if(!bar&&!invited){
    [speaker,line]=hearthCounterLines.waiting;
    actions=button('Go to the bar','dock:bar','act primary');
  }else if(pageNumber<script.length){
    [speaker,line]=script[pageNumber];actions=button(bar&&place==='counter'?'Walk to Kade’s table':'Continue','hearth:next','act primary')+
      button('Skip conversation','hearth:skip','smallBtn');
  }else if(bar&&!invited){
    [speaker,line]=hearthCounterLines.concern;
    actions=Object.entries(hearthConcerns).map(([id,c])=>button(c.ask,'hearth:'+id)).join('');
  }else if(bar){
    speaker='Kade';line=concern.answer;
    actions=button('Meet Kade at Equipment','dock:outfit','act primary');
  }else if(pageNumber===script.length){
    speaker='Kade';line=concern.returnLine;actions=button('Ask to see the assignment','hearth:next','act primary');
  }else{
    [speaker,line]=hearthCounterLines.offer;
    actions=button('Accept the convoy assignment','hearth:accept','act primary')+button('Come back later','dock:bar');
  }
  if(bar&&(['entrance','aisle'].includes(place)||invited))actions+=button('Talk to other patrons','hearth:residents','smallBtn');
  if(bar)showHearthBar(place,speaker,line);
  else showMotorPool(speaker,line);
  if(bar&&place==='booth')actions+=button(r.watchingWard?'Return to Kade':'Look out at admissions','hearth:window','smallBtn');
  if(!bar&&invited){
    const views={bench:['Return to bench','Return to the handover'],pair:['Close-up','Watch Rook and Kade exchange the tag'],airframe:['Airframe','Walk around the Waylark'],
      gun:['Fitted gun','Inspect the fitted gun'],tag:['Ignition key','Examine the loaner tag']};
    for(const [id,[label,title]] of Object.entries(views))actions+=button(label,'hearth:view-'+id,'smallBtn',title,id===(r.bayView||'bench'));
  }
  ui.className=bar&&place==='booth'?'hearth-meeting window-table':'hearth-meeting';
  ui.innerHTML='<header class="hearth-top hearth-brief"><div><span class="eyebrow">Hearth spaceport</span><h1>'+
    (bar?'Arrivals bar':'Equipment bay')+'</h1><p aria-live="polite">'+esc(controlText(hearthBrief()))+'</p></div><nav>'+button(bar?'Equipment':'Bar',bar?'dock:outfit':'dock:bar','smallBtn')+
    button('Flight menu','pause','smallBtn')+'</nav></header><section class="hearth-dialogue"><span class="eyebrow">'+esc(speaker==='Olin Marr'?'Olin Marr · Bartender':speaker)+
    '</span><p>'+esc(line)+'</p>'+(!bar&&invited?'<strong class="hearth-inspection-readout" aria-live="polite"></strong>':'')+
    '<div class="actions">'+actions+'</div></section>';
  if(!bar&&invited)hearthInspectionReadout(r.bayView||'bench');
  ensurePadFocus();
  if(bar&&(place==='entrance'||place==='aisle'))AudioDeck.stopVoice();
  else if(question&&bar){
    // Bind the exchange to this visit. Returning to a save or the table
    // repeats only the answer, and leaving the room cancels the queue.
    const exchange=[{speaker:'Elias Rook',line:question},{speaker,line}];
    hearthBarVisit.exchange=exchange;
    AudioDeck.playConversation('Elias Rook',exchange);
    syncHearthSpeech(hearthBarVisit);
  }else AudioDeck.speak(line,speaker);
  save();
}

function hearthInspectionReadout(view){
  ui.className='hearth-meeting motor-pool-visit'+(view==='bench'?'':' hearth-inspecting')+(view==='pair'?' hearth-handover':'');
  const readout=ui.querySelector('.hearth-inspection-readout');
  if(!readout)return;
  const mount=weaponMounts().find(m=>!m.key.startsWith('t')),gun=mount&&U.guns[mount.index];
  if(view==='airframe')readout.textContent=ship().name+' · '+holdSize()+' cargo units';
  else if(view==='gun')readout.textContent=gun?mount.label+' · '+gun.name+' · '+gun.range+' m':'Unoccupied hardpoint';
  else if(view==='pair')readout.textContent='Rook and Kade · Equipment bay';
  else if(view==='tag')readout.textContent='Hearth motor pool · Ignition key W 01';
}

function hearthAction(action){
  const r=p?.recruitment;
  if(!r||mode!=='station')return;
  const room=r.room,bar=room==='bar',invited=Object.hasOwn(hearthConcerns,p.hearthConcern);
  const length=hearthMeetings[room].length;
  if(bar&&action==='residents'){
    r.patrons=true;AudioDeck.stopVoice();stationPage('bar');return;
  }
  if(bar&&action==='residents-back'){
    delete r.patrons;stationPage('bar');return;
  }
  if(r.patrons||!bar&&!invited)return;
  if(!bar&&action.startsWith('view-')){
    const view=action.slice(5);
    if(['bench','pair','airframe','gun','tag'].includes(view)){
      r.bayView=view;
      hearthInspectionReadout(view);
      for(const control of ui.querySelectorAll('[data-action^="hearth:view-"]'))control.disabled=control.dataset.action===('hearth:'+action);
      renderMotorPool(0);save();
    }
    return;
  }
  if(bar&&action==='window'&&hearthBarVisit?.place==='booth'){
    r.watchingWard=!r.watchingWard;
    if(r.watchingWard)hearthBarVisit.age=Math.max(hearthBarVisit.age,2.55);
    const toggle=ui.querySelector('[data-action="hearth:window"]');
    if(toggle)toggle.textContent=r.watchingWard?'Return to Kade':'Look out at admissions';
    renderHearthBar(0);save();return;
  }
  r.watchingWard=false;
  if(!bar)r.bayView=invited&&(action==='skip'||r.outfit+1>=length)?'pair':'bench';
  if(bar&&action==='next'&&r.barPlace==='entrance')r.barPlace='counter';
  else if(bar&&action==='next'&&r.barPlace==='aisle')r.barPlace='booth';
  else if(action==='next'&&r[room]<length+(bar?0:1)){
    r[room]++;
    if(bar&&r.bar===1)r.barPlace='aisle';
  }else if(action==='skip'&&r[room]<length){
    r[room]=length;if(bar)r.barPlace='booth';
  }
  else if(bar&&r.bar===length&&!invited&&Object.hasOwn(hearthConcerns,action)){
    p.hearthConcern=action;
    log('Arrivals bar · '+hearthConcerns[action].ask+' '+hearthConcerns[action].answer);
    recruitmentPage('bar',hearthConcerns[action].ask);return;
  }else if(action==='accept'&&!bar&&r.outfit>length){
    AudioDeck.stopVoice();
    startMission('story',0);
    return;
  }else return;
  stationPage(room);
}

function hearthLogEntry(){
  const concern=Object.hasOwn(hearthConcerns,p.hearthConcern)&&hearthConcerns[p.hearthConcern];
  if(p.slot!=='classic')return '';
  if(!concern&&!p.recruitment)return '';
  const record='<article class="card"><h3>Haven Seven</h3><p>My ship is gone. Silas Lonner, my trading partner, was hurt in the evacuation. Dr Ilyan needs a local address so the hospital can reach me. Until Silas wakes up, I can’t collect for the cargo.'+
    (concern&&!p.recruitment?' I signed for Kade’s loaner. Now the hospital can reach me through Ward’s convoy roster.':'')+'</p></article>';
  if(!concern)return record;
  const lines=[...hearthMeetings.bar,hearthCounterLines.concern,['Elias Rook',concern.ask],['Kade',concern.answer]];
  const r=p.recruitment;
  if(!r||r.visitedBay){
    lines.push(...hearthMeetings.outfit.slice(0,r?r.outfit+1:undefined));
    if(!r||r.outfit>=hearthMeetings.outfit.length)lines.push(['Kade',concern.returnLine]);
    if(!r||r.outfit>hearthMeetings.outfit.length)lines.push(hearthCounterLines.offer);
  }
  return (r||p.chapter===0?record:'')+'<details class="section"><summary>Hearth · Meeting Nami Kade</summary>'+
    lines.map(([speaker,line])=>'<p><b>'+esc(speaker)+'</b> '+esc(line)+'</p>').join('')+'</details>';
}
