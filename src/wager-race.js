'use strict';

const wagerTalk={
 summons:['Kade','Elias, Mara found a name in the old flight books. Denny Hollis used to fly Quill into the mines. He lives on the Wager in Greenwater. Take your own ship. I owe Mara a hand with the prints.'],
 bar:['Elias Rook','Evening. Which of these gentlemen is Denny Hollis? I was told he flew Professor Quill out to the mines.'],
 tender:['Bartender','Nobody out here uses a passenger’s name that loud. See the man with the broken watch? Take your drink up to the glass. He likes to see who’s listening.'],
 watch:['Denny Hollis','That look usually means somebody wants the time. The hands stopped on the back turn fourteen years ago. Still the best lap I ever flew.'],
 passenger:['Elias Rook','I’m looking for one of your old passengers. Rowan Quill. Doctor Senet is waiting for him on Greyhaven.'],
 door:['Denny Hollis','Had a pair through that door yesterday who wanted Rowan too. Very civil. Even bought a round. Their ship outside had six gun ports. What did you bring me?'],
 money:['Elias Rook','I can pay for an introduction. What did he pay you for the run?'],
 fare:['Denny Hollis','Four boxes of pears. Couldn’t get anything green out here that year. Bought one of my mechanics another week with his teeth. Put your money away.'],
 clock:['Elias Rook','That watch has a second hand painted on the glass. Who were you racing the day it broke?'],
 partner:['Denny Hollis','My sister Mae. She came through the last gate upside down and took the flag off my nose. When we lost her I had that hand painted where she crossed.'],
 offer:['Denny Hollis','One circuit. Beat me past the last lamp and I’ll tell you where he is. Say it here, in front of these people. I won’t be giving his berth out on an open channel.'],
 sign:['Elias Rook','You have a race. When I bring the ship back, you meet me on the landing deck and tell me where to go.'],
 announce:['Bartender','Another glass on the board for Elias Rook. He’s flying against Hollis. Anyone at the forward windows, leave room for the mechanics.'],
 wait:['Denny Hollis','All right. I keep the watch here until you want to take the start.'],
 decline:['Elias Rook','Leave my name off the board. If I put my ship in that field, I want to know I can bring her out again.'],
 returnTender:['Bartender','Denny kept your glass. There, under the clock. I nearly put it through the wash twice.'],
 returnRook:['Elias Rook','You kept that other place on the grid for me?'],
 returnHollis:['Denny Hollis','I told the starters to leave it open. Same bargain, Rook. You cross the line ahead of me and we talk about Rowan.'],
 grid:['Denny Hollis','I’m holding short of the first gate. Bring your nose up beside mine on the grid. I want you to see the lamps from here.'],
 atGrid:['Elias Rook','I can see the first three gates. That fourth one looks like it’s down in the slag. You built this out of a freight line?'],
 rules:['Lane control','Both transponders received. One lap. Pass each gate in order. No weapons, no contact. We score the nose of the ship at the final gate.'],
 answer:['Denny Hollis','It was the only freight line in Greenwater with a bend worth flying. Mind the ridge on the way back. The lamps there look closer than they are.'],
 three:['Lane control','Three.'],two:['Lane control','Two.'],one:['Lane control','One.'],go:['Lane control','Start! The course is yours.'],
 qLead:['Bartender','First quarter, Rook is in front. You lot at the back can see it on the repeater.'],
 qTrail:['Bartender','First quarter to Hollis. Rook is still on the course.'],
 hLead:['Lane control','Half distance. Rook leads the Wager.'],hTrail:['Lane control','Half distance. Hollis has the lead.'],
 guns:['Denny Hollis','Wake up the old range lights, lads. Let’s give those people at the windows a finish.'],
 object:['Elias Rook','Those are firing platforms, Hollis. Is that how you got that time on your watch?'],
 win:['Lane control','Elias Rook takes the flag. The Wager has a new name on the board.'],
 promise:['Denny Hollis','You flew it clean. Landing control has your number. I’ll meet you down on the landing deck. Leave the radio off.'],
 lose:['Denny Hollis','My nose over the line first. The old watch stays on the wall. If you want the other berth on the grid again, it’s yours.'],
 foul:['Lane control','Red flag. Weapons fire or ship contact invalidates the lap. Return to the starting grid.'],
 again:['Denny Hollis','Take the grid when you’re ready, Rook. All the lamps are back on.'],
 private:['Denny Hollis','Now look at them. Five minutes ago every face was pressed against the glass. Give them a time to argue about and they’ll leave us alone.'],
 paidClock:['Elias Rook','Mae would have taken us both on that last turn. Where did you take Rowan?'],
 paidFare:['Elias Rook','If the professor’s brought another crate of pears, I’ll see that it gets back to your mechanics. Where do I find him?'],
 address:['Denny Hollis','Bellwether, an old mine taken over by pirates. A tug took his cases across from here. The second fix is in the shadow of an ore stack. Go to the first one before you turn.'],
 why:['Elias Rook','Why make me do all that before you’d help him? You knew who’d been looking.'],
 reason:['Denny Hollis','You came back through my door alone. The other two were too fond of having each other at their backs. I’m trusting you now. Tell Rowan he still has my good coat.']
};
function wagerSay(key){const [speaker,line]=wagerTalk[key];say(line,speaker,1)}
function atWager(){return p.slot==='classic'&&p.chapter===5&&p.system==='Dublin'&&p.port==='Battleship Wager'}
function wagerRoom(){return atWager()&&step()?.wagerRoom}
function canMeetHollis(){return atWager()&&!p.mission&&!waitingForHollis()}
function plotWagerCourse(){
 const path=dispatchItinerary(p.system,'Dublin');
 if(!path.length){notify('No charted route to Greenwater');return}
 p.wagerCourse=true;p.wagerPath=path;p.wagerLanes={};
 const leeds=path.indexOf('Leeds');
 if(p.greyhavenSurvey&&leeds>0&&path[leeds-1]==='Edinburgh'&&path[leeds+1]==='New London'){
  p.wagerLanes.Leeds={route:0,leg:0,fromEdinburgh:true};
 }
 learnPassagePath(path);p.knownSystems=[...new Set([...(p.knownSystems||[]),...path])];
 routeEnd=p.system==='Dublin'?null:'Dublin';const target=routeTarget()||laneRoutePort('Battleship Wager');if(target)focusId=objectiveId=target.id;
 notify(p.hollisBookmark!=null?'Return to Hollis when you are ready to race.':'Meet Hollis in the observation lounge of the Battleship Wager.');save();
}
function wagerRouteLanes(){
 if(!p.wagerCourse||p.mission||routeEnd&&routeEnd!=='Dublin'||!p.wagerPath?.includes(p.system))return [];
 const viaCapital=p.wagerPath.includes('New London');
 if(p.system==='Leeds'&&viaCapital){
  const outbound='Leeds → gate:New London';
  return p.wagerLanes?.Leeds?.fromEdinburgh?['gate:Edinburgh → Leeds',outbound]:[outbound];
 }
 if(p.system==='New London'&&p.wagerPath.includes('Leeds'))return ['gate:Leeds → Waterloo Station','Waterloo Station → gate:Dublin'];
 if(p.system==='Dublin'&&viaCapital)return ['gate:New London → Battleship Blackwater'];
 return [];
}
function wagerApproachLane(){
 const lanes=wagerRouteLanes();if(!lanes.length)return null;
 const {route,leg}=(p.wagerLanes??={})[p.system]??={route:0,leg:0};return escapeLane(lanes[route],leg);
}
function exitWagerApproach(e){
 if(!p.wagerCourse||!e||e!==wagerApproachLane())return false;
 const motion=p.wagerLanes[p.system];motion.leg++;if(!wagerApproachLane()){motion.route++;motion.leg=0}
 const goal=routeTarget()||invitedPort();if(goal)focusId=objectiveId=goal.id;save();return true;
}
function beginWagerCall(fromPort){
 p.wagerDispatch={fromPort,delay:fromPort?12:0,calls:['summons'],heard:[]};
}
function prepareWagerCall(atLaunch){
 if(p.slot!=='classic'||p.chapter!==5||p.mission||p.wagerDispatch||waitingForHollis())return;
 if(p.hollisBookmark!=null){if(atLaunch||!p.wagerCourse)plotWagerCourse();return}
 if(p.wagerCourse)return;
 if(p.hollisCalled){plotWagerCourse();return}
 beginWagerCall(atLaunch);
}
function updateWagerCall(dt){
 if(p.mission)return;
 const call=p.wagerDispatch;if(!call)return;
 call.delay=Math.max(0,call.delay-dt);if(call.delay>1e-6)return;
 playFlightOrders(call,wagerTalk);
 if(!p.hollisCalled&&(radio?.orderBook===call||call.heard.includes('summons'))){
  p.hollisCalled=true;log('Kade traced Rowan Quill’s pilot to the Battleship Wager in Greenwater.');
  if(!call.fromPort)plotWagerCourse();
  save();
 }
 if(call.heard.includes('summons')){delete p.wagerDispatch;if(!p.wagerCourse)plotWagerCourse();save()}
}
function holdWagerCall(e){
 if(!p.wagerDispatch?.fromPort||p.mission||!['station','planet','gate','hole','lane'].includes(e?.kind))return false;
 notify('Incoming dispatch · docking clearance will follow');return true;
}
function wagerLines(room){
 if(room==='winner')return ['private',p.hollisQuestion==='watch'?'paidClock':'paidFare','address','why','reason'];
 if(p.mission.wagerDeclining)return ['decline','wait'];
 if(p.mission.wagerReoffer)return ['returnTender','returnRook','returnHollis','offer','sign','announce'];
 return ['bar','tender','watch','passenger','door',...(p.hollisQuestion==='watch'?['clock','partner']:['money','fare']),'offer','sign','announce'];
}
const wagerWindows={grid:'Starting grid',turn:'First gate',finish:'Finish line'};
function showWagerWindows(view){
 const port=laneRoutePort('Battleship Wager');
 if(!port?.wagerShip||port.name!==p.port||!Object.hasOwn(wagerWindows,view))return;
 showPortWindow('wagerWindow-',view,wagerWindows,'Battleship Wager · Greenwater','Observation deck',wagerRoom()?'Return to Hollis':'Landing deck',wagerRoom()?'wager':'concourse');
 renderWagerWindow(0);
}
function renderWagerWindow(dt){
 const port=laneRoutePort('Battleship Wager'),view=lastPortTab.slice(12);
 if(!port||!Object.hasOwn(wagerWindows,view))return;
 if(!flight.portRequest&&dt>0){
  worldClock+=dt;
  for(const e of world)if(!e.dead&&e.kind==='traffic'&&!e.mission&&!updateNpcLane(e,dt))updateNpcRoute(e,dt);
 }
 const b=berthFrame(port),x=view==='finish'?8:view==='turn'?-8:0;
 const eye=mountToWorld([x,14.5,-6.1],b.mouth,b.basis,1);
 const subject=view==='grid'?wagerGrid():wagerPoint(view==='turn'?0:wagerGateCount-1);
 renderWorld(lookAt(eye,subject,.94,b.basis[1]),true);
}
function showWagerRoom(){
 const room=wagerRoom();if(!room)return;
 const i=p.mission.wagerLine||0,lines=wagerLines(room),key=lines[i],[speaker,line]=wagerTalk[key];
 const atBar=['bar','tender','returnTender'].includes(key);
 mode='station';page='station';lastPortTab='wager';const art=room==='winner'?'wager-payout':key==='announce'?'hovis':atBar?'wager-bar':'wager-deck';
 setStoryBackdrop(art);
 const act=(label,k,primary=false)=>button(label,'wager:'+k,primary?'act primary':'act');
 let buttons=act(i===lines.length-1?'Return to the landing deck':['tender','returnTender'].includes(key)?'Walk to the observation windows':'Continue','next',true);
 if(key==='door')buttons=act('Offer the fare','fare',true)+act('Ask about the watch','watch');
 if(key==='offer')buttons=act('Take the wager','sign',true)+act('Leave the table','later');
 if(room!=='winner'&&!atBar&&key!=='offer')buttons+=button('Look out at the course','dock:wagerWindow-grid','act');
 const terms=key==='offer'?'<h2>Hollis’s wager</h2><dl><dt>Assignment</dt><dd>Beat Denny Hollis in one lap. Find Rowan Quill and bring him back to Greyhaven.</dd><dt>Difficulty</dt><dd>Unknown</dd><dt>Reward</dt><dd>Quill’s lead on the artifact</dd></dl>':'';
 ui.className=terms?'hearth-meeting apron-offer wager-terms':'hearth-meeting';ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Battleship Wager · Greenwater</span><h1>'+ (room==='winner'?'Wager landing deck':atBar?'The lounge bar':'Observation deck')+'</h1></div><nav>'+button('Flight menu','pause','smallBtn')+'</nav></header><section class="hearth-dialogue"><span class="eyebrow">'+esc(speaker)+'</span>'+terms+'<p>'+esc(line)+'</p><div class="actions">'+buttons+'</div></section>';
 ensurePadFocus();AudioDeck.speak(line,speaker);save();
}
function wagerRoomAction(action){
 const room=wagerRoom();if(!room||lastPortTab!=='wager')return;
 const m=p.mission,i=m.wagerLine||0,lines=wagerLines(room),key=lines[i];
 if(key==='door'){if(!['watch','fare'].includes(action))return;p.hollisQuestion=action}
 else if(key==='offer'){
  if(action==='later'){m.wagerDeclining=true;m.wagerLine=0;showWagerRoom();return}
  if(action!=='sign')return;delete p.hollisBookmark;learnMissionRoutes();
  const entry='Accepted · '+currentDef().title;if(!p.log.includes(entry))log(entry);
 }else if(action!=='next')return;
 if(i+1<lines.length){m.wagerLine=i+1;showWagerRoom();return}
 delete m.wagerLine;AudioDeck.stopVoice();
 if(m.wagerDeclining){
  p.hollisBookmark=true;p.mission=null;
  log('Hollis kept a place on the grid. I can return to the Wager’s lounge when I’m ready.');
  stationPage('concourse');save();return;
 }
 if(room==='winner')log('Hollis’s passenger · Quill is at Bellwether Mine, beyond the tailings.');
 progressStage();stationPage('concourse');save();
}

// The grid and all scoring planes are fixed in Greenwater, including after a missed gate or a reload.
const wagerGateCount=22,wagerAperture=86;
function wagerSector(){
 const anchors={Leeds:{'gate:New London':[19700,470,24100]},'New London':{'gate:Leeds':[-23100,310,17600],'Waterloo Station':[-8500,450,10800],'gate:Dublin':[20400,780,18200]},Dublin:{'gate:New London':[-15500,260,11400],'Battleship Blackwater':[-8800,380,5700]}};
 for(const [name,pos] of Object.entries(anchors[p.system]||{})){const e=laneRoutePort(name);if(e)e.pos=pos.slice()}
 if(p.system!=='Dublin')return;
 const port=laneRoutePort('Battleship Wager');if(!port)return;
 port.pos=[16100,650,-13400];port.carrier=true;port.wagerShip=true;port.model=36;port.scale=32;port.r=104;port.yaw=-.4;
 layWagerCourse();
}
function wagerState(){
 const m=p.mission;
 return m.wagerRace??={phase:'grid',time:0,passed:0,rivalPassed:0,attempt:1,heard:[]};
}
function wagerGrid(){return V.add(laneRoutePort('Battleship Wager').pos,[920,90,670])}
function wagerPoint(i){
 const a=(i+.46)*2*Math.PI/wagerGateCount;
 const width=6200+750*Math.sin(3*a),depth=5450+560*Math.sin(2*a+.5);
 return V.add(wagerGrid(),[(1-Math.cos(a))*width,480*Math.sin(2*a)+240*Math.sin(4*a),Math.sin(a)*depth]);
}
function wagerGate(i){return world.find(e=>e.wagerGate===i)}
function wagerRival(){return world.find(e=>e.wagerRival)}
function wagerIsRunning(){return step()?.kind==='wagerRace'&&p.mission.system===p.system}
function wagerObjective(){
 const s=wagerState();return s.phase==='lap'?wagerGate(s.passed):s.phase==='won'?laneRoutePort('Battleship Wager'):world.find(e=>e.wagerGrid);
}
function selectWager(){const e=wagerObjective();if(e)focusId=objectiveId=e.id}
function layWagerCourse(){
 const rand=seeded('Wager copper tailings');
 for(let i=0;i<wagerGateCount;i++){
  const pos=wagerPoint(i),axis=V.unit(V.sub(wagerPoint((i+1)%wagerGateCount),wagerPoint((i+wagerGateCount-1)%wagerGateCount)));
  add('ring','Wager gate '+(i+1)+' / '+wagerGateCount,pos,{wagerGate:i,gateAxis:axis,yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1]),scale:wagerAperture,r:wagerAperture});
  const b=lookAt([0,0,0],axis).basis,side=i%2?1:-1;
  for(let j=0;j<5;j++){
   const lateral=(j%2?1:-1)*(280+rand()*760),height=(rand()-.5)*570,length=(rand()-.5)*720,r=25+rand()**2*78;
   const rock=V.add(pos,V.add(V.mul(b[0],lateral),V.add(V.mul(b[1],height),V.mul(axis,length))));
   add('rock','Wager mine tailings',rock,{fieldRock:true,wagerTailings:true,model:(i+j)%12,r,scale:r,yaw:rand()*6,spin:.01+rand()*.04,ore:1+i%3,good:'Copper'});
  }
  if(i>=15&&i%2&&!(p.wagerRangeWrecks||[]).includes(i))add('enemy','Wager range platform '+(i+1),V.add(pos,V.mul(b[0],side*210)),{wagerPlatform:i,structure:true,health:250,maxHealth:250,shield:40,r:20,scale:12,fire:0,gunIndex:0});
 }
}
function buildWagerRace(){
 if(p.port)return null;
 const s=wagerState(),grid=wagerGrid(),mark=add('waypoint','Wager starting grid',grid,{wagerGrid:true,mission:true,r:30});
 if(p.mission.legacyRaceGates){
  s.phase='lap';s.passed=s.rivalPassed=Math.floor(p.mission.legacyRaceGates*wagerGateCount/5);s.time=s.passed*3.3;
  const gate=wagerGate(s.passed),b=V.basis(gate.yaw,gate.pitch);
  flight.pos=V.add(gate.pos,V.mul(gate.gateAxis,-460));flight.yaw=gate.yaw;flight.pitch=gate.pitch;flight.direction=b;
  s.previous=flight.pos.slice();s.rivalPos=V.add(flight.pos,V.mul(b[0],42));s.rivalYaw=gate.yaw;s.rivalPitch=gate.pitch;
  delete p.mission.legacyRaceGates;
 }
 const loc=s.rivalPos||V.add(grid,[34,0,4]);
 add('racer','Denny Hollis',loc.slice(),{mission:true,wagerRival:true,model:40,hullIndex:U.ships.findIndex(ship=>ship.model===40),scale:2.6,r:8,yaw:s.rivalYaw||0,pitch:s.rivalPitch||0,health:240,shield:100});
 if(s.phase==='grid'&&!s.heard.includes('grid')){s.heard.push('grid');wagerSay('grid')}
 return wagerObjective()||mark;
}
function saveWagerMotion(){
 if(mode!=='flight')return;
 if(p.wagerCourse&&!p.mission&&transit?.lane&&!transit.formation&&transit.e===wagerApproachLane()){
  const {e,gate,...motion}=transit;p.wagerRide={system:p.system,entry:escortLaneMarker(e),motion};
 }else delete p.wagerRide;
 const s=wagerIsRunning()&&wagerRival()?wagerState():step()?.kind==='boardTrial'&&p.mission.system===p.system?p.mission.trial:null;
 if(!s)return;
 s.motion={vel:flight.vel.slice(),speed:flight.speed,throttle:flight.throttle,cruise:flight.cruise,charge:flight.charge,roll:flight.roll};
}
function restoreWagerMotion(){
 if(!p.mission&&p.wagerCourse&&p.wagerRide?.system===p.system){
  const e=resolveEscortLane(p.wagerRide.entry);
  if(e&&e===wagerApproachLane())transit={...p.wagerRide.motion,e,gate:e.id};
 }
 const motion=wagerIsRunning()?p.mission.wagerRace.motion:step()?.kind==='boardTrial'&&p.mission.system===p.system?p.mission.trial?.motion:null;if(motion){Object.assign(flight,motion,{vel:motion.vel.slice()});flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll)}
}
function wagerCrossing(from,to,gate){
 const fraction=gateCrossingFraction(from,to,gate);if(fraction===null)return null;
 const at=V.sub(V.mix(from,to,fraction),gate.pos),basis=V.basis(gate.yaw,gate.pitch);
 const x=V.dot(at,basis[0]),y=V.dot(at,basis[1]),edge=gate.scale*(1.082*Math.cos(Math.PI/8)-.018);
 for(let i=0;i<8;i++){const angle=(i+.5)*Math.PI/4;if(x*Math.sin(angle)+y*Math.cos(angle)>edge)return null}
 return fraction;
}
function wagerClaim(key){const s=wagerState();if(!s.heard.includes(key)){s.heard.push(key);wagerSay(key)}}
function stageWagerGrid(){
 const s=wagerState(),grid=wagerGrid(),dir=V.unit(V.sub(wagerPoint(0),grid)),h=wagerRival();
 s.phase='countdown';s.time=0;s.passed=0;s.rivalPassed=0;s.previous=flight.pos.slice();s.heard=[];s.startPos=flight.pos.slice();s.gridYaw=flight.yaw;s.gridPitch=flight.pitch;s.gridRoll=flight.roll;delete s.manualCamera;
 flight.auto=null;flight.throttle=0;flight.cruise=false;flight.charge=0;flight.vel=[0,0,0];flight.speed=0;
 h.pos=V.add(grid,[36,0,0]);h.yaw=Math.atan2(dir[0],dir[2]);h.pitch=Math.asin(dir[1]);s.rivalPos=h.pos.slice();s.rivalYaw=h.yaw;s.rivalPitch=h.pitch;
 wagerClaim(s.attempt===1?'atGrid':'again');save();
}
function wagerWeaponDischarge(){interruptBoardTrial('Weapons discharge');if(wagerIsRunning()&&wagerState().phase==='lap')wagerLose(true)}
function wagerLose(foul=false){
 const s=wagerState();if(s.phase!=='lap')return;
 s.phase='retry';s.time=0;s.attempt++;flight.auto=null;flight.cruise=false;flight.charge=0;flight.throttle=0;
 wagerSay(foul?'foul':'lose');notify(s.attempt>2?'Second loss · return to the Wager to restart the event.':'Hollis offers a rematch · return to the grid.',5000);
 selectWager();save();
}
function flyWagerRival(h,s,dt){
 const gate=wagerGate(s.rivalPassed);if(!gate)return;
 const b=V.basis(gate.yaw,gate.pitch),apex=V.add(gate.pos,V.mul(b[0],31)),delta=V.sub(apex,h.pos),distance=V.len(delta);
 const pace=s.rivalPassed>=16&&s.rivalPassed<=18?360:515;
 const speed=Math.min(pace,120+s.time*88),travel=Math.min(speed*dt,distance),axis=V.unit(delta);
 if(distance>.01){
  h.vel=V.mul(axis,speed);h.pos=V.add(h.pos,V.mul(axis,travel));h.yaw=Math.atan2(axis[0],axis[2]);h.pitch=Math.asin(clamp(axis[1],-1,1));
 }
 s.rivalPos=h.pos.slice();s.rivalYaw=h.yaw;s.rivalPitch=h.pitch;
 if(distance<=travel+.01){s.rivalPassed++;if(s.rivalPassed===wagerGateCount)s.rivalFinish=s.time-dt+distance/speed}
}
function wagerAhead(s){
 if(s.passed!==s.rivalPassed)return s.passed>s.rivalPassed;
 const gate=wagerGate(s.passed);return !gate||dist(flight.pos,gate.pos)<=dist(wagerRival().pos,gate.pos);
}
function updateWagerRace(dt){
 const s=wagerState(),grid=wagerGrid(),h=wagerRival();if(!h)return;
 s.time+=dt;
 if(s.phase==='grid'||s.phase==='retry'){
  if(s.phase==='retry'&&s.attempt>2){focusId=objectiveId=laneRoutePort('Battleship Wager').id;return}
  if(dist(flight.pos,grid)<85&&s.time>1)stageWagerGrid();return;
 }
 if(s.phase==='countdown'){
  const dir=V.unit(V.sub(wagerPoint(0),grid)),q=smoothStep(clamp(s.time/3,0,1));flight.pos=V.mix(s.startPos,V.add(grid,[-25,0,0]),q);flight.vel=[0,0,0];flight.speed=0;flight.cruise=false;flight.charge=0;
  flight.yaw=s.gridYaw+normAngle(Math.atan2(dir[0],dir[2])-s.gridYaw)*q;flight.pitch=s.gridPitch+(Math.asin(dir[1])-s.gridPitch)*q;flight.roll=s.gridRoll*(1-q);flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
  const first=s.attempt===1,go=first?33:10;
  if(first&&s.time>=7&&s.time<16)wagerClaim('rules');if(first&&s.time>=16&&s.time<go-7.2)wagerClaim('answer');
  for(const [k,n] of [['three',3],['two',2],['one',1]])if(s.time>=go-2.4*n&&s.time<go-2.4*(n-1))wagerClaim(k);
  if(s.time>=go){s.phase='lap';s.time=0;s.previous=flight.pos.slice();delete s.rivalFinish;selectWager();wagerClaim('go');save()}return;
 }
 if(s.phase==='won'){
  if(s.time>=5)wagerClaim('promise');if(s.time>=13){progressStage();save()}return;
 }
 if(s.phase!=='lap')return;
 const relativeBefore=V.sub(s.previous||flight.pos,h.pos);flyWagerRival(h,s,dt);
 const gate=wagerGate(s.passed),from=s.previous||flight.pos,fraction=gate&&wagerCrossing(from,flight.pos,gate);s.previous=flight.pos.slice();
 if(gate&&fraction==null&&s.missed!==s.passed&&V.dot(V.sub(from,gate.pos),gate.gateAxis)<0&&V.dot(V.sub(flight.pos,gate.pos),gate.gateAxis)>=0){
  s.missed=s.passed;notify('Missed gate '+(s.passed+1)+' · turn back and cross from the approach side.');
 }
 if(fraction!=null){
  s.passed++;delete s.missed;sound('scan');
  if(s.passed===wagerGateCount&&(s.rivalFinish==null||s.time-dt+fraction*dt<=s.rivalFinish)){
   s.phase='won';s.finish=s.time-dt+fraction*dt;s.time=0;flight.auto=null;p.hollisTime=s.finish;wagerClaim('win');selectWager();save();return;
  }
  if(s.passed===6)wagerClaim(wagerAhead(s)?'qLead':'qTrail');
  if(s.passed===11)wagerClaim(wagerAhead(s)?'hLead':'hTrail');
  if(s.passed===16)wagerClaim('guns');if(s.passed===18)wagerClaim('object');
  selectWager();save();
 }
 if(s.rivalFinish!=null||segmentGap(relativeBefore,V.sub(flight.pos,h.pos),[0,0,0])<8)wagerLose(s.rivalFinish==null);
}
function wagerRangeHot(){
 const race=p?.mission?.wagerRace;
 return wagerIsRunning()&&race?.phase==='lap'&&race.passed>=16;
}
function fireWagerPlatform(e,dt){
 if(!wagerRangeHot())return;
 e.fire-=dt;const delta=V.sub(flight.pos,e.pos);
 if(e.fire>0||V.len(delta)>1000)return;
 const lead=V.add(flight.pos,V.mul(flight.vel,.24)),axis=V.unit(V.sub(lead,e.pos));e.fire=1.45;
 launchBolt(e.pos,V.mul(axis,430),{who:'enemy',source:e.id,ttl:2.6,damage:4,col:'#f4af5e',weaponKind:'laser',radius:1.4});
}
function wagerGridCameraActive(){
 const s=p?.mission?.wagerRace;return wagerIsRunning()&&s?.phase==='countdown'&&s.attempt===1&&s.time<23&&!s.manualCamera;
}
function wagerGridCamera(chase){
 const s=wagerState(),grid=wagerGrid(),sweep=clamp(s.time/23,0,1),target=V.mix(flight.pos,wagerRival().pos,.55);
 const eye=V.add(grid,[90-185*sweep,18+12*Math.sin(sweep*Math.PI),-69-30*Math.sin(sweep*Math.PI)]);
 const mix=smoothStep(clamp(s.time/2,0,1))*smoothStep(clamp((23-s.time)/2,0,1));
 return blendCamera(chase,lookAt(eye,target,.90),mix);
}
function wagerOrders(){
 const s=wagerState();
 if(s.phase==='lap')return ['Gate '+(s.passed+1)+' of '+wagerGateCount+' · '+(wagerAhead(s)?'Rook leads':'Hollis leads'),s.missed===s.passed?'Return to the approach side of the lit frame.':s.time.toFixed(1)+' s · cruise through the lit frame'];
 if(s.phase==='countdown')return ['Hold on the grid',s.time>=(s.attempt===1?25.8:2.8)?String(Math.max(1,Math.ceil(((s.attempt===1?33:10)-s.time)/2.4))):'Race control has the channel'];
 if(s.phase==='retry')return s.attempt>2?['Return to the Wager','Dock to restart the event from the landing deck.']:['Hollis offers a rematch','Return to the starting grid.'];
 if(s.phase==='won')return ['Rook wins · '+s.finish.toFixed(1)+' s','Return to the Wager for the promised information.'];
 return ['Meet Hollis at the grid','Fly alongside his ship.'];
}
