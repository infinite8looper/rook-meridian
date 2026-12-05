'use strict';

const saffronHarbors=walkerPorts.slice(0,3).map(([name],number)=>{
 const guild=number===0,angle=d=>d*Math.PI/180,radius=guild?238:158;
 const berths=Array.from({length:guild?8:2},(_,i)=>({angle:Math.PI+i*Math.PI*2/(guild?8:2)}));
 const medium=guild?[22.5,112.5,202.5,292.5]:[90];
 const moors=medium.map(deg=>({angle:angle(deg),y:guild?39:30,radius:radius+20,type:'medium'}));
 moors.push({angle:angle(guild?67.5:270),y:guild?-38:-22,radius:radius+39,type:'large'});
 return {name,number,guild,radius,berths,moors};
});
const diamondHarbor={name:'Solarius Station',number:3,radius:211,berths:[{angle:Math.PI},{angle:0}],
 moors:[{angle:Math.PI/2,y:32,radius:253,type:'medium'},{angle:-Math.PI/2,y:-30,radius:267,type:'large'}]};
saffronHarbors.push(diamondHarbor);
function placeSaffronTerminals(restore,arrival){
 // A pilot already flying at one of the former small stations can finish that visit.
 if(!p.saffronTerminalChart&&restore&&p.loc&&!p.port&&!arrival)return;
 p.saffronTerminalChart=1;
 for(const spec of saffronHarbors.slice(0,3)){
  const port=laneRoutePort(spec.name);if(!port)continue;
  Object.assign(port,{saffronTerminal:spec.number+1,r:spec.radius+47,scale:1});
 }
 surveyClaimClearings();
}
function saffronBaySlot(port,craft=flight){
 const saved=craft===flight?p.saffronBays?.[port.name]:craft.harborBay;
 const bays=saffronHarbors[port.saffronTerminal-1].berths;
 return Number.isInteger(saved)&&bays[saved]?saved:0;
}
function saffronBayFrame(port,slot){
 const spec=saffronHarbors[port.saffronTerminal-1],local=V.basis(spec.berths[slot].angle);
 const station=V.basis(port.yaw,port.pitch,port.roll),basis=local.map(v=>worldWeaponAxis(v,station)),axis=basis[2],at=r=>V.add(port.pos,V.mul(axis,r));
 return {planet:false,origin:port.pos,basis,axis,body:port.r,mouthRadius:spec.radius,mouth:at(spec.radius),
  inside:at(spec.radius-24),exit:at(spec.radius+125),bound:28,mesh:null,key:'receiving bay '+(slot+1),scale:1,slot};
}
function saffronBayOccupied(port,slot,craft){
 if(craft!==flight&&(flight.sequence?.port===port||flight.portRequest?.port===port.id||p.port===port.name)&&saffronBaySlot(port)===slot)return true;
 return world.some(e=>e!==craft&&!e.dead&&(e.npcPort?.port===port.id&&e.harborBay===slot||e.claimArmored&&e.claimVisit?.port===port.name&&e.claimVisit.slot===slot));
}
function assignSaffronBay(port,craft){
 const spec=saffronHarbors[port.saffronTerminal-1];
 let best=0,score=Infinity;
 for(let i=0;i<spec.berths.length;i++){
  const cost=dist(craft.pos,saffronBayFrame(port,i).exit)+(saffronBayOccupied(port,i,craft)?100000:0);
  if(cost<score){score=cost;best=i}
 }
 if(craft===flight)(p.saffronBays??={})[port.name]=best;else craft.harborBay=best;
 return best;
}
function visitSaffronTerminal(port,r,t=p.walkerGasTime||0){
 const spec=saffronHarbors[port.saffronTerminal-1],rotation=V.basis(port.yaw,port.pitch,port.roll);
 r.mesh('Saffron harbor '+spec.number,()=>Landmarks.saffronHarbor(spec),port.pos,1,rotation,17);
 if(spec.number===2){
  const mount=mountToWorld([0,78,0],port.pos,rotation,1),dish=V.basis(t*.041,.42+.09*Math.sin(t*.07),0).map(v=>worldWeaponAxis(v,rotation));
  r.mesh('Amber assay tracking dish',()=>Landmarks.trackingDish(),mount,16,dish,17);
 }
 for(const [i,moor] of spec.moors.entries()){
  const core=spec.guild?57:45,y=moor.y,axis=worldWeaponAxis(V.basis(moor.angle)[2],rotation);
  const local=(z,h)=>V.add(port.pos,V.add(V.mul(axis,z),V.mul(rotation[1],h)));
  const start=local(core*.64,y*.57+6.4),end=local(moor.radius-15,y+6.4);
  const track=lookAt(start,end,1,rotation[1]).basis,length=dist(start,end);
  const owner=claimMoorOwner(port,i),visit=owner?.claimVisit;
  const phase=visit?.phase,duty=!visit?0:phase==='dock'?smoothStep(clamp(visit.age/6,0,1)):phase==='release'?1-smoothStep(clamp(visit.age/6,0,1)):1;
  const travel=.5-.5*Math.cos(t*.12+i*1.7+spec.number),run=6+(travel+(1-travel)*duty)*(length-12);
  const mouth=local(moor.radius,moor.y),frame=lookAt(mouth,V.add(mouth,axis),1,rotation[1]).basis;
  visitFreightJaws(r,'terminal freight jaw '+moor.type,mouth,frame,moor.type==='large'?4.6:3.8,owner?claimJawClosure(owner):0);
  if(r.glow&&visit){
   const color=phase==='load'?'#a4d6c1':phase==='unload'?'#b0c7db':'#d6a45f';
   for(const sign of [-1,1])r.glow(mountToWorld([sign*5,2,1],mouth,frame,1),color,1+.35*Math.cos(t*5));
  }
  const cart=V.add(start,V.add(V.mul(track[2],run),V.mul(track[1],1.25)));
  r.mesh('Saffron ore cart '+spec.number,()=>Landmarks.harborCart(spec.number),cart,1,track,17);
  const wheels=V.basis(0,run/.86,0).map(v=>worldWeaponAxis(v,track));
  for(const side of [-1,1])for(const z of [-3.2,3.2]){
   r.mesh('Saffron ore wheel',Landmarks.harborWheel,mountToWorld([side*2.8,0,z],cart,track,1),1,wheels,17);
  }
 }
 for(let i=0;i<spec.berths.length;i++){
  const b=saffronBayFrame(port,i),open=shutterOpening(port,i);
  for(const side of [-1,1]){
   const leaf=mountToWorld([side*(11+22.3*open),0,-1.2],b.mouth,b.basis,1);
   r.mesh('harbor pressure shutter',Landmarks.harborShutter,leaf,1,b.basis,17);
   if(r.glow)r.glow(mountToWorld([side*24,13,1.5],b.mouth,b.basis,1),open>.96?'#8dceab':'#d39b67',1);
  }
 }
}
