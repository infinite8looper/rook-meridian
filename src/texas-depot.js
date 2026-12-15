'use strict';

// The native frame uses its own axes. HpCargo04 turns the pod's long Z axis
// down the local Y axis. Subtract its HpConnect to get the center of the shell.
const coldStorePod=[.054803,-8.417586,-14.852248];
// Pod VMeshRef sphere in the frame's local axes, referred to the pod origin.
const coldStorePodBounds=[.403017,.017105,-.039579];
const coldStorePodHP=4000;
const depotSockets=[[14.869948,-8.417582,.135849],[.085279,-8.417583,14.959621],[-14.846032,-8.417588,.062188],coldStorePod];
const naritaLamp=[.170433,19.143692,-.036474];

function depotSocketYaw(slot){return (slot-3)*(-Math.PI/2)}
function depotPart(e){return e.depotKey?depotRackMesh(e,depotMask(e)):e.podHP>0?'loaded':'frame'}
function depotMask(e){return e.bays.reduce((mask,hp,i)=>hp>0?mask|(1<<i):mask,0)}
function activeDepotState(){return p.system==='Texas'?p.coldStore:p.system==='New Tokyo'?p.naritaDepot:p.system==='Tau-23'?p.driftYards:null}

function buildColdStore(key,tools){
 const {mesh,box,tube}=tools,[part,paint,band]=key.split(':');
 const m=mesh();
 const single=part==='pod'||part.startsWith('bay-'),narita=part.startsWith('narita-');
 if(!single){
  // Four 5.48 m box girders and a raised central junction span 39.81 m.
  box(m,[0,12.69,0],[5.48,10.84,5.48],'#596470');
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2,at=(x,y,z)=>[x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a)];
   box(m,at(0,10.015,11.32),[5.48,5.49,17.16],'#45505a',0,a);
   for(const side of [-1,1]){
    for(let span=0;span<3;span++){
     const z=3+span*5.5;
     tube(m,at(side*2.74,7.6,z),at(side*2.74,12.39,z+4.8),.15,.15,'#7b877e',5);
     tube(m,at(side*2.74,12.39,z),at(side*2.74,7.6,z+4.8),.15,.15,'#7b877e',5);
    }
   }
   for(const z of [4.6,12.6,18.8])box(m,at(0,12.82,z),[5.49,.16,.36],'#858974',0,a);
  }
 }
 if(band)buildDriftGantry(m,band,tools);
 if(narita)box(m,naritaLamp,[.2,.2,.2],'#ff4040',1);
 const mask=narita?Number(part.slice(7)):part==='frame'?0:part.startsWith('bay-')?1<<Number(part.slice(4)):8;
 for(let slot=0;slot<4;slot++){
  if(!(mask&(1<<slot)))continue;
  if(paint){buildFacetedDepotPod(m,slot,depotPodProfiles[paint],tools);continue}
  const [x,y,z]=depotSockets[slot],a=depotSocketYaw(slot);
  const podBox=(i,j,k,size,color)=>box(m,[x+i*Math.cos(a)+k*Math.sin(a),y+j,z+k*Math.cos(a)-i*Math.sin(a)],size,color,0,a);
  podBox(0,0,0,[7.46,5.37,7.46],'#384e44');
  for(const side of [-1,1]){
   podBox(0,side*8.84,0,[10,12.32,10],'#4f7055');
   for(const t of [3.04,8.6,14.58])podBox(0,side*t,0,[10.05,.33,10.05],'#78857a');
   for(const i of [-3.73,3.73]){
    podBox(i,side*8.88,-5.015,[.26,10.7,.08],'#394c43');
    podBox(-5.015,side*8.88,i,[.08,10.7,.26],'#394c43');
   }
   podBox(0,side*11.9,-5.035,[3,.9,.09],'#baaf77');
  }
 }
 return m;
}
function coldStoreBasis(e){return V.basis(e.yaw,e.pitch,e.roll)}
function coldStorePodPosition(e,slot=3){const seat=e.depotKey?depotPodSeat(slot,depotPodProfiles[depotRackSite(e).paint]):depotSockets[slot];return mountToWorld(seat,e.pos,coldStoreBasis(e),1)}
function depotBayHP(e,slot){return e.depotKey?e.bays[slot]:slot===3?e.podHP:0}
function depotAimPoint(e){
 if(e.trackedGun?.startsWith('store-')){
  const slot=Number(e.trackedGun.slice(6));
  if(depotBayHP(e,slot)>0)return coldStorePodPosition(e,slot);
 }
 let nearest=e.pos,range=Infinity;
 for(let slot=0;slot<4;slot++)if(depotBayHP(e,slot)>0){
  const point=coldStorePodPosition(e,slot),d=dist(flight.pos,point);
  if(d<range){nearest=point;range=d}
 }
 return nearest;
}
function coldStoreSurface(e,against){
 const basis=coldStoreBasis(e),paint=e.depotKey?depotRackSite(e).paint:'green';
 let nearest=against(Landmarks.coldStore(e.depotKey?depotRackMesh(e,0):'frame'),e.pos,basis,1);
 for(let slot=0;slot<4;slot++)if(depotBayHP(e,slot)>0){
  const hit=against(Landmarks.coldStore('bay-'+slot+(paint==='green'?'':':'+paint)),e.pos,basis,1);
  if(hit&&(!nearest||hit.distance<nearest.distance))nearest={...hit,mount:{coldStorePod:true,slot}};
 }
 return nearest;
}
function placeColdStore(restore,arrival){
 if(!chartedOuterWrecks())return;
 if(!p.coldStoreSurvey&&restore&&p.loc&&!p.port&&!arrival)return;
 p.coldStoreSurvey=1;
 const pos=[-44985,-39,40579],state=p.coldStore;
 const e=add('wreck','Cold Store',pos,{entry:'Texas/Cold Store',texasDepot:true,cargoDepot:true,pitch:Math.PI/6,r:32,
  podHP:state?.podHP??coldStorePodHP});
 e.salvaged=e.podHP===0;
 for(const [slot,lot] of (state?.cases||[]).entries())if(lot.amount>0)spawnColdStoreCase(slot,lot);
}
function blastColdStore(event,e){
 const basis=coldStoreBasis(e);
 for(let slot=0;slot<4;slot++)if(depotBayHP(e,slot)>0){
  const profile=depotPodProfiles[e.depotKey?depotRackSite(e).paint:'green'];
  const local=mountToWorld(profile.bounds,depotPodSeat(slot,profile),V.basis(depotSocketYaw(slot)),1);
  const sphere=mountToWorld(local,e.pos,basis,1);
  const band=areaBlastStrength(event.center,sphere,profile.radius,event.radius);
  if(band)hitColdStore(e,event.hull*band,event.shot.who==='player',event.center,slot);
 }
}
function spawnColdStoreCase(slot,lot,good='Superconductors'){
 return add('salvage',good,lot.pos.slice(),{coldStoreCase:slot,good,amount:lot.amount,
  vel:lot.vel.slice(),blastHitPoints:lot.hp,r:2.3,scale:1.4,caseFinish:slot+2});
}
function hitColdStore(e,damage,player,point,slot=3){
 const hp=depotBayHP(e,slot);
 if(!(damage>0)||!(hp>0))return;
 const site=e.depotKey?depotRackSite(e):null;
 const state=e.depotKey?activeDepotState():(p.coldStore??={}),left=Math.max(0,hp-damage);
 if(e.depotKey)e.bays[slot]=depotRackState(site).bays[slot]=left;
 else e.podHP=state.podHP=left;
 if(!left){
  if(e.trackedGun==='store-'+slot)delete e.trackedGun;
  e.salvaged=e.depotKey?!depotMask(e):true;
  state.cases??=[];
  if(player){
   if(e.depotKey)changeReputation(e.faction,-10,'Destroyed a cargo pod at '+e.name);
   const pos=coldStorePodPosition(e,slot);
   const max=site?.crate??30;
   for(let remaining=site?.units??40;remaining>0;remaining-=max){
    const count=Math.min(remaining,max);
    const azimuth=Math.random()*Math.PI*2,height=2*Math.random()-1,h=Math.sqrt(1-height*height);
    const velocity=V.mul([h*Math.cos(azimuth),height,h*Math.sin(azimuth)],30*Math.random());
    const lot={pos:pos.slice(),vel:velocity,amount:count,hp:site?.crateHP??250};
    if(site)lot.depotKey=site.key;
    spawnColdStoreCase(state.cases.length,lot,site?.good??'Superconductors');state.cases.push(lot);
   }
  }
  burst(point,'#a4b88b',12,24);
 }
 save();
}
function hitColdStoreCase(e,damage){
 if(e.dead||!(damage>0))return;
 e.blastHitPoints=Math.max(0,e.blastHitPoints-damage);
 if(!e.blastHitPoints){
  e.dead=true;flight.tractorTargets?.delete(e);delete e.tractor;burst(e.pos,'#97b098',6,15);
 }
 save();
}
function updateColdStoreCases(dt,cases){
 for(const [e] of cases){
  if(!e.dead&&e.tractor?.haul==null&&!e.dallasTow)e.pos=V.add(e.pos,V.mul(e.vel,dt));
  recordColdStoreCase(e);
 }
}
function recordColdStoreCase(e){
 const lot=activeDepotState().cases[e.coldStoreCase];
 lot.pos=e.pos.slice();lot.vel=e.vel.slice();lot.amount=e.dead?0:e.amount;lot.hp=e.blastHitPoints;
}
function coldStoreReport(e){
 rememberLocation(e);
 if(e.depotKey){
  observeContact(e,'Depot inspection');
  const report=e.bays.map((hp,i)=>'0'+(i+1)+' · '+(hp?Math.ceil(100*hp/coldStorePodHP)+'%':'empty'));
  const site=depotRackSite(e);
  notify(e.faction+' · '+site.good+' · '+site.units+' per intact pod · '+report.join(' / '),5500);return;
 }
 notify(e.podHP>0?'Bay 04 · green cargo pod · '+Math.ceil(100*e.podHP/coldStorePodHP)+'% casing · 40 Superconductors':'Bay 04 · cargo pod destroyed',4500);
}
