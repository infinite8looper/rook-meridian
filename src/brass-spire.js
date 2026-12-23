'use strict';

const spirePorts=[
 ['Kyoto Base',63,460,180],['hole:Honshu',10074,11080,45],['hole:Hokkaido',-7977,15244,0],
 ['hole:Tohoku',15573,67,90],['hole:Sigma-13',7962,2831,60]
];
const spirePicket=[9542,0,10445],spireMooring=[23,0,1537];
const spireLight={pos:[63,30000,-40000],directional:true};
const spireGunSites=[[-8402,14572],[-7384,14826],[9297,11073],[10202,10308],[14801,543],[14975,-467]];
function chartedBrassSpire(){return p.system==='Chugoku'&&p.brassSpireSurvey&&(!p.mission?.yardRevision||p.mission.yardRevision>=2)}
function placeBrassSpire(){
 world=world.filter(e=>!['rock','planet','lane'].includes(e.kind));
 placeSurveyPorts(spirePorts);
 Object.assign(yardPort(),{brassSpire:true,r:238,scale:1});
 for(const [i,[x,z]] of spireGunSites.entries()){
  const key='Passage watch '+(i+1),saved=p.spireBatteries?.[key];if(saved?.down)continue;
  add('traffic',key,[x,0,z],{spireBattery:key,structure:true,yardBattery:true,faction:'Blood Dragons',r:34,scale:15,
   model:0,yaw:i*Math.PI*.7,maxHealth:520,health:520,shield:110,gunIndex:reliefGunIndex(),...saved});
  add('rock','Anchored basalt footing',[x,-32,z],{r:31,scale:31,model:17+i,anchored:true,good:'Scrap Metal'});
 }
 restoreSpireFreighter();
}
function visitBrassSpire(port,r,basis,t=worldClock){
 r.mesh('brass-spire-rock',Landmarks.spireRock,port.pos,1,basis,16);
 r.mesh('brass-spire-quays',Landmarks.spireQuays,port.pos,1,basis,17);
 const reach=p.spireFreighter?.link||0;
 for(let i=0;i<4;i++){
  const sleeve=mountToWorld([89.6+i*(1+2.6*reach),15.6,-212],port.pos,basis,1);
  r.mesh('brass-spire-link-'+i,()=>Landmarks.spireLink(i),sleeve,1,basis,9);
 }
 const dish=V.basis(.50*Math.sin(t*.08),.52+.16*Math.cos(t*.11)).map(axis=>worldWeaponAxis(axis,basis));
 r.mesh('brass-spire-watch-dish',Landmarks.hollowTrackingDish,mountToWorld(Landmarks.spireReceiver,port.pos,basis,1),10,dish,9);
}
const spireClearings=[
 [76,0,475,1000],[-7967,0,15236,500],[10029,0,11070,500],[15575,0,65,500],[7942,0,2819,400],
 [-1343,0,-16272,600],[-12460,0,-11230,600],[-17482,0,-760,600],[2655,0,23500,600]
].map(([x,y,z,r])=>({pos:[x,y,z],r}));
const spireAccess=[
 [[-1128,600,647],-85,-30,900],[[862,-120,1372],35,0,700],[[-261,-250,-649],15,0,900]
].map(([pos,yaw,pitch,length])=>({pos,basis:V.basis(yaw*Math.PI/180,pitch*Math.PI/180),length}));
function spireRockClear(pos,r){
 if(spireClearings.some(c=>dist(pos,c.pos)<c.r+r))return false;
 for(const {pos:center,basis,length} of spireAccess){
  const v=V.sub(pos,center);
  if(Math.abs(V.dot(v,basis[0]))<=75+r&&Math.abs(V.dot(v,basis[1]))<=75+r&&Math.abs(V.dot(v,basis[2]))<=length/2+r)return false;
 }
 if(segmentGap([10074,0,11080],spireMooring,pos)<115+r)return false;
 return spireGunSites.every(([x,z])=>dist(pos,[x,0,z])>65+r);
}
function placeSpireCloud(){
 hazardZones=[{name:'Brass Spire rock field',pos:[-1299,0,-680],r:100000,kind:'nebula',cloudScatter:true,
  color:'#1e325a',visibility:1300,shelter:spireClearings[0],pockets:[{pos:[79,0,510],r:6000,edge:.3,visibility:10000}]}];
}
// Chart a flight through the same basalt that will stream in as the
// ship moves. Surveying a cell must not spawn objects or advance the pilot.
const spireCellSize=400;
function visitSpireStones(cellPos,id,visit){
  const cell=spireCellSize;
  const center=cellPos.map(v=>(v+.5)*cell);
  if(dist(center,hazardZones[0].pos)>100000)return;
  const rand=seeded('Brass Spire basalt '+id);if(rand()<.60)return;
  const occupied=[];
  for(let i=0;i<3;i++){
   const offset=[rand()-.5,rand()-.5,rand()-.5];
   const r=5+rand()**2*40,model=Math.floor(rand()*24),yaw=rand()*6.28,spin=rand()*.014;
   const pos=V.add(center,V.mul(offset,cell-2*(r+8))),stone=id+'/'+i;
   if(occupied.some(other=>dist(other.pos,pos)<r+other.r+12)||!spireRockClear(pos,r))continue;
   occupied.push({pos,r});if(p.spireMined?.[stone])continue;
   // A reserved marker can hide a stone but must never free its slot
   // for another rock which the route survey did not see.
   if(p.reliefSearch?.system===p.system&&['origin','cross','pod'].some(k=>dist(pos,p.reliefSearch[k])<r+140))continue;
   if(visit(pos,r,stone,model,yaw,spin))return true;
  }
}
function spireLegBlocked(a,b,margin){
 // Every basalt sphere stays inside its cell. Visit the cells touched by
 // each padded subsegment, testing stones against the whole leg once.
 const cell=spireCellSize,count=Math.max(1,Math.ceil(dist(a,b)/cell)),seen=new Set();
 const blocks=(pos,r)=>segmentGap(a,b,pos)<r+margin;
 let start=a;
 for(let i=1;i<=count;i++){
  const end=V.mix(a,b,i/count);
  const low=start.map((v,k)=>Math.floor((Math.min(v,end[k])-margin)/cell));
  const high=start.map((v,k)=>Math.floor((Math.max(v,end[k])+margin)/cell));
  for(let x=low[0];x<=high[0];x++)for(let y=low[1];y<=high[1];y++)for(let z=low[2];z<=high[2];z++){
   const index=[x,y,z],id=index.join(',');
   if(seen.has(id))continue;
   seen.add(id);
   if(visitSpireStones(index,id,blocks))return true;
  }
  start=end;
 }
 return false;
}
function updateSpireRocks(){
 const cell=spireCellSize,grid=flight.pos.map(v=>Math.floor(v/cell)),key=grid.join(',');
 if(flight.spireCell===key)return;
 flight.spireCell=key;
 const active=new Set(),known=flight.spireCells||new Set();
 for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++)for(let dz=-4;dz<=4;dz++){
  if(dx*dx+dy*dy+dz*dz>20)continue;
  const cellPos=[grid[0]+dx,grid[1]+dy,grid[2]+dz],id=cellPos.join(',');
  active.add(id);if(known.has(id))continue;
  visitSpireStones(cellPos,id,(pos,r,stone,model,yaw,spin)=>{
   add('rock','Brass Spire basalt',pos,{spireCell:id,spireStone:stone,r,scale:r,model,yaw,spin,fieldRock:true,ore:2,good:'Copper'});
  });
 }
 world=world.filter(e=>!e.spireCell||active.has(e.spireCell));flight.spireCells=active;
}

const spireArrivalCalls=['spireHail','spireName','spireRecognize','spireEscort','spireCourse','spireCase','spireDecoy','spireSeal','spireAnswer'];
function updateSpireArrival(s,dt){
 const run=s.spireArrival,port=yardPort();
 queueFlightOrders(run,...spireArrivalCalls);
 playFlightOrders(run,yardTalk,spireClipSeconds);
 if(run.signalAge==null&&run.heard.includes('spireEscort')){run.signalAge=0;save()}
 else if(run.signalAge<2.25)run.signalAge=Math.min(2.25,run.signalAge+dt);
 if(!run.inbound&&run.heard.includes('spireCourse')){
  run.inbound=true;if(!run.permit)yardCheckpoint('inbound');else save();
 }
 if(!run.permit&&dist(flight.pos,port.pos)<2000){
  run.permit=true;queueFlightOrders(run,'spireLand');yardCheckpoint('berth');
 }
}
function spireWingOffset(role){
 if(role==='onda')return [94,33,120];
 if(role==='kade')return [-84,42,58];
 const i=Number(role.at(-1));
 return [(i-1)*118,64,-120-72*i];
}
// Form up in the frame of the actual exit. Keep the port lamp in front
// of the cockpit while the watch checks the ship's identity. This only
// sets the initial throttle. Normal braking and pilot input take over.
function stageSpireWatch(s){
 const lead=yardShip('heron');
 if(!lead||s.ships.heron||s.spireArrival.inbound)return;
 if(dist(flight.pos,expeditionPortal('hole','Honshu').pos)>2200)return;
 flight.throttle=0;
 lead.pos=mountToWorld([42,18,208],flight.pos,flight.direction,1);
 const course=V.unit(V.sub(spireMooring,lead.pos));
 const yaw=Math.atan2(course[0],course[2]),pitch=Math.asin(course[1]),basis=V.basis(yaw,pitch);
 for(const e of expeditionShips()){
  const role=e.expeditionRole;
  if(e!==lead&&!['onda','kade','serpent0','serpent1','serpent2'].includes(role))continue;
  if(e!==lead)e.pos=mountToWorld(spireWingOffset(role),lead.pos,basis,1);
  Object.assign(e,{yaw,pitch,roll:0,vel:[0,0,0],thrust:0});
 }
}
function moveSpireWing(e,s,dt){
 const run=s.spireArrival,h=yardShip('heron'),role=e.expeditionRole;
 if(role==='patrol'){
  const gap=dist(e.pos,flight.pos);
  if(gap>500&&dt>0)steerPatrol(e,flight.pos,Math.min(235,(gap-500)/dt),dt);
  else e.vel=[0,0,0];
  return true;
 }
 if(!h)return false;
 if(e===h){
  const pulse=run.signalAge;
  e.signalFlash=pulse>=0&&pulse<2.25&&pulse%.75<.28;
  e.signalPortOnly=true;
  if(!run.inbound||run.moored){e.vel=[0,0,0];e.thrust=0;return true}
  const gap=dist(e.pos,spireMooring);
  if(gap<=500){run.moored=true;e.vel=[0,0,0];save();return true}
  const speed=Math.min(300,65+(gap-500)*.45,Math.max(0,gap-490)/dt);
  steerPatrol(e,spireMooring,speed,dt);e.thrust=clamp(speed/180,.1,1.5);return true;
 }
 followWingSlot(e,dt,spireWingOffset(role),h);return true;
}
function spireOrders(s){
 if(flight?.sequence?.kind==='dock'&&flight.sequence.port?.name==='Kyoto Base')
  return ['Landing at Brass Spire.','Meet Kade in the cargo hold after docking.'];
 if(s.spireArrival.permit)return ['Land at Brass Spire when ready.',
  flight.auto===yardPort().id&&flight.autoMode==='dock'?'Receiving doors cleared · approaching the signal mast':'Objective (N) → Dock (F3) · receiving doors cleared'];
 if(s.spireArrival.inbound)return [flight.auto===yardShip('heron')?.id&&flight.autoMode==='formation'?'Accompany Glass Heron to the receiving mast.':'Escort Glass Heron to the receiving mast. Objective (N) → Formation (F4).',(dist(flight.pos,yardPort().pos)/1000).toFixed(1)+' km to Brass Spire'];
 return ['Hold with Glass Heron while Onda identifies the convoy.',s.spireArrival.signalAge!=null?'Miki Ito · border watch · three flashes on Heron’s port side':'Miki Ito · border watch'];
}
const spireCommercialFactions=['ALG Waste Disposal','Border World Exports','Bretonia Mining and Manufacturing','Gateway Shipping',
 'Cryer Pharmaceuticals','Interspace Commerce','Daumann Heavy Construction','Kishiro Technologies','Kruger Minerals','Deep Space Engineering',
 'Synth Foods','Orbital Spa and Cruise','Republican Shipping','Samura Industries','Universal Shipping','Planetform, Inc.','Ageira Technologies'];
function paySpireArrival(m){
 if(m.spireSettlement)return;
 const workers=(m.yardPatients||[]).filter(person=>person.state==='aboard').length,bonus=workers*1600;
 m.spireSettlement=true;m.legacyReward=10000+bonus;m.balancePaid=10000;p.credits+=10000;
 log('Brass Spire arrivals · 10,000 cr for bringing Glass Heron home');
 if(bonus)log('Crew recovery · '+num(bonus)+' cr due at debrief for '+workers+' returned to the station');
 settleSpireStandings('Glass Heron arrived at Brass Spire');
}
function settleSpireStandings(event){
 setCampaignStandings([['Kusari State Police',-80],['Kusari Naval Forces',-80],['Blood Dragons',65],['Golden Chrysanthemums',30],
  ['Farmers Alliance',30],['Hogosha',30],...spireCommercialFactions.map(name=>[name,-65])],event);
}
const spireClipSeconds={
 spireHail:7.52,spireRecognize:6.56,spireName:6.64,spireEscort:7.36,spireDecoy:9.04,
 spireAnswer:7.52,spireLand:7.12,spireCourse:5.28,spireCase:5.68,spireSeal:5.36
};

function recordSpireFreighter(ship){
 const record=p.spireFreighter??={phase:'outer'};
 Object.assign(record,{pos:ship.pos.slice(),vel:ship.vel.slice(),yaw:ship.yaw,pitch:ship.pitch,health:ship.health,shield:ship.shield});
 if(ship.health<=0)record.down=true;
}
function restoreSpireFreighter(){
 const record=p.spireFreighter;if(!record||record.down||world.some(e=>e.spireFreighter))return;
 add('traffic','Glass Heron',record.pos.slice(),{spireFreighter:true,model:43,faction:'Blood Dragons',r:29,scale:9,
  maxHealth:1320,hullIndex:U.ships.findIndex(h=>h.model===43),cargo:{Gold:22,Diamonds:9,'Consumer Goods':28},
  health:record.health,shield:record.shield,thrust:record.phase==='unloading'?0:.25,yaw:record.yaw,pitch:record.pitch,vel:record.vel.slice()});
}
function unloadSpireFreighter(ship,dt){
 const record=p.spireFreighter,port=yardPort();if(!record||!port)return;
 if(record.phase==='unloading'){
  ship.vel=[0,0,0];ship.thrust=0;
  record.link=clamp((record.link||0)+dt/7,0,1);return;
 }
 const approach=record.phase==='outer',local=approach?[111,16,-380]:[111,16,-204];
 const dest=mountToWorld(local,port.pos,V.basis(port.yaw,port.pitch,port.roll),1);
 const speed=approach?Math.min(150,26+dist(ship.pos,dest)*.22):Math.min(32,3+dist(ship.pos,dest)*.17);
 const reached=steerPatrol(ship,dest,speed,dt);ship.thrust=clamp(V.len(ship.vel)/170,0,.8);
 recordSpireFreighter(ship);
 if(reached){record.phase=approach?'quay':'unloading';save()}
}
const spireWindows={quay:'Freight quay',mast:'Receiving mast'};
function showSpireWindow(view){
 if(!chartedBrassSpire()||p.port!==yardPort().name||!Object.hasOwn(spireWindows,view))return;
 const hold=yardRoom()==='hold';
 showPortWindow('spireWindow-',view,spireWindows,'Brass Spire','Watch gallery',hold?'Return to the cargo hold':'Landing deck',hold?'yard':'concourse');
 renderSpireWindow();
}
const spireMastEye=[-38,30,-183],spireMastFocus=V.add(Landmarks.spireReceiver,[0,-20,0]);
function renderSpireWindow(){
 const port=yardPort(),basis=V.basis(port.yaw,port.pitch,port.roll),at=v=>mountToWorld(v,port.pos,basis,1);
 // Look out from the forward end of the crane, below the beam and
 // beyond both load cables. The old sight line ran through an upright.
 const quay=lastPortTab==='spireWindow-quay',eye=at(quay?[80,41,-218]:spireMastEye);
 const ship=world.find(e=>e.spireFreighter&&!e.dead);
 const target=quay&&ship?ship.pos:at(quay?[111,16,-203]:spireMastFocus);
 renderWorld(lookAt(eye,target,quay?1.12:1.08,basis[1]),true);
}
