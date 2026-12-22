'use strict';
// Connections documented for the original starter system. Positions use the
// current Rook Meridian layout; they are not a reconstruction of original INIs.
const authoredLaneRoutes={
 'New Berlin':[['hole:Sigma-13','New Berlin'],['New Berlin','gate:Frankfurt']],
 'Frankfurt':[['gate:New Berlin','Mannheim Station'],['Mannheim Station','Holstein']],
 'Cambridge':[['Cambridge','Battleship Broadland'],['Battleship Broadland','gate:Omega-3']],
 'Omega-3':[['gate:Cambridge','Freeport 1']],
 'Leeds':[['Glasgow Outpost','Leeds'],['Leeds','gate:New London'],['Leeds','Stokes Mining Station'],['Stokes Mining Station','gate:Tau-31']],
 'Tau-31':[['gate:Leeds','Holman Outpost'],['Holman Outpost','gate:Tau-29'],['Holman Outpost','gate:Tau-23']],
 'Kyushu':[['hole:Tau-23','Kyushu'],['Kyushu','gate:New Tokyo']],
 'New Tokyo':[['gate:Kyushu','Shinagawa Station'],['Shinagawa Station','gate:Honshu']],
 'New London':[['gate:Leeds','Waterloo Station'],['Waterloo Station','gate:Dublin']],
 'Dublin':[['gate:New London','Battleship Blackwater']],
 'California':[['California Minor','San Diego Border Station'],['gate:New York','Copper Junction'],['Copper Junction','California Minor']],
 'Colorado':[['gate:New York','Pueblo Station'],['Pueblo Station','Denver']],
 'New York':[
  ['Manhattan','Fort Bush'],['Fort Bush','Pittsburgh'],
  ['Manhattan','Detroit Munitions'],['Manhattan','West Point Military Academy'],
  ['West Point Military Academy','gate:California'],['West Point Military Academy','Cresset Relay'],
  ['gate:Colorado','Fort Bush'],['Fort Bush','Battleship Platte']
 ]
};
function laneRoutePort(name){return name.startsWith('hole:')?world.find(e=>e.kind==='hole'&&e.destination===name.slice(5)):name.startsWith('gate:')?world.find(e=>e.kind==='gate'&&e.destination===name.slice(5)):world.find(e=>e.name===name&&(e.laneJunction||e.cressetRelay||e.oreTip||['station','planet'].includes(e.kind)))}
function laneCorridor(from,to,clearance=140){
 const axis=V.unit(V.sub(to.pos,from.pos)),start=V.add(from.pos,V.mul(axis,from.r+(to.cressetRelay?2300:clearance))),end=V.sub(to.pos,V.mul(axis,to.r+clearance)),points=[start,end];
 // The ring at Ivory Crossing used to point straight through the
 // carrier. Release abeam of it with a clear leg to the Wager. Offset
 // the far ring before checking clearance so both directions use it.
 if(p.system==='Dublin'&&to.name==='Battleship Blackwater'){
  const side=V.unit(V.cross([0,1,0],axis));
  points[1]=V.add(end,V.mul(side,510));
 }
 const solids=world.filter(e=>e!==from&&e!==to&&['planet','station'].includes(e.kind));
 for(let iteration=0;iteration<12;iteration++){
  let changed=false;
  for(let i=0;i<points.length-1;i++){
   const delta=V.sub(points[i+1],points[i]),length=V.len(delta),direction=V.unit(delta);
   const blocked=solids.find(e=>{const hit=raySphere(points[i],direction,e.pos,e.r+90);return hit!==null&&hit<length});
   if(!blocked)continue;
   // A high-clearance bypass keeps a connection from cutting through a port.
   let side=V.cross(direction,[1,0,0]);if(V.len(side)<.1)side=V.cross(direction,[0,0,1]);side=V.unit(side);if(side[1]<0)side=V.mul(side,-1);
   const radius=blocked.r+240,offset=V.add(blocked.pos,V.mul(side,radius));
   points.splice(i+1,0,V.sub(offset,V.mul(direction,radius)),V.add(offset,V.mul(direction,radius)));changed=true;break;
  }
  if(!changed)return points;
 }
 return null;
}
// Three separate freight platforms around the Four Winds exchange. The
// Lens Reach and Aster lines skirt opposite sides of Ember Landing. Keep
// traffic clear of the station berth and release it short of gate control.
function fourWindsLanes(){
 if(p.system!=='Shikoku'||!independentPassageFlight())return;
 const from='Deshima Station',hub=laneRoutePort(from);
 if(!hub)return;
 const lanes=[];
 for(const [name,dx,dz] of [['Galileo',1650,270],['Kepler',-640,930],['New Tokyo',-480,-405]]){
  const to='gate:'+name,gate=laneRoutePort(to);
  if(!gate?.builtGate)continue;
  const start=[hub.pos[0]+dx,0,hub.pos[2]+dz],length=dist(start,gate.pos)-1800;
  if(length<7500)continue;
  const step=V.mul(V.unit(V.sub(gate.pos,start)),length);
  const spans=Math.ceil(length/7500),rings=[];
  for(let i=0;i<=spans;i++){
   const [x,,z]=V.add(start,V.mul(step,i/spans));
   rings.push([x,z]);
  }
  lanes.push({from,to,rings});
 }
 return lanes.length?lanes:null;
}
function setupAuthoredLanes(restore,arrival){
 if(surveyedSilentArch())return;
 const native=chartedOuterWrecks()&&(chartedVeil19Clouds()?veil19MinerRoute:nativeWreckCharts[p.system]?.lanes);
 const texas=p.system==='Texas'&&p.texasLaneSurvey,verdant=chartedIronmereCarbon()&&p.ironmereWaterSurvey;
 const survey=native||fourWindsLanes()||(verdant?(p.ironmereLaneTrafficSurvey?ironmereFreightLanes:[verdantIceLane]):texas?texasLanes:chartedWalker()?walkerLanes:chartedTidehaven()?tidehavenLanes:chartedForge()?forgeLanes:chartedEisenmark()?eisenmarkLanes:chartedVeil()?veilLanes:chartedHeartwater()?heartwaterLanes:p.system==='New Tokyo'&&p.hoshinSurvey?hoshinLanes:p.system==='Kyushu'&&p.azureSurvey?azureLanes:p.system==='Tau-29'&&p.hollowSurvey?hollowLanes:p.system==='Tau-31'&&p.cedarSurvey?cedarLanes:p.system==='Magellan'&&p.wayfarerSurvey?wayfarerLanes:p.system==='Leeds'&&p.greyhavenSurvey?greyhavenLanes:p.system==='Cambridge'&&p.scholarsReachSurvey?scholarsReachLanes:p.system==='Omega-3'&&p.riftSurvey?riftLanes:null);
 let routes=survey?survey.map(lane=>[lane.from,lane.to]):authoredLaneRoutes[p.system];if(!routes)return;
 const express=glassHarborLane(restore,arrival);
 if(express)routes=[...routes,[express.from,express.to]];
 if(p.system!=='California')world=world.filter(e=>e.kind!=='lane');
 for(const [source,target] of routes){const from=laneRoutePort(source),to=laneRoutePort(target);if(!from||!to)continue;const routeName=source+' → '+target;
  const chart=express?.to===target?express:survey?.find(lane=>lane.from===source&&lane.to===target);
  const rings=chart?chart.rings.map(([x,z])=>native?nativeWreckPoint(p.system,[x,0,z]):[x,0,z]):null;
  // The Foundry freight line carries three transports abreast with a pilot
  // riding on the outside wing. Leave room at the terminal to assemble.
  const freightLine=source==='Fort Bush'&&target==='Pittsburgh'&&!(p.mission?.foundryRevision<4);
  // Greyhaven takes an escorted transporter and up to three watches.
  // Changing the steelwork does not extend the coupling trigger.
  const scale=texas||verdant?250:freightLine?66:survey===greyhavenLanes?44:16,radius=texas||verdant?85:freightLine?148:42;
  const grid=rings?[rings[0],rings.at(-1)]:copperRoadPath(source,target)||juniperLanePath(routeName)||redMesaLanePath(routeName),path=grid||laneCorridor(from,to,freightLine?640:140);if(!path)continue;
  // The Foundry run has a relay where the convoy can be forced out and
  // couple to the downstream section after the ring comes back online.
  if(!grid&&source==='gate:New York'&&target==='Pueblo Station')path.splice(1,0,V.mix(path[0],path[1],.13));
  if(!grid&&source==='Holman Outpost'&&target==='gate:Tau-23')path[0]=V.mix(path[0],path[1],.34);
  if(!grid&&source==='Fort Bush'&&target==='Pittsburgh')path.splice(1,0,V.mix(path[0],path[1],.58));
  for(let i=0;i<path.length-1;i++){const axis=V.unit(V.sub(path[i+1],path[i])),yaw=Math.atan2(axis[0],axis[2]),pitch=Math.asin(clamp(axis[1],-1,1)),route=source+' → '+target;
   const start=i?V.add(path[i],V.mul(axis,90)):path[i],end=i<path.length-2?V.sub(path[i+1],V.mul(axis,90)):path[i+1];
   const entry=add('lane',from.name+' → '+to.name+' · '+(i+1),start,{r:radius,scale,yaw,pitch,laneRoute:route,laneLeg:i,laneForward:true}),exit=add('lane',to.name+' → '+from.name+' · '+(i+1),end,{r:radius,scale,yaw,pitch,laneRoute:route,laneLeg:i});entry.mate=exit.id;exit.mate=entry.id;
   // Survey endpoints are rounded to metres. Each original relay spans 7.5 km.
   if(rings){entry.surveyedPath=exit.surveyedPath=true;addLaneRelays(entry,exit,rings.length,rings);
    if(survey===eisenmarkLanes)numberEisenmarkLine(chart,entry);
    if(texas||verdant){
     for(const id of entry.gridRings){const e=getE(id);if(texas)e.texasRing=chart.first+e.gridIndex;else e.verdantRing=chart.first+e.gridIndex;e.yaw=chart.yaw*Math.PI/180}
    }
   }
   else if(grid&&p.foundryReturnSurvey&&route==='Fort Bush → Pittsburgh'){
    const fixes=[[8145,-53071],[14655,-56794],[21165,-60518],[27676,-64242],[34186,-67965],[40696,-71689],[47207,-75413]];
    entry.surveyedPath=exit.surveyedPath=true;
    addLaneRelays(entry,exit,fixes.length,fixes.map(([x,z])=>slateSurveyPoint(x,0,z)));
   }
   else if(grid&&p.borderSurvey&&route===passageRoute)addLaneRelays(entry,exit,borderRings.length,borderRings.map(([x,z])=>copperSurveyPoint(x,z)));
   else if(grid&&p.cressetSurvey&&route===escapeRoutes[1])addLaneRelays(entry,exit,cressetRings.length,cressetRings.map(([x,z])=>slateSurveyPoint(x,0,z)));
   else if(grid)addLaneRelays(entry,exit,1+Math.round(dist(start,end)/7500));
   // Debris should not occupy the newly authored transport corridor.
   const margin=freightLine?radius:70;
   for(const rock of world.filter(e=>e.kind==='rock')){const length=dist(entry.pos,exit.pos),along=clamp(V.dot(V.sub(rock.pos,entry.pos),axis),0,length),center=V.add(entry.pos,V.mul(axis,along));if(dist(rock.pos,center)<rock.r+margin){let side=V.unit(V.sub(rock.pos,center));if(V.len(side)<.1)side=[0,1,0];rock.pos=V.add(center,V.mul(side,rock.r+margin+30));}}
  }
 }
}

// Entity IDs change on Continue. Store the chart keys of the relays and the
// named destination, including its position to distinguish repeated portals.
function surveyedCourseRecord(course,destination){
 return {kind:destination.kind,name:destination.name,pos:destination.pos.slice(),...surveyedCourseLegs(course)};
}
function surveyedCourseLegs(course){
 const keys=ids=>ids.map(id=>escortLaneKey(getE(id))).filter(Boolean);
 return {used:keys(course.used),itinerary:keys(course.itinerary),...(course.exits?{exits:keys(course.exits)}:{}),
  ...(course.requestDock?{requestDock:true}:{})};
}
function resumeSurveyedCourse(course,entry){
 // The cross-sector helm restores the exact active leg after regional traffic is populated.
 if(p.loc?.chartHelm?.system===p.system)return;
 const destination=nearest(world.filter(e=>!e.dead&&!e.docked&&e.kind===course.kind&&e.name===course.name),course.pos);
 if(!destination)return;
 const ids=keys=>keys.map(escortRing).filter(Boolean).map(e=>e.id);
 flight.localCourse={destination:destination.id,used:ids(course.used),itinerary:ids(course.itinerary),exits:Array.isArray(course.exits)?ids(course.exits):undefined,nextLane:entry?.id??null};
 if(course.requestDock===true&&canRouteToBerth(destination))flight.localCourse.requestDock=true;
 if(entry)focusId=entry.id;
 else if(!transit)advanceLocalCourse();
}
function surveyedRideRecord(){
 const {e,gate,path,formation,follow,...motion}=transit;
 return {entry:gridKey(e),motion,velocity:flight.vel.slice()};
}
function resumeSurveyedRide(ride,entry){
 transit={...ride.motion,e:entry,gate:entry.id};
 flight.vel=ride.velocity.slice();flight.speed=V.len(flight.vel);flight.boost=transit.age>0;
}
