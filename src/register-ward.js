'use strict';
function longWardLeg(m){
 return p?.slot==='register'&&m?.source==='story'&&m.index===7;
}
function wardSite(m){
 if(m.wardSite)return m.wardSite;
 // Lay out the recovery area once, clear of the launch, berth and
 // arrival lanes. Re-entering the system must never move the evidence.
 let yaw=flight.yaw,pitch=flight.pitch,origin;
 for(let i=0;i<16;i++){
  yaw=flight.yaw+2.4*i;
  pitch=clamp(flight.pitch+(i===0?.06:i%2?.28:-.28),-.84,.84);
  origin=mountToWorld([0,0,1780],flight.pos,V.basis(yaw,pitch),1);
  if(!world.some(e=>!e.dead&&dist(e.pos,origin)<(e.r||0)+520)&&
     !hazardZones.some(z=>z.star&&dist(z.pos,origin)<z.r+520))break;
 }
 const at=(x,y,z)=>mountToWorld([x,y,z],origin,V.basis(yaw,pitch),1);
 return m.wardSite={origin,yaw,pitch,gantry:at(143,14,97),
  cases:[[38,2,-16],[123,19,-52],[223,-26,18]].map(([x,y,z],i)=>({
   pos:at(x,y,z),aboard:step().kind==='dock'||step().kind==='salvage'&&i<m.n
  }))};
}
function deployWard(m,st){
 const site=wardSite(m),{yaw,pitch}=site,base={mission:true,yaw,pitch};
 add('beacon','Quarantine anchorage',site.gantry.slice(),{...base,wardRig:'berths',scale:1,r:110});
 const intake=add('beacon',Story[7].steps[0].targetName,site.origin.slice(),
  {...base,wardRig:'intake',scale:1,r:16,wardOpen:st.kind!=='scan'});
 if(st.kind==='scan')return intake;
 if(st.kind!=='salvage')return;
 return deployRecoveryCases(site,st,'wardCase',i=>({
  ...base,r:3.3,scale:2.5,yaw:yaw+.48-i*.35,pitch:pitch+.21,roll:(i-1)*.19
 }));
}
function deployRecoveryCases(site,st,tag,pose){
 const parcels=[];
 for(const [i,record] of site.cases.entries()){
  if(record.aboard)continue;
  const e=add('salvage',st.targetName+' '+(i+1),record.pos.slice(),
   {...pose(i),mission:true,[tag]:i+1});
  if(!p.port)restoreTractorPull(e,record.tractor);
  delete record.tractor;
  parcels.push(e);
 }
 return parcels.find(e=>e[tag]===site.selected)||nearest(parcels);
}
function saveRegisterCases(){
 const m=p?.mission;
 if(bearerLeg(m)&&m.bearerDrop&&p.system===m.system){
  const e=world.find(q=>q.bearerSeal&&!q.dead);
  if(e){
   m.bearerDrop.pos=e.pos.slice();
   m.bearerDrop.tractor=e.tractor&&!p.port&&!warp&&!transit?{...e.tractor}:null;
  }
 }
 if(!m||p.system!==m.system)return;
 const site=registerRecoverySite(m);
 if(!site)return;
 for(const e of world){
  const id=e.wardCase||e.condenser||e.claimCase||e.bidCase||e.acousticSample;
  if(e.dead||!id)continue;
  const record=site.cases[id-1];
  record.pos=e.pos.slice();
  record.tractor=e.tractor&&!p.port&&!warp&&!transit?{...e.tractor}:null;
  if(e.id===objectiveId)site.selected=id;
 }
}
function registerRecoverySite(m){
 if(carbonLeg(m))return m.arraySite;
 if(auctionLeg(m))return m.exchange;
 if(underSealLeg(m))return m.sealSite;
 if(longWardLeg(m))return m.wardSite;
 if(waterLeg(m))return m.waterSite;
}
function recoveryRecord(e){
 const m=p.mission;
 if(m&&m.system===p.system&&step()?.kind==='salvage')
  return registerRecoverySite(m)?.cases[(e.wardCase||e.condenser||e.claimCase||e.bidCase||e.acousticSample)-1];
}
function collectRecoveryCase(e){
 const record=recoveryRecord(e);
 if(e.dead||!record||record.aboard)return;
 if(e.acousticSample){
  const station=carbonStations[e.acousticSample-1];
  record.time=station.arrival+station.skew;
  log('Receiver '+'ABC'[e.acousticSample-1]+' · '+record.time+' ns on its own clock · '+(p.mission.n===2?'Ready to calibrate at the dish.':'Keep the original timing.'));
 }
 record.aboard=true;
 e.dead=true;
 if(flight.auto===e.id)flight.auto=null;
 sound('tractor');progressStage();
}
// A nearby pilot can recover all three records in one tractor cycle.
// Keep the dock instruction behind the yellow-handle identification.
function holdWardCall(m,st){
 if(!registerRecoverySite(m)||!radio||!AudioDeck.isSpeaking())return false;
 const index=Story[m.index].steps.findIndex(q=>q.radio===radio.speaker+' — '+radio.line);
 if((index<0&&!radio.wardQueue)||index>=m.step)return false;
 if(waterLeg(m))radio.wardQueue=[]; // Fighter orders supersede escort directions.
 const queue=radio.wardQueue??=[];
 if(!queue.includes(st.radio))queue.push(st.radio);
 return true;
}
function playWardReply(){
 if(!radio?.wardQueue?.length||AudioDeck.isSpeaking()||radio.priority>0&&radio.time>0)return;
 const queue=radio.wardQueue;
 delete radio.wardQueue;
 if(!registerRecoverySite(p.mission)||p.mission.system!==p.system)return;
 if(waterLeg(p.mission)&&queue[0]!==step()?.radio)return;
 say(queue.shift());
 if(queue.length)radio.wardQueue=queue;
}
function drawWardHardware(r,part,pos,basis,size,t,open=false){
 r.mesh('ward-'+part,()=>Landmarks.ward(part),pos,size,basis);
 const lamp=(local,color,intensity)=>r.glow(mountToWorld(local,pos,basis,size),color,intensity*size);
 const pulse=.5+.5*Math.cos(t*3);
 if(part==='berths'){
  for(const x of [-94,-16,16,94])lamp([x,11.83,0],'#fcb070',.76+.77*pulse);
  for(const x of [-64,0,64])for(const s of [-1,1])lamp([x+s*11,-6,-43],'#ff8559',.86);
 }else if(part==='intake'){
  for(const y of [-17,17.5])lamp([0,y,0],'#ffa150',.93+.72*pulse);
  lamp([0,2.72,-5.91],open?'#78ffbe':'#5ceaff',1.2+.54*pulse);
 }else lamp([0,.73,0],'#ffbe31',.16+.14*pulse);
}
function wardCamera(ci,age){
 const f=ci.frames[ci.index],end=ci.chapter.outro.includes(f);
 const v=1-Math.exp(-.19*age),short=typeof innerHeight==='number'&&innerHeight<530;
 const registry=ci.number===9;
 const files=registry&&f.shot==='signal';
 if(f.shot==='ship'){
  // The receiver can still be at the previous port during the call.
  const eye=[(end?-1:1)*(13-3*v),5,end?-14:14],at=[0,short?-2:-.55,0];
  const c=lookAt(eye,at,.73);
  c.closeupDetail=true;
  c.feed={subject:'receiver',customs:false,closing:end,age};
  return c;
 }
 const prop=!registry&&end;
 let eye,at,fov;
 if(files){
  eye=end?[1.97-.7*v,-1.45,-5.42+.38*v]:[-.57+v,-1.27,-6.68+.36*v];
  at=end?[.59,-.32,0]:[0,-.125,0];fov=.78;
 }else if(registry){
  eye=[end?-155+70*v:67+62*v,98,-232+20*v];at=[0,-7,0];fov=.79;
 }else if(prop){
  // Start tight on the crossbars, then show the signature and routing stamp.
  const close=f.shot==='station';
  eye=close?[1.45-.23*v,-.72,-4.14+.35*v]:[-.56+.59*v,-1.38,-6.38+.42*v];
  at=close?[.96+.16*v,.23-.05*v,0]:[.03,-.29,0];
  fov=close?.71:.767;
 }else if(f.shot==='signal'){
  eye=[-111+6*v,3,-107+3*v];at=[-87,-5,-55];fov=.91;
 }else{
  eye=[-61+2.85*v,66-.4*v,-222+2*v];at=[-3,-13,-9];fov=.66;
 }
 if(short){
  at[1]-=dist(eye,at)*(files?.076:prop?.035:.042);
  fov*=prop?1.11:1.04;
 }
 const camera=lookAt(eye,at,fov);
 camera.ward={prop,age,registry,files,end};
 camera.closeupDetail=true;
 return camera;
}
function renderWard(r,camera){
 const {prop,age,registry,files,end}=camera.ward;
 const light={ambient:prop?[.14,.12,.115]:[.106,.14,.21],weight:1,rays:[
  {axis:V.unit([.88,.71,-.57]),rgb:[1.72,1.15,.63]},
  {axis:V.unit([-.64,.12,-.22]),rgb:[.19,.36,.63]}
 ]};
 if(!r.gl){
  light.ambient=light.ambient.map(Math.sqrt);
  for(const ray of light.rays)ray.rgb=ray.rgb.map(v=>Math.sqrt(v)*.77);
 }
 r.fog=null;r.spaceDust=null;r.projectorContacts=null;r.projectorContact=null;r.canvasBody=null;r.riftDetail=null;
 const sky=registry?'rheinland':'frontier',tint=registry?'#9bbd9f':'#9ec9fe';
 const sun={pos:[2140,2140,-870],radius:42,color:'#fff8e0'};
 r.begin(camera,'art/sky-'+sky+'.webp',tint,prefs.quality,null,sun,.75,{sample:()=>light});
 if(files){
  // Canvas sorts whole meshes by their projected origin. Supply centres
  // along the desk normal so the rear slab cannot paint over the papers
  // when we look across the desk from the side.
  r.mesh('ward-registry',()=>Landmarks.ward('registry'),[0,0,0],1,V.basis(),41,'#ffffff',null,null,null,[0,0,.72]);
  for(const side of [-1,1]){
   const part=end&&side>0?'bond':'orders',pos=[side*(end?1.82:1.93),.28,.43],basis=V.basis(0,0,-side*.102);
   r.mesh('ward-file',()=>Landmarks.ward('file'),pos,.81,basis,41,'#ffffff',null,null,null,[0,0,.53]);
   r.mesh('ward-'+part,()=>Landmarks.ward(part),pos,.81,basis,33,'#ffffff',null,null,null,[0,0,.4]);
  }
  if(end)r.mesh('ward-seal',()=>Landmarks.ward('seal'),[.02,-.82,.086],.603,V.basis(0,0,-.23),41);
 }else if(prop){
  const axes=V.basis(0,0,.065),origin=[0,0,0];
  r.mesh('ward-desk',()=>Landmarks.ward('desk'),origin,1,axes,41);
  r.mesh('ward-sheet',()=>Landmarks.ward('sheet'),[0,0,-.16],1,axes,33);
  r.glow(mountToWorld([3.42,1.24,.06],origin,axes,1),'#ffac56',.75);
 }else{
  const worldName=registry?'New Berlin':'Kyushu';
  const globe=planetSurfacePath({name:worldName,texture:'terran'},worldName);
  const loc=(x,y,z)=>mountToWorld([x,y,z],camera.eye,camera.basis,1);
  r.mesh('sphere',r.sphere,registry?loc(-1740,-1520,2130):loc(2290,-1320,1970),2130,V.basis(2.1+.001*age),1,tint,globe);
  if(registry){
   r.mesh('s2',()=>Models.station(2),[0,0,0],35,V.basis(.33));
  }else{
   const vesper=planetSurfacePath({name:'Vesper',texture:'amethyst'},'Kyushu');
   r.mesh('sphere',r.sphere,loc(650,343,1620),38,V.basis(.8),1,tint,vesper);
   drawWardHardware(r,'berths',[0,0,0],V.basis(-.085),1,age);
   drawWardHardware(r,'intake',[-94,-3,-55],V.basis(.04),1,age);
   // The closest case drifts between the lens and the three empty locks.
   // This world position is independent of the camera's dolly.
   drawWardHardware(r,1,[-47.8,57.86,-205.6],V.basis(-.12+.21*(1-Math.exp(-.16*age)),.015,.08),2.5,age);
  }
 }
 r.finish();
}

// The courier leaves a single sealed packet, separate from commercial cargo.
function bearerLeg(m){return p?.slot==='register'&&m?.source==='story'&&m.index===8}
function placeBearerSeal(m,st){
 const site=m.bearerDrop??={pos:forwardPoint(275,16,12),yaw:flight.yaw};
 const e=add('salvage',st.targetName,site.pos.slice(),{
  bearerSeal:true,mission:true,scale:1.9,r:2,yaw:site.yaw,pitch:.24,roll:.19
 });
 if(!p.port)restoreTractorPull(e,site.tractor);
 delete site.tractor;
 return e;
}
function sealPickupCall(m,st){
 if(!(bearerLeg(m)||auctionLeg(m))||!radio||!AudioDeck.isSpeaking()||radio.speaker+' — '+radio.line!==st.radio)return [];
 // Carry Ada's current take through the cut without replaying her pickup
 // instruction. A skip is still allowed to silence it immediately.
 return [{speaker:radio.speaker,line:radio.line,shot:'ship',inProgress:true}];
}
