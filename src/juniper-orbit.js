'use strict';

const ridgeHeading=[.293520,-.016404,.954519,.049698];
const ridgeAttacks=[[4600,0,-2800],[3877,0,-1841],[3000,0,-1800],[2200,100,-1241]];
const ridgeStations=[[2866,0,-1673],[2480,0,-1324]];
const ridgeRoles=[['ward','amberTwo'],['kiln','kilnTwo']];
const ridgeCallSeconds={orbit:9,ridgePair:6.48,ridgeChannel:4.16,amber:6,kilnSight:7.28,ridgeJoin:4.24,kilnHeavy:5.52,shadow:7,amberTurn:6.88,kilnTurn:5.2,
 amberClose:7.2,kilnClose:6.24,ridgeCross:3.84,quarter:4.0,wound:7,dim:3.68,lastLight:3.52,sunk:6,second:6,breakoff:7,ridgeReceipt:4.08,ridgePad:6.56,run:6,ridgeFirst:4.32,ridgeLostAmber:3.6,ridgeLostKiln:4.96};
function ridgeInterceptorRole(group,wave,slot){return 'ridge-'+group+'-'+wave+'-'+slot}
function buildRidgePatrol(s,group){
 const r=s.ridgeFlight,form=surveyFormation(ridgeAttacks[group],ridgeHeading,juniperFix),gun=U.guns.findIndex(g=>g.name==='Ghost Current');
 for(const [i,slot] of [[-25,0,0],[25,0,0],[0,25,0]].entries()){
  rescueActor(ridgeInterceptorRole(group,r.waves[group],i),'Choir '+(group+1)+' · '+(i+1),38,form.position(slot),240,true,
   {ridgePatrol:group,passSlot:i,gunIndex:gun,gunLoadout:[gun,gun,gun],shield:0,cloak:1,faction:'Nomads',yaw:form.yaw,pitch:form.pitch});
 }
}
function buildRidgeDefense(s){
 const r=s.ridgeFlight,gun=U.guns.findIndex(g=>g.name==='Lucero Mk II');
 for(let group=0;group<4;group++)buildRidgePatrol(s,group);
 for(const [group,fix] of ridgeStations.entries()){
  const form=surveyFormation(fix,ridgeHeading,juniperFix);
  for(const [i,offset] of [[0,0,0],[-45,0,14]].entries()){
   const role=ridgeRoles[group][i],name=[['Ellis Ward · Amber lead','Amber Two'],['Kiln Lead','Kiln Two']][group][i];
   rescueActor(role,name,Models.shipIndex('Anubis'),form.position(offset),i?630:930,false,{ridgeAlly:group,passSlot:i,gunIndex:gun,gunLoadout:[gun,gun,gun],yaw:form.yaw,pitch:form.pitch});
  }
 }
 const kade=rescueActor('kade','Nami Kade',6,juniperFix(2647,0,-2404),990,false,{gunIndex:gun,gunLoadout:[gun,gun,gun]});
 if(kade&&r.kadePort&&!kade.npcPort){kade.npcPort={...r.kadePort,port:laneRoutePort('Toledo').id,ticket:++portQueueTicket};kade.docked=r.kadePort.phase==='docked'}
 if(r.heavyAt!=null)evacHeavy('flagship','Choir launch vessel',juniperFix(7132,0,-4182),{cloak:1});
 if(r.sunkAt!=null)evacHeavy('secondHeavy','Choir reinforcement',juniperFix(6350,0,-5080),{cloak:1});
 return ridgeObjective(s);
}
function ridgeInterceptor(e){
 return e?.ridgePatrol!=null&&e.cloak<.85&&!e.dead&&!e.docked;
}
function ridgeObjective(s){
 if(s.phase==='berth')return laneRoutePort('Toledo');
 const heavy=expeditionShip('flagship')||expeditionShip('secondHeavy');
 if(heavy)return heavy;
 const chosen=target(),marked=obj();
 if(s.phase==='screen'&&ridgeInterceptor(chosen))return chosen;
 if(ridgeInterceptor(marked))return marked;
 return nearest(expeditionHostiles().filter(e=>e.cloak<.85),flight.pos)||expeditionShip('ward');
}
function ridgeVictim(e,s){
 const r=s.ridgeFlight,role=e.expeditionRole,flag=expeditionShip(r.sunkAt==null?'flagship':'secondHeavy');
 if(e.ridgePatrol!=null){
  if(e.passSlot===0&&e.ridgePatrol<3&&dist(flight.pos,cellColony)<5500||e.ridgePatrol===3&&e.passSlot===1)return flight;
  return expeditionShip(ridgeRoles[e.ridgePatrol%2][e.passSlot===2?1:0])||expeditionShip('kade')||flight;
 }
 if(e.evacHeavy)return nearest(expeditionShips().filter(q=>!q.expeditionFoe&&!q.docked).concat(flight),e.pos);
 if(flag&&flag.cloak<.95)return flag;
 return nearest(expeditionHostiles().filter(q=>q.cloak<.85),e.pos);
}
function moveRidgeShip(e,s,dt){
 const r=s.ridgeFlight,role=e.expeditionRole;
 if(e.ridgePatrol!=null||e.evacHeavy){
  const at=e.evacHeavy?(role==='flagship'?r.heavyAt:r.sunkAt):r.waveAt[e.ridgePatrol];
  e.cloak=clamp(1-(r.clock-at-1)/2,0,1);
  if(e.cloak>.85){e.vel=[0,0,0];return true}
 }
 if(e.npcPort)return updateNpcPort(e,dt);
 if(role==='kade'&&s.phase==='berth'){
  updateNpcRoute(e,dt,laneRoutePort('Toledo'));if(e.npcPort)e.npcPort.holdDocked=true;return true;
 }
 const target=ridgeVictim(e,s);
 if(e.evacHeavy){if(target)updateDefenseBattery(e,target,dt);return true}
 if(target&&dist(e.pos,target.pos)>610){steerPatrol(e,target.pos,e.expeditionFoe?285:350,dt);return true}
 if(target)return false;
 if(role==='kade')followWingSlot(e,dt,[85,25,120]);return true;
}
// Patrol steering and close combat both bring multiple wings onto the
// same sight line. Resolve their intended motion together, before any
// phase change copies the ships. Scripted ships do not bounce off each
// other in the general collision solver.
function separateRidgeTraffic(records,playerFrom,dt){
 if(!(dt>0))return;
 const ships=[];
 for(const [e,start] of records){
  if(!e.expeditionRole||e.dead||e.docked||e.cloak>.85)continue;
  // The launch vessel's prow extends 3.6 model units beyond its centre.
  const radius=e.evacHeavy?4*e.scale:14;
  ships.push({e,start,radius,fixed:!!(e.evacHeavy||e.npcPort)});
 }
 // In a pack the correction for a third ship can close the first gap
 // again. Settle the wing twice but give way to the player just once.
 for(let pass=0;pass<2;pass++){
  if(pass&&playerFrom)ships.push({e:flight,start:playerFrom,radius:16,fixed:true});
  for(let i=0;i<ships.length;i++)for(let j=i+1;j<ships.length;j++){
   const a=ships[i],b=ships[j];
   if(!a.fixed||!b.fixed)separateRidgePair(a,b,dt);
  }
 }
}
function separateRidgePair(a,b,dt){
 const radius=a.radius+b.radius;
 if(Math.abs(a.start[0]-b.start[0])>radius+100)return;
 const offset=V.sub(a.start,b.start),gap=V.len(offset);
 if(gap>radius+100)return;
 const axis=gap>1e-6?V.mul(offset,1/gap):[1,0,0];
 const relative=V.sub(a.e.vel,b.e.vel),opening=V.dot(relative,axis);
 const maxClosing=Math.max(-54,Math.min(3,1/dt)*(gap-radius));
 const brake=-opening-maxClosing;
 if(brake<=0)return;
 // Preserve the pass across the bow. On a direct intercept pick a
 // consistent side so two fighters don't stall nose to nose.
 let change=V.mul(axis,brake);
 if(V.len(V.sub(relative,V.mul(axis,opening)))<35){
  const side=V.unit(V.cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0]));
  change=V.add(change,V.mul(side,Math.min(35,brake)));
 }
 // Never move the player, a docking pilot or a capital ship. A fast
 // player ramming a fighter still hits its mesh rather than pushing it
 // along at cruise speed.
 const share=a.fixed||b.fixed?1:.5;
 change=V.mul(change,Math.min(share,360/V.len(change)));
 if(!a.fixed){a.e.vel=V.add(a.e.vel,change);a.e.pos=V.add(a.e.pos,V.mul(change,dt))}
 if(!b.fixed){b.e.vel=V.sub(b.e.vel,change);b.e.pos=V.sub(b.e.pos,V.mul(change,dt))}
}
const ridgeAttackCalls=new Set(['kilnHeavy','shadow','amberTurn','kilnTurn','amberClose','kilnClose','ridgeCross','quarter','wound','dim','lastLight']);
function updateRidgeRecall(s){
 const r=s.ridgeFlight,second=expeditionShip('secondHeavy');
 if(second&&second.cloak<.85&&s.phase==='reinforcement')queueFlightOrders(r,'second');
 // A fast kill can leave several damage reports waiting behind other radio
 // traffic. Finish the current transmission, even across a save and restore.
 for(let i=r.calls.length-1;i>=0;i--){
  const key=r.calls[i];
  if(r.orderRecording?.key===key||radio?.orderBook===r&&radio.flightOrder===key)continue;
  if(ridgeAttackCalls.has(key)||key==='second'&&(!second||s.phase==='berth'))r.calls.splice(i,1);
 }
}
function updateRidgeDefense(s,dt){
 const r=s.ridgeFlight;r.clock+=dt;
 if(!s.ridgeCheckpoint&&mode==='flight'){save();s.ridgeCheckpoint=JSON.parse(JSON.stringify(p));save()}
 if(s.phase==='start'){queueFlightOrders(r,'orbit','ridgePair','ridgeChannel','amber','kilnSight','ridgeJoin');expeditionPhase('screen')}
 for(let g=0;g<4&&s.phase!=='berth';g++){
  if([0,1,2].every(i=>s.lost.includes(ridgeInterceptorRole(g,r.waves[g],i)))){
   r.waves[g]++;r.waveAt[g]=r.clock;buildRidgePatrol(s,g);
  }
 }
 if(s.phase==='screen'&&obj()!==ridgeObjective(s))selectExpedition(target()!==expeditionShip('ward'));
 if(r.heard.includes('amber'))r.leadAt??=r.clock;
 if(r.leadAt!=null&&r.clock>=r.leadAt+15&&r.heavyAt==null){
  r.heavyAt=r.clock;queueFlightOrders(r,'kilnHeavy','shadow','amberTurn','kilnTurn');
  repairEvacuationWing();
  expeditionPhase('capital');
 }
 const heavy=expeditionShip('flagship'),lead=expeditionShip('ward');
 if(heavy&&lead&&dist(heavy.pos,lead.pos)<=700&&!r.underGuns){
  r.underGuns=true;queueFlightOrders(r,'amberClose','kilnClose','ridgeCross');
 }
 if(heavy&&r.underGuns){
  for(const [fraction,key] of [[.75,'quarter'],[.5,'wound'],[.25,'dim'],[.05,'lastLight']])if(heavy.health<=heavy.maxHealth*fraction)queueFlightOrders(r,key);
 }
 if(r.heavyAt!=null&&!heavy&&r.sunkAt==null){
  r.sunkAt=r.clock;queueFlightOrders(r,'sunk');expeditionPhase('reinforcement');
 }
 if(r.sunkAt!=null&&r.clock-r.sunkAt>=40&&s.phase!=='berth'){
  queueFlightOrders(r,'breakoff','ridgeReceipt','ridgePad','run');expeditionPhase('berth');
 }
 if(r.sunkAt!=null)updateRidgeRecall(s);
 if(s.phase==='berth'&&dist(flight.pos,laneRoutePort('Toledo').landingRing)<=300)queueFlightOrders(r,'ridgeFirst');
 playFlightOrders(r,evacuationTalk,ridgeCallSeconds);
}

function choirBatteryDark(e,i){return e.expeditionRole==='flagship'&&e.evacHeavy&&i===0&&e.health<=e.maxHealth*.5}
// A radial silhouette joins distant blades across empty space. Instead
// intersect each continuous pressure skin with the moving reveal plane.
// Each segment stays inside a single section of one blade or the keel.
function choirCutSections(hull,cut,segment){
 for(const rings of hull.choirSections){
  for(let i=1;i<rings.length;i++){
   const a=rings[i-1],b=rings[i];
   for(let j=0;j<a.length;j++){
    const k=(j+1)%a.length;
    let first;
    const edge=(u,v)=>{
     if((u[2]<cut)===(v[2]<cut))return;
     const point=V.mix(u,v,(cut-u[2])/(v[2]-u[2]));
     if(first){
      if(dist(first,point)>.0001)segment(first,point,i,j);
      first=null;
     }else first=point;
    };
    edge(a[j],a[k]);edge(a[k],b[k]);edge(b[k],b[j]);edge(b[j],a[j]);
   }
  }
 }
}
function drawChoirLaunchVessel(e,r,b,t){
 if(e.cloak>=1)return;
 const hull=vesselHullMesh(e),axis=b[2],scale=e.scale;
 let plane=null;
 if(e.cloak>0){
  const bounds=contactTree(hull),cut=bounds.lo[2]+(bounds.hi[2]-bounds.lo[2])*smoothStep(e.cloak);
  plane={cut,axis,scale,origin:V.add(e.pos,V.mul(axis,cut*scale))};
 }
 r.mesh(e.gunboat?'choir-gunboat':'choir-launch-vessel',hull,e.pos,scale,b,7,'#ffffff','art/material-choir.webp',0,plane?.cut);
 drawDefenseBattery(e,r,t,plane);
 if(plane&&hull.choirSections){
  const strength=Math.sin(Math.PI*e.cloak);
  choirCutSections(hull,plane.cut,(a,z,i,j)=>{
   const p=mountToWorld(a,e.pos,b,scale),q=mountToWorld(z,e.pos,b,scale);
   r.beam(p,q,j%3?'#9d8aeb':'#dbfaff',scale*(.005+.008*strength));
   if(j%4===0)r.glow(p,'#9c94ef',scale*(.034+.094*strength));
  });
 }else if(plane)drawCloakBand(e,r,b,hull,plane.cut,e.cloak,'#987dd5','#d7f5fa');
 const fraction=e.health/e.maxHealth;
 for(const side of [-1,1])for(let i=0;i<6;i++){
  const z=-1.52+i*.36;
  if(plane&&z<plane.cut||i>0&&fraction<i/6)continue;
  const pulse=.5+.5*Math.cos(t*2.8-i*.55);
  r.glow(mountToWorld([side*(.58+.07*Math.sin(i)),.14,z],e.pos,b,scale),'#76d5fc',scale*(.028+.022*pulse));
 }
 if(fraction<.5&&(!plane||plane.cut<=-1.14))r.glow(mountToWorld([.57,.29,-1.14],e.pos,b,scale),'#f28853',scale*(.16+.06*Math.sin(t*7)));
}
