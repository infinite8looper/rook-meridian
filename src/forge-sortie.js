'use strict';

const forgeRally=[-17000,-200,-45500];
const forgeWingStart=[-16760,-70,-45417];
// Seconds after Otto reaches the staging volume, in flight roster order.
const forgeEntryDelays={otto:5,anja:30,rebel0:25,rebel1:30,rebel2:15,rebel3:10,rebel4:35};
const forgeBreaks={otto:[-21964,247,-45740],anja:[-21683,-518,-45669],left:[-21682,-26,-45061],right:[-21880,-13,-46416]};
function buildForgeWing(s){
 kesselActor('anja','Anja Reiss · Riveter',25,[-751,-50,-42887],850);
 for(let i=0;i<5;i++){
  const side=i%2?1:-1,rank=Math.ceil(i/2);
  kesselActor('rebel'+i,'Press flight '+(i+1),25,V.add(forgeWingStart,[rank*75,side*14*rank,side*80*rank]),430,{passSlot:i,gunIndex:8});
 }
}
function moveForgeWing(e,s,dt){
 const r=s.forgeSortie,role=e.expeditionRole;
 if(!Object.hasOwn(forgeEntryDelays,role))return false;
 const course=r.pilots[role]??={mark:0};
 if(course.clear||['outbound','open'].includes(s.phase))return false;
 if(r.stagedAt==null){
  if(role==='otto'){
   if(r.clock>7)depotCourse(e,forgeRally,r.clock>55?180:315,dt);
  }else if(role==='anja')followWingSlot(e,dt,[-55,-12,-80],expeditionShip('otto'));
  else e.vel=[0,0,0];
  return true;
 }
 if(r.clock-r.stagedAt<forgeEntryDelays[role]){
  const waiting=role==='otto'?V.add(forgeRally,[0,200,0]):role==='anja'?forgeRally:null;
  if(waiting)depotCourse(e,waiting,250,dt);
  return true;
 }
 const points=forgeBuoys.inbound;
 if(course.mark<points.length){
  // The flights enter on successive clearances and each owns its place in the channel.
  // Steering toward the next light avoids cutting across the outside of an elbow.
  const slot=role==='otto'?0:role==='anja'?-5:e.passSlot*2-4;
  const mark=V.add(points[course.mark],[0,slot,0]);
  if(steerPatrol(e,mark,155,dt))course.mark++;
 }else{
  const exit=forgeBreaks[role]||(e.passSlot%2?forgeBreaks.left:forgeBreaks.right);
  if(steerPatrol(e,exit,220,dt))course.clear=true;
 }
 return true;
}
function forgeSurveyFix(){return kesselLocal('Press flight staging light',forgeRally)}
function forgeSortieOrders(s){
 if(s.phase==='start'||s.phase==='survey')return ['Fly with Otto to the survey light.','Five print-shop pilots are waiting outside the mine perimeter.'];
 if(s.phase==='inbound')return ['Fly the marked passage in single file.','Lamp '+(s.section+1)+' of '+forgeBuoys.inbound.length+' · use local engines'];
 return null;
}
function updateForgeApproach(s,dt){
 if(mode!=='flight')return true;
 const r=s.forgeSortie,otto=expeditionShip('otto'),approaching=['start','survey','inbound'].includes(s.phase);r.clock+=dt;
 if(!r.launched){
  r.launched=true;
  if(!flight.auto&&s.phase==='start'&&otto)maneuver('formation',otto);
  if(s.phase==='start'){s.phase='survey';selectExpedition()}
  save();
 }
 if(!s.forgeCheckpoint){save();s.forgeCheckpoint=JSON.parse(JSON.stringify(p));save()}
 if(!r.yardBanks)r.yardBanks={};
 for(const time of [5,25,30,35])if(r.clock>=time&&!r.yardBanks[time]){r.yardBanks[time]=true;buildForgeGuard(s)}
 updateForgeReserves(s);
 if(r.clock>=1)queueFlightOrders(r,'yardLaunch','yardRoster','yardLayout','yardSounding','yardMeters','meters','yardReady');
 if(r.stagedAt==null&&otto&&dist(otto.pos,forgeRally)<1800){r.stagedAt=r.clock;save()}
 if(s.phase==='survey'&&r.stagedAt!=null&&dist(flight.pos,forgeRally)<1950){
  s.section=0;kesselPhase('inbound');
 }
 if(s.phase==='inbound'){
  if(!otto||dist(flight.pos,otto.pos)>6000){
   r.failed=true;flight.auto=null;flight.throttle=0;flight.cruise=false;save();mode='dead';deathPage();return true;
  }
  const mark=forgeBuoys.inbound[s.section],prior=r.playerPos||flight.pos;
  if(segmentGap(prior,flight.pos,mark)<145){
   if(s.section===0)queueFlightOrders(r,'heat','yardEcho');
   if(s.section+1===forgeBuoys.inbound.length){queueFlightOrders(r,'yardFarLip','hull','attack');kesselPhase('attack')}
   else{s.section++;selectExpedition();save()}
  }
 }
 r.playerPos=flight.pos.slice();
 playFlightOrders(r,kesselFlightTalk);
 if(r.departureFadeAt==null&&r.heard.includes('yardMeters'))r.departureFadeAt=r.clock;
 return approaching;
}

const forgeYardWatch=[
 ['flag','IDS Pendulum',[-24059,-500,-45620],0],
 ['flag','IDS Tidemark',[-24059,500,-43620],-Math.PI/2],
 ['flag','IDS Ironsand',[-24059,500,-47620],-Math.PI/2],
 ['cruiser','IDS Reed',[-23059,0,-45620],0],
 ['cruiser','IDS Shuttle',[-24059,500,-45620],0],
 ['cruiser','IDS Bobbin',[-25059,0,-45620],0],
 ['gunboat','North picket',[-23059,-500,-47620],-Math.PI/2],
 ['gunboat','Far picket',[-25059,-500,-47620],-Math.PI/2],
 ['gunboat','Inner picket',[-23059,-500,-43620],-Math.PI/2],
 ['gunboat','Channel picket',[-25059,-500,-43620],-Math.PI/2]
];
const forgeWatchTimes={flag:25,cruiser:30,gunboat:35};
const forgeInterceptorOrigins=[[-22023,100,-45781],[-22023,100,-45681],[-22123,100,-45781],[-22023,200,-45781]];
function forgePrototype(i,berth){
 fitForgeCouplings(i,berth);
 const inverted=berth.orientation[1]!==0;
 kesselActor('prototype'+i,'Experimental battleship '+(i+1),39,berth.hull,3250,{foe:true,capital:true,kesselHull:true,r:71,scale:48,shield:420,yaw:inverted?Math.PI:0,roll:inverted?Math.PI:0});
}
function buildForgeGuard(s){
 const r=s.forgeSortie,ready=['attack','outbound','open'].includes(s.phase);
 if(r.clock>=5||ready)for(const [i,berth] of loadedPrototypeBerths())forgePrototype(i,berth);
 for(const [i,[kind,name,pos,yaw]] of forgeYardWatch.entries()){
  if(r.clock<forgeWatchTimes[kind]&&!ready)continue;
  const flagship=kind==='flag',gunboat=kind==='gunboat';
  kesselActor('forgeWatch'+i,name,flagship?36:37,pos,flagship?6200:gunboat?1550:2450,{
   forgeWatch:kind,foe:true,capital:true,kesselCapital:true,gunboat,veilFlagship:flagship,vesselClass:'Directorate '+(flagship?'battleship':kind),
   r:flagship?173:gunboat?60:88,scale:flagship?68:gunboat?25:43,gunIndex:reliefGunIndex(true),yaw
  });
 }
 for(const [wave,pos] of forgeInterceptorOrigins.entries())if(r.reserves?.[wave]){
  for(let i=0;i<3;i++)kesselActor('forgeInterceptor'+wave+'/'+i,'Shipyard interceptor '+(wave*3+i+1),15,V.add(pos,[i===0?0:i===1?-100:100,0,i?90:0]),230,{foe:true,forgeInterceptor:wave,passSlot:i,gunIndex:8,yaw:Math.PI});
 }
}
function updateForgeReserves(s){
 const r=s.forgeSortie;
 if(s.phase!=='attack'&&s.phase!=='outbound')return;
 const casualties=s.lost.length;if(r.counted===casualties)return;r.counted=casualties;
 const losses={flag:0,cruiser:0,gunboat:0};let prototypes=0;
 for(const role of s.lost){
  if(role.startsWith('prototype'))prototypes++;
  if(role.startsWith('forgeWatch'))losses[forgeYardWatch[Number(role.slice(10))][0]]++;
 }
 const triggers=[prototypes>=1,losses.cruiser>=2,losses.gunboat>=2,losses.flag>=1];
 r.reserves??=[false,false,false,false];let spawned=false;
 for(let i=0;i<4;i++)if(triggers[i]&&!r.reserves[i]){r.reserves[i]=true;spawned=true}
 if(spawned){buildForgeGuard(s);save()}
}
function moveForgeGuard(e,s,dt){
 if(e.forgeWatch){
  if(s.phase==='attack'||s.phase==='outbound'){
   const candidates=expeditionShips().filter(q=>!q.expeditionFoe&&!q.docked);
   const enemy=nearest([...candidates,flight],e.pos);
   if(enemy&&dist(enemy.pos,e.pos)<2200)updateDefenseBattery(e,enemy,dt);
  }
  return true;
 }
 if(e.forgeInterceptor!=null){
  const target=e.passSlot===1?expeditionShip('otto')||flight:flight;
  if(dist(e.pos,target.pos)>700){steerPatrol(e,target.pos,350,dt);return true}
 }
 return false;
}
function forgeDepartureBroadcast(s){
 const r=s?.forgeSortie;
 return !!(r&&!r.cameraSkipped&&s.phase==='survey'&&r.clock>=2&&r.clock<Math.min(55,(r.departureFadeAt??Infinity)+2)&&flight.autoMode==='formation'&&getE(flight.auto)===expeditionShip('otto'));
}
function forgeDepartureCamera(s,chase){
 const r=s.forgeSortie,lead=expeditionShip('otto'),side=V.basis(lead.yaw,lead.pitch,lead.roll);
 const t=clamp((r.clock-2)/45,0,1),eye=mountToWorld([48+32*t,14+8*t,-94+140*t],lead.pos,side,1);
 const at=mountToWorld([-20,-4,-26],lead.pos,side,1);
 const mix=smoothStep(clamp((r.clock-2)/1.6,0,1))*smoothStep(clamp((Math.min(55,(r.departureFadeAt??Infinity)+2)-r.clock)/2,0,1));
 return blendCamera(chase,lookAt(eye,at,.84),mix);
}
