'use strict';

const frontierSurveys={
 'Omega-7':walkerWrecks,
 'Omega-11':furnaceWrecks,
 'Tau-37':[
  {name:'Pearl Diver',hull:'Hammerhead',pos:[363,74,-26430],angles:[40,30,20],gun:'DARK BLOSSOM',legacy:'Abandoned fighter',
   field:'Glasswake',center:[713,0,-18863],axes:[20000,10000,10000],fog:1800,reach:1600,empty:.4,pattern:'ice',ore:'Water'},
  {name:'Long Winter',hull:'Clydesdale',pos:[3004,500,19360],angles:[20,40,-30],gun:'Heavy Starbeam',
   field:'Ferrybank',center:[-1789,0,17393],axes:[20000,10000,10000],fog:1400,reach:1200,empty:.5,pattern:'metal',ore:'Niobium'}
 ],
 'Omicron Theta':[
  {name:'Gannet Survey',hull:'Clydesdale',pos:[29282,0,-5170],angles:[-30,45,40],gun:'Heavy Starbeam',freight:20,
   field:'Sedge Sound',center:[23914,0,-3152],axes:[10000,10000,20000],angle:5,fog:1000,reach:1400,empty:.2,pattern:'amber',ore:'Alien Organisms',dose:1.2},
  {name:'Red Ledger',hull:'Hammerhead',pos:[6066,0,22469],angles:[45,-30,30],gun:"THOR'S HAMMER",legacy:'Abandoned prototype',
   field:'Reedmarsh',center:[8237,0,19985],axes:[10000,10000,10000],angle:30,fog:1400,reach:1400,empty:.2,pattern:'green',ore:'Artifacts',dose:.84}
 ],
 'Omicron Beta':[
  {name:'Mallow Finch',hull:'Drone',pos:[3247,-100,-3799],angles:[35,-20,0],gun:'Adv. Starbeam',turret:['Adv. Starbeam Turret',4],cargo:['Alien Organisms',20],
   rumor:'“The Finch was carrying live cultures. Her two escorts held formation after the carrier stopped answering. Three returns in the same square, northeast of the berth.”',
   note:'Twenty sockets for culture flasks, each warmed by its own little coil. The engineer had written the feeding times inside the service hatch.'},
  {name:'Finch escort · Lark',hull:'Eagle',pos:[3294,0,-3733],angles:[-60,34,0],gun:'Skyblast B',
   rumor:'“Look level with the traffic plane, above the Finch. Lark was flying on the carrier’s right when the radios went.”',
   note:'Two gun collars still locked straight ahead. A strip of paper tucked inside the canopy carries the carrier’s feeding schedule in the escort pilot’s hand.'},
  {name:'Finch escort · Petrel',hull:'Eagle',pos:[3308,100,-3899],angles:[0,-40,80],
   rumor:'“Petrel was the high escort. Her crew chief swears every rack aboard was stripped. She still wants to know where the ship came down.”',
   note:'Empty rails. A clean patch under the starboard wing shows where the crew took off the last gun. I sent the crew chief the hull number.'},
  {name:'Farrier',hull:'Hammerhead',pos:[4505,0,7661],angles:[50,0,20],gun:'WILDFIRE',turret:['Gunslinger Mk I Turret',1],warheads:10,
   rumor:'“Farrier went out alone. Her last bearing puts her east of the southern run, well away from the three convoy returns.”',
   note:'The pilot filed the corners off the hatch handle so a glove could find it blind. The experimental guns are still paired. The missile cases have the same thumb-wide bands I’ve seen on other Guild wrecks.'}
 ]
};
const finchCloud={field:'Gloaming Shelf',center:[121,0,5],axes:[80000,50000,80000],fog:1500,reach:1400,empty:.5,pattern:'finch',
 color:'#466446',dose:.6,pockets:[
  {pos:[1741,0,927],r:500,edge:.1,visibility:7000},{pos:[-10637,0,4958],r:5000,edge:.2,visibility:7000}
 ]};
const finchClearings=[...finchCloud.pockets,{pos:[619,0,-13945],r:500},{pos:[2385,0,13627],r:500},
 {pos:[-12639,0,-4962],r:600},{pos:[-11278,0,16616],r:600},
 {pos:[-2370,25,1466],half:[400,300,350]},{pos:[2035,-200,-7445],half:[350,100,250]}];
function insideFinchClearing(pos,r){
 return finchClearings.some(c=>c.half?c.half.every((n,i)=>Math.abs(pos[i]-c.pos[i])<n+r):dist(pos,c.pos)<c.r+r);
}
function placeFinchChart(restore,arrival){
 world=world.filter(e=>e.kind!=='rock'||!/^Asteroid \d+$/.test(e.name));
 placeSurveyPorts([['Ruiz Base',1742,851,0],['hole:Omicron Alpha',617,-13978,180],['hole:Sigma-19',2380,13642,0]]);
 if(p.shelfWorksChart||!p.mission&&(arrival||p.port||!restore||!p.loc)){p.shelfWorksChart=1;placeShelfWatch()}
 const body=world.find(e=>e.kind==='planet');
 body.pos=[-10599,0,4760];body.r=body.scale=2000;body.texture='crater';
 placeChartedPlanet(body,59000,.72,-.23);
 for(const e of world.filter(e=>e===body||e.destination==='Omicron Alpha'||e.destination==='Sigma-19'||e.name==='Ruiz Base')){
  const prior=p.localDiscoveries?.[locationKey(e)];if(prior)prior.position=(e.orbitalChart?.origin||e.pos).slice();
 }
 // Large, fixed outcrops occupy two openings in the generated stone field.
 const spires=[[114,0,-6486,90],[-2365,150,1310,120],[2026,-200,-7442,120],[2189,100,-8077,90,180],[-118,0,-9111,90,90],[-2380,-100,1550,90]];
 spires.forEach(([x,y,z,r,angle=0],i)=>{
  const stone='Gloaming Shelf/spire/'+i;
  if(!p.spireMined?.[stone])add('rock','Gloaming outcrop '+(i+1),[x,y,z],{spireStone:stone,finchOutcrop:true,fieldRock:true,
   organicStone:true,model:i+10,yaw:angle*Math.PI/180,scale:r,r,ore:0});
 });
}
function chartedOuterWrecks(){return !!p.outerWreckSurveys?.[p.system]}
// Native wreck charts. A later file adds a system with registerNativeWrecks: its
// rows hold retail fixes, and one offset per system moves every fix and listed port.
// needs names the pilot's survey flag for a system whose retail-coordinate chart is optional.
const nativeWreckCharts={};
function registerNativeWrecks(system,chart,wrecks){
 if(frontierSurveys[system])throw Error('Wreck table already registered for '+system);
 nativeWreckCharts[system]={offset:[0,0,0],ports:[],hasTransportPods:wrecks.some(w=>w.podPaint||w.trainPaint),...chart};frontierSurveys[system]=wrecks;
}
function frontierPrimary(){return chartedGreyhavenSky()?ashwick:chartedScholarSky()?daybell:chartedGammaStars()?gammaStars.primary:chartedTexasWorlds()?texasSun:chartedRift41()?rift41Star:chartedVeil19Clouds()?veil19Suns[0]:chartedOuterWrecks()?nativeWreckCharts[p.system]?.primary:null}
function nativeWreckPoint(system,pos){return V.add(pos,nativeWreckCharts[system].offset)}
function placeNativeWreckChart(){
 for(const [name,x,z,yaw] of nativeWreckCharts[p.system].ports){
  const port=laneRoutePort(name);if(!port)continue;
  port.pos=nativeWreckPoint(p.system,[x,0,z]);
  if(port.kind!=='station'||nativeWreckCharts[p.system].orientStations)port.yaw=yaw*Math.PI/180;
  const known=p.localDiscoveries?.[locationKey(port)];if(known)known.position=port.pos.slice();
 }
}
// The original solar-object rotation is Rz · Ry · Rx. Original fighter noses
// point down −Z and Rook's point down +Z. Transform the nose and canopy up
// vector together so a rolled wreck keeps the same side facing the pilot.
function solarWreckAttitude(angles,reflectEast){
 const [x,y,z]=angles.map(degrees=>degrees*Math.PI/180);
 const sx=Math.sin(x),cx=Math.cos(x),sy=Math.sin(y),cy=Math.cos(y),sz=Math.sin(z),cz=Math.cos(z);
 const east=reflectEast?-1:1;
 const nose=[-east*(cz*sy*cx+sz*sx),cz*sx-sz*sy*cx,-cy*cx];
 const up=[east*(cz*sy*sx-sz*cx),sz*sy*sx+cz*cx,cy*sx];
 const yaw=Math.atan2(nose[0],nose[2]),pitch=Math.asin(clamp(nose[1],-1,1));
 const level=V.basis(yaw,pitch);
 return [pitch,yaw,Math.atan2(-V.dot(up,level[0]),V.dot(up,level[1]))];
}
function placeOuterWrecks(restore,arrival){
 const surveys=frontierSurveys[p.system],native=nativeWreckCharts[p.system];
 if(!surveys||(!native?.campaignWrecks&&p.slot!=='free'&&p.chapter<13))return;
 if(native?.needs&&!p[native.needs])return;
 if(p.system==='Honshu'&&!chartedHeartwater())return;
 // A contract accepted on the older chart is flown on that chart.
 if(!chartedOuterWrecks()&&native?.ports.length&&(p.mission&&!(p.system==='Kepler'&&asterCivilianFlight())||native.legacyPort&&p.port===native.legacyPort))return;
 if(!chartedOuterWrecks()&&(p.system==='Omicron Beta'&&p.mission||['Omega-7','Omega-11'].includes(p.system)&&(p.mission||p.port===sys().planet)))return;
 if(!chartedOuterWrecks()&&restore&&p.loc&&!p.port&&!arrival)return;
 const charts=p.outerWreckSurveys??={};
 // Keep a saved pilot beside the same hull surface until the next clean visit.
 const legacyPose=charts[p.system]===true&&restore&&p.loc&&!p.port&&!arrival;
 const solarPose=native?.solarAttitude&&!legacyPose;
 charts[p.system]=solarPose?2:true;
 if(p.system==='Omicron Theta')placeThetaPatrolChart(restore,arrival);
 if(chartedWalker())placeWalkerChart(restore,arrival);
 if(chartedFurnace())placeFurnaceChart(restore,arrival);
 if(p.system==='Omicron Beta')placeFinchChart(restore,arrival);
 if(native){placeNativeWreckChart();native.place?.(restore,arrival)}
 placeBerylExtractors(restore,arrival);
 placeDriftYards(restore,arrival);
 placeHavenRemains(restore,arrival);
 for(const [index,site] of surveys.entries()){
  if(site.needs&&!p[site.needs])continue;
  if(site.search){
   const socket=nativeWreckPoint(p.system,site.search.start);
   add('waypoint','Watch repeater '+(index+1),V.add(socket,[0,-165,0]),{channelLamp:true,oreAid:true,scale:8,r:16});
  }
  const model=Models.names.indexOf(site.hull);
  const [pitch,yaw,roll]=solarPose?solarWreckAttitude(site.angles,native.reflectEast):site.angles.map(n=>n*Math.PI/180);
  const wreck=addBurialShip(site.name,chartedFurnace()?furnacePoint(site.pos):native?nativeWreckPoint(p.system,site.pos):site.pos.slice(),model,index+1,site.gun||site.turret?.[0]||site.cargo?.[0],{outerWreck:true,wreckFuseDamage:native?.wreckFuseDamage,podPaint:site.podPaint,fixedTurrets:site.fixedTurrets,walkerWreck:chartedWalker(),scale:site.scale||pilotHullScale,pitch,yaw,roll});
  if(site.legacy){
   const oldKey=locationKey({entry:p.system+'/'+site.legacy});
   if(p.localDiscoveries?.[oldKey]){
    const known=p.localDiscoveries[oldKey];
    p.localDiscoveries[locationKey(wreck)]={...known,name:site.name,position:wreck.pos.slice()};
    delete p.localDiscoveries[oldKey];
   }
   const oldNote=JSON.stringify(['wreck',[p.system,site.legacy]]);
   if(p.notebook?.[oldNote]){
    observeContact(wreck,p.notebook[oldNote].source||'Survey log');delete p.notebook[oldNote];
   }
  }
 }
}
function outerWreckManifest(wreck,gunLot){
 const site=wreckSurveySite(wreck);
 if(wreck.sableWatch||wreck.sternReckoning||wreck.walkerWreck||nativeWreckCharts[wreck.system||p.system]||['Omicron Beta','Omega-11'].includes(wreck.system||p.system)){
  const lots=[];
  if(site.gun){
   const recovered=site.legacy&&p.discovered?.[(wreck.system||p.system)+'/'+site.legacy];
   lots.push(gunLot(site.gun,recovered?1:site.gunCount||2));
  }
  if(site.turret)lots.push(gunLot(...site.turret));
  if(site.pods){
   for(const [bay,count] of site.pods.entries())lots.push({name:site.cargo[0],kind:'freight',count,bay});
  }else if(site.cargo)lots.push({name:site.cargo[0],count:site.cargo[1],kind:'freight'});
  if(site.warheads)lots.push({name:'Null Letter warheads',count:site.warheads,kind:'warheads'});
  // Append to the manifest. Old saves use the slot number as the claim bit.
  for(const [key,count,socket] of site.ordnance||[]){
   const [type,id]=key.split('/');
   const cartridge=type==='launcher'?'launcher/'+U.secondaries.findIndex(g=>g.registry===id):key;
   const item=cartridges.get(cartridge);
   lots.push({name:item.spec.name,kind:'mount',cartridge,count:1,socket},{name:item.name,kind:'rounds',cartridge,count});
  }
  if(wreck.sableWatch||wreck.sternReckoning||nativeWreckCharts[wreck.system||p.system]?.individualFittings){
   return lots.flatMap(lot=>Number.isInteger(lot.index)
    ?Array.from({length:lot.count},(_,i)=>({...lot,count:1,mountSlot:!U.guns[lot.index].turret&&site.gunMounts?.[i]||i})):lot);
  }
  return lots;
 }
 if(site.legacy){
  const prior=p.discovered?.[(wreck.system||p.system)+'/'+site.legacy];
  return [gunLot(site.gun,prior?1:2),gunLot('Gunslinger Mk I Turret',1),{name:'Null Letter warheads',count:10,kind:'warheads'}];
 }
 const lots=[gunLot(site.gun,2),gunLot('Flashpoint Turret',4)];
 if(site.freight)lots.push({name:'Artifacts',count:site.freight,kind:'freight'});
 return lots;
}
function placeOuterWreckFields(){
 if(p.system==='Hokkaido'){placeHokkaidoClouds();return}
 if(chartedWalker()){placeWalkerFields();return}
 if(chartedFurnace()){placeFurnaceFields();return}
 const fields=p.system==='Omicron Beta'?[finchCloud]:frontierSurveys[p.system];
 for(const site of fields){
  if(site.interference){
   const {pos,r,loss,edge}=site.interference;
   hazardZones.push({name:'Local signal loss',kind:'sensor interference',hiddenChart:true,pos:nativeWreckPoint(p.system,pos),r,loss,edge});
  }
  if(site.radiation)hazardZones.push({name:'Radioactive scrap',kind:'radiation',pos:nativeWreckPoint(p.system,site.radiation.pos),r:site.radiation.r,dose:site.radiation.dose});
  if(!site.field)continue;
  const angle=(site.angle||0)*Math.PI/180;
  const bounds={name:site.field,pos:site.center,axes:site.axes,r:Math.max(...site.axes),cos:Math.cos(angle),sin:Math.sin(angle)};
  const field={...bounds,axes:site===finchCloud?site.axes:site.axes.map(n=>n-2000)};
  hazardZones.push({...bounds,kind:'nebula',color:site.color||(site.dose?'#28503c':'#aac8ff'),visibility:site.fog,cloudScatter:true,pockets:site.pockets||[],surveyField:field,site});
  if(site.dose)hazardZones.push({...bounds,kind:'radiation',dose:site.dose,exclusions:site===finchCloud?[finchCloud.pockets[0]]:undefined});
  if(site===finchCloud)hazardZones.push({name:'Berth shielding',kind:'radiation',...finchCloud.pockets[0],dose:.012});
 }
 world=world.filter(e=>!e.outerRockCell);flight.outerRockCell=null;flight.outerRockCells=new Set();
}
function updateFinchDrift(dt){
 const pos=flight.pos;
 if(!zoneDepth({pos:finchCloud.center,axes:finchCloud.axes,cos:1,sin:0},pos)||insideFinchClearing(pos,0)){
  if(flight.finchDrift){world=world.filter(e=>!e.finchDrifter);delete flight.finchDrift}
  return;
 }
 const previous=flight.finchDrift||[],pieces=driftingFragments(previous.slice(),dt,'Gloaming Shelf',10,150,10,2);
 for(const [i,piece] of pieces.entries()){
  if(previous[i]===piece){
   if(piece.entity){piece.entity.pos=piece.pos;piece.entity.shelfPitch=piece.roll}
   continue;
  }
  if(previous[i]?.entity)previous[i].entity.dead=true;
  if(insideFinchClearing(piece.pos,piece.size)||world.some(e=>!e.dead&&['planet','station','wreck','gate','hole','rock'].includes(e.kind)&&dist(e.pos,piece.pos)<e.r+piece.size+4))continue;
  const rich=seeded(finchCloud.field+'/'+piece.pos.join('/'))()<.5;
  piece.entity=add('rock',rich?'Drifting culture nodule':'Drifting husk',piece.pos,{finchDrifter:true,organicStone:true,model:(i+3*piece.cycle)%24,
   r:piece.size,scale:piece.size,yaw:piece.yaw,shelfPitch:piece.roll,ore:rich?1:0,good:'Alien Organisms'});
 }
 flight.finchDrift=pieces;
}
// Relative positions come from the four retail asteroid cube stencils. A cell
// keeps its own orientation, wear and cleared stones across approaches.
const outerRockOffsets=[[.6,.2,-.2],[.2,.8,.3],[.4,-.7,-.2],[-.3,-.3,.8],[-.2,-.1,-.6],[-.7,.4,-.4],[-.6,-.8,.7],[.8,.5,.5],[.5,-.3,-.8],[-.1,-.3,.8],[.7,.4,-.4],[-.8,-.3,.5]];
const outerRockSizes={ice:[[1,40],[2,80],[3,40],[5,80]],metal:[[0,10],[1,60],[2,60],[3,30],[4,60],[5,60]],
 amber:[[0,90],[1,60],[2,200],[3,30],[4,60],[6,10]],green:[[0,90],[1,60],[2,200],[3,30],[4,90],[6,30],[7,10]],
 fragment:[[0,10],[1,60],[2,10],[3,30],[4,90],[5,60]],'south fragment':[[0,10],[1,30],[2,10],[3,30],[4,90],[5,60]],
 'furnace lava':[[1,30],[8,10],[9,30],[10,10],[11,30]],
 'dry silver':[[1,60],[2,10],[3,30],[4,90],[5,60]],'dry copper':[[0,60],[1,30],[3,30],[4,90],[5,10]],
 lava:[[0,10],[1,90],[2,30],[3,10],[4,30],[5,60]],ore:[[0,90],[1,60],[2,60],[3,30],[4,90],[5,60]],
 finch:[[0,90],[1,60],[2,200],[3,30],[4,90],[6,10]]};
function updateOuterWreckFields(){
 const grid=flight.pos.map(n=>Math.floor(n/400)),lavaGrid=chartedFurnace()?flight.pos.map(n=>Math.floor(n/300)):null;
 const key=grid.join('/')+(lavaGrid?' '+lavaGrid.join('/'):'');
 if(flight.outerRockCell===key)return;
 flight.outerRockCell=key;
 const active=new Set(),previous=flight.outerRockCells||new Set();
 const solids=world.filter(e=>isWalkerRig(e)||e.walkerBuilding||e.shelfBattery||e.finchOutcrop||e.walkerOutcrop||['planet','station','gate','hole','wreck','lane'].includes(e.kind));
 for(const zone of hazardZones){
  if(!zone.surveyField||dist(flight.pos,zone.pos)>zone.r+zone.site.reach)continue;
  const site=zone.site,size=site.cell||400,origin=size===300?lavaGrid:grid,depth=Math.ceil(site.reach/size);
  for(let dx=-depth;dx<=depth;dx++)for(let dy=-depth;dy<=depth;dy++)for(let dz=-depth;dz<=depth;dz++){
   const cell=[origin[0]+dx,origin[1]+dy,origin[2]+dz],center=cell.map(n=>(n+.5)*size);
   if(dist(center,flight.pos)>site.reach||!zoneDepth(zone.surveyField,center))continue;
   const id=site.field+'/'+cell.join('/');active.add(id);
   if(previous.has(id))continue;
   const rand=seeded(id);if(rand()<site.empty)continue;
   if(site.gas){seedWalkerGas(site,id,center,solids);continue}
   const turn=Math.floor(rand()*4)*Math.PI/2,cos=Math.cos(turn),sin=Math.sin(turn);
   for(const [index,diameter] of outerRockSizes[site.pattern]){
    const [x,y,z]=outerRockOffsets[index],pos=V.add(center,[(cos*x-sin*z)*size/2,y*size/2,(sin*x+cos*z)*size/2]);
    const stone=id+'/'+index,r=diameter/2,model=Math.floor(rand()*24),yaw=rand()*6.28,pitch=rand()*6.28,roll=rand()*6.28;
    if(site.cell&&furnaceClearing(site,pos,r)||site.radius&&insideWalkerClearing(site,pos,r)||p.spireMined?.[stone]||site===finchCloud&&insideFinchClearing(pos,r)||solids.some(e=>dist(e.pos,pos)<e.r+r+65))continue;
    add('rock',site.field+(site.pattern==='ice'?' ice crystal':' fragment'),pos,{outerRockCell:id,spireStone:stone,fieldRock:true,
     r,scale:r,model,yaw,shelfPitch:pitch,roll,spin:0,ore:0,walkerGeology:site.cell?(site.lava?'lava':'ore'):site.radius?site.pattern:undefined,good:site.ore,ice:site.pattern==='ice',organicStone:!!site.dose});
   }
  }
 }
 if(previous.size)world=world.filter(e=>!e.outerRockCell||active.has(e.outerRockCell));
 flight.outerRockCells=active;
}
