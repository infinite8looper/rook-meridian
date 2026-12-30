'use strict';

const boardTrials=[
 {name:'Courier circuit',gates:16,pace:365,brief:'Meet Junia Sayer on the grid. Beat her through sixteen gates without firing or making contact. Bring the timing card back to Dispatch.',fee:1700},
 {name:'Thread the needle',gates:14,pace:380,brief:'Qualify on the shipwrights’ slalom. Fourteen frames narrow and widen along the run. A clean crossing is required at each one.',fee:1950},
 {name:'Against the clock',gates:18,pace:405,brief:'Fly the relay test. Each six-gate sector has its own cutoff. Early arrival at one relay buys no time at the next.',fee:2150},
 {name:'Hollis’s open heat',gates:22,pace:300,brief:'Race Denny Hollis on the Founders’ circuit. Cross all 21 frames in order, then take the flag at the opening ring. The range is cold. Hold fire, stay clear of Hollis and reach each gate within thirty seconds.',fee:4200},
 {name:'The slag run',gates:22,pace:0,brief:'Beat Hollis through all 22 gates of the long circuit. Charge cruise on the opening straight. The flag is at the far end. No contact or firing. Each gate closes after thirty seconds.',fee:6300}
];
const hollisHeatIndex=3,slagRunIndex=4;
function isWagerTrial(s){
 return s?.variant===hollisHeatIndex||s?.variant===slagRunIndex;
}
function flyingOpenHeat(){
 const race=p.mission?.trial;
 return isWagerTrial(race)&&race.phase==='lap'&&p.system===p.mission.system;
}
function openHeatAvailable(){
 return p.system==='Dublin'&&p.port==='Battleship Wager'&&!p.mission&&(p.slot==='free'||p.oreApproach||p.slot==='classic'&&p.chapter>=6);
}
function slagRunQualified(){
 // A winning story pilot already knows Hollis. A visiting pilot needs a
 // classified finish, even if the difficulty has changed since that lap.
 return p.hollisTime>0||Object.entries(p.trialRecords||{}).some(([key,time])=>
  key.startsWith('Dublin/Battleship Wager/'+hollisHeatIndex+'/')&&time>0);
}
function openHeatDesk(){
 if(!openHeatAvailable())return '';
 const card=variant=>{
  const event=boardTrials[variant],best=p.trialRecords?.[trialRecordKey({variant,difficulty:prefs.difficulty})];
  const long=variant===slagRunIndex;
  return '<article class="leftcard"><h2>'+event.name+'</h2><p>'+
   (long?'36.83 km · Open speed':'20.53 km · 300 m/s limit')+' · '+num(event.fee)+' cr purse'+
   (best?'<br>Personal best '+best.toFixed(2)+' s':'')+'</p>'+
   (long?button('Enter the slag run','hollisheat:long','act'):button('Take the starting berth','hollisheat','act'))+
   '<p>'+event.brief+'</p></article>';
 };
 return '<section class="heat-board">'+card(hollisHeatIndex)+(slagRunQualified()?card(slagRunIndex):
  '<article class="leftcard"><h2>The slag run</h2><p>File a winning Founders’ timing card to race Hollis on the long circuit.</p></article>')+'</section>';
}
function enterOpenHeat(course=''){
 if(mode!=='station'||!openHeatAvailable()||course&&course!=='long')return;
 if(course==='long'&&!slagRunQualified())return;
 const variant=course==='long'?slagRunIndex:hollisHeatIndex,event=boardTrials[variant];
 startMission('job',variant,{title:event.name,brief:event.brief,kind:'Time trial',system:p.system,reward:event.fee,
  employer:portOwner(p.port),steps:trialSteps(variant,p.port,p.system)});
}
function trialSteps(variant,issuer,system){
 const trial=boardTrials[variant];
 return [{kind:'boardTrial',variant,issuer,system,text:trial.brief,allowance:trial.fee},
  {kind:'dock',trialDesk:true,targetName:issuer,system,text:'File the signed timing card at '+issuer+' Dispatch.'}];
}
function trialOffset(variant,index,count){
 const u=(index+1)/count,a=2*Math.PI*u;
 if(variant===0)return [4800*(1-Math.cos(a)),620*Math.sin(2*a),5350*Math.sin(a)];
 if(variant===1)return [680*Math.sin((index+1)*1.35),420*Math.sin((index+1)*.94),1750*(index+1)];
 return [2500*Math.sin(a*1.75),1100*Math.sin(a*1.5),2300*(index+1)];
}
function layBoardTrial(st){
 if(isWagerTrial(st)){
  const long=st.variant===slagRunIndex,grid=long?wagerLongGrid():foundersGrid(),gates=[];
  let previous=grid,length=0;
  for(let i=0;i<wagerGateCount;i++){
   const gate=long?wagerLongGate(i):foundersGate(i);length+=dist(previous,gate.pos);previous=gate.pos;
   gates.push({pos:gate.pos.slice(),axis:gate.gateAxis.slice(),radius:gate.r,length});
  }
  return {variant:st.variant,difficulty:prefs.difficulty,grid,gates,length,pace:boardTrials[st.variant].pace,
   phase:'grid',attempt:1,elapsed:0,passed:0,rivalPassed:0,rivalArc:0,splits:[],sectorStart:0};
 }
 const spec=boardTrials[st.variant],port=world.find(e=>e.name===st.issuer&&hasFixedBerth(e));
 const origin=port?navigationPoint(port):flight.pos,seed=hash([p.system,st.issuer,st.variant].join('/'));
 const solids=world.filter(e=>hasFixedBerth(e)||['gate','lane','rock'].includes(e.kind));
 const difficulty=prefs.difficulty,pace=spec.pace*({Cadet:.80,Pilot:1,Ace:1.24}[difficulty]||1);
 const offsets=Array.from({length:spec.gates},(_,i)=>trialOffset(st.variant,i,spec.gates));
 let best=null,bestGap=-Infinity;
 for(let attempt=0;attempt<32;attempt++){
  const yaw=(seed%360)*Math.PI/180+attempt*2.39996,basis=V.basis(yaw,0),out=basis[2];
  const grid=V.add(origin,V.add(V.mul(out,5000+(attempt%4)*1200),[0,1700+Math.floor(attempt/8)*1700,0]));
  const points=[grid,...offsets.map(([x,y,z])=>V.add(grid,V.add(V.mul(basis[0],x),V.add([0,y,0],V.mul(out,z)))))];
  // The finish line sits beyond the grid, leaving two separate physical objects.
  if(st.variant===0)points[points.length-1]=V.add(grid,V.mul(out,-180));
  let gap=Infinity;
  for(let i=1;i<points.length;i++)for(const e of solids){
   const size=hasFixedBerth(e)?berthBodyRadius(e)+150:Math.max(e.r,e.scale*2.7);
   gap=Math.min(gap,segmentGap(points[i-1],points[i],e.pos)-size);
  }
  if(gap>bestGap){best=points;bestGap=gap}
  if(gap>550)break;
 }
 const gates=[],limits=[],points=best;let length=0,sector=0;
 for(let i=1;i<points.length;i++){
  const leg=dist(points[i-1],points[i]),axis=V.unit(V.sub(points[Math.min(i+1,points.length-1)],points[i-1]));
  const radius=st.variant===1?[75,60,46,65,54,40,55][(i-1)%7]:st.variant===0?92:80;
  length+=leg;sector+=leg;
  gates.push({pos:points[i],axis,radius,length});
  if(i%6===0&&st.variant===2){limits.push(sector/pace+5);sector=0}
 }
 return {variant:st.variant,difficulty,grid:points[0],gates,length,pace,limits,limit:length/pace+8,
  phase:'grid',attempt:1,elapsed:0,passed:0,splits:[],sectorStart:0};
}
function trialMark(s){
 if(isWagerTrial(s)&&s.phase==='lap')return s.variant===slagRunIndex?wagerLongGate(s.passed):foundersGate(s.passed);
 return s.phase==='lap'?world.find(e=>e.trialGate===s.passed):world.find(e=>e.trialGrid);
}
function buildBoardTrial(st){
 const s=p.mission.trial??=layBoardTrial(st);
 s.issuer=st.issuer;
 add('waypoint','Timing grid',s.grid.slice(),{mission:true,trialGrid:true,r:3});
 if(!isWagerTrial(s))for(const [i,g] of s.gates.entries())add('ring','Timing gate '+(i+1)+' / '+s.gates.length,g.pos.slice(),{
  mission:true,trialGate:i,r:g.radius,scale:g.radius,gateAxis:g.axis,yaw:Math.atan2(g.axis[0],g.axis[2]),pitch:Math.asin(g.axis[1])});
 if(s.variant===0){
  const rival=add('racer','Junia Sayer · postal flight',s.grid.slice(),{trialRival:true,mission:true,scale:2.6,r:8,model:40,health:240,shield:100});
  flyPostalRival(s,rival);
 }
 if(isWagerTrial(s)){
  const rival=add('racer','Denny Hollis',s.grid.slice(),{trialRival:true,mission:true,scale:2.6,r:8,model:40,
   hullIndex:U.ships.findIndex(h=>h.model===40),health:240,shield:100});
  stageOpenHeatRival(rival,s);
  if(s.rivalPos)Object.assign(rival,{pos:s.rivalPos.slice(),yaw:s.rivalYaw,pitch:s.rivalPitch,roll:s.rivalRoll||0,vel:s.rivalVel?.slice()||[0,0,0]});
 }
 return trialMark(s);
}
function stageOpenHeatRival(rival,s){
 const pos=s.variant===slagRunIndex?V.add(s.grid,[36,0,0]):hollisGrid(),axis=V.unit(V.sub(s.gates[0].pos,pos));
 Object.assign(rival,{pos,vel:[0,0,0],yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1]),roll:0});
 delete rival.racePath;
}
function flyPostalRival(s,rival){
 const gates=s.gates,travel=s.phase==='lap'?s.elapsed*s.pace:0;
 let i=gates.findIndex(g=>g.length>=travel);if(i<0)i=gates.length-1;
 const from=i?gates[i-1].pos:s.grid,to=gates[i].pos;
 const previous=i?gates[i-1].length:0,delta=V.sub(to,from),axis=V.unit(delta);
 const fraction=clamp((travel-previous)/(gates[i].length-previous),0,1);
 // Bend between timing planes and cross each one in the starboard half of the frame.
 const before=i?gates[i-1].axis:axis,after=gates[i].axis;
 const side=dir=>V.unit(V.cross([0,1,0],dir));
 const start=V.add(from,V.mul(side(before),32)),end=V.add(to,V.mul(side(after),32));
 const leg=dist(start,end),t=fraction,t2=t*t,t3=t2*t;
 rival.pos=V.add(V.add(V.mul(start,2*t3-3*t2+1),V.mul(end,3*t2-2*t3)),V.add(V.mul(before,leg*(t3-2*t2+t)),V.mul(after,leg*(t3-t2))));
 const tangent=V.unit(V.add(V.mul(V.sub(end,start),6*t-6*t2),V.add(V.mul(before,leg*(3*t2-4*t+1)),V.mul(after,leg*(3*t2-2*t)))));
 rival.yaw=Math.atan2(tangent[0],tangent[2]);rival.pitch=Math.asin(clamp(tangent[1],-1,1));
 rival.vel=V.mul(tangent,s.phase==='lap'?s.pace:0);
}
function resetBoardTrial(s,reason){
 Object.assign(s,{phase:'grid',attempt:s.attempt+1,reason,elapsed:0,passed:0,splits:[],sectorStart:0});
 clearFrameMiss(s);delete s.motion;
 const mark=trialMark(s);if(mark)objectiveId=focusId=mark.id;
 const rival=world.find(e=>e.trialRival);
 if(isWagerTrial(s)){
  s.rivalPassed=s.rivalArc=s.gateStart=0;delete s.rivalFinish;delete s.rivalPos;delete s.rivalYaw;delete s.rivalPitch;delete s.rivalVel;
  delete s.rivalRoll;delete s.whiteTrace;
  if(rival)stageOpenHeatRival(rival,s);
 }else if(rival)flyPostalRival(s,rival);
 notify(reason+' · return to the timing grid.',4000);save();
}
function trialDeadline(s){
 if(isWagerTrial(s))return Math.min((s.gateStart||0)+30,s.rivalFinish??Infinity);
 return s.variant===0?s.length/s.pace:s.variant===1?s.limit:s.sectorStart+s.limits[Math.floor(s.passed/6)];
}
function trialOrders(s){
 if(s.phase==='grid')return ['Meet at the timing grid',s.reason?s.reason+' · return for attempt '+s.attempt:'Approach the grid and slow below 45 m/s.'];
 if(s.phase==='countdown')return ['Hold at the timing grid','Start in '+Math.ceil(s.countdown)+' · keep within 110 m'];
 const gate=s.gates[s.passed],left=Math.max(0,trialDeadline(s)-s.elapsed);
 const split=isWagerTrial(s)?'Time to gate':s.variant===2?'Sector '+(1+Math.floor(s.passed/6)):s.variant===0?'Sayer to finish':'Time left';
 return ['Gate '+(s.passed+1)+' / '+s.gates.length+' · '+split+' '+left.toFixed(1)+' s',
  s.missed===s.passed?missedFrameHint(s,trialMark(s)):isWagerTrial(s)?(s.passed>s.rivalPassed?'Rook leads':s.passed<s.rivalPassed?'Hollis leads':'Same timing sector'):s.variant===0?(gate.length-dist(flight.pos,gate.pos)>=s.elapsed*s.pace?'Rook leads':'Sayer leads'):'Clear opening '+Math.round(gate.radius*2)+' m'];
}
// The course remains hand-flown. Grid approach, cruise and the signed
// return card use the same flight inputs as the pilot's keyboard.
function trialGuide(){
 const s=p.mission?.trial,st=step();
 if(!s||p.mission.system!==p.system||!(st?.kind==='boardTrial'||st?.trialDesk))return;
 const home=!!st.trialDesk,goal=home?obj():trialMark(s);
 const offer=(title,hint,key,label)=>{
  const active=key&&mode==='flight'&&!p.port&&goal&&!goal.dead&&!transit&&!warp&&!flight.sequence&&!flight.dockingWait;
  const control=active?{label,key,action:'trialhelm:'+s.attempt+'/'+s.phase+'/'+s.passed+'/'+goal.id+'/'+key+(key==='KeyC'&&(flight.cruise||flight.charge)?'/cancel':'')}:null;
  return {title,hint,control};
 };
 if(home){
  const name=DisplayNames.text(st.targetName);
  const title='Finish '+s.finish.toFixed(2)+' s · '+name;
  if(trialDeskReady())return offer(title,'Dispatch → File timing card to collect '+num(p.mission.def.reward)+' cr.');
  if(!goal||p.port)return offer(title,'Return to '+name+' and file the timing card.');
  if(flight.auto===goal.id&&(flight.autoMode==='dock'||flight.berthQueued))
   return offer(title,'Approaching the berth · file the card at Dispatch.');
  if(target()!==goal)return offer(title,'Objective (N) → Dock (F3)','KeyN','Select receiving berth');
  return offer(title,'Dock (F3) · file the card at Dispatch.','F3','Dock at '+name);
 }
 const [title,hint]=trialOrders(s);
 if(p.port)return offer(title,'Launch, then use Go To (F2) for the timing grid.');
 if(!goal||s.phase==='countdown')return offer(title,hint);
 if(s.phase==='grid'){
  if(flight.auto===goal.id||flight.localCourse?.destination===goal.id)
   return offer(title,'Approaching grid · let the ship slow before the count.');
  if(dist(flight.pos,s.grid)<100&&flight.speed<45)return offer(title,hint);
  if(target()!==goal)return offer(title,hint,'KeyN','Select timing grid');
  return offer(title,hint,'F2','Go to the grid');
 }
 if(s.phase==='lap'){
  if(target()!==goal)return offer(title,hint,'KeyN','Select gate '+(s.passed+1));
  if(s.missed===s.passed&&frameReturn(s,goal))
   return flight.cruise||flight.charge?offer(title,hint,'KeyC','Cancel cruise'):offer(title,hint);
  // Cruise needs room. The last stretch to a gate is flown on the throttle.
  if(!flight.cruise&&!flight.charge&&!(p.cruiseDisabled>0)&&dist(flight.pos,goal.pos)>1200)
   return offer(title,'Steer through the marked gate · Cruise (C)','KeyC','Engage cruise');
 }
 return offer(title,hint);
}
function updateBoardTrial(dt,from){
 const s=p.mission.trial;
 if(s.phase==='grid'){
  if(dist(flight.pos,s.grid)<100&&flight.speed<45&&!getE(flight.auto)?.trialGrid){
   s.phase='countdown';s.countdown=3;delete s.reason;wagerSay('three');save();
  }
  return;
 }
 if(s.phase==='countdown'){
  if(dist(flight.pos,s.grid)>110){resetBoardTrial(s,'False start');return}
  const prior=Math.ceil(s.countdown);s.countdown=Math.max(0,s.countdown-dt);
  if(!s.countdown){
   s.phase='lap';s.portStart=true;const gate=trialMark(s);objectiveId=focusId=gate.id;wagerSay('go');save();
  }else if(Math.ceil(s.countdown)!==prior)wagerSay(s.countdown>1?'two':'one');
  return;
 }
 const start=s.elapsed;s.elapsed+=dt;
 const rival=world.find(e=>e.trialRival);
 if(isWagerTrial(s)&&rival)flyWagerRival(rival,s,dt);
 else if(rival)flyPostalRival(s,rival);
 const deadline=trialDeadline(s);
 const mark=trialMark(s),fraction=from&&mark?wagerCrossing(from,flight.pos,mark):null;
 if(fraction!=null&&start+dt*fraction<=deadline){
  if(isWagerTrial(s))readQuayLamps(s,mark,from,fraction);
  const time=start+dt*fraction;s.passed++;clearFrameMiss(s);sound('scan');
  if(isWagerTrial(s))s.gateStart=time;
  if(s.passed%({0:4,1:7,2:6,3:5,4:5}[s.variant])===0){s.splits.push(time);s.sectorStart=time}
  if(s.passed===s.gates.length){
   s.phase='finished';s.finish=time;if(isWagerTrial(s))wagerSay('win');progressStage();return;
  }
  const next=trialMark(s);objectiveId=focusId=next.id;save();return;
 }
 if(s.elapsed>deadline){resetBoardTrial(s,isWagerTrial(s)?(s.rivalFinish!=null?'Hollis took the flag':'Gate time expired'):s.variant===0?'Sayer took the flag':s.variant===1?'Qualification time expired':'Relay cutoff missed');return}
 if(s.missed===s.passed&&mark&&!frameReturn(s,mark))clearFrameMiss(s);
 if(from&&mark&&missedFrame(s,mark,from)){
  save();notify('Missed gate '+(s.passed+1)+' · '+missedFrameHint(s,mark));
 }
}
function trialDeskReady(){return !!step()?.trialDesk&&p.mission?.trial?.phase==='finished'&&p.port===step().targetName&&p.system===p.mission.system}
function trialRecordKey(s){return [p.system,s.issuer||p.port,s.variant,s.difficulty].join('/')}
function trialDelta(time,best){
 if(!Number.isFinite(best))return '';
 const hundredths=Math.round(time*100)-Math.round(best*100);
 return ' · '+(hundredths>0?'+':'')+(hundredths/100).toFixed(2)+' s vs best';
}
function trialDeskBody(){
 const s=p.mission.trial,key=trialRecordKey(s),previous=p.trialRecords?.[key],splits=p.trialBestSplits?.[key];
 const qualifies=s.variant===hollisHeatIndex&&!slagRunQualified();
 return '<article class="leftcard trial-result"><header><div><h2>'+esc(boardTrials[s.variant].name)+'</h2><strong>Finish '+
  s.finish.toFixed(2)+' s'+trialDelta(s.finish,previous)+'</strong></div>'+button('File timing card','trialreceipt','act primary')+'</header>'+
  (qualifies?'<p>File this card to enter the slag run at the Wager concourse.</p>':'')+
  '<div class="courier-waybill"><header>Dispatch timing office · '+esc(s.difficulty)+'<b>Attempts '+s.attempt+'</b></header><dl>'+
  s.splits.map((time,i)=>'<dt>Split '+(i+1)+'</dt><dd>'+time.toFixed(2)+' s'+trialDelta(time,splits?.[i])+'</dd>').join('')+
  '<dt>Previous personal best</dt><dd>'+(previous?previous.toFixed(2)+' s':'First classified finish')+'</dd></dl></div></article>';
}
function fileTrialReceipt(){
 if(mode!=='station'||!trialDeskReady())return;
 const s=p.mission.trial,key=trialRecordKey(s);p.trialRecords??={};
 if(s.finish<=(p.trialRecords[key]??Infinity)){
  p.trialRecords[key]=s.finish;
  p.trialBestSplits??={};p.trialBestSplits[key]=s.splits.slice();
 }
 log(boardTrials[s.variant].name+' · '+s.finish.toFixed(2)+' s · '+s.difficulty+' · '+p.port);progressStage();
}
function interruptBoardTrial(reason){
 const s=step()?.kind==='boardTrial'&&p.mission.system===p.system&&p.mission.trial;
 if(s&&(s.phase==='lap'||s.phase==='countdown'))resetBoardTrial(s,reason);
}
function timingCardAvailable(){return !!p?.mission&&(!!p.mission.trial||wagerIsRunning())}
function trialInstrumentHTML(){
 return '<div class="field-receiver race-card"><div class="receiver-heading"><b>Timing card</b><output data-trial-clock></output></div><output data-trial-gate></output><output data-trial-split></output>'+
 consoleControl('Select objective','KeyN')+'</div>';
}
function trialTiming(s){
 const key=trialRecordKey(s),i=s.splits.length-1,best=p.trialBestSplits?.[key]?.[i];
 const split=s.phase==='finished'?'Finish '+s.finish.toFixed(2)+' s'+trialDelta(s.finish,p.trialRecords?.[key]):
  Number.isFinite(best)?'Split '+(i+1)+' · '+s.splits[i].toFixed(2)+' s'+trialDelta(s.splits[i],best):
  i>=0?'Recorded splits · '+s.splits.map(t=>t.toFixed(1)).join(' / ')+' s':'Awaiting first split';
 return {'clock':(s.finish??s.elapsed).toFixed(1)+' s','gate':s.phase==='finished'?'Classified · file at Dispatch':trialOrders(s).join(' · '),
  split};
}
function updateTrialInstrument(host){
 if(!timingCardAvailable())return;
 const fields=p.mission.trial?trialTiming(p.mission.trial):wagerTiming(wagerState());
 for(const [name,text] of Object.entries(fields)){const el=host.querySelector('[data-trial-'+name+']');if(el&&el.textContent!==text)el.textContent=text}
}
function updateTrialClock(button){
 const s=p.mission?.trial;button.hidden=!timingCardAvailable()||p.system!==p.mission.system;
 if(button.hidden)return;
 if(!s)return wagerClockButton(button,wagerState());
 let text=s.phase==='finished'?'Finish '+s.finish.toFixed(1):s.phase==='grid'?'Timing grid':s.phase==='countdown'?'Start '+Math.ceil(s.countdown):'G'+(s.passed+1)+' · '+Math.max(0,trialDeadline(s)-s.elapsed).toFixed(1)+' s';
 if(button.textContent!==text)button.textContent=text;
 button.dataset.urgent=String(s.phase==='countdown'||s.phase==='lap'&&trialDeadline(s)-s.elapsed<10);
}
