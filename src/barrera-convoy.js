'use strict';

const barreraRadio={
 border:['Lane control','Escort flight, the carriers have cleared inspection. Pick them up at the white light beyond our border station.'],
 meet:['Alder','There you are. Rook, see the little red tug under my bridge? My daughter painted it there after you got us into Foundry.'],
 wing:['Iona','I got my own boat, Captain. If you forget and call me down to the engine room, it’s a long walk.'],
 bulbs:['Iona','Rook, did those green bulbs ever get to you? My brother sent another pair for this bridge. He still checks both ends of a tow before he lets go.'],
 watch:['Alder','Ward’s daughter has the second watch again. We let the deckhands hear this contract before we signed. She said you’d ask.'],
 entry:['Kade','Take us in, Captain. Rook, try your cargo scanner on the second ship. Read what the dock put on the manifest.'],
 first:['Alder','First buoy. Both bridges can still see the border lights. My orders say keep the port side of the next lamp.'],
 paper:['Iona','The dock called those boxes instruments. I had to sign for the weight twice. The first clerk wouldn’t put her name on it.'],
 second:['Kade','Second buoy. That skeletal thing on the right used to be a supply depot. The beacon on its roof went dark years ago.'],
 contact:['Iona','I have a return under the third lamp. It’s moving against the drift. Mine!'],
 attack:['Kade','Contacts on both flanks. Border control, two loaded civilian ships under fire at the old depot. Send whoever you have.'],
 relief:['Linden Lead','I hear you. Coming through the gap above the depot. Keep the middle clear for my wing.'],
 clear:['Alder','That was the last one on my board. Resetting the route. Please stay where I can see you.'],
 loss:['Alder','Iona? Switch to the old yard frequency if you can hear me. I’ll keep it open all the way in.'],
 exit:['Kade','Last lamp. Station control, I have your research shipment. Where do you want these people?'],
 hold:['Lane control','Hold off the collars. We lost power to the inner doors. The green lamps are on the emergency circuit.'],
 open:['Lane control','Inner doors cycling. Carriers first, escort follows. Welcome in.'],
 both:['Iona','Two hulls on the arrivals board. Captain, next time you come aboard you can sign my bulkhead, too.'],
 solo:['Alder','One berth will do. I’m leaving that frequency open.']
};

const passageRoute='California Minor → San Diego Border Station';
const passageMarks=[
 ['Pilot light',-8200,1000,13200],['First buoy',-5500,870,13850],
 ['Second buoy',-2850,710,14600],['Third buoy',250,490,14120],
 ['Outer lamp',3750,680,15300],['Last lamp',7600,810,15900]
];
function setupPassage(){
 if(p.system!=='California')return;
 laneRoutePort('San Diego Border Station').pos=[-18000,1200,12000];
 laneRoutePort('Willard Research Station').pos=[11200,800,15000];
 passageMarks.forEach(([name,x,y,z],i)=>add('beacon','Sable Passage · '+name,[x,y,z],{passageMark:i,r:9,scale:4}));
 add('wreck','Harrow supply depot · abandoned loading arm',[20,340,14560],{supplyArm:true,model:34,scale:22,r:65,entry:'California/Harrow depot',loot:'Optical Chips',amount:4});
 const rand=seeded('Harrow depot');for(let i=0;i<46;i++){
  const x=-6400+rand()*14700,side=i%2?1:-1;
  add('rock','Sable Passage debris '+(i+1),[x,720+(rand()-.5)*1200,14400+side*(950+rand()*1400)],{model:i%12,r:14+rand()*23,scale:23,spin:rand()*.055,yaw:rand()*6});
 }
}
function passageState(){return p.mission.passage??={phase:'border',mark:1,age:0,poses:{},lost:[],calls:[],delay:0,wave:0}}
function passageShip(role){return world.find(e=>e.passageRole===role&&!e.dead)}
function passageMark(i){return world.find(e=>e.passageMark===i)}
function passageTarget(){
 const s=passageState(),lead=passageShip('lead');
 if(s.phase==='border'){
  const border=laneRoutePort('San Diego Border Station'),entry=world.filter(e=>e.laneRoute===passageRoute&&e.laneForward).sort((a,b)=>a.laneLeg-b.laneLeg);
  return entry.find(e=>dist(e.pos,border.pos)<dist(flight.pos,border.pos)+350&&dist(e.pos,border.pos)>650)||border;
 }
 if(s.phase==='fight')return world.find(e=>e.passageFoe&&!e.dead)||lead;
 return lead;
}
function passageOrders(){
 const s=passageState(),lead=passageShip('lead'),wing=passageShip('wing');
 if(s.phase==='border')return ['Fly with Kade to the border station.','F3 couples to the marked trade lane.'];
 if(s.phase==='meet')return ['Rendezvous with the two research carriers.','Engage Go To on the transport leader.'];
 if(s.phase==='fight'&&lead)return ['Defend the carriers at the abandoned depot.','Alder '+Math.ceil(100*lead.health/lead.maxHealth)+'% · '+(wing?'Iona '+Math.ceil(100*wing.health/wing.maxHealth)+'%':'Second carrier lost')+' · R selects a hostile'];
 if(s.phase==='hold')return ['Hold outside the research station.','Wait for the freight collars to reopen.'];
 return ['Escort Alder through Sable Passage.',(s.mark<6?passageMarks[s.mark][0]:'Research station approach')+' · select Alder and press F4 to follow'];
}
function passageCall(...keys){passageState().calls.push(...keys)}
function passagePhase(phase){const s=passageState();s.phase=phase;s.age=0;const target=passageTarget();objectiveId=target?.id;if(!focusId||!getE(focusId)||phase==='meet'||phase==='fight'||getE(focusId)?.dead)focusId=objectiveId;save()}
function passageActor(role,name,model,pos,hull,options={}){
 const s=passageState();if(s.lost.includes(role))return;
 const existing=passageShip(role);if(existing)return existing;
 const carrier=role==='lead'||role==='wing',foe=role.startsWith('raider');
 const e=foe?makeEnemy(pos,true,options.passSlot,{enemyName:name,model}):add('traffic',name,pos,{mission:true,scale:carrier?(role==='lead'?19:16):3,r:carrier?39:7});
 Object.assign(e,{passageRole:role,model,maxHealth:hull,health:hull,shield:carrier?120:45,passageFoe:foe,
  faction:foe?'Liberty Rogues':carrier?'Universal Shipping':'Liberty Navy',yaw:1.4,...options,...s.poses[role]});
 return e;
}
function buildPassage(){
 const s=passageState(),start=passageMark(0).pos,moon=laneRoutePort('California Minor');
 passageActor('lead','USV Alder · transport leader',33,start.slice(),460,{yardTug:true,cargo:{Artifacts:14,'Optical Chips':12}});
 passageActor('wing','USV Larch · Iona',32,V.add(start,[55,20,-90]),340,{cargo:{Artifacts:9,'Optical Chips':18}});
 passageActor('kade','Nami Kade · convoy escort',6,V.add(moon.pos,[moon.r+110,40,0]),250,{gunIndex:4,passSlot:2});
 if(s.phase==='fight'){
  const center=passageMark(3).pos;
  for(let i=0;i<(s.wave===2?7:4);i++)passageActor('raider'+i,'Passage raider '+(i+1),i%2?27:28,V.add(center,[(i%2?1:-1)*(270+57*i),-40+33*i,i%2?-285:315]),65,{passSlot:i});
  if(s.relief)for(let i=0;i<2;i++)passageActor('linden'+i,'Linden '+(i?'Two':'Lead'),5,V.add(center,[-640,260+i*45,290+i*95]),200,{passSlot:i+3,gunIndex:4});
 }
 if(s.mineSet&&!s.mineGone&&!world.some(e=>e.passageMine&&!e.dead))add('mine','Disguised proximity mine',V.add(passageMark(3).pos,[-118,8,15]),{mission:true,passageMine:true,life:1e6,owner:'npc',mineSpec:{speed:5,radius:53,damage:52},scale:3,r:5});
 return passageTarget();
}
function savePassage(){
 if(!step()?.barrera||p.system!=='California'||!p.mission.passage)return;
 const s=passageState();for(const e of world)if(e.passageRole&&!e.dead)s.poses[e.passageRole]={pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,health:e.health,shield:e.shield,scanned:e.scanned,scanReport:e.scanReport};
}
function passageOpponent(e){
 const s=passageState();if(s.phase!=='fight')return null;
 if(e.passageFoe){
  if(e.passSlot%3===2)return null;
  return passageShip(e.passSlot%3?'wing':'lead')||passageShip('lead');
 }
 if(['kade','linden0','linden1'].includes(e.passageRole))return world.filter(q=>q.passageFoe&&!q.dead).sort((a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos))[0];
 return null;
}
function movePassageShip(e,dt){
 const s=passageState(),lead=passageShip('lead');
 if(e.passageFoe||s.phase==='fight'&&passageOpponent(e))return false;
 if(e.passageRole==='kade'&&['border','meet'].includes(s.phase)){
  if(updateNpcLane(e,dt))return true;
  if(transit?.lane&&dist(e.pos,transit.e.pos)<370)startNpcLane(e,transit.e);else followWingSlot(e,dt,[45,14,-58]);return true;
 }
 if(!lead)return true;
 if(e===lead){
  if(s.phase!=='travel'||dist(flight.pos,lead.pos)>980){e.vel=[0,0,0];return true}
  const station=laneRoutePort('Willard Research Station'),finish=V.add(station.pos,V.mul(V.unit(V.sub(passageMark(5).pos,station.pos)),station.r+185));
  if(steerPatrol(e,passageMark(s.mark)?.pos||finish,78,dt))s.arrived=true;
 }else{
  const offset=e.passageRole==='wing'?[55,20,-90]:e.passageRole==='kade'?[36,35,100]:[-110,60,-100];
  steerPatrol(e,V.add(lead.pos,offset),e.passageRole==='wing'?98:175,dt);
 }
 return true;
}
function passageLoss(e,credit){
 if(!e.passageRole||!step()?.barrera)return false;
 const s=passageState(),role=e.passageRole;
 if(role==='lead'||role==='kade'){
  const ids=new Set(world.filter(q=>q.passageRole).map(q=>q.id));
  bolts=bolts.filter(b=>!ids.has(b.source)&&!ids.has(b.victim));world=world.filter(q=>!q.passageRole&&!q.passageMine);
  const checkpoint=s.checkpoint;
  delete p.mission.passage;if(checkpoint){Object.assign(passageState(),JSON.parse(checkpoint));passageState().checkpoint=checkpoint}
  buildStage(false);save();notify((role==='lead'?'Transport leader':'Kade’s escort')+' lost · checkpoint restored.',4500);return true;
 }
 s.lost.push(role);delete s.poses[role];
 if(role==='wing'){s.calls=s.calls.filter(key=>barreraRadio[key][0]!=='Iona');passageCall('loss');dropNpcCargo(e)}
 if(e.passageFoe&&credit&&!(p.mission.passageBounties||=[]).includes(role)){p.mission.passageBounties.push(role);p.kills++;p.credits+=85;dropShipEquipment(e);dropRepairSupplies(e);dropNpcCargo(e)}
 if(e.id===objectiveId)objectiveId=passageTarget()?.id;
 if(e.id===focusId)focusId=objectiveId;
 save();return true;
}
function queuePassageBerth(port){
 if(!step()?.barrera||port.name!=='Willard Research Station'||passageState().phase!=='hold')return false;
 flight.berthQueued=true;flight.auto=null;flight.autoMode=null;flight.cruise=false;flight.charge=0;flight.throttle=0;
 notify('Berth request queued · carriers have first clearance');return true;
}
function updatePassage(dt){
 const s=passageState(),lead=passageShip('lead');if(!lead)return;
 s.age+=dt;s.delay=Math.max(0,s.delay-dt);
 if(s.calls.length&&!s.delay){const [speaker,line]=barreraRadio[s.calls.shift()];say(line,speaker,1);s.delay=Math.max(8.5,line.length*.066+2)}
 const close=dist(flight.pos,lead.pos)<740;
 if(s.mineSet&&!s.mineGone&&!world.some(e=>e.passageMine&&!e.dead))s.mineGone=true;
 if(s.phase==='border'){
  const border=laneRoutePort('San Diego Border Station');
  if(dist(flight.pos,border.pos)<1050&&!transit){passageCall('border');passagePhase('meet')}
  else objectiveId=passageTarget().id;
 }else if(s.phase==='meet'&&close){
  passageCall('meet');
  if(p.wardReply==='crew')passageCall('watch');
  if(passageShip('wing'))passageCall(p.wardReply==='iona'?'bulbs':'wing');
  passageCall('entry');passagePhase('travel');
 }else if(s.phase==='travel'){
  if(s.mark===3&&!s.mineSet&&dist(lead.pos,passageMark(3).pos)<850){s.mineSet=true;if(passageShip('wing'))passageCall('contact');buildPassage();save()}
  if(!s.arrived)return;s.arrived=false;
  if(s.mark===1){passageCall('first');if(passageShip('wing'))passageCall('paper')}
  if(s.mark===2)passageCall('second');
  if(s.mark===3){
   savePassage();s.wave=1;s.mark=4;s.phase='fight';s.age=0;passageCall('attack');s.checkpoint=JSON.stringify(s);
   buildPassage();passagePhase('fight');return;
  }
  if(s.mark===5)passageCall('exit');
  if(s.mark===6){passageCall('hold');passagePhase('hold');return}
  s.mark++;save();
 }else if(s.phase==='fight'){
  const foes=world.filter(e=>e.passageFoe&&!e.dead);
  if(!s.relief&&s.age>=19){s.relief=true;passageCall('relief');buildPassage();save()}
  if(s.wave===1&&(foes.length<=1||s.age>=33)){s.wave=2;buildPassage();save()}
  else if(s.wave===2&&!foes.length&&s.relief){passageCall('clear');passagePhase('travel')}
 }else if(s.phase==='hold'&&s.age>=12&&!s.calls.length&&!s.delay&&close){
  if(!s.clearance){s.clearance=true;passageCall('open',passageShip('wing')?'both':'solo');save();return}
  const port=laneRoutePort('Willard Research Station');p.passageArrival=passageShip('wing')?'both':'leader';
  for(const e of world.filter(q=>q.passageRole&&!q.dead)){
   const carrier=e===lead||e.passageRole==='wing';delete e.passageRole;e.mission=false;e.routeDestination=port.id;
   if(carrier)startNpcPortVisit(e,port);
  }
  log(p.passageArrival==='both'?'Sable Passage · Alder and Iona delivered both artifact shipments.':'Sable Passage · Alder delivered the lead shipment. Iona’s carrier was lost.');
  const queued=flight.berthQueued;flight.berthQueued=false;progressStage();
  if(queued)maneuver('dock',port);
 }
}

const passageDeskLines={
 both:['Iona','They gave me a desk copy of the receipt. See where my thumb went through the paper? My first command and I spent half of it gripping a pencil.'],
 leader:['Alder','The board says cargo short, nine units. Her sister is going to call here. Somebody ought to tell her before she reads it off a freight board.'],
 read:['Elias Rook','I took a scan. Those cases held artifacts. I can give you the original reading, with my name and the time on it.'],
 listen:['Elias Rook','There’s room on the back of my flight record. Tell me what happened in your own words. I’ll keep a copy for you.'],
 proof:['Iona','Good. The clerk wanted me to sign for optical chips and nothing else. I’ll keep that reading with my license.'],
 account:['Iona','When that mine came up, Alder called me captain. First time in eleven years at that yard he’s ever called me that. Put that in.'],
 proofLoss:['Alder','Give the reading to her sister. She’d like something in Iona’s hand. That signature at the bottom is hers.'],
 accountLoss:['Alder','I hired her to count washers. She could tell by the sound when a crate was one short. Nobody left in my yard can do it. Write that down.'],
 filed:['Kade','I got your scan and the signed receipt. Somebody changed the freight listing after those ships left port. Now we can show when.'],
 kept:['Kade','I heard the bridge recording. I’ve sent the crew a copy on the yard frequency. You did right by them.']
};
function passageDeskAvailable(){return p.passageArrival&&p.port==='Willard Research Station'&&p.chapter===2}
function passageDeskKey(){
 const both=p.passageArrival==='both';
 if(p.passageReply)return p.passageReply;
 if(!p.passageStatement)return p.passageArrival;
 return p.passageStatement==='read'?(both?'proof':'proofLoss'):(both?'account':'accountLoss');
}
function passageDeskBody(){
 const [speaker,line]=passageDeskLines[passageDeskKey()];
 const actions=p.passageReply?button('Hear the captain’s answer','freightdesk:continue','act primary'):
  p.passageStatement?'':button('Take the crew’s statement','freightdesk:listen','act')+
  (p.passageScanned?button('Countersign the cargo scan','freightdesk:read','act'):'');
 return '<article class="leftcard section"><span class="eyebrow">Freight arrivals · '+esc(speaker)+'</span><h2>The desk copy</h2><p>'+esc(line)+'</p>'+
  actions+button('Listen','freightdesk:replay','smallBtn')+'</article>';
}
function passageDeskAction(key){
 if(mode!=='station'||!passageDeskAvailable())return;
 if(key==='continue'&&p.passageReply){
  p.passageStatement=p.passageReply;delete p.passageReply;
  log(p.passageStatement==='read'?'Research freight · I countersigned my cargo scan and returned the receipt to the crew.':'Research freight · I took the captain’s own account on the back of my flight record.');
 }else if(key!=='replay'){
  if(p.passageStatement||p.passageReply||!['read','listen'].includes(key)||key==='read'&&!p.passageScanned)return;
  p.passageReply=key;
 }
 stationPage('bar');const [speaker,line]=passageDeskLines[passageDeskKey()];AudioDeck.speak(line,speaker);save();
}
