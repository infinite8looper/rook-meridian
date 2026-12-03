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
function placeGreyhavenSmog(){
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
 if(!approach.clearance&&dist(flight.pos,planet.pos)<=5000){
  approach.clearance=true;
  for(const faction of ['Liberty Security Force','Liberty Navy','Liberty Police, Inc.','Rheinland Military','Bounty Hunters Guild'])p.rep[faction]=-90;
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
