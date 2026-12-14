'use strict';

// The published coast chart increases east to the pilot’s left on the inbound
// factory line. Reflect the chart once when converting it into flight space.
const azurePoint=(x,y,z)=>[-x,y,z];
const azurePorts=[
 ['Kyushu',34256,-43455,0],['Tsushima Depot',-28893,-40238,120],['Battleship Asahi',-90564,18235,50],
 ['Nansei Research Complex',-37176,-1689,0],['Kagoshima Depot',73859,-13463,0],
 ['gate:New Tokyo',83793,-40759,90],['gate:Tau-29',-93117,18765,-50],['hole:Tau-23',-69307,-28435,-90],
 ['hole:Hokkaido',24405,-78369,180],['hole:New Tokyo',80560,-21804,90],['hole:Shikoku',78936,-3074,40]
].map(([name,x,z,yaw])=>[name,-x,z,-yaw]);
const azureLanes=[
 {from:'gate:Tau-29',to:'Tsushima Depot',rings:[[-90483,16692],[-84954,11624],[-79425,6557],[-73896,1489],[-68367,-3578],[-62838,-8646],[-57309,-13714],[-51780,-18781],[-46251,-23849],[-40722,-28916],[-35193,-33984],[-29664,-39051]]},
 {from:'Tsushima Depot',to:'Kyushu',rings:[[-27084,-40080],[-19584,-40159],[-12085,-40238],[-4585,-40317],[2914,-40396],[10414,-40475],[17914,-40554],[25413,-40633],[32913,-40712]]},
 {from:'Kyushu',to:'gate:New Tokyo',rings:[[35807,-40765],[43307,-40765],[50807,-40765],[58307,-40765],[65807,-40765],[73307,-40765],[80807,-40765]]}
];
for(const lane of azureLanes)lane.rings=lane.rings.map(([x,z])=>[-x,z]);
const azureRelayCourses=['gate:Tau-29 → Tsushima Depot','Tsushima Depot → Kyushu'];
const vesperFix=azurePoint(-37315,0,-46516),vesperCenter=azurePoint(-37315,-4100,-63000),vesperPole=V.basis(.54,.37,.35),azureRing=azurePoint(34289,0,-41269);
const azureSuns=[{pos:azurePoint(-8626,0,-3265),radius:2000,atmosphere:12000,lethalRadius:11000},
 {pos:azurePoint(19166,5000,18945),radius:1000,atmosphere:12000,lethalRadius:11000}];
function placeAzureSurvey(){
 placeSurveyPorts(azurePorts);
 const coast=laneRoutePort('Kyushu');coast.r=coast.scale=2000;coast.landingRing=azureRing.slice();coast.texture='terran';
 placeChartedPlanet(coast,45000,.66,-.21);
 // An airborne pilot saved below the traffic plane may occupy the new globe.
 // Keep their previous orbit until a safe reload, landing or sector change.
 const saved=p.loc?.pos;
 if(!p.azureLowerOrbit&&!p.port&&saved?.length===3&&dist(saved,coast.pos)<=coast.r+pilotModelRadius()+5){
  coast.pos=V.sub(coast.landingRing,V.mul(coast.orbitalChart.axis,coast.r+920));
 }else p.azureLowerOrbit=1;
 add('planet','Vesper',vesperCenter.slice(),{gasGiant:true,polarBasis:vesperPole,texture:'amethyst',r:10800,scale:10800,spin:.65});
}
function placeAzureClouds(){
 for(const [i,star] of azureSuns.entries())hazardZones.push({name:i?'Harbour companion':'Harbour sun',kind:'stellar atmosphere',pos:star.pos,r:star.atmosphere,star});
 const clouds=[['Western ferry drift',[-63748,0,-6906],[20000,8000,35000],5,.5],
 ['Eastern ferry drift',[69517,0,7090],[25000,8000,40000],-25],['Lotus veil',[15229,0,-72650],[25000,20000,45000],90,.7]];
 for(const [name,pos,axes,azimuth,loss] of clouds){
  const a=(chartedOuterWrecks()?azimuth:-azimuth)*Math.PI/180;
  const bounds={name,pos:azurePoint(...pos),axes,r:Math.max(...axes),cos:Math.cos(a),sin:Math.sin(a)};
  hazardZones.push({...bounds,kind:'mist'});
  if(loss&&chartedOuterWrecks())hazardZones.push({...bounds,kind:'sensor interference',loss,hiddenChart:true});
 }
 const rand=seeded('Azure Coast outer ferry drift'),entry=expeditionPortal('hole','Tau-23'),relay=gridRing([azureRelayCourses[0],6]);
 const side=V.unit(V.cross([0,1,0],V.sub(relay.pos,entry.pos)));
 for(let i=0;i<120;i++){
  const angle=rand()*Math.PI*2,r=7+rand()**2*67,d=290+rand()**1.4*3450;
  const pos=V.add(V.mix(entry.pos,relay.pos,rand()),V.add(V.mul(side,d*Math.cos(angle)),[0,d*Math.sin(angle),0]));
  if(dist(pos,entry.pos)>1000&&dist(pos,relay.pos)>900)
   add('rock','Ferry drift fragment',pos,{r,scale:r,fieldRock:true,spin:rand()*.02,yaw:rand()*6,model:i%16,ore:2,good:'Copper'});
 }
}
function azureEntry(s){
 const r=s.azureFlight;
 if(!r.course||s.route>=2)return null;
 return gridRing([azureRelayCourses[s.route],s.route===0?6:0]);
}
function azureObjective(s){
 if(!s.azureFlight.course)return expeditionShip('kade');
 return azureEntry(s)||krellPort();
}
function resumeAzureCourse(s){
 // At the capital the Vesper call cannot fire. Send an early arrival
 // back to the outstanding relay. The first harbour relay itself is
 // within the Vesper radius, so the approach also works after a reload.
 delete s.azureFlight.waiting;
 if(s.route>=2)s.route=1;
 selectExpedition();
 notify(!s.azureFlight.course?'Stay with Kade for the ferry frequency.':
  s.route?'Vesper missed · return to the harbour relay at Willow Landing.':
  'Vesper missed · join the marked factory relay.');
 save();
}
function updateAzureFlight(s){
 const r=s.azureFlight,kade=expeditionShip('kade');
 queueFlightOrders(r,'azureArrival');
 if(!r.course&&r.heard.includes('azureArrival')){r.course=true;selectExpedition();save()}
 if(r.course&&!r.outer&&kade&&dist(kade.pos,expeditionPortal('hole','Tau-23').pos)>=15000){
  r.outer=true;queueFlightOrders(r,'azureWake');save();
 }
 if(r.outer&&!r.tides&&dist(flight.pos,vesperFix)<=15000){r.tides=true;queueFlightOrders(r,'coast');save()}
 if(!r.tides&&!transit&&(r.waiting||s.route>=2))resumeAzureCourse(s);
 if(r.tides&&!r.harbour&&dist(flight.pos,chartOrigin(krellPort()))<=5000){
  r.harbour=true;queueFlightOrders(r,'azureHorizon','azureClear');sound('reward');save();
 }
 playFlightOrders(r,krellTalk,azureClipSeconds);
 if(r.heard.includes('azureClear')&&r.harbour){
  const port=krellPort(),waiting=r.waiting;delete r.waiting;finishExpeditionLeg();if(waiting)maneuver('dock',port);
 }
}
function holdAzureBerth(s,e){
 if(!inInteractionRange(e,flight.pos))return false;
 flight.auto=null;flight.throttle=0;flight.charge=0;flight.cruise=false;
 const r=s.azureFlight;
 if(!r.tides){resumeAzureCourse(s);return true}
 if(!r.waiting){r.waiting=true;notify('Holding at the orbital ring for Kade.');save()}
 return true;
}
const azureClipSeconds={azureArrival:5.68,azureWake:5.52,coast:6.1,azureHorizon:6.32,azureClear:6.32};

const vesperRingBands=[[1.60,1.64,.34],[1.66,1.78,.55],[1.80,1.93,.69],[1.94,2.03,.76],[2.065,2.11,.62],[2.12,2.25,.54],[2.27,2.34,.39],[2.37,2.40,.29]];
function vesperRingMesh(segments,first=0,end=segments){
 const mesh={p:[],c:[],n:[],e:[]},light=V.unit(V.sub(azureSuns[0].pos,vesperCenter));
 const localLight=vesperPole.map(axis=>V.dot(axis,light));
 for(const [inner,outer,brightness] of vesperRingBands){
  const color=(a,r)=>{
   // The cylindrical shadow from the primary falls behind the planet.
   const along=r*(Math.cos(a)*localLight[0]+Math.sin(a)*localLight[2]);
   const distance=Math.sqrt(Math.max(0,r*r-along*along));
   const night=along<0?smoothStep(clamp((distance-.94)/.12,0,1)):1;
   const tone=(.22+.78*night)*brightness*(.88+.12*Math.cos((r-inner)*82));
   return [tone*1.04,tone*.91,tone*.86];
  };
  for(let i=first;i<end;i++){
   const a=i*2*Math.PI/segments,b=(i+1)*2*Math.PI/segments;
   for(const [r,t] of [[inner,a],[outer,b],[outer,a],[inner,a],[inner,b],[outer,b]]){
    mesh.p.push(r*Math.cos(t),0,r*Math.sin(t));mesh.n.push(0,1,0);mesh.c.push(...color(t,r));mesh.e.push(.3);
   }
  }
 }
 return mesh;
}
function drawVesperRings(e,r){
 const segments=r.gl?144:64;
 if(r.gl){
  r.mesh('vesper-ice-rings-'+segments,()=>vesperRingMesh(segments),e.pos,e.r,e.polarBasis,15);return;
 }
 // Canvas paints whole objects in depth order. Give each ring arc its
 // own depth so the globe occults the rear arcs when viewed obliquely.
 for(let first=0;first<segments;first+=4){
  const angle=(first+2)*Math.PI*2/segments;
  const midpoint=mountToWorld([2*Math.cos(angle),0,2*Math.sin(angle)],e.pos,e.polarBasis,e.r);
  r.mesh('vesper-arc-'+first,()=>vesperRingMesh(segments,first,first+4),e.pos,e.r,e.polarBasis,15,'#ffffff',null,0,null,midpoint);
 }
}
function settleAzureAccord(){
 setCampaignStandings([['Kusari State Police',30],['Kusari Naval Forces',30],['Outcasts',0],['Rheinland Military',-80],['Rheinland Police',-80]],'Hasumi’s ferry dispatch');
}
function setCampaignStandings(standings,reason){
 p.reputationEvents??=[];
 for(const [faction,value] of standings){
  const amount=value-factionStanding(faction);p.rep[faction]=value;
  if(amount)p.reputationEvents.unshift({faction,amount,reason});
 }
 p.reputationEvents.length=Math.min(20,p.reputationEvents.length);
}
