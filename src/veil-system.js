'use strict';

const veilPorts=[
 ['Gas Miner Naha',-4675,-12092,0,100],['Helgoland Station',-9537,19442,-90],['Yanagi Depot',-23313,10714,0],
 ['gate:Frankfurt',2076,42897,20],['gate:Honshu',-12184,-36465,-160],
 ['hole:Frankfurt',-26644,19204,-30],['hole:Honshu',-20001,-26319,-150],
 ['hole:Chugoku',-12180,-13451,170,3000],['hole:New Berlin',-24923,5355,-45],
 ['hole:Sigma-17',21917,12508,90],['hole:Sigma-19',13217,-28900,135]
];
const veilLanes=[
 {from:'gate:Honshu',to:'Gas Miner Naha',rings:[[-11539,-34324],[-9121,-27224],[-6703,-20125],[-4285,-13025]]},
 {from:'Gas Miner Naha',to:'Helgoland Station',rings:[[-4296,-11176],[-5444,-3764],[-6592,3647],[-7740,11059],[-9125,18471]]},
 {from:'gate:Frankfurt',to:'Helgoland Station',rings:[[1074,40670],[-2149,33898],[-5373,27126],[-8834,20354]]}
];
const veilSuns=[
 {name:'Veil primary',pos:[0,0,0],radius:1000,atmosphere:5000,lethalCenter:[-38,0,-117],lethalRadius:4000},
 {name:'Veil companion',pos:[22158,0,-10373],radius:1000,atmosphere:8000,lethalCenter:[22326,0,-10202],lethalRadius:7000}
];
// Keep the warm and cold reflections tied to the two suns as pilots bank.
const veil13Lighting={
 ambient:[.19,.24,.34],
 sources:[
  {pos:veilSuns[0].pos,color:[1,.78,.54],range:78000},
  {pos:veilSuns[1].pos,color:[.32,.62,1],range:110000}
 ],
 sample(pos){
  return {ambient:this.ambient,rays:this.sources.map(source=>sampleSectorLight(source,pos))};
 }
};
const veilBattle=[-17000,1500,-7000],veilClearing=[-16172,3000,-5146],veilGrave=[-24025,0,6189];
function chartedVeil(){return p.system==='Sigma-13'&&!!p.veilSurvey&&p.mission?.kesselRevision!==1}

function placeVeilSystem(){
 world=world.filter(e=>e.kind!=='planet'&&e.kind!=='rock');
 placeSurveyPorts(veilPorts);placeVeilWorks();
 // The generated traffic orbits its home point. Work the approaches outside
 // the three inhabited berths, well clear of the primary's lethal envelope.
 const ports=veilPorts.slice(0,3).map(([name])=>laneRoutePort(name));
 for(const [i,e] of world.filter(e=>e.kind==='traffic'&&!e.mission).entries()){
  const port=ports[i%ports.length];e.home=V.add(port.pos,e.home||e.pos);e.pos=e.home.slice();
 }
}

function placeVeilCloud(){
 const pockets=[
  [-4353,0,-12176,2500,5000],[-24025,0,6189,8000,2000],[-11821,0,18315,9000,19000],
  [...veilClearing,5000,8000],[0,0,0,9000,19000],[22279,0,-10250,8000,19000],
  [-12184,0,-36217,2000,4000],[1918,0,42475,2000,4000],
  [9309,0,17064,10000,2000],[-19560,0,-17021,7000,2000],[2965,0,-23976,8000,2000]
 ].map(([x,y,z,r,visibility])=>({pos:[x,y,z],r,visibility,edge:.2}));
 hazardZones=[{name:'Veil gas cloud',kind:'nebula',pos:[26,0,-106],r:100000,
  visibility:1600,color:'#0064a0',cloudScatter:true,shelter:pockets[0],pockets},
  ...veilSuns.map(star=>({name:star.name,kind:'stellar atmosphere',pos:star.pos,r:star.atmosphere,star})),
  {name:'Gas-war anchorage',kind:'radiation',pos:veilGrave,r:8000,dose:.2}];
}

const veilMachinery={
 'pump':[
  [1,15263,-156,-24144,65],[2,11818,-156,-18315,80],[3,15594,-156,-18973,75],
  [4,12125,-156,-9746,105],[5,10551,-156,-17187,-50],[6,16339,-156,-27660,0],
  [7,5548,0,-8772,0],[8,21871,-156,-24539,-80],[9,8144,-156,-14387,45],
  [10,-7693,100,-10279,-60],[16,605,-156,-15131,-50]
 ],
 'tank bank':[
  [11425,0,-13683,90,0,0],[11713,0,-13467,90,0,0],[11426,0,-13463,90,0,0],
  [11714,0,-13682,90,0,0]
 ],
 'works':[
  [11570,0,-13932,0,0,0]
 ],
 'single rack':[
  [-4986,-156,-12087,0,0,0],[-5372,-156,-12087,0,0,0],[-5564,-156,-12087,0,0,0],
  [-5751,-156,-12086,0,0,0],[-5941,-156,-12086,0,0,0],[-5181,-156,-12086,0,0,0],
  [-6133,-156,-12086,0,0,0],[-6321,-156,-12086,0,0,0]
 ],
 'lab':[
  [-4675,-9,-12091,-90,0,0]
 ],
 'tank rack':[
  [-10005,-156,19598,-45,0,0],[-10257,-156,19599,-45,0,0],[-10006,-156,19287,45,0,0],
  [-10257,-156,19287,45,0,0]
 ],
 'cruiser stern':[
  [-26421,280,4893,0,0,50],[-23204,-120,4142,-50,10,10],[-23760,40,6744,0,0,40],
  [-24667,40,3274,80,-10,0],[-24696,-80,6634,-50,0,0],[-21303,0,-19441,-25,45,0],
  [-21085,0,-19612,45,0,0]
 ],
 'cruiser bow':[
  [-26436,240,4687,0,0,60],[-22958,-120,4084,-80,0,0],[-23751,0,6489,0,0,80],
  [-24833,-70,3237,80,-50,0],[-24564,-80,6474,0,0,60],[-21336,30,-19665,0,0,0],
  [-21579,-100,-19378,30,50,40],[-21542,150,-19805,0,30,45]
 ],
 'flag bow':[
  [-23889,-420,4738,-110,0,0],[-25732,0,3441,0,-90,80],[-23971,80,3405,0,0,55],
  [-24998,-25,4522,20,20,40]
 ],
 'cruiser spine':[
  [-23086,-120,4113,-90,0,0],[-23754,20,6619,0,0,55],[-24745,0,3265,80,-30,0],
  [-24626,-80,6570,-40,0,30],[-21317,0,-19537,0,-20,30]
 ],
 'flag stern':[
  [-25081,-150,6260,0,0,0],[-26019,30,3433,0,-90,80],[-23986,80,3635,-20,0,70],
  [-23390,25,5343,50,20,20]
 ],
 'habitat ruin':[
  [11905,0,16266,0,40,0]
 ],
 'office ruin':[
  [12204,0,15895,45,95,0]
 ],
 'tank bank ruin':[
  [11789,0,15826,0,0,30],[11740,0,16156,5,-155,180]
 ],
 'tank rack ruin':[
  [12280,0,16264,0,0,0],[12562,0,16179,-85,-35,0]
 ],
 'single rack ruin':[
  [11610,0,16485,0,0,0],[11953,0,16586,0,0,0]
 ]
};
const veilFighters=[
 ['Old Imperial wreck',-28312,0,4390,60,20,30,'DIAMONDBACK'],
 ['Derelict gunship',-28713,0,-4395,40,40,70,'ONYX'],
 ['Ilex Three',-24084,0,-14216,50,60,40,'BLOODSTONE'],
 ['Ilex Four',-17414,0,7486,20,80,30,'JADE'],
 ['Cairn One',-21177,0,-19550,-55,-155,0],
 ['Cairn Two',-21153,0,-19826,0,0,0,'SILVER FIRE'],
 ['Cairn Three',-21476,0,-19678,0,0,0],['Cairn Four',-21796,50,-19626,60,20,0],
 ['Cairn Five',-21443,0,-19382,52,153,36,'IRON HAMMER'],
 ['Cairn Six',-21315,100,-19093,60,0,40],['Cairn Seven',-21066,-100,-19414,55,0,0]
];
const veilModuleNames={pump:'Guild gas pump',lab:'Intake assay laboratory',works:'Gas separation works',
 'tank bank':'Bulk tank battery','single rack':'Transfer manifold','tank rack':'Fuel reserve',
 'tank bank ruin':'Split tank battery','tank rack ruin':'Fractured fuel reserve','single rack ruin':'Broken transfer manifold',
 'habitat ruin':'Abandoned shift quarters','office ruin':'Derelict dispatch office'};
function veil13PumpName(slot){return veilModuleNames.pump+' '+slot}
function veil13GasCounter(system,port){return system==='Sigma-13'&&veilMachinery.pump.some(([slot])=>veil13PumpName(slot)===port)}
function placeVeilWorks(){
 const rad=Math.PI/180;
 for(const [part,rows] of Object.entries(veilMachinery)){
  const fragment=!veilModuleNames[part],pump=part==='pump',mesh=veilSolidMesh(part);
  for(const [i,row] of rows.entries()){
   const [x,y,z,yaw,pitch=0,roll=0]=pump?row.slice(1):row;
   if(pump&&p.veil13FreightSurvey&&independentExtractionPilot()){
    // Keep the same contact order and name as the earlier survey. Each source
    // pump admits four medium freight couplings despite its nodock archetype.
    fitGuildGasMiner(add('station',veil13PumpName(row[0]),[x,y,z],{yaw:yaw*rad,veil13Rig:true}),row[0]);
    continue;
   }
   const name=fragment?'Gas-war '+part.replace('flag','battleship'):veilModuleNames[part];
   add(fragment?'kesselWreck':'installation',name+' '+(pump?row[0]:i+1),[x,y,z],{veilPart:part,veilPhase:i*.87,
    r:contactTree(mesh).radius,scale:1,yaw:yaw*rad,pitch:pitch*rad,roll:roll*rad,
    faction:fragment?'Rheinland Military':'Gas Miners Guild',vesselClass:fragment?'Capital wreckage':name});
  }
 }
 for(const [name,x,y,z,yaw,pitch,roll,prototype] of veilFighters){
  const entry=p.system+'/'+name,old=world.find(e=>e.entry===entry);
  const fighter=old||add('wreck',name,[x,y,z],{entry});
  Object.assign(fighter,{pos:[x,y,z],model:15,r:14,scale:4.2,veilFighter:true,yaw:yaw*rad,pitch:pitch*rad,roll:roll*rad,
   loot:prototype?Registry.guns[prototype]:null,amount:prototype?2:0,salvaged:!prototype||!!p.discovered[entry],vesselClass:'Gas-war fighter'});
 }
 const name='Lost freight lighter',entry=p.system+'/'+name;
 add('wreck',name,[11889,0,16740],{entry,veilPart:'tank rack ruin',vesselClass:'Machinery lighter',loot:'Construction Machinery',
  amount:50,salvaged:!!p.discovered[entry],r:contactTree(veilSolidMesh('tank rack ruin')).radius,scale:1});
}
function recoverVeilFighter(fighter){
 if(!fighter.loot||p.discovered?.[fighter.entry]){notify('Empty airframe · the racks were stripped');return}
 const ledgers=p.veilMagazines??={};
 let remaining=ledgers[fighter.entry];
 if(!remaining){
  const gun=U.guns.findIndex(o=>o.name===fighter.loot);
  addEquipment(gun,fighter.amount);observeWare('gun',gun,'Gas-war wreck');
  if(fighter.additionalGun){
   const turret=U.guns.findIndex(o=>o.name===fighter.additionalGun);
   if(turret>=0){addEquipment(turret,1);observeWare('gun',turret,'Gas-war wreck')}
  }
  const wasp=U.secondaries.findIndex(o=>o.registry==='Wasp');
  remaining=ledgers[fighter.entry]={['launcher/'+wasp]:5,'mine/mooring':20,'countermeasure/spangle':20};
  log('Recovered '+fighter.amount+' × '+fighter.loot+' · '+fighter.name);
 }
 let transferred=0;
 for(const [id,available] of Object.entries(remaining)){
  const item=cartridges.get(id),aboard=roundsAboard(item),take=Math.min(available,roundLimit-aboard);
  if(take<=0)continue;
  writeRounds(item,aboard+take);remaining[id]-=take;transferred+=take;
  observeCartridge(item,'Gas-war wreck');log('Recovered '+take+' × '+item.name);
 }
 const left=Object.values(remaining).reduce((total,n)=>total+n,0);
 if(!left){
  (p.discovered??={})[fighter.entry]=true;fighter.salvaged=true;delete ledgers[fighter.entry];
 }
 if(transferred||!left){tractorEffect(fighter);sound('tractor')}
 flight.auto=null;notify(left?left+' rounds remain aboard the wreck':'Racks cleared · '+fighter.name);save();
}
function veilSolidMesh(part){
 if(part==='Prison yard cradle')return Landmarks.prisonCradle();
 if(part==='Prison laboratory'||part==='Prison pressure works')return Landmarks.veilYardModule(part);
 if(part==='Tidal fitting hall')return Landmarks.quietLandingYard();
 if(part==='Tidal guard platform')return Landmarks.platform();
 if(part==='pump')return Landmarks.veilPump();
 return veilModuleNames[part]?Landmarks.veilYardModule(part):Landmarks.veilFragment(part);
}
function visitVeilSolid(e,visit,time=worldClock){
 const basis=V.basis(e.yaw,e.pitch,e.roll),part=e.veilPart;
 visit('veil-'+part,veilSolidMesh(part),e.pos,basis,e.scale);
 if(part==='pump'){
  const rotor=V.basis(time*.95+(e.veilPhase||0)).map(axis=>worldWeaponAxis(axis,basis));
  visit('veil-intake-impeller',Landmarks.veilRotor(),mountToWorld([0,-14.5,0],e.pos,basis,e.scale),rotor,e.scale);
 }
}

const veilOxygenZones=[[9309,0,17064,10000],[-19560,0,-17021,7000],[2965,0,-23976,8000]];
const veilOxygenCluster=[[.8,-.5,-.2],[-.3,.6,.8],[.4,-.7,-.2],[-.3,-.3,.8],[-.7,.4,-.4]];
function updateVeilOxygen(){
 const size=400,fill=1100,cell=flight.pos.map(n=>Math.floor(n/size)),cellKey=cell.join('/');
 if(flight.oxygenCell===cellKey)return;
 flight.oxygenCell=cellKey;
 const zones=veilOxygenZones.filter(([x,y,z,r])=>dist(flight.pos,[x,y,z])<r+fill+size);
 const latest=new Set(),prior=flight.oxygenCells||new Set();
 for(let dx=-3;zones.length&&dx<=3;dx++)for(let dy=-3;dy<=3;dy++)for(let dz=-3;dz<=3;dz++){
  if(dx*dx+dy*dy+dz*dz>11)continue;
  const tile=[cell[0]+dx,cell[1]+dy,cell[2]+dz],id=tile.join('/');
  latest.add(id);if(prior.has(id))continue;
  const center=tile.map(n=>(n+.5)*size);
  for(const [i,offset] of veilOxygenCluster.entries()){
   const pos=V.add(center,V.mul(offset,size*.5)),key=id+'/'+i;
   if(p.veilBurned?.[key]||!zones.some(([x,y,z,r])=>dist(pos,[x,y,z])<r))continue;
   add('hazard','Volatile oxygen condensate',pos,{oxygenCell:id,oxygenKey:key,hazardType:'gas',r:9,scale:2,
    health:18,trigger:24,damage:42,veilPhase:i*1.3+tile[2]});
  }
 }
 if(prior.size)world=world.filter(e=>!e.oxygenCell||latest.has(e.oxygenCell));
 flight.oxygenCells=latest;
}
function drawVeilOxygen(e,r,t,range){
 if(range>1100)return;
 const flicker=.9+.1*Math.sin(t*.81+e.veilPhase);
 r.glow(e.pos,'#4b91c7',e.r*flicker);
 if(range<350){
  r.glow(V.add(e.pos,[3.1,-1.2,2]),'#a8ddeb',2.9*flicker);
  r.glow(V.add(e.pos,[-2.2,1.5,-1]),'#92bad2',2.2);
 }
}
