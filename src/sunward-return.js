'use strict';

const returnCalls={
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
 confirm:['Ward','Nami, it’s Ellis. I found your commander in the custody ledger. Treason. Four senior officers were struck from the duty list the same hour.'],
 intercept:['Kade','Keep your head down, Ellis. Directorate fighters met us over the moon. I’m going to take this to the lab with Strider.'],
 recall:['Strider','My squadron just got orders to come into dock for a maintenance inquiry. Half an hour’s notice. My chief signed off on those engines last week.'],
 rescue:['Lane control','Pale Reach to any Concord ship. We’ve taken torpedo hits. Our guard ship has fires on two decks. The station batteries keep dropping off the board.'],
 divert:['Strider','Inspection can wait. All cruisers come about. Pale Reach, you’ll see my running lights before you see my guns. We’re coming.'],
 rally:['Kade','Rook, stay with the cruisers. They’ll need a fighter out in front when we reach the station.']
};
const captainLines={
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

function sunwardFlight(){return p.mission.sunwardFlight??={phase:'crossing',age:0,line:0,poses:{},lost:[],paid:[]}}
function striderAlly(e){return !!(e?.returnRole==='kade'||e?.returnCruiser||e?.defenseRole==='guard')&&e.mission}
function returnShip(role){return world.find(e=>e.returnRole===role&&!e.dead)}
function returnPorts(){
 const moon=laneRoutePort('California Minor'),port=laneRoutePort('Willard Research Station');
 const axis=V.unit(V.sub(moon.pos,port.pos)),side=V.unit(V.cross([0,1,0],axis));
 return {moon,port,axis,side,fix:V.add(V.mix(port.pos,moon.pos,.64),[0,450,0]),muster:V.add(moon.pos,V.add(V.mul(axis,3500),[0,1800,0]))};
}
function flightOfStrider(){return ['returnPatrol','cruiserRun'].includes(step()?.kind)||step()?.captainMeeting||step()?.stationDefense}
function rememberReturnShips(){
 const s=p?.mission?.sunwardFlight;if(!s||p.system!=='California')return;
 for(const e of world)if(e.returnRole&&!e.dead)s.poses[e.returnRole]={pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,health:e.health,shield:e.shield,fire:e.fire,pass:e.pass};
}
const crossingPilots=['Oriel','Brant','Merle'];
const cruiserNames=['Greyfin','Downriver','Mercer'];
function returnActor(role,name,model,pos,hull,opts={}){
 const s=sunwardFlight();if(s.lost.includes(role))return;
 let e=returnShip(role);if(e)return e;
 if(role==='kade')e=world.find(q=>q.name==='Nami Kade · convoy escort'&&!q.dead&&!q.mission);
 e??=add('traffic',name,pos);
 Object.assign(e,{name,mission:true,returnRole:role,model,scale:3.1,r:7,t0:1,fire:1,slow:0,passSlot:0,health:hull,maxHealth:hull,shield:65,
  faction:'Liberty Navy',vesselClass:'Security escort',gunIndex:4,yaw:.4,...opts,...s.poses[role]});
 return e;
}
function returnFighters(){return world.filter(e=>e.returnPilot&&!e.dead)}
function returnFix(pos){return world.find(e=>e.returnFix)||add('waypoint','Copper Reach · short crossing',pos,{mission:true,returnFix:true,r:8,scale:3})}
function buildSunwardFlight(){
 const s=sunwardFlight(),{moon,port,fix,muster,axis,side}=returnPorts(),st=step();
 const kade=returnActor('kade','Nami Kade',6,V.add((st.kind==='returnPatrol'||st.stationDefense?port:moon).pos,[40,100,220]),240);
 if(st.kind==='returnPatrol'){
  if(['hails','combat'].includes(s.phase)){
   for(let i=0;i<3;i++){
    const pos=V.add(s.hailOrigin||fix,V.add(V.mul(side,340+i*46),V.add(V.mul(axis,-70+i*58),[0,44+i*14,0])));
    const e=returnActor('pilot'+i,'Directorate flight · '+crossingPilots[i],15,pos,120,{returnPilot:true,vesselClass:'Unidentified heavy fighter',passSlot:i,gunIndex:U.guns.findIndex(g=>g.kind==='tachyon'),faction:'Rheinland Military'});
    if(e){e.kind=s.phase==='combat'?'enemy':'traffic';if(s.phase==='combat')e.vesselClass='Directorate heavy fighter';e.yaw=s.poses[e.returnRole]?.yaw??Math.atan2(-side[0],-side[2]);}
   }
   return returnFighters()[0]||kade;
  }
  return s.phase==='report'?moon:returnFix(fix);
 }
 if(st.captainMeeting)return moon;
 for(let i=0;i<3;i++)returnActor('cruiser'+i,'CNS '+cruiserNames[i],35,V.add(muster,V.add(V.mul(side,(i===1?1:i===2?-1:0)*180),V.mul(axis,i?130:0))),i===0?1800:1250,
  {capital:true,returnCruiser:i+1,vesselClass:'Concord cruiser',scale:18,r:43,passSlot:i+1,gunIndex:reliefGunIndex()});
 return returnShip('cruiser0');
}
function setReturnPhase(phase){
 const s=sunwardFlight();s.phase=phase;s.age=0;s.line=0;
 const target=buildSunwardFlight();objectiveId=focusId=target?.id;save();
}
function returnCall(key){const [speaker,line]=returnCalls[key];say(line,speaker,1)}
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
 if(st?.kind==='returnPatrol'&&s.phase==='combat'&&(e.returnPilot||returnOpponent(e)))return false;
 if(e.returnRole==='kade'){
  if(st?.kind==='cruiserRun'&&s.phase==='relief'){
   const leader=returnShip('cruiser0');steerPatrol(e,V.add(leader.pos,[65,65,130]),300,dt);
  }else followWingSlot(e,dt,[42,14,65]);
  return true;
 }
 if(e.returnPilot){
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
 if(step().kind==='stationDefense'&&['kade','cruiser0'].includes(e.returnRole)){restartDefense(e.name+' lost');return true}
 const s=sunwardFlight();
 if(e.returnRole==='kade'||e.returnRole==='cruiser0'){
  const ids=new Set(world.filter(q=>q.returnRole).map(q=>q.id));bolts=bolts.filter(b=>!ids.has(b.source)&&!ids.has(b.victim));
  delete s.poses[e.returnRole];
  if(step().kind==='returnPatrol'){s.phase='crossing';s.age=0;s.line=0;s.lost=[];s.poses={};delete s.hailOrigin;delete p.mission.firstShot;world=world.filter(q=>!q.returnRole)}
  buildStage(false);save();notify('Escort lost · flight checkpoint restored');return true;
 }
 if(!s.lost.includes(e.returnRole))s.lost.push(e.returnRole);delete s.poses[e.returnRole];
 if(e.returnPilot&&playerCredit&&!s.paid.includes(e.returnRole)){s.paid.push(e.returnRole);p.kills++;p.credits+=85;dropShipEquipment(e);dropRepairSupplies(e)}
 if(e.id===objectiveId||e.id===focusId)focusId=objectiveId=returnFighters()[0]?.id||returnShip('kade')?.id;
 save();return true;
}
function updateSunwardFlight(dt){
 const s=sunwardFlight(),{fix,moon}=returnPorts(),st=step();s.age+=dt;
 if(st.kind==='cruiserRun'){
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
function returnOrders(){
 const s=sunwardFlight();
 if(step().kind==='cruiserRun'){
  if(s.phase==='relief')return ['Escort Strider to Pale Reach Station.','Select CNS Greyfin · F4 holds formation'];
  return ['Meet Strider’s cruiser squadron.',s.phase==='recall'?'Monitor the private squadron channel.':'Fly to the Greyfin beyond the far side of Copper Reach.'];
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
 const eye=V.add(e.pos,V.add(V.mul(axis,20),V.add(V.mul(side,23-s.age*.36),[0,6,0])));
 return blendCamera(chase,lookAt(eye,e.pos,.86),smoothStep(clamp(s.age/2,0,1))*smoothStep(clamp((26-s.age)/2,0,1)));
}

function atCaptainTable(){return !!step()?.captainMeeting&&p.system==='California'&&p.port==='California Minor'}
function captainInvitation(){
 return '<article class="leftcard section"><span class="eyebrow">Terraforming canteen</span><h2>Kade has saved you a seat.</h2>'+button('Meet the cruiser captain','captain:open','act primary')+'</article>';
}
function captainSequence(){
 const answer=p.striderReply||'freedom';
 return ['intro','correction','haven','teeth','brief','offer',answer,answer==='freedom'?'open':'watch','depart'];
}
function showCaptainTable(){
 if(!atCaptainTable())return;
 const m=p.mission,keys=captainSequence(),i=m.captainLine||0,key=keys[i],[speaker,line]=key==='brief'&&p.mission.firstShot?defenseCalls.firstFire:captainLines[key];
 mode='station';page='station';lastPortTab='captain';setBackdrop('bar');
 backdrop.style.backgroundImage='linear-gradient(0deg,#051018 0%,transparent 45%),url("'+Art.url('art/strider-canteen.webp')+'")';
 ui.className='hearth-meeting';
 const actions=key==='offer'&&!p.striderReply?button('Keep my civilian frequency','captain:freedom','act primary')+button('Ask whose orders I would fly under','captain:duty','act'):button(i===keys.length-1?'Plot the cruiser rendezvous':'Continue','captain:next','act primary');
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Copper Reach</span><h1>Terraforming canteen</h1></div><nav>'+button('Concourse','dock:concourse','smallBtn')+button('Flight menu','pause','smallBtn')+'</nav></header><section class="hearth-dialogue"><span class="eyebrow">'+esc(speaker)+'</span><p>'+esc(line)+'</p><div class="actions">'+actions+'</div></section>';
 ensurePadFocus();AudioDeck.speak(line,speaker);save();
}
function captainAction(key){
 if(mode!=='station'||!atCaptainTable())return;
 if(key==='open'){showCaptainTable();return}
 if(lastPortTab!=='captain')return;
 const m=p.mission,sequence=captainSequence(),i=m.captainLine||0;
 if(sequence[i]==='offer'&&!p.striderReply){
  if(!['freedom','duty'].includes(key))return;p.striderReply=key;
 }else if(key!=='next')return;
 if(i<sequence.length-1){m.captainLine=i+1;showCaptainTable();return}
 AudioDeck.stopVoice();log(p.striderReply==='duty'?'Copper Reach · I asked Strider who signs his orders. I agreed to fly beside him.':'Copper Reach · Strider agreed to keep me on a civilian frequency.');
 rememberReturnShips();progressStage();stationPage('concourse');save();
}
