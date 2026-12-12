'use strict';

// Cambridge system survey. Relay arrays follow the named route in flight order.
const scholarsReachPorts=[
 ['Cambridge',-11141,39478,0],
 ['Cambridge Research Station',-6909,39325,180],
 ['Battleship Broadland',37986,8129,-60],
 ['Cardiff Mining Facility',6204,-39285,180],
 ['gate:New London',-80688,-45603,-125],
 ['gate:Omega-3',79443,-18370,121],
 ['hole:New London',-39265,-59385,-140],
 ['hole:Omega-5',42152,46565,65],
 ['hole:Omega-3',67584,-49778,60],
 ['hole:Leeds',58094,-60424,-130]
];
const scholarsReachLanes=[
 {from:'gate:New London',to:'Cardiff Mining Facility',rings:[[-78005,-44864],[-70522,-44353],[-63039,-43842],[-55557,-43332],[-48074,-42821],[-40592,-42310],[-33109,-41800],[-25627,-41289],[-18144,-40778],[-10661,-40267],[-3179,-39757],[4304,-39246]]},
 {from:'Cardiff Mining Facility',to:'Battleship Broadland',rings:[[6677,-37931],[10867,-31711],[15057,-25490],[19247,-19270],[23437,-13049],[27627,-6829],[31817,-609],[36006,5612]]},
 {from:'Battleship Broadland',to:'gate:Omega-3',rings:[[38757,6727],[45147,2800],[51537,-1127],[57926,-5054],[64316,-8981],[70706,-12908],[77096,-16835]]},
 {from:'gate:New London',to:'Cambridge',rings:[[-78680,-43498],[-73728,-37864],[-68777,-32231],[-63826,-26598],[-58874,-20965],[-53923,-15331],[-48971,-9698],[-44020,-4065],[-39069,1569],[-34117,7202],[-29166,12835],[-24215,18468],[-19263,24102],[-14312,29735],[-9361,35368]]},
 {from:'Cambridge',to:'Battleship Broadland',rings:[[-7354,36374],[-1045,32320],[5265,28265],[11575,24211],[17884,20157],[24194,16102],[30504,12048],[36256,8355]]}
];
function placeScholarsReachPorts(){
 placeSurveyPorts(scholarsReachPorts);
 const planet=laneRoutePort('Cambridge');
 planet.r=planet.scale=3000;planet.landingRing=[-9073,0,36967];
 const flagship=laneRoutePort('Battleship Broadland');
 Object.assign(flagship,{carrier:true,model:36,scale:74,r:162,batteries:[]});
}
function placeScholarsHorizon(restore,arrival){
 if(p.system!=='Cambridge'||!p.scholarsReachSurvey)return;
 // An airborne legacy pilot may have saved inside the new atmosphere.
 // Move the surface only on a clean visit or safely inside the port.
 if(!p.scholarsHorizon&&!p.port&&!arrival&&(p.mission||restore&&p.loc))return;
 p.scholarsHorizon=1;
 const university=laneRoutePort('Cambridge');
 placeChartedPlanet(university,44000,.72,-.19);
 sightLandingHorizon(university);
}
function placeScholarsClouds(){
 hazardZones.push({name:'South campus ice',kind:'ice',pos:[36860,0,46980],axes:[25000,15000,30000],
  cos:Math.cos(-40*Math.PI/180),sin:Math.sin(-40*Math.PI/180),color:'#3c5082',visibility:1400,pockets:[]},
  {name:'Rift border ice',kind:'ice',pos:[72659,0,-15648],axes:[25000,15000,40000],
   cos:1,sin:0,color:'#505a82',visibility:1600,pockets:[]});
}
function populateScholarsIce(zone){
 const southern=zone.name==='South campus ice';
 const entry=southern?zone.pos:gridRing([expeditionLanes.yards[1],2]).pos;
 const exit=southern?laneRoutePort('hole:Omega-5').pos:gridRing([expeditionLanes.yards[1],6]).pos;
 const portal=laneRoutePort(southern?'hole:Omega-5':'gate:Omega-3');
 scatterIce(seeded(zone.name),[[entry,exit,65,2600],[exit,portal.pos,35,1350]],zone);
}
function updateScholarsDeparture(state,dt){
 const departure=state.departure;
 if(state.route===0)queueFlightOrders(departure,'launch');
 if(state.route===2&&departure.gateWait>0){
  departure.gateWait=Math.max(0,departure.gateWait-dt);
  if(!departure.gateWait){
   queueFlightOrders(departure,'riftClear');departure.cleared=2;selectExpedition();save();
  }
 }
 playFlightOrders(departure,quillTalk);
 const clearance=state.route===0?'launch':'secondLane';
 if(state.route<2&&departure.cleared<state.route&&departure.heard.includes(clearance)){
  departure.cleared=state.route;selectExpedition();save();
 }
}
