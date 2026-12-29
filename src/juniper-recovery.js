'use strict';

// St01 survey translated about Juniper Beacon's existing system centre.
function juniperFix(x,y,z){return V.add(cellColony,[x+589,y,z+2712])}
const juniperWatches=[
 [[-5117,-154,-17774],[.9938,.0861,-.0704,.0091]],
 [[-5427,-174,-17830],[.9648,.0941,-.2443,.0256]],
 [[-5670,-146,-18023],[.8826,.0623,-.4649,.0314]],
 [[-5394,160,-17867],[.9641,-.103,-.2431,-.0272]],
 [[-4638,168,-17850],[.965,-.1162,.2329,.0306]]
];
function juniperRecovery(s){
 if(s.leg!=='cellHome'||!p.mission.colonyWing)return null;
 return s.colonyRescue??={clock:0,calls:[],heard:[],revealed:{},strikes:{}};
}
function chartedJuniper(){return p.system==='Omicron Minor'&&p.juniperSurvey}
const juniperSun={pos:juniperFix(70523,30000,-62152),radius:1000,lightPos:juniperFix(52571,30000,-18588)};
// Sunlit ice and the star field shine through the same foreground layer.
// Keep local vessels and scanners on the denser, short-range model.
const juniperBank={name:'Juniper plasma bank',kind:'nebula',pos:juniperFix(-102,0,49),r:60000,color:'#285546',visibility:1500,orbitalColumn:470,
 cloudScatter:true,pockets:[{pos:juniperFix(2154,0,-1879),r:8000,edge:.2,visibility:19500},{pos:juniperFix(41116,0,-12528),r:7500,edge:.1,visibility:10000}]};
const juniperField={...juniperBank,name:'Juniper glass',reach:1400,empty:.5,ore:'Alien Organisms'};
const juniperStones=[[.6,.2,-.2,90],[.2,.8,.3,60],[.4,-.7,-.2,200],[-.3,-.3,.8,30],[-.2,-.1,-.6,90],[-.6,-.8,.7,10]];
const juniperSurveyOpenings=[[-4984,0,-18266,700],[2151,0,-2143,10000],[41070,0,-12594,9000]].map(([x,y,z,r])=>({pos:juniperFix(x,y,z),r}));
let juniperOpenings=juniperSurveyOpenings;
const juniperPass={center:juniperFix(25289,0,-20155),angle:65*Math.PI/180,half:[250,250,12500]};
function juniperStoneExcluded(pos,r){
 if(juniperOpenings.some(q=>dist(q.pos,pos)<q.r+r))return true;
 const [x,y,z]=V.sub(pos,juniperPass.center),c=Math.cos(juniperPass.angle),s=Math.sin(juniperPass.angle);
 return Math.abs(c*x-s*z)<juniperPass.half[0]+r&&Math.abs(y)<juniperPass.half[1]+r&&Math.abs(s*x+c*z)<juniperPass.half[2]+r;
}
function updateJuniperRocks(){
 const s=p.mission?.expeditionState,run=s?.liftRun;
 const lighter=run&&!s.lightDocked&&(expeditionShip('lighter')?.pos||s.ships?.lighter?.pos);
 // Older flights streamed glass only around Rook. A saved lighter could
 // therefore be inside a newly loaded fragment when Rook caught up.
 // Keep the occupied spot clear for that flight only, across reloads.
 if(run&&!run.glassSurvey){
  run.glassSurvey=true;
  if(lighter)run.savedBerth=lighter.slice();
 }
 const berth=run?.savedBerth;
 const excluded=berth?(pos,r)=>dist(berth,pos)<r+19||juniperStoneExcluded(pos,r):juniperStoneExcluded;
 streamSurveyStones('Juniper Beacon','juniperCell',[juniperField],juniperStones,excluded,lighter||null);
}
function placeJuniperColony(planet){
 planet.pos=cellColony.slice();planet.texture='ice';
 if(!chartedJuniper())return;
 // The ordinary passage from Hollow Dusk is separate from the rescue
 // aperture. Share both clear approaches with the mining chart.
 const approaches=[laneRoutePort('hole:Omicron Beta'),laneRoutePort('Order Anchorage')];
 juniperOpenings=juniperSurveyOpenings.concat(approaches.filter(Boolean).map(e=>({pos:e.pos,r:700})));
 hazardZones.push(juniperBank);
 world=world.filter(e=>e.kind!=='rock'||e.mission);
 planet.r=planet.scale=2000;planet.landingRing=juniperFix(1500,0,-2191);
}
// Rebuilding a watch on Continue used to expose a fully visible target
// for one frame, then drop the lock as soon as flight simulation resumed.
function colonyCloak(r,group){
 const at=r.revealed[group];
 return at==null?1:clamp(1-(r.clock-at)/2.4,0,1);
}
function buildColonyRescue(s){
 const r=s.colonyRescue,gun=U.guns.findIndex(g=>g.name==='Ghost Current'),allyGun=U.guns.findIndex(g=>g.name==='Lucero Mk II');
 const slots=[[0,0,0],[-50,10,63],[50,10,63],[-85,-20,125],[85,-20,125]];
 for(const [group,[fix,orientation]] of juniperWatches.entries()){
  const form=surveyFormation(fix,orientation,juniperFix);
  for(const [i,offset] of slots.entries()){
   const heavy=i===0,role='colony-'+group+'-'+i;
   rescueActor(role,'Choir '+(heavy?'gunboat':'interceptor')+' '+(group+1)+' · '+(i+1),heavy?39:38,form.position(offset),heavy?1500:240,true,
    {colonyWatch:group,passSlot:i,capital:heavy,gunboat:heavy,evacHeavy:heavy,scale:heavy?18:3,r:heavy?65:8,
     blockadeFoe:true,faction:'Nomads',gunIndex:gun,gunLoadout:[gun,gun,gun],shield:0,yaw:form.yaw,pitch:form.pitch,cloak:colonyCloak(r,group)});
  }
 }
 for(const [i,role] of ['kade','ward'].entries()){
  const fix=i?[-4983,-468,-18407]:[-5381,-468,-18372],o=tidehavenBearing([-.0436,0,1,0]);
  rescueActor(role,i?'Ellis Ward':'Nami Kade',i?5:6,juniperFix(...fix),i?830:900,false,{...o,gunIndex:allyGun,gunLoadout:[allyGun,allyGun,allyGun]});
 }
 if(r.kesselAt!=null)rescueActor('otto','Otto von Kessel',15,juniperFix(-4498,1832,-17677),1150,false,{
  ...tidehavenBearing([.822,-.5081,.2429,.0847]),gunIndex:allyGun,gunLoadout:[allyGun,allyGun,allyGun]});
 for(const role of ['ward','kade','otto']){
  const e=expeditionShip(role),visit=r.portVisits?.[role];if(e&&visit&&!e.npcPort){e.npcPort={...visit,port:laneRoutePort('Toledo').id,ticket:++portQueueTicket};e.docked=visit.phase==='docked'}
 }
}
function colonyFoes(){return expeditionShips().filter(e=>e.colonyWatch!=null)}
function colonyVictim(e){
 if(e.colonyWatch!=null){
  // Once Otto arrives the last three wings have to screen his guns.
  // The first two flights keep attacking the player. Ace retains the
  // concentrated attack by all five, even after relief arrives.
  if(e.passSlot===1&&e.colonyWatch>=2&&prefs.difficulty!=='Ace'){
   const otto=expeditionShip('otto');
   if(otto)return otto;
  }
  return (e.passSlot===1||e.passSlot===0&&e.colonyWatch<2)?flight:expeditionShip(e.passSlot===2?'kade':e.passSlot===4&&expeditionShip('otto')?'otto':'ward')||flight;
 }
 const foes=colonyFoes().filter(q=>q.cloak<.15&&q.fuseAt==null);
 return nearest(foes,e.pos);
}
function clearColonyTraffic(e,start,dt){
 // Interceptors launch astern of the gunboats. Retain lateral motion
 // while slowing the closing component on both the run in and the pass.
 const buffer=e.gunboat?e.r:14;
 for(const other of flightActors()){
  if(other===e||!other.expeditionRole||other.dead||other.docked)continue;
  const clearance=buffer+(other.gunboat?other.r:14);
  if(Math.abs(start[0]-other.pos[0])<clearance+50)limitTrafficClosure(e,start,other,dt,clearance,54);
 }
 limitTrafficClosure(e,start,flight,dt,buffer+16,54);
}
function moveColonyRescue(e,s,dt){
 const start=e.pos,moved=flyColonyRescue(e,s,dt);
 if(moved&&start!==e.pos&&!e.npcPort)clearColonyTraffic(e,start,dt);
 return moved;
}
function flyColonyRescue(e,s,dt){
 const r=s.colonyRescue;
 if(e.colonyWatch!=null){
  e.cloak=colonyCloak(r,e.colonyWatch);
  if(e.cloak>.15||e.fuseAt!=null){e.vel=[0,0,0];return true}
 }
 if(e.npcPort)return updateNpcPort(e,dt);
 if(e.expeditionRole==='otto'&&r.clock-r.kesselAt<5){e.vel=[0,0,0];return true}
 const foe=colonyVictim(e);
 if(foe){
  const gap=dist(e.pos,foe.pos);
  if(e.evacHeavy){
   if(gap>720)steerPatrol(e,foe.pos,120,dt);else e.vel=[0,0,0];
   updateDefenseBattery(e,foe,dt);return true;
  }
  if(gap>650){steerPatrol(e,foe.pos,e.expeditionFoe?295:380,dt);return true}
  return false;
 }
 if(['homeward','berth'].includes(s.phase)&&(r.landing||e.expeditionRole==='otto')){
  updateNpcRoute(e,dt,laneRoutePort('Toledo'));
  if(e.npcPort)e.npcPort.holdDocked=true;
  return true;
 }
 followWingSlot(e,dt,e.expeditionRole==='kade'?[-100,0,-150]:e.expeditionRole==='ward'?[100,0,-150]:[-100,0,150]);return true;
}
function applyKesselHit(e,b){
 if(e.colonyWatch==null||getE(b.source)?.expeditionRole!=='otto'||e.fuseAt!=null)return false;
 const r=lairState().colonyRescue,role=e.expeditionRole;r.strikes[role]=(r.strikes[role]||0)+1;
 if(!e.capital){hurt(e,e.health+e.shield+100,1e5,'kinetic',false);return true}
 if(r.strikes[role]===3){e.fuseAt=r.clock;(r.fuses??={})[role]=r.clock;effect3D('detonation',e.pos,20);return true}
 return false;
}
function visibleColonyFoe(e){
 return e?.colonyWatch!=null&&!e.dead&&e.cloak<.15&&e.fuseAt==null;
}
function colonyObjective(s){
 if(s.phase==='homeward'||s.phase==='berth')return laneRoutePort('Toledo');
 const lock=target(),current=obj();
 if(visibleColonyFoe(lock))return lock;
 if(visibleColonyFoe(current))return current;
 const foes=colonyFoes().filter(visibleColonyFoe);
 // Four losses from the first watch open Kessel's route. Give the
 // pilot a fighter mark before committing to a long gunboat duel.
 if(prefs.difficulty!=='Ace'&&s.colonyRescue.kesselAt==null){
  const screen=nearest(foes.filter(q=>q.colonyWatch===0&&!q.capital));
  if(screen)return screen;
 }
 return nearest(foes)||expeditionShip('kade');
}
// N during the first reveal requests the next fighter. Carry an explicit
// Go To across the brief handoff. A pilot just following Kade keeps doing so.
function queueColonyMark(s){
 const r=s.colonyRescue,kade=expeditionShip('kade');
 if(r.revealed[0]==null||r.clock-r.revealed[0]>2.5||!kade||obj()!==kade||visibleColonyFoe(colonyObjective(s)))return false;
 focusId=kade.id;
 flight.colonyMark=kade.id;
 notify('Waiting for the first Choir contact · F2 to track on sight');
 return true;
}
function acquireColonyMark(s){
 const id=flight.colonyMark;
 if(id==null)return;
 const r=s.colonyRescue,follow=flight.auto===id&&flight.autoMode==='goto';
 if(s.phase==='fight'&&r.clock-r.revealed[0]<2.6&&focusId===id&&(!flight.auto||follow)){
  if(!visibleColonyFoe(obj()))return;
  focusId=objectiveId;
  if(follow)maneuver('track',obj());
 }
 delete flight.colonyMark;
}
const colonyCallSeconds={
 crossing:6.56,jam:7.92,sight:4.08,kessel:8.16,baronWing:5.92,
 baronRoom:5.44,baronAim:7.6,clear:3.6,owe:7.2,colonyRidge:6.96,
 colonySignal:3.2,colonyNames:5.12,colonyPromise:3.44,colonyLamp:6.8};
function updateColonyRescue(s,dt){
 const r=s.colonyRescue;
 if(!s.colonyCheckpoint&&mode==='flight'){
  save();s.colonyCheckpoint=JSON.parse(JSON.stringify(p));save();
 }
 r.clock+=dt;
 const reveal=group=>{r.revealed[group]??=r.clock};
 if(r.clock>=1){reveal(0);queueFlightOrders(r,'crossing','jam')}
 if(r.clock>=30){reveal(1);queueFlightOrders(r,'sight')}
 const losses=group=>s.lost.filter(role=>role.startsWith('colony-'+group+'-')).length;
 if(losses(0)>=4&&r.kesselAt==null){
  // A fast pilot can clear the screen before the 30 s warning.
  // Kade must spot the running lights before Otto answers her.
  reveal(2);r.kesselAt=r.clock;cellPhase('relief');queueFlightOrders(r,'sight','kessel','baronWing','baronRoom');
 }
 if(losses(1)>=4)reveal(3);
 if(r.clock>=65||r.kesselAt!=null&&r.clock-r.kesselAt>=30)for(let i=0;i<5;i++)reveal(i);
 if(r.kesselAt!=null&&r.clock-r.kesselAt>=30)queueFlightOrders(r,'baronAim');
 if(r.revealed[0]!=null&&s.phase==='start')cellPhase('fight');
 for(const e of colonyFoes()){
  const fuse=r.fuses?.[e.expeditionRole];
  if(fuse!=null){e.fuseAt=fuse;if(r.clock-fuse>=2)hurt(e,e.health+e.shield+100,1e5,'kinetic',false)}
 }
 // Kade is the initial rendezvous. Replace her marker on the first
 // visible attacker and on each burn-out, without stealing manual aim.
 if((s.phase==='fight'||s.phase==='relief')&&obj()!==colonyObjective(s))selectExpedition(true);
 acquireColonyMark(s);
 if(s.phase==='relief'&&!colonyFoes().length){
  for(const q of expeditionShips())q.health=Math.max(q.health,q.maxHealth*.5);
  cellPhase('homeward');queueFlightOrders(r,'clear','owe');selectExpedition();
 }
 if(s.phase==='berth'&&dist(flight.pos,laneRoutePort('Toledo').landingRing)<=1150)r.victory=true;
 if(s.phase==='homeward'){
  const planet=laneRoutePort('Toledo');
  if(dist(flight.pos,planet.pos)<=8000)queueFlightOrders(r,'colonyRidge','colonySignal','colonyNames','colonyPromise','colonyLamp');
  if(dist(flight.pos,planet.landingRing)<=3000){r.landing=true;cellPhase('berth')}
 }
 playFlightOrders(r,lairTalk,colonyCallSeconds);
}
