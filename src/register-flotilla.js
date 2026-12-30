'use strict';
// The reception cameras watch the same two columns from different vessels.
// Units match the live lead ship. No mission entities are added or repositioned.
const registerBerths=Array.from({length:28},(_,id)=>({
 id,side:id%2?1:-1,row:id>>1,phase:id*2.39996,
 finish:hullFinish(hash('Second Register / '+id))
}));
function receptionPose(berth,time){
 const {row,side,phase}=berth;
 const sway=.14*time+phase;
 return {
  pos:[side*13+.15*Math.sin(sway),.26*Math.cos(sway),32*row+(side>0?15:0)-time*6],
  basis:V.basis(Math.PI-.0035*Math.cos(sway),-.006*Math.sin(sway),.009*Math.sin(sway*.6)),
  scale:5.2
 };
}
function receptionCamera(c,age){
 if(c.chapter!==Story[c.number-1])return null;
 const f=c.frames[c.index],closing=c.chapter?.outro?.includes(f);
 const crossing=c.number===12&&closing;
 const pier=c.number===13&&closing;
 if(!(crossing||c.number===13))return null;
 const cut=c.index,shot=f.shot;
 if(!['gate','station','convoy','signal'].includes(shot))return null;
 // A soft limit on the dolly keeps the camera clear of the bow even
 // when a voice line takes much longer than its nominal subtitle.
 const travel=1-Math.exp(-age*.15);
 const time=(crossing?0:pier?33:15)+cut*6+age;
 const lead=receptionPose(registerBerths[0],time).pos;
 let eye,at,fov;
 if(shot==='gate'){
  eye=V.add(lead,[17-1.8*travel,9.7-1.2*travel,-31.6+2.3*travel]);
  at=V.add(eye,[-.228,-.24,1]);fov=.80;
 }else if(shot==='station'){
  // Look forward down the corridor at the receiving yard, over the
  // haulers' engine decks. The prison lies outside this frame.
  eye=V.add(lead,[10+5*travel,17,75-6*travel]);
  at=V.add(lead,[5,-6,-57]);fov=.85;
 }else if(shot==='signal'){
  eye=V.add(lead,[11+4*travel,4,-19.8-2*travel]);
  at=V.add(lead,[0,1.45,6.15]);fov=.73;
 }else{
  eye=V.add(lead,[(crossing?1:-1)*(22-3*travel),6.5,-18+11*travel]);
  at=V.add(lead,[0,-.6,2]);fov=.79;
 }
 // Keep the foreground deck above the subtitle band on short displays.
 const short=typeof innerHeight==='number'&&innerHeight<530;
 if(short){
  const drop=shot==='station'?.104:shot==='gate'?.039:.074;
  at=V.add(eye,V.mul(V.unit(V.sub(at,eye)),1));
  at[1]-=drop;
 }
 const camera=lookAt(eye,at,fov);
 camera.reception={time,shot};
 camera.closeupDetail=true;
 return camera;
}
function renderReception(r,camera){
 const {time,shot}=camera.reception;
 const lamp={pos:[1400,398,3100],radius:76,color:'#ffd195'};
 const lights={ambient:[.064,.075,.084],weight:1,rays:[
  {axis:V.unit([.85,.57,.63]),rgb:[1.68,1.00,.54]},
  {axis:V.unit([-.42,.49,-.87]),rgb:[.19,.23,.31]}
 ]};
 if(!r.gl){
  lights.ambient=lights.ambient.map(Math.sqrt);
  for(const ray of lights.rays)ray.rgb=ray.rgb.map(v=>Math.sqrt(v)*.77);
 }
 r.fog=null;r.spaceDust=null;r.projectorContacts=null;r.projectorContact=null;r.canvasBody=null;r.riftDetail=null;
 r.begin(camera,'art/sky-frostline.webp','#93aacc',prefs.quality,null,lamp,.69,{sample:()=>lights});
 const globe=planetSurfacePath({name:'Alaska I',texture:'desert'},'Alaska');
 r.mesh('sphere',r.sphere,[1170,-2290,1110],2260,V.basis(4.69+.001*time),1,'#93aacc',globe);
 if(shot==='station'){
  r.mesh('s0',()=>Models.station(0),[-18,15,-348],18,V.basis(.43));
 }else{
  const ring=[0,0,496],scale=34;
  r.mesh('trade-lane-false-false',()=>Models.tradeLane(false,false),ring,scale,V.basis(),0,'#ffffff','art/material-hull.webp');
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6;
   r.glow([Math.cos(a)*50,Math.sin(a)*50,ring[2]-24],'#ffb258',3+1.3*Math.cos(time*3-a));
  }
  renderGateField({id:28,kind:'lane',pos:ring,scale,chargedUntil:time+.24},r,time);
 }
 for(const berth of registerBerths){
  const {pos,basis,scale}=receptionPose(berth,time),delta=V.sub(pos,camera.eye);
  const depth=V.dot(delta,camera.basis[2]);
  if(depth< -12)continue;
  const range=V.len(delta);
  r.canvasBody=r.gl?null:berth;
  drawRegisterHauler(r,berth,pos,basis,scale,time,range);
 }
 r.canvasBody=null;
 r.finish();
}
function drawRegisterHauler(r,berth,pos,basis,scale,time,range,body=null){
  if(range<(r.gl?167:54)){
   drawShip(7,pos,scale,basis,null,body&&!V.len(body.vel)?0:.68+.065*Math.sin(time*2+berth.phase),r,false,false,time+berth.phase,null,berth.finish,0,body);
   drawRegisterFittings(r,pos,basis,scale,time,berth);
  }else{
   r.mesh('convoy-distant',Models.convoyHauler,pos,scale,basis);
   if(!body||V.len(body.vel))for(const s of [-1,1])r.glow(mountToWorld([s*.445,.065,-2.06],pos,basis,scale),'#81deff',1.95);
  }
  for(const s of [-1,1]){
   r.glow(mountToWorld([s*.215,.143,1.876],pos,basis,scale),'#ffd898',.58);
   for(let i=0;i<4;i++)r.glow(mountToWorld([s*1.025,-.192,.99-i*.59],pos,basis,scale),'#ffbc68',.26);
  }
}

// In the first crossing the pilot covers the lead while the others wait
// for the blockade to lift. All 28 are physically present on the last leg.
// Keep the player's formation slot open between the two files. Rotate
// both files around that axis if a rock or installation crosses a track.
function registerReceptionLeg(){
 return p.slot==='register'&&p.mission?.source==='story'&&p.mission.index===12&&p.system==='Alaska';
}
// Preserve damage with each berth even when the lead changes from an
// escorted vessel to an ordinary freighter after crossing the line.
function rememberRegisterFleet(){
 if(!registerReceptionLeg())return;
 const hulls=p.mission.receptionHulls??={};
 for(const e of world){
  const seat=e.registerLead?0:e.registerHull;
  if(seat==null||e.dead||e.health==null)continue;
  hulls[seat]={health:e.health,maxHealth:e.maxHealth,shield:e.shield??0,damageId:e.damageId};
 }
}
function musterRegister(lead){
 if(!registerReceptionLeg())return;
 const m=p.mission;
 if(!lead&&!m.reception)return;
 const {pos,yaw,pitch}=lead||m.reception;
 const [right,up,forward]=V.basis(yaw,pitch);
 const distance=lead?Math.max(0,16-lead.progress)*27:0;
 const paths=world.filter(e=>!e.dead&&!e.docked&&!e.mission&&e.r&&
  !['salvage','beacon','waypoint','hazard'].includes(e.kind)&&dist(pos,e.pos)<e.r+650);
 const drift=V.mul(forward,distance);
 const offset=(berth,side)=>V.add(V.mul(side,berth.side*49),V.mul(forward,-berth.row*36-(berth.side===1?18:24)));
 // A returning pilot can be close alongside a freighter. Only choose a
 // clear lane on the initial muster. Preserve the flown axis on reload.
 let side=lead?.registerAxis||m.reception?.side;
 for(let i=0;!side&&i<12;i++){
  const angle=i*Math.PI/12;
  const axis=V.add(V.mul(right,Math.cos(angle)),V.mul(up,Math.sin(angle)));
  const safe=registerBerths.slice(1).every(berth=>{
   const start=V.add(pos,offset(berth,axis)),end=V.add(start,drift);
   return dist(start,flight.pos)>23&&!paths.some(e=>segmentGap(start,end,e.pos)<e.r+15);
  });
  if(safe){side=axis;break}
 }
 // Do not materialize a vessel inside a body on a nonstandard approach.
 if(!side)return;
 if(!lead)m.reception.side=side;
 for(const berth of registerBerths){
  if(lead&&!berth.id)continue;
  const shift=berth.id?offset(berth,side):[0,0,0];
  add('traffic','Reception · '+String(berth.id+1).padStart(2,'0'),V.add(pos,shift),{
   registerHull:berth.id,mission:true,model:7,scale:5.2,r:13,yaw,pitch,owner:'Independent',
   // One stray shot from the pilot's own bank must not undo the crossing.
   health:350,maxHealth:350,shield:80,...m.receptionHulls?.[berth.id],
   registerGuide:lead?.id,registerSlot:shift
  });
 }
 if(lead)lead.registerAxis=side;
}
function advanceRegisterHull(e){
 const lead=e.registerGuide&&getE(e.registerGuide);
 if(!lead||lead.dead){e.vel=[0,0,0];return}
 e.vel=lead.vel.slice();
 e.pos=V.add(lead.pos,e.registerSlot);
}

// Local patrols still retaliate against Rook. Only the claims raider has
// orders to single out a civilian lead at these crossings.
function registerProtectionLeg(){
 const m=p?.mission;
 return p?.slot==='register'&&m?.source==='story'&&
  m.system===p.system&&step()?.kind==='escort';
}
function snapshotRegisterCrossing(){
 rememberRegisterFleet();
 if(!registerProtectionLeg())return;
 const lead=world.find(e=>e.registerLead&&!e.dead);
 const state=escortState();
 if(!lead||p.port){delete state.crossing;return}
 rememberEscort(lead);
 const raider=world.find(e=>e.registerRaider&&!e.dead);
 const local=world.filter(e=>e.regionalSlot!=null&&!e.npcLane&&!e.npcPort&&!e.docked).map(e=>({
  slot:e.regionalSlot,actor:e.dead?null:combatShipSnapshot(e)
 }));
 state.crossing={lead:combatShipSnapshot(lead),side:lead.registerAxis,
   raider:raider?combatShipSnapshot(raider):null,local};
 if(lead.reliefFreighter&&raider&&raider.id===focusId)state.crossing.locked=true;
}
function deployRegisterLead(lead,state){
 lead.registerLead=true;
 const saved=state.crossing;
 if(saved){
  Object.assign(lead,saved.lead);
  if(lead.maxHealth!==state.maxHealth){lead.health*=state.maxHealth/lead.maxHealth;lead.maxHealth=state.maxHealth}
  lead.axis=V.basis(lead.yaw,lead.pitch)[2];
  lead.registerAxis=saved.side;
  for(const {slot,actor} of saved.local){
   const e=world.find(q=>q.regionalSlot===slot);
   if(e&&!e.npcPort&&!e.npcLane){
    if(!actor)e.dead=true;
    else Object.assign(e,actor);
   }
  }
 }
 if(!saved||saved.raider){
  const raider=makeEnemy(saved?.raider?.pos||(lead.reliefFreighter?mountToWorld([142,40,210],lead.pos,V.basis(lead.yaw,lead.pitch),1):forwardPoint(310,90,35)),true,1);
  Object.assign(raider,saved?.raider,{registerRaider:true});
 }
 if(registerReceptionLeg())musterRegister(lead);
}

// The filing certifies 28 ships. Losing a passenger ship invalidates
// both the crossing and its receipt, even on the approach to the yard.
function retryRegisterFleet(e){
 if(!registerReceptionLeg()||!world.includes(e))return;
 const m=p.mission;
 for(const q of world)if(q.registerHull!=null||q.registerLead||q.registerRaider)q.dead=true;
 delete m.receptionHulls;delete m.reception;delete m.crossingMarker;delete m.escortState;
 m.step=Story[12].steps.findIndex(s=>s.kind==='escort');m.n=0;
 flight.auto=null;flight.autoMode=null;
 buildStage(true);
 notify(e.name+' lost · Crossing reset · Keep all 28 ships safe',5600);
 save();
}
