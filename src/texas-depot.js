'use strict';

// The native frame uses its own axes. HpCargo04 turns the pod's long Z axis
// down the local Y axis. Subtract its HpConnect to get the center of the shell.
const coldStorePod=[.054803,-8.417586,-14.852248];
// Pod VMeshRef sphere in the frame's local axes, referred to the pod origin.
const coldStorePodBounds=[.403017,.017105,-.039579];
const coldStorePodHP=4000;

function buildColdStore(part,{mesh,box,tube}){
 const m=mesh();
 if(part!=='pod'){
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
 if(part!=='frame'){
  const [x,y,z]=coldStorePod,at=(i,j,k)=>[x+i,y+j,z+k];
  box(m,at(0,0,0),[7.46,5.37,7.46],'#384e44');
  for(const side of [-1,1]){
   box(m,at(0,side*8.84,0),[10,12.32,10],'#4f7055');
   for(const t of [3.04,8.6,14.58])box(m,at(0,side*t,0),[10.05,.33,10.05],'#78857a');
   for(const i of [-3.73,3.73]){
    box(m,at(i,side*8.88,-5.015),[.26,10.7,.08],'#394c43');
    box(m,at(-5.015,side*8.88,i),[.08,10.7,.26],'#394c43');
   }
   box(m,at(0,side*11.9,-5.035),[3,.9,.09],'#baaf77');
  }
 }
 return m;
}
function coldStoreBasis(e){return V.basis(e.yaw,e.pitch,e.roll)}
function coldStorePodPosition(e){return mountToWorld(coldStorePod,e.pos,coldStoreBasis(e),1)}
function coldStoreSurface(e,against){
 const basis=coldStoreBasis(e),frame=against(Landmarks.coldStore('frame'),e.pos,basis,1);
 if(e.podHP<=0)return frame;
 const pod=against(Landmarks.coldStore('pod'),e.pos,basis,1);
 return pod&&(!frame||pod.distance<frame.distance)?{...pod,mount:{coldStorePod:true}}:frame;
}
function placeColdStore(restore,arrival){
 if(!chartedOuterWrecks())return;
 if(!p.coldStoreSurvey&&restore&&p.loc&&!p.port&&!arrival)return;
 p.coldStoreSurvey=1;
 const pos=[-44985,-39,40579],state=p.coldStore;
 const e=add('wreck','Cold Store',pos,{entry:'Texas/Cold Store',texasDepot:true,pitch:Math.PI/6,r:32,
  podHP:state?.podHP??coldStorePodHP});
 e.salvaged=e.podHP===0;
 for(const [slot,lot] of (state?.cases||[]).entries())if(lot.amount>0)spawnColdStoreCase(slot,lot);
}
function blastColdStore(event,e){
 if(e.podHP<=0)return;
 const sphere=mountToWorld(coldStorePodBounds,coldStorePodPosition(e),coldStoreBasis(e),1);
 const band=areaBlastStrength(event.center,sphere,16.738934,event.radius);
 if(band)hitColdStore(e,event.hull*band,event.shot.who==='player',event.center);
}
function spawnColdStoreCase(slot,lot){
 return add('salvage','Superconductors',lot.pos.slice(),{coldStoreCase:slot,good:'Superconductors',amount:lot.amount,
  vel:lot.vel.slice(),blastHitPoints:lot.hp,r:2.3,scale:1.4,caseFinish:slot+2});
}
function hitColdStore(e,damage,player,point){
 if(!(damage>0)||!(e.podHP>0))return;
 const state=p.coldStore??={};
 e.podHP=state.podHP=Math.max(0,e.podHP-damage);
 if(!e.podHP){
  e.salvaged=true;state.cases=[];
  if(player){
   const pos=coldStorePodPosition(e);
   for(const count of [30,10]){
    const azimuth=Math.random()*Math.PI*2,height=2*Math.random()-1,h=Math.sqrt(1-height*height);
    const velocity=V.mul([h*Math.cos(azimuth),height,h*Math.sin(azimuth)],30*Math.random());
    const lot={pos:pos.slice(),vel:velocity,amount:count,hp:250};
    spawnColdStoreCase(state.cases.length,lot);state.cases.push(lot);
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
 const lot=p.coldStore.cases[e.coldStoreCase];
 lot.pos=e.pos.slice();lot.vel=e.vel.slice();lot.amount=e.dead?0:e.amount;lot.hp=e.blastHitPoints;
}
function coldStoreReport(e){
 rememberLocation(e);notify(e.podHP>0?'Bay 04 · green cargo pod · '+Math.ceil(100*e.podHP/coldStorePodHP)+'% casing · 40 Superconductors':'Bay 04 · cargo pod destroyed',4500);
}
