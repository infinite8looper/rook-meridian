'use strict';

const returnCalls={
 departure:['Lane control','Independent escort, Pale Reach Control. You’re clear to launch. Kade is waiting off the outer collar.'],
 charge:['Kade','The custody entry says treason. He signed my flight papers last week. My name is in every file they took from his desk.'],
 range:['Kade','Rook, they’ve got me bracketed. Come back inside three kilometres. I need your guns here.'],
 copy:['Elias Rook','Who else got a copy?'],
 stones:['Elias Rook','A border clerk, two freighters and now three foreign fighters. Somebody went to a lot of trouble for those stones.'],
 launch:['Kade','I’ll take you back by the short crossing. I have the moon on my scope. Come up on my private frequency.'],
 commander:['Kade','I tried to give my commander the convoy report. His desk says he was recalled to Hearth. The woman who drove him to the port says his hands were cuffed.'],
 missing:['Kade','I called the three people who sat beside me in training. Two numbers are disconnected. On the third, a man answered and asked where I was calling from.'],
 ward:['Elias Rook','What about Ward? I watched him leave the receiving deck. He meant to go back to Foundry.'],
 answer:['Kade','He made it. I asked him to find out who signed the order. He made me give him a number that wasn’t in the directory.'],
 contact:['Kade','Three heavy ships crossing our course. Directorate outlines. We’re a long way inside the border.'],
 hail:['Kade','Flight crossing Copper Reach, this is Nami Kade, Concord Security. Give me your registry and your destination.'],
 repeat:['Kade','Directorate flight, you have my identification. Please acknowledge. Rook, keep your guns where you can reach them.'],
 weapons:['Kade','Weapons hot! Break away from my wing.'],
 clear:['Elias Rook','Three naval fighters that far from home, and nobody at the border saw them come in?'],
 manifest:['Elias Rook','A freight clerk changed the record, and now a navy patrol comes looking for the two people who kept the original. Who else got a copy?'],
 link:['Kade','The lab has one. Whether those ships wanted the stones or the witnesses, I can’t take this back to my office.'],
 captain:['Kade','There’s a cruiser captain down on Copper Reach. Years ago I put a bad fix on his navigation board. He brought a hundred people home on it anyway. I want you to meet him.'],
 land:['Kade','I’ll get us a table at the terraforming canteen. Give the landing control your own number.'],
 muster:['Kade','Strider’s ships are holding beyond the moon. I have their assembly point. Form up there.'],
 wardOpen:['Ward','Nami? Ellis. Can you hear me on this number?'],
 wardReply:['Kade','Ellis, yes. Did you find him?'],
 confirm:['Ward','Nami, it’s Ellis. I found your commander in the custody ledger. Treason. Four senior officers were struck from the duty list the same hour.'],
 crossBorder:['Kade','Three Directorate fighters attacked us inside the border, Ellis. No markings. Nobody at the lab knew they were here.'],
 wardAlarm:['Ward','Inside Concord space? Who let them through?'],
 callBack:['Kade','We’re coming up on Strider now. I’ll call you from Pale Reach, Ellis.'],
 intercept:['Kade','Keep your head down, Ellis. Directorate fighters met us over the moon. I’m going to take this to the lab with Strider.'],
 wardClose:['Ward','Call me from the lab. I’ll keep looking while you’re in the air.'],
 privateChannel:['Strider','There you are. Bring your wing around. I want this on the private channel.'],
 recall:['Strider','My squadron just got orders to come into dock for a maintenance inquiry. Half an hour’s notice. My chief signed off on those engines last week.'],
 query:['Kade','All three cruisers at once? What did they find in the records?'],
 yard:['Strider','They won’t give me a hull number. My chief’s standing here with three signed inspection sheets and nobody at the yard will take his call.'],
 mayday:['Lane control','Mayday. Pale Reach Station to any ship in range. We are under attack. Can anybody hear us?'],
 rescue:['Lane control','Pale Reach to any Concord ship. We’ve taken torpedo hits. Our guard ship has fires on two decks. The station batteries keep dropping off the board.'],
 guardLost:['Lane control','The guard berth is empty, Greyfin. Our batteries have lost power. I have people fighting a fire with hand extinguishers on Deck Four.'],
 divert:['Strider','Inspection can wait. All cruisers come about. Pale Reach, you’ll see my running lights before you see my guns. We’re coming.'],
 status:['Strider','Pale Reach, this is Greyfin. All three cruisers are inbound. Tell me where you need us.'],
 ice:['Strider','Greyfin to Pale Reach. We’re entering the ice field. Give me a bearing on your attackers.'],
 impact:['Lane control','Two more torpedoes just hit the berth. Look for the flashes off the ice. That’s us.'],
 rally:['Kade','Rook, stay with the cruisers. They’ll need a fighter out in front when we reach the station.']
};
const captainLines={
 arrival:['Kade','Rook. Back here by the window. I kept a chair for you.'],
 chart:['Kade','There. Follow that ridge until you clear the moon. I’ll meet you at the ring.'],
 intro:['Kade','Rook, Captain Strider. The first time we met I was a junior navigator with a bad tide table and he had a ship full of evacuees.'],
 correction:['Strider','The table was fine. Our clock was eleven minutes slow. You were the only one who thought to look up through the glass.'],
 haven:['Strider','I heard you were on the Haven boat. My sister met it at Hearth. She took people’s shoes off while the medics worked. She still has a pair nobody came back for.'],
 teeth:['Elias Rook','I remember her. She loosened the laces first. The man beside me had both hands on the bench and she let him keep them there.'],
 brief:['Kade','Three Directorate ships. No reply on either channel. If my office has a record of them crossing the border, I can’t get anybody there to pick up a phone.'],
 offer:['Strider','Take a berth on my cruiser, Rook. You can fly the same ship. The difference is, if someone comes for you, the night watch has to wake me.'],
 freedom:['Elias Rook','Keep me on a civilian frequency. There were people on that boat who’d have gone quiet the moment they saw a uniform. I want them to be able to call.'],
 duty:['Elias Rook','A night watch sounds good. But I want to know who signed the orders before I put my name under them. I’ll fly beside you for now.'],
 open:['Strider','Civilian frequency it is. My sister wrote her own number inside the shoes. I think you and she would get along.'],
 watch:['Strider','Fair enough. I still read an order all the way down to the signature. Some mornings that’s the longest part of my day.'],
 depart:['Strider','My cruisers are on the far side of this moon. Meet me aboard the Greyfin’s wing. We’ll take your record back to the station together.']
};

const eyeletLines={
 ask:['Elias Rook','That pair your sister kept. Did one of the shoes have a piece of green cord sewn through the leather?'],
 family:['Strider','You should see her lost property book. She draws everything. My daughter used to colour in the umbrellas while we waited for her shift to end.'],
 mark:['Elias Rook','His right shoe. Third hole up from the toe. The brass had torn out. I put a loop of green cord through it so he could pull the lace tight.'],
 proof:['Strider','I can get that sketch to her. She can ask whoever comes for the shoes what colour the cord was. Leave that part off the drawing.'],
 fare:['Elias Rook','There’s a seat paid for on the early boat. Ask her to put a notice by the arrivals counter. Just the shoes. No names.'],
 stub:['Elias Rook','Somebody got home on that extra fare. They left the ticket wrapped around a cup at Hearth. Put the drawing up by the counter. Just the shoes. No names.'],
 spoon:['Elias Rook','He sent me a spoon from the boat. Imagine that. I buy him supper and he sends back the spoon. Put the drawing up where he can see it.'],
 rubbing:['Elias Rook','I got a letter. Three words and a rubbing of a brass token. He’s home. Ask her to put the drawing up by the counter.'],
 send:['Elias Rook','Put the drawing up by the arrivals counter. If he comes through Hearth, he’ll know where to ask.'],
 pocket:['Elias Rook','I’ll keep this. Last time somebody put up a list at the dock, people stopped coming in for their things.'],
 promise:['Strider','I’ll take it round myself. She’ll make me stand in line. Last time I went straight to her window she sent me to the back.'],
 quiet:['Strider','All right. Here, take the pencil too. You might run into him before I do.'],
 home:['Elias Rook','He came up to the counter with a length of green cord. He had enough left to mend the other shoe.'],
 queue:['Elias Rook','She kept the drawing. At the bottom there’s a little blue umbrella. I think I know who put it there.']
};

function sunwardFlight(){return p.mission.sunwardFlight??={phase:'crossing',age:0,line:0,poses:{},lost:[],paid:[]}}
function striderAlly(e){return !!(e?.returnRole==='kade'||e?.returnCruiser||e?.fleetScreen||e?.defenseRole==='guard')&&e.mission}
function returnShip(role){return world.find(e=>e.returnRole===role&&!e.dead)}
function returnPorts(){
 const moon=laneRoutePort('California Minor'),port=laneRoutePort('Willard Research Station');
 const axis=V.unit(V.sub(moon.pos,port.pos)),side=V.unit(V.cross([0,1,0],axis));
 return {moon,port,axis,side,fix:V.add(V.mix(port.pos,moon.pos,.64),[0,450,0]),muster:V.add(moon.pos,V.add(V.mul(axis,3500),[0,1800,0]))};
}
function flightOfStrider(){return ['returnPatrol','cruiserRun'].includes(step()?.kind)||step()?.captainMeeting||step()?.stationDefense}
function rememberReturnShips(){
 const s=p?.mission?.sunwardFlight;if(!s||p.system!=='California')return;
 if(mode==='flight'||mode==='approach')rememberReturnTake(s);
 rememberStriderHelm(s);
 if(s.shortcut&&step()?.kind==='returnPatrol'&&!p.port&&mode==='flight'&&flight.shortcutHelm){
  s.onCourse=flight.auto===returnPorts().moon.id;s.dockRequested=!!flight.berthQueued;
 }
 if(s.shortcut&&step()?.captainMeeting&&!p.port){
  const kade=world.find(e=>e.returnToCanteen&&!e.dead),moon=returnPorts().moon;
  if(kade){s.moonBerth=kade.npcPort?{pose:escortShipPose(kade),visit:escortPortVisit(kade)}:null;
   s.moonDock=flight.auto===moon.id&&flight.autoMode==='dock'||flight.portRequest?.port===moon.id&&flight.portRequest.kind==='dock'}
 }
 for(const e of world)if(e.returnRole&&!e.dead)s.poses[e.returnRole]={...storyCombatCondition(e),pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,health:e.health,...(e.returnRole==='cruiser0'?{hullRating:e.maxHealth}:{}),shield:e.shield,fire:e.fire,pass:e.pass};
}
const crossingPilots=['Oriel','Brant','Merle'];
const cruiserNames=['Greyfin','Downriver','Mercer'];
// Losing Greyfin ends the approach. She has to stay up long enough for a pilot
// who clears the fighters first to reach the torpedo bombers.
const greyfinHull=3000,formerGreyfinHull=1800;
function returnActor(role,name,model,pos,hull,opts={}){
 const s=sunwardFlight();if(s.lost.includes(role))return;
 let e=returnShip(role);if(e)return e;
 if(role==='kade')e=world.find(q=>q.name==='Nami Kade · convoy escort'&&!q.dead&&!q.mission);
 if(e?.paleArrivalRole&&s.shortcut){e.pos=pos.slice();e.vel=[0,0,0];e.docked=false;e.npcPort=null;delete e.paleArrivalRole;delete e.routeDestination}
 e??=add('traffic',name,pos);
 Object.assign(e,{name,mission:true,returnRole:role,model,scale:3.1,r:7,t0:1,fire:1,slow:0,passSlot:0,health:hull,maxHealth:hull,maxShield:65,shield:65,
  faction:'Liberty Navy',vesselClass:'Security escort',gunIndex:4,yaw:.4,...opts,...s.poses[role]});
 // A save from before the stronger hull keeps the same share of it.
 if(role==='cruiser0'&&s.poses[role]?.health&&!s.poses[role].hullRating)e.health*=hull/formerGreyfinHull;
 return e;
}
function returnFighters(){return world.filter(e=>e.returnPilot&&!e.dead)}
function returnFix(pos){return world.find(e=>e.returnFix)||add('waypoint','Copper Reach · short crossing',pos,{mission:true,returnFix:true,r:8,scale:3})}
function buildSunwardFlight(){
 const s=sunwardFlight(),{moon,port,fix,muster,axis,side}=returnPorts(),st=step();
 if(p.mission.passage?.stationOrders&&st.kind==='returnPatrol'&&p.port===port.name&&!s.shortcut)return port;
 if(s.shortcut&&st.captainMeeting){
  if(!p.port&&s.visitedCanteenPort)buildStriderSquadron();
  if(!p.port&&s.moonBerth&&!world.some(e=>e.returnToCanteen)){
   const {pose,visit}=s.moonBerth;
   const ship=add('traffic','Nami Kade',pose.pos,{...pose,model:6,r:7,scale:3.1,maxHealth:240,returnToCanteen:true,vesselClass:'Security escort',faction:'Liberty Navy',gunIndex:4,routeDestination:moon.id});
   ship.npcPort={...visit,port:moon.id,ticket:++portQueueTicket};
  }
  return moon;
 }
 const launch=s.squadron?passagePoint(3575,0,37017):s.shortcut&&st.kind==='returnPatrol'?passagePoint(-9463,0,50189):V.add((st.kind==='returnPatrol'||st.stationDefense?port:moon).pos,[40,100,220]);
 const kade=returnActor('kade','Nami Kade',6,launch,240);
 if(st.kind==='returnPatrol'){
  if(['hails','combat'].includes(s.phase)){
   if(s.shortcut&&!s.patrolAnchor)return kade;
   for(let i=0;i<3;i++){
    const pos=s.shortcut?shortcutPatrolSlot(s,i):V.add(s.hailOrigin||fix,V.add(V.mul(side,340+i*46),V.add(V.mul(axis,-70+i*58),[0,44+i*14,0])));
    const e=returnActor('pilot'+i,'Directorate flight · '+crossingPilots[i],15,pos,120,{returnPilot:true,vesselClass:'Unidentified heavy fighter',passSlot:i,gunIndex:U.guns.findIndex(g=>g.kind==='tachyon'),faction:'Rheinland Military'});
    if(e){e.kind=s.phase==='combat'?'enemy':'traffic';if(s.phase==='combat')e.vesselClass='Directorate heavy fighter';e.yaw=s.poses[e.returnRole]?.yaw??(s.shortcut?s.patrolYaw:Math.atan2(-side[0],-side[2]));}
   }
   return returnFighters()[0]||kade;
  }
  if(s.shortcut)return s.routeGiven?moon:kade;
  return s.phase==='report'?moon:returnFix(fix);
 }
 if(st.captainMeeting)return moon;
 if(s.squadron){
  if(st.kind==='cruiserRun')positionPaleAttackers(true);
  return buildStriderSquadron();
 }
 for(let i=0;i<3;i++)returnActor('cruiser'+i,'CNS '+cruiserNames[i],35,V.add(muster,V.add(V.mul(side,(i===1?1:i===2?-1:0)*180),V.mul(axis,i?130:0))),i===0?greyfinHull:1250,
  {capital:true,returnCruiser:i+1,vesselClass:'Concord cruiser',scale:18,r:43,passSlot:i+1,gunIndex:reliefGunIndex()});
 return returnShip('cruiser0');
}
function setReturnPhase(phase){
 const s=sunwardFlight();s.phase=phase;s.age=0;s.line=0;
 if(s.shortcut&&phase==='combat'){s.calls=[];delete s.air;s.wait=0}
 const target=buildSunwardFlight();objectiveId=focusId=target?.id;save();
}
function returnCall(key){const [speaker,line]=returnCalls[key];say(line,speaker,1)}
// Pace the muted radio track to the same takes used by the voiced flight.
const shortcutSeconds={departure:7.28,launch:5.68,commander:7.6,charge:7.12,missing:7.28,ward:6.16,answer:5.6,contact:5.36,hail:6.88,repeat:5.84,clear:4.4,manifest:7.44,link:5.76,copy:1.56,stones:6.72,captain:8.48,land:3.84,kept:5.04,filed:6.64};
function shortcutCheckpoint(){
 const stores=Object.fromEntries(['hull','shield','missiles','mines','cm','bots','bats'].map(key=>[key,p[key]]));
 Object.assign(stores,{secondary:p.secondary,launcherOwned:p.launcherOwned.slice(),launcherWear:(p.launcherWear||[]).slice(),ammo:{...p.ammo}});
 return {pos:flight.pos.slice(),yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll,stores};
}
function restoreShortcutStores(stores){
 // Checkpoints can be replayed repeatedly. Keep their copies and magazines independent of live inventory.
 Object.assign(p,stores);
 if(stores.launcherOwned){
  p.launcherOwned=stores.launcherOwned.slice();p.launcherWear=stores.launcherWear.slice();p.ammo={...stores.ammo};
 }else if(p.secondary===null)p.missiles=0;
}
function restoreShortcutPilot(point){
 if(!point)return;
 Object.assign(flight,{pos:point.pos.slice(),yaw:point.yaw,pitch:point.pitch,roll:point.roll,vel:[0,0,0],speed:0,throttle:0,auto:null,autoMode:null,cruise:false,charge:0,cam:null});
 flight.direction=V.basis(point.yaw,point.pitch,point.roll);restoreShortcutStores(point.stores);
}
function startReturnShortcut(s,receipt){
 Object.assign(s,{shortcut:true,phase:'crossing',age:0,line:0,poses:{},calls:['departure'],air:null,wait:0,routeGiven:false});
 if(receipt)s.calls.push(p.passageStatement==='read'?'filed':'kept');
 s.calls.push('launch','commander','charge','missing','ward','answer');
}
// The dispatch timer may run out while a slow device is still playing a
// recording. Save the media cursor independently of that timer. Replaying a
// dispatch via the queue would repeat orders and restart the camera move.
function rememberReturnTake(s){
 if(!s.air||radio?.returnCue!==s.air){delete s.take;return}
 const voice=VoiceBank.key(radio.line,radio.speaker),time=AudioDeck.recordedTime?.(voice);
 if(Number.isFinite(time))s.take={key:s.air,voice,time};
 else if(s.take?.key===s.air&&!AudioDeck.isSpeaking())s.take.finished=true;
}
function resumeReturnTake(fromMenu=false){
 const s=p?.mission?.sunwardFlight,take=s?.take;
 if(!s?.air||take?.key!==s.air||!flightOfStrider())return false;
 const [speaker,line]=returnCalls[s.air]||passageDeskLines[s.air]||defenseCalls[s.air]||[];
 if(!line||take.voice!==VoiceBank.key(line,speaker)||!Number.isFinite(take.time))return false;
 if(fromMenu){
  if(!take.finished&&radio?.returnCue===s.air&&!AudioDeck.isSpeaking())AudioDeck.speak(line,speaker,take.time);
 }else{
  // Playback can finish before the dispatch clock. Keep that last caption
  // and its identity through another save without voicing the line twice.
  if(take.finished)radio={speaker,line,priority:1};
  else say(line,speaker,1,take);
  radio.returnCue=s.air;radio.time=Math.max(.25,s.wait);
 }
 return true;
}
function resumeReturnShortcut(){
 const s=p?.mission?.sunwardFlight;
 if(s?.air&&(s.squadron||s.shortcut&&step()?.kind==='returnPatrol')&&!resumeReturnTake()){
  // Earlier slots and caption-only pilots have no audio cursor.
  s.calls.unshift(s.air);delete s.air;s.wait=0;
 }
 if(s?.squadron&&(step()?.kind==='cruiserRun'||earlyGreyfinMeeting(s))){resumeStriderHelm(s);return}
 if(!s?.shortcut)return;
 if(step()?.captainMeeting&&s.moonDock){maneuver('dock',returnPorts().moon);return}
 if(step()?.kind!=='returnPatrol')return;
 flight.shortcutHelm=true;
 if(s.onCourse&&['report','crossing'].includes(s.phase))maneuver('goto',returnPorts().moon);
 if(s.dockRequested)flight.berthQueued=true;
}
function shortcutRadio(s,dt){
 s.wait=Math.max(0,s.wait-dt);
 if(s.wait||s.air&&AudioDeck.isSpeaking()&&radio?.priority===1)return;
 if(s.air==='launch'){
  s.routeGiven=true;const moon=returnPorts().moon;objectiveId=moon.id;
  if(!focusId||focusId===returnShip('kade')?.id)focusId=moon.id;
 }
 delete s.air;delete s.take;
 if(!s.calls.length||radio?.priority>1&&radio.time>0)return;
 // Leave the channel clear for the intercept. A pilot who loiters can hear
 // the whole conversation here. A pilot who presses on hears the rest later.
 if(s.shortcut&&s.phase==='crossing'&&s.routeGiven&&step()?.kind==='returnPatrol'){
  const duration=shortcutSeconds[s.calls[0]]+.3;
  const radial=V.sub(flight.pos,returnPorts().port.pos);
  if(V.len(radial)>=6500||V.len(V.add(radial,V.mul(flight.vel,duration)))>=6500)return;
 }
 const key=s.calls.shift(),[speaker,line]=returnCalls[key]||passageDeskLines[key]||defenseCalls[key];
 s.air=key;s.wait=(shortcutSeconds[key]??striderSeconds[key]??defenseSeconds[key])+.3;say(line,speaker,1);radio.time=s.wait;radio.returnCue=key;
 if(key==='filed'||key==='kept')p.heardFreightReceipt=true;
 if(['transferFull','transferLoss','transferEscort'].includes(key)&&!p.mission.balancePaid){
  const amount=key==='transferLoss'?2000:3000;p.mission.balancePaid=amount;p.credits+=amount;
  log('Pale Reach relief payment · '+num(amount)+' cr');notify('Relief payment · '+num(amount)+' credits');
 }
 save();
}
function shortcutPatrolSlot(s,i){
 return mountToWorld([[0,0,0],[-45,0,14],[45,0,14]][i],s.patrolAnchor,V.basis(s.patrolYaw,s.patrolPitch),1);
}
// The carrier pulse is public even when a crew ignores voice traffic.
// Only the three transponders on this intercept can supply a reading.
function patrolReceiver(){
 const s=p?.mission?.sunwardFlight;
 if(mode==='flight'&&s?.shortcut&&s.phase==='hails'&&s.patrolAnchor&&step()?.kind==='returnPatrol')return s;
}
function patrolInRange(i){
 return returnFighters().some(e=>e.passSlot===i&&dist(e.pos,flight.pos)<=700);
}
function tunePatrolClock(key){
 const s=patrolReceiver();
 if(!s||!/^[012]$/.test(key))return;
 const i=Number(key),c=s.clock??={readings:{}};
 if(c.slot!=null||c.readings[i]||!patrolInRange(i))return;
 c.slot=i;c.seconds=0;save();
}
function samplePatrolClock(s,dt){
 const c=s.clock;
 if(c?.slot==null)return;
 const i=c.slot,near=patrolInRange(i);
 c.seconds+=dt;
 if(near&&c.seconds<2)return;
 if(near)c.readings[i]=['−11:00','+00:02','−00:01'][(hash('Greyfin/'+p.hullRegistry)+i)%3];
 delete c.slot;delete c.seconds;save();
}
function patrolClockPanel(){
 const s=patrolReceiver();if(!s)return '';
 const c=s.clock,done=Object.keys(c?.readings||{}).length;
 const buttons=crossingPilots.map((name,i)=>{
  const value=c?.readings[i],near=patrolInRange(i);
  return button(name+(value?' '+value:!near?' >700 m':c?.slot===i?' …':''),'sync:'+i,value?'smallBtn received':'smallBtn','',!!value||!near||c?.slot!=null);
 }).join('');
 return '<b>Patrol clocks · '+done+'/3</b><small>'+(done===3?'Time offsets saved. Compare with a navigator.':'Tap each call sign during the hails. Stay within 700 m for 2 s.')+'</small><div class="patrol-clocks">'+buttons+'</div>'+
  (c?.slot!=null?'<progress max="2" data-sync aria-label="Receiving '+crossingPilots[c.slot]+'"></progress>':'');
}
function patrolClockLog(){
 const t=p.greyfinTrace;if(!t)return '';
 const note=t.signed?'Strider signed my strip at the canteen. He recognised the same eleven minutes he lost on the evacuation run.':'All three ships kept sending time pulses while Kade waited for an answer.';
 return '<details class="section"><summary>Copper Reach · Patrol clocks</summary><p>'+crossingPilots.map((name,i)=>name+' '+esc(t.readings[i])).join(' · ')+'</p><p>'+note+'</p></details>';
}
function captainClockCard(){
 const t=p.greyfinTrace;if(!t)return '';
 if(t.signed)return 'Strider circles '+crossingPilots[t.readings.indexOf('−11:00')]+' on my strip. He signs it, adds today’s date and writes “Same error on the evacuation run. Check the source of the time signal.”';
 const prompt=t.missed?'That one was only seconds out. Which clock lost eleven minutes?':'Show Strider the patrol clock that matches his story.';
 return prompt+'<div class="actions">'+crossingPilots.map((name,i)=>button(name+' '+t.readings[i],'captain:clock-'+i,'smallBtn')).join('')+'</div>';
}
function compareCaptainClock(key){
 const t=p.greyfinTrace;if(!t||t.signed||!/^clock-[012]$/.test(key))return;
 if(t.readings[Number(key.slice(-1))]==='−11:00'){
  t.signed=true;delete t.missed;log('Copper Reach · Captain Strider signed my patrol timing strip.');
 }else t.missed=true;
 // Update just the slip. The spoken recollection keeps playing.
 const card=ui.querySelector('[data-clock-card]');if(card)card.innerHTML=captainClockCard();
 save();
}
function holdReturnPort(e){
 const s=p?.mission?.sunwardFlight;
 if(s?.squadron&&step()?.kind==='cruiserRun'){notify('Flight clearance is restricted to the Pale Reach relief squadron');return true}
 if(!s?.shortcut)return false;
 if(step()?.captainMeeting){if(e===returnPorts().moon)return false;notify('Meet Kade at the Copper Reach terraforming canteen');return true}
 if(step()?.kind!=='returnPatrol')return false;
 if(e===returnPorts().moon&&['crossing','report'].includes(s.phase)){
  maneuver('goto',e);flight.berthQueued=true;notify('Following the shortcut · moon berth requested');save();
 }else notify('Remain on Kade’s private flight until Copper Reach clears you');
 return true;
}
function updateReturnShortcut(s,dt){
 const {port,moon}=returnPorts(),kade=returnShip('kade');
 shortcutRadio(s,dt);
 if(s.phase==='crossing'){
  if(!s.routeGiven||dist(flight.pos,port.pos)<6500||transit)return;
  s.deferred=[...(s.air?[s.air]:[]),...s.calls];s.calls=['contact'];delete s.air;s.wait=0;
  s.interruptedAtContact=s.deferred.slice();
  s.interceptPilot=shortcutCheckpoint();
  s.kadeAtContact=kade&&{pos:kade.pos.slice(),health:kade.health,shield:kade.shield};
  setReturnPhase('hails');shortcutRadio(s,0);return;
 }
 if(s.phase==='hails'){
  if(!s.patrolAnchor&&s.age>=4){
   const ahead=flight.direction||V.basis(flight.yaw,flight.pitch);s.hailOrigin=flight.pos.slice();
   s.patrolAnchor=mountToWorld([400,0,0],s.hailOrigin,ahead,1);
   const toward=V.unit(V.sub(s.hailOrigin,s.patrolAnchor));s.patrolYaw=Math.atan2(toward[0],toward[2]);s.patrolPitch=Math.asin(toward[1]);
   flight.auto=null;flight.autoMode=null;flight.localCourse=null;flight.cruise=false;flight.charge=0;flight.engineKill=false;flight.throttle=0;
   buildSunwardFlight();objectiveId=focusId=returnFighters()[0].id;save();
  }
  samplePatrolClock(s,dt);
  if(!s.patrolAnchor||s.calls.length||s.air)return;
  if(!s.hailed){s.hailed=true;s.calls.push('hail');shortcutRadio(s,0);save();return}
  if(!s.repeated){
   if(s.silence==null){s.silence=s.age;save();return}
   if(s.age-s.silence<2)return;
   s.repeated=true;s.calls.push('repeat');shortcutRadio(s,0);save();return;
  }
  setReturnPhase('combat');returnCall('weapons');return;
 }
 if(s.phase==='combat'){
  if(returnFighters().length){
   const gap=kade?dist(flight.pos,kade.pos):0;
   if(gap>3000&&!s.outside){s.outside=true;returnCall('range');save()}
   if(s.outside&&gap<2800)s.outside=false;
   return;
  }
  log(p.mission.firstShot?'Copper Reach · I opened fire during Kade’s challenge.':'Copper Reach · Three Directorate pilots ignored both calls and opened fire.');
  if(Object.keys(s.clock?.readings||{}).length===3){
   p.greyfinTrace={readings:crossingPilots.map((_,i)=>s.clock.readings[i])};
   log('Copper Reach · I kept a strip of all three patrol clocks.');
  }
  delete s.clock;
  s.calls=['clear',...(s.deferred||[])];delete s.deferred;setReturnPhase('report');
  if(s.dockRequested){maneuver('goto',moon);flight.berthQueued=true}
  return;
 }
 if(s.phase==='report'){
  if(!s.inner&&dist(flight.pos,moon.pos)<=8000){
   s.inner=true;s.calls.push(...(p.passageStatement==='read'?['manifest']:['stones','copy']),'link','captain');save();
  }
  if(s.inner&&!s.air&&!s.calls.length&&kade&&dist(kade.pos,moon.pos)<=5000){
   if(!s.landing){s.landing=true;s.calls.push('land');shortcutRadio(s,0);save();return}
   const queued=flight.berthQueued;delete kade.returnRole;kade.mission=false;kade.returnToCanteen=true;kade.routeDestination=moon.id;startNpcPortVisit(kade,moon);
   progressStage();if(queued)maneuver('dock',moon);save();
  }
 }
}
function updateReturnCues(cues){
 const s=sunwardFlight(),cue=cues[s.line];if(!cue||s.age<cue[0])return;
 returnCall(cue[1]);s.line++;save();
}
function returnOpponent(e){
 const s=sunwardFlight();if(step()?.kind!=='returnPatrol'||s.phase!=='combat')return null;
 if(e.returnRole==='kade')return returnFighters().sort((a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos))[0];
 return e.returnPilot&&e.passSlot===1?returnShip('kade'):null;
}
function moveReturnActor(e,dt){
 const s=sunwardFlight(),st=step();
 if(s.squadron&&st?.kind==='cruiserRun')return moveStriderShip(e,dt);
 if(st?.kind==='returnPatrol'&&s.phase==='combat'&&(e.returnPilot||returnOpponent(e)))return false;
 if(e.returnRole==='kade'){
  if(s.shortcut&&s.phase==='hails'&&s.repeated&&returnFighters().length){
   const ship=returnFighters()[0],axis=V.unit(V.sub(e.pos,ship.pos));
   steerPatrol(e,V.add(ship.pos,V.mul(axis,100)),50,dt);return true;
  }
  if(st?.kind==='cruiserRun'&&s.phase==='relief'){
   const leader=returnShip('cruiser0');steerPatrol(e,V.add(leader.pos,[65,65,130]),300,dt);
  }else followWingSlot(e,dt,[42,14,65]);
  return true;
 }
 if(e.returnPilot){
  if(s.shortcut){
   const pos=shortcutPatrolSlot(s,e.passSlot);
   steerPatrol(e,pos,90,dt);return true;
  }
  const {side,axis}=returnPorts(),i=e.passSlot;
  const point=V.add(s.hailOrigin,V.add(V.mul(side,Math.max(-235,340-s.age*22)+i*46),V.add(V.mul(axis,-70+i*58),[0,44+i*14,0])));
  steerPatrol(e,point,88,dt);return true;
 }
 if(e.returnCruiser&&s.phase==='relief'&&st.kind==='cruiserRun'){
  const {port,moon,side,axis}=returnPorts(),lead=returnShip('cruiser0');
  if(e===lead){
   const point=s.aroundMoon?V.add(port.pos,V.mul(axis,520)):V.add(moon.pos,[0,moon.r+2400,0]);
   if(dist(flight.pos,e.pos)<2000&&steerPatrol(e,point,190,dt)){if(s.aroundMoon)s.onStation=true;else s.aroundMoon=true}
  }else steerPatrol(e,V.add(lead.pos,V.add(V.mul(side,e.returnCruiser===2?180:-180),V.mul(axis,125))),220,dt);
 }else e.vel=[0,0,0];
 return true;
}
function returnLoss(e,playerCredit){
 if(!e.returnRole||!flightOfStrider())return false;
 const s=sunwardFlight();
 if(step().kind==='stationDefense'&&['kade','cruiser0'].includes(e.returnRole)){
  const d=defenseState();
  if(!s.squadron||!d.flagOnScene||d.phase!=='battle'){restartDefense(e.name+' lost');return true}
  if(!s.lost.includes(e.returnRole))s.lost.push(e.returnRole);
  delete s.poses[e.returnRole];
  if(!d.commandLoss){
   const call=e.returnRole==='kade'?'kadeLost':'flagshipLost';
   d.commandLoss={name:e.name,calls:[call],heard:[]};
   s.calls=[];s.air=null;s.wait=0;AudioDeck.stopVoice();radio=null;
   playFlightOrders(d.commandLoss,defenseCalls,defenseSeconds);
  }
  save();return true;
 }
 if(s.squadron&&step().kind==='cruiserRun'&&['kade','cruiser0'].includes(e.returnRole)){retryStriderFlight();return true}
 if(e.returnRole==='kade'||e.returnRole==='cruiser0'){
  const ids=new Set(world.filter(q=>q.returnRole).map(q=>q.id));bolts=bolts.filter(b=>!ids.has(b.source)&&!ids.has(b.victim));
  delete s.poses[e.returnRole];
  if(step().kind==='returnPatrol'){
   s.phase='crossing';s.age=0;s.line=0;s.lost=[];s.poses={};delete s.hailOrigin;delete p.mission.firstShot;world=world.filter(q=>!q.returnRole);
   delete s.clock;
   if(s.shortcut&&s.interceptPilot){
    restoreShortcutPilot(s.interceptPilot);
    Object.assign(s,{phase:'hails',calls:['contact'],wait:0,air:null,hailed:false,repeated:false,silence:null,patrolAnchor:null,manualCamera:false,outside:false,inner:false,landing:false,deferred:(s.interruptedAtContact||[]).slice()});
    if(s.kadeAtContact)s.poses.kade={...s.kadeAtContact,pos:s.kadeAtContact.pos.slice()};
   }else if(s.shortcut){
    restoreShortcutPilot(s.departurePilot);
    startReturnShortcut(s,!!p.passageStatement&&!p.heardFreightReceipt);
   }
  }
  buildStage(false);save();notify('Escort lost · flight checkpoint restored');return true;
 }
 if(!s.lost.includes(e.returnRole)){
  s.lost.push(e.returnRole);
  if(s.squadron&&step().kind==='stationDefense'&&e.returnCruiser)s.calls.push(s.lost.filter(role=>role.startsWith('cruiser')).length===1?'cruiserDown':'lastEscort');
 }
 delete s.poses[e.returnRole];
 if(e.returnPilot){
  dropStorySalvage(e,'return',e.returnRole);
  if(playerCredit&&!s.paid.includes(e.returnRole)){s.paid.push(e.returnRole);p.kills++;p.credits+=85}
 }
 if(e.id===objectiveId||e.id===focusId)focusId=objectiveId=returnFighters()[0]?.id||returnShip('kade')?.id;
 save();return true;
}
function updateSunwardFlight(dt){
 const s=sunwardFlight(),{fix,moon}=returnPorts(),st=step();s.age+=dt;
 if(st.kind==='returnPatrol'&&s.shortcut){updateReturnShortcut(s,dt);return}
 if(st.kind==='cruiserRun'){
  if(s.squadron){updateStriderSquadron(s,dt);return}
  if(!['assembly','recall','relief'].includes(s.phase)){setReturnPhase('assembly');return}
  const leader=returnShip('cruiser0');
  if(s.phase==='assembly'){
   updateReturnCues([[1,'muster'],[10,'confirm'],[21,'intercept']]);
   if(s.line===3&&s.age>29&&dist(flight.pos,leader.pos)<850)setReturnPhase('recall');
  }else if(s.phase==='recall'){
   updateReturnCues([[0,'recall'],[11,'rescue'],[22,'divert']]);
   if(s.age>=33)setReturnPhase('relief');
  }else{
   updateReturnCues([[0,'rally']]);
   if(s.onStation&&dist(flight.pos,leader.pos)<950){rememberReturnShips();progressStage()}
  }
  return;
 }
 if(s.phase==='crossing'){
  // The receipt, when filed, has its own call on departure.
  const start=p.heardFreightReceipt?11:1;
  updateReturnCues([[start,'launch'],[start+9,'commander'],[start+20,'missing'],[start+31,'ward'],[start+39,'answer']]);
  if(s.line===5&&s.age>=start+48&&dist(flight.pos,fix)<1100&&!transit){
   s.hailOrigin=flight.pos.slice();flight.auto=null;flight.cruise=false;flight.charge=0;flight.throttle=0;setReturnPhase('hails');
  }
 }else if(s.phase==='hails'){
  updateReturnCues([[0,'contact'],[8,'hail'],[17,'repeat']]);
  if(s.age>=26){returnCall('weapons');setReturnPhase('combat')}
 }else if(s.phase==='combat'&&!returnFighters().length){
  log(p.mission.firstShot?'Copper Reach · I fired during Kade’s challenge to the Directorate patrol.':'Copper Reach · three Directorate fighters opened fire after two unanswered hails.');setReturnPhase('report');
 }else if(s.phase==='report'){
  updateReturnCues([[1,p.passageStatement==='read'?'manifest':'clear'],[11,'link'],[20,'captain']]);
  if(s.line===3&&s.age>=31){rememberReturnShips();progressStage()}
 }
}
// The report begins at 8 km. Kade flies alongside Rook, and has to
// reach 5 km before she can call the tower. Leave room for her slot.
function returnReportNeedsPilot(s){
 return s.inner&&!s.air&&!s.calls.length&&dist(flight.pos,returnPorts().moon.pos)>4500;
}
function returnOrders(){
 const s=sunwardFlight();
 if(step().kind==='cruiserRun'||earlyGreyfinMeeting(s)){
  if(s.squadron){
   const greyfin=returnShip('cruiser0'),gap=greyfin?dist(flight.pos,greyfin.pos):Infinity;
   const following=greyfin&&flight.auto===greyfin.id&&flight.autoMode==='formation';
   if(s.phase==='relief')return ['Escort Strider to Pale Reach Station.',following?'Holding formation with Greyfin.':(gap>1400&&!s.squadron.pilotAhead?'Greyfin is waiting · ':'')+'Objective (N) → Formation (F4)'];
   if(s.phase==='assembly'&&gap<=1000&&s.squadron.ward&&(s.air||s.calls.length))
    return ['Hold near Greyfin.','Ward is on Kade’s private frequency.'];
   if(s.phase==='recall'||gap<=1000)return ['Hold near Greyfin.','Listen on Strider’s private channel.'];
   return [earlyGreyfinMeeting(s)?'Bring Greyfin to Pale Reach.':'Meet Greyfin beyond Copper Reach.',
    following?'Closing on Greyfin · '+(gap/1000).toFixed(1)+' km.':'Objective (N) → Formation (F4) · close to 1 km'];
  }
  if(s.phase==='relief')return ['Escort Strider to Pale Reach Station.','Select CNS Greyfin · F4 holds formation'];
  return ['Meet Strider’s cruiser squadron.',s.phase==='recall'?'Monitor the private squadron channel.':'Fly to the Greyfin beyond the far side of Copper Reach.'];
 }
 if(s.shortcut){
  if(s.phase==='hails')return ['Hold fire while Kade challenges the patrol.',s.patrolAnchor?'Optional · record the patrol clocks within 700 m.':'Wait for a reply on the naval channel.'];
  if(s.phase==='combat'&&s.outside)return ['Return to Kade’s wing.','Close to 3 km · '+returnFighters().length+' fighters left'];
  if(s.phase==='crossing'&&!s.routeGiven)return ['Wait for Kade’s shortcut coordinates.','Listen on the departure frequency.'];
  if(s.phase==='crossing'||s.phase==='report'){
   const queued=flight.berthQueued,course=flight.auto===returnPorts().moon.id;
   if(returnReportNeedsPilot(s))return ['Bring Kade within 4.5 km of Copper Reach.',
    queued&&course?'On course · moon berth queued.':'Objective (N) → Dock (F3) to lead her in.'];
   if(s.inner)return ['Wait for Kade’s landing call.',queued?'Berth queued · stay on the private channel.':'Stay on the private channel.'];
   return [s.phase==='report'?'Close to 8 km of Copper Reach for Kade’s report.':'Take Kade’s shortcut to Copper Reach.',
    queued&&course?'On course · moon berth queued.':'Objective (N) → Dock (F3) to request a berth'];
  }
 }
 if(s.phase==='hails')return ['Identify the flight on intercept course.','Kade is transmitting on the naval channel.'];
 if(s.phase==='combat')return ['Defend yourself and Kade.','Directorate fighters remaining · '+returnFighters().length];
 if(s.phase==='report')return ['Return to Copper Reach.','Stay on Kade’s private frequency.'];
 return ['Take the short crossing to Copper Reach.','Fly to the navigation fix and monitor Kade’s channel.'];
}
function returnCameraActive(){
 const s=p?.mission?.sunwardFlight;return step()?.kind==='returnPatrol'&&p.system==='California'&&s?.phase==='hails'&&!s.manualCamera&&!!returnFighters()[0];
}
function returnCamera(chase){
 const s=sunwardFlight(),e=returnFighters()[0],{axis,side}=returnPorts();
 if(s.shortcut){
  // Cut between three moving cameras. Interpolating the eyes across the
  // formation takes the camera straight through the lead ship.
  const basis=V.basis(s.patrolYaw,s.patrolPitch);
  const shot=(offset,aim,fov)=>lookAt(mountToWorld(offset,e.pos,basis,1),mountToWorld(aim,e.pos,basis,1),fov,basis[1]);
  if(!s.hailed||s.age<8){
   const t=smoothStep(clamp((s.age-4)/4,0,1));
   return frameFlightGroup(shot([20-12*t,25,149-20*t],[0,0,5],.55),returnFighters());
  }
  if(!s.repeated){
   const t=smoothStep(clamp((s.age-8)/7,0,1));
   return frameFlightGroup(shot([23-14*t,7-2*t,25],[0,0,0],.69),[e]);
  }
  const t=smoothStep(clamp(1-s.wait/(shortcutSeconds.repeat+.3),0,1));
  return frameFlightGroup(shot([-13+6*t,6,-32-5*t],[2,0,0],.78),[e]);
 }
 const eye=V.add(e.pos,V.add(V.mul(axis,20),V.add(V.mul(side,23-s.age*.36),[0,6,0])));
 return blendCamera(chase,lookAt(eye,e.pos,.86),smoothStep(clamp(s.age/2,0,1))*smoothStep(clamp((26-s.age)/2,0,1)));
}

function atCaptainTable(){return !!step()?.captainMeeting&&p.system==='California'&&p.port==='California Minor'}
function captainInvitation(){
 return '<article class="leftcard section"><span class="eyebrow">Terraforming canteen</span><h2>Kade has saved you a seat.</h2>'+button('Meet the cruiser captain','captain:open','act primary')+'</article>';
}
function captainSequence(){
 const answer=p.striderReply||'freedom';
 return ['intro','correction','haven','teeth','brief','offer',answer,answer==='freedom'?'open':'watch','depart','chart'];
}
// Keep the crew's own words separate from the cargo scan. An unfinished
// conversation at the freight desk cannot be filed as a witness statement.
function captainFreightRecord(){
 if(!['both','leader'].includes(p.passageArrival))return;
 const lost=p.passageArrival==='leader';
 if(p.passageStatement==='read'&&p.passageScanned)return lost?'lastScan':'scan';
 if(p.passageStatement==='listen')return lost?'alder':'iona';
}
function captainFreightNote(key){
 return key==='lastScan'?'Iona’s signature is on the scan. Larch never reached port.':
  key==='scan'?'Larch arrived. My scan lists artifacts. The clerk listed optical chips.':
  key==='alder'?'Larch lost. Alder remembered how Iona counted washers by ear.':
  'Both ships arrived. Iona marked the moment Alder called her captain.';
}
function captainFreightCard(){
 const key=captainFreightRecord();
 const label=key==='alder'||key==='iona'?'Attach the crew’s account':'Attach my signed scan';
 return captainFreightNote(key)+(p.greyfinRecord?' · Copy signed for by Strider':
  '<div class="actions">'+button(label+' to Greyfin’s log','captain:attach','smallBtn')+'</div>');
}
// The carbon copy keeps the hole position. Only someone who handled the
// shoe can supply the colour. The child adds her mark to the returned copy.
const eyeletInk=[
 ['M5 42Q2 29 19 26L43 21 74 4 87 2 88 11Q110 23 124 9L131 11Q139 24 134 42L110 45Q84 40 68 43T5 42Z',1.6],
 ['M6 38Q24 44 60 39T135 38M6 43L8 47Q39 51 73 46L104 45V49H132L134 42M28 25Q39 27 40 40M54 41Q68 26 55 15M94 40Q100 19 117 22L134 26M87 14L72 28Q75 35 97 34',1],
 ['M7 35L40 37 59 35M49 22L81 6M108 41L132 39M46 23Q59 28 50 40',1,true],
 ['M78 12Q72 -4 67 1Q63 7 78 12Q97 -3 95 5L78 12L89 25M78 12L70 34',1.2],
 ['M12 45l3 -3m2 4l3 -4m3 4l3 -4m4 5l3 -4m80 3l2 -4m3 4l3 -4m3 4l3 -4M116 23l-7 9m10 -9l-5 7m9 -6l-6 7',.85]
];
function eyeletDrawing(){
 const claimed=p.eyelet?.answer==='home';
 const shoe=(x,y,side)=>'<g transform="translate('+x+' '+y+')" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">'+
  eyeletInk.map(([d,w,dashed])=>'<path stroke-width="'+w+'" '+(dashed?'stroke-dasharray="2 2" ':'')+'d="'+d+'"/>').join('')+
  [0,1,2,3].map(i=>'<circle cx="'+(53+i*8)+'" cy="'+(23-i*3.7)+'" r="2.4"/><path d="M'+(53+i*8)+' '+(23-i*3.7)+'l-5 -7"/>').join('')+
  (side==='Right'?'<path d="M80 13C82 2 60 4 60 16C59 27 79 26 80 12Q79 4 70 6M75 24L91 52H119" stroke="#9c3925" stroke-width="1.8"/>':'')+
  '<text x="54" y="62" font-size="11" stroke="none" fill="currentColor">'+side+'</text></g>';
 const umbrella=p.eyelet?.answer==='queue'?'<g transform="translate(252 69) rotate(16)" stroke="#254d85" stroke-width="1.8" fill="none"><path d="M13 -3V21q0 7 5 2"/><path fill="#538ace" d="M0 11Q10 -10 26 11Q22 7 17 11Q13 7 9 11Q4 7 0 11Z"/></g>':'';
 // The clerk threads a sample through the returned paper. The original
 // notice must never give away the colour used to confirm ownership.
 const thread=claimed?'<g transform="translate(230 26) rotate(-8)" fill="none" stroke-linecap="round">'+
  '<path d="M0 0C-14 -16 13 -18 0 0Q4 6 12 4" stroke="#194b38" stroke-width="3.1"/>'+
  '<path d="M0 0C-14 -16 13 -18 0 0Q4 6 12 4" stroke="#79ad69" stroke-width="1.6" stroke-dasharray="1 1.7"/>'+
  '<circle r="2.4" fill="#214e39" stroke="#457444"/></g>'+
  '<g transform="translate(226 87) rotate(-5)" fill="#37674e" font-size="10" letter-spacing="1">'+
  '<rect x="-5" y="-11" width="66" height="15" rx="2" fill="none" stroke="#37674e"/><text>RETURNED</text></g>':'';
 const detail=claimed?'Green cord through the third hole on the right shoe. Stamped returned.':
  'The third eyelet on the right shoe is circled.'+(umbrella?' A small blue umbrella below.':'');
 return '<aside class="lace-sketch marked">Haven launch · '+(claimed?'Pair claimed':'Unclaimed pair')+
  '<svg viewBox="0 0 306 96" role="img" aria-label="Two shoes sketched in pencil. '+detail+'">'+
  shoe(3,10,'Left')+shoe(161,10,'Right')+umbrella+thread+'</svg></aside>';
}
function eyeletSketch(){
 const row=side=>'<div class="lace-row"><b>'+side+'</b><div class="lace-leather">'+[1,2,3,4].map(i=>{
  const hole=side[0]+i;
  return '<button type="button" data-action="captain:hole-'+hole+'" aria-label="'+side+' shoe, hole '+i+' from toe"'+
   (p.mission.missedEyelet===hole?' class="missed"':'')+'>'+i+'</button>';
 }).join('')+'</div></div>';
 const miss=p.mission?.missedEyelet;
 const prompt=!miss?'Mark the torn hole. Count from the toe.':miss[0]==='L'?'His left shoe still had all four brass rings.':'Two brass rings below the cord, one above it.';
 return '<aside class="lace-sketch"><div role="status">'+prompt+'</div><div class="lace-ends">Toe <span>Heel</span></div>'+
   row('Left')+row('Right')+'</aside>';
}
function eyeletHandoff(choice){
 const s=p.weighHouse;
 if(choice==='fare'&&s?.collected)return 'stub';
 if(choice==='send'&&s?.sent==='desk'&&s.post){
  if(s.ticket==='supper')return 'spoon';
  if(s.ticket==='return')return 'rubbing';
 }
 return choice;
}
function eyeletAction(action){
 const m=p.mission,part=m.eyeletLine;
 if(action==='shoes'&&!part&&!p.eyelet){
  m.eyeletLine='ask';
 }else if(part==='mark'&&/^hole-[LR][1-4]$/.test(action)){
  const hole=action.slice(5);
  if(hole!=='R3'){
   m.missedEyelet=hole;
   const card=ui.querySelector('.lace-sketch');
   if(card){
    card.outerHTML=eyeletSketch();
    ui.querySelector('[data-action="captain:hole-'+hole+'"]')?.focus?.({preventScroll:true});
   }
   save();return true;
  }
  delete m.missedEyelet;m.eyeletLine='proof';
 }else if(part==='proof'&&['send','pocket'].includes(action)){
  const key=action==='send'&&p.weighHouse?.sent==='fare'?'fare':action;
  p.eyelet={choice:key};m.eyeletLine=eyeletHandoff(key);fileShoeDrawing();
  log('Copper Reach · '+eyeletNote());
 }else if(part&&action==='next'){
  if(part==='mark'||part==='proof')return true;
  const next={ask:'family',family:'mark',fare:'promise',send:'promise',stub:'promise',spoon:'promise',rubbing:'promise',pocket:'quiet'}[part];
  if(!next){delete m.eyeletLine;return false}
  m.eyeletLine=next;
 }else if(part==='mark'&&action==='leave'&&!p.eyelet){
  delete m.missedEyelet;delete m.eyeletLine;return false;
 }else return !!part;
 showCaptainTable();return true;
}
function eyeletNote(){
 const mark='Right shoe, third hole from the toe. ';
 if(p.eyelet.choice==='pocket')return mark+'I kept the drawing and Strider’s pencil. He left the man’s name out of it.';
 if(p.eyelet.answer)return mark+eyeletLines[p.eyelet.answer][1];
 return mark+'Strider took my drawing to his sister. I kept the colour of the cord off it. Check the arrivals bar at Hearth.';
}
function eyeletRecord(){
 return eyeletDrawing()+'<p>'+eyeletNote()+'</p>'+button('Examine the drawing','eyelet:inspect','act');
}
function eyeletLog(){
 return p.eyelet?'<details class="section"><summary>Copper Reach · The third eyelet</summary>'+eyeletRecord()+'</details>':'';
}
function eyeletAtHearth(){
 return p.slot==='classic'&&p.port==='Manhattan'&&p.system==='New York'&&
  ['fare','send'].includes(p.eyelet?.choice)&&!residentVisit()?.selected;
}
function eyeletWaiting(){
 const s=p.weighHouse;
 if(p.eyelet.choice==='fare'&&!s?.collected)return 'The clerk asks me to unroll the stub from the relief office first. There’s something caught in the fold.';
 if(p.eyelet.choice==='send'&&atWillowPost()&&!s.post)return 'The clerk taps an envelope with a cup on the postmark. “That came in first. You’ll want to open it.”';
}
function eyeletDesk(){
 if(!eyeletAtHearth())return '';
 const answer=p.eyelet.answer;
 if(answer)return '<details class="section lace-reply"><summary>Passenger enquiries · The drawing</summary>'+eyeletRecord()+
   (prefs.voice?button('Listen again','eyelet:listen','act'):'')+'</details>';
 const waiting=eyeletWaiting();
 return '<article class="leftcard section"><span class="eyebrow">Passenger enquiries</span><h2>The third eyelet</h2>'+
  (waiting?'<p>'+waiting+'</p>':
   '<p>Strider’s sister slides a folded drawing under the glass. My pencil marks are still on the outside.</p>'+button('Open the drawing','eyelet:open','act'))+'</article>';
}
function openEyeletReply(action){
 if(action==='turn'){turnShoeDrawing();return}
 if(action==='inspect'){
  const atCounter=mode==='station'&&lastPortTab==='bar'&&eyeletAtHearth()&&p.eyelet?.answer;
  if(!shoeEdition())return;
  if(!atCounter&&!(mode==='menu'&&page==='log'))return;
  notebookGroup='artifact';notebookChoice=JSON.stringify(['artifact',shoeDrawingId]);openPage('notebook');
  $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});
  return;
 }
 if(mode!=='station'||lastPortTab!=='bar'||!eyeletAtHearth())return;
 const s=p.eyelet;
 if(action==='open'&&!s.answer){
  if(eyeletWaiting())return;
  s.answer=s.choice==='fare'||atWillowPost()?'home':'queue';
  fileShoeDrawing();
  log('Hearth · '+eyeletNote());save();refreshStation();
  const card=ui.querySelector('.lace-reply');if(card){card.open=true;card.scrollIntoView?.({block:'nearest'})}
 }else if(action!=='listen'||!s.answer)return;
 AudioDeck.speak(eyeletLines[s.answer][1],'Elias Rook');
}
const captainShots={
 arrival:'rook',intro:'introduction',correction:'captain',haven:'captain',teeth:'rook',
 brief:'kade',offer:'canteen',freedom:'rook',duty:'rook',open:'captain',watch:'captain',
 depart:'exit',chart:'chart'
};
const captainShotDescriptions={
 rook:'Rook listens from across the table.',introduction:'Kade introduces Rook to Strider by the canteen window.',
 captain:'Strider looks across Kade’s shoulder at Rook.',kade:'Kade gives Strider her report.',
 canteen:'Strider holds out his brass commissioning pin.',exit:'Strider rises and looks back from the aisle.',
 chart:'Beside Strider’s empty chair, Kade points out the route across the moon.'
};
const captainPortraitShots=new Set(['introduction','canteen','exit','chart']);
function captainArt(shot,portrait=false){
 return 'art/strider-'+shot+(portrait&&captainPortraitShots.has(shot)?'-portrait':'')+'.webp';
}
function showCaptainTable(){
 if(!atCaptainTable())return;
 const conversation=copperStage?.scene===captainTalk?copperStage:null;
 const m=p.mission,keys=captainSequence(),i=m.captainLine||0,key=i<0?'arrival':keys[i];
 const part=key==='teeth'&&m.eyeletLine;
 const [speaker,line]=part?eyeletLines[part]:key==='brief'&&m.firstShot?defenseCalls.firstFire:captainLines[key];
 const shot=part?(speaker==='Strider'?'captain':'rook'):captainShots[key],art='strider-'+shot,portrait=globalThis.matchMedia?.('(orientation: portrait)').matches;
 const source=captainPortraitShots.has(shot)?'<source media="(orientation: portrait)" srcset="'+Art.url(captainArt(shot,true))+'">':'';
 const frame='<picture class="captain-picture">'+source+'<img class="captain-frame dialogue-frame" data-shot="'+shot+'" src="'+Art.url(captainArt(shot))+'" alt="'+esc(captainShotDescriptions[shot])+'"></picture>';
 mode='station';page='station';lastPortTab='captain';m.captainSeated=true;
 if(storyBackdrop!==art){
  setBackdrop('bar');storyBackdrop=art;
  Art.cache(captainArt(shot,portrait));
 }
 if(!conversation?.live)for(const next of keys.slice(i+1,i+3))Art.cache(captainArt(captainShots[next],portrait));
 ui.className='hearth-meeting captain-table dialogue-stage';
 const clock=part==='mark'?eyeletSketch():part==='proof'?eyeletDrawing():key==='correction'&&p.greyfinTrace?'<aside class="timing-strip" data-clock-card aria-live="polite">'+captainClockCard()+'</aside>':
  key==='brief'&&captainFreightRecord()?'<aside class="timing-strip" data-freight-card aria-live="polite">'+captainFreightCard()+'</aside>':'';
 let actions=key==='offer'&&!p.striderReply?button('Keep my civilian frequency','captain:freedom','act primary')+button('Ask whose orders I would fly under','captain:duty','act'):button(i===keys.length-1?'Plot the cruiser rendezvous':'Continue','captain:next','act primary');
 if(key==='teeth'&&!part&&!p.eyelet)actions+=button('Ask about the shoes','captain:shoes','act');
 if(part==='mark')actions=button('Put the pencil down','captain:leave','act');
 if(part==='proof')actions=button('Send the sketch without a name','captain:send','act primary')+button('Keep it in my pocket','captain:pocket','act');
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Copper Reach</span><h1>Terraforming canteen</h1></div><nav>'+button('Concourse','dock:concourse','smallBtn')+button('Flight menu','pause','smallBtn')+'</nav></header>'+frame+'<section class="hearth-dialogue"><span class="eyebrow">'+esc(speaker)+'</span><p>'+esc(line)+'</p>'+clock+'<div class="actions">'+actions+'</div></section>';
 copperStage=captainTalk.open(speaker,line,conversation);copperStage.card=!!clock;captainTalk.preload();
 if(captainTalk.ready()){if(!conversation?.live)cutPicture();clearCopperPainting()}
 ensurePadFocus();AudioDeck.speak(line,speaker);save();
}
function captainAction(key){
 if(mode!=='station'||!atCaptainTable())return;
 if(key==='open'){p.mission.captainLine??=-1;showCaptainTable();return}
 if(lastPortTab!=='captain')return;
 const m=p.mission,sequence=captainSequence(),i=m.captainLine||0;
 if(sequence[i]==='teeth'){
  const leave=m.eyeletLine==='mark'&&key==='leave';
  if(eyeletAction(key))return;
  if(leave)key='next';
 }
 if(sequence[i]==='correction'&&key.startsWith('clock-')){compareCaptainClock(key);return}
 if(sequence[i]==='brief'&&key==='attach'&&m.captainSeated&&!p.greyfinRecord){
  const record=captainFreightRecord();if(!record)return;
  p.greyfinRecord=record;
  log('Greyfin · Strider signed for my copy. '+captainFreightNote(record));
  const card=ui.querySelector('[data-freight-card]');if(card)card.innerHTML=captainFreightCard();
  save();return;
 }
 if(sequence[i]==='offer'&&!p.striderReply){
  if(!['freedom','duty'].includes(key))return;p.striderReply=key;
 }else if(key!=='next')return;
 if(i<sequence.length-1){m.captainLine=i+1;showCaptainTable();return}
 delete m.captainSeated;copperStage=null;AudioDeck.stopVoice();log(p.striderReply==='duty'?'Copper Reach · I asked Strider who signs his orders. I agreed to fly beside him.':'Copper Reach · Strider agreed to keep me on a civilian frequency.');
 rememberReturnShips();beginStriderFlight();progressStage();stationPage('concourse');save();
}
