'use strict';

const fennVoices={
 'Nell Fenn':{
  docket:'We paid a tug to bring Dad in. Just send proof it was his ship and whether it could move.',
  letter:'They’ve agreed to pay for the drive. Would you come to Verdant Reach? I have the tow slips spread out at the bar. Bring a pencil.',
  meet:'You’re Rook. Dad said he’d know your voice in his sleep. I thought he’d come in with me, but he got as far as the door.',
  slips:'That’s us, the third line. And here, and here. Three different pilots. Every time customs lets somebody go, the yard ticks the box for a working drive. Every time, the pilot pays the tug.',
  choice:'I can take your signature straight to the adjuster. Or I can give the Commercial these totals. They’ll print your name with mine. Dad says it’s your call.',
  print:'That’s my name in the evening edition. Dad bought six. He’s out there trying to sell one back to the editor.',
  lead:'Look at the times. Unless one tug landed on top of the other, I think we’ve found our next mistake.',
  printed:'I sent the correction to the paper. They printed it over the tide tables. First time I’ve ever seen a captain frame a weather page.',
  private:'Only the captain and the adjuster got copies. This morning he sent me a photograph of the view from the pilot’s seat.',
  bench:'They fitted the new drive on Tuesday. Every morning Dad checks it, signs for fuel, and comes back in here with his coat on.',
  seal:'I drew that house when I was six. Mum put it on the first crate we ever shipped. She said it saved on printing.',
  name:'You put down what happened to his ship. I think he wants to tell you the rest himself.',
  invite:'He wants to try a short flight, just outside the lock. He asked for you by name. Can you go now?',
  radio:'I’ve got both of you on the office set. Dad, you left your coat here.',
  view:'I can see your lights from the window. Two white ones and a blue one. Turn a little, Dad.',
  home:'He came straight through the door this time. His coat’s still on the hook. He’s off to work.',
  paper:'He took a bundle of the evening edition. Says there’s a shortage of decent paper out at the dig.',
  quiet:'He asked me to put your copy of the appeal under the glass on the desk. You’re in there with the family now.'
 },
 'Merrit Fenn':{
  thanks:'Thank you for putting the time down.',
  door:'I could hear your voice through the door. For a minute I was back in the cockpit, waiting for you to tell me I could go.',
  order:'When you call me up, use my name. Leave the part about cutting the drive to me.',
  cold:'Rook, I’m out here by the lock. Take a reading while the motor’s cold. Then come along with me.',
  run:'Got it. Stay close enough to see my tail lights. I want you to hear the change when the pump cuts in.',
  pause:'I’m going to take another turn. Come up alongside when you’re ready.',
  pump:'There. That little knock, just the once. I thought it was the drive. It’s the buckle on my bag.',
  hot:'She’s warm now. Give me one more reading before I turn in.',
  pass:'I’ve got the strip. There’s a whole line of green where the gap used to be.',
  finish:'I’ll take it from here, Rook. Tell Nell I’ve gone to fetch the next load.',
  again:'I kept the motor cold for you. We can go round again if you like.'
 }
};

function fennLine(key){
 const speaker=Object.hasOwn(fennVoices['Merrit Fenn'],key)?'Merrit Fenn':'Nell Fenn';
 return {speaker,line:fennVoices[speaker][key]};
}
function hearFenn(...keys){
 if(prefs.voice)AudioDeck.playConversation('Nell Fenn',keys.map(fennLine));
}
function fennListen(){
 return prefs.voice?button('Listen again','fenn:listen','act'):'';
}
function familyLines(s){
 const f=s.family;
 if(f?.home)return ['home',s.decision==='print'?'paper':'quiet'];
 if(f?.ready)return ['invite'];
 if(f?.door)return ['door','order'];
 if(f?.asked)return [f.asked];
 return [s.decision==='print'?'printed':'private'];
}
function fennLedger(s){
 const f=s.family;
 const seal='<svg class="fenn-stamp" viewBox="0 0 50 48" aria-hidden="true"><path d="M4 23L24 4L46 22M10 18L9 41L40 40L39 17M21 41L22 28L30 27L30 40M14 22L18 22L18 26L14 26ZM33 11L33 5L38 5L38 15"/></svg>';
 let page='<div>Berth 06 · '+esc(s.inquiry.tug)+'<small>14:08:11 &nbsp; Log entry<br>14:08:48 &nbsp; Clamps closed</small></div>';
 if(f?.ready){
  const trace=f.ranges;
  page='<div>Drive test · M. Fenn<small>Cold '+(f.home?'✓':'□')+' &nbsp; 24 s '+(f.home?'✓':'□')+' &nbsp; Warm '+(f.home?'✓':'□')+'</small></div>';
  if(trace?.length===24){
   // The height of each tick is the actual separation in metres. An
   // interruption suspends sampling rather than inventing a flat segment.
   const ticks=trace.map((range,i)=>'M'+(i*10+5)+' 34v-'+Math.max(1,Math.round(range/10))).join('');
   page+='<div>Separation · '+Math.min(...trace)+'–'+Math.max(...trace)+' m'+
    '<svg viewBox="0 0 240 36" width="100%" aria-hidden="true"><path stroke="#95774b" stroke-dasharray="2 2" d="M0 3H240"/>'+
    '<path stroke="#24604b" stroke-width="6" d="'+ticks+'"/></svg><small>One mark per second in range</small></div>';
  }
 }
 return '<div class="supper-ticket fenn-ledger">'+seal+'FENN / '+(s.decision==='print'?'PUBLIC':'PRIVATE')+page+'</div>';
}
function fennFamilyCard(s){
 const f=s.family,first=!f?.asked;
 const quote=familyLines(s).map(key=>{
  const {speaker,line}=fennLine(key);
  return '<p><b>'+speaker+'</b> “'+esc(line)+'”</p>';
 }).join('');
 const link=(title,id)=>button(title,'fenn:'+id,'act');
 let actions='',detail='';
 if(first){
  detail='<p>There’s a new entry on the last page of the ledger. Under time of arrival, in three different hands, it says “when the clamps close.”</p>';
  if(fennClaimAvailable())actions=link('Ask Nell about her father','bench');
 }else if(f.home){
  detail='<p>Test strip filed · '+f.seconds+' s in company · cold and warm readings signed.</p>';
 }else if(f.ready){
  const reason=p.mission?p.mission.def?.fennFlight?'Test flight open. Launch to continue.':'Finish your current assignment first.':contractRestriction(fennJob());
  detail='<p>Take a cold scan. Fly within 310 m of Merrit for 24 seconds, then scan again and land here. The yard pays 420 cr for both readings.</p>';
  if(reason)detail+='<p>'+esc(reason)+'</p>';
  else actions=link('Launch with Merrit · 420 cr','fly');
 }else if(f.door){
  actions=link('Merrit, what do you need?','invite');
 }else{
  if(f.asked==='seal')detail='<details><summary>My release record</summary><p>'+esc(fennRecord())+'</p></details>';
  if(!f.seal)actions+=link('Who drew the houses in the ledger?','house');
  if(!f.name)actions+=link('Does he want to see me?','name');
  actions+=link('Speak to Merrit in the doorway','door');
 }
 return '<article class="leftcard section fenn-counter"><span class="eyebrow">Nell Fenn · Accounts</span>'+
  '<h2>'+esc(first?s.inquiry.tug+' is flying again':'The first turn')+'</h2>'+quote+fennLedger(s)+detail+
  '<div class="actions">'+actions+fennListen()+'</div></article>';
}
function fennFamilyAction(key,s){
 if(!s?.sent||!fennAtCounter()||lastPortTab!=='bar'||residentVisit()?.selected)return;
 if(key==='listen'){
  if(s.inquiry)hearFenn(...familyLines(s));
  else if(s.kept)hearFenn('lead');
  else if(s.decision)hearFenn(s.decision==='print'?'print':'thanks');
  else if(s.met)hearFenn('slips','choice');
  else hearFenn('meet');
  return;
 }
 if(!s.kept||!s.inquiry)return;
 const f=s.family;
 if(key==='bench'&&!f)s.family={asked:'bench'};
 else if(!f||f.home)return;
 else if(['house','name'].includes(key)&&!f.door){
  const line=key==='house'?'seal':'name';
  if(f[line])return;
  f[line]=true;f.asked=line;
 }else if(key==='door'&&!f.door)f.door=true;
 else if(key==='invite'&&f.door&&!f.ready)f.ready=true;
 else if(key==='fly'&&f.ready&&!p.mission&&!flight.sequence){
  startMission('job',0,fennJob());return;
 }else return;
 save();refreshStation();hearFenn(...familyLines(s));
 ui.querySelector('.fenn-counter')?.scrollIntoView?.({block:'center'});
}
function fennJob(){
 return {title:'The first turn',kind:'Survey',system:p.system,employer:portOwner(p.port),reward:420,rankRequired:1,fennFlight:true,
  brief:'The yard wants a warm reading on Merrit’s new drive. He wants company for the first turn.',
  steps:[{system:p.system,kind:'fennFlight',text:'Take cold and warm readings on Merrit Fenn’s drive.'},
   {system:p.system,kind:'dock',targetName:p.port,text:'Return the test strip to Nell at Verdant Reach.'}]};
}

// The trace is measured only during real time alongside. The paperwork and
// invitation live with the pilot, but a failed run cannot supply a new strip.
function rememberFennFlight(){
 const s=p.mission?.fennRide;
 if(!s||s.returning)return;
 const e=world.find(q=>q.fennPilot&&!q.dead);
 if(e)s.ship=combatShipSnapshot(e);
}
function fennTrack(frame,a){
 // A banked turn on the clear side of the launch fairway. Even on the
 // inbound leg the track stays outside the lock, above through traffic.
 return mountToWorld([330+455*Math.sin(a),210+60*Math.sin(a),325+455*(1-Math.cos(a))],frame.exit,frame.basis,1);
}
function buildFennFlight(){
 const frame=berthFrame(laneRoutePort('Pueblo Station'));
 const s=p.mission.fennRide??={angle:0,seconds:0,queue:[]};
 const pos=fennTrack(frame,s.angle),axis=V.unit(V.sub(fennTrack(frame,s.angle+.01),pos));
 return add('traffic','Merrit Fenn',pos,{mission:true,fennPilot:true,vesselClass:'Survey pilot',
  model:5,scale:3,r:8,faction:p.mission.employer,cargo:{},health:135,maxHealth:135,shield:45,
  yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1]),...s.ship});
}
function fennStatus(){
 const s=p.mission?.fennRide;
 if(!s||s.returning||step()?.kind!=='fennFlight'||p.system!==p.mission.system)return;
 if(!s.cold)return 'COLD · SCAN MERRIT';
 if(s.hot)return 'WARM · SCAN MERRIT';
 if(s.sampled)return 'STRIP · TRANSMITTING';
 return (s.out?'CLOSE TO 310 M':'IN COMPANY')+' · '+Math.floor(s.seconds)+'/24 S';
}
function fennOrders(){
 const s=p.mission.fennRide;
 if(!s)return [step().text,'Look for Merrit just outside the lock.'];
 if(!s.cold||s.hot)return [fennStatus(),'Select Merrit · Scan within 700 m'];
 return [fennStatus(),s.sampled?'Wait for Merrit to read back the strip.':'Formation or manual · stay within 310 m'];
}
function fennCall(key){
 const {speaker,line}=fennLine(key);
 say(line,speaker,1);
 // The radio clock holds while a recording is playing. Keep a reading
 // interval for subtitles without adding eight seconds to every short reply.
 radio.time=Math.max(4,line.length*.06+.7);
}
function scanFenn(e){
 const s=p.mission?.fennRide;
 if(!s||s.returning||e.dead||mode!=='flight'||flight.sequence)return;
 if(!inInspectionRange(e)){notify('Close to 700 m for a drive reading.');return}
 if(!s.cold){
  s.cold=true;s.out=dist(e.pos,flight.pos)>310;
  s.queue.push('run','radio');
 }else if(s.hot){
  s.hot=false;s.sampled=true;s.queue.push('pass','finish');
 }else{notify(fennOrders()[1]);return}
 e.scanned=true;sound('scan');notify(fennStatus());save();
}
function flyFenn(e,dt){
 const s=p.mission?.fennRide;
 if(!s||dt<=0||mode!=='flight'||flight.sequence)return;
 const port=laneRoutePort('Pueblo Station');
 if(!s.cold){
  if(!radio?.time&&!e.fennCalled){e.fennCalled=true;fennCall(s.called?'again':'cold');s.called=true}
  return;
 }
 s.angle=(s.angle+dt*.135)%(2*Math.PI);
 const aim=fennTrack(berthFrame(port),s.angle+.1);
 steerPatrol(e,aim,Math.min(68,dist(e.pos,aim)/.75),dt);
 e.roll+=(.14-e.roll)*Math.min(1,dt*2);
 if(!s.hot&&!s.sampled){
  const range=dist(e.pos,flight.pos);
  s.out=range>310;
  if(s.out){
   s.away=(s.away||0)+dt;
   if(s.away>=8&&!s.paused&&!radio?.time&&!s.queue.length){s.paused=true;fennCall('pause')}
  }else{
   s.away=0;
   const before=s.seconds;
   s.seconds=Math.min(24,before+dt);
   if(Math.floor(s.seconds)>Math.floor(before))(s.ranges??=[]).push(Math.round(range));
   if(before<12&&s.seconds>=12)s.queue.push('pump');
   if(before<18&&s.seconds>=18)s.queue.push('view');
   if(s.seconds>=24){s.hot=true;s.queue.push('hot');save()}
  }
 }
 if(radio?.time)return;
 if(s.queue.length){
  const key=s.queue.shift();
  if(key!=='hot'||!s.sampled)fennCall(key);
 }else if(s.sampled){
  // Release him to the traffic controller without despawning in the canopy.
  s.returning=true;delete s.ship;delete e.fennPilot;
  e.mission=false;e.routeDestination=port.id;
  progressStage();
 }
}
function fileFennStrip(m){
 const f=p.fennClaim.family;
 f.home=true;f.seconds=m.fennRide.seconds;f.ranges=m.fennRide.ranges;
 log('The first turn · Merrit signed the warm reading himself. Nell took the strip back to the yard.');
}
