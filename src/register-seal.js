'use strict';
// Before the scan these objects are physical debris. The paired return
// identifies which two pieces can be reeled in without breaking the seal.
function underSealLeg(m){
 return p?.slot==='register'&&m?.source==='story'&&m.index===2;
}
function registerSalvageSite(m,st){
 if(m.sealSite)return m.sealSite;
 // A new flight comes from the gate. Allow a saved game from before this
 // set existed to resume at its recovery site with the right count aboard.
 const range=st.kind==='scan'?1980:320;
 let yaw,pitch,origin;
 for(let i=0;i<18;i++){
  yaw=flight.yaw+2.4*i;
  pitch=clamp(flight.pitch+(i===0?.055:i%2?.3:-.3),-.9,.9);
  origin=mountToWorld([0,0,range],flight.pos,V.basis(yaw,pitch),1);
  if(!world.some(e=>!e.dead&&dist(e.pos,origin)<(e.r||0)+244)&&
     !hazardZones.some(z=>z.star&&dist(z.pos,origin)<z.r+244))break;
 }
 const basis=V.basis(yaw,pitch);
 const cases=[[17,5,-28],[33,-4,-35]].map((offset,i)=>({
  pos:mountToWorld(offset,origin,basis,1),aboard:st.kind==='dock'||st.kind==='salvage'&&i<m.n
 }));
 return m.sealSite={origin,yaw,pitch,cases,elapsed:0};
}
function sealPose(site,i){
 // Body, stamp and time carrier each rotate about a fixed axis. Pose
 // depends on saved elapsed time, never the system-wide renderer clock.
 const t=site.elapsed;
 if(i==null)return {yaw:site.yaw-.26,pitch:site.pitch+.095,roll:-.22-.092*t};
 return {yaw:site.yaw+(i?.76:.89),pitch:site.pitch+(i?.1:.23),roll:(i?.37:-.45)+(i?-.157:.124)*t};
}
function deploySealField(m,st){
 const site=registerSalvageSite(m,st);
 const wreck=add('beacon',Story[2].steps[0].targetName,site.origin.slice(),{
  ...sealPose(site),r:9,scale:1,mission:true,claimWreck:true,readSeal:st.kind!=='scan'
 });
 const cell=i=>({...sealPose(site,i),r:1.78,scale:1,sealCell:i});
 if(st.kind==='scan'){
  site.cases.forEach(({pos},i)=>add('beacon','Unidentified casing '+(i+1),pos.slice(),
   {...cell(i),mission:true,unreadSeal:true}));
  return wreck;
 }
 if(st.kind==='salvage')return deployRecoveryCases(site,st,'claimCase',i=>({
  ...cell(i),name:i?'Sealed cell · Time':'Sealed cell · Stamp'
 }));
}
function advanceSealField(dt){
 const m=p.mission;
 if(!underSealLeg(m)||m.system!==p.system||!m.sealSite)return;
 const site=m.sealSite;
 site.elapsed+=dt;
 for(const e of world){
  if(e.claimWreck||e.sealCell!=null)e.roll=sealPose(site,e.sealCell).roll;
 }
}
function scanSealField(e){
 if(e.unreadSeal){
  missionTarget();
  notify('Read the wreck marker first · N then E');
  return;
 }
 if(e.readSeal){notify('Marker read · Both memory cells identified');return}
 if(!underSealLeg(p.mission)||step()?.kind!=='scan'||e.id!==objectiveId)return;
 p.mission.sealSite.readAt=p.mission.sealSite.elapsed;
 sound('sealReturn');
 progressStage();
}

// During a pull the pilot can still manoeuvre. Release a tether that
// would cut through the wreck. The open sockets are real holes.
function registerTowBlocked(e,origin){
 const wreck=world.find(q=>!q.dead&&(e.acousticSample?q.acousticArray:e.bidCase?q.exchangeRelay:q.claimWreck));
 if(!wreck)return false;
 const axis=V.unit(V.sub(e.pos,origin)),len=dist(e.pos,origin);
 const nearest=V.add(origin,V.mul(axis,clamp(V.dot(V.sub(wreck.pos,origin),axis),0,len)));
 if(dist(nearest,wreck.pos)>wreck.r)return false;
 return !!orientedMeshContact(freightCaseMesh(wreck),wreck.pos,V.basis(wreck.yaw,wreck.pitch,wreck.roll),1,origin,axis,len);
}

const sealFlakes=(()=>{
 const rand=seeded('Cut from the same casing');
 return Array.from({length:80},()=>{
  const theta=rand()*Math.PI*2,r=9+rand()*17;
  return {offset:[r*Math.cos(theta),r*.57*Math.sin(theta),rand()*16-8],
   angle:rand()*6,spin:(rand()-.5)*.84,size:.018+.14*rand()**5};
 });
})();
function drawSealHardware(r,pos,basis,t,cell,range=0,readAt=0){
 drawClaimBuoy(r,pos,basis,cell==null?'body':cell?'clock':'stamp');
 if(cell!=null)return;
 if(range<180){
  // Flakes of the orange enamel and the thin foil behind it.
  for(const {offset,angle,spin,size} of sealFlakes){
   if(size*2000<range)continue;
   const a=angle+spin*t;
   const fleck=V.add(pos,V.add(offset,[.28*Math.sin(a),.13*Math.cos(a),0]));
   r.mesh('claim-buoy-foil',()=>Landmarks.claimBuoy('foil'),fleck,size,V.basis(a,.72,a*.71));
  }
 }
 for(const [i,lamp] of claimPulseLamps.entries()){
  // Match the time separation of the return in AudioDeck. Re-arm both
  // sockets at the scan so the radio and optics agree on the first pair.
  const age=(t-readAt+.83-.246*i)%.83;
  const pulse=Math.exp(-age*10);
  r.glow(mountToWorld(lamp,pos,basis,1),'#68efff',(.21+.65*pulse)*Math.max(1,Math.min(14,range/100)));
 }
}
function sealCamera(c,t){
 const reader=c.chapter.outro.includes(c.frames[c.index]);
 const f=1-Math.exp(-.24*t);
 const [eye,at,angle]=reader?[
  [[-.48+.61*f,8,-10.8+.6*f],[0,.97,0],.534],
  [[-2.09+.56*f,4.16,-6.04+.15*f],[.14,.62,-1.67],.60],
  [[.2-.25*f,5.71-.09*f,-4.65+.19*f],[0,1.64,.79],.525]
 ][c.index]:[
  [[.52-.95*f,.05,-20+.74*f],[0,-1.19,0],.76],
  [[32+3*f,6.4,32-3*f],[2,-1.32,5],.69],
  [[.96+.43*f,2.6,-16.9+.24*f],[3.1,.79,-11],.63]
 ][c.index];
 let fov=angle;
 if(typeof innerHeight==='number'&&innerHeight<530){
  at[1]-=dist(eye,at)*.059;fov*=1.09;
 }
 if(typeof innerWidth==='number'&&typeof innerHeight==='number'&&innerWidth/innerHeight<1.5)
  fov=2*Math.atan(Math.tan(fov/2)*1.5*innerHeight/innerWidth);
 const camera=lookAt(eye,at,fov);
 camera.seal={index:c.index,t,reader};
 camera.closeupDetail=true;
 return camera;
}
function renderSeal(r,camera){
 const {index,t,reader}=camera.seal;
 const key=V.unit(reader?[-.7,.45,-.83]:index===1?[.45,.61,.51]:[-.96,.64,-.29]);
 const light={weight:1,ambient:reader?[.091,.096,.109]:[.072,.082,.11],rays:[
  {axis:key,rgb:reader?[1.48,1.03,.64]:[1.73,1.22,.81]},
  {axis:V.unit([.63,-.4,-.7]),rgb:[.21,.31,.49]}
 ]};
 if(!r.gl){
  light.ambient=light.ambient.map(Math.sqrt);
  for(const ray of light.rays)ray.rgb=ray.rgb.map(v=>Math.sqrt(v)*.77);
 }
 r.fog=null;r.spaceDust=null;r.projectorContacts=null;r.projectorContact=null;r.canvasBody=null;r.riftDetail=null;
 const loc=(x,y,z)=>mountToWorld([x,y,z],camera.eye,camera.basis,1);
 const sun={pos:loc(-1910,1010,2890),lightPos:V.mul(key,4000),radius:35,color:'#ffe0a6'};
 const ice={weight:1,ambient:[.044,.058,.09],rays:[
  {axis:V.unit(mountToWorld([-.4,1,-.26],[0,0,0],camera.basis,1)),rgb:[.25,.34,.46]}
 ]};
 r.begin(camera,'art/sky-liberty.webp','#99cbff',prefs.quality,null,reader?null:sun,.36,{
  sample:pos=>V.len(pos)>1500?ice:light
 });
 if(reader){drawWitnessReader(r,t,index);r.finish(true);return}
 const globe=planetSurfacePath({name:'Los Angeles',texture:'ice'},'California');
 r.mesh('large-planet',()=>sphereMesh(144,96),loc(1400,-2230,1700),2200,V.basis(1.17+.0008*t,.21),1,'#a7d9ff',globe);
 if(index===1){
  drawValeTug(r,[0,0,0],V.basis(.08*Math.sin(t*.26),.01,-.06),t,false);
  drawSealHardware(r,[4,.55,24],V.basis(2,.13,-.28-.06*t),t);
 }else{
  drawSealHardware(r,[-5,0,0],V.basis(-.3,.11,-.28-.046*t),t);
  drawSealHardware(r,[3+.021*t,1.2,-11],V.basis(1.27,.27,-.75+.063*t),t,0);
  drawSealHardware(r,[4,-1.15-.018*t,-11.1],V.basis(1.38,.18,-.68-.063*t),t,1);
 }
 r.finish();
}
