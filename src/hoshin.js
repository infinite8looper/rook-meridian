'use strict';

const hoshinPorts=[
 ["New Tokyo",-8596,51613,0],
 ["Narita Outpost",30915,-13162,30],
 ["Yokohama Shipyard",916,-50402,0,210],
 ["Roppongi Station",-2362,50736,70],
 ["Shinagawa Station",48096,31185,-60],
 ["Shinjuku Station",-46047,2378,0],
 ["Kabukicho Depot",-47778,27164,0],
 ["gate:Shikoku",10469,97369,20],
 ["gate:Kyushu",-88571,3278,-90],
 ["gate:Honshu",94486,-1023,125],
 ["gate:Hokkaido",-7817,-99136,-170],
 ["hole:Kyushu",-42214,39073,-90],
 ["hole:Honshu",74039,-6810,120]
];
const hoshinLanes=[
 {from:"New Tokyo",to:"Shinjuku Station",rings:[[-5603,47653],[-10650,42105],[-15697,36557],[-20744,31009],[-25790,25461],[-30837,19913],[-35884,14365],[-40931,8817],[-45978,3269]]},
 {from:"gate:Shikoku",to:"New Tokyo",rings:[[9590,94649],[7359,87489],[5129,80328],[2898,73167],[667,66007],[-1563,58846],[-3794,51686]]},
 {from:"New Tokyo",to:"Shinagawa Station",rings:[[-2640,49170],[4414,46623],[11469,44076],[18523,41529],[25577,38982],[32632,36436],[39686,33889],[46740,31342]]},
 {from:"Shinagawa Station",to:"gate:Honshu",rings:[[49236,30337],[55406,26073],[61576,21808],[67745,17544],[73915,13280],[80084,9015],[86254,4751],[92424,486]]},
 {from:"Shinagawa Station",to:"Narita Outpost",rings:[[47283,29713],[44426,22779],[41569,15844],[38712,8910],[35854,1975],[32997,-4959],[30140,-11893]]},
 {from:"Narita Outpost",to:"Yokohama Shipyard",rings:[[29662,-13344],[24959,-19186],[20256,-25028],[15553,-30870],[10850,-36712],[6147,-42555],[1444,-48397]]},
 {from:"Yokohama Shipyard",to:"gate:Hokkaido",rings:[[-486,-51810],[-1625,-59223],[-2764,-66636],[-3903,-74049],[-5042,-81462],[-6181,-88875],[-7320,-96288]]},
 {from:"gate:Kyushu",to:"Shinjuku Station",rings:[[-85581,3009],[-78081,2932],[-70582,2856],[-63082,2779],[-55582,2703],[-48083,2626]]},
 {from:"Yokohama Shipyard",to:"Shinjuku Station",rings:[[-1210,-49124],[-6201,-43525],[-11191,-37926],[-16182,-32328],[-21172,-26729],[-26162,-21130],[-31153,-15531],[-36143,-9933],[-41133,-4334],[-46124,1265]]}
];
const hoshinInbound=[
 ['gate:Kyushu → Shinjuku Station',0],
 ['New Tokyo → Shinjuku Station',8],
 ['New Tokyo → Shinagawa Station',0]
];
const hoshinWorlds=[
 ['Reed Crown',[56342,-3200,43900],6900,'jade'],
 ['Glass Tern',[48657,0,34328],1040,'ice'],
 ['Indigo Sound',[-4500,-3700,-53200],4400,'cobalt']
];
function placeHoshinSurvey(){
 placeSurveyPorts(hoshinPorts);
 const landing=laneRoutePort('Shinagawa Station');landing.slateLanding=true;landing.r=135;landing.scale=1;
 landing.concourseNotice='Freighters circle above the landing lights, waiting for a crane. The trolley under arrivals rattles the bowls at the noodle counter.';
 const planet=laneRoutePort('New Tokyo');planet.r=planet.scale=4000;planet.landingRing=[-4755,0,49962];planet.texture='terran';
 placeChartedPlanet(planet,57000,.33,.17);
 for(const [name,pos,r,texture] of hoshinWorlds){
  add('planet',name,pos.slice(),{r,scale:r,texture,uninhabited:true,polarBasis:V.basis(0,.16,.12),spin:hash(name)*1e-6});
 }
}

function visitSlateLanding(port,r,basis,t=worldClock){
 r.mesh('slate-freight-works',Landmarks.slateLandingWorks,port.pos,1,basis,9);
 const x=62*Math.sin(t*.085);
 const trolley=mountToWorld([x,24.4,-94],port.pos,basis,1);
 r.mesh('slate-freight-trolley',Landmarks.slateFreightTrolley,trolley,1,basis,9);
}

const hoshinSun={pos:[0,0,0],radius:2000,atmosphere:11000,lethalRadius:10000};
// Keep the crane queue above the launch axis. These are the same freighters
// the pilot can scan or hail outside, with the same heading on the apron.
const slateCraneRate=.034;
function slateFreightPose(slot,angle){
 const r=510,rate=slateCraneRate,a=angle+slot*Math.PI/2;
 const x=Math.sin(a),z=Math.cos(a);
 return {pos:V.add(laneRoutePort('Shinagawa Station').pos,[r*x,94,r*z]),
  yaw:a+Math.PI/2,vel:[r*rate*z,0,-r*rate*x]};
}
function slateCraneQueue(){
 const names=['April Loom','Hearth Finch','Five Lanterns','Winding Road'];
 for(const [i,name] of names.entries()){
  const angle=p.slateCraneAngles?.[i]??2.44,pose=slateFreightPose(i,angle);
  const ship=createRegionalTransport('Kishiro Technologies',pose.pos,i);
  Object.assign(ship,pose,{name,slateQueue:i,craneAngle:angle,hullBirth:hash('Slate/'+name)});
 }
}
function flySlateQueue(e,dt){
 const expected=slateFreightPose(e.slateQueue,e.craneAngle);
 // A pilot pulled out of the circuit by a fight joins ordinary port
 // traffic instead of jumping back to its previous position.
 if(dist(expected.pos,e.pos)>1){delete e.slateQueue;return false}
 e.craneAngle=(e.craneAngle+dt*slateCraneRate)%(Math.PI*2);
 (p.slateCraneAngles??=[])[e.slateQueue]=e.craneAngle;
 Object.assign(e,slateFreightPose(e.slateQueue,e.craneAngle));
 return true;
}
function placeHoshinFields(){
 hazardZones=[{name:'Hoshin primary',kind:'stellar atmosphere',pos:hoshinSun.pos,r:hoshinSun.atmosphere,star:hoshinSun}];
 const belts=[
  ['East Reed Belt',[62825,0,-25854],[28000,10000,35000],25,'Honshu'],
  ['Winter Drift',[-54653,0,42303],[22000,10000,40000],35,'Kyushu']
 ];
 for(const [name,center,axes,yaw,destination] of belts){
  const a=yaw*Math.PI/180,zone={name,kind:'asteroids',mineableGood:'Scrap Metal',pos:center,axes,r:Math.max(...axes),cos:Math.cos(a),sin:Math.sin(a)};
  hazardZones.push(zone);
  const rand=seeded(name),hole=expeditionPortal('hole',destination);
  for(let i=0;i<148;i++){
   const near=i%3===0,origin=near?hole.pos:center;
   const pos=V.add(origin,axes.map((span,j)=>(rand()-.5)*(near?(j===1?1500:4200):span*1.5)));
   if(zoneDepth(zone,pos)<=0||dist(pos,hole.pos)<880)continue;
   const r=9+rand()**2*65;
   add('rock',name+' fragment',pos,{r,scale:r,fieldRock:true,model:i%18,good:'Scrap Metal',ore:2,spin:rand()*.02,yaw:rand()*6});
  }
 }
 slateCraneQueue();
}

// Save physical ring numbers, not local entity ids. A mid-line relay
// can take either bore. The entrance alone cannot specify a course.
function yardLanePlan(destination){
 const plan=npcLanePlan({pos:flight.pos},{pos:navigationPoint(destination)},true);
 return plan.entries.map((id,i)=>{
  const entry=getE(id),exit=getE(plan.exits[i]);
  return [entry.laneRoute,entry.gridIndex,exit.gridIndex];
 });
}
function yardLaneMark(){
 const route=p.system==='Kyushu'?p.yardCoastRoute:p.system==='New Tokyo'?p.yardHoshinRoute:null;
 return route?.[p.yardLaneLegs?.[p.system]||0];
}
function yardLaneExit(entry){
 if(!p.yardCourse||p.mission||entry!==yardApproachLane())return null;
 const leg=yardLaneMark();
 return leg?.[2]!=null?gridRing([leg[0],leg[2]]):getE(entry.mate);
}
function markYardExit(sight){
 if(!transit?.lane||flight.localCourse||transit.e!==yardApproachLane())return;
 markFlightRelayExit(sight);
}
function plotHoshinLanes(arrival){
 // Kade can call at the end of a distant patrol. The coast terminal
 // is only the first relay when leaving from the ferry port itself.
 if(p.system==='Kyushu'&&p.azureSurvey&&p.yardCourse&&!p.mission&&p.yardRoute?.at(-2)==='Kyushu'){
  const gate=laneRoutePort('gate:New Tokyo');
  if(!gate)return;
  p.yardCoastRoute=yardLanePlan(gate);
  (p.yardLaneLegs??={}).Kyushu=0;
  return;
 }
 if(p.system!=='New Tokyo'||!p.hoshinSurvey||!p.yardCourse||p.mission)return;
 if(arrival?.previous==='Kyushu'&&arrival.e.kind==='gate')p.yardHoshinRoute=hoshinInbound;
 else{
  const port=laneRoutePort('Shinagawa Station');
  p.yardHoshinRoute=yardLanePlan(port);
 }
 (p.yardLaneLegs??={})['New Tokyo']=0;
}

function saveYardPassage(){
 if(!p.yardCourse||p.mission||p.port){delete p.yardTravel;return}
 if(mode!=='flight')return;
 const travel={system:p.system};
 if(transit&&!transit.formation){
  const {e,gate,...motion}=transit;
  travel.crossing={motion,entry:e.kind==='lane'?escortLaneMarker(e):{kind:e.kind,destination:e.destination}};
  if(e.kind==='lane'&&e===yardApproachLane()&&!flight.localCourse)travel.crossing.sight=frostlineFocusKey(target());
 }else if(!transit)saveFieldHelm(travel);
 p.yardTravel=travel;
}
function resumeYardPassage(){
 const travel=p.yardTravel;
 if(!p.yardCourse||p.mission||!travel||travel.system!==p.system)return;
 if(travel.crossing){
  const {entry,motion}=travel.crossing;
  const e=entry.kind?expeditionPortal(entry.kind,entry.destination):resolveEscortLane(entry);
  if(e){transit={...motion,e,gate:e.id};focusId=e.id;markYardExit(travel.crossing.sight)}
 }else{
  // Older pilots sometimes boarded toward the wrong terminus and then
  // doubled back on the same line. Replot only uncommitted reversals.
  const leg=yardLaneMark(),entry=yardApproachLane();
  const route=p.system==='Kyushu'?p.yardCoastRoute:p.yardHoshinRoute;
  if(entry&&leg?.length===2&&!travel.helm?.mode&&route?.[(p.yardLaneLegs?.[p.system]||0)+1]?.[0]===leg[0]){
   const select=target()===entry;
   plotHoshinLanes();
   objectiveId=(routeTarget()||invitedPort())?.id;
   if(select)focusId=objectiveId;
  }
  resumeFieldHelm(travel);
 }
}
