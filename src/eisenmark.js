'use strict';

const eisenmarkPorts=[
 ['New Berlin',53632,12557,45],['The Ring',54072,5459,180],['Oder Shipyard',51437,5459,0],
 ['Bonn Station',-43863,11637,20],['Dortmund Station',-6779,-48007,180],['Essen Station',-4622,-47973,90],
 ['Brandenburg Border Station',-1187,44589,-45],['Kreuzberg Depot',-51380,-27967,0],
 ['gate:Hamburg',1285,-95773,180],['gate:Stuttgart',-91648,18938,-80],['gate:Frankfurt',92421,-16577,110],
 ['gate:Dresden',-825,92878,0],['hole:Hamburg',-55211,-64708,180],['hole:Dresden',-27572,57524,0],
 ['hole:Sigma-13',28710,21099,-155]
];
const eisenmarkLanes=[
 {from:'Bonn Station',to:'gate:Stuttgart',rings:[[-44697,10984],[-52091,12239],[-59485,13494],[-66880,14750],[-74274,16005],[-81668,17260],[-89062,18515]]},
 {from:'Bonn Station',to:'Brandenburg Border Station',rings:[[-42920,11427],[-36983,16010],[-31046,20593],[-25108,25176],[-19171,29759],[-13234,34341],[-7297,38924],[-1360,43507]]},
 {from:'gate:Dresden',to:'Brandenburg Border Station',rings:[[-820,90317],[-787,82817],[-755,75317],[-722,67817],[-689,60318],[-656,52818],[-624,45318]]},
 {from:'Bonn Station',to:'Dortmund Station',rings:[[-43169,9976],[-39103,3674],[-35036,-2628],[-30970,-8930],[-26904,-15232],[-22837,-21534],[-18771,-27836],[-14705,-34138],[-10638,-40440],[-6572,-46742]]},
 {from:'gate:Hamburg',to:'Dortmund Station',rings:[[1083,-93469],[-42,-86054],[-1167,-78639],[-2293,-71224],[-3418,-63809],[-4544,-56394],[-5669,-48979]]},
 {from:'New Berlin',to:'gate:Frankfurt',rings:[[52909,8597],[59224,4551],[65540,505],[71855,-3541],[78170,-7587],[84485,-11633],[90800,-15679]]},
 {from:'New Berlin',to:'Brandenburg Border Station',rings:[[50478,10044],[44257,14234],[38036,18423],[31815,22613],[25595,26802],[19374,30992],[13153,35181],[6932,39371],[711,43560]]},
 {from:'New Berlin',to:'Essen Station',rings:[[50769,8316],[44038,1690],[38714,-3592],[33390,-8875],[28065,-14157],[22741,-19439],[17416,-24721],[12092,-30003],[6768,-35285],[1443,-40567],[-4819,-46787]]}
];
const eisenmarkSun={name:'Eisenmark primary',pos:[0,0,0],radius:1000,atmosphere:12000,lethalCenter:[0,0,0],lethalRadius:11000};
const eisenmarkFields=[
 ['West breaker field',[-53439,0,-39152],[30000,15000,50000],-30],
 ['East rolling mills',[49595,0,-46704],[25000,10000,35000],45],
 ['South reclamation',[-39446,0,54359],[30000,10000,35000],65],
 ['Slag coast',[33830,0,53036],[30000,10000,35000],0]
];
function chartedEisenmark(){return p.system==='New Berlin'&&!!p.eisenmarkSurvey&&p.mission?.kesselRevision!==1}
function placeEisenmark(){
 placeSurveyPorts(eisenmarkPorts);placeEisenmarkIndustry();
 const capital=laneRoutePort('New Berlin');
 capital.r=capital.scale=3000;capital.texture='terran';capital.landingRing=[51956,0,9796];
 placeChartedPlanet(capital,58000,.81,-.31);
 add('planet','Kiln Moon',[54927,0,-2336],{r:1000,scale:1000,texture:'ice',uninhabited:true,spin:.72,polarBasis:V.basis(0,.28,-.17)});
 const traffic=world.filter(e=>e.kind==='traffic'&&!e.mission);
 for(const [i,e] of traffic.entries()){
  const port=laneRoutePort(eisenmarkPorts[1+i%7][0]);
  e.home=V.add(port.pos,e.pos);e.pos=e.home.slice();
 }
 // Rocks belong to the surveyed belts. Leave the industrial shipping approaches clear.
 const random=seeded('Eisenmark quarry leases');
 for(const [i,e] of world.filter(e=>e.kind==='rock').entries()){
  const [,center,axes,degrees]=eisenmarkFields[i%eisenmarkFields.length],angle=random()*2*Math.PI;
  const radius=.08+.72*Math.sqrt(random()),yaw=degrees*Math.PI/180;
  const x=axes[0]*radius*Math.cos(angle),z=axes[2]*radius*Math.sin(angle);
  e.pos=V.add(center,[x*Math.cos(yaw)-z*Math.sin(yaw),(random()-.5)*axes[1]*.4,x*Math.sin(yaw)+z*Math.cos(yaw)]);
 }
}
function placeEisenmarkFields(){
 hazardZones=[{kind:'stellar atmosphere',name:eisenmarkSun.name,pos:eisenmarkSun.pos,r:eisenmarkSun.atmosphere,star:eisenmarkSun}];
 for(const [i,pos] of eisenmarkHotSpots.entries())hazardZones.push({kind:'radiation',name:'Tailings quarantine '+(i+1),pos,r:6000,dose:3});
 for(const [name,pos,axes,degrees] of eisenmarkFields){
  const angle=degrees*Math.PI/180;
  hazardZones.push({kind:'dust',name,pos,axes,cos:Math.cos(angle),sin:Math.sin(angle),color:'#564c43',r:Math.max(...axes),visibility:19000});
 }
}
// The receiving desk numbers the entire survey. A missing endpoint
// must not renumber the next line. Keep gridIndex local for routing.
function numberEisenmarkLine(chart,entry){
 let first=1;
 for(const line of eisenmarkLanes){
  if(line===chart)break;
  first+=line.rings.length;
 }
 // An intermediate relay normally accepts both directions. The border
 // crossing reserves one for inbound traffic, even on a reverse approach.
 const inbound=expeditionLeg()==='kesselCapital'&&eisenmarkInboundRelay();
 for(const id of entry.gridRings){
  const relay=getE(id);
  relay.eisenmarkRing=first+relay.gridIndex;
  let line=relay.name.split(' · ')[0];
  if(relay===inbound)line='To '+laneRoutePort(chart.from).name;
  else if(relay.throughRelay)line=line.replace(' → ',' ↔ ');
  relay.name=line+' · relay '+relay.eisenmarkRing;
 }
}
function eisenmarkInboundRelay(){return gridRing(['New Berlin → Brandenburg Border Station',3])}

// Mission Ten places the naval inspection wall on station five seconds after
// the lone ship crosses. These orientations are local to the formation.
function moorEisenmarkShip(role,name,type,pos,basis){
  const gunboat=type==='gunboat',flag=type==='battleship',scale=flag?68:gunboat?25:43;
  return kesselActor(role,name,flag?36:37,pos,flag?6200:gunboat?1550:2450,{eisenmarkWatch:true,capital:true,
   gunboat,veilFlagship:flag,kesselCapital:!gunboat,retaliating:!!(expeditionState().eisenmarkApproach||expeditionState().eisenmarkInspection||expeditionState().forgeConvoy)?.challenged,faction:'Rheinland Military',vesselClass:'Directorate '+type,
   r:flag?173:gunboat?60:88,scale,gunIndex:reliefGunIndex(true),yaw:Math.atan2(basis[2][0],basis[2][2]),
   pitch:Math.asin(basis[2][1]),roll:Math.atan2(basis[0][1],basis[1][1])});
 }
function buildEisenmarkWatch(){
 const wall=cameraBasis([-.0199,-.8476,-.0575,.5272]),cruiser=cameraBasis([.0078,.9409,.0276,-.3375]);
 const slots=[[0,0,0],[150,0,0],[-150,0,0],[0,150,0],[150,150,0],[-150,150,0]];
 for(const [i,slot] of slots.entries())moorEisenmarkShip('customsWall'+i,'Customs gunboat '+(i+1),'gunboat',mountToWorld(slot,[49919,300,8852],wall,1),wall);
 moorEisenmarkShip('customsPort','IDS Tallow','cruiser',[51600,400,9600],cruiser);
 moorEisenmarkShip('customsStarboard','IDS Lintel','cruiser',[51900,400,9350],cruiser);
 moorEisenmarkShip('customsFlag','IDS Cinder Bell','battleship',[52083,0,7647],cameraBasis([.0088,-.8222,.011,.569]));
}
function clearEisenmarkApproach(s){
 s.phase='berth';s.eisenmarkApproach.cleared=true;queueExpedition('house');selectExpedition();save();
}
function updateEisenmarkApproach(s,dt){
 if(mode!=='flight')return;
 const approach=s.eisenmarkApproach;
 if(!s.eisenmarkCheckpoint){save();s.eisenmarkCheckpoint=JSON.parse(JSON.stringify(p));save()}
 approach.elapsed+=dt;
 if(!approach.deployed&&approach.elapsed>=5){
  approach.deployed=true;s.phase='lane';buildEisenmarkWatch();selectExpedition();save();
 }
 if(!approach.cleared&&approach.elapsed>=8&&dist(flight.pos,eisenmarkInboundRelay().pos)>8000)clearEisenmarkApproach(s);
 if(approach.elapsed>=45&&!approach.warned){
  approach.warned=true;queueExpedition('house');notify('Receiving window · reach the Eisenmark landing ring');save();
 }
 speakExpedition();
 if(approach.elapsed>=185){
  approach.failed=true;transit=null;flight.auto=null;flight.throttle=0;save();mode='dead';deathPage();
 }
}
function eisenmarkOrders(s){
 const approach=s.eisenmarkApproach;
 const instruction=s.phase==='start'?'Hold the inbound heading.':approach.cleared?'Land at the Eisenmark receiving ring.':'Couple to relay 50 on the capital-bound side.';
 const detail=approach.deployed?'Receiving window · '+Math.max(0,Math.ceil(185-approach.elapsed))+' s':'Waiting for the capital approach frequency.';
 if(transit?.lane)return ['Ride the inbound lane to Eisenmark.',detail];
 return [instruction,approach.deployed?detail+' · N → F3':detail];
}

const eisenmarkHotSpots=[[-37983,0,-45726],[-46774,0,-67260]];
// The lights mark the charted quarantine perimeter even after the wreck is stripped.
const eisenmarkBuoys=[
 [-38765,-51782],[-37693,-51581],[-36456,-51341],[-35530,-50706],[-34486,-50018],[-33865,-49086],[-33171,-48053],[-32948,-46988],
 [-32688,-45748],[-32903,-44682],[-33134,-43442],[-33791,-42430],[-34447,-41445],[-35418,-40792],[-36423,-40116],[-37566,-39881],
 [-38748,-39649],[-39942,-39877],[-41064,-40106],[-42122,-40798],[-43042,-41428],[-43712,-42403],[-44579,-44406],[-44832,-45722],
 [-44614,-46828],[-44366,-48043],[-43757,-48966],[-43079,-50024],[-42103,-50672],[-41119,-51338],[-39982,-51555],[-44340,-43408],
 [-46775,-73329],[-45628,-73105],[-44475,-72887],[-43515,-72230],[-42491,-71552],[-41852,-70609],[-41165,-69600],[-40928,-68456],
 [-40716,-67281],[-40855,-66134],[-41187,-64948],[-41725,-63964],[-42475,-62986],[-43439,-62258],[-44424,-61667],[-45530,-61352],
 [-46754,-61203],[-47875,-61337],[-49091,-61682],[-50067,-62177],[-51050,-62984],[-51821,-63893],[-52349,-64936],[-52692,-66059],
 [-52814,-67245],[-52712,-68345],[-52382,-69564],[-51852,-70496],[-51065,-71524],[-50209,-72178],[-49108,-72836],[-48025,-73114]
];
const eisenmarkWorks={
 'works':[
  [53347,0,4670,30,0,0],[52872,0,4329,60,0,0],[52651,0,4328,-60,0,0],[52175,0,4671,-30,0,0],
  [52172,0,6254,-150,0,0],[52649,0,6580,-120,0,0],[53338,0,6244,150,0,0],[52867,0,6580,120,0,0],
  [-7269,0,-48511,180,0,0],[-4243,-155,-47428,180,0,0],[-3993,-155,-47430,180,0,0]
 ],
 'tank bank':[
  [52762,0,4134,0,0,0],[52755,0,6775,0,0,0],[-51244,-42,-27967,90,0,0],[-51516,-42,-27967,90,0,0]
 ],
 'tank rack':[
  [-7269,-190,-48512,0,0,0],[-7269,-190,-48257,0,0,0],[-7273,-190,-48009,0,0,0],[-7273,-190,-47756,0,0,0]
 ],
 'single rack':[
  [-44491,0,12328,0,0,0],[-44369,0,12515,0,0,0],[-44248,0,12708,0,0,0]
 ],
 'office ruin':[
  [-52041,-500,-7737,50,30,10],[-51282,-750,-7413,90,-5,0],[42143,-200,31864,0,0,0]
 ],
 'single rack ruin':[
  [-38602,-242,-66118,0,0,160],[-38374,-300,-66113,25,20,0],[-38310,-300,-66128,180,0,0],[47520,200,-26825,30,30,90],
  [21248,0,32206,0,0,0],[10072,-146,48684,0,40,0],[10111,-170,48582,-80,-30,0],[-34392,300,46152,40,40,40]
 ],
 'tank bank ruin':[
  [59247,-200,-24434,6,4,106],[50492,-350,-44908,35,30,50],[43400,200,47541,3,30,30],[-26468,0,54869,40,40,40],
  [-26666,44,54722,-40,-40,-140],[-51380,0,-27967,0,0,0]
 ],
 'habitat ruin':[
  [30128,-350,-42923,10,0,20],[-13873,0,48177,0,-80,0],[-13556,100,47730,20,110,170]
 ]
};
function placeEisenmarkIndustry(){
 const rad=Math.PI/180;
 const names={works:'Rolling mill','tank bank':'Gasometer bank','tank rack':'Furnace reserve','single rack':'Bonded freight siding',
  'habitat ruin':'Evacuated quarters','office ruin':'Collapsed mill office','single rack ruin':'Torn conveyor','tank bank ruin':'Ruptured pressure vessel'};
 for(const [part,rows] of Object.entries(eisenmarkWorks)){
  const scale=part==='works'?1.8:1,mesh=veilSolidMesh(part),radius=contactTree(mesh).radius*scale;
  for(const [i,[x,y,z,yaw,pitch,roll]] of rows.entries()){
   add('installation',names[part]+' '+(i+1),[x,y,z],{veilPart:part,r:radius,scale,yaw:yaw*rad,pitch:pitch*rad,roll:roll*rad,vesselClass:names[part]});
  }
 }
 for(const [i,[x,z]] of eisenmarkBuoys.entries()){
  add('waypoint','Quarantine light '+(i+1),[x,0,z],{channelLamp:true,oreAid:true,quarantineLight:true,scale:8,r:16});
 }
 for(const [name,pos,model,angles,gun,turret] of [
  ['Union tender Seven',[-48304,700,-67889],27,[-54,-45,45],'Protector Mk I'],
  ['Breaker squadron wreck',[-39211,0,-43394],21,[20,-65,90],'Natter Zwei','Watchlight Turret 6']
 ]){
  const entry=p.system+'/'+name,[pitch,yaw,roll]=angles;
  add('wreck',name,pos,{entry,salvaged:!!p.discovered[entry],loot:Registry.guns[gun],amount:2,additionalGun:turret,
   r:14,scale:4.2,model,yaw:yaw*rad,pitch:pitch*rad,roll:roll*rad});
 }
}
