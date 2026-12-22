'use strict';
function carbonLeg(m){
 return p?.slot==='register'&&m?.source==='story'&&m.index===5;
}
// Fix the triangle once in the arrival frame. Even at the 1.5 km limit
// only one receiver can reach the ship at a time. Leave space for the
// cruiser to turn after an approach from either side of the array.
function carbonSite(m,st){
 if(m.arraySite)return m.arraySite;
 const offsets=[...carbonStations.map(station=>station.xyz),[0,0,2890]];
 const hazards=[...world.filter(e=>!e.dead&&!e.mission),...hazardZones.filter(z=>z.star)];
 let best=-Infinity,site;
 for(let i=0;i<24;i++){
  const yaw=flight.yaw+2.4*i,pitch=clamp(flight.pitch+(i===0?0:i%2?.36:-.36),-.81,.81);
  const basis=V.basis(yaw,pitch);
  const points=offsets.map(([x,y,z])=>mountToWorld([x,y,z-(st.kind==='salvage'?0:2370)],flight.pos,basis,1));
  let margin=Infinity;
  for(const [j,point] of points.entries())for(const q of hazards){
   const gap=dist(q.pos,point)-(q.avoidRadius||q.r||0)-(j===3?600:220);
   margin=Math.min(gap,margin);
  }
  if(margin>best){
   best=margin;
   site={yaw,pitch,origin:points[3],elapsed:st.kind==='kill'?4:-1,
    cases:points.slice(0,3).map((pos,j)=>({pos,aboard:st.kind!=='salvage'||j<m.n}))};
  }
  if(margin>=0)break;
 }
 return m.arraySite=site;
}
function deployCarbonArray(m,st){
 const site=carbonSite(m,st),{origin,yaw,pitch}=site;
 const relay=add('beacon',Story[5].steps[1].targetName,origin.slice(),{
  r:22,mission:true,acousticArray:true,yaw,pitch,recorded:st.kind==='kill'
 });
 if(st.kind==='salvage'){
  return deployRecoveryCases(site,st,'acousticSample',i=>({
   name:st.targetName+' '+'ABC'[i],r:2.59,scale:1,yaw:yaw+.49*i-.51,pitch:pitch+.19,roll:(1-i)*.26
  }));
 }
 // Once all three readings are aboard the array slews toward Rook.
 // The sampling baseline remains fixed, including during a partial turn.
 if(!site.aim){
  const v=V.sub(origin,flight.pos);
  site.aim={yaw:Math.atan2(v[0],v[2]),pitch:Math.atan2(v[1],Math.hypot(v[0],v[2])),age:st.kind==='kill'?5:0};
 }
 pointCarbonArray(relay,site,0);
 if(st.kind==='scan')return relay;
 let order,first;
 for(let i=0;i<st.count-m.n;i++){
  const slot=m.claimsWing?.[i]?.arraySlot??(i+m.n);
  const pos=mountToWorld([[-334,112,193],[213,194,213],[56,-167,330]][slot],origin,V.basis(yaw,pitch),1);
  const enemy=makeEnemy(pos,true,slot,{...st,enemyName:st.enemyName+' '+(slot+1)});
  enemy.yaw=yaw+Math.PI;enemy.arraySlot=slot;
  restoreClaimsFighter(enemy,i,m);
  first??=enemy;
  if(slot===site.objective)order=enemy;
 }
 return order||first;
}
function pointCarbonArray(e,site,dt){
 if(!site.aim)return;
 const a=site.aim;
 if(dist(e.pos,flight.pos)>e.r+pilotModelRadius()+12)a.age=Math.min(5,a.age+dt);
 const f=smoothStep(a.age/5);
 e.yaw=site.yaw+normAngle(a.yaw-site.yaw)*f;
 e.pitch=site.pitch+(a.pitch-site.pitch)*f;
}
function readCarbonArray(e){
 if(!e?.acousticArray||!carbonLeg(p.mission))return false;
 if(step()?.kind==='salvage'){notify('Recover all three capsules first · N then E');return true}
 if(step()?.kind==='kill'){notify('Reference received · R to target the attackers');return true}
 if(!inInteractionRange(e,flight.pos)){notify('Approach the reference dish · N then E');return true}
 const site=p.mission.arraySite;
 const stations=site.cases.map((record,i)=>{
  const {xyz,arrival,skew}=carbonStations[i];
  // The measurement stays with the recording, even if the capsule
  // has been dragged far from its sampling location before pickup.
  const time=record.time??arrival+skew;
  const reference=Math.round(dist(xyz,[0,0,2890])/.299792458);
  const observed=reference+skew;
  return {xyz,arrival:time-(observed-reference)};
 });
 site.bearing=carbonBearing(stations);
 site.elapsed=0;
 sound('carbonReference');log('Three samples aligned · Protect the array while Ena compares the traces.');
 progressStage();
 return true;
}
function carbonCamera(c,t){
 const cue=c.frames[c.index],end=c.chapter.outro.indexOf(cue);
 const shot=end<0?c.chapter.scenes.indexOf(cue):3+end;
 const f=1-Math.exp(-.21*t);
 const [eye,at,angle]=[
  [[-1.5+2.4*f,-52,-61],[0,.56,0],.37],
  [[-3.5+.44*f,9.1,-18.8],[0,1.97,-.26],.361],
  [[12.5-.8*f,5.4,-21.4],[0,.64,-2.3],.549],
  [[.75-.32*f,8.14,-16.26],[-.16,2.09,-.38],.397],
  [[7.62+.86*f,2.14,-12.3],[2.57,-.486,-7.77],.596],
  [[5.17-.26*f,6.51,-10.64],[1.83,2.79,-.45],.445]
 ][shot];
 const desk=shot%2===1;
 let fov=angle;
 if(typeof innerHeight==='number'&&innerHeight<530){
  at[1]-=dist(eye,at)*(desk?.034:.046);fov*=1.1;
 }
 if(typeof innerWidth==='number'&&typeof innerHeight==='number'&&innerWidth/innerHeight<1.5)
  fov=2*Math.atan(Math.tan(fov/2)*1.5*innerHeight/innerWidth);
 const camera=lookAt(eye,at,fov);
 camera.carbon={shot,t,desk};camera.closeupDetail=true;
 return camera;
}
// Cue exactly once on the scene clock, even when one render is repeated
// or the player skips a shot. No pending audio timer can outlive a cut.
function carbonPlayback(c,dt){
 const cue=c.frames[c.index],end=c.chapter.outro.indexOf(cue);
 const beat=end===2?.23:(end===0||cue===c.chapter.scenes[2])?.9:Infinity;
 if(c.age<beat&&c.age+dt>=beat)sound('carbonPlate');
}

function drawLoosePlate(r,t){
 const pivot=[2.907,.002,-6.99];
 const hinge=V.basis(-.086-.013*Math.sin(19*t)-.018*Math.sin(26*t));
 for(const part of ['seal','hatch']){
  r.mesh('launch-'+part,()=>Landmarks.carbonHardware(part),pivot,1,part==='hatch'?hinge:V.basis(),
   r.gl?0:8,'#ffffff','paper/infirmary-launch');
 }
 r.glow([2.982,-.73,-8.787],'#ff731c',.244+.076*Math.cos(19*t));
}
function renderCarbon(r,camera){
 const {shot,t,desk}=camera.carbon,wide=shot===0;
 const key=V.unit(desk?[-.73,.89,-.38]:wide?[-.69,.15,-.89]:[.19,.61,.72]);
 const light={weight:1,ambient:desk?[.11,.113,.116]:[.084,.103,.14],rays:[
  {axis:key,rgb:desk?[1.52,1.1,.66]:[1.57,.95,.52]},
  {axis:V.unit(wide?[.9,-.36,.14]:[.51,.19,-.76]),rgb:desk?[.16,.265,.39]:[.24,.39,.62]}
 ]};
 if(!r.gl){
  light.ambient=light.ambient.map(Math.sqrt);
  for(const ray of light.rays)ray.rgb=ray.rgb.map(v=>Math.sqrt(v)*.77);
 }
 r.fog=null;r.spaceDust=null;r.projectorContacts=null;r.projectorContact=null;r.canvasBody=null;r.riftDetail=null;
 const loc=(x,y,z)=>mountToWorld([x,y,z],camera.eye,camera.basis,1);
 const sun={pos:loc(-1860,462,2840),lightPos:V.mul(key,4200),radius:41,color:'#ffc27b',haze:.43};
 const horizon={weight:1,ambient:[.043,.088,.122],rays:[
  {axis:V.unit(mountToWorld([-.41,.76,-.41],[0,0,0],camera.basis,1)),rgb:[.35,.65,.81]}
 ]};
 r.begin(camera,'art/sky-liberty.webp','#5bbcdf',prefs.quality,null,desk?null:sun,.31,
  {sample:pos=>V.len(pos)>1580?horizon:light});
 if(desk){drawCarbonAnalyser(r,t,(shot-1)/2);r.finish(true);return}
 const planet=planetSurfacePath({name:'Cambridge',texture:'terran'},'Cambridge');
 r.mesh('large-planet',()=>sphereMesh(144,96),wide?loc(1420,-2400,2510):loc(-930,-2260,2260),
  wide?2310:2730,V.basis(1.21+.00081*t,.141),1,'#72c7c9',planet);
 const gate={kind:'gate',id:6,pos:wide?loc(-101,31,430):[0,4,36-1.03*t],yaw:wide?.62:-.16,
  pitch:wide?.44:.028,roll:0,scale:wide?9.45:4.16,chargedUntil:t+.39};
 renderGateField(gate,r,t);
 r.mesh('gate',Models.gate,gate.pos,gate.scale,V.basis(gate.yaw,gate.pitch),r.gl?0:8,'#ffffff','art/material-hull.webp');
 if(wide)drawAcousticArray(r,[0,0,0],V.basis(),t);
 else{
  drawInfirmaryLaunch(r,[0,0,0],V.basis(),t);
  drawLoosePlate(r,t);
 }
 r.finish();
}
