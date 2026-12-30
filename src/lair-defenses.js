'use strict';

const shellPatrolFixes={
 U:[[-1375,500,-235],[-2242,500,-1735],[-508,500,-1735]],
 D:[[-1375,-500,-235],[-2242,-500,-1735],[-508,-500,-1735]],
 S:[[-1662,0,-3675],[-2937,0,621],[750,0,19]]
};
const shellReserveLosses={U:[2,5,9],D:[2,5,9],S:[2,4,7,11]};
// Five more ships for every two shot down gave a pilot under fire from thirty
// nothing for fighting back. Only Ace still sends relief at that rate.
const shellPilotReserveLosses={U:[4,9],D:[4,9],S:[4,10]};
const shellSectors={U:'Crown',D:'Keel',S:'Rim',J:'Passage'};
const shellPlatforms=[
 [-3225,-125,-1199,10,-90,0],[-3225,125,-1199,-170,85,0],
 [-151,-125,-206,10,40,0],[-151,125,-206,170,40,0],
 [-557,-125,-2510,-10,-25,0],[-557,125,-2510,-10,25,180],
 [-731,325,-1337,0,0,0],[-1761,325,-825,0,0,0],[-1723,325,-1655,0,0,0],
 [-768,-350,-1322,0,0,180],[-1758,-350,-839,0,0,180],[-1698,-350,-1665,0,0,180]
];
const shellFeeds=[[-2192.955078,4.630565,-2871.300537],[-2213.182617,-4.630980,391.699799],[672.110107,-4.630738,-1494.661133]];
// Each original solar rotates only about world Y; store its quaternion W and Y.
const shellFeedTurns=[[-.190809,.981627],[.980785,-.195090],[.662620,.748956]];
const shellFeedHull=50000*.15;
const plasmaFeedFxSocket=[.263075,-.065369,-6.335485];
// The shell sits in the clear pocket beyond the lit cloud. Pick up the
// blue spill from the rim and reflected amber from the two channel lips.
function plasmaFeedLighting(e,basis,powered,t){
 const health=clamp(e.health/e.maxHealth,0,1);
 const pulse=powered?(.35+.65*health)*(.91+.09*Math.cos(t*3+e.yaw)):0;
 const warm=V.mul([1.35,.76,.24],pulse);
 return {ambient:[.18+.12*pulse,.22+.07*pulse,.27],rays:[
  {axis:V.unit([-.43,.78,.46]),rgb:[.72,1.22,1.83]},
  {axis:V.unit([.66,-.52,-.54]),rgb:[.51,.68,.87]},
  {axis:basis[2],rgb:warm},{axis:V.mul(basis[2],-1),rgb:warm}
 ]};
}
function lairFeedMesh(e){
 return e.plasmaFeed?Landmarks.plasmaGenerator():Landmarks.lairEmitter();
}
// The arrival wave travels round the shell first. At the end of Ward's
// call the illuminated arc follows the approach bearing. Its sweep is
// measured on the saved flight clock, independent of the camera and frame rate.
function choirShellSignal(s,offset){
 const r=s?.plasmaWatch;
 if(r?.contactAt==null||r.shieldsDown!=null)return [0,0,0,0];
 const age=Math.max(0,r.clock-r.contactAt);
 const bearing=Math.atan2(offset[2],offset[0])+Math.PI*(1-smoothStep(clamp(age/6,0,1)));
 const count=3-s.lost.filter(key=>/^feed[0-2]$/.test(key)).length;
 return [Math.cos(bearing),Math.sin(bearing),age,clamp(count/3,0,1)*smoothStep(clamp(age/1.2,0,1))];
}
function plasmaFeedMarked(e){
 return !!e?.lairFeed&&!e.dead&&!!p.mission?.expeditionState?.plasmaWatch&&p.mission.expeditionState.phase==='feeds';
}
function buildPlasmaFeeds(s){
 const watch=s.plasmaWatch;
 for(const [i,[w,y]] of shellFeedTurns.entries()){
  const role='feed'+i,old=s.ships[role];
  if(!watch.surveyedFeeds&&old&&Number.isFinite(old.health)){
   old.health=clamp(old.health/485,0,1)*shellFeedHull;
  }
  const feed=rescueActor(role,'Lair shield generator '+(i+1),0,lairFeedPosition(i),shellFeedHull,true,
   {structure:true,lairFeed:true,plasmaFeed:true,cargo:{},r:67,scale:1,shield:0,faction:'Nomads',yaw:2*Math.atan2(y,w)});
  if(feed?.scanReport)describePlasmaFeed(feed);
 }
 watch.surveyedFeeds=true;
}
function describePlasmaFeed(e){
 Object.assign(e.scanReport,{ship:e.name,role:'Shield generator',weapons:[],weapon:'No guns fitted',weaponClass:null,
  shield:0,shieldType:'No shield fitted',capacitor:null,cargo:{},hull:e.health,maxHull:e.maxHealth});
}
const passageInterceptFixes=[[-1466,-400,10887],[-475,400,10751],[-1466,400,10887],[-475,-400,10751]];
function plasmaFormation(s,sector,group,reserve){
 const returning=s.plasmaWatch.exitAt!=null,intercept=sector==='J';
 const belt=sector==='S',upper=sector==='U'||belt&&group%2===0;
 const fix=intercept?passageInterceptFixes[group]:reserve&&!returning?[-1375,upper?2000:-2000,-1235]:shellPatrolFixes[sector][group];
 const formation=surveyFormation(fix,[0,0,1,0],plasmaPoint);
 const slots=[[0,0,0],[-50,10,63],[50,10,63],[-85,-20,125],[85,-20,125]];
 const n=returning||reserve&&prefs.difficulty==='Ace'?5:reserve?3:belt?4:3,zone=group%3,gun=U.guns.findIndex(g=>g.name==='Ghost Current');
 for(let i=0;i<n;i++){
  const role='shell-'+sector+'-'+(returning?'return':reserve?'reserve':'watch')+group+'-'+i,heavy=(reserve||returning)&&i===0;
  const name=shellSectors[sector]+' '+(reserve?'relief ':'watch ')+(group+1)+' · '+(heavy?'gunboat':i+1);
  rescueActor(role,name,heavy?39:38,formation.position(slots[i]),heavy?1650:260,true,{
   plasmaGuard:sector,plasmaGroup:zone,plasmaReserve:reserve,plasmaReturn:returning,plasmaGunboat:heavy,passSlot:i,
   gunIndex:gun,gunLoadout:[gun,gun,gun],gunSlots:heavy?2:3,shield:0,
   capital:heavy,gunboat:heavy,evacHeavy:heavy,blockadeFoe:true,scale:heavy?18:3,r:heavy?65:8,
   yaw:formation.yaw,pitch:formation.pitch,faction:'Nomads',cloak:s.plasmaWatch.revealAt==null?1:0
  });
 }
}
function buildShellDefense(s){
 for(const sector of Object.keys(shellPatrolFixes)){
  if(s.plasmaWatch.exitAt!=null&&sector==='S')continue;
  for(let group=0;group<3;group++)plasmaFormation(s,sector,group,false);
  for(let group=0;s.plasmaWatch.exitAt==null&&group<(s.plasmaWatch.reserves?.[sector]||0);group++)plasmaFormation(s,sector,group,true);
 }
 for(let group=0;group<(s.plasmaWatch.interceptors||0);group++)plasmaFormation(s,'J',group,false);
 buildPlasmaPlatforms(s);
 if(s.plasmaWatch.foldAt!=null)buildPlasmaFeeds(s);
}
function reinforcePlasmaSector(e,s){
 const sector=e.plasmaGuard,r=s.plasmaWatch;
 if(r.exitAt!=null)return;
 r.reserves??={};const wave=r.reserves[sector]||0,threshold=(prefs.difficulty==='Ace'?shellReserveLosses:shellPilotReserveLosses)[sector][wave];
 if(!threshold||s.lost.filter(role=>role.startsWith('shell-'+sector+'-')).length<threshold)return;
 r.reserves[sector]=wave+1;plasmaFormation(s,sector,wave,true);
}
function shellBatteryAwake(r){return r?.contactAt!=null&&r.clock-r.contactAt>=3}
function plasmaPatrolCenter(e){
 const patrol=e.plasmaGuard==='S'?shellFeeds[e.plasmaGroup]:shellPatrolFixes[e.plasmaGuard][e.plasmaGroup];
 const center=plasmaPoint(...patrol);
 if(e.plasmaGuard!=='S')center[1]+=e.plasmaGuard==='U'?250:-250;
 return center;
}
function plasmaPatrolCovers(e,point,center=plasmaPatrolCenter(e)){
 const radius=(e.plasmaReserve||e.plasmaReturn)&&e.plasmaGuard!=='S'?2000:1500;
 return dist(center,point)<=radius;
}
function plasmaAttackLead(e){
 // A patrol returning to its sector cannot accept the attack order.
 // Use the saved role to break ties even if Continue reordered the ships.
 const available=q=>q.plasmaGuard&&q.plasmaGuard!=='J'&&q.passSlot===0&&
  !q.dead&&!q.docked&&q.cloak<=.15;
 if(!available(e))return false;
 const range=dist(e.pos,flight.pos);
 if(range>=1500||!plasmaPatrolCovers(e,flight.pos))return false;
 return !flightActors().some(q=>{
  if(q===e||!available(q))return false;
  const other=dist(q.pos,flight.pos);
  return (other<range||other===range&&q.expeditionRole<e.expeditionRole)&&plasmaPatrolCovers(q,flight.pos);
 });
}
function plasmaVictim(e,s){
 if(e.plasmaBattery)return flight;
 const role=e.expeditionRole;
 if(role==='ward'||role==='kade')return plasmaEscortVictim(e,s.plasmaWatch);
 if(!e.plasmaGuard)return null;
 if(e.passSlot===0||e.passSlot===3){
  if(prefs.difficulty==='Ace'||e.plasmaGuard==='J')return flight;
  // On the standard flight a single local patrol makes the attack pass.
  // The other sections pin the escorts. The batteries still cover the rim.
  if(plasmaAttackLead(e))return flight;
 }
 return expeditionShip(e.passSlot%2?'kade':'ward')||flight;
}
function clearPlasmaTraffic(e,start,dt){
 // The wing, patrols and gunboats use different steering routines.
 // Resolve their closing speeds in the same frame after each move.
 const buffer=e.plasmaGunboat?65:14;
 for(const other of flightActors()){
  if(other===e||!other.expeditionRole||other.dead||other.docked)continue;
  const clearance=buffer+(other.structure||other.plasmaGunboat?other.r:14);
  if(Math.abs(start[0]-other.pos[0])<clearance+50)limitTrafficClosure(e,start,other,dt,clearance,54);
 }
 limitTrafficClosure(e,start,flight,dt,buffer+16,54);
 // Stay outside the dish and its projecting ribs. Pass over the crown,
 // under the keel or around the rim, preserving tangential velocity.
 const [x,y,z]=V.sub(start,lairCenter);
 if(Math.abs(y)>500)return;
 const radius=Math.hypot(x,z),rim=radius-2270,deck=Math.abs(y)-300;
 const gap=Math.max(rim,deck)-buffer;
 if(gap>150)return;
 const axis=rim>deck?[x/radius,0,z/radius]:[0,Math.sign(y)||1,0];
 const change=-Math.max(-54,gap*3)-V.dot(e.vel,axis);
 if(change>0){
  e.vel=V.add(e.vel,V.mul(axis,change));
  e.pos=V.add(e.pos,V.mul(axis,change*dt));
 }
}
function movePlasmaDefense(e,s,dt){
 const r=s.plasmaWatch;
 if(e.plasmaBattery){
  if(shellBatteryAwake(r))updateSphereBattery(e,dt,plasmaPlatformGun(e));
  return true;
 }
 if(!e.plasmaGuard)return null;
 e.cloak=r.revealAt==null?1:clamp(1-(r.clock-r.revealAt)/2.5,0,1);
 if(e.cloak>.15){e.vel=[0,0,0];return true}
 if(e.plasmaGuard==='J'){
  const foe=plasmaVictim(e,s),d=dist(e.pos,foe.pos);
  if(d>850){steerPatrol(e,foe.pos,e.plasmaGunboat?210:385,dt);return true}
  if(e.plasmaGunboat){updateDefenseBattery(e,foe,dt);return true}
  return false;
 }
 const center=plasmaPatrolCenter(e);
 const foe=plasmaVictim(e,s),range=dist(e.pos,foe.pos);
 if(!plasmaPatrolCovers(e,foe.pos,center)){
  const angle=r.clock*.055+e.passSlot*1.4+e.plasmaGroup;
  steerPatrol(e,V.add(center,[220*Math.sin(angle),110*Math.cos(angle*.7),240*Math.cos(angle)]),e.plasmaGunboat?105:185,dt);return true;
 }
 if(e.plasmaGunboat){if(range>720)steerPatrol(e,foe.pos,133,dt);updateDefenseBattery(e,foe,dt);return true}
 if(range>850){steerPatrol(e,foe.pos,340,dt);return true}
 return false;
}
