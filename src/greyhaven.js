'use strict';

// Leeds system survey. Ports and relay centers use flight metres.
const greyhavenPorts=[
 ['Leeds',16369,36660,0],
 ['Stokes Mining Station',37995,-19398,0],
 ['Battleship Ridings',28738,-51293,-30],
 ['Glasgow Outpost',39528,-67988,0],
 ['LD-14',-18641,-52736,-135],
 ['Durham Border Station',1083,86933,0],
 ['hole:New London',-29014,60437,0],
 ['gate:New London',1321,89533,-10],
 ['hole:Manchester',49455,62448,45],
 ['hole:Cambridge',-8340,63056,-60],
 ['hole:Dublin',-44140,37485,0],
 ['hole:Edinburgh',-48372,-64467,-90],
 ['gate:Edinburgh',-89546,31774,-92],
 ['gate:Tau-31',40887,-69523,160],
 ['hole:Magellan',33043,50098,55]
];
const greyhavenLanes=[
 {from:'Leeds',to:'gate:New London',rings:[[11224,40474],[9743,47826],[8261,55178],[6780,62531],[5299,69883],[3818,77235],[2336,84587]]},
 {from:'Leeds',to:'Stokes Mining Station',rings:[[14521,30571],[17618,23741],[20715,16910],[23812,10079],[26908,3248],[30005,-3583],[33102,-10414],[36199,-17244]]},
 {from:'Stokes Mining Station',to:'gate:Tau-31',rings:[[37182,-21598],[37710,-29079],[38239,-36561],[38767,-44042],[39296,-51523],[39825,-59005],[40353,-66486]]},
 {from:'gate:Edinburgh',to:'Leeds',rings:[[-86963,31867],[-79469,32165],[-71975,32463],[-64480,32760],[-56986,33058],[-49492,33356],[-41998,33653],[-34504,33951],[-27010,34249],[-19516,34546],[-12022,34844],[-4528,35142],[2966,35439],[10460,35737]]},
 {from:'Stokes Mining Station',to:'LD-14',rings:[[34803,-20002],[28391,-23892],[21979,-27781],[15566,-31671],[9154,-35561],[2742,-39451],[-3671,-43341],[-10083,-47231],[-16496,-51121]]}
];
function placeSurveyPorts(ports){
 for(const [name,x,z,yaw,y=0] of ports){
  const port=laneRoutePort(name);
  if(!port)continue;
  port.pos=[x,y,z];port.yaw=yaw*Math.PI/180;
 }
}
function placeGreyhavenPorts(){
 if(p.system!=='Leeds'||!p.greyhavenSurvey)return;
 placeSurveyPorts(greyhavenPorts);
 const planet=laneRoutePort('Leeds');
 planet.r=planet.scale=3000;planet.landingRing=[13215,0,35862];planet.texture='greyhaven';
}
function placeGreyhavenHorizon(restore,arrival){
 if(p.system!=='Leeds'||!p.greyhavenSurvey)return;
 if(!p.greyhavenHorizon&&(p.mission||restore&&p.loc&&!p.port&&!arrival))return;
 p.greyhavenHorizon=1;
 const home=laneRoutePort('Leeds');
 placeChartedPlanet(home,48000,1.06,-.22);
 sightLandingHorizon(home);
}
function placeGreyhavenSmog(){
 if(chartedOuterWrecks())hazardZones.push({name:'LD-14 waste ground',kind:'radiation',pos:[-38713,0,-67918],r:8000,dose:.96});
 hazardZones.push({name:'East Greyhaven smog',kind:'smog',pos:[48525,0,59572],axes:[25000,10000,20000],
  cos:Math.cos(30*Math.PI/180),sin:Math.sin(30*Math.PI/180),color:'#44210f',visibility:2000,
  pockets:[{pos:[34583,0,57636],r:2500,edge:.2,visibility:9000},
   {pos:[44416,0,61002],r:1500,edge:.2,visibility:9000},
   {pos:[46413,0,58401],r:1500,edge:.2,visibility:9000},
   {pos:[48593,0,55955],r:1500,edge:.2,visibility:9000}]});
 hazardZones.push({name:'West Greyhaven smog',kind:'smog',pos:[-29625,0,51943],axes:[30000,15000,25000],
  cos:Math.cos(90*Math.PI/180),sin:Math.sin(90*Math.PI/180),color:'#44210f',visibility:1250,
  pockets:[{pos:[-23220,0,61475],r:4000,edge:.2,visibility:9000},
   {pos:[-30005,0,51123],r:1500,edge:.2,visibility:9000}]});
}
function greyhavenApproach(){
 return p?.system==='Leeds'&&step()?.refugeRoom==='tobin'&&p.mission.greyhavenArrival;
}
function greyhavenLanding(port,kind){
 return kind==='dock'&&port?.name==='Leeds'&&!!greyhavenApproach();
}
// Follow the ship down the channel, then cut to the apron camera. Both
// cameras see the same braking arc. Settle before the stairs roll in.
const greyhavenQuayCut=6.2;
function greyhavenLandingPose(t){
 const u=clamp(1-t/13.15,0,1),ramp=(at,span)=>smoothStep(clamp((t-at)/span,0,1));
 return {wide:t<greyhavenQuayCut,offset:[-73*u*u*u,52*u*u,209*u*u*u],
  turn:ramp(5.1,5.9),gear:ramp(4.6,3.55),
  drive:(.58-.41*ramp(1.8,6.8))*(1-ramp(11.3,1.85)),wash:ramp(8.6,2)*(1-ramp(11.6,1.55))};
}
function greyhavenPadStaging(layout,m,t,launch,aspect,scale){
 const {cam,floor,direction,envelope}=layout;
 const off=V.mul(m.offset,scale),body=V.add(floor,off);
 body[1]+=envelope.clearance;
 const yaw=Math.atan2(direction[2][0],direction[2][2]);
 const heading=V.basis(2.805+(yaw-2.805)*m.turn,-.078*(1-m.turn),-.12*Math.sin(Math.PI*m.turn));
 // The low sun is behind the ship to starboard. A cooler fill from the
 // quay picks out the cockpit against the dark foundries. Blend into
 // the apron lights as the ship comes under the roof.
 const weight=smoothStep(clamp((m.offset[2]-4)/25,0,1));
 // The stairs, tug and ground leads stay in shade throughout.
 const light={...greyhavenChannelLight,weight};
 const landingLights=weight?{sample:pos=>pos[1]>floor[1]?light:null}:null;
 if(!m.wide)return {body,heading,camera:cam,landingLights};
 const u=t/greyhavenQuayCut,eye=V.add(floor,V.mul([34,18,-25],scale));
 const aim=V.add(body,V.mul([14-16*u,-9+8*u,2],scale));
 // Pull back the lens as the hull gets closer, keeping the wingtips
 // clear of the edges of the picture on both wide and narrow windows.
 const width=(114-31*u)*scale;
 const camera=lookAt(eye,aim,2*Math.atan(width/(2*dist(eye,aim)*clamp(aspect,.7,2.3))));
 return {body,heading,camera,landingLights};
}
const greyhavenChannelLight={ambient:[.38,.41,.49],rays:[
 {axis:V.unit([.76,.26,1]),rgb:[1.6,1.04,.54]},
 {axis:V.unit([-.4,.57,-1]),rgb:[.52,.63,.82]}
]};
// The articulated landing legs already occupy three belly hardpoints.
// Raycast the bare hull beside them once per model. A sparse airframe
// may have fewer vanes. Never emit a jet from a gap between two nacelles.
const greyLiftSeats=new WeakMap();
function greyhavenLiftPorts(hull){
 if(greyLiftSeats.has(hull))return greyLiftSeats.get(hull);
 const {lo,hi}=contactTree(hull),feet=parkedGearSockets(hull);
 const span=hi[0]-lo[0],length=hi[2]-lo[2],ports=[];
 for(const row of [.255,.655])for(const side of [-1,1]){
  const spread=row<.5?[.315,.175,.104,.061]:[.142,.087,.056,.035];
  search:for(const dz of [0,.062,-.057,.101])for(const dx of spread){
   const src=[(hi[0]+lo[0])*.5+side*span*dx,lo[1]-.15,lo[2]+length*(row+dz)];
   const hit=meshContact(hull,src,[0,1,0]);
   if(!hit)continue;
   const point=V.mul(V.add(src,[0,hit.distance,0]),pilotHullScale);
   const near=q=>Math.hypot(q[0]-point[0],q[2]-point[2])<.34;
   if(!feet.some(near)&&!ports.some(near)){ports.push(point);break search}
  }
 }
 greyLiftSeats.set(hull,ports);
 return ports;
}
function greyhavenJets(stage,hull){
 const {body,heading,t,layout:{floor,envelope}}=stage;
 const pressure=smoothStep(clamp((t-4.7)/2,0,1))*(1-smoothStep(clamp((t-11.85)/1.3,0,1)));
 if(!pressure)return [];
 const lift=Math.max(0,body[1]-floor[1]-envelope.clearance);
 return greyhavenLiftPorts(hull).map((mount,i)=>{
  const from=mountToWorld(mount,body,heading,1),height=from[1]-floor[1];
  const down=V.mul(heading[1],-1);
  const reach=Math.max(0,height/-down[1]);
  const contact=V.add(from,V.mul(down,reach));
  const power=pressure*(.92+.049*Math.sin(t*22+i*3.8)+.03*Math.cos(37*t+i));
  return {from,down,contact,reach,power,ground:power/(1+lift*lift*.14)};
 });
}
function drawGreyhavenJets(r,stage,jets){
 const {t}=stage;
 for(const [i,{from,down,reach,power}] of jets.entries()){
  // The same frame-independent gas packets as the main engines.
  // On transparent hangar glass, fading RGB alone leaves a black halo.
  const size=Math.min(.227,reach/9)*Math.sqrt(power);
  const origin=V.add(from,V.mul(down,.052));
  queueDriveJet(r,origin,down,size,.92*power,[.52,.81,1],9*t,1,null,i,t);
  r.glow(origin,'#bceaff',size*(r.gl?5.2:7));
 }
}
function greyhavenPadSpill(r,canvas,stage,jets){
 const {pad}=stage.layout,w=canvas.width,h=canvas.height,g=canvas.getContext('2d');
 g.save();g.beginPath();g.rect(w*pad.left,h*pad.back,w*(pad.right-pad.left),h*(pad.front-pad.back));g.clip();
 g.globalCompositeOperation='lighter';
 for(const {ground,contact} of jets){
  const {x,y,z}=r.project(contact);
  if(z<=0||ground<.02)continue;
  const radius=h/(2*r.lens[1]*z);
  g.save();g.translate(w*x,h*y);g.scale(radius,radius*.24);
  const halo=g.createRadialGradient(0,0,0,0,0,1.62);
  halo.addColorStop(0,'rgba(105,172,211,.61)');halo.addColorStop(.36,'rgba(82,154,206,.32)');halo.addColorStop(1,'rgba(67,141,210,0)');
  g.globalAlpha=ground;g.fillStyle=halo;g.fillRect(-1.62,-1.62,3.24,3.24);
  g.restore();
  for(let j=0;j<9;j++){
   const a=j*2.39996,age=(stage.t*.97+j*.293+x)%1;
   const center=V.add(contact,[Math.cos(a)*age*3.1,.05+.14*age,Math.sin(a)*age*3.1]);
   const point=r.project(center);
   g.save();g.translate(w*point.x,h*point.y);g.scale(radius*(.58+age),radius*(.09+age*.15));
   g.globalAlpha=ground*Math.sin(age*Math.PI)*.28;
   g.fillStyle=halo;g.fillRect(-1.62,-1.62,3.24,3.24);g.restore();
  }
 }
 g.restore();
}
function greyhavenOrders(){
 if(greyhavenLanding(flight.sequence?.port,flight.sequence?.kind)){
  return ['Greyhaven · final approach.','Landing control is taking you to the quay.'];
 }
 const planet=laneRoutePort('Leeds'),following=planet&&flight.auto===planet.id&&flight.autoMode==='dock';
 return [greyhavenApproach()?.clearance?'Greyhaven · ring cleared.':'Make for Greyhaven’s planetary ring.',
  following?'Docking autopilot engaged.':'Objective (N) → Dock (F3) · Tobin’s shop is on the surface.'];
}
function greyhavenBrief(){
 if(!p.port)return 'Kade went to Scholar’s Reach to look for Quill. Rook needs shelter with his old employer. '+greyhavenOrders().join(' ');
 if(p.port!=='Leeds')return 'Launch to reach Greyhaven. Tobin keeps a shop on the surface.';
 if(greyhavenApproach()?.counter)return 'Tobin paid you 25,000 credits. Purchases are optional. Return to the Concourse to finish the visit.';
 if(lastPortTab!=='refuge'){
  const reason=p.lanternInquiry?.relay==='held'?'Lantern lost the reply from Beckford. Tobin has a harbour wire.':
   p.lanternInquiry?.route==='carry'&&!p.lanternInquiry.delivered?'Tobin can pass on the sealed enquiry.':'Tobin took Rook in as an apprentice.';
  return reason+' Choose Visit Tobin’s equipment shop on the Concourse.';
 }
 const m=p.mission,tin=m.tobinBench,i=m.refugeLine||0;
 if(tin?.inside){
  const v=tin.travel||0;
  const action=v>=2?'The tray holds your share of the first engine rebuild.':
   (tin.target||0)>v+.0001?'Wait for the mechanism to stop.':v>=1?'Lift the parts tray.':'Release the hasp.';
  return action+' Choose Back to Tobin to resume.';
 }
 if(i===3)return 'Tobin wants to know what happened. Tell him about Van Esch or ask him for a minute.';
 if(i===roomDialogue('tobin').length-1)return 'Choose Open the equipment counter. You can keep your ship and the money.';
 return 'Continue with Tobin.'+(tin?.offered?' Examining the tool tin is optional.':'');
}
function updateGreyhavenArrival(){
 const approach=greyhavenApproach();if(!approach||p.port)return;
 const planet=laneRoutePort('Leeds');
 if(dist(flight.pos,[32883,0,50064])>2000)queueFlightOrders(approach,'outlawNews');
 if(!approach.clearance&&dist(flight.pos,chartOrigin(planet))<5000){
  approach.clearance=true;
  for(const faction of ['Liberty Security Force','Liberty Navy','Liberty Police, Inc.','Rheinland Military','Bounty Hunters Guild'])p.rep[faction]=p.arrivalStandings?-60:-90;
  p.rep['Lane Hackers']=0;
  queueFlightOrders(approach,'quietApproach');notify('Greyhaven · planetary ring cleared');save();
 }
 playFlightOrders(approach,wayfarerTalk,greyhavenLineSeconds);
}
const greyhavenLineSeconds={outlawNews:8.0,quietApproach:7.12};
function greyhavenReturn(bell){
 if(p.system!=='Leeds'||!p.greyhavenSurvey)return null;
 if(bell){
  const s=p.mission?.bellFlight;
  return s?.surveyInbound&&bellLeg()==='inbound'&&!s.section?s:null;
 }
 const s=p.mission?.expeditionState;
 return s?.homeFlight&&expeditionLeg()==='homeward'&&s.phase==='start'?s.homeFlight:null;
}
function greyhavenEscortRing(bell){
 if(p.system!=='Leeds'||!p.greyhavenSurvey)return null;
 const route=bell?'gate:Edinburgh → Leeds':'Leeds → gate:New London';
 return gridRing([route,greyhavenReturn(bell)?.rejoin?.index??(bell?6:2)]);
}
// The survey holes lie abeam of both approach lanes. Turn onto the
// inbound axis far enough upstream for the wings to clear the housing.
function greyhavenRelayAim(entry){
 if(entry.kind!=='lane'||p.system!=='Leeds'||!p.greyhavenSurvey)return;
 const bell=!!greyhavenReturn(true),run=greyhavenReturn(bell);
 if(!run||run.rejoin?.coast||entry!==greyhavenEscortRing(bell))return;
 const delta=V.sub(flight.pos,entry.pos),exit=coupledExit(entry,delta);
 const axis=V.unit(V.sub(exit.pos,entry.pos)),depth=V.dot(delta,axis);
 const across=V.len(V.sub(delta,V.mul(axis,depth)));
 if(across<=100||depth< -480)return;
 return V.add(entry.pos,V.mul(axis,-670));
}
// Keep the flight deck on the centreline. Each numbered watch keeps its
// own quadrant through the whole crossing, even if one pilot was lost.
function greyhavenLaneSlot(e,entry,axis){
 if(p.system!=='Leeds'||!p.greyhavenSurvey||!entry.gridRings)return null;
 const offsets=e.bellRole?{quill:[-32,0],pike0:[34,0],pike1:[0,34],pike2:[0,-34]}:
  {kade:[24,16],senet:[-26,16]};
 const pair=offsets[e.bellRole||e.expeditionRole];
 if(!pair)return null;
 const side=V.unit(V.cross([0,1,0],axis));
 return V.add(V.mul(side,pair[0]),[0,pair[1],0]);
}
function restoreEscortLane(e,saved){
 delete e.lane;
 const entry=resolveEscortLane(saved);
 if(!entry)return;
 const lane=e.npcLane={...saved,entry:entry.id,exit:entry.gridRings?.[saved.exitIndex]??entry.mate};
 // Older saves put everyone on the centreline. Preserve the saved pose
 // and ease apart once. New rides already offset their path.
 if(!lane.gridRide||lane.spread)return;
 const exit=getE(lane.exit);
 if(!exit||dist(lane.end,V.add(exit.pos,V.mul(lane.axis,70)))>.01)return;
 let slot=greyhavenLaneSlot(e,entry,lane.axis);
 if(e.expeditionRole==='marta'){
  const ride=p.mission?.expeditionState?.transit;
  if(!ride?.motion?.gridRide||resolveEscortLane(ride)!==entry)return;
  if(fitMartaLane(e,entry,lane,ride.motion))return;
  // Already at lane speed. Keep the saved order of the hulls as they
  // ease apart, even when the pilot had a longer capture run.
  const pilot=gridLanePose(ride.motion.gridRide,ride.motion.age);
  slot=V.mul(lane.axis,V.dot(V.sub(e.pos,pilot.pos),lane.axis)>0?95:-45);
 }
 if(!slot)return;
 lane.spread={start:lane.age,slot};
 lane.end=V.add(lane.end,slot);
}
function greyhavenWingMouth(e,entry,exit){
 const axis=V.unit(V.sub(exit.pos,entry.pos)),offset=greyhavenLaneSlot(e,entry,axis);
 return offset?V.add(entry.pos,offset):entry.pos;
}
// The entry still owns the ride and the repair clock. The pilot needs
// the far end on the glass, including on the first frame after Continue.
function markGreyhavenExit(){
 if(!transit?.lane||p.system!=='Leeds'||!p.greyhavenSurvey)return;
 const bell=!!greyhavenReturn(true),run=greyhavenReturn(bell);
 if(!run||transit.e!==greyhavenEscortRing(bell))return;
 const exit=coupledExit(transit.e,transit.axis);
 if(!exit||exit===transit.e)return;
 if(!target()||target()===transit.e)focusId=exit.id;
 objectiveId=exit.id;
}
function greyhavenEscortGuide(){
 if(!p.mission||p.system!=='Leeds'||!p.greyhavenSurvey||p.port||flight.sequence||flight.dockingWait||warp)return;
 const stage=step();
 const landing=stage?.bellRoom==='home'||stage?.quillRoom==='shop';
 const bell=!!greyhavenReturn(true),run=greyhavenReturn(bell);
 if(!landing&&!(bell?run.laneOrdered&&!run.separated:run?.marked))return;
 const goal=landing?laneRoutePort('Leeds'):greyhavenEscortRing(bell);
 if(!goal)return;
 const held=flight.auto===goal.id&&flight.autoMode;
 const order=(title,hint,command,label)=>{
  const guide={title,hint};
  if(command&&!transit&&obj()===goal){
   const select=target()!==goal;
   guide.control={label:select?'Select '+(landing?'Greyhaven':'relay '+(goal.gridIndex+1)):label,
    action:'escorthelm:'+(select?'KeyN':command)+'/'+goal.id};
  }
  return guide;
 };
 if(transit){
  if(landing||!transit.lane||transit.e!==goal)return;
  const left=Math.max(1,Math.ceil(transit.duration-transit.age));
  return order('Greyhaven exit · '+left+' s',bell?'Stay with the Long Measure.':'Stay with Senet and Kade.');
 }
 if(landing){
  if(held==='dock')return order('Docking at Greyhaven.',stage.bellRoom?'Take Quill to Tobin’s shop.':'Meet the crew at Tobin’s shop.');
  return order('Land on Greyhaven.','Dock at the planetary ring.','F3','Dock at Greyhaven');
 }
 const name='Relay '+(goal.gridIndex+1),range=dist(flight.pos,goal.pos);
 if(run.waiting)return order('Holding at '+name.toLowerCase()+'.','Kade will clear the lane.');
 if(run.rejoin?.coast){
  if(range<=500)return order(...greyhavenRecoveryOrders(bell));
  if(held==='goto')return order('Exit · '+displayDistance(range),'On ship power. Wait for the crew.');
  return order('Finish on ship power.','Keep the crew with you.','F2','Go To exit');
 }
 if(laneOffline(goal)){
  const wait=Math.max(1,Math.ceil(laneRepairUntil(goal)-simTime));
  const close=range<300;
  return order(name+' · '+wait+' s',close?'Hold for repairs.':held==='goto'?'Approaching on ship power.':'Line down. Approach on ship power.',
   held==='goto'||close?null:'F2','Go To relay');
 }
 if(held==='dock')return order(name+' · '+displayDistance(range),!bell&&!run.open?'Kade will clear the lane.':'Docking on the planet side.');
 return order(name+' · Greyhaven',run.rejoin?'Line open. Rejoin the crew.':'Join the planet-bound lane.','F3','Dock with relay');
}
function greyhavenEscortHelm(key){
 if(mode!=='flight'||greyhavenEscortGuide()?.control?.action!=='escorthelm:'+key)return;
 keyFlight(key.split('/')[0],{});
}
// Replot only a disrupted, assigned ride. Both approaches use the same
// surveyed spacing but Senet flies toward smaller relay numbers.
function divertGreyhavenEscort(t){
 const bell=!!greyhavenReturn(true),run=greyhavenReturn(bell);
 if(!run||t.e!==greyhavenEscortRing(bell)||t.formation||!t.e.gridRings)return;
 const ids=t.e.gridRings,sign=bell?1:-1,end=bell?ids.length-1:0;
 let index=t.e.gridIndex;
 // Keep the original mouth if the pilot is still aligning inside it.
 while(index!==end&&V.dot(V.sub(flight.pos,getE(ids[index]).pos),t.axis)>150)index+=sign;
 run.rejoin={index,coast:index===end};
 const ships=bell?world.filter(q=>q.bellRole&&!q.bellFoe&&!q.dead):expeditionShips().filter(q=>!q.expeditionFoe);
 for(const q of ships){
  if(q.npcLane&&getE(q.npcLane.entry)?.laneRoute===t.e.laneRoute)releaseNpcLane(q);
  if(q.pendingLane?.route===t.e.laneRoute)delete q.pendingLane;
 }
 if(bell)selectBell();else selectExpedition();
 const orders=greyhavenRecoveryOrders(bell);
 notify(orders.join(' '),7500);
 save();
}
function greyhavenRecoveryOrders(bell){
 const run=greyhavenReturn(bell),relay=greyhavenEscortRing(bell);
 if(!run?.rejoin||!relay)return null;
 const name='relay '+(relay.gridIndex+1);
 if(run.rejoin.coast){
  if(dist(flight.pos,relay.pos)<=500)return ['Hold at the lane exit.','Wait for '+(bell?'the Long Measure':'Senet and Kade')+' to catch up.'];
  return ['Finish the last span on ship power.','Use Go To on the marked exit and stay with the convoy.'];
 }
 if(transit?.e===relay)return ['Greyhaven approach resumed.','Stay with the convoy to the planetary exit.'];
 if(laneOffline(relay))return ['Fly to '+name+' with Go To.','Dock once the line reopens · '+Math.max(1,Math.ceil(laneRepairUntil(relay)-simTime))+' s'];
 return ['Dock with '+name+'.','The planet-bound line is open again.'];
}
function greyhavenCoastTarget(e){
 if(e?.kind!=='lane'||p.system!=='Leeds')return false;
 const bell=!!greyhavenReturn(true);
 return greyhavenReturn(bell)?.rejoin?.coast&&e===greyhavenEscortRing(bell);
}
// A ship cannot couple at the exit without reversing. Bring the actual
// formation within visual range before handing the pilot to the port.
function finishGreyhavenCoast(bell){
 const run=greyhavenReturn(bell);
 if(!run?.rejoin?.coast||transit)return false;
 const relay=greyhavenEscortRing(bell);
 if(!relay||dist(flight.pos,relay.pos)>500)return false;
 const crew=bell?[bellShip('quill')]:[expeditionShip('senet'),expeditionShip('kade')];
 if(crew.some(q=>!q||dist(q.pos,relay.pos)>850))return false;
 if(flight.auto===relay.id){manualFlight(false);flight.throttle=0}
 if(!bell)return exitExpeditionLane(relay);
 run.coastArrival=true;
 return exitBellLane(relay);
}
function escortLaneMarker(e){
 return e?{route:e.laneRoute,leg:e.laneLeg,...(e.gridIndex!=null?{index:e.gridIndex}:{})}:null;
}
function resolveEscortLane(marker){
 return marker?.index!=null?gridRing([marker.route,marker.index]):marker&&escapeLane(marker.route,marker.leg);
}
function finishGreyhavenShop(){
 const visit=greyhavenApproach();
 if(!visit?.counter||!p.port)return false;
 delete visit.counter;settleTobinStanding();progressStage();return true;
}

// Tobin can feed everyone himself. Helping costs a real unit of cargo or
// the price on the slip and leaves the independent earnings target alone.
const quayBreakfastPrice=8*6;
function atTobinPantry(){
 return p.system==='Leeds'&&p.port==='Leeds'&&!p.mission&&waitingForHollis();
}
function tobinPantryCard(){
 const order=p.quayBreakfast;
 if(order?.reply){
   if(order.read||p.mission)return '';
   return '<article class="leftcard section"><span class="eyebrow">Private post · Tobin Hobbs</span><h2>Eight breakfasts</h2><p>'+esc(order.reply)+'</p>'+
    button('Keep in Greyhaven notes','pantry:file','act')+'</article>';
 }
 if(!atTobinPantry())return '';
 const caption='<article class="leftcard section"><span class="eyebrow">Tobin’s shop · back door</span>';
 if(order)return caption+'<h2>Eight breakfasts</h2><p>'+esc(order.note)+'</p></article>';
 const count=p.cargo['Food Rations']||0;
 return caption+'<h2>Eight breakfasts</h2><p>There’s a bill tucked under the wiper of the yard cart. Eight hot pies from the quay, six credits each. Tobin’s crossed out “engine parts” and written “my account” underneath.</p>'+
  '<div class="actions">'+button('Pay the baker · '+quayBreakfastPrice+' cr','pantry:baker','act','',p.credits<quayBreakfastPrice)+
  button('Send one crate of rations · '+count+' aboard','pantry:hold','act','',count<1)+
  button('Leave it to Tobin','pantry:tobin','act')+'</div></article>';
}
function answerTobinBill(choice){
 if(mode!=='station'||lastPortTab!=='concourse'||p.mission)return;
 if(choice==='file'&&p.quayBreakfast?.reply&&!p.quayBreakfast.read){
   p.quayBreakfast.read=true;save();stationPage('concourse');return;
 }
 if(p.quayBreakfast||!atTobinPantry())return;
 let note;
 if(choice==='hold'&&p.cargo['Food Rations']>=1){
   p.cargo['Food Rations']--;
   if(!p.cargo['Food Rations']&&p.cargoAge)delete p.cargoAge['Food Rations'];
   note='I sent a crate of rations up with the cart. It came back full of empty pie tins. Tobin had pinned a note to the handle. “I’m saving your lot for tomorrow, lad.”';
 }else if(choice==='baker'&&p.credits>=quayBreakfastPrice){
   p.credits-=quayBreakfastPrice;
   note='I paid the baker '+quayBreakfastPrice+' credits. She put the bill back under the wiper, paid side down. We’ll see how long it takes him.';
 }else if(choice==='tobin'){
   note='I left the bill under the wiper. You can take the cold side of the bed upstairs or the last cup in the pot. You can’t buy Tobin’s guests their breakfast.';
 }else return;
 p.quayBreakfast={choice,note};log('Greyhaven · '+note);save();stationPage('concourse');
}
function receiveTobinPost(port){
 deliverLastCar(port);
 const order=p.quayBreakfast;
 if(!order||order.reply||p.system==='Leeds'&&port==='Leeds')return;
 const first=order.choice==='hold'?'Your crate’s on the shelf. Someone’s written “emergency pies” across the lid.':
  order.choice==='baker'?'Found the receipt. Six credits a head and you forgot the one doing the washing up.':
  'All eight ate. One of them stayed to help me wash up.';
 order.reply=first+' The two from the lamps have sorted my screws. Where did you put the little magnet we used to mix them up again?';
 log('Private post · Tobin Hobbs · '+order.reply);
}

const greyhavenSurrenderFix=[37875,87,7730],greyhavenHomeApproach=[7890,25,56125];
function releaseGreyhavenWing(s){
 const wing=[];
 for(const [i,role] of ['defector0','defector1'].entries()){
  const e=expeditionShip(role);if(!e)continue;
  e.greyhavenSurrender=i;delete e.expeditionRole;
  e.health=Math.max(.7*e.maxHealth,e.health);e.mission=true;
  wing[i]={name:e.name,pos:e.pos.slice(),yaw:e.yaw,pitch:e.pitch,health:e.health,shield:e.shield};
  s.lost.push(role);delete s.ships[role];
 }
 p.mission.greyhavenWing=wing;s.homeFlight.released=true;save();
}
function restoreGreyhavenWing(){
 if(p.system!=='Leeds'||p.port||!p.mission?.greyhavenWing)return;
 for(const [i,record] of p.mission.greyhavenWing.entries()){
  if(record)add('traffic',record.name,record.pos.slice(),{model:15,scale:3,r:8,maxHealth:390,mission:true,greyhavenSurrender:i,faction:'Rheinland Military',gunIndex:6,yaw:record.yaw,pitch:record.pitch,health:record.health,shield:record.shield});
 }
}
function moveGreyhavenWing(e,dt){
 const record=p.mission?.greyhavenWing?.[e.greyhavenSurrender];if(!record)return false;
 const dest=V.add(greyhavenSurrenderFix,e.greyhavenSurrender?[-45,0,14]:[0,0,0]);
 const planet=laneRoutePort('Leeds'),offset=V.sub(e.pos,planet.pos),clearance=(e.r||8)+70;
 // A defector saved on the earlier straight course can already be underground.
 if(V.len(offset)<planet.r+clearance)e.pos=V.add(planet.pos,V.mul(V.len(offset)?V.unit(offset):[0,1,0],planet.r+clearance));
 const direction=V.unit(V.sub(dest,e.pos));
 const blocked=V.dot(direction,V.sub(planet.pos,e.pos))>0&&segmentGap(e.pos,dest,planet.pos)<planet.r+clearance;
 const next=blocked?tangentFlightPoint(planet.pos,planet.r,e.pos,direction,clearance,true):dest;
 if(dist(e.pos,dest)>60)steerPatrol(e,next,440,dt);else e.vel=[0,0,0];
 Object.assign(record,{pos:e.pos,yaw:e.yaw,pitch:e.pitch,health:e.health,shield:e.shield});return true;
}
function updateGreyhavenHome(s){
 const run=s.homeFlight,planet=laneRoutePort('Leeds');
 if(s.phase==='start'){
  queueFlightOrders(run,'homeThanks','homeFarewell','surrender','homeLane','homeAsk','homeTobin');
  if(run.heard.includes('surrender')&&!run.released)releaseGreyhavenWing(s);
  if(run.heard.includes('homeLane')&&!run.marked){run.marked=true;selectExpedition();save()}
  if(run.heard.includes('homeTobin')&&dist(flight.pos,greyhavenHomeApproach)<=3000)queueFlightOrders(run,'homeBoard');
  if(run.heard.includes('homeBoard')&&!run.open){
   const pending=run.waiting;
   delete run.waiting;run.open=true;selectExpedition();save();
   if(pending)maneuver('dock',greyhavenEscortRing(false));
  }
  if(run.rejoin?.coast){if(finishGreyhavenCoast(false))return}
  else if(!transit&&run.marked&&planet&&dist(flight.pos,planet.landingRing)<=4000)expeditionPhase('orbit');
 }
 if(s.phase==='orbit'){
  queueFlightOrders(run,'homeSafe','homeMeet');
  if(run.heard.includes('homeMeet')){finishExpeditionLeg();return}
 }
 playFlightOrders(run,quillTalk);
}

const tobinHomeLines=['shopWait','host','shopKnight','shopRaised','shopTease','shopClear','intro','shopStranger','shopRefuge','shelter','shopStone','shopRack','notes','shopSearch','shopKnew','shopWork','thanks','shopCost','shopCoat','shopJoke','shopLast'];
function tobinDoorSpeechTime(visit,key){
 const time=AudioDeck.recordedTime?.(key);
 if(Number.isFinite(time))visit.speechLead=time-visit.age;
 return clamp(visit.age+(visit.speechLead||0),0,senetDoorSeconds);
}
function shopCopyNote(){
 if(p.docketCustody==='tally')return 'Six from the trench. Two from the lamps. I can hear Mara saying she watched the last one get on the tram.';
 return 'Two signatures and a burnt corner. There’s nothing here to say how many people came home. I’m glad Mara waited for that tram.';
}
function quillHomeBrief(st){
 if(!p.port){
  const run=p.mission.expeditionState?.homeFlight;
  const landing=st.quillRoom==='shop';
  if(landing&&flight.sequence?.kind==='dock'&&flight.sequence.port?.name==='Leeds')
   return 'Landing at Greyhaven. Visit Tobin’s equipment shop on the Concourse after landing.';
  if(!landing&&!run)return null;
  const reason=landing||run.heard.includes('homeTobin')?'Tobin can give Senet a safe place to read the panels. ':
   run.heard.includes('surrender')?'Voll is taking her flight record to the Crown. ':'';
  const guide=greyhavenEscortGuide();
  if(guide){
   const command=guide.control?.action.split(':')[1].split('/')[0];
   const button=({KeyN:'Objective (N)',F2:'Go To (F2)',F3:'Dock (F3)'})[command];
   return reason+guide.title+' '+guide.hint+(button?' '+button:'');
  }
  return reason+(landing?'Dock at Greyhaven’s landing ring to meet Tobin.':expeditionOrders().join(' '));
 }
 if(!expeditionRoom())return 'Launch to rejoin Senet and Kade.';
 if(lastPortTab!=='expedition')return 'Senet needs a quiet place to work. On the Concourse choose Visit Tobin’s equipment shop.';
 const visit=p.mission.shopVisit;
 if(!visit)return 'Continue the introductions at Tobin’s shop.';
 if(visit.key==='shopRack'){
  const copy=visit.reading?'Back to the rack closes the notebook. ':broughtBlueCopy()?'Checking GA 4716 is optional. ':'';
  return 'Nell packed the panels in reading order. '+copy+'Sign the panels over to Senet.';
 }
 if(visit.key==='shopLast')return 'Senet has the panels. Return to the concourse and find paying work for the crew.';
 if(p.senetPanels==='delivered')return 'Senet signed for both panels. Stay to hear what she and Kade need next.';
 if((p.mission.quillLine??0)<tobinHomeLines.indexOf('shopClear'))return 'Wait for Senet at the service door. She is seeing the crew off the apron.';
 return 'The crew made it to the tram. Introduce Senet to Tobin and bring her the panel rack.';
}
function showTobinHome(reframe=false){
 const m=p.mission,visit=m.shopVisit,key=tobinHomeLines[m.quillLine||0],[actor,line]=quillTalk[key];
 const panel=key==='shopRack',last=key==='shopLast',copy=panel&&broughtBlueCopy(),reading=copy&&visit.reading;
 mode='station';page='station';lastPortTab='expedition';clearTimeout(notify.timer);$('#toast').classList.remove('show');
 prepareTobinRoom();setBackdrop('');overlay.style.display='none';counter.view=null;
 for(const art of ['senet-fieldwork','senet-skin','hearth-bar-cast','hearth-bar-workwear','kade-skin','tobin-panel-docket','golden-anchor-sample'])Art.cache('art/'+art+'.webp');
 if(visit.key!==key){visit.age=0;visit.key=key;delete visit.speechLead}
 if(panel){counter.heading=visit.heading??-.16;counter.tilt=visit.tilt??.33;counter.zoom=visit.zoom??1;counter.spin=visit.spin??false;}
 ui.className='hearth-meeting motor-pool-visit tobin-visit'+((m.quillLine||0)>5&&!panel?' tobin-group':'')+(panel?' tobin-inspection':'');
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Greyhaven</span><h1>Tobin’s equipment shop</h1></div>'+button('Flight menu','pause','smallBtn')+'</header>'+
  (panel&&!reading?modelViewerControls(''):'')+'<section class="hearth-dialogue"><span class="eyebrow">'+(reading?'Rook’s notebook · GA 4716':esc(actor))+'</span><p>'+esc(reading?shopCopyNote():line)+'</p><div class="actions">'+
  (copy?button(reading?'Back to the rack':'Check GA 4716','expedition:copy','act'):'')+
  (reading?button(visit.numberUp?'Read the signatures':'Read the field number','expedition:flip','act'):'')+
  button(panel?'Sign the panels over to Senet':last?'Return to the concourse':'Continue','expedition:'+(panel?'receipt':'next'),'act primary')+'</div></section>';
 if(panel&&!reading){
   bindModelControls($('#modelbox'));
 }
 const offset=key==='shopClear'?clamp(visit.age+(visit.speechLead||0),0,senetDoorSeconds):0;
 if(!reframe&&!reading&&(key!=='shopClear'||offset<senetDoorSeconds))AudioDeck.speak(line,actor,offset);
 renderTobinHome(0);ensurePadFocus();save();
}
function updateTobinHome(dt){
 const m=p.mission,visit=m.shopVisit,key=tobinHomeLines[m.quillLine||0];
 visit.age+=dt;visit.clock=(visit.clock||0)+dt;
 if(key==='shopRack'&&!visit.reading){
   if(counter.spin)counter.heading+=dt*.22;
   Object.assign(visit,{heading:counter.heading,tilt:counter.tilt,zoom:counter.zoom,spin:counter.spin});
 }
 renderTobinHome(dt);
 const lineSeconds=key==='shopClear'?Math.max(senetDoorSeconds,quillTalk[key][1].length*.065):quillTalk[key][1].length*.065;
 if(key!=='shopRack'&&key!=='shopLast'&&visit.age>=Math.max(3.5,lineSeconds)&&!AudioDeck.isSpeaking())expeditionRoomAction('next');
}

// A local job Rook can follow between the print shop and Hollis's call.
// The private note is independent of who paid for breakfast.
const pumpPort='Stokes Mining Station';
function nightShiftLead(){
 if(p.slot!=='classic'||p.chapter!==5||!p.senetSheltered||p.mission||p.system!=='Leeds'||p.shiftSettled)return '';
 const receipt=p.pumpReceipt;
 if(receipt?.system===p.system&&receipt.port===pumpPort){
  if(!receipt.filed)return 'recording';
  return receipt.heard&&pumpWitness(pumpPort,p.system)?'payroll':'';
 }
 if(p.shiftDelivered||!waitingForHollis())return '';
 return 'bearings';
}
// The note is an invitation, not an accepted contract. Follow it only while
// the pilot has picked the station itself. A different selection, assignment
// or plotted route keeps its own Orders and controls.
function nightShiftApproach(){
 if(p?.chapter!==5||p.mission||routeEnd||!waitingForHollis())return;
 const selected=p.port?p.launchTarget:target()?.name;
 if(selected!==pumpPort||p.port===pumpPort)return;
 const lead=nightShiftLead();
 if(!lead)return;
 const desk=lead==='bearings'?'Lost consignment':lead==='recording'?'Outer pump':'Bring them back';
 const title='Night shift · '+DisplayNames.text(pumpPort);
 if(p.port)return {title,hint:'Launch, then dock for Dispatch → '+desk+'.'};
 const station=target();
 if(station.kind!=='station'||flight.localCourse||transit||warp||flight.sequence||flight.dockingWait||
    flight.autoMode==='formation'||flight.auto&&flight.auto!==station.id)return;
 if(!dockingAllowed(station))return {title,hint:'Docking refused. Check your standing with the station.'};
 if(flight.autoMode==='dock'&&flight.auto===station.id)return {title,hint:'Docking · Dispatch → '+desk};
 const name=DisplayNames.text(pumpPort);
 return {title,hint:'Dock (F3) · Dispatch → '+desk,
  control:mode==='flight'?{label:'Dock at '+name,action:'shiftberth:'+station.id+'/'+lead}:null};
}
function nightShiftPosting(job,lead){
 const kind=lead==='bearings'?'freightRecovery':lead==='payroll'?'boardPrisoner':null;
 return kind&&job.steps[0].kind===kind&&job.steps[0].variant===2;
}
function nightShiftCard(offers){
 const lead=nightShiftLead();
 if(!lead)return '';
 const here=p.port===pumpPort;
 const index=offers?.findIndex(o=>nightShiftPosting(o,lead))??-1;
 if(offers&&here&&(lead==='recording'||index<0))return '';
 const dest=!here&&world.find(e=>e.name===pumpPort&&isChartPort(e)&&chartContactVisible(e));
 const port=DisplayNames.text(pumpPort);
 const detail=lead==='payroll'?'The clerk has a copy of the night shift payroll. Voss says he hasn’t drawn a wage there in years. His number’s on it. Ask for “Bring them back” and try to get the original.':
  lead==='recording'?'Receiving kept the pump room line open for Voss. You can listen together at Dispatch.':
  (p.vossQuestion?'Before I flew Mara home, I worked the outer pump. ':'I worked the outer pump once. ')+
  'The bearings are gone. There’s a crank for that, but try turning it from midnight to six. The spares were aboard Low Water. Ask for “Lost consignment” at Dispatch. — Voss';
 return '<article class="leftcard section shift-lead"><span class="eyebrow">Optional · '+esc(port)+'</span><h3>Night shift</h3><p>'+esc(detail)+'</p>'+
  (dest?button('Show '+port+' on chart','shiftchart','smallBtn'):
   index>=0?button('Read '+offers[index].title,'commission:'+index,'smallBtn'):
   here&&lastPortTab==='concourse'&&mode==='station'?button('Visit dispatch','dock:dispatch','smallBtn'):'')+'</article>';
}
function showPumpPort(){
 if(!(mode==='menu'&&page==='log'||mode==='station'&&['concourse','dispatch'].includes(lastPortTab))||!nightShiftLead()||p.port===pumpPort)return;
 const dest=world.find(e=>e.name===pumpPort&&isChartPort(e)&&chartContactVisible(e));
 if(!dest)return;
 mapChoice=p.system;
 Object.assign(chart,{level:'local',selected:dest.id,filter:'all',query:'',offset:[0,0],placingWaypoint:false});
 chart.zoom=chartOverviewZoom();openPage('map');
}
