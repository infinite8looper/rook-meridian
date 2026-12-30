// Mission one resumes on the landing pad. The receipt and reply belong to the
// pilot so the next chapter can remember the conversation after a reload.
const wardReplies = {
  warn: {
    label: 'Tell me next time.',
    answer: 'Fair. Next time I ask you to cover a transport, you get the same briefing as the captain. Even if it costs me a pilot.',
    callback: 'A promise is a promise, Rook. Ashby is carrying something Intelligence wants. They haven’t told me what. Now you know exactly as much as I do.'
  },
  iona: {
    label: 'Iona, which boat did you leave behind?',
    speaker: 'Iona',
    answer: 'The Wren. I was nineteen. I let the tow go when the light went green. Nobody told me green only meant our end was locked. My brother swam the line across and brought them in. After that we wired a lamp at each end. See those two little bulbs on the switch? He sent me those.',
    callback: 'Iona left two green bulbs in your locker. One for each end. She said you’d understand. I had to ask her what she meant.'
  },
  crew: {
    label: 'Did her crew get a say?',
    answer: 'My daughter pulls second watch on the Alder. She voted yes. I asked her to sit this run out and she told me where I could stick my transfer papers.',
    callback: 'Alder’s second watch sends its regards. My daughter says you’re the first patrol pilot who ever asked what the deckhands wanted.'
  }
};

function wardOnPad() {
  return p?.slot === 'classic' && p.port === 'Pittsburgh' && p.mission?.source === 'story'
    && p.mission.index === 0 && p.mission.landingBrief === 'alder';
}

function foundrySearchOrders(){
 const lost=foundryFreighters.slice(1).map(e=>e.name).filter(name=>
  p.foundryWrecks?.[name]||p.mission?.foundryMissing?.includes(name));
 return Object.fromEntries(lost.map(name=>{
  const record=p.foundryWrecks?.[name],orders={...record?.fixes};
  if(record?.watch?.lost)orders.tenderLost=true;
  else if(record?.watch?.checked.length===2)orders.marked=true;
  return [name,orders];
 }));
}
function foundryRescueNote(){
 const orders=p.foundrySearch??foundrySearchOrders();
 if(!Object.keys(orders).length)return '';
 const slips=Object.entries(orders).map(([name,fixes])=>{
  if(fixes?.tenderLost||fixes?.marked){
   const sent=fixes.bow&&fixes.stern?'both beacons':fixes.bow?'your bow fix':fixes.stern?'your stern fix':'last position only';
   return name+' · '+sent+(fixes.tenderLost?'. Tender lost. The yard has the orders.':'. Both sections marked. No word yet from inside.');
  }
  if(fixes?.bow&&fixes.stern)return name+' · both beacons. The rescue boat is following the line you gave them.';
  if(fixes?.bow||fixes?.stern)return name+' · the boat has your '+(fixes.bow?'bow':'stern')+' fix. They’re sweeping for the other half.';
  return name+' · last position only. A boat answers on the yard channel.';
 });
 return '<p>Iona comes down the Alder’s ramp with the second watch. She waits at the rescue desk while the dispatcher reads back the search orders.</p>'+
  slips.map(s=>'<p>'+esc(s)+'</p>').join('');
}

function foundryPatrolBrief(){
 const m=p.mission;
 if(wardOnPad()){
  if(!p.wardReply)return (mode==='station'&&lastPortTab==='concourse'?'Read to the end of the page and':'Go to the Concourse and')+' answer Ward before launch.';
  return 'Launch to help Ward search the approaches for the raiders.';
 }
 if(p.port)return 'Launch and return to Ward’s search patrol above Foundry.';
 const following=flight.autoMode==='formation'&&getE(flight.auto)?.patrolRole==='ward';
 if(!m.patrol?.met)return following?'Joining Ward · Close to 260 m':'Objective (N) → Formation (F4) · Close to 260 m';
 return following?'Hold formation · Stay within 650 m of Ward':'Stay within 650 m of Ward · Objective (N) → Formation (F4)';
}

// Share the pilot's next action between Orders, Pause and the log. The
// distress signal becomes a hostile objective when the patrol breaks off.
function patrolHint(st){
 const m=p.mission,s=m.patrol;
 if(st.kind==='sweep')return foundryPatrolBrief();
 if(p.port)return 'Launch to rejoin the patrol.';
 if(st.homeward){
  if(s?.wardDiverted)return 'Ward has peeled off · Objective (N) → Dock (F3) at Foundry';
  return flight.autoMode==='formation'&&getE(flight.auto)?.patrolRole==='ward'?'Holding formation · Foundry inbound':'Select Ward → Formation (F4) · Return to Foundry';
 }
 if(st.kind==='assault')return depotHint();
 if(st.kind==='rescue'){
  const name=st.prison?'Cinder 19':'Kestrel Four';
  if(m.rescueEngaged){
   const craft=world.find(e=>e.rescue&&!e.dead);
   const hull=craft?' · hull '+Math.ceil(craft.health):'';
   return 'Protect '+name+hull+' · Objective (N) · '+m.n+'/'+st.count+' cleared';
  }
  if(st.prison&&flight.autoMode==='formation'&&getE(flight.auto)?.patrolRole==='ward')return 'Stay with Ward to Cinder 19 · He’ll call the break';
  return 'Intercept '+name+' · Objective (N) → Go To (F2)';
 }
 if(st.kind==='search'){
  if(s?.heard)return 'Distress call · Listen for the pilot’s position';
  const fix=obj();
  if(s?.outerSweep?fix&&dist(flight.pos,fix.pos)<4800:s?.swept)return 'In range · Listen for a signal near the broken towers';
  return 'Lead Ward to the broken towers · Objective (N) → Go To (F2)';
 }
 if(st.kind==='statement'||st.kind==='relief'){
  const report=st.kind==='statement',ship=patrolActor(report?'kestrel':'cinder');
  if(!ship||dist(flight.pos,ship.pos)>900)return 'Close to 900 m · Objective (N) → Go To (F2)';
  return report?'Hold within 900 m · Kestrel Four is sending her last fix · No key needed':'Hold within 900 m · Wait for Cinder’s damage report · No key needed';
 }
 return '';
}

function wardBriefingBody() {
  const reply = Object.hasOwn(wardReplies, p.wardReply) && wardReplies[p.wardReply];
  const response = reply
    ? '<p><b>Rook</b> “' + esc(reply.label) + '”</p><p><b>' + esc(reply.speaker || 'Ward') + '</b> “' + esc(reply.answer) + '”</p>'
    : '<div class="actions">' + Object.entries(wardReplies).map(([id, line]) => button(line.label, 'wardreply:' + id)).join('') + '</div>';
  return '<article class="leftcard"><span class="eyebrow">Landing pad · USV Alder</span><h2>Freight money</h2>' +
    (wardOnPad()?'<p><b>Escort payment received · '+num(p.mission.advancePaid||0)+' cr</b></p>'+
      '<p>'+esc(foundryPatrolBrief())+'</p>':'')+
    '<p>The captain counts the sealed freight cases as they come off the ramp. Ward gives her a receipt. She tears the patrol insignia off the top before she signs.</p>' +
    foundryRescueNote()+
    '<p><b>Captain</b> “We said one trip, Ellis. Next week this is a flour boat again.”</p>' +
    '<p><b>Rook</b> “She knew they’d come. You paid her to draw them out?”</p>' +
    '<p><b>Ward</b> “Someone’s been selling convoy schedules. Only three desks got this one. The Alder gets her hazard pay and you get yours.”</p>' +
    '<p>Ward lays a search chart beside the receipt. The other wings have the far side of Foundry. He needs Rook on the near side to find where the raiders came from.</p>' +
    '<p>Iona, a deckhand on the second watch, lifts the switch cover. Two green bulbs sit underneath. Rook recognizes her voice from the lane.</p>' +
    response + (reply ? '<p><b>Ward</b> “Get your ship squared away. The search wings are assembling outside the debris field. Meet me up there when you’re ready.”</p>' : '') + '</article>';
}

function answerWard(id) {
  if (!wardOnPad() || mode !== 'station' || p.wardReply || !Object.hasOwn(wardReplies, id)) return;
  p.wardReply = id;
  log('Foundry landing pad · Rook asked Ward: ' + wardReplies[id].label);
  save();
  stationPage('concourse');
  AudioDeck.speak(wardReplies[id].answer, wardReplies[id].speaker || 'Ward');
}

function patrolAnchor(stage) {
  const port = world.find(e => e.name === 'Pittsburgh');
  if(stage.prison&&p.mission?.patrol?.outerSweep)return V.add(port.pos,cinderDistressOffset);
  return V.add(port.pos,stage.kind==='assault'&&p.mission?.assault?.rally?depotFieldOffset:stage.offset);
}

function rescueScale(stage){
  return stage.prison&&p.mission?.patrol?.outerSweep?13:stage.scale;
}

function buildRescue(stage) {
  const pos = patrolAnchor(stage);
  const mission = p.mission;
  const craft = add('escort', stage.targetName, V.add(pos, [0,0,mission.rescueDistance || 0]), {
    model: stage.model, scale: rescueScale(stage), r: stage.radius, mission: true,
    rescue: true, vesselClass:stage.prison?'Prison transport':'Search patrol', prisonTransport:!!stage.prison, health: mission.rescueHull ?? stage.health, maxHealth: stage.maxHealth??stage.health,
    vel: [0, 0, 0], yaw: 0
  });
  if(stage.prison&&mission.foundryRevision>=5)fitCinderBatteries(craft);
  if(mission.patrol?.outerSweep){
    if(stage.survivor){craft.rescueDeflector=true;craft.shield=36;craft.shieldType='balanced'}
    return buildPatrolIntercept(stage,craft);
  }
  if (mission.rescueEngaged) return spawnRescueWave(stage, craft);
  return craft;
}

function fitCinderBatteries(craft){
  if(!craft||craft.prisonBatteries)return;
  const gun=U.guns.findIndex(g=>g.registry==='Prison liner turret');
  Object.assign(craft,{prisonBatteries:true,pilotLevel:10,shield:0,gunSlots:0,gunIndex:gun,turretLoadout:Array(5).fill(gun),
    faction:'Liberty Police, Inc.',vesselClass:'Prison liner'});
}

function spawnRescueWave(stage, craft) {
  const m=p.mission,end=m.intercept?.reserve?stage.count:stage.waveEnds.find(limit=>limit>m.n);
  const contacts=m.rescueContacts??=Object.fromEntries(Array.from({length:m.n},(_,i)=>[i,{lost:true}]));
  let first;
  for(let i=0;i<end;i++){
    const recorded=contacts[i];if(recorded?.lost)continue;
    const live=world.find(e=>e.rescueAttacker&&e.rescueSlot===i&&!e.dead);
    if(live){first??=live;continue}
    const inbound=i>=stage.waveEnds[0],angle=i*2.4+(inbound?.6:0);
    const radius=(inbound?870:420)+(i%3)*80;
    const offset=m.intercept?interceptSpawn(stage,craft,i):[Math.cos(angle)*radius,75+(i%3)*45,Math.sin(angle)*radius];
    const authored=stage.prison&&stage.count===8,pos=V.add(craft.pos,offset);
    const enemy=authored?fitFoundryRogue(pos,i,'prison'):makeEnemy(pos,true,i,stage);
    const difficulty=prefs.difficulty==='Ace'?1.35:prefs.difficulty==='Cadet'?.68:1;
    const hull=U.ships[i%3===1?28:27];
    if(!authored)enemy.model=hull.model;
    if(!authored&&m.intercept){
      // Light pursuit ships carry a pair of service guns. The second section
      // includes a heavier raider with a full nose battery.
      enemy.gunSlots=i===4?3:2;enemy.turretSlots=0;enemy.fitClass=i===4?3:2;
      fitRegionalFighter(enemy,hull,difficulty,i);
    }else if(!authored){enemy.maxHealth=enemy.health=hull.hull*difficulty;enemy.shield=hull.shield*difficulty}
    enemy.yaw=Math.atan2(-offset[0],-offset[2]);enemy.rescueAttacker=true;enemy.rescueSlot=i;
    if(recorded)Object.assign(enemy,recorded);
    first??=enemy;
  }
  return first;
}

function updateRescueCraft(craft, range, dt) {
  if(craft.prisonBatteries&&p.mission.rescueEngaged){
    const raider=nearest(world.filter(e=>e.rescueAttacker&&!e.dead&&!e.fleeing),craft.pos);
    fireTransportCarriages(craft,raider,dt);
  }
  if(p.mission.intercept){updatePatrolIntercept(craft,step(),range,dt);return}
  if (p.mission.rescueEngaged && step().speed) {
    craft.vel = [0,0,step().speed];
    craft.pos = V.add(craft.pos, V.mul(craft.vel,dt));
    p.mission.rescueDistance = (p.mission.rescueDistance || 0) + step().speed * dt;
  }
  if (p.mission.rescueEngaged || range > 800) return;
  p.mission.rescueEngaged = true;
  const first = spawnRescueWave(step(), craft);
  focusId = objectiveId = first.id;
  say(step().distress);
  save();
}

function resetRescue() {
  if(step().patrol){restartPatrol('Rescue failed');return}
  p.mission.n = 0;
  delete p.mission.rescueContacts;
  delete p.mission.rescueHull;
  delete p.mission.rescueEngaged;
  delete p.mission.rescueDistance;
  buildStage(false);
  notify('Rescue failed · distress checkpoint restored');
  save();
}

function releasePatrolShip(craft, stage) {
  // Hand the survivor back to civilian flight so it can reach a real berth.
  if(craft.rescue&&stage.survivor){
    p.mission.patrol.survivor={pos:craft.pos.slice(),health:craft.health};
    craft.patrolRole='kestrel';craft.rescue=false;craft.vel=[0,0,0];
    return;
  }
  if (craft.rescue && !stage.speed) {
    if(stage.prison){
      p.mission.patrol.transport={pos:craft.pos.slice(),health:craft.health,maxHealth:craft.maxHealth,ventAge:p.mission.intercept?.age};
      // progressStage drops the intercept after this handoff. Keep only the
      // calls actually made on the successful run, not an earlier retry.
      const calls=p.mission.intercept;
      p.mission.patrol.cinderSignal={beacon:!!calls?.lamp,bottles:!!calls?.bridgeAir};
      craft.patrolRole='cinder';
    }
    craft.mission = !!stage.prison;
    craft.rescue = false;
    craft.awaitingRepair = true;
    return;
  }
  delete craft.bomber;delete craft.freightSlot;delete craft.rings;delete craft.freighters;
  craft.kind = 'traffic';
  craft.mission = false;
  craft.convoy = craft.rescue = false;
  craft.routeDestination = world.find(e => e.name === 'Pittsburgh').id;
  craft.fire = 3;
}

function wardLogEntry() {
  if (p.slot !== 'classic' || !Object.hasOwn(wardReplies,p.wardReply)) return '';
  return '<details class="section"><summary>Foundry · Conversation with Ellis Ward</summary>' +
    wardBriefingBody() + '</details>';
}

// The same Foundry arrival survives a tab change and Continue. Only a new
// landing brings back the carbon. Older patrols have no saved radio cues.
function cinderReplyDue(){
  const slip=p.cinderSlip;
  return !!slip?.filed&&p.regionalBarArrivals?.Pittsburgh>slip.arrival;
}

function cinderLetter(){
  const slip=p.cinderSlip;
  const source=slip?.beacon?'Bridge transmission · Prisoner at the switch.':'Ward’s flight sheet · Blue lamp sighted. Linden sent round the far side.';
  const mask=slip?.bottles?'By the time the bottles came round I had worn a hole in my glove.':'Count to two between pairs. Long enough to flex my fingers.';
  return '<p><b>Foundry salvage report · Cinder 19</b><br>Lower hull signal · Blue · Automatic</p>'+
    '<p>'+source+'</p>'+
    '<p><b>Correction in pencil · Abel Lusk, prisoner</b></p>'+
    '<p>That switch springs back. I had to keep hitting it with my thumb. Two flashes together so you could tell it from the fire. '+mask+'</p>'+
    '<p>I want that watch on my work card. There’s a test for lamp fitters and I’m one watch short. If you put my name on the board, every yard that takes me on will know which ship I was on.</p>'+
    '<p>They’ll take a patrol signature. I’ll trust you on the name. Just get them to cross out “automatic.”</p>';
}

function cinderReply(){
  return p.cinderSlip.filed==='signed'?
    'The examiner read out the ship’s name. I nearly walked out. Then he handed me a switch with a broken spring. I could have fixed that one in my sleep. I start on the east gantry Monday.':
    'The copy on the wall says “One of the prisoners.” Three of us have claimed it so far. I still owe them a watch for the fitter’s test. The lamp crew gave me Saturday.';
}

function cinderStatus(){
  const slip=p.cinderSlip;
  if(!slip?.filed)return 'Foundry Dispatch has a correction for me to sign. The man who flashed the blue lamp wants the rescue report changed.';
  const filing=slip.filed==='signed'?'I signed for Abel Lusk’s watch. His name is on the yard board.':'I credited a prisoner and kept his name off the yard board.';
  if(slip.read)return filing;
  return filing+(cinderReplyDue()?' His reply is at Foundry Dispatch.':' Check Foundry Dispatch next time I land there.');
}

function cinderReportAvailable(){
  return p.slot==='classic'&&p.chapter>=1&&p.homewardRecorded;
}

function atCinderDesk(){
  return cinderReportAvailable()&&p.system===homeSys&&p.port==='Pittsburgh'&&!p.cinderSlip?.read;
}

function cinderDesk(tab){
  if(!atCinderDesk())return '';
  const due=cinderReplyDue();
  if(tab==='concourse')return due?'<div class="dockbanner">'+button('Cinder 19 · Read the reply at Dispatch','dock:dispatch','act')+'</div>':'';
  if(tab!=='dispatch')return '';
  if(p.cinderSlip?.filed&&!due)return '<p class="leftcard small" role="status">Cinder 19 · Correction filed. Check Dispatch on your next landing at Foundry.</p>';
  const title=due?'A reply on the back of the carbon':'Correct the rescue report';
  const paper=due?'<p>'+cinderReply()+'</p>'+button('Keep the reply in my log','cinder:keep','act'):
    cinderLetter()+'<p class="small">Only a named watch counts toward the test. The yard posts every correction in public.</p>'+
    '<div class="actions">'+button('Credit Abel Lusk by name','cinder:signed','act')+button('Credit an unnamed prisoner','cinder:sealed','act')+'</div>';
  return '<details class="quay-letter"><summary>Cinder 19 · '+title+'</summary>'+paper+'</details>';
}

function cinderAction(key){
  if(mode!=='station'||lastPortTab!=='dispatch'||!atCinderDesk())return;
  if(!p.cinderSlip?.filed&&['signed','sealed'].includes(key)){
    const slip=p.cinderSlip??={};
    slip.filed=key;
    slip.arrival=p.regionalBarArrivals.Pittsburgh;
    log('Cinder 19 · '+cinderStatus());
  }else if(key==='keep'&&cinderReplyDue()){
    p.cinderSlip.read=true;
    log('Cinder 19 · I kept the reply on the back of the carbon.');
  }else return;
  save();stationPage('dispatch');
}

function cinderLog(){
  if(!cinderReportAvailable())return '';
  return '<details class="quay-letter"><summary>Cinder 19 · The blue lamp</summary><p>'+cinderStatus()+'</p>'+
    (p.cinderSlip?.filed?cinderLetter():'')+
    (p.cinderSlip?.read?'<p><b>On the back of the carbon</b></p><p>'+cinderReply()+'</p>':'')+'</details>';
}
