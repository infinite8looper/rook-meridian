'use strict';

// The freeport keeps its existing berth. Iw05 has no planet or stellar object.
registerNativeWrecks('Kepler',{offset:[10255,50,3225],wreckFuseDamage:retailGunDamage(10).damage,orientStations:true,legacyPort:'Kepler I',ports:[
 ['Ames Research Station',-10429,-2605,90],['Nome Base',-34716,20248,0],
 ['gate:Shikoku',-5976,-35617,173],['gate:Colorado',-165,37369,14],
 ['hole:Colorado',-33388,23553,0],['hole:Galileo',34067,-7611,90]
],lanes:[
 {from:'gate:Colorado',to:'Ames Research Station',rings:[[-775,34771],[-2566,27488],[-4357,20205],[-6147,12922],[-7938,5639],[-9729,-1644]]},
 {from:'gate:Shikoku',to:'Ames Research Station',rings:[[-6384,-33299],[-7242,-25848],[-8100,-18397],[-8958,-10946],[-9816,-3496]]}
],place(restore,arrival){
 world=world.filter(e=>e.name!=='Kepler I'&&(e.kind!=='rock'||!/^Asteroid \d+$/.test(e.name)));
 const freeport=laneRoutePort('Ames Research Station'),mine=laneRoutePort('Nome Base');
 Object.assign(freeport,{asterFreeport:true,stationGuns:[3,3,3,3,3,3]});
 freeport.stationSeats=freeport.stationGuns.map((_,i)=>{
  const a=(i+.5)*2*Math.PI/freeport.stationGuns.length,x=2*Math.cos(a),z=2*Math.sin(a);
  const roof=meshContact(Models.station(freeport.model),[x,3,z],[0,-1,0],4);
  return [x,3-roof.distance+.006,z];
 });
 if(!restore||arrival)p.cobaltDockLayout=1;
 Object.assign(mine,{cobaltDocks:!!p.cobaltDockLayout,shelfBerth:true,scale:1,r:215,stationGuns:[2,3,2,3]});
 for(const port of [freeport,mine]){
  port.faction=portOwner(port);port.gunIndex=reliefGunIndex(true);
  port.aggressed=!!p.loc?.alertPorts?.includes(port.name);
 }
 for(const e of world)if(e.kind==='hole')e.chartedFold=true;
 for(const [i,[x,z,pitch,yaw,roll]] of asterCoils.entries()){
  const sleeve=i>=5&&i<=7?i+1:0;
  add('brokenRelay','Abandoned relay '+(i+1),asterPoint([x,0,z]),{sparIndex:i,brokenVariant:i>=4,sleeve,oreAid:true,scale:102.443/contactTree(Landmarks.brokenOreCoil(i>=4,sleeve)).radius,r:102.443,
   pitch:pitch*Math.PI/180,yaw:yaw*Math.PI/180,roll:roll*Math.PI/180});
 }
}},[
 {name:'Kiln Ledger',hull:'Two-pod Transport',scale:18,pos:[16937,0,-24593],angles:[0,0,20],podPaint:'#777871',fixedTurrets:5,pods:[10,10],cargo:['Niobium',20],
  rumor:'“The Ledger went down east of the northern shipping line. Grey pods on each side, both full of niobium.”',
  note:'Grey freight pods, each stencilled with ten units of niobium. The clamps are on separate circuits.'},
 {name:'Blue Satin',hull:'Armored Transport',scale:15,pos:[8899,-200,-32744],angles:[87,-33,-40],turret:['Starbeam Turret',6],fixedTurrets:3,cargo:['Luxury Consumer Goods',8],
  rumor:'“Look east of the northern gate, two hundred metres below the traffic plane. The lighter was carrying eight cases of finery.”',
  note:'The armoured lighter is nearly on her nose. Six turret collars can be freed, along with eight cases from the hold.'},
 {name:'Long Spool',hull:'Four-pod Transport',scale:18,pos:[22719,0,20314],angles:[35,-50,0],podPaint:'#497152',fixedTurrets:5,pods:[5,3,2,10],cargo:['Superconductors',20],
  rumor:'“The green four-pod carrier came down between the broken relays in the southeastern cloud. She was loaded unevenly.”',
  note:'Superconductor spools sit in four green pods. The loading sheet records five, three, two and ten.'}
]);
const asterPoint=pos=>nativeWreckPoint('Kepler',pos);
function chartedAster(){return p.system==='Kepler'&&chartedOuterWrecks()}
function asterCivilianFlight(){return !p.mission||p.mission.source==='job'&&p.mission.asterFieldTraffic===true}
function asterBattleAtPilot(){
 return !!p.mission&&boardBattleExclusions('asterBattleSites').some(site=>dist(flight.pos,site)<10000);
}
function asterArrivalExcluded(pos){return p.mission?.asterBattleSites?.some(site=>dist(pos,site)<10000)}
const asterCoils=[
 [20567,-13839,0,32,0],[17719,-20777,0,22,0],[14870,-27715,0,22,0],[12021,-34653,0,12,0],
 [24834,31942,40,6,0],[24069,23950,-40,49,-30],[23305,16489,0,6,0],[22541,9028,0,16,0],[21777,1567,0,-9,0]
];
frontierBatteries.Kepler={chart:chartedOuterWrecks,anchor:[['Nome Base',[-34716,0,20248]]],groups:[
 {name:'Cobalt Anchor picket',faction:'Xenos',armor:9,guns:1,fixes:[[-34047,0,21418,90],[-33136,0,18756,-120]]}
]};

function angerAsterStation(port){
 if(!port.stationGuns||isHostile(port))return;
 recordAggression(port);save();
}
function asterStationOpponent(port){
 if(isHostile(port)&&dist(port.pos,flight.pos)<1500)return flight;
 return nearest(world.filter(e=>isFlightVessel(e)&&e.faction&&!e.dead&&!e.docked&&
  factionAccord(port.faction,e.faction)<=-65&&dist(port.pos,e.pos)<1500),port.pos);
}

const asterClouds=[
 {name:'Denko Cloud',bitRadius:8000,movingFraction:.5,center:[-27080,0,8783],axes:[15000,15000,20000],yaw:0,
  stencil:[[0,10],[1,10],[2,10],[3,30],[4,30],[5,60]],mobile:[20,150,40,3],clear:[[-9858,-2701,1000],[-36379,5584,600],[-26323,-1779,600]]},
 {name:'Matsuo Cloud',bitRadius:12000,movingFraction:.75,center:[13840,0,-21872],axes:[15000,15000,20000],yaw:-90,
  stencil:[[0,10],[1,60],[2,10],[3,30],[4,90],[5,60]],mobile:[10,150,15,3],clear:[]},
 {name:'Kuryo Cloud',bitRadius:7000,movingFraction:.75,center:[23481,0,16666],axes:[20000,15000,25000],yaw:-90,
  stencil:[[0,10],[1,60],[2,10],[3,30],[4,90],[5,60]],mobile:[10,150,15,3],clear:[[8354,22849,600]]}
];
nativeWreckCharts.Kepler.rockFields={chart:chartedAster,fields:asterClouds.map(c=>{
 const clear=c.clear.map(([x,z,r])=>({pos:asterPoint([x,0,z]),r}));
 return {field:c.name+' fragments',pos:asterPoint(c.center),axes:c.axes.map(n=>n-2000),angle:-c.yaw,
  cells:[400,1300,.3],rock:'ore',stencil:c.stencil,mobile:c.mobile,excluded:(pos,r)=>clear.some(g=>dist(g.pos,pos)<r+g.r)};
})};
function placeAsterClouds(){
 const haven={pos:asterPoint([-34552,0,19906]),r:1000,edge:.1},hole={pos:asterPoint([-33431,0,23553]),r:500,edge:.1};
 for(const cloud of asterClouds){
  const angle=-cloud.yaw*Math.PI/180,bounds={name:cloud.name,pos:asterPoint(cloud.center),axes:cloud.axes,
   r:Math.max(...cloud.axes),cos:Math.cos(angle),sin:Math.sin(angle)},west=cloud.name==='Denko Cloud';
  hazardZones.push({...bounds,kind:'nebula',asterCloud:cloud.name,banks:asterCloudBanks(cloud,bounds),color:'#1e1e1e',visibility:2000,cloudScatter:true,pockets:[],exclusions:west?[haven,hole]:[]},
   {...bounds,kind:'radiation',dose:.6,exclusions:west?[haven]:[]},
   {...bounds,kind:'sensor interference',loss:.7,hiddenChart:true});
 }
 hazardZones.push({...haven,name:'Cobalt Anchor shielding',kind:'radiation',dose:.0012});
}

// Three layers of cloud banks remain fixed in chart space as the pilot circles
// the field. Only the marked lobes drift, within a small part of their radius.
function asterCloudBanks(cloud,bounds){
 const rand=seeded(cloud.name+' exterior'),banks=[];
 for(let slice=-1;slice<=1;slice++){
  const count=3+Math.floor(rand()*3),turn=rand()*Math.PI*2;
  for(let i=0;i<count;i++){
   const theta=turn+2*Math.PI*(i+.20*(rand()-.5))/count;
   const y=(slice*.38+(rand()-.5)*.16)*cloud.axes[1],radial=(.76+.18*rand())*Math.sqrt(1-(y/cloud.axes[1])**2);
   const x=cloud.axes[0]*radial*Math.cos(theta),z=cloud.axes[2]*radial*Math.sin(theta);
   const center=V.add(bounds.pos,[bounds.cos*x-bounds.sin*z,y,bounds.sin*x+bounds.cos*z]);
   const outward=V.unit(V.sub(center,bounds.pos)),side=V.unit(V.cross([0,1,0],outward));
   banks.push({center,outward,up:V.cross(outward,side),radius:cloud.bitRadius*(.8+.4*rand()),variant:Math.floor(rand()*4),roll:(rand()-.5)*.9,
    flip:rand()<.5?-1:1,drift:rand()<cloud.movingFraction?rand()*.8+.2:0,phase:rand()*2*Math.PI});
  }
 }
 return banks;
}
function drawAsterCloudBanks(r,camera,t){
 if(!chartedAster()&&!chartedLens()&&!chartedTexasFields()&&!chartedVeil19Clouds())return;
 const right=camera.basis[0],up=camera.basis[1],depth=r.fog?.density||0;
 for(const zone of hazardZones){
  if(!zone.banks)continue;
  const art=zone.bankArt||'art/aster-cloud-',suffix=zone.bankArt?'':'.webp';
  const delta=V.sub(camera.eye,zone.pos),distance=V.len(delta);
  if(distance>zone.r*.45){
   const x=(zone.cos*delta[0]+zone.sin*delta[2])/zone.axes[0],y=delta[1]/zone.axes[1],
    z=(-zone.sin*delta[0]+zone.cos*delta[2])/zone.axes[2];
   const radius=Math.sqrt(zone.axes[0]*zone.axes[1]*zone.axes[2]*Math.hypot(x,y,z)/distance);
   const fade=smoothStep(clamp((distance/zone.r-.45)/.45,0,1))*Math.exp(-depth*.65*Math.max(0,distance-radius));
   if(fade>.004)r.card(art+'core'+suffix,zone.pos,2*radius,0,1,fade);
  }
  for(const bank of zone.banks){
   const drift=bank.radius*.05*bank.drift,phase=bank.phase+t*.002;
   const pos=drift?V.add(bank.center,[drift*Math.sin(phase),drift*.25*Math.cos(phase),drift*Math.cos(phase)]):bank.center;
   const range=dist(camera.eye,pos),near=smoothStep(clamp((range/bank.radius-.9)/1.25,0,1));
   if(!near)continue;
   const view=V.mul(V.sub(camera.eye,pos),1/range),cosine=V.dot(bank.outward,view);
   const back=smoothStep(clamp((cosine+.98)/.16,0,1));
   const opacity=.91*near*back*Math.exp(-depth*.65*Math.max(0,range-bank.radius));
   if(opacity<=.004)continue;
   // Transport the bank's own vertical to its viewing plane. Passing the
   // ship's zenith keeps the chart orientation. The far cap dissolves.
   const vertical=V.sub(bank.up,V.mul(V.add(bank.outward,view),V.dot(bank.up,view)/(1+cosine)));
   const roll=Math.atan2(-V.dot(vertical,right),V.dot(vertical,up));
   r.card(art+bank.variant+suffix,pos,bank.radius*2,roll+bank.roll,bank.flip,opacity);
  }
 }
}
