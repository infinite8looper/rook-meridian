'use strict';

const silverPorts=[
 ['Ryuku Base',-52535,7387,0],["Takase's Arch",-37988,20578,-71,1000],
 ['hole:Chugoku',-59029,16706,-25],['hole:Hokkaido',-48041,34322,-45,1000]
];
const silverSun={pos:[0,0,0],radius:2000,atmosphere:11000,lethalRadius:9000};
const silverWatchPosts=[[-51772,0,7248],[-53348,0,7069],[-52580,0,8234]];
const archChart={
 refuge:[-52535,0,7387],gallery:[-37988,1000,20578],patrol:[-48850,500,10600],breakout:[-42600,500,20300]
};
const oldArchChart={
 refuge:[-8800,650,-9600],gallery:[26500,1170,20100],patrol:[4500,780,4700],breakout:[11500,480,17500]
};
function surveyedSilentArch(){return p.system==='Tohoku'&&p.silentArchSurvey&&(!p.mission?.archRevision||p.mission.archRevision>=2)}
function archSites(){return surveyedSilentArch()?archChart:oldArchChart}
const silverFields=[
 {name:'Silver Spire',pos:[-58412,0,9268],axes:[11000,4000,12000],yaw:-20,reach:1300,empty:.30,ore:'Copper'},
 {name:'Eastern Reach',pos:[-47092,1000,35848],axes:[7000,4000,5000],yaw:-45,reach:1550,empty:.50,ore:'Titanium'}
].map(f=>({...f,cos:Math.cos(f.yaw*Math.PI/180),sin:Math.sin(f.yaw*Math.PI/180)}));
const silverOpenings=[
 {pos:[-59011,0,16769],r:500},{pos:[-48055,1000,34284],r:500},{pos:[-52580,0,7361],r:500}
];
const silverCrags=[
 [-36645,800,11560,640,-70],[-30552,1200,6758,510,-60],[-44163,1000,22818,720,-20],
 [-33067,500,15756,455,-49],[-39265,1000,15147,380,60],[-40084,1000,25233,360,-20],
 [-45852,1000,9329,470,0],[-36382,1000,17292,370,-20],[-44401,1000,18303,510,-20]
];
function placeSilentArch(){
 world=world.filter(e=>!['planet','rock','lane'].includes(e.kind)&&!(e.kind==='traffic'&&!e.mission));
 placeSurveyPorts(silverPorts);
 Object.assign(laneRoutePort('Ryuku Base'),{silverSpire:true,r:228,scale:1});
 for(const [i,[x,y,z,r,yaw]] of silverCrags.entries()){
  add('rock','Cedar shelf fragment '+(i+1),[x,y,z],{anchored:true,archCrag:true,hp:Infinity,model:18+i,scale:r,r:r*1.4,yaw:yaw*Math.PI/180,spin:0,ore:4,good:'Titanium'});
 }
 if(!step()?.arch){
  const port=laneRoutePort('Ryuku Base');
  for(const [name,offset,model] of [['Copper Ladle',[-240,145,-570],43],['Night Shift Tender',[375,90,790],11]]){
   const spec=U.ships.find(h=>h.model===model),pos=V.add(port.pos,offset);
   const npc=add('traffic',name,pos,{silverSupply:true,faction:'Blood Dragons',model,scale:model===43?6:3,r:model===43?24:9,
    home:pos.slice(),pace:48,personality:'merchant',routeDestination:port.id,routeWait:0,cargo:{'Consumer Goods':4}});
   if(spec)fitRegionalFighter(npc,spec,1,0);
  }
 }
 for(const [i,pos] of silverWatchPosts.entries()){
  const key='Silver Spire watch '+(i+1),saved=p.spireBatteries?.[key];if(saved?.down)continue;
  add('traffic',key,pos.slice(),{spireBattery:key,yardBattery:true,faction:'Blood Dragons',structure:true,model:0,scale:12,r:32,yaw:[-170,0,90][i]*Math.PI/180,maxHealth:520,health:520,shield:110,gunIndex:reliefGunIndex(),...saved});
  add('rock','Silver Spire gun footing',V.add(pos,[0,-29,0]),{anchored:true,hp:Infinity,model:11+i,r:35,scale:35,yaw:i,spin:0,ore:1,good:'Scrap Metal'});
 }
}
const silverDeskEye=[-61,54,80];
function silverLiftHeight(t){
 // Six seconds to transfer a load at each end. Start at mid-travel.
 const phase=(t+24)%84;
 const travel=phase<6?0:phase<42?smoothStep((phase-6)/36):phase<48?1:1-smoothStep((phase-48)/36);
 return p.mission?.expeditionState?.silverFlight?.liftHeight??(-73+162*travel);
}
const silverBeaconSites=[[-70,67,90],[-52,67,90],[-80,107,36],[-38,107,36],[-80,107,8],[-38,107,8]];
function visitSilverSpire(port,r,basis,t=worldClock){
 r.mesh('silver-outcrop',Landmarks.silverOutcrop,port.pos,1,basis,16);
 r.mesh('silver-lift-works',Landmarks.silverLiftWorks,port.pos,1,basis,17);
 if(r.glow){
  const flash=Math.max(0,Math.cos(t*3.4))**8;
  for(const site of silverBeaconSites)r.glow(mountToWorld(site,port.pos,basis,1),'#ff3824',1.3+flash*3.4);
  for(const x of [-10,12])r.glow(mountToWorld([x,-26,109.3],port.pos,basis,1),'#ff9a37',4);
  for(const x of [-78,-40])for(let y=-81;y<=99;y+=18)
   r.glow(mountToWorld([x,y,33.45],port.pos,basis,1),'#ffb95f',1.9);
 }
 const height=silverLiftHeight(t);
 r.mesh('silver-ore-lift',Landmarks.silverLiftCar,mountToWorld([-59,height,20],port.pos,basis,1),1,basis,9);
}
const silverCloud={name:'Silver Spire cloud',kind:'nebula',pos:[-58350,0,9214],axes:[13000,6000,14000],r:14000,
 cos:silverFields[0].cos,sin:silverFields[0].sin,visibility:1200,color:'#00465a',cloudScatter:true,pockets:[]};
function placeSilentArchCloud(){
 hazardZones=[{...silverCloud,exclusions:[silverOpenings[2]]},{name:'Silent Arch primary',kind:'stellar atmosphere',pos:silverSun.pos,r:silverSun.atmosphere,star:silverSun},
  {name:'Cedar shelf discharge',kind:'radiation',pos:[-38282,0,19725],r:700,height:2200,dose:20}];
}
function silverViewFog(eye,local){
 const depth=zoneDepth(silverCloud,eye);if(!depth)return local;
 // The sensor desk is in a clearing. Looking through its windows still shows the bank beyond the rock.
 const pocket=silverOpenings[2],offset=V.sub(pocket.pos,eye);
 return {...local,density:depth*Math.log(20)/(.65*silverCloud.visibility),color:silverCloud.color,cloudScatter:true,
  voidRadius:pocket.r,voidOffset:offset};
}
const silverStones=[[.6,.2,-.2,10],[.2,.8,.3,60],[.4,-.7,-.2,10],[-.3,-.3,.8,30],[-.2,-.1,-.6,90],[-.7,.4,-.4,60]];
function updateSilverRocks(){
 streamSurveyStones('Silent Arch','silverCell',silverFields,silverStones,
  (pos,r)=>silverOpenings.some(q=>dist(q.pos,pos)<q.r+r*1.6)||silverWatchPosts.some(q=>dist(q,pos)<r*1.6+80));
}
// The view down an open lock samples the receiving grid without adding
// contacts, allocating entity IDs or touching the current flight's save.
function visitSurveyCells(system,tag,fields,slots,excluded,point,grid,known,emit){
 const cell=400,active=new Set();
 for(const field of fields){
  if(dist(point,field.pos)>(field.r||Math.max(...field.axes))+field.reach+cell)continue;
  const rings=Math.ceil(field.reach/cell);
  for(let x=-rings;x<=rings;x++)for(let y=-rings;y<=rings;y++)for(let z=-rings;z<=rings;z++){
   const index=[grid[0]+x,grid[1]+y,grid[2]+z],center=index.map(n=>(n+.5)*cell);
   if(dist(point,center)>field.reach+cell/2||!zoneDepth(field,center))continue;
   const id=field.name+'/'+index.join(',');active.add(id);if(known.has(id))continue;
   const random=seeded(system+'/'+id);if(random()<field.empty)continue;
   for(const [i,[dx,dy,dz,size]] of slots.entries()){
    const pos=V.add(center,[dx*200,dy*200,dz*200]),r=size*.5,stone=id+'/'+i,model=Math.floor(random()*24),yaw=random()*2*Math.PI;
    if(p.spireMined?.[stone]||excluded(pos,r))continue;
    emit(field.fragmentName||field.name+' planetary fragment',pos,{[tag]:id,spireStone:stone,r,scale:r,model,yaw,spin:0,ore:2,good:field.ore,fieldRock:true});
   }
  }
 }
 return active;
}
function streamSurveyStones(system,tag,fields,slots,excluded,escort=null){
 const grid=flight.pos.map(v=>Math.floor(v/400)),second=escort?.map(v=>Math.floor(v/400));
 const key=grid.join(',')+(second?'|'+second.join(','):'');
 if(flight[tag]===key)return;flight[tag]=key;
 const known=flight[tag+'s']||new Set(),emit=(name,pos,props)=>add('rock',name,pos,props);
 const active=visitSurveyCells(system,tag,fields,slots,excluded,flight.pos,grid,known,emit);
 // A separated escort still needs the field ahead of its own bow. Retain
 // shared cells once, including mined ones, until both ships leave.
 if(second&&second.some((v,i)=>v!==grid[i])){
  const seen=new Set([...known,...active]);
  for(const id of visitSurveyCells(system,tag,fields,slots,excluded,escort,second,seen,emit))active.add(id);
 }
 world=world.filter(e=>!e[tag]||active.has(e[tag]));flight[tag+'s']=active;
}

const silverPatrolSites=[[-48530,1000,16815],[-51574,1000,20480],[-56217,1000,21996],[-61195,1000,21808]];
const spireFlightCalls=['silverArrive','silverCount','silverBearing','silverLead','silverWires','silverQuiet','silverDesk','silverStaff','silverRadar','silverDeadline','silverChart','silverPlan','silverBore'];
function silverDepartureDesk(){
 return p.slot==='classic'&&p.port==='Kyoto Base'&&chartedBrassSpire()&&expeditionLeg()==='archDeparture';
}
function silverYardHull(){
 return dealerStock('ship').find(i=>U.ships[i].name==='Lintel');
}
function silverDepartureNote(){
 const hull=ship(),i=silverYardHull(),same=i===p.ship,light=hull.repairCapacity<16;
 const personal=same?'Two Lintels on the same frequency. Check under your seat for a spanner. If you find one, I know who left it there.':
  light?'I used to fly a light ship too. Once I came home with a piece of canopy buttoned inside my cuff.':
  'I’ll watch for your '+esc(hull.name)+' from the lift. You’ll hear me before you see us.';
 const stock=same||i==null?'':button('Inspect Lintel · '+num(shipCost(i))+' cr','silverhull','smallBtn');
 return '<article class="dockbanner silver-wire"><span class="eyebrow">Silver Spire · Relief flight</span><h2>Aki Noda</h2>'+
  '<p>'+personal+'</p><p>Keep batteries for the climb after the patrol. The cruiser can see into the top of the shaft.</p>'+
  silverPreflight()+'<div class="actions">'+button('Inspect guns','armtab:guns','smallBtn')+
  button('Repairs & reserves','service','smallBtn')+stock+'</div></article>';
}
function inspectSilverHull(){
 if(mode!=='station'||lastPortTab!=='concourse'||!silverDepartureDesk())return;
 const i=silverYardHull();if(i==null||i===p.ship)return;
 counter.stock='dealer';counter.selected.ship=i;stationPage('ships');
}
function buildSilverPatrol(s,i){
 const patrol=s.silverFlight.patrols[i];
 if(!patrol||patrol.gone)return;
 for(let slot=0;slot<4;slot++){
  const pos=V.add(silverPatrolSites[i],[[0,0,0],[-82,35,-90],[82,35,-90],[0,-42,-155]][slot]);
  archActor('picket'+i+'-'+slot,'Governor’s patrol '+(i+1)+' · '+(slot?'escort '+slot:'lead'),slot?11:12,pos,slot?190:315,
   {foe:true,silverPatrol:i,passSlot:slot,cloak:patrol.engaged?0:1,gunIndex:slot?6:8});
 }
}
// The radio, the ship tags and the lift desk's unanswered roll share
// identities. Never infer a pilot's fate from loss of the ship signal.
const silverCrew={
 first0:['Kaoru Imai','first flight'],first1:['Tomoe Abe','Serpent wing Two'],first2:['Ren Iwai','Serpent wing Three'],
 relief0:['Aki Noda','ore lift lead'],relief1:['Kei Isoda','Second flight 2'],relief2:['Toru Mori','Second flight 3'],
 lift0:['Ena Sano','Third flight 1'],lift1:['Sora Kai','Third flight 2'],lift2:['Yui Ueda','Third flight 3'],lift3:['Rei Ito','Third flight 4'],
 reserve0:['Haruto Nishi','reserve lead'],reserve1:['Mio Kato','Silver Spire reserve 2'],
 reserve2:['Jun Seki','Silver Spire reserve 3'],reserve3:['Rin Ota','Silver Spire reserve 4']
};
function copySilverRoll(s){
 const reported=s.silverFlight?.battle?.reported;
 if(!reported)return;
 const missing=(p.mission.archLost||[]).filter(id=>Object.hasOwn(silverCrew,id));
 if(!missing.length)return;
 recordObservation('station',['Chugoku','Kyoto Base'],'Kyoto Base','Onda’s survey chart',{brassSpire:true},'Chugoku');
 const entry=p.notebook[ondaBookKey];
 entry.silverRoll=missing.map(id=>silverCrew[id].slice());
}
function silverRollRows(entry){
 if(!Array.isArray(entry?.silverRoll))return [];
 return entry.silverRoll.filter(row=>Array.isArray(row)&&row.length===2&&row.every(value=>typeof value==='string'));
}
// Sumi receives the first launch's manifest at supper. Kaoru can lead
// the next relief flight. Aki's family is still waiting at the wake.
function silverRescueWire(){
 const entry=p.notebook?.[ondaBookKey],rows=silverRollRows(entry);
 if(!rows.length)return '';
 if(typeof entry.silverWire==='string')return entry.silverWire;
 const found=rows.find(([name])=>name===silverCrew.first0[0])||rows.find(([name])=>name!==silverCrew.relief0[0]);
 const aki=rows.some(([name])=>name===silverCrew.relief0[0]);
 const report=found?'We pulled '+found[0]+' out of a pod under the cage. '+(found[0]===silverCrew.first0[0]?
  'Kaoru wants a fresh ship. I told the yard to make her finish her tea first.':'I had to cut the harness. They’re sewing it up on the kitchen table.'):'';
 const waiting=aki?'Aki’s set is still quiet. I’ve given her family the key to the radio room.':
  rows.length>1?'The next launch is still out. Leave the other lines open.':'You can close the book for this watch.';
 entry.silverWire=[report,waiting].filter(Boolean).join(' ');
 if(found)entry.silverReturned=found[0];
 log('Silver Spire · Yae Morita to the lift desk · '+entry.silverWire);
 return entry.silverWire;
}
function silverRollCard(entry){
 const roll=silverRollRows(entry);
 if(!roll.length)return '';
 const back=roll.length>=5,wire=typeof entry.silverWire==='string'?entry.silverWire:'';
 // Earlier pilots kept only the written reply. Never use flight order or
 // a missing transponder to guess who came back.
 const returned=wire&&roll.find(([name])=>name===entry.silverReturned||
  !entry.silverReturned&&wire.startsWith('We pulled '+name+' out of a pod under the cage.'))?.[0];
 const lines=group=>group.map(([name,call])=>'<li>'+esc(name)+
  (returned===name?'<strong>Rescued</strong>':'')+' <small>'+esc(call)+'</small></li>').join('');
 const title=back&&entry.ondaChart?'Turn over Onda’s chart':wire?'Silver Spire · Flight roll':'Silver Spire · Unanswered calls';
 return '<details class="silver-roll"><summary>'+title+' · '+(roll.length===1?'1 signal lost':roll.length+' signals lost')+(returned?' · 1 rescued':'')+'</summary>'+
  '<article><div class="roll-pages"><div><b>Silver Spire · Lift desk</b><ol>'+lines(roll.slice(0,5))+'</ol>'+
  '<p>'+(back?'He wrote them down in the order we lost their signals. The pencil went through the paper on the fifth name.':'I copied the calls while the flight was regrouping.')+
  ' I left room beside each one for the rescue crews to write back.</p></div>'+
  (roll.length>5?'<div><b>Later calls · Rook’s hand</b><ol start="6">'+lines(roll.slice(5))+'</ol></div>':'')+'</div>'+
  (wire?'<div class="lift-reply" tabindex="-1"><b>Yae Morita · First launch back</b><p>'+esc(wire)+'</p></div>':'')+'</article></details>';
}
// Keep the arriving flight inside the cleared pocket around the hole,
// in view for the count. Throttle is released once, never on Continue.
const silverArrivalSlots={onda:[25,26,138],first0:[-48,17,184],first1:[89,0,197],first2:[-108,-22,209]};
function stageSilverArrival(s){
 const r=s.silverFlight,hole=archPortal();
 if(s.ships.onda||r.receiving||r.marked||!hole||dist(flight.pos,hole.pos)>300)return;
 const lift=laneRoutePort('Ryuku Base');
 if(!lift)return;
 flight.throttle=0;
 r.receiving=flight.pos.slice();
 for(const [role,slot] of Object.entries(silverArrivalSlots)){
  const e=expeditionShip(role);if(!e)continue;
  e.pos=mountToWorld(slot,flight.pos,flight.direction,1);
  const to=V.sub(lift.pos,e.pos);
  Object.assign(e,{yaw:Math.atan2(to[0],to[2]),pitch:Math.atan2(to[1],Math.hypot(to[0],to[2])),roll:0,vel:[0,0,0],thrust:0});
 }
}
const silverOverflight={onda:[75,155,95],first0:[-105,175,-130],first1:[140,200,-178],first2:[-175,225,-226]};
// The idle formations are below the lowest point of the mine, still
// inside the surveyed clearing. Line up on Cedar in the order they'll
// occupy ahead of (relief) and behind (lift) the departing pilot.
const silverStandby=[[-70,-245,85],[93,-245,117],[-116,-245,150],
 [138,-250,-181],[-162,-250,-213],[185,-250,-244],[-208,-250,-276]];
function buildSilverFlights(s){
 const run=s.silverFlight;
 copySilverRoll(s);
 for(let i=0;i<3;i++)archActor('first'+i,silverCrew['first'+i].join(' · '),11,V.add([-58829,0,17086],[(i-1)*85,i*30,-i*110]),345,{passSlot:i});
 const lift=laneRoutePort('Ryuku Base').pos,aim=V.sub(archSites().gallery,lift);
 const yaw=Math.atan2(aim[0],aim[2]),heading=V.basis(yaw);
 for(let i=0;i<silverStandby.length;i++){
  const group=i<3?0:1,slot=i<3?i:i-3,role=(group?'lift':'relief')+slot;
  const pos=mountToWorld(silverStandby[i],lift,heading,1);
  const title=silverCrew[role].join(' · ');
  archActor(role,title,i===0?44:11,pos,310,{silverWing:i,passSlot:i,yaw,gunIndex:6,...(i===0?{hullIndex:U.ships.findIndex(h=>h.model===44)}:{})});
 }
 stageSilverArrival(s);
 if(run.battle?.reserves)buildSilverReserves();
 for(let i=0;i<silverPatrolSites.length;i++)buildSilverPatrol(s,i);
}
function silverContactHostile(e){
 const patrol=p.mission?.expeditionState?.silverFlight?.patrols[e.silverPatrol];
 return !!patrol?.engaged&&!patrol.leaving&&!patrol.gone&&!e.dead;
}
function moveSilverShip(e,s,dt){
 const run=s.silverFlight;
 if(run.receiving&&silverArrivalSlots[e.expeditionRole]){
  // Let a pilot who flies on ahead take the wing along immediately.
  if(!run.marked&&dist(flight.pos,run.receiving)<90){e.thrust=0;return true}
  delete run.receiving;
  for(const role of Object.keys(silverArrivalSlots)){const pilot=expeditionShip(role);if(pilot)delete pilot.thrust}
 }
 if(e.cedarDefense)return moveCedarDefender(e,s,dt);
 if(run.battle&&moveSilverBattleShip(e,s,dt))return true;
 // Keep the inbound pilots above the ore machinery as Rook passes
 // over it and banks back toward the berth. Preserve world up in a turn.
 const seat=silverOverflight[e.expeditionRole];
 if(seat&&(s.phase==='refuge'||s.phase==='approach')&&dist(flight.pos,archSites().refuge)<1200&&!archVictim(e)){
  const offset=mountToWorld(seat,[0,0,0],V.basis(flight.yaw),1);
  offset[1]+=Math.max(0,archSites().refuge[1]-flight.pos[1]);
  followWingSlot(e,dt,flight.direction.map(axis=>V.dot(axis,offset)));return true;
 }
 if(e.silverWing!=null&&!run.launched){
  // The pilot turns over the berth while the crews answer the desk.
  // Wait until even the trailing seats can climb past the overhang.
  if(!run.joined||s.phase==='approach'&&dist(flight.pos,archSites().refuge)<740){
   e.vel=[0,0,0];return true;
  }
  run.launched=true;
 }
 if(e.silverPatrol==null)return false;
 const patrol=run.patrols[e.silverPatrol];
 if(patrol.leaving!=null){steerPatrol(e,V.add(e.pos,[500,70,500]),245,dt);return true}
 if(patrol.engaged)return false;
 const lead=expeditionShip('picket'+e.silverPatrol+'-0');
 const aim=!e.passSlot||!lead?flight.pos:V.add(lead.pos,[(e.passSlot%2?1:-1)*80,35,-90*e.passSlot]);
 steerPatrol(e,aim,195,dt);return true;
}
function updateSilverPatrols(s,dt){
 const run=s.silverFlight;
 for(const [i,site] of silverPatrolSites.entries()){
  let patrol=run.patrols[i];
  if(!patrol&&!run.inside&&dist(flight.pos,site)<2500){patrol=run.patrols[i]={};buildSilverPatrol(s,i);save()}
  if(!patrol||patrol.gone)continue;
  if(run.inside){
   if(patrol.leaving==null){patrol.leaving=5;save()}
   patrol.leaving-=dt;
   if(patrol.leaving<=0){
    patrol.gone=true;world=world.filter(e=>e.silverPatrol!==i);save();
   }
  }else if(!patrol.engaged){
   const lead=expeditionShip('picket'+i+'-0');
   if(lead&&dist(flight.pos,lead.pos)<1000){
    patrol.engaged=true;for(const escort of archActors('picket'+i+'-'))escort.cloak=0;save();
   }
  }
 }
}
function updateSilverApproach(s,dt){
 const r=s.silverFlight,port=laneRoutePort('Ryuku Base'),range=dist(flight.pos,port.pos);
 queueFlightOrders(r,...spireFlightCalls.slice(0,3));
 playFlightOrders(r,archTalk,silverClipSeconds);
 if(!r.marked&&r.heard.includes('silverBearing')){
  r.marked=true;queueFlightOrders(r,'silverLead');archPhase('refuge');
 }
 if(r.marked&&!r.half&&range<9000){r.half=true;queueFlightOrders(r,'silverWires','silverQuiet');save()}
 if(r.half&&!r.near&&range<5000){r.near=true;r.liftHeight=silverLiftHeight(worldClock);queueFlightOrders(r,...spireFlightCalls.slice(6,11));save()}
 if(r.half&&!r.inside&&range<1500){r.inside=true;selectExpedition();save()}
 if(r.liftHeight!=null){
  // The relief crew calls the lift up and parks it. Save the speed too,
  // so a reload near the headgear doesn't restart at full travel speed.
  const gap=Math.max(0,89-r.liftHeight);
  r.liftSpeed=Math.min(7,(r.liftSpeed||0)+dt*2,Math.sqrt(4*gap));
  r.liftHeight+=Math.min(gap,r.liftSpeed*dt);
 }
 updateSilverPatrols(s,dt);
 if(!r.joined&&(!r.battle||r.inside)&&r.heard.includes('silverChart')){
  r.joined=true;queueFlightOrders(r,'silverPlan','silverBore');archPhase('approach');
  if(r.battle)s.silverCheckpoint=JSON.parse(JSON.stringify(p));save();
 }
}
const silverClipSeconds={
 silverArrive:7.04,silverCount:9.2,silverBearing:8.0,silverLead:8.0,
 silverWires:9.44,silverQuiet:6.88,silverDesk:8.72,silverStaff:7.92,
 silverRadar:8.56,silverDeadline:8.08,silverChart:7.76,silverPlan:7.04,
 silverBore:9.04,retreatFirstFeed:7.44,retreatWait:6.24,retreatComeIn:5.68,
 silverReserve:7.44,silverOwnShip:8.16,silverRecall:8.4,
 silverLastCall:6.8,silverAbort:6.56,silverConfirm:5.76,
 silverFifthLoss:6.64,silverSight:8.48,silverFirstLoss:7.04,
 silverTwoLost:6.08,silverTakeSlot:5.68,silverThirdLoss:6.88,
 silverFourthLoss:7.36,silverShield:6.96
};

const silverWindows={lift:'Ore lift',cut:'Receiving cut'};
function showSilverWindow(view){
 if(!surveyedSilentArch()||p.port!=='Ryuku Base'||!Object.hasOwn(silverWindows,view))return;
 showPortWindow('silverWindow-',view,silverWindows,'Silver Spire','Lift desk','Landing deck','concourse');renderSilverWindow();
}
function renderSilverWindow(){
 const port=laneRoutePort('Ryuku Base'),basis=V.basis(port.yaw,port.pitch,port.roll),at=v=>mountToWorld(v,port.pos,basis,1);
 const lift=lastPortTab==='silverWindow-lift',eye=at(lift?silverDeskEye:[-43,9,-61]);
 const height=silverLiftHeight(worldClock);
 const aim=at(lift?[-59,height,20]:[8,1,-112]);
 renderWorld(lookAt(eye,aim,1.17,basis[1]),true);
}

const silverRecallCalls=['silverRecall','silverLastCall','silverAbort'];
const silverLossCalls=[['silverFirstLoss'],['silverTwoLost','silverReserve','silverConfirm','silverOwnShip','silverTakeSlot'],
 ['silverThirdLoss'],['silverFourthLoss'],['silverFifthLoss']];
const silverHitLimits={first1:1,relief1:5,relief2:5,lift0:5,lift1:5,lift2:5,lift3:5};
function applySilverBattleHit(ship,s,damage){
 const role=ship.expeditionRole,r=s.silverFlight,b=r.battle;
 if(role==='first0'&&!r.heard.includes('silverShield')||role==='relief0'&&b.reported<4){
  ship.health=Math.max(ship.health,ship.maxHealth*.99);return;
 }
 if(!b.hold||b.losses>=5||!silverHitLimits[role]||damage<=0)return;
 b.hits[role]=(b.hits[role]||0)+1;
 if(b.hits[role]>=silverHitLimits[role])ship.health=0;
}
function buildSilverReserves(){
 const anchor=[-42532,2000,17084];
 for(let i=0;i<4;i++){
  const pos=V.add(anchor,[[0,0,0],[-72,25,-90],[72,25,-90],[0,-40,-155]][i]);
  // The seven relief pilots already occupy seats 0–6 on Onda’s wing.
  archActor('reserve'+i,silverCrew['reserve'+i].join(' · '),i===0?12:11,pos,335,{gunIndex:7,passSlot:7+i});
 }
}
function reportSilverLosses(s){
 const r=s.silverFlight,b=r.battle;
 while(b.reported<Math.min(5,b.losses)){
  const calls=silverLossCalls[b.reported++];
  copySilverRoll(s);
  queueFlightOrders(r,...calls);
  if(b.reported===2){b.reserves=true;buildSilverReserves()}
  save();
 }
}
function moveSilverBattleShip(e,s,dt){
 const role=e.expeditionRole,b=s.silverFlight.battle;
 if(s.phase==='ridge'&&role==='onda'){
  const port=archPort();steerPatrol(e,port.cedarRetreat?cedarLock(port):port.pos,380,dt);return true;
 }
 if(s.phase!=='patrol'||!b.hold)return false;
 if(role==='onda'){
  if(dist(e.pos,b.hold)>120||!archVictim(e)){
   steerPatrol(e,b.hold,350,dt);return true;
  }
 }
 const onda=expeditionShip('onda');
 if(onda&&role.startsWith('advance')&&dist(e.pos,onda.pos)>1970){
  steerPatrol(e,onda.pos,315,dt);return true;
 }
 if(onda&&!e.expeditionFoe&&e!==onda&&!archVictim(e)){
  const slot=e.passSlot??0;
  followWingSlot(e,dt,[(slot%2?1:-1)*(65+45*slot),20+slot*25,(role.startsWith('first')?-1:1)*(145+60*slot)],onda);return true;
 }
 return false;
}
function clearSilverRecall(r){
 const b=r.battle;
 delete b.warning;delete b.elapsed;
 r.calls=r.calls.filter(k=>!silverRecallCalls.includes(k));r.heard=r.heard.filter(k=>!silverRecallCalls.includes(k));
 if(radio?.orderBook===r&&silverRecallCalls.includes(radio.flightOrder)){AudioDeck.stopVoice();radio=null}
}
// Save the regroup before committing to either gallery approach. Keep the
// lift as a separate choice in case the pilot needs the earlier reserves.
function recordGalleryFlight(s){
 save();
 if(!s.silverCheckpoint||mode!=='flight'||p.hull<=0||s.galleryRecord)return;
 const pilot=JSON.parse(JSON.stringify(p,(k,v)=>k==='silverCheckpoint'||k==='galleryRecord'?undefined:v));
 s.galleryRecord={pilot};
 save();
}
function retryGalleryFlight(){
 const s=p.mission?.expeditionState;
 if(mode!=='dead'||!s?.silverCheckpoint||!s.galleryRecord||s.leg!=='archAttack')return;
 retryExpeditionFlight('silverCheckpoint',s.galleryRecord);
}
function updateSilverBattle(s,dt){
 const r=s.silverFlight,b=r.battle,onda=expeditionShip('onda'),site=archSites().gallery;
 if(s.phase==='patrol'){
  if(!archActors('advance').length){
   clearSilverRecall(r);
   for(const role of ['onda','first0','relief0']){
    const pilot=expeditionShip(role);if(pilot)pilot.health=Math.max(pilot.health,pilot.maxHealth*.75);
   }
   queueFlightOrders(r,'resume');archPhase('ridge');if(onda)maneuver('formation',onda);reportSilverLosses(s);recordGalleryFlight(s);return true;
  }
  if(!onda)return true;
  const gap=dist(flight.pos,onda.pos),fort=dist(flight.pos,site);
  if(b.warning===3&&r.heard.includes('silverAbort')){
   retryExpeditionFlight('silverCheckpoint');notify('Flight scattered · restored at the Silver Spire ore lift');return true;
  }
  if(b.warning&&b.warning<3&&gap<2500){clearSilverRecall(r);selectExpedition(true);save();return true}
  if(!b.warning&&gap>3000){b.warning=1;b.elapsed=0;queueFlightOrders(r,'silverRecall');selectExpedition(true);save()}
  else if(b.warning&&b.warning<3){
   b.elapsed+=dt;
   if(b.elapsed>=30||fort<(b.warning===1?8500:7500)){
    b.warning++;b.elapsed=0;queueFlightOrders(r,silverRecallCalls[b.warning-1]);save();
   }
  }
  return true;
 }
 if(['ridge','siege','berth'].includes(s.phase)&&!b.landing)reportSilverLosses(s);
 if((s.phase==='siege'||s.phase==='berth')&&archPort().cedarRetreat)updateCedarScreens(s);
 if(s.phase==='berth'&&archPort().cedarRetreat&&!b.landing&&s.age>=25)queueFlightOrders(r,'retreatWait');
 if(s.phase!=='ridge')return false;
 if(!b.sighted&&onda&&dist(onda.pos,site)<11750){b.sighted=true;queueFlightOrders(r,'silverSight');save()}
 if(b.sighted&&dist(flight.pos,site)<6250){
  manualFlight();flight.cruise=false;queueFlightOrders(r,'silverShield','feeds');archPhase('siege');save();
 }
 return true;
}
