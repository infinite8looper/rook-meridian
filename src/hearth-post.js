'use strict';

// A weather sweep from Hearth has a waiting customer. The one-off flight
// follows the first archive home even after Dispatch closes the paid job.
const hearthPacketName='Night Sort · Mailboat';
function surveyPost(){
 const record=p.mission?.fieldSurvey?.post;
 return record&&(p.hearthPost||record);
}
function hearthPacket(){
 return world.find(q=>q.hearthPacket&&!q.dead&&!q.docked);
}
function postRecord(){
 return surveyPost()||p.hearthPost;
}
function rememberPost(){
 const s=postRecord();
 if(!s||s.lost||s.arrived||p.system!==homeSys)return;
 const ship=hearthPacket();
 if(!ship)return;
 s.ship=combatShipSnapshot(ship);
 s.berth=savedNpcBerth(ship);
}
function postCircuit(port,angle){
 const frame=berthFrame(port);
 return mountToWorld([680+Math.cos(angle)*310,160,730+Math.sin(angle)*310],frame.exit,frame.basis,1);
}
function restorePost(){
 const s=postRecord();
 if(!s||s.lost||s.arrived||p.system!==homeSys||hearthPacket())return;
 const port=laneRoutePort('Manhattan');
 if(!port)return;
 const pos=postCircuit(port,s.angle),axis=V.sub(postCircuit(port,s.angle+.01),pos);
 const ship=add('traffic',hearthPacketName,pos,{
  hearthPacket:true,mission:!s.cleared,vesselClass:'Postal tender',model:7,r:13,scale:4.8,
  faction:'Universal Shipping',cargo:{'Consumer Goods':4},health:170,maxHealth:170,shield:40,
  yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(V.unit(axis)[1]),...s.ship
 });
 if(s.cleared)ship.routeDestination=port.id;
 if(s.berth)restoreNpcBerth(ship,port,s.berth);
}
function waitForPost(m){
 if(p.hearthPost||m.def?.kind!=='Recon sweep'||m.def.steps.at(-1)?.targetName!=='Manhattan'||p.system!==homeSys)return;
 m.fieldSurvey.post??={angle:0};
 restorePost();
}
function releasePost(s,early){
 if(!s||s.lost||s.cleared)return;
 s.cleared=true;s.early=early;
 const ship=hearthPacket();
 if(ship){
  ship.mission=false;
  ship.routeDestination=laneRoutePort('Manhattan').id;
 }
 // Once granted, the slot survives even a subsequently abandoned job.
 p.hearthPost=s;p.mission.fieldSurvey.post=true;
 if(early){
  log('Night Sort · Sent the pressure reading ahead. Dispatch still needs the archive.');
  say('Reading received. Night Sort, you have the next inbound slot. Rook, keep the original for my desk.','Lane control',1);
 }
}
function postCommand(action){
 if(mode!=='flight'||p.system!==homeSys||!surveyPost())return;
 const ship=hearthPacket(),s=surveyPost();
 if(!ship)return;
 if(action==='track'){
  focusId=ship.id;setConsolePage('close');notify('Night Sort selected · Hail for the mailboat channel');
 }else if(action==='send'&&step()?.fieldHandoff&&p.mission.fieldSurvey.readings.source&&!s.cleared){
  releasePost(s,true);save();updateFlightConsole();
 }
}
function postControls(){
 const s=surveyPost();
 if(!s||p.system!==homeSys)return '';
 if(s.lost||s.arrived)return '<span>'+(s.lost?'Night Sort · signal lost':'Night Sort · landed')+'</span>';
 return button('Select Night Sort','post:track','receiver-site')+
  (step()?.fieldHandoff&&!s.cleared?button('Send forecast ahead','post:send','receiver-site'):'<span>'+(s.cleared?'Inbound slot confirmed':'Holding for forecast')+'</span>');
}
function postHail(ship){
 if(!ship.hearthPacket)return false;
 const s=postRecord();
 if(!s)return false;
 const line=s.cleared?(ship.trafficHold==='pilot'?
  'Rook, I need that exit clear. Give me room to bring her in.':ship.npcPort?.phase==='queue'?
  'I can see the ship ahead of me. I’ll wait for the lights to come round.':
  'I’ve put the kettle on for the sorters. Six sacks came loose in the turn. We’ll be picking letters out of the ribs all night.'):
  p.mission?.fieldSurvey?.readings.source?
  'Still here, Rook. Send the pressure trace to control from your field receiver and they can let me in before you land.':
  'Every lap I make, the boy at the sorting window holds up a new number. We’re taking bets on how high he’ll get before you find that buoy.';
 if(!s.cleared&&!p.mission?.fieldSurvey?.readings.source)s.hailed=true;
 say(line,'Ira Noll · Night Sort',1);save();return true;
}
function flyPost(ship,dt){
 const s=postRecord(),port=laneRoutePort('Manhattan');
 if(!s||!port)return;
 if(!s.cleared){
  s.angle=(s.angle+dt*.16)%(Math.PI*2);
  const aim=postCircuit(port,s.angle+.12);
  steerPatrol(ship,aim,Math.min(65,dist(ship.pos,aim)/.75),dt);
  ship.roll+=(.11-ship.roll)*Math.min(1,dt*2);
  return;
 }
 updateNpcRoute(ship,dt,port);
 if(ship.npcPort?.phase!=='docked')return;
 s.arrived=true;delete s.ship;delete s.berth;
 ship.dead=true;
 log('Night Sort · Landed at Hearth. The sorting window is open at the arrivals bar.');
 if(!radio?.time)notify('Night Sort has landed · sorting window open at Hearth',4500);
 save();
}
function losePost(){
 const s=postRecord();if(!s)return;
 s.lost=true;delete s.ship;delete s.berth;
 log('Night Sort · The mailboat went down outside Hearth.');
}
function postWindow(){
 const s=p.hearthPost;
 if(!s||!s.filed||p.port!=='Manhattan'||p.system!==homeSys)return '';
 const note=s.lost?'An empty mail sack hangs from the grille. A handwritten strip reads “Night Sort missing. Bring inquiries to the crew office.”':
  !s.arrived?'A boy at the sorting window counts the mailboat’s laps on his fingers. The inbound light turns green.':
  s.early?'The boy shows me the first letter they put through. “That’s the time on your call from the buoy. My sister wrote it down so we’d know who got us in.”':
  'There’s a blue kettle at the sorting window and a line of pilots clear back to the stairs. The boy is stamping envelopes with both hands.';
 const last=s.arrived&&s.hailed?' “Ira says you owe him a number,” he adds. “I know what it was, but I’m not telling.”':'';
 return '<article class="leftcard section"><span class="eyebrow">Hearth · Night Sort</span><p>'+esc(note+last)+'</p></article>';
}
