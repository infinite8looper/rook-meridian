'use strict';

// Rh03 uses the same translation as the five wrecks and the reciprocal gates.
// Keeping the ring mouths on the traffic plane leaves all five routes flyable.
const copperfieldLanes=[
 {from:'gate:Omega-7',to:'Freiburg Station',rings:[[-89709,-13425],[-82921,-16615],[-76133,-19804],[-69345,-22994],[-62557,-26183],[-55769,-29372],[-48981,-32562],[-42193,-35751]]},
 {from:'Freiburg Station',to:'Stuttgart',rings:[[-40278,-36189],[-32793,-36659],[-25307,-37129],[-17822,-37599],[-10337,-38069],[-2852,-38539],[4634,-39009],[12119,-39479],[19604,-39949]]},
 {from:'gate:New Berlin',to:'Stuttgart',rings:[[72287,-56996],[65168,-54635],[58049,-52275],[50930,-49915],[43811,-47554],[36692,-45194],[29573,-42834],[22454,-40473]]},
 {from:'Stuttgart',to:'Baden-Baden',rings:[[21263,-38581],[22149,-31134],[23034,-23686],[23919,-16239],[24804,-8791],[25689,-1344],[26575,6104],[27460,13552],[28345,20999],[29230,28447],[30115,35894],[31000,43342]]},
 {from:'gate:Omega-11',to:'Baden-Baden',rings:[[-31571,87688],[-25396,83431],[-19222,79174],[-13047,74917],[-6872,70660],[-697,66403],[5478,62146],[11652,57889],[17827,53632],[24002,49375],[30177,45118]]}
];
const copperfieldStations=[
 ['Freiburg Station',-41377,-36579,20],['Ulm Border Station',-90448,-12679,25],
 ['Konstanz Border Station',-32562,87865,40],['Darmstadt Depot',60215,-16859,0]
];
const copperfieldWorlds=[
 {name:'Stuttgart',pos:[20577,0,-43746],ring:[20991,0,-40651],yaw:7,r:3000,horizon:39000,type:'terran',up:[.107,.789,.606],spin:.001,clearance:65,battery:'Rh03_01_docking_ring',crew:'hardest',trail:'rh',
  note:'Coming off the Eisenmark line I could see the ice above the green coast. The customs ring came up edge-on. I had to wait for the turn to see which door was mine.'},
 {name:'Baden-Baden',pos:[33263,0,45624],ring:[31336,0,44753],yaw:-115,r:2000,horizon:26000,type:'ocean',up:[-.353,.789,-.504],spin:.002,clearance:110,battery:'Rh03_02_docking_ring',crew:'easiest',trail:'co',
  note:'The liner captain called it a blue world. From the Rift-11 line the whole sea looked green in the evening light. The pale streaks drifted while I waited for clearance.'}
];
const copperfieldSatellites=[
 {name:'Rimeglass',pos:[-40278,0,-40000],r:2000,type:'ice',
  note:'There is hardly room for the moon and the freight station in the same glance. Watch the pale ice slip behind the hull when you come in from the west.'},
 {name:'Lampwick',pos:[27367,0,-35501],r:1000,type:'blueMoon',
  note:'Little blue moon off the capital end of the Eisenmark line. The craters have bright lips on one side. I can tell where the sun is without looking into it.'}
];
const copperfieldPoint=pos=>nativeWreckPoint('Stuttgart',pos);
const copperfieldSun={name:'Copperfield primary',pos:copperfieldPoint([0,0,0]),radius:2000,atmosphere:12000,
 lethalRadius:11000,damage:10000,color:'#ffcf9c'};

function placeCopperfield(restore,arrival){
 if(!p.copperfieldSurvey&&(p.mission||restore&&p.loc&&!p.port&&!arrival))return;
 if(!p.mission&&(arrival||!restore&&(!p.loc||p.port)))p.copperfieldBerths=1;
 p.copperfieldSurvey=1;
 for(const [name,x,z,yaw] of copperfieldStations){
  const port=laneRoutePort(name);
  port.pos=copperfieldPoint([x,0,z]);port.yaw=yaw*Math.PI/180;
 }
 for(const def of copperfieldWorlds){
  const body=laneRoutePort(def.name),center=copperfieldPoint(def.pos),ring=copperfieldPoint(def.ring);
  const axis=V.basis(def.yaw*Math.PI/180)[2],reach=dist(center,ring),altitude=reach-def.r;
  const up=V.unit(def.up),expanded=!!p.copperfieldBerths;
  // Both physical ring centers sit on the retail chart. Seat the larger globes
  // below the open lower leaves, preserving clearance under both approach lanes.
  Object.assign(body,{r:def.horizon,scale:def.horizon,pos:V.sub(ring,V.mul(up,def.horizon+altitude+(expanded?def.clearance:0))),
   landingRing:ring,orbitalChart:{origin:V.sub(ring,V.mul(axis,reach)),axis,mouthRadius:reach,body:def.r},
   texture:def.type,spinRate:def.spin});
  if(expanded){
   const basis=lookAt([0,0,0],axis).basis;
   body.planetRing=true;
   body.landingRing=mountToWorld([planetRingSockets[0],-1.133,88.219],ring,basis,1);
   fitPlanetRingBattery(body,def.battery,def.crew,def.trail);
  }
 }
 for(const moon of copperfieldSatellites)add('planet',moon.name,copperfieldPoint(moon.pos),{
  r:moon.r,scale:moon.r,texture:moon.type,uninhabited:true,spin:0,spinRate:0});
 const planets=world.filter(e=>e.kind==='planet');
 world=world.filter(e=>e.kind!=='rock'||!/^Asteroid \d+$/.test(e.name)||planets.every(b=>dist(e.pos,b.pos)>b.r+e.r+35));
 for(const e of world.filter(e=>e.kind==='station'||e.landingRing)){
  const known=p.localDiscoveries?.[locationKey(e)];if(known)known.position=contactFix(e).slice();
 }
}

nativeWreckCharts.Stuttgart={...nativeWreckCharts.Stuttgart,place:placeCopperfield,
 get lanes(){return p?.copperfieldSurvey?copperfieldLanes:null},
 get primary(){return p?.copperfieldSurvey?copperfieldSun:null}
};

function saveCopperfieldCourse(){
 if(p.system!=='Stuttgart'||!p.copperfieldSurvey||p.port||p.mission?.source==='story'||transit?.formation){delete p.copperfieldFlight;return}
 const course=flight.localCourse,destination=course&&getE(course.destination);
 const ride=transit?.lane&&transit.e.gridRings?surveyedRideRecord():null;
 if(!ride&&!destination){delete p.copperfieldFlight;return}
 const contact=target();
 p.copperfieldFlight={ride,course:destination?surveyedCourseRecord(course,destination):null,
  focus:contact?{kind:contact.kind,name:contact.name,pos:contact.pos.slice(),ring:contact.gridRings?gridKey(contact):null}:null};
}
function resumeCopperfieldCourse(){
 const s=p.copperfieldFlight;
 if(!s||p.system!=='Stuttgart'||!p.copperfieldSurvey||p.port||p.mission?.source==='story')return;
 const entry=gridRing(s.ride?.entry);
 if(s.course)resumeSurveyedCourse(s.course,entry);
 if(entry)resumeSurveyedRide(s.ride,entry);
 if('focus' in s){
  const f=s.focus;
  const contact=f&&(f.ring?gridRing(f.ring):nearest(world.filter(e=>!e.dead&&!e.docked&&e.kind===f.kind&&e.name===f.name),f.pos));
  focusId=contact?.id??null;
 }
}
