'use strict';

const ashbyDepartureCalls={
 lead:['Ward','There you are. Pull up on my left. See the two green brackets ahead of the planet? That’s our lane to Juniper.'],
 apron:['Ward','You went quiet on the pad. The man on the stairs, did you know him before Haven?'],
 debt:['Elias Rook','Lonner bought my cargo. We signed while they were still loading it. I had his receipt in my hand when the station started coming apart.'],
 money:['Ward','And he ran out of a hospital to settle a freight bill?'],
 faces:['Elias Rook','He never mentioned the bill. He said two men followed a little girl off our rescue shuttle. Then I saw someone watching us from the stairs.'],
 windows:['Elias Rook','He never mentioned the bill. He told me he could see stars straight through one of the attacking ships. Then someone came onto the stairs and he ran.'],
 paper:['Ward','My kid keeps every freight receipt her boat ever carried. Says if nobody comes looking for the money, someday somebody will come looking for the name. Keep yours.'],
 first:['Ward','Dock with the lit end, Rook. I’ll take the other bracket. We change lanes at Juniper Reach.'],
 manifest:['Elias Rook','The clerk on the apron had my name before I showed my papers. Does everybody get a file like that?'],
 reply:['Ward','Only the lucky ones. See the freight numbers on those rings? If a boat goes missing, the last ring that saw it keeps the number.'],
 switch:['Ward','That’s Juniper off our right. Cross the yard with me. The Red Mesa lane has its green face toward us.'],
 watch:['Ward','Look beyond the last ring. That long row of lights belongs to the watch ship. Since the attack they read every hull going through.'],
 challenge:['Lane control','Patrol flight approaching the Red Mesa gate, this is the watch ship Vigilant. Identify both vessels and state your business.'],
 proceed:['Ward','That green is ours. You go first, Rook. I’ll meet you on the far side.']
};

// Published Meridian sector bearings, translated to the centre of Hearth.
// Distances are metres. The two corridors have a separate junction crossing.
const juniperRoutes=['Manhattan → Fort Bush','gate:Colorado → Fort Bush'];
function meridianPoint(x,z){
 // Rotate the survey so the first entry lies beyond Hearth’s launch corridor.
 const angle=2.43,c=Math.cos(angle),s=Math.sin(angle);
 const home=laneRoutePort('Manhattan');
 return V.add(chartOrigin(home),[x*c+z*s,0,z*c-x*s]);
}
function placeJuniperPorts(){
 if(p.system!=='New York'||!p.juniperGrid)return;
 laneRoutePort('Fort Bush').pos=meridianPoint(39443,-17476);
 if(p.slateSurvey)receivingShip().pos=slateSurveyPoint(48523,50,6690);
 if(p.foundryReturnSurvey){
  const planet=laneRoutePort('Pittsburgh');
  planet.pos=slateSurveyPoint(52238,0,-78213);planet.r=planet.scale=1500;planet.texture='desert';
  planet.landingRing=slateSurveyPoint(50655,0,-77595);
 }
 const gate=laneRoutePort('gate:Colorado');gate.pos=meridianPoint(20439,-48472);
 if(p.slot!=='classic'||p.chapter>0)placedVigilant();
}
function placedVigilant(){
 const existing=world.find(e=>e.gateWatch&&!e.dead);if(existing)return existing;
 const gate=laneRoutePort('gate:Colorado');
 const saved=p.mission?.outbound?.watch;
 const pos=p.mission?.ashbyRevision>=8?meridianPoint(20330,-46678):V.add(gate.pos,[-530,90,380]);
 return add('traffic','CV Vigilant',pos,{
  gateWatch:true,capital:true,structure:true,model:36,scale:34,r:115,yaw:.42,pitch:.04,health:4400,maxHealth:4400,shield:2200,faction:'Liberty Navy',vesselClass:'Gate watch battleship',...saved
 });
}
function juniperLanePath(route){
 if(!p.juniperGrid||p.system!=='New York')return null;
 if(p.cressetSurvey&&route===escapeRoutes[1])return [cressetRings[0],cressetRings.at(-1)].map(([x,z])=>slateSurveyPoint(x,0,z));
 if(p.foundryReturnSurvey&&route==='Fort Bush → Pittsburgh')return [slateSurveyPoint(8145,0,-53071),slateSurveyPoint(47207,0,-75413)];
 if(p.slateSurvey&&route===prisonerLanes[1])return [slateSurveyPoint(5929,0,-49085),slateSurveyPoint(46237,0,5058)];
 if(p.hearthSurvey&&route==='Manhattan → Detroit Munitions')return [slateSurveyPoint(-38557,0,-26255),slateSurveyPoint(-89518,0,-13639)];
 if(route===juniperRoutes[0])return [meridianPoint(5003,2935),meridianPoint(36804,-16939)];
 if(route===juniperRoutes[1])return [meridianPoint(22107,-45430),meridianPoint(36898,-19330)];
 return null;
}
function addLaneRelays(entry,exit,count,positions){
 const ids=[entry.id];entry.gridIndex=0;exit.gridIndex=count-1;
 for(let i=1;i<count-1;i++){
  const relay=add('lane',entry.name.split(' · ')[0]+' · relay '+(i+1),positions?.[i]||V.mix(entry.pos,exit.pos,i/(count-1)),{
   r:entry.r,scale:entry.scale,yaw:entry.yaw,pitch:entry.pitch,laneRoute:entry.laneRoute,
   gridIndex:i,throughRelay:true,surveyedPath:entry.surveyedPath,mate:exit.id
  });
  ids.push(relay.id);
 }
 ids.push(exit.id);
 for(const id of ids)getE(id).gridRings=ids;
}
function coupledExit(entry,delta){
 if(!entry.throughRelay)return getE(entry.mate);
 // The border clearance is one-way, even when the pilot overshot the last relay.
 if(entry.laneRoute===passageRoute&&surveyedBorder()&&p.mission.passage?.phase==='border'&&p.mission.passage.boarded)return getE(entry.mate);
 if(expeditionLeg()==='kesselCapital'&&chartedEisenmark()&&entry===eisenmarkInboundRelay())return getE(entry.gridRings[0]);
 if(expeditionLeg()==='coastLane'&&p.mission.expeditionState?.azureFlight&&entry===azureEntry(expeditionState()))return getE(entry.gridRings.at(-1));
 if(expeditionLeg()==='homeward'&&greyhavenEscortRing(false)===entry)return getE(entry.gridRings[0]);
 if(bellLeg()==='inbound'&&greyhavenEscortRing(true)===entry)return getE(entry.gridRings.at(-1));
 if(surveyedCustody()&&gridRing(custodyState().rejoin)===entry)return escortLaneExit(custodyCorridor(custodyState()));
 if(reachWingAtStation()&&gridRing(p.mission.customs.rejoin)===entry)return getE(watchLane().mate);
 const s=outboundAshby()?.outbound;
 if(s?.rejoin&&gridRing(s.rejoin)===entry)return ashbyLaneRing(s.leg,true);
 const ids=entry.gridRings,a=getE(ids[0]),b=getE(ids.at(-1));
 return V.dot(delta,V.sub(b.pos,a.pos))>=0?b:a;
}

function outboundAshby(){
 const m=p?.mission;
 return m?.ashbyRevision>=3&&p.system==='New York'&&step()?.kind==='crossing'&&!step().custodyCrossing?m:null;
}
function prepareAshbyTraffic(){
 // Patrol departs with licensed freighters. Keep authored ships and player aggression intact.
 for(const e of world){
  if(e.kind==='traffic'&&e.personality==='merchant'&&!e.mission&&!e.gateWatch&&factionDisposition(factionStanding(e.faction))==='Hostile')
   e.faction='Universal Shipping';
 }
}
function ashbyLaneRing(leg,exit=false){
 const reverse=leg===1,start=world.find(e=>e.laneRoute===juniperRoutes[leg]&&e.laneForward);
 return start&&(reverse!==exit?getE(start.mate):start);
}
function ashbyDepartureTarget(){
 const m=outboundAshby();if(!m)return null;
 const s=m.outbound??={leg:0,calls:{}};
 if(s.leg>=2)return laneRoutePort('gate:Colorado');
 return gridRing(s.rejoin)||ashbyLaneRing(s.leg);
}
// Clip lengths in seconds also pace the text when speech is disabled.
const departureSeconds={lead:8.48,apron:7.12,debt:7.2,money:3.76,faces:7.84,windows:7.84,paper:10,
 first:6.8,manifest:5.28,reply:8,switch:8.16,watch:8.88,challenge:6.56,request:7.84,granted:5.04,proceed:5.84};
let departureBank;
function departureCall(key){
 const s=outboundAshby()?.outbound;if(!s||s.calls[key])return;
 s.calls[key]=true;
 const channel=s.channel??={calls:[],heard:[]};
 // If Rook is still telling Ward about the stairs, give the junction
 // instruction before starting the separate question about freight IDs.
 const manifest=channel.calls.indexOf('manifest');
 if(key==='switch'&&manifest>0){channel.calls.splice(manifest,0,key);return}
 queueFlightOrders(channel,key);
}
function playDepartureCalls(s){
 if(s.channel)playFlightOrders(s.channel,departureBank??={...ashbyDepartureCalls,...ashbyGateRadio},departureSeconds);
}
function departurePending(s){return !!s?.channel?.calls.length}
function exitAshbyLane(entry){
 const m=outboundAshby(),s=m?.outbound;
 if(!s||s.leg>=2||!s.boarded||entry.laneRoute!==juniperRoutes[s.leg]||dist(flight.pos,ashbyLaneRing(s.leg,true).pos)>280)return false;
 s.leg++;delete s.rejoin;delete s.boarded;delete s.rideTime;flight.localCourse=null;
 focusId=objectiveId=ashbyDepartureTarget().id;
 if(s.leg===1)departureCall('switch');
 save();return true;
}
function moveDepartureWing(ward,dt){
 const m=outboundAshby();if(!m)return false;
 const s=m.outbound;
 if(ward.npcLane){updateNpcLane(ward,dt);return true}
 const wingLeg=(s.sailed??-1)+1;
 if(wingLeg>=2&&s.leg>=2){followWingSlot(ward,dt);return true}
 if(wingLeg>s.leg){
  const last=ashbyLaneRing(wingLeg-1,true),from=ashbyLaneRing(wingLeg-1);
  steerPatrol(ward,V.add(last.pos,V.mul(V.unit(V.sub(last.pos,from.pos)),150)),160,dt);
  return true;
 }
 const ring=ashbyLaneRing(wingLeg);
 if(!s.met&&dist(ward.pos,flight.pos)>150)return true;
 if(!s.met){s.met=true;departureCall('lead')}
 const other=ashbyLaneRing(wingLeg,true),axis=V.unit(V.sub(other.pos,ring.pos));
 const approach=V.sub(ring.pos,V.mul(axis,42));
 steerPatrol(ward,approach,!wingLeg&&!s.calls.first?82:300,dt);
 if(dist(ward.pos,ring.pos)<65&&(wingLeg<s.leg||s.boarded||!s.filmPilot&&canCoupleFormation(ward,ring))){
  if(startNpcLane(ward,ring))s.sailed=wingLeg;
 }
 return true;
}
function updateAshbyDeparture(dt){
 const m=outboundAshby();if(!m)return false;
 const s=m.outbound,goal=ashbyDepartureTarget();
 if(s.leg>=2){playDepartureCalls(s);return false}
 s.age=(s.age||0)+dt;
 if(s.leg===0&&s.met){
  // A pilot can reach the lane in 18 seconds. Finish this exchange before
  // starting the next one even if the ring captures the ship mid-sentence.
  for(const [at,key] of [[8,'apron'],[15,'debt'],[25,'money'],[31,p.ashbyQuestion==='windows'?'windows':'faces'],[42,'paper']]){
   if(s.age>=at||s.boarded||transit?.lane)departureCall(key);
  }
 }
 if(s.age>=55&&hearthFeedAvailable()){
  if(departureCameraActive())leaveFlightBroadcast();
  else{
   s.manualCamera=true;
   if(s.filmPilot&&getE(flight.auto)?.caseWing)manualFlight();
  }
 }
 const t=transit;
 if(s.boarded&&!t&&!s.rejoin){
  const terminal=ashbyLaneRing(s.leg),exit=ashbyLaneRing(s.leg,true);
  const choices=terminal.gridRings.map(getE).filter(e=>e!==exit);
  const next=choices.reduce((a,b)=>dist(b.pos,flight.pos)<dist(a.pos,flight.pos)?b:a);
  s.rejoin=gridKey(next);focusId=objectiveId=next.id;
 }
 if(t?.lane&&t.e.laneRoute===juniperRoutes[s.leg]&&(t.e===goal||s.boarded&&t.e.throughRelay)&&V.dot(t.axis,V.sub(ashbyLaneRing(s.leg,true).pos,goal.pos))>0){
  s.boarded=true;delete s.rejoin;markNextJuniperRing(t,s.leg);s.rideTime=(s.rideTime||0)+dt;
  if(!s.leg&&s.rideTime>=2)departureCall('manifest');
  if(!s.leg&&s.rideTime>=9)departureCall('reply');
  if(s.leg&&s.rideTime>=3)departureCall('watch');
 }else if(!s.leg&&s.met&&(s.age>=55||s.manualCamera)&&dist(flight.pos,goal.pos)<900&&!departurePending(s))departureCall('first');
 playDepartureCalls(s);
 return true;
}
function markNextJuniperRing(t,leg){
 const first=ashbyLaneRing(leg),ids=first.gridRings;
 // The second line is stored from the gate to the junction; patrol flies it backwards.
 let next=ashbyLaneRing(leg,true);
 for(let i=1;i<ids.length;i++){
  const ring=getE(ids[leg?ids.length-1-i:i]);
  if(V.dot(V.sub(ring.pos,flight.pos),t.axis)>25){next=ring;break}
 }
 if(focusId===objectiveId)focusId=next.id;
 objectiveId=next.id;
}
function ashbyDepartureHud(){
 const m=outboundAshby();if(!m)return null;
 const s=m.outbound;
 if(s.leg===2){
  const gate=obj(),range=gate&&dist(flight.pos,gate.pos);
  if(transit?.e===gate&&gate)return ['Crossing to Red Mesa.','Ward is on your wing.'];
  if(gate&&flight.gateQueued&&range<=fieldRange(gate))return ['Hold for the Vigilant’s clearance.','Jump queued · Ward will signal when both ships can cross.'];
  if(gate&&range>3200)return ['Approach the Red Mesa jump gate.','Objective (N) → Dock (F3) · Ward will call the Vigilant'];
  return ['Red Mesa jump gate',m.gateCleared&&!departurePending(s)?'Both ships cleared · Objective (N) → Dock (F3)':'Ward is on the channel · Dock (F3) to queue the jump'];
 }
 if(s.rejoin&&!transit?.lane)return ['Rejoin the '+(s.leg?'Red Mesa':'Juniper')+' lane.','Marked relay · Objective (N) → Dock (F3)'];
 if(transit?.lane&&s.boarded){
  const ring=obj(),end=ashbyLaneRing(s.leg,true),km=(dist(flight.pos,end.pos)/1000).toFixed(1);
  return [s.leg?'Ride the Red Mesa lane.':'Ride the Juniper lane.',km+' km to release · '+(ring?.throughRelay?'next relay':'exit ring')];
 }
 return s.leg===0?['Take the Hearth lane to Juniper Reach.','Objective (N) → Dock (F3) or join Ward’s formation']:['Change lanes at Juniper Reach.','Red Mesa lane · Objective (N) → Dock (F3)'];
}

// Capture from the actual approach velocity, settle onto the ring axis, then
// accelerate along it. Each physical relay lies on the constant-speed run.
function gridLaneRide(entry,from,velocity,end,axis,releaseSpeed,offset=null){
 const ringPoint=ring=>{
  const bore=twinLaneRelay(ring)?texasLaneBore(ring,axis):ring.pos;
  return offset?V.add(bore,offset):bore;
 };
 const line=V.add(ringPoint(entry),V.mul(axis,76)),captureTime=Math.max(.85,dist(from,line)/150);
 const capture={from:from.slice(),end:line,startVelocity:velocity.slice(),finishVelocity:V.mul(axis,160),axis,duration:captureTime,brakeTime:.14};
 const cruise=2500,up=1.6,down=1.8,upDistance=(160+cruise)*up/2,downDistance=(cruise+releaseSpeed)*down/2;
 let legs,total=dist(line,end);
 if(entry.surveyedPath||(p.borderSurvey&&entry.laneRoute===passageRoute)||(p.cressetSurvey&&entry.laneRoute===escapeRoutes[1])){
  const ids=entry.gridRings,index=entry.gridIndex,forward=V.dot(axis,V.sub(getE(ids.at(-1)).pos,getE(ids[0]).pos))>0;
  const remaining=forward?ids.slice(index+1):ids.slice(0,index).reverse();
  const points=[line,...remaining.map(id=>ringPoint(getE(id))),end];total=0;
  legs=points.slice(1).map((point,i)=>{const start=points[i],length=dist(start,point),dir=V.unit(V.sub(point,start));total+=length;return {start,length,dir}});
 }
 const coast=(total-upDistance-downDistance)/cruise;
 return {capture,line,axis,cruise,up,down,coast,legs,releaseSpeed,duration:captureTime+up+coast+down};
}
function gridLanePose(ride,age){
 const {capture,line,axis,cruise,up,down,coast,releaseSpeed}=ride;
 if(age<=capture.duration)return playerLanePose(capture,age);
 let t=age-capture.duration,speed=160,length=0;
 for(const [duration,finish] of [[up,cruise],[coast,cruise],[down,releaseSpeed]]){
  const elapsed=Math.min(t,duration),v=speed+(finish-speed)*elapsed/duration;
  length+=(speed+v)*elapsed/2;speed=v;t-=elapsed;
  if(t<=0)break;
 }
 if(ride.legs){for(const leg of ride.legs){
  if(length<=leg.length||leg===ride.legs.at(-1))return {pos:V.add(leg.start,V.mul(leg.dir,Math.min(length,leg.length))),vel:V.mul(leg.dir,speed)};
  length-=leg.length;
 }}
 return {pos:V.add(line,V.mul(axis,length)),vel:V.mul(axis,speed)};
}
function gridKey(e){return e&&[e.laneRoute,e.gridIndex]}
function gridRing(key){return key&&world.find(e=>e.laneRoute===key[0]&&e.gridIndex===key[1])}
function ashbyRideState(){
 return (surveyedCustody()&&custodyState())||outboundAshby()?.outbound||(step()?.custodyCrossing&&homeboundState())||(reachWingAtStation()&&p.mission.customs.phase==='relief'?p.mission.customs:null);
}
function rememberAshbyRide(ward){
 const s=ashbyRideState();if(!s||p.port)return;
 const watch=world.find(e=>e.gateWatch&&!e.dead);
 if(watch)s.watch={health:watch.health,shield:watch.shield};
 s.queued=!!flight.gateQueued;
 if(surveyedCustody())s.berthQueued=!!flight.berthQueued;
 const lane=ward.npcLane;
 if(lane&&getE(lane.entry)?.gridRings)s.wardLane={...lane,entry:gridKey(getE(lane.entry)),exit:gridKey(getE(lane.exit))};
 else delete s.wardLane;
 s.following=flight.autoMode==='formation'&&flight.auto===ward.id;
 if(transit?.lane&&transit.e.gridRings){
  const {e,gate,path,formation,follow,...motion}=transit;
  s.ride={entry:gridKey(e),motion,formation:formation===ward.id};
 }else if(transit&&!transit.lane&&ashbyCrossing(transit.e)){
  const {e,gate,...motion}=transit;
  s.ride={destination:e.destination,motion};
 }else delete s.ride;
}
function resumeAshbyRide(){
 const s=ashbyRideState(),ward=world.find(e=>e.caseWing&&!e.dead);
 if(!s||!ward)return;
 if(s.wardLane){
  const entry=gridRing(s.wardLane.entry),exit=gridRing(s.wardLane.exit);
  if(entry&&exit)ward.npcLane={...s.wardLane,entry:entry.id,exit:exit.id};
 }
 if(s.following){const film=s.filmPilot;maneuver('formation',ward);s.filmPilot=film}
 flight.gateQueued=s.queued;
 if(surveyedCustody())flight.berthQueued=!!s.berthQueued;
 const r=s.ride,entry=r?.destination?laneRoutePort('gate:'+r.destination):gridRing(r?.entry);if(!entry||r.formation&&!ward.npcLane)return;
 transit={...r.motion,e:entry,gate:entry.id};
 if(r.formation)Object.assign(transit,{formation:ward.id,path:ward.npcLane});
}
function departureCameraActive(){return flight?.launchFeed==='Gamma Six'&&hearthFeedAvailable()}
function hearthFeedAvailable(){
 const s=outboundAshby()?.outbound;
 return !!(s?.launchFilm&&!s.manualCamera&&s.leg===0&&!transit);
}
function departureCamera(chase){
 const s=p.mission.outbound,ward=world.find(e=>e.caseWing&&!e.dead);
 if(!ward)return chase;
 const age=s.age||0,pair=V.mix(flight.pos,ward.pos,.5),basis=V.basis(ward.yaw,ward.pitch);
 const side=mountToWorld([76,18,-40],pair,basis,1),nose=mountToWorld([28,10,88],pair,basis,1);
 const view=lookAt(V.mix(side,nose,smoothStep(clamp((age-7)/33,0,1))),pair,.98);
 return blendCamera(chase,view,smoothStep(clamp(age/2.2,0,1)));
}
