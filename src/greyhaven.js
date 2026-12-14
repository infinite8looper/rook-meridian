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
function greyhavenEscortRing(bell){
 if(p.system!=='Leeds'||!p.greyhavenSurvey)return null;
 const route=bell?'gate:Edinburgh → Leeds':'Leeds → gate:New London';
 return gridRing([route,bell?6:2]);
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
   return '<article class="leftcard section"><span class="eyebrow">Private post · Tobin Vale</span><h2>Eight breakfasts</h2><p>'+esc(order.reply)+'</p>'+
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
 log('Private post · Tobin Vale · '+order.reply);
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
  if(run.marked&&planet&&dist(flight.pos,planet.landingRing)<=4000)expeditionPhase('orbit');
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
function showTobinHome(reframe=false){
 const m=p.mission,visit=m.shopVisit,key=tobinHomeLines[m.quillLine||0],[actor,line]=quillTalk[key];
 const panel=key==='shopRack',last=key==='shopLast',copy=panel&&broughtBlueCopy(),reading=copy&&visit.reading;
 mode='station';page='station';lastPortTab='expedition';clearTimeout(notify.timer);$('#toast').classList.remove('show');
 prepareTobinRoom();setBackdrop('');overlay.style.display='none';counter.view=null;
 for(const art of ['senet-fieldwork','senet-skin','hearth-bar-cast','hearth-bar-workwear','kade-skin','tobin-panel-docket','golden-anchor-sample'])Art.cache('art/'+art+'.webp');
 if(visit.key!==key){visit.age=0;visit.key=key;delete visit.speechLead}
 if(panel){counter.heading=visit.heading??-.16;counter.tilt=visit.tilt??.33;counter.zoom=visit.zoom??1;counter.spin=visit.spin??false;}
 ui.className='hearth-meeting motor-pool-visit tobin-visit'+(panel?' tobin-inspection':'');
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
 return '<article class="leftcard section"><span class="eyebrow">Optional · '+esc(port)+'</span><h3>Night shift</h3><p>'+esc(detail)+'</p>'+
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
