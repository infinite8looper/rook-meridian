'use strict';

const barreraRadio={
 landfall:['Alder','There she is. I can make out the collars on the rock.'],
 challenge:['Lane control','Incoming freight and escort, this is Pale Reach. Identify your flight.'],
 identify:['Kade','Commander Kade, Concord Security. I have the research shipment under seal. Alder has the transfer numbers.'],
 farewell:['Kade','Rook, I need a private line to headquarters. Somebody knew exactly which buoy those ships would pass. I want to know who signed out the route.'],
 repair:['Kade','Rook, put in for repairs. I can see the scoring on your hull from here. I’ll call when we’re ready to lift.'],
 outfit:['Kade','Take a look at the station outfitter while I make that call. We’ll be back in the air soon.'],
 distance:['Kade','Rook, come back to the transports. Keep Alder’s marker inside your escort radius.'],
 entrance:['Alder','That little lamp is where the border pilots turn back. Sign us in, Rook. From here on we keep each other in sight.'],
 ice:['Kade','The ice will take your long-range picture. Keep Alder’s stern light in the glass.'],
 snag:['Alder','Something struck the keel. I’ve lost the port drive. We can still steer, but we can’t go to cruise.'],
 stations:['Kade','Then hold her here, Captain. Rook, take the fighters coming down on her stern.'],
 damage:['Alder','Hull plating is open aft. I’ve got everybody forward of the breach.'],
 critical:['Alder','The freight deck is venting. Rook, clear my tail or we’ll lose the bridge.'],
 wingCritical:['Alder','Larch is losing pressure. Somebody get those fighters off Iona.'],
 fourth:['Alder','Fourth buoy alongside. We’ve got the lab lights. I can take her the rest of the way in.'],
 thanks:['Kade','Linden, that was close. Thanks for staying with the transports.'],
 receive:['Linden Lead','Glad to see two running lights. We’ll hold your flank to the station.'],
 launch:['Kade','I have your wing, Rook. Border control cleared us through ring forty-two. Take the lane.'],
 remind:['Kade','See the green lights on forty-two? Dock with that ring. The carriers are waiting at the far end.'],
 hurry:['Kade','Control is holding this lane for us. I need you inside the ring, Rook.'],
 expired:['Kade','Control gave our slot away. I’ll file another departure from Copper Reach.'],
 cargo:['Kade','One ship has the sample cases. The other has the instruments to read them. If the manifest gets out, both become targets.'],
 silence:['Kade','Once we leave the border lights, we’re on our own frequency. Let the captains do the talking.'],
 patrol:['Strider','California patrol to incoming convoy. I\'ll keep a channel open for you.'],
 hail:['Kade','Border control, this is the research escort. Two fighters, both transponders on your board.'],
 locate:['Lane control','Your two transports are holding beyond the last ring. Their running lights are white.'],
 find:['Kade','Alder is on your scanner. Head for the white light on the lead transport.'],
 waiting:['Kade','The freight captains can’t hold here much longer. Close up on Alder, Rook.'],
 missed:['Kade','Alder has been ordered back to port. We’ll have to book a fresh escort slot.'],
 pickup:['Kade','I have both of them. Pick up Alder, the lead ship. I’ll cover the other bridge.'],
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
// Original system survey in metres, before accounting for Copper Reach's map origin.
const borderRings=[[2180,37775],[-4740,40253],[-11785,42826],[-18830,45399],[-25875,47971],[-32920,50544],[-39965,53117],[-47010,55689],[-54055,58262],[-60881,60741]];
const passageSurvey=[[-58875,-35,63567],[-49523,-150,69520],[-44513,-150,67197],[-39078,-150,64701],[-29654,-150,59680],[-22314,-150,55901]];
const convoyBuoys=['Carrier rendezvous','Passage entrance','First buoy','Second buoy','Third buoy','Fourth buoy'];
// Recorded line lengths also pace subtitles when voice playback is muted.
const stationCallSeconds={landfall:3.68,challenge:4.08,identify:7.52,hold:5.36,farewell:8.24,open:4.8,repair:6.08,outfit:4.4,both:5.04,solo:3.68};
const passageRaiderFixes=[[-30641,62148],[-30740,60896],[-31286,59958],[-32080,59749],[-32824,59593],[-31299,65165],[-31350,65165],[-31400,65165]];
// Both freighters have to outlast eight raiders while a Waylark and four
// escorts work through them, even if Rook chases the ones after him first.
const passageHulls={lead:2000,wing:1200},formerPassageHulls={lead:460,wing:340};
// Kade and the Linden patrol carry a heavier bank than the raiders do.
const passageEscortBank=count=>Array(count).fill(U.guns.findIndex(g=>g.name==='Writ Mk III'));
// Three raiders hang back at the strait while the first five attack.
const passageReserveSlot=5,passageReserveDelay=90;
const passageWingSlots={wing:[50,-50,0],kade:[-25,50,100],linden0:[75,50,100],linden1:[-75,50,75],linden2:[125,50,75]};
function passagePoint(x,y,z){return V.add(copperSurveyPoint(x,z),[0,y,0])}
function surveyedBorder(){return p?.borderSurvey&&step()?.barrera&&p.system==='California'}
function setupPassage(){
 if(p.system!=='California')return;
 const surveyed=p.borderSurvey;
 laneRoutePort('San Diego Border Station').pos=surveyed?copperSurveyPoint(-63749,60979):[-18000,1200,12000];
 laneRoutePort('Willard Research Station').pos=surveyed?copperSurveyPoint(-9921,49526):[11200,800,15000];
 const marks=passageMarks.map(([name,x,y,z],i)=>{
  const pos=surveyed?passagePoint(...passageSurvey[i]):[x,y,z];
  return add('beacon','Sable Passage · '+(surveyed?convoyBuoys[i]:name),pos,{passageMark:i,r:9,scale:4});
 });
 const depot=surveyed?copperSurveyPoint(-32318,61392):[20,340,14560];
 add('wreck','Harrow supply depot · abandoned loading arm',depot,{supplyArm:true,model:34,scale:22,r:65,entry:'California/Harrow depot',loot:'Optical Chips',amount:4});
 const rand=seeded('Harrow depot');for(let i=0;i<46;i++){
  const u=rand(),side=i%2?1:-1;
  const pos=surveyed?V.mix(marks[2].pos,marks[4].pos,u):[-6400+u*14700,720,14400];
  pos[1]+=(rand()-.5)*1200;pos[2]+=side*(950+rand()*1400);
  add('rock','Sable Passage debris '+(i+1),pos,{model:i%12,r:14+rand()*23,scale:23,spin:rand()*.055,yaw:rand()*6});
 }
}
function borderEntry(){return gridRing([passageRoute,0])}
function borderBriefingAvailable(){return surveyedBorder()&&p.port==='California Minor'&&passageState().phase==='border'}
// Project the actual navigation fixes, including the short dogleg between
// Copper's landing ring and 42. The circles are relays, diamonds are buoys.
function borderFlightChart(){
 const moon=laneRoutePort('California Minor'),border=laneRoutePort('San Diego Border Station'),lab=laneRoutePort('Willard Research Station');
 const rings=borderEntry().gridRings.map(getE),buoys=passageSurvey.map((_,i)=>passageMark(i));
 const xy=e=>[64+(e.pos[0]-border.pos[0])*.0059,52+(e.pos[2]-moon.pos[2])*.0059].map(Math.round);
 const pin=(e,shape)=>'<g transform="translate('+xy(e)+')">'+shape+'</g>';
 const label=(e,text,x,y,anchor='start')=>pin(e,'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+esc(text)+'</text>');
 const leg=(nodes,ink)=>{
  const path='<polyline points="'+nodes.map(xy).join(' ')+'"/>';
  return '<g fill="none" stroke="'+ink+'"><g stroke-width="8" opacity=".13">'+path+'</g><g stroke-width="2">'+path+'</g></g>';
 };
 const arrow=(a,b,ink)=>{
  const [x,y]=xy(a),[u,v]=xy(b);
  return '<path transform="translate('+[(x+u)/2,(y+v)/2]+') rotate('+Math.atan2(v-y,u-x)*180/Math.PI+')" d="M-6 -6 6 0-6 6-3 0Z" fill="'+ink+'"/>';
 };
 const station='<path d="M-7-4 0-8 7-4V4L0 8-7 4Z" fill="#142936" stroke="#f7ffff" stroke-width="2"/><circle r="3" fill="#f7ffff"/>';
 const mint='#87eedc',gold='#ffbc67';
 return '<svg viewBox="0 0 500 270" role="img" aria-label="Dock at ring 42 on departure from Copper Reach. Leave at 51 near Glass Reach, meet Alder and escort both ships to Pale Reach.">'+
  '<g fill="none" stroke="#86c4d6" opacity=".17">'+[48,100,152,204,256,308,360].map(r=>pin(lab,'<circle r="'+r+'"/>')).join('')+'</g>'+
  leg([moon,...rings,border],mint)+leg([border,...buoys,lab],gold)+
  '<g stroke="'+mint+'" fill="#0a2331" stroke-width="2">'+rings.map((e,i)=>pin(e,'<circle r="'+(i===0||i===rings.length-1?6:3.5)+'"/>')).join('')+'</g>'+
  arrow(rings[2],rings[3],mint)+arrow(rings[6],rings[7],mint)+
  '<g fill="'+gold+'">'+buoys.map(e=>pin(e,'<path d="M0-5 5 0 0 5-5 0Z"/>')).join('')+'</g>'+
  arrow(buoys[0],buoys[1],gold)+arrow(buoys[3],buoys[4],gold)+arrow(buoys.at(-1),lab,gold)+
  pin(moon,'<circle r="7" fill="url(#copper-globe)"/><ellipse transform="rotate(-24)" rx="12" ry="3" stroke="#bcdaef" fill="none"/>')+
  '<defs><radialGradient id="copper-globe" cx=".25" cy=".2" r=".8"><stop stop-color="white"/><stop offset=".5" stop-color="#7ac7f0"/><stop offset="1" stop-color="#27558b"/></radialGradient></defs>'+
  pin(lab,station)+pin(border,station)+pin(buoys[0],'<circle r="11" fill="none" stroke="'+gold+'" stroke-width="1.5"/>')+
  pin(rings[0],'<circle class="convoy-ping" r="13" fill="none" stroke="'+mint+'" stroke-width="2"/>')+
  '<g fill="#eefaff" stroke="#0a1d28" stroke-width="4" paint-order="stroke" font-size="19" font-weight="600">'+
  label(moon,DisplayNames.text(moon.name),-32,-29,'end')+label(border,DisplayNames.text(border.name),-43,-58)+
  label(lab,DisplayNames.text(lab.name),105,64,'end')+
  '<g fill="'+gold+'">'+label(buoys[0],'Alder',-2,41,'middle')+'</g>'+
  '<g fill="'+mint+'">'+label(rings[0],'42',-18,53,'middle')+label(rings.at(-1),'51',-35,-21,'middle')+'</g></g>'+
  '<g fill="none" stroke="#beecfa" opacity=".65">'+
  pin(rings[0],'<path d="M-4 13-16 34"/>')+pin(rings.at(-1),'<path d="M-7-4-26-17"/>')+
  pin(border,'<path d="M0-12V-47"/>')+pin(buoys[0],'<path d="M0 13V22"/>')+
  pin(lab,'<path d="M0 12V42"/>')+'</g></svg>';
}
function borderBriefingBody(){
 const fitted=(p.mounts||[p.gun]).filter(Number.isInteger).length,capacity=ship().mounts;
 const plate=foundryLarchLoss()?'<details class="convoy-transfer"><summary>Yard transfer · S42</summary>The new Larch carries plate S42. Iona came over from second watch on the Alder. The yard gave her the old call sign. She asked for the old switch as well.</details>':'';
 const seconds=passageClearanceSeconds;
 const clock='<time datetime="PT'+seconds+'S" title="'+seconds+' seconds">'+Math.floor(seconds/60)+'m '+seconds%60+'s</time>';
 const order=(name,action,deadline='')=>'<li><strong>'+name+deadline+'</strong>'+action+'</li>';
 return '<article class="leftcard section border-brief sable-plan convoy-brief">'+
  '<div class="convoy-chart"><span class="eyebrow">Concord Security · Flight plan</span><h2>Research convoy</h2>'+
  borderFlightChart()+'<p>Escort Alder and Iona to Pale Reach.<span> Kade needs a witness for Ashby’s shipment.</span></p>'+plate+'</div>'+
  '<ol class="convoy-orders">'+
  order('After launch','Select <b>Enter ring 42</b> in Orders or use <b>Dock</b>. Ride to 51 and wait.',clock)+
  order('After clearance','Choose <b>Go to Alder</b>. Inside 2.5 km, choose <b>Form up with Alder</b>.',clock)+
  order('Optional evidence','Scan Iona’s cargo within 700 m. For cover, use the <b>Convoy roster</b>.')+
  order(fitted+' of '+capacity+' gun mounts fitted',fitted<capacity?'Raiders likely. Equipment → gun → Buy to locker → Add to bank. Launch to return.':'Expect raiders. Check shield batteries and nanobots before launch.')+
  '</ol>'+
  '<div class="actions">'+button('Continue to launch','borderlaunch','act primary')+button('Equipment','dock:outfit','act')+button('Return to concourse','dock:concourse','smallBtn')+'</div></article>';
}
function borderLaneHold(e){
 if(step()?.convoyStop&&p.mission.passage?.stationOrders){
  if(e===defenseStation())return false;
  notify('Docking clearance is for Pale Reach Station');return true;
 }
 if(!surveyedBorder())return false;
 const s=passageState();
 if(s.phase!=='border'&&s.phase!=='clearance'){
  if(!(s.convoyOrders||s.phase==='meet')||e===defenseStation())return false;
  notify('Assigned to the research convoy · remain with the carriers');return true;
 }
 if(s.phase==='clearance'){notify('Border control is clearing the convoy');return true}
 if(e===borderEntry()||s.boarded&&e.laneRoute===passageRoute&&e.throughRelay&&coupledExit(e,V.sub(e.pos,flight.pos))===getE(borderEntry().mate))return false;
 flight.auto=null;flight.autoMode=null;flight.localCourse=null;notify('Escort clearance · use the marked border lane');return true;
}
// Follow the far aperture instead of leaving the selected ring behind us.
// Objective and sight are separate. Pilots can inspect a contact en route.
function borderLaneRide(e){
 return surveyedBorder()&&p.mission.passage?.phase==='border'&&e?.laneRoute===passageRoute;
}
function enterBorderLane(entry){
 if(!borderLaneRide(entry))return;
 const s=passageState();
 if(!s.boarded){
  if(entry!==borderEntry())return;
  passageCall('cargo','silence','patrol');s.boarded=true;
 }
 objectiveId=getE(borderEntry().mate).id;
 if(!target()||target()===entry)focusId=objectiveId;
 save();
}
function restoreBorderSight(sight){
 objectiveId=getE(borderEntry().mate).id;
 // Old saves predate the sight record. A null record is an explicit clear.
 focusId=sight===null?null:chartHelmEntity(sight)?.id??objectiveId;
}
function exitBorderLane(entry){
 if(!borderLaneRide(entry)||!passageState().boarded)return false;
 const exit=getE(borderEntry().mate);
 if(dist(flight.pos,exit.pos)>350)return false;
 if(target()===exit)focusId=laneRoutePort('San Diego Border Station').id;
 flight.localCourse=null;passageCall('locate','hail','border','pickup');passagePhase('clearance');return true;
}
function passageState(){return p.mission.passage??={phase:'border',mark:1,age:0,poses:{},lost:[],calls:[],delay:0,wave:0}}
function passageShip(role){return world.find(e=>e.passageRole===role&&!e.dead)}
function passageWatch(){
 const phase=p?.mission?.passage?.phase;
 return !!phase&&phase!=='border'&&phase!=='clearance'&&!!step()?.barrera;
}
// A carrier can close its formation slot to Rook. It is still carrying
// the shipment, and never makes an attack run on the pilot.
function passageFreight(e){
 return e.passageRole==='lead'||e.passageRole==='wing';
}
function passageMark(i){return world.find(e=>e.passageMark===i)}
// Each carrier reports the nearest contact running in on it. Keep a lock
// through a close pass unless another attacker is appreciably closer.
function passageThreat(lead,local=false){
 let best=null,score=Infinity;
 for(const e of world){
  if(!e.passageFoe||e.dead)continue;
  if(passageHeld(e)&&world.some(q=>q.passageFoe&&!q.dead&&!passageHeld(q)))continue;
  const victim=passageOpponent(e);
  if(local&&(victim!==lead||!sensorVisible(e)||!isHostile(e)))continue;
  const gap=dist(e.pos,(victim||lead).pos);
  // Losing Alder ends the escort. Losing Iona doesn't, so her attackers come
  // second until one is right on top of her.
  const second=!local&&victim&&victim!==lead&&gap>=100?1500:0;
  const rank=gap+(victim?second:5000)-(e.id===(local?lead.reportId:objectiveId)?180:0);
  if(rank<score){best=e;score=rank}
 }
 if(local)lead.reportId=best?.id;
 return best||(local?null:lead);
}
function passageTarget(){
 const s=passageState(),lead=passageShip('lead');
 if(surveyedBorder()&&s.phase==='clearance')return laneRoutePort('San Diego Border Station');
 if(s.phase==='border'){
  if(surveyedBorder()){
   const first=borderEntry();if(!s.boarded)return first;
   if(transit?.lane&&transit.e.laneRoute===passageRoute)return getE(first.mate);
   const rings=first.gridRings.map(getE),last=rings.at(-1);
   return rings.slice(0,-1).find(e=>dist(e.pos,last.pos)<=dist(flight.pos,last.pos)+90)||rings.at(-2);
  }
  const border=laneRoutePort('San Diego Border Station'),entry=world.filter(e=>e.laneRoute===passageRoute&&e.laneForward).sort((a,b)=>a.laneLeg-b.laneLeg);
  return entry.find(e=>dist(e.pos,border.pos)<dist(flight.pos,border.pos)+350&&dist(e.pos,border.pos)>650)||border;
 }
 if(s.phase==='fight'&&s.convoyOrders&&lead)return passageThreat(lead);
 if(s.phase==='fight')return world.find(e=>e.passageFoe&&!e.dead)||lead;
 if(s.stationOrders&&s.approachCall)return laneRoutePort('Willard Research Station');
 return lead;
}
// Use the clearance clock, not wall time. The center radio key and the
// live roster have to agree with the missed-slot check, including on reload.
const passageClearanceSeconds=290;
function passageClock(s){return Math.max(0,Math.ceil(passageClearanceSeconds-s.age))}
function resumePassageWatch(){
 if(!surveyedBorder()||!passageWatch())return false;
 // The chapter's generic heading still tells the pilot to enter the lane.
 // On the far side, let the first live frame deliver Kade's existing cue.
 const s=passageState();
 if(s.convoyOrders&&s.phase==='fight')resumeDepotCall(s);
 if(s.phase==='meet'&&!s.reminded&&!s.calls.length&&!s.delay&&s.age<30){
  s.reminded=true;
  passageCall('find');
 }
 return true;
}
// Report actual attack runs, not every raider in the system. Three of
// the interceptors are assigned to the pilot rather than the bridges.
function depotRuns(bridge){
 return world.filter(e=>e.passageFoe&&!e.dead&&passageOpponent(e)===bridge).length;
}
function depotRosterStatus(s){
 const bridge=target();
 if(!passageCoverAvailable(bridge))return 'Select a carrier to direct cover';
 const name=bridge.passageRole==='lead'?'Alder':'Iona',runs=depotRuns(bridge);
 return name+' · '+(runs===0?'clear':runs===1?'1 attacker':runs+' attackers')+
  (s.cover===bridge.passageRole?' · covered':runs?' · Call cover':' · Standby cover');
}
function passageRosterStatus(s){
 const lead=passageShip('lead'),wing=passageShip('wing');
 if(!lead)return 'Alder offline';
 if(s.phase==='meet')return 'Reach Alder · 2.5 km · '+passageClock(s)+' s left';
 if(s.outside)return 'Return to Alder · within '+(s.phase==='fight'?'1.5':'1.2')+' km';
 if(s.phase==='fight')return s.convoyOrders?depotRosterStatus(s):'Defend the carriers';
 if(s.convoyOrders&&s.mark===4)return 'Depot ahead · Stay near Alder';
 if(s.convoyOrders&&s.mark===5)return flight.autoMode==='formation'&&[lead,wing].includes(getE(flight.auto))?
  'Escort · Fourth buoy':'Rejoin Alder · Form up';
 if(s.phase==='hold')return 'Wait for the freight collars';
 if(s.approachCall)return 'Request a Pale Reach berth';
 if(!wing)return 'Iona lost · Escort Alder';
 if(!p.passageScanned)return inInspectionRange(wing)?'Optional · Scan Iona’s manifest':'Optional scan · Close to 700 m';
 const artifacts=wing.scanReport?.cargo?.Artifacts??wing.cargo?.Artifacts;
 return artifacts?'Iona · '+artifacts+' artifacts on file':'Iona · Manifest filed';
}
function passageScanCandidate(){
 if(mode!=='flight'||!step()?.barrera||p.passageScanned||flight.sequence||transit||warp)return null;
 if(!['meet','travel'].includes(p.mission.passage?.phase))return null;
 return passageShip('wing');
}
function scanPassageCargo(){
 const carrier=passageScanCandidate();
 if(!carrier||!inInspectionRange(carrier))return;
 flight.scanSwitchTime=simTime;
 scanShip(carrier);
}
function passageBridge(lead,wing){
 return [lead,wing].find(e=>e&&!e.dead&&!e.docked&&!isHostile(e));
}
function passageRefusal(e){
 if(!e?.passageRole||convoySlot(e)<0||!isHostile(e))return '';
 const name=e.passageRole==='lead'?'Alder':e.passageRole==='wing'?'Iona':'Kade';
 return name+' refused formation · '+passageJoinOrder(passageShip('lead'),passageShip('wing'));
}
function passageJoinOrder(lead,wing){
 const bridge=passageBridge(lead,wing);
 return bridge?'Convoy roster → '+(bridge===lead?'Alder':'Iona')+' → Form up':'Follow Alder manually';
}
// A ticket is permission to approach the station, not to rejoin a crew
// that has refused Rook. Both a new request and Continue use this route.
function followPassageBerth(port){
 const bridge=passageBridge(passageShip('lead'),passageShip('wing'));
 if(bridge)maneuver('formation',bridge);
 else maneuver('goto',port);
 flight.berthQueued=true;
 return bridge?bridge.passageRole==='lead'?'Following Alder':'Following Iona':'Approaching independently';
}
function researchBrief(st){
 const m=p.mission;
 if(st.barrera){
  const reason='Someone cleared Ashby’s shipment before Kade filed the route. She needs an independent witness at Pale Reach.';
  if(p.port)return reason+' '+(borderBriefingAvailable()?'Launch → review the flight plan → Continue to launch.':'Launch to rejoin Kade.');
  const s=m.passage;
  const scan=!p.passageScanned&&s?.phase==='travel'&&!s.mineSet&&passageShip('wing')?' Optional evidence · Scan Iona within 700 m.':'';
  return reason+' '+passageOrders().join(' ')+scan;
 }
 if(st.convoyStop){
  const filed=p.passageArrival==='leader'?'Alder made it. Iona’s carrier was lost.':'Both transports reached Pale Reach.';
  return filed+' '+researchDockOrders('Pale Reach Station').join(' ')+(m.willardRevision>=5&&!m.advancePaid?' Your 3,000 cr escort payment clears on landing.':'');
 }
 if(st.kind==='returnPatrol'){
  if(p.port){
   const receipt=m.advancePaid?'Escort payment received · '+num(m.advancePaid)+' cr. ':'';
   const optional=!passageDeskAvailable()?'':p.passageReply?' Optional · Hear the captain’s answer on the Concourse.':
    !p.passageStatement?' Optional · Take the crew’s statement on the Concourse'+(p.passageScanned?' or countersign the cargo scan.':'.'):
    p.passageStatement==='read'?' You countersigned Iona’s scan.':' You recorded the crew’s account.';
   return receipt+'The raiders knew the route. Kade is checking who signed it out. Launch to join her for the flight back to Copper Reach.'+optional;
  }
  return returnOrders().join(' ');
 }
 if(st.captainMeeting){
  const reason=m.firstShot?'You opened fire during Kade’s challenge.':'The Directorate flight ignored Kade’s hails.';
  if(atCaptainTable())return reason+' Kade wants a cruiser captain to hear your account. Concourse → Meet the cruiser captain.'+
   (m.captainLine!=null?' Resume at the table.':'');
  return reason+' Kade has a witness for your report. '+(p.port?'Launch for Copper Reach.':researchDockOrders('Copper Reach').join(' '));
 }
 if(st.kind==='cruiserRun'){
  if(p.port)return 'Strider will take your record back to Pale Reach. Launch to meet his flagship, CNS Greyfin, beyond Copper Reach.';
  return returnOrders().join(' ');
 }
 if(st.stationDefense&&!p.port){
  const s=m.sunwardFlight;
  const risk=s?.squadron?.stationAssault&&st.kind==='stationDefense'&&m.defense?.phase==='battle'&&!m.defense.commandLoss&&s.phase==='relief'?
   'Keep Greyfin and Kade alive until the station is clear. ':'';
  return risk+defenseOrders().join(' ');
 }
}
function researchDockOrders(name){
 const ordered=flight.autoMode==='dock'&&flight.auto===objectiveId||flight.portRequest?.kind==='dock'&&flight.portRequest.port===objectiveId;
 return ['Land at '+name+'.',ordered?'Docking requested · hold for clearance.':'Nav → Objective (N) → Dock (F3)'];
}
function passageHelmControl(){
 const m=p?.mission,s=m?.passage,st=step();
 if(p?.slot!=='classic'||m?.source!=='story'||m.index!==2||m.system!==p.system||!p.borderSurvey||
    mode!=='flight'||p.port||warp||transit||flight.sequence||flight.dockingWait||flight.gateQueued||flight.berthQueued||heldDockOrder())return;
 const joining=st?.kind==='cruiserRun'||earlyGreyfinMeeting(),returning=st?.kind==='returnPatrol'||st?.captainMeeting||joining;
 const leg=returning?m.sunwardFlight:s;
 if(!returning&&!st?.convoyStop&&(!surveyedBorder()||!s))return;
 const marked=obj(),selected=target(),active=currentManeuver();
 function cue(e,key,label){
  return {id:e.id,key,label,action:['passagehelm:'+key,m.step,leg?.phase,e.id].join('/')};
 }
 function order(e,id,key,label,name){
  if(!e||e.dead||e.docked||active===id&&selectedManeuverTarget(id,e)||!pilotControlState(id,e,active).available)return;
  if(selected!==e)return cue(e,e===marked?'KeyN':'select','Select '+name);
  return cue(e,key,label);
 }
 if(joining){
  if(!leg?.squadron||!['assembly','relief'].includes(leg.phase))return;
  const leader=returnShip('cruiser0');
  if(!leader||leg.phase==='assembly'&&dist(flight.pos,leader.pos)<=1000)return;
  return order(leader,'wing','F4','Form up with Greyfin','Greyfin');
 }
 if(returning){
  // The patrol interrupts the route. A combat pursuit can cancel a
  // queued berth, so offer a fresh order once Kade calls for the report.
  if(!leg?.shortcut||!(st.captainMeeting||leg.phase==='crossing'&&leg.routeGiven||leg.phase==='report'&&(!leg.inner||returnReportNeedsPilot(leg))))return;
  if(marked===returnPorts().moon)return order(marked,'dock','F3',st.captainMeeting?'Dock at Copper Reach':'Request berth','Copper Reach');
  return;
 }
 if(st.convoyStop||s.stationOrders&&s.approachCall){
  if(marked===defenseStation())return order(marked,'dock','F3',st.convoyStop?'Dock at Pale Reach':'Request berth','Pale Reach');
  return;
 }
 if(s.phase==='border'&&marked?.kind==='lane'&&marked===passageTarget()){
  const ring='ring '+(42+marked.gridIndex);
  return order(marked,'dock','F3','Enter '+ring,ring);
 }
 const lead=passageShip('lead'),wing=passageShip('wing');
 if(s.phase==='meet'&&flight.autoMode==='formation'&&flight.auto===lead?.id)return;
 if(s.phase==='meet'&&marked===lead)return order(lead,'goto','F2','Go to Alder','Alder');
 if(s.phase==='fight'&&!s.outside){
  if(selected?.passageFoe&&!selected.dead&&s.convoyOrders){
   if(active==='wing')return cue(selected,'F4','Break formation');
   // Offer pursuit only inside the escort envelope. Following an outbound
   // raider kilometres away leaves both bridges unprotected.
   if(lead&&active!=='track'&&canTrackContact(selected)&&dist(selected.pos,lead.pos)<=1400)
    return cue(selected,'F2','Track raider '+(selected.passSlot+1));
  }
  if(marked?.passageFoe&&!marked.dead&&!selected?.passageFoe)return cue(marked,'KeyN','Select attacker');
  return;
 }
 if(s.phase!=='travel'&&!(s.phase==='fight'&&s.outside))return;
 if(flight.autoMode==='formation'&&[lead,wing].some(e=>e&&e.id===flight.auto))return;
 const bridge=passageBridge(lead,wing);
 if(bridge&&convoyFormation(bridge)){
  const name=bridge===lead?'Alder':'Iona';
  return order(bridge,'wing','F4','Form up with '+name,name);
 }
}
function passageOrders(){
 const s=passageState(),lead=passageShip('lead'),wing=passageShip('wing');
 if(surveyedBorder()&&s.phase==='border'){
  if(transit?.lane)return ['Ride to ring 51.','Stay coupled · wait for border control.'];
  const ring=passageTarget(),coupling=flight.autoMode==='dock'&&flight.auto===ring.id;
  return [(s.boarded?'Rejoin the lane at ring ':'Enter the border lane at ring ')+(42+ring.gridIndex)+'.',
   (coupling?'Docking autopilot engaged':'Nav → Objective (N) → Dock (F3)')+(s.boarded?' · bound for 51':' · '+passageClock(s)+' s clearance')];
 }
 if(s.phase==='clearance')return ['Monitor the border-control channel.','Await the convoy transponders.'];
 if(s.phase==='border')return ['Fly with Kade to the border station.','F3 couples to the marked trade lane.'];
 if(s.phase==='meet')return ['Rendezvous with the two research carriers.',surveyedBorder()?'Alder · Objective (N) → Go To (F2) · within 2.5 km · '+passageClock(s)+' s remaining':'Engage Go To on the transport leader.'];
 if(s.convoyOrders&&s.outside&&lead)return ['Return to Alder’s escort radius.',(dist(flight.pos,lead.pos)/1000).toFixed(1)+' km · limit '+(s.phase==='fight'?'1.5':'1.2')+' km · '+passageJoinOrder(lead,wing)];
 if(s.phase==='fight'&&lead){
  const marked=getE(objectiveId),victim=marked?.passageFoe&&passageOpponent(marked);
  const touch=globalThis.navigator?.maxTouchPoints>0;
  const order=victim?(touch?'Nav → Objective':'N')+' · '+marked.name+' closing on '+(victim===lead?'Alder':'Iona'):
   (touch?'Combat → Nearest hostile':'R selects a hostile');
  if(s.convoyOrders){
   const count=world.filter(e=>e.passageFoe&&!e.dead).length;
   const main=!count?'Hold position for Linden.':!s.mineGone&&wing?'Mine warning · Guard Alder.':
    (count===1?'1 raider left':count+' raiders left')+' · '+(victim?'Protect '+(victim===lead?'Alder':'Iona')+'.':'Defend the convoy.');
   const hint=flight.autoMode==='formation'&&target()?.passageFoe?'Break formation to engage.':
    s.cover?'Kade covering '+(s.cover==='lead'?'Alder.':'Iona.'):'Convoy roster → Call cover.';
   return [main,order+' · '+hint+' Stay within 1.5 km of Alder.'];
  }
  return ['Defend the carriers at the abandoned depot.','Alder '+Math.ceil(100*lead.health/lead.maxHealth)+'% · '+(wing?'Iona '+Math.ceil(100*wing.health/wing.maxHealth)+'%':'Second carrier lost')+' · '+order];
 }
 if(s.stationOrders&&s.approachCall)return [s.phase==='hold'?'Wait for the freight collars to clear.':'Close to 1.5 km of Pale Reach Station.',
  flight.berthQueued?'Berth queued · carriers land first.':'Request a berth · Objective (N) → Dock (F3)'];
 if(s.phase==='hold')return ['Hold outside the research station.','Wait for the freight collars to reopen.'];
 const following=flight.autoMode==='formation'&&(lead&&flight.auto===lead.id?'Alder':wing&&flight.auto===wing.id?'Iona':'');
 if(lead&&!following&&dist(flight.pos,lead.pos)>passageWaitRange(s))
  return ['Alder is waiting for you.', passageJoinOrder(lead,wing)+' · close to '+passageWaitRange(s)+' m'];
 if(s.convoyOrders&&s.mark===4)return ['Abandoned depot ahead.','Stay with Alder. Use the convoy roster to watch both carriers.'];
 if(s.convoyOrders&&s.mark===5&&!following)return ['Rejoin the carriers.',passageJoinOrder(lead,wing)+' · Escort to Pale Reach.'];
 const next=s.mark<6?(s.convoyOrders?convoyBuoys[s.mark]:passageMarks[s.mark][0]):'Research station approach';
 return ['Escort Alder through Sable Passage.',next+' · '+(following?'In formation with '+following:passageJoinOrder(lead,wing))+(p.passageScanned?' · Cargo scan filed':'')];
}
function passageCall(...keys){passageState().calls.push(...keys)}
function passagePhase(phase){const s=passageState();s.phase=phase;s.age=0;const target=passageTarget();objectiveId=target?.id;if(!focusId||!getE(focusId)||phase==='meet'||phase==='fight'||getE(focusId)?.dead)focusId=objectiveId;save()}
function passageActor(role,name,model,pos,hull,options={}){
 const s=passageState();if(s.lost.includes(role))return;
 const existing=passageShip(role);if(existing)return existing;
 const carrier=role==='lead'||role==='wing',foe=role.startsWith('raider');
 const e=foe?makeEnemy(pos,true,options.passSlot,{enemyName:name,model}):add('traffic',name,pos,{mission:true,scale:carrier?(role==='lead'?19:16):3,r:carrier?39:7});
 Object.assign(e,{passageRole:role,model,maxHealth:hull,health:hull,shield:carrier?120:45,passageFoe:foe,
  vesselClass:carrier?'Research transport':foe?'Passage raider':role.startsWith('station')?'Station patrol':role==='kade'?'Security escort':'Naval escort',
  faction:foe?'Liberty Rogues':carrier?'Universal Shipping':'Liberty Navy',yaw:1.4,...options,...s.poses[role]});
 // Saves written before the freighters were strengthened keep the same share
 // of their hull, so a retry from an old checkpoint gets the stronger ship.
 if(carrier&&s.poses[role]){
  const former=s.poses[role].hullRating??formerPassageHulls[role];
  if(former!==hull)e.health*=hull/former;
 }
 return e;
}
function buildPassage(){
 // The buoy has its own physical hull. Leave room beneath both carriers,
 // including Larch's 50 m drop from the formation leader.
 const s=passageState(),start=V.add(passageMark(0).pos,[0,102,0]),moon=laneRoutePort('California Minor');
 if(!surveyedBorder()||!['border','clearance'].includes(s.phase)){
  const axis=V.sub(passageMark(1).pos,start),yaw=surveyedBorder()?Math.atan2(axis[0],axis[2]):1.4;
  const lead=passageActor('lead','USV Alder · transport leader',33,start.slice(),passageHulls.lead,{yardTug:true,cargo:{Artifacts:14,'Optical Chips':12},yaw});
  const wing=surveyedBorder()?mountToWorld(passageWingSlots.wing,start,V.basis(yaw,0),1):V.add(start,[55,20,-90]);
  passageActor('wing',foundryLarchLoss()?'USV Larch · Iona · S42':'USV Larch · Iona',32,wing,passageHulls.wing,{cargo:{Artifacts:9,'Optical Chips':18},yaw:lead?.yaw??yaw});
 }
 const kade=passageActor('kade','Nami Kade · convoy escort',6,surveyedBorder()?copperSurveyPoint(2962,36910):V.add(moon.pos,[moon.r+110,40,0]),250,{gunIndex:4,gunLoadout:passageEscortBank(5),passSlot:2});
 if(kade&&s.kadeRide&&!kade.npcLane){
  const entry=gridRing(s.kadeRide.entry),exit=gridRing(s.kadeRide.exit);
  if(entry&&exit)kade.npcLane={...s.kadeRide,entry:entry.id,exit:exit.id};
 }
 if(s.convoyOrders){
  if(s.phase==='travel'&&s.mark>=5&&!s.approachCall)s.stationOrders=true;
  if(s.stationOrders){
   const origin=passagePoint(-10599,0,49370);
   for(const [i,offset] of [[0,[0,0,0]],[1,[-45,0,14]],[2,[45,0,14]]])
    passageActor('station'+i,'Pale Reach patrol '+['Lead','Two','Three'][i],5,V.add(origin,offset),200,{gunIndex:4,passSlot:i});
   buildStationGuard();
   restorePassageRadio(s);
  }
  if(s.phase==='fight')passageRaiderFixes.forEach(([x,z],i)=>passageActor('raider'+i,'Passage raider '+(i+1),i%2?27:28,copperSurveyPoint(x,z),i===0||i===5?90:65,{passSlot:i}));
  if(s.relief){
   const origin=copperSurveyPoint(-33916,59801);
   for(const [i,offset] of [[0,[0,0,0]],[1,[-45,0,14]],[2,[45,0,14]]])
    passageActor('linden'+i,'Linden '+['Lead','Two','Three'][i],5,V.add(origin,offset),200,{passSlot:i+3,gunIndex:4,gunLoadout:passageEscortBank(4)});
  }
 }else if(s.phase==='fight'){
  const center=passageMark(3).pos;
  for(let i=0;i<(s.wave===2?7:4);i++)passageActor('raider'+i,'Passage raider '+(i+1),i%2?27:28,V.add(center,[(i%2?1:-1)*(270+57*i),-40+33*i,i%2?-285:315]),65,{passSlot:i});
  if(s.relief)for(let i=0;i<2;i++)passageActor('linden'+i,'Linden '+(i?'Two':'Lead'),5,V.add(center,[-640,260+i*45,290+i*95]),200,{passSlot:i+3,gunIndex:4});
 }
 if(!s.convoyOrders&&s.mineSet&&!s.mineGone&&!world.some(e=>e.passageMine&&!e.dead))add('mine','Disguised proximity mine',V.add(passageMark(3).pos,[-118,8,15]),{mission:true,passageMine:true,life:1e6,owner:'npc',mineSpec:{speed:5,radius:53,damage:52},scale:3,r:5});
 return passageTarget();
}
function savePassage(){
 if(step()?.convoyStop&&p.mission.passage?.stationOrders&&!p.port&&flight.paleTrafficLoaded){
  const s=p.mission.passage,port=defenseStation();
  // Preserve elapsed motion, including a half-open or closing door.
  // worldClock starts afresh when a pilot continues in another document.
  const cycle=port.shutterCycle;
  if(cycle&&worldClock<=cycle.until+shutterTravelTime)
   s.labShutters={from:cycle.from,start:cycle.start-worldClock,until:cycle.until-worldClock};
  else delete s.labShutters;
  s.berthShips=world.filter(e=>e.paleArrivalRole&&!e.dead&&(e.routeDestination===port.id||e.npcPort?.port===port.id)).map(e=>{
   const {name,model,r,scale,faction,vesselClass,maxHealth,shield,gunIndex,yardTug,cargo,portDriveOut,paleArrivalRole,aggressed,retaliating}=e;
   return {name,model,r,scale,faction,vesselClass,maxHealth,shield,gunIndex,yardTug,cargo,portDriveOut,paleArrivalRole,aggressed,retaliating,...escortShipPose(e),berth:escortPortVisit(e)};
  });
  s.resumeDock=flight.auto===port.id&&flight.autoMode==='dock'||flight.portRequest?.port===port.id&&flight.portRequest.kind==='dock';
  if(s.resumeDock&&flight.portRequest?.port===port.id)s.berthTicket=flight.portRequest.ticket;
  else delete s.berthTicket;
 }
 if(!step()?.barrera||p.system!=='California'||!p.mission.passage)return;
 const s=passageState(),kade=passageShip('kade');
 // The restored slot belongs to the next attempt. There is no live
 // autopilot to sample while the flight recorder is open.
 if(s.depotLoss)return;
 // Entity ids are local to this flight. Preserve the chosen escort slot
 // and a separately selected carrier when saving an inspection in flight.
 delete s.formationRole;delete s.selectedRole;
 if(s.convoyOrders&&s.phase==='fight'){
  rememberDepotCall(s);
  const mark=target();
  if(mark?.passageFoe&&!mark.dead)s.selectedRole=mark.passageRole;
 }
 if(passageWatch()&&!flight.berthQueued&&!transit&&flight.autoMode==='formation'){
  const leader=getE(flight.auto),selected=target();
  if(convoySlot(leader)>=0&&!isHostile(leader)){
   s.formationRole=leader.passageRole;
   if(convoySlot(selected)>=0)s.selectedRole=selected.passageRole;
  }
 }
 if(s.stationOrders&&flight.berthQueued!==undefined){
  s.pendingBerth=flight.berthQueued;
  s.holdingStill=!!(flight.berthQueued&&s.phase==='hold'&&!flight.auto);
 }
 if(surveyedBorder()&&kade){const lane=kade.npcLane;
  if(lane)s.kadeRide={...lane,entry:gridKey(getE(lane.entry)),exit:gridKey(getE(lane.exit))};else delete s.kadeRide;
 }
 for(const e of world)if(e.passageRole&&!e.dead){
  const {yaw,pitch,health,shield,aggressed,retaliating}=e;
  s.poses[e.passageRole]={...storyCombatCondition(e),pos:e.pos.slice(),vel:e.vel.slice(),yaw,pitch,health,shield,aggressed,retaliating};
  if(passageFreight(e))s.poses[e.passageRole].hullRating=e.maxHealth;
 }
}
function restorePaleTraffic(s){
 if(flight.paleTrafficLoaded||p.port||!s.berthShips)return;
 const port=defenseStation();
 // Tickets are local to a flight. Insert Rook in the original gap when
 // issuing the convoy fresh numbers. Older saves have no reserved place.
 let pending=s.resumeDock&&Number.isFinite(s.berthTicket);
 for(const {name,berth,...pose} of s.berthShips.slice().sort((a,b)=>(a.berth?.ticket||0)-(b.berth?.ticket||0))){
  const e=add('traffic',name,pose.pos,{...pose,routeDestination:port.id});
  if(berth){
   if(pending&&berth.ticket>s.berthTicket){s.berthTicket=++portQueueTicket;pending=false}
   e.npcPort={...berth,port:port.id,ticket:++portQueueTicket};
   if(['lead','wing','kade'].includes(e.paleArrivalRole))e.npcPort.committed=true;
   if(!s.labShutters&&(berth.phase==='approach'||berth.phase==='launch')){
    // Legacy saves only recorded the craft. A ship in the throat must
    // not have to fly through doors that just started to open again.
    reserveShutters(port,Math.max(0,berth.duration-berth.age));
    port.shutterCycle.start-=Math.min(shutterTravelTime,berth.age);
   }
  }
 }
 if(pending)s.berthTicket=++portQueueTicket;
 if(s.labShutters){
  const {from,start,until}=s.labShutters;
  port.shutterCycle={from,start:worldClock+start,until:worldClock+until};
 }
 flight.paleTrafficLoaded=true;
}
function reservePaleBerth(port,ticket=++portQueueTicket){
 // Keep flying to the collar. A dock request stops the pilot in place.
 flight.portRequest={port:port.id,kind:'inbound',ticket};
}
function passageCoverAvailable(e){
 const s=p.mission?.passage;
 return s?.convoyOrders&&s.phase==='fight'&&['lead','wing'].includes(e?.passageRole)&&
  convoySlot(e)>=0&&sensorVisible(e)&&!transit&&!warp&&!flight.sequence;
}
function reportedAttacker(bridge){
 return passageCoverAvailable(bridge)?passageThreat(bridge,true):null;
}
function requestPassageCover(){
 const e=target();
 if(mode!=='flight'||flight.consolePage!=='Returns'||flight.sensorBand!=='Convoy'||!passageCoverAvailable(e))return;
 const s=passageState();
 if(s.cover===e.passageRole){delete s.cover;notify('Convoy · back to split cover')}
 else{
  s.cover=e.passageRole;
  notify('Kade · covering '+(s.cover==='lead'?'Alder':'Iona'));
 }
 save();
}
// Kade takes the second bridge. Linden's lead and second cover Alder,
// while Three screens Rook. On a call Three joins the requested bridge,
// leaving one escort with the other carrier. Follow a run through its turn.
function passageScreen(e,s){
 const duty={kade:s.cover||'wing',linden0:s.cover||'lead',linden1:s.cover==='lead'?'wing':'lead',linden2:s.cover};
 const wing=passageShip('wing');
 const role=duty[e.passageRole],bridge=role==='wing'&&!wing?'lead':role;
 const reserve=e.passageRole==='linden2'&&s.cover;
 const first=reserve&&passageShip('kade')?.screenTarget,second=reserve&&passageShip('linden0')?.screenTarget;
 let best=null,rank=Infinity;
 for(const q of world){
  if(!q.passageFoe||q.dead)continue;
  const range=dist(e.pos,q.pos);
  // The reserve watches the carrier's blind side. Prefer an uncovered
  // run to a third pursuit of the same raider on its way out.
  const taken=q.id===first||q.id===second;
  const offDuty=bridge&&passageVictimRole(q,wing)!==bridge;
  const score=range+(passageHeld(q)?20000:0)+(offDuty?1100:0)+(taken?420:0)-(!offDuty&&q.id===e.screenTarget?270:0);
  if(score<rank){best=q;rank=score}
 }
 e.screenTarget=best?.id;
 return best;
}
function passageHeld(e){
 const s=p.mission?.passage;
 return !!e.passageFoe&&!!s?.convoyOrders&&s.phase==='fight'&&!s.reserveIn&&e.passSlot>=passageReserveSlot&&
  dist(e.pos,(passageShip('lead')||flight).pos)>2500;
}
// The rest come in when most of the first group is down, when Rook flies up to
// them or hits one, or after a fixed wait.
function updatePassageReserve(s){
 if(s.reserveIn)return;
 const raiders=world.filter(e=>e.passageFoe&&!e.dead),held=raiders.filter(passageHeld);
 if(held.length&&s.age<passageReserveDelay&&raiders.length-held.length>2&&!held.some(e=>e.health<e.maxHealth||dist(e.pos,flight.pos)<1500))return;
 s.reserveIn=true;
 if(held.length)notify(held.length+' more raiders closing on the convoy',4500);
 save();
}
function passageVictimRole(e,wing){
 if(e.passSlot===0||e.passSlot===2||e.passSlot===5)return null;
 return wing&&(e.passSlot===3||e.passSlot===4)?'wing':'lead';
}
function passageOpponent(e){
 const s=passageState();if(s.phase!=='fight')return null;
 if(e.passageFoe){
  if(s.convoyOrders){
   const role=passageVictimRole(e,passageShip('wing'));
   return role&&passageShip(role);
  }
  if(e.passSlot%3===2)return null;
  return passageShip(e.passSlot%3?'wing':'lead')||passageShip('lead');
 }
 if(e.passageRole==='kade'||e.passageRole.startsWith('linden')){
  if(s.convoyOrders)return passageScreen(e,s);
  return world.filter(q=>q.passageFoe&&!q.dead).sort((a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos))[0];
 }
 return null;
}
function passageWaitRange(s){return s.convoyOrders&&s.mark===1?800:980}
function movePassageShip(e,dt){
 const s=passageState(),lead=passageShip('lead');
 if(passageHeld(e)){e.vel=[0,0,0];return true}
 if(e.passageFoe||s.phase==='fight'&&passageOpponent(e))return false;
 if(e.passageRole==='kade'&&['border','clearance','meet'].includes(s.phase)){
  if(updateNpcLane(e,dt))return true;
  if(transit?.lane&&!e.routeLaneUsed?.includes(transit.e.id)&&dist(e.pos,transit.to||transit.e.pos)>370){
   if(dist(e.pos,transit.e.pos)<370)startNpcLane(e,transit.e);
   else steerPatrol(e,transit.e.pos,300,dt);
  }else followWingSlot(e,dt,[45,14,-58]);return true;
 }
 if(!lead)return true;
 if(s.stationOrders&&e.passageRole.startsWith('station')){
  const front=passageShip('station0'),kade=passageShip('kade');
  if(!s.approachCall||!front||!kade){e.vel=[0,0,0];return true}
  if(e===front){
   const axis=V.unit(V.sub(e.pos,kade.pos));steerPatrol(e,V.add(kade.pos,V.mul(axis,200)),220,dt);
  }else steerPatrol(e,mountToWorld([e.passSlot===1?-45:45,0,14],front.pos,V.basis(front.yaw,front.pitch),1),240,dt);
  return true;
 }
 if(s.stationOrders&&s.phase==='hold'&&e.passageRole==='kade'){
  const berth=berthFrame(laneRoutePort('Willard Research Station'));
  steerPatrol(e,mountToWorld([-85,65,265],berth.mouth,berth.basis,1),160,dt);return true;
 }
 if(s.convoyOrders&&e!==lead&&passageWingSlots[e.passageRole]){
  // Drop one cargo deck below the turn before Alder takes the rail.
  // Larch translates on her jets without pitching the bow at the floor.
  const stack=s.stationOrders&&s.phase==='hold'&&e.passageRole==='wing';
  const offset=stack?V.mix(passageWingSlots.wing,[60,-84,0],smoothStep(clamp((s.age+dt)/4,0,1))):passageWingSlots[e.passageRole];
  const slot=mountToWorld(offset,lead.pos,V.basis(lead.yaw,lead.pitch,lead.roll),1);
  if(stack&&dt>0&&dist(slot,e.pos)<=dt*25){
   e.vel=V.mul(V.sub(slot,e.pos),1/dt);e.pos=slot;
   e.yaw+=normAngle(lead.yaw-e.yaw)*Math.min(1,dt*2);
   e.pitch+=(lead.pitch-e.pitch)*Math.min(1,dt*2);
   return true;
  }
  steerPatrol(e,slot,330,dt);return true;
 }
 if(e===lead){
  if(s.convoyOrders&&s.phase==='fight'&&s.mineGone&&s.age-s.mineAt<8){
   if(s.driveImpact?.from)driveClearOfDepot(e,s,s.age-s.mineAt+dt);
   else steerPatrol(e,passageMark(5).pos,65,dt); // Earlier saves lack the launch pose.
   return true;
  }
  if(s.phase!=='travel'||!(s.stationOrders&&s.approachCall)&&dist(flight.pos,lead.pos)>passageWaitRange(s)){e.vel=[0,0,0];return true}
  if(s.stationOrders&&s.mark===6){
   const point=s.innerFix?passagePoint(-10057,-31,49024):passagePoint(-11906,0,49992);
   if(dist(e.pos,point)>500)steerPatrol(e,point,s.innerFix?80:300,dt);
   else if(!s.innerFix){s.innerFix=true;save()}else e.vel=[0,0,0];
   return true;
  }
  const station=laneRoutePort('Willard Research Station'),finish=V.add(station.pos,V.mul(V.unit(V.sub(passageMark(5).pos,station.pos)),station.r+185));
  const dest=s.convoyOrders&&s.mark===4?passagePoint(-34010,-200,62219):passageMark(s.mark)?.pos||finish;
  if(steerPatrol(e,dest,surveyedBorder()?300:78,dt))s.arrived=true;
 }else{
  const offset=e.passageRole==='wing'?[55,20,-90]:e.passageRole==='kade'?[36,35,100]:[-110,60,-100];
  steerPatrol(e,V.add(lead.pos,offset),surveyedBorder()?330:e.passageRole==='wing'?98:175,dt);
 }
 return true;
}
// Keep a minute of bridge telemetry. A save in mid-fight carries the tape
// but the clean checkpoint predates it. Never retain transient entity IDs.
const depotEquipment=['projectorIntegrity','gunStock','gunOwned','gunWear','mounts','turretMounts','gun',
 'weaponStandby','launcherOwned','launcherWear','secondary','ammo','thrusterLocker','shieldCases'];
function recordDepotEquipment(){
 return JSON.parse(JSON.stringify(Object.fromEntries(depotEquipment.map(key=>[key,p[key]]))));
}
function sampleDepot(s,loss,casualty){
 const at=Math.floor(s.age),frames=s.depotTape??=[];
 // A pilot saved on the buoy before equipment snapshots were introduced.
 if(!s.restartKit&&at===0)s.restartKit=recordDepotEquipment();
 if(frames.at(-1)?.at===at){
  if(!loss)return;
  frames.pop();
 }
 // hurt marks the victim dead before notifying the mission. Keep the
 // bridge's last position so the closing runs don't vanish at impact.
 const lead=loss==='lead'?casualty:passageShip('lead'),wing=passageShip('wing'),kade=passageShip('kade');
 const hull=(e,role)=>role===loss||!e?0:convoyHull(e);
 const frame={at,lead:hull(lead,'lead'),wing:hull(wing,'wing'),kade:hull(kade,'kade'),
  pilot:loss==='pilot'?0:Math.ceil(100*p.hull/maxHull()),gap:lead?Math.round(dist(flight.pos,lead.pos)):null,
  cover:s.cover,leadRuns:0,wingRuns:0,relief:!!s.relief};
 for(const foe of world){
  if(!foe.passageFoe||foe.dead)continue;
  const role=passageVictimRole(foe,wing);
  const bridge=role==='lead'?lead:role==='wing'?wing:null;
  if(!bridge||dist(bridge.pos,foe.pos)>650)continue;
  if(bridge===lead)frame.leadRuns++;else if(bridge===wing)frame.wingRuns++;
 }
 frames.push(frame);
 while(frames[0].at<at-60)frames.shift();
}
function depotFailure(role,casualty){
 const s=p.mission?.passage;
 if(!s?.convoyOrders||s.phase!=='fight'||!s.checkpoint||!s.restartPose||!passageWatch())return false;
 if(s.depotLoss)return true;
 sampleDepot(s,role,casualty);
 const frames=s.depotTape,stores=s.restartStores||{};
 const spent=key=>Math.max(0,(stores[key]??p[key]??0)-(p[key]??0));
 const loss={role,frames,bats:spent('bats'),bots:spent('bots'),missiles:spent('missiles')};
 p.mission.passage={...JSON.parse(s.checkpoint),checkpoint:s.checkpoint,depotLoss:loss};
 if(s.restartKit){
  p.mission.passage.restartKit=s.restartKit;
  const kit=JSON.parse(JSON.stringify(s.restartKit));
  for(const key of depotEquipment)if(key in kit)p[key]=kit[key];else delete p[key];
 }
 Object.assign(p,stores);
 const {pos,yaw,pitch}=s.restartPose;
 Object.assign(flight,{pos:pos.slice(),yaw,pitch,roll:0,vel:[0,0,0],speed:0,throttle:0,auto:null,autoMode:null,
  cruise:false,charge:0,energy:100,engineKill:false,direction:V.basis(yaw,pitch),cam:null});
 radio=null;AudioDeck.stopVoice();releaseInputs();
 // Drop projectiles from the failed attempt before reissuing contact IDs.
 bolts=[];beamShots=[];flash=shake=0;
 buildStage(false,true);
 save();mode='dead';deathPage();return true;
}
function retryDepot(cover){
 const s=p.mission?.passage;
 if(mode!=='dead'||!s?.depotLoss||!passageWatch())return;
 if(cover&&(!['lead','wing'].includes(cover)||!passageShip(cover)))return;
 delete s.depotLoss;
 if(cover)s.cover=cover;else delete s.cover;
 enterFlight();resumeCopperRide();save();
 if(cover)notify('Kade · covering '+(cover==='lead'?'Alder':'Iona'));
}
function passageLoss(e,credit){
 if(!e.passageRole||!step()?.barrera)return false;
 const s=passageState(),role=e.passageRole;
 if(role==='lead'||role==='kade'){
  if(depotFailure(role,e))return true;
  const ids=new Set(world.filter(q=>q.passageRole).map(q=>q.id));
  bolts=bolts.filter(b=>!ids.has(b.source)&&!ids.has(b.victim));world=world.filter(q=>!q.passageRole&&!q.passageMine);
  const checkpoint=s.checkpoint;
  if(!checkpoint&&surveyedBorder()){
   resetPassageDeparture();log(role==='lead'?'The lead transport was lost before the passage entrance.':'The escort lost Kade before the passage entrance.');
   notify('Escort lost · retry from the Copper Reach launch pad',5500);save();return true;
  }
  if(s.convoyOrders&&s.restartPose){
   if(s.restartStores)Object.assign(p,s.restartStores);
   Object.assign(flight,{pos:s.restartPose.pos.slice(),yaw:s.restartPose.yaw,pitch:s.restartPose.pitch,roll:0,vel:[0,0,0],speed:0,throttle:0,auto:null,autoMode:null,cruise:false,charge:0});
   flight.direction=V.basis(flight.yaw,flight.pitch);flight.cam=null;flight.energy=100;
  }
  if(s.stationOrders)delete p.mission.defense;
  delete p.mission.passage;if(checkpoint){Object.assign(passageState(),JSON.parse(checkpoint));passageState().checkpoint=checkpoint}
  buildStage(false);save();notify((role==='lead'?'Transport leader':'Kade’s escort')+' lost · checkpoint restored.',4500);return true;
 }
 if(role==='wing')dropStorySalvage(e,'passage',role,false);
 s.lost.push(role);delete s.poses[role];
 if(role==='wing'){
  if(flight.autoMode==='formation'&&flight.auto===e.id){
   if(flight.berthQueued&&s.stationOrders&&s.approachCall)followPassageBerth(defenseStation());
   else manualFlight(false);
  }
  if(s.cover==='wing')delete s.cover;
  s.calls=s.calls.filter(key=>key!=='wingCritical'&&barreraRadio[key][0]!=='Iona');
  if(s.convoyOrders&&s.phase==='fight'&&!s.mineGone)s.mineArmed=true;
  passageCall('loss');
 }
 if(e.passageFoe){
  dropStorySalvage(e,'passage',role);
  if(credit&&!(p.mission.passageBounties||=[]).includes(role)){p.mission.passageBounties.push(role);p.kills++;p.credits+=85}
 }
 if(e.id===objectiveId)objectiveId=passageTarget()?.id;
 if(e.id===focusId)focusId=objectiveId;
 save();return true;
}
function queuePassageBerth(port){
 if(!step()?.barrera||port.name!=='Willard Research Station')return false;
 const s=passageState();
 if(surveyedBorder()&&s.phase!=='hold'){
  if(s.stationOrders&&s.approachCall){
   const course=followPassageBerth(port);
   save();notify('Berth request queued · '+course);
  }else notify('Research berth reserved · complete the escort assignment');
  return true;
 }
 if(s.phase!=='hold')return false;
 flight.berthQueued=true;flight.auto=null;flight.autoMode=null;flight.cruise=false;flight.charge=0;flight.throttle=0;
 if(s.stationOrders)save();
 notify('Berth request queued · carriers have first clearance');return true;
}
function recordPassageCheckpoint(s){
 if(s.phase==='fight')s.restartKit=recordDepotEquipment();
 savePassage();s.restartPose={pos:flight.pos.slice(),yaw:flight.yaw,pitch:flight.pitch};
 s.restartStores=Object.fromEntries(['hull','shield','missiles','mines','cm','bots','bats'].map(key=>[key,p[key]]));
 const {checkpoint,...snapshot}=s;s.checkpoint=JSON.stringify(snapshot);save();
}
function passageDriveContact(lead,basis){
 return mountToWorld(Models.ship(33).driveCover,lead.pos,basis,lead.scale);
}
// The intact engine comes up after isolation. Integrate the speed curve
// analytically so a slow device and a mid-turn Continue get the same 520 m.
function driveClearOfDepot(lead,s,elapsed){
 const {from,yaw,pitch}=s.driveImpact;
 const path=V.sub(passageMark(5).pos,from),axis=V.unit(path);
 const ramp=1.6,run=7.6,coast=run-ramp;
 const t=clamp(elapsed-.4,0,run),rate=Math.min(V.len(path),520)/coast;
 const edge=Math.min(t,run-t,ramp),u=edge/ramp;
 const rise=ramp*u*u*u*(1-u*.5); // integral of smoothStep
 const area=t<ramp?rise:t>coast?coast-rise:t-ramp*.5;
 lead.pos=V.add(from,V.mul(axis,rate*area));
 lead.vel=V.mul(axis,rate*smoothStep(u));
 const bank=smoothStep(Math.min(1,t/2.6));
 lead.yaw=yaw+normAngle(Math.atan2(axis[0],axis[2])-yaw)*bank;
 lead.pitch=pitch+(Math.asin(clamp(axis[1],-1,1))-pitch)*bank;
}
function strikePassageDrive(s,lead){
 const basis=V.basis(lead.yaw,lead.pitch,lead.roll),at=passageDriveContact(lead,basis);
 // Keep the original 134.49 point hit on the freighter even though the
 // strike moves from its internal fuel tank to the outside of the nacelle.
 const mine=add('mine','Charge on Alder’s port drive',at,{owner:'npc',contactBody:lead,
  mineSpec:{radius:58,damage:172,contactFraction:.782},scale:2.5,r:4});
 s.mineGone=true;s.mineAt=s.age;
 s.driveImpact={at,basis,velocity:lead.vel.slice(),from:lead.pos.slice(),yaw:lead.yaw,pitch:lead.pitch};
 effect3D('detonation',at,11);
 detonateMine(mine);
}
function updatePassageConvoy(s,lead){
 const lab=laneRoutePort('Willard Research Station'),wing=passageShip('wing');
 if(s.entrance&&!s.approachCall){
  const gap=dist(flight.pos,lead.pos),limit=s.phase==='fight'?1500:1200;
  if(gap>limit&&!s.outside){s.outside=true;passageCall('distance');save()}
  else if(s.outside&&gap<limit-100){s.outside=false;s.calls=s.calls.filter(key=>key!=='distance');save()}
 }
 if(s.phase==='fight'){
  sampleDepot(s);
  updatePassageReserve(s);
  // Update the marker, leaving the pilot's current selection alone.
  if((s.nextReport??0)<=s.age){
   objectiveId=passageThreat(lead).id;
   s.nextReport=s.age+1;
  }
  if(!s.mineGone&&(s.mineArmed||s.mineReported&&!s.delay)){
   strikePassageDrive(s,lead);
   if(p.mission?.passage!==s)return;passageCall('snag','stations','attack');save();
  }
  for(const [key,vessel,fraction] of [['critical',lead,.30],['damage',lead,.80],['wingCritical',wing,.30]]){
   if(vessel&&vessel.health<=vessel.maxHealth*fraction&&!s[key]){
    s[key]=true;
    if(key==='critical'){
     s.ventAt=s.age;
     s.calls=s.calls.filter(call=>call!=='damage');
    }
    if(key!=='damage'||!s.critical)passageCall(key);
   }
  }
  if(!s.relief&&s.requestSent){
   s.relief=true;buildPassage();passageCall('relief');save();
  }
  if(s.relief&&s.mineGone&&!world.some(e=>e.passageFoe&&!e.dead)){
   delete s.cover;delete s.depotTape;delete s.restartKit;delete s.depotAir;
   // Lift the combat warning before updating the order at the fourth buoy.
   // Alder now waits at the shorter travel radius.
   if(s.entrance)s.outside=dist(flight.pos,lead.pos)>1200;
   if(!s.outside)s.calls=s.calls.filter(key=>key!=='distance');
   s.calls=s.calls.filter(key=>key!=='critical'&&key!=='wingCritical');
   s.mark=5;s.arrived=false;passageCall('clear');passagePhase('travel');buildPassage();save();
  }
  return;
 }
 const mark=passageMark(s.mark);
 if(s.mark===1){
  if(!s.entrance&&dist(flight.pos,mark.pos)<=700){s.entrance=true;passageCall('entrance','ice');recordPassageCheckpoint(s)}
  if(!s.entrance||!s.arrived)return;
 }else if(s.mark===2||s.mark===3){
  const first=s.mark===2,key=first?'firstBuoy':'secondBuoy';
  if(!s[key]&&dist(lead.pos,mark.pos)<=(first?600:300)){
   s[key]=true;passageCall(first?'first':'second');if(first&&wing)passageCall('paper');save();
  }
  if(!s.arrived)return;
 }else if(s.mark===4){
  if(dist(lead.pos,passagePoint(-33317,-150,61122))>1900)return;
  s.arrived=false;s.phase='fight';s.age=0;if(wing)passageCall('contact');else s.mineArmed=true;
  buildPassage();passagePhase('fight');recordPassageCheckpoint(s);return;
 }else if(s.mark===5){
  if(!s.fourthBuoy&&dist(lead.pos,mark.pos)<=1000){s.fourthBuoy=true;passageCall('fourth');save()}
  if(!s.arrived)return;
 }else{
  const d=dist(lead.pos,lab.pos);
  if(d<=8000&&!s.thanked){s.thanked=true;if(passageShip('linden0'))passageCall('thanks','receive');save()}
  if(s.stationOrders){
   if(d<=3500&&!s.approachCall){
    s.approachCall=true;s.outside=false;s.calls=s.calls.filter(key=>key!=='distance');objectiveId=lab.id;
    passageCall('landfall','challenge','identify','hold');save();
   }
   if(s.approachCall&&!s.calls.length&&!s.delay&&dist(flight.pos,lab.pos)<=1500){
    passageCall('farewell','open');passagePhase('hold');
   }
   return;
  }
  if(d<=3500&&!s.approachCall){s.approachCall=true;passageCall('exit');save()}
  if(s.arrived&&dist(flight.pos,lab.pos)<=1500){s.arrived=false;passageCall('hold');passagePhase('hold')}
  return;
 }
 s.mark++;s.arrived=false;save();
}
function resetPassageDeparture(){
 delete p.mission.passage;delete p.mission.copperRide;delete p.mission.copperCourse;p.port='California Minor';p.loc=null;transit=null;
 spawnLocal();stationPage('concourse');
}
function missedPassageSlot(meeting){
 resetPassageDeparture();
 log(meeting?'Missed the carrier rendezvous. The escort returned to Copper Reach.':'Border clearance expired. Kade filed for another departure.');
 say(barreraRadio[meeting?'missed':'expired'][1],'Kade',3);notify('Escort slot expired · retry from the Copper Reach launch pad',5500);save();
}
function passageReminders(s,meeting){
 if(s.age>=passageClearanceSeconds){missedPassageSlot(meeting);return}
 if(s.age>=30&&!s.reminded){s.reminded=true;passageCall(meeting?'find':'remind')}
 if(s.age>=60*(1+(s.hurryCount||0))){s.hurryCount=(s.hurryCount||0)+1;passageCall(meeting?'waiting':'hurry')}
}
function restorePassageRadio(s){
 if(s.stationAir&&radio?.line!==barreraRadio[s.stationAir][1]){
  s.calls.unshift(s.stationAir);delete s.stationAir;s.delay=0;
 }
}
// A save in the interval between Iona's mine sighting and the impact
// must keep both the warning and the original impact clock. Never enqueue
// the line again: replaying contact/attack also reissues gameplay events.
function rememberDepotCall(s){
 const air=s.depotAir;
 if(!air)return;
 if(radio?.depot!==air.key||!radio.time||!s.delay){delete s.depotAir;return}
 air.remaining=Math.min(s.delay,radio.time);
 const time=AudioDeck.recordedTime?.(air.voice);
 if(Number.isFinite(time))air.time=time;
 else if(air.time!=null&&!AudioDeck.isSpeaking())delete s.depotAir;
}
function resumeDepotCall(s){
 const air=s.depotAir;
 if(!air||!s.delay||!air.remaining||radio?.time>0||!Object.hasOwn(barreraRadio,air.key))return;
 const [speaker,line]=barreraRadio[air.key];
 if(air.voice!==VoiceBank.key(line,speaker))return;
 say(line,speaker,1,air);
 radio.depot=air.key;
 radio.time=Math.min(radio.time,s.delay,air.remaining);
}
function updatePassageRadio(s,dt){
 s.delay=Math.max(0,s.delay-dt);
 // A recorded warning can finish before its caption. Sample playback even
 // without a save so Continue in that gap won't restart the whole clip.
 if(s.depotAir)rememberDepotCall(s);
 // A quick scan while the captains are talking can beat Kade's prompt.
 // Drop only the queued instruction, never a line already in progress.
 if(s.calls[0]==='entry'&&p.passageScanned)s.calls.shift();
 // Keep the mine report and distress signal in order. Once help is on
 // the way, a failing bridge gets the next quiet gap. Allow a minimum
 // reading interval on muted flights and finish any recorded speech.
 if(s.convoyOrders&&s.phase==='fight'&&s.requestSent&&s.calls.length){
  const urgent=s.calls.findIndex(key=>key==='critical'||key==='wingCritical');
  if(urgent>=0){
   if(AudioDeck.isSpeaking())return;
   if(s.delay>5||radio?.time>5)return;
   if(urgent)s.calls.unshift(s.calls.splice(urgent,1)[0]);
   s.delay=0;
  }
 }
 if(s.stationAir&&!s.delay){
  if(AudioDeck.isSpeaking()&&radio?.line===barreraRadio[s.stationAir][1])s.delay=.12;
  else delete s.stationAir;
 }
 if(s.calls.length&&!s.delay&&(!(radio?.time>0)||(radio?.priority||0)<=1)){const key=s.calls.shift(),[speaker,line]=barreraRadio[key];say(line,speaker,1);
  if(s.convoyOrders&&s.phase==='fight'){
   if(key==='contact')s.mineReported=true;
   if(key==='attack')s.requestSent=true;
   radio.depot=key;
   s.depotAir={key,voice:VoiceBank.key(line,speaker)};
  }
  if(s.stationOrders&&stationCallSeconds[key]){s.stationAir=key;s.delay=stationCallSeconds[key]+.35;radio.time=s.delay}
  else s.delay=Math.max(8.5,line.length*.066+2)}
 if(s.landingRadio&&!s.calls.length&&!s.delay)delete s.landingRadio;
}
function updatePassage(dt){
 const s=passageState(),lead=passageShip('lead');
 if(s.depotLoss)return;
 // A direct hit can close a slot while Rook is already flying in it.
 // Retain a berth request, but never silently change ordinary formation.
 if(flight.autoMode==='formation'&&!transit){
  const refusal=passageRefusal(getE(flight.auto));
  if(refusal){
   if(flight.berthQueued&&s.stationOrders&&s.approachCall)
    notify('Berth request queued · '+followPassageBerth(defenseStation()));
   else{manualFlight(false);notify(refusal,5000)}
   save();
  }
 }
 s.age+=dt;updatePassageRadio(s,dt);
 if(surveyedBorder()&&s.phase==='border'){
  if(s.boarded&&!transit){objectiveId=passageTarget().id}
  if(!s.boarded)passageReminders(s,false);
  return;
 }
 if(s.phase==='clearance'){
  if(!s.calls.length&&!s.delay){s.phase='meet';delete s.reminded;delete s.hurryCount;buildPassage();passagePhase('meet')}
  return;
 }
 if(!lead)return;
 const separation=dist(flight.pos,lead.pos),close=separation<740;
 if(surveyedBorder()&&s.phase==='meet'&&separation>=2500){passageReminders(s,true);return}
 if(!s.convoyOrders&&s.mineSet&&!s.mineGone&&!world.some(e=>e.passageMine&&!e.dead))s.mineGone=true;
 if(s.phase==='border'){
  const border=laneRoutePort('San Diego Border Station');
  if(dist(flight.pos,border.pos)<1050&&!transit){passageCall('border');passagePhase('meet')}
  else objectiveId=passageTarget().id;
 }else if(s.phase==='meet'&&(surveyedBorder()||close)){
  if(surveyedBorder())s.convoyOrders=true;
  passageCall('meet');
  if(p.wardReply==='crew')passageCall('watch');
  if(passageShip('wing'))passageCall(p.wardReply==='iona'?'bulbs':'wing');
  passageCall('entry');passagePhase('travel');
 }else if(s.convoyOrders&&['travel','fight'].includes(s.phase)){
  updatePassageConvoy(s,lead);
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
 }else if(s.phase==='hold'&&!s.calls.length&&!s.delay&&(s.stationOrders||s.age>=12&&close)){
  if(!s.clearance){
   s.clearance=true;
   if(s.stationOrders){s.landingRadio=true;passageCall(p.hull<.99*maxHull()?'repair':'outfit')}
   else passageCall('open');
   passageCall(passageShip('wing')?'both':'solo');
   if(!s.stationOrders){save();return}
  }
  const port=laneRoutePort('Willard Research Station');p.passageArrival=passageShip('wing')?'both':'leader';
  const queued=flight.berthQueued,kadeAtBerth=passageShip('kade');
  for(const e of world.filter(q=>q.passageRole&&!q.dead)){
   const carrier=passageFreight(e);if(e===lead&&s.convoyOrders&&s.mineGone)e.portDriveOut=true;
   if(s.stationOrders)e.paleArrivalRole=e.passageRole;
   delete e.passageRole;e.mission=false;e.routeDestination=port.id;
   // The convoy is under station orders. A bridge that refused Rook
   // must finish its delivery instead of leaving the queue to retaliate.
   if(s.stationOrders&&(carrier||e===kadeAtBerth))queueNpcBerth(e,port,true);
   else if(carrier)startNpcPortVisit(e,port);
  }
  log(p.passageArrival==='both'?'Sable Passage · Alder and Iona delivered both shipments.':'Sable Passage · Alder delivered the lead shipment. Iona’s carrier was lost.');
  flight.paleTrafficLoaded=!!s.stationOrders;flight.berthQueued=false;progressStage();
  // A request made on the station channel belongs behind the arriving
  // convoy, before the patrols that return while Rook flies the approach.
  if(queued){
   maneuver('dock',port);
   if(s.stationOrders&&flight.auto===port.id&&flight.autoMode==='dock'&&!flight.portRequest)reservePaleBerth(port);
  }
  if(s.landingRadio){updatePassageRadio(s,0);save()}
 }
}

const passageDeskLines={
 both:['Iona','They gave me a desk copy of the receipt. See where my thumb went through the paper? My first command and I spent half of it gripping a pencil.'],
 leader:['Alder','The board says cargo short, nine units. Her sister is going to call here. Somebody ought to tell her before she reads it off a freight board.'],
 read:['Elias Rook','I took a scan. Those cases held artifacts. I can give you the original reading, with my name and the time on it.'],
 listen:['Elias Rook','There’s room on the back of my flight record. Tell me what happened in your own words. I’ll keep a copy for you.'],
 proof:['Iona','Good. The clerk wanted me to sign for optical chips and nothing else. I’ll keep that reading with my license.'],
 account:['Iona','When that mine came up, Alder called me captain. First time in eleven years at that yard she’s ever called me that. Put that in.'],
 proofLoss:['Alder','Give the reading to her sister. She’d like something in Iona’s hand. That signature at the bottom is hers.'],
 accountLoss:['Alder','I hired her to count washers. She could tell by the sound when a crate was one short. Nobody left in my yard can do it. Write that down.'],
 filed:['Kade','I got your scan and the signed receipt. Somebody changed the freight listing after those ships left port. Now we can show when.'],
 kept:['Kade','I heard the bridge recording. I’ve sent the crew a copy on the yard frequency. You did right by them.']
};
function sunwardConcourse(){
 if(p.system!=='California')return;
 if(p.port==='California Minor')return 'Warm air pours out of the seed vaults. The night shift has left a row of muddy boots under the canteen windows.';
 if(p.port!=='Willard Research Station')return;
 if(atPaleWatch())return p.researchRescue==='casualties'?
  'They’ve cleared a lane for the rescue cutters. Each time the inner door opens, the people along the rail stand up.':
  'A lab technician is handing out dry socks from a sample box. On the wall behind her, somebody has chalked up the names of the ships that answered.';
 if(passageDeskAvailable()){
  if(p.passageArrival==='leader')return 'The dispatch clerk puts a strip of black tape across the second freight slot. Alder is waiting by the desk.';
  return 'A work crew has the casing off Alder’s port drive. Across the bay, Iona is counting the cases as they come off her ship.';
 }
 return 'The freight collars look straight down Sable Passage. Ice rattles off the shutters each time a tender comes in.';
}
function passageDeskAvailable(){return p.passageArrival&&p.port==='Willard Research Station'&&p.chapter===2}
function passageDeskKey(){
 const both=p.passageArrival==='both';
 if(p.passageReply)return p.passageReply;
 if(!p.passageStatement)return p.passageArrival;
 return p.passageStatement==='read'?(both?'proof':'proofLoss'):(both?'account':'accountLoss');
}
// Older saves have only the bridge's refusal. Crossfire also leaves a
// damage record even when the captain still accepts Rook in formation.
function passageDamageCrew(){
 const poses=p.mission?.passage?.poses;
 const hit=ship=>ship?.aggressed||ship?.damageContributors?.some(([id,amount])=>id==='player'&&amount>0);
 const alder=hit(poses?.lead),iona=p.passageArrival==='both'&&hit(poses?.wing);
 return alder&&iona?'both':alder?'lead':iona?'wing':null;
}
function passageDamageSlip(){
 if(!p.passageStatement)return '';
 const record=p.passageDamage,crew=record?.crew||passageDamageCrew();
 if(!crew)return '';
 const name=crew==='both'?'Alder and Iona':crew==='lead'?'Alder':'Iona';
 const reply=record?.copy==='office'?
  'The clerk rolls my carbon into the register. He underlines “escort” twice and gives me the yellow sheet.':
  crew==='both'?'Alder folds her letter into quarters. Iona reads hers twice and asks me for a second envelope.':
  crew==='wing'?'Iona reads my letter. She borrows my pen and writes “Received” across the flap.':
  'Alder puts my letter in her top pocket. The flap sticks out. She buttons the pocket over it.';
 return '<aside id="freight-damage" class="timing-strip"><b>Damage slip · '+name+'</b><p>'+
  (record?reply:'The clerk slips carbon paper under my sheet. I write, “Some of my fire struck '+name+'.” I can sign the station record or pull out the carbon and write to the crew in private.')+'</p>'+
  (record?'':button('File a signed report','freightdesk:office','smallBtn')+button('Write to '+name,'freightdesk:crew','smallBtn'))+'</aside>';
}
function passageStandbyAvailable(){
 return p.passageArrival==='both'&&p.passageStatement&&p.mission?.passage?.critical;
}
function passageStandbySlip(){
 const choice=p.passageStandby;
 if(!choice&&!passageStandbyAvailable())return '';
 const line=choice==='pay'?
  'I sign under Iona. The clerk asks for the names of both hands. One of them spells his surname twice, watching the pen all the way.':
  choice==='leave'?
  'Alder takes the first shift at the winch. Iona takes the second. By the time I find the two hands to tell them, they’re already on the ferry.':
  '“When Alder started venting I put two hands on the winch. They missed the last ferry. No tow, no pay, says the clerk.” Iona hands me a time card. “Sign with me and they’ll get paid. Or ask Alder to split their next watch with me.”';
 return '<aside id="freight-standby" class="timing-strip"><b>Iona · The missed ferry</b><p>'+line+'</p>'+
  (choice?'':button('Witness the standby pay','freightdesk:pay','smallBtn')+button('Ask Alder for shore leave','freightdesk:leave','smallBtn'))+'</aside>';
}
// Read the deposit made at convoyStop. An older contract can pay the full
// fee later, and a desk visit must never create a second credit event.
function passageReceipt(){
 const m=p.mission,both=p.passageArrival==='both';
 const paid=m?.source==='story'&&m.index===2?m.advancePaid:0;
 const replacement=foundryLarchLoss();
 const scan=p.passageStatement==='read'?'Signed':p.passageScanned?'Saved':'None';
 return '<section class="pale-slip" aria-label="Escort receipt">'+
  (both?'<i class="pale-tear" aria-hidden="true"></i>':'')+
  '<div class="pale-folio">Pale Reach · Freight</div><h2>The desk copy</h2>'+
  '<dl><div><dt>Alder</dt><dd>Received</dd></div>'+
  '<div'+(both?'':' class="pale-loss"')+'><dt>Larch'+(replacement?' · S42':'')+'</dt><dd>'+(both?'Received':'Carrier lost')+'</dd></div>'+
  '<div><dt>Cargo scan</dt><dd>'+scan+'</dd></div></dl>'+
  '<div class="pale-amount"><span>Escort pay'+(paid?'<strong>'+num(paid)+' cr</strong>':'<strong>On contract</strong>')+'</span>'+
   (paid?'<b class="pale-stamp">Paid</b>':'')+'</div></section>';
}
function passageDeskBody(){
 const [speaker,line]=passageDeskLines[passageDeskKey()];
 const actions=p.passageReply?button('Hear the captain’s answer','freightdesk:continue','act primary'):
  p.passageStatement?'':button('Take the crew’s statement','freightdesk:listen','act')+
  (p.passageScanned?button('Countersign the cargo scan','freightdesk:read','act'):'');
 const damage=passageDamageSlip(),standby=passageStandbySlip();
 const waiting=Number(!!damage&&!p.passageDamage)+Number(!!standby&&!p.passageStandby);
 const next=step()?.kind==='returnPatrol'?'Launch with Kade for Copper Reach.':'';
 const status=p.passageReply?'Awaiting the captain’s reply':p.passageStatement?
  (p.passageStatement==='read'?'Cargo scan countersigned':'Captain’s statement recorded'):
  (p.passageScanned?'Optional · Choose one record':'Optional · Record the crossing');
 const hint=waiting?button(waiting===2?'Two slips below ↓':'One slip below ↓','freightdesk:slips','smallBtn'):'';
 return '<article class="pale-desk"><div class="pale-board">'+passageReceipt()+
  '<section class="pale-call" aria-live="polite"><div class="pale-speaker"><strong>'+esc(speaker)+'</strong>'+
  button('Listen','freightdesk:replay','smallBtn','Listen to '+speaker)+'</div><p>'+esc(line)+'</p>'+
  '<div class="pale-status">'+status+'</div>'+
  (actions?'<div class="pale-actions">'+actions+'</div>':'')+
  '<div class="pale-route">'+next+hint+'</div></section></div>'+
  (foundryLarchLoss()?'<p class="pale-register">Registry • S42 · '+(p.passageArrival==='both'?'Received under Iona’s first command.':'No arrival recorded. Forward inquiries to Alder.')+'</p>':'')+
  damage+standby+'</article>';
}
function passageDeskAction(key){
 if(mode!=='station'||!passageDeskAvailable()||!['bar','concourse'].includes(lastPortTab))return;
 // Stay at the desk the pilot used. A reply on the concourse should not
 // move the player into another room or replace the view through the bay.
 const desk=lastPortTab;
 if(key==='slips'){
  const id=!p.passageDamage&&passageDamageCrew()?'freight-damage':'freight-standby';
  $('#'+id)?.scrollIntoView?.({block:'start'});return;
 }
 if(key==='pay'||key==='leave'){
  if(!passageStandbyAvailable()||p.passageStandby)return;
  p.passageStandby=key;
  log(key==='pay'?'Pale Reach · I signed the time card for the two hands Iona sent to the winch when Alder vented.':
   'Pale Reach · Alder and Iona took the next watch so the winch crew could get home.');
  stationPage(desk);save();$('#freight-standby')?.scrollIntoView?.({block:'start'});return;
 }
 if(key==='office'||key==='crew'){
  const crew=passageDamageCrew();
  if(!crew||!p.passageStatement||p.passageDamage)return;
  p.passageDamage={crew,copy:key};
  log(key==='office'?'Pale Reach · I signed for my own fire on the convoy. The yellow copy is mine.':
   'Pale Reach · I pulled out the carbon and wrote to '+(crew==='both'?'both captains':crew==='lead'?'Alder':'Iona')+' about my fire on the crossing.');
  stationPage(desk);save();$('#freight-damage')?.scrollIntoView?.({block:'start'});return;
 }
 if(key==='continue'&&p.passageReply){
  p.passageStatement=p.passageReply;delete p.passageReply;
  log(p.passageStatement==='read'?'Research freight · I countersigned my cargo scan and returned the receipt to the crew.':'Research freight · I took the captain’s own account on the back of my flight record.');
 }else if(key!=='replay'){
  if(p.passageStatement||p.passageReply||!['read','listen'].includes(key)||key==='read'&&!p.passageScanned)return;
  p.passageReply=key;
 }
 if(key!=='replay'){stationPage(desk);save()}
 const [speaker,line]=passageDeskLines[passageDeskKey()];AudioDeck.speak(line,speaker);
}

// Read the pilot's own last minute. Ship histories share the same scale,
// including a flat zero after the loss of an optional transport.
function depotRecorderPage(loss){
 const {role,frames}=loss,last=frames.at(-1);
 const title={pilot:'Your ship was lost',lead:'Alder was lost',kade:'Kade was lost'}[role];
 const tracks=[['lead','Alder','#fac37e'],['wing','Iona','#82dcd9'],['kade','Kade','#b9a7fa'],['pilot','Rook','#ebf5fc']];
 const clock=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
 const runs=f=>Number(f.leadRuns)+Number(f.wingRuns);
 const peak=frames.reduce((best,f)=>runs(f)>runs(best)?f:best);
 const peakIndex=frames.indexOf(peak);
 const review=runs(peak)>0?button('Review '+clock(peak.at)+' · '+runs(peak)+(runs(peak)===1?' raider close':' raiders close'),'depotpeak','smallBtn'):'';
 const x=i=>frames.length===1?600:600*i/(frames.length-1);
 const hulls=tracks.map(([key,,color])=>'<polyline stroke="'+color+'" points="'+frames.map((f,i)=>x(i).toFixed(1)+','+(100-f[key])).join(' ')+'"/>').join('');
 const chart='<svg viewBox="0 -4 600 108" preserveAspectRatio="none" aria-hidden="true">'+
  '<path stroke="#8dbccb40" d="M0 0H600M0 25H600M0 50H600M0 75H600M0 100H600M150 0V100M300 0V100M450 0V100"/>'+
  (review?'<path stroke="#ffc486" stroke-dasharray="3 3" d="M'+x(peakIndex)+' -4V104"/>':'')+
  hulls+'<path id="depotHead" stroke="#fff" d="M600 -4V104"/></svg>';
 const stamp='<div class="depot-time"><b class="eyebrow">Hull remaining</b><strong id="depotTime">'+clock(last.at)+'</strong></div>';
 function readings(f){
  return tracks.map(([key,name,color])=>'<span style="color:'+color+'">'+name+' <b>'+Number(f[key])+'%</b></span>').join('');
 }
 function situation(f){
  const cover=f.cover==='lead'?'Cover on Alder':f.cover==='wing'?'Cover on Iona':'Split cover';
  return (f.gap==null?'Alder off scope':displayDistance(f.gap)+' from Alder')+' · '+cover+' · '+(f.relief?'Linden on station':'Waiting for Linden')+
   '<br>Raiders attacking within 650 m · Alder '+Number(f.leadRuns)+' / Iona '+Number(f.wingRuns);
 }
 const body='<div class="depot-review"><article class="card">'+stamp+
  '<div class="depot-readings" id="depotReadings">'+readings(last)+'</div>'+chart+
  '<input id="depotTimebar" aria-label="Review convoy hulls by time" type="range" min="0" max="'+(frames.length-1)+'" value="'+(frames.length-1)+'">'+
  '<div class="depot-time"><span>'+clock(frames[0].at)+'</span><span>Drag to review</span><span>'+clock(last.at)+'</span></div>'+
  '<p id="depotDetails">'+situation(last)+'</p>'+review+'</article>'+
  '<article class="card"><span class="eyebrow">Next attempt · Depot approach</span><h2>Keep Alder and Kade alive</h2>'+
  '<p>'+(role==='pilot'?(navigator.maxTouchPoints?'Use Combat to restore shields and repair the hull.':esc(flightHint('Use F to restore shields and G to repair the hull.')))+
   ' Let Kade cover Alder while you break away.':role==='kade'?'Follow Kade in the convoy roster. Keep her clear until Linden answers the distress call.':
   'When the drive fails, Alder can’t outrun the raiders. Send Kade to cover her and watch Iona’s side until Linden arrives.')+'</p>'+
  '<p>'+(navigator.maxTouchPoints?'In Nav, choose Convoy roster. Select a carrier and mark its attacker. Break away keeps the mark.':
   esc(flightHint('N selects the convoy threat. R selects the nearest hostile. F4 breaks formation without losing a marked raider.')))+'</p>'+
  '<p>Used on this run · '+Number(loss.bats)+' batteries · '+Number(loss.bots)+' nanobots · '+Number(loss.missiles)+' missiles. Supplies restored.</p></article></div>';
 page='loss';
 shell('Sable Passage · Flight recorder',title,body,
  '<div class="depot-retry">'+button('Retry · Split cover','respawn','act primary')+
  button('Cover Alder','depotretry:lead','act')+(passageShip('wing')?button('Cover Iona','depotretry:wing','act'):'')+'</div>');
 const bar=$('#depotTimebar');
 if(!bar)return;
 const select=()=>{
  const i=Number(bar.value),f=frames[i];if(!f)return;
  $('#depotHead').setAttribute('d','M'+x(i)+' -4V104');
  $('#depotTime').textContent=clock(f.at);$('#depotReadings').innerHTML=readings(f);
  $('#depotDetails').innerHTML=situation(f);
  bar.setAttribute('aria-valuetext',clock(f.at)+' · '+tracks.map(([key,name])=>name+' '+f[key]+'%').join(', '));
 };
 bar.oninput=select;bar.dataset.peak=String(peakIndex);select();
}
