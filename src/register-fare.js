'use strict';
function fareLeg(m){
 return p?.slot==='register'&&m?.source==='story'&&m.index===4;
}
const fareDuration=48,fareBreakaway=40;
function flyFareAttack(e,lead,dest,dt){
 // Aim at the freighter, but line up the pass off its flank. Break
 // toward the nearer side instead of cutting across the cargo deck.
 const right=V.basis(lead.yaw,lead.pitch)[0];
 const side=V.dot(V.sub(e.pos,lead.pos),right)<0?-1:1;
 const target=dest===lead.pos?V.add(dest,V.mul(right,side*57)):dest;
 flyCombatPass(e,target,dt,side>0?1:0);
}
function withdrawFareRaider(e,lead,dt){
 const site=p.mission.fareRoute;
 if(!site.exit){
  const away=V.unit(V.sub(e.pos,lead.pos));
  site.exit=V.add(e.pos,V.mul(away,4400));
  notify('Raider breaking away · Stay with the freighter');
 }
 steerPatrol(e,site.exit,Math.min(292,91+42*(lead.progress-fareBreakaway)),dt);
}
// Fixed in world space. Position and tangent use the same elapsed crossing
// time so braking, abandoning formation and resuming cannot drift the lane.
function fareOffset(seconds){
 const a=Math.PI*2*seconds/fareDuration;
 return [90*Math.sin(a),33*(1-Math.cos(a)),155+34*seconds];
}
function fareSite(m,st){
 if(m.fareRoute)return m.fareRoute;
 let site,best=-Infinity;
 for(let i=0;i<24;i++){
  const yaw=flight.yaw+2.4*i,pitch=clamp(flight.pitch+(i===0?0:i%2?.32:-.32),-.84,.84);
  const basis=V.basis(yaw,pitch),offset=[248,18,2210];
  // A pre-upgrade save already at the scan has no stored departure.
  const origin=st.kind==='escort'?flight.pos.slice():mountToWorld([-248,-18,-1800],flight.pos,basis,1);
  const at=local=>mountToWorld(local,origin,basis,1),recorder=at(offset);
  const samples=[...Array.from({length:13},(_,j)=>at(fareOffset(j*4))),at([124,9,1999]),recorder];
  let gap=Infinity;
  for(const q of [...world,...hazardZones.filter(z=>z.star)]){
   if(q.dead||q.mission)continue;
   for(const pos of samples)gap=Math.min(gap,dist(q.pos,pos)-(q.avoidRadius||q.r||0));
  }
  if(gap>best){best=gap;site={origin,yaw,pitch,recorder,age:st.kind==='dock'?2:0}}
  if(gap>194)break;
 }
 return m.fareRoute=site;
}
function positionReliefFreighter(m,e,seconds){
 const site=m.fareRoute,basis=V.basis(site.yaw,site.pitch);
 const pos=mountToWorld(fareOffset(seconds),site.origin,basis,1);
 const axis=V.unit(V.sub(mountToWorld(fareOffset(seconds+.01),site.origin,basis,1),pos));
 Object.assign(e,{reliefFreighter:true,r:18,scale:1,pos,axis,yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1])});
}
function deployFareRoute(m,st){
 const site=fareSite(m,st);
 const beacon=add('beacon',Story[4].steps[1].targetName,site.recorder.slice(),{
  routeRecorder:true,mission:true,r:12,yaw:site.yaw+.24,pitch:site.pitch,recorded:st.kind==='dock'
 });
 if(st.kind==='escort'){
  if(!m.escortState?.progress)delete site.exit;
  return;
 }
 const tender=add('traffic',Story[4].steps[0].targetName,site.origin.slice(),{
  mission:true,model:7,owner:'Independent',fareBerthed:true,health:site.hull??150,maxHealth:150
 });
 positionReliefFreighter(m,tender,fareDuration);
 if(st.kind==='scan')return beacon;
}
function advanceReliefFreighter(e,range,dt){
 if(range>=500){e.vel=[0,0,0];return false}
 const previous=e.pos;
 e.progress=Math.min(fareDuration,e.progress+dt);
 positionReliefFreighter(p.mission,e,e.progress);
 e.vel=dt>0?V.mul(V.sub(e.pos,previous),1/dt):[0,0,0];
 rememberEscort(e);
 if(e.progress<fareDuration)return false;
 p.mission.fareRoute.hull=e.health;
 progressStage();
 return true;
}
function readRouteRecorder(e){
 if(!e?.routeRecorder||!fareLeg(p.mission))return false;
 if(step()?.kind==='escort'){notify('Stay with the relief freighter · N then F4');return true}
 if(e.recorded){notify('Route saved · N then F3 to deliver it');return true}
 if(!inInteractionRange(e,flight.pos)){notify('Approach the route recorder · N then E');return true}
 sound('routeKnocks');
 log('Two knocks · Block 14 relief passage copied. Deliver the route to Greyhaven.');
 progressStage();
 return true;
}

function fareCamera(c,t){
 const cue=c.frames[c.index],end=c.chapter.outro.indexOf(cue);
 // A carried docking order must not reveal the night register.
 const shot=cue.inProgress?2:end<0?c.chapter.scenes.indexOf(cue):3+end;
 const f=1-Math.exp(-.24*t);
 const [eye,at,angle]=[
  [[-49.35+1.3*f,12.8+.27*f,-42.3],[-1.615,9.65,-5.95],.589],
  [[-24+.38*f,10.6,-24.5],[-19.2,6.65,-30],.67],
  [[-9+1.67*f,1.2,-22],[-6,.26,0],.771],
  [[-6.7+.39*f,13.3,-9.46],[-3,.27,-.41],.445],
  [[5.42-.32*f,13.13,-6.9],[3.03,.49,.39],.492],
  [[-.37+.31*f,17.31,-7.99],[0,.32,-.76],.505]
 ][shot];
 let fov=angle;
 if(typeof innerHeight==='number'&&innerHeight<530){
  at[shot>=3?2:1]-=dist(eye,at)*(shot>=3?.041:.049);fov*=shot===5?1.14:1.09;
 }
 if(typeof innerWidth==='number'&&typeof innerHeight==='number'&&innerWidth/innerHeight<1.5)
  fov=2*Math.atan(Math.tan(fov/2)*1.5*innerHeight/innerWidth);
 const camera=lookAt(eye,at,fov);
 camera.fare={shot,t};camera.closeupDetail=true;
 if(shot<2){camera.surfacePan=.44+f*.04;camera.surfaceZoom=.91}
 return camera;
}
let fareCloudLayer;
function fareClouds(){
 if(fareCloudLayer)return fareCloudLayer;
 const canvas=document.createElement('canvas');
 canvas.width=1800;canvas.height=1000;
 const g=canvas.getContext('2d'),sky=g.createLinearGradient(0,0,0,710);
 sky.addColorStop(0,'#294366');sky.addColorStop(.5,'#7591b4');sky.addColorStop(1,'#cad1dc');
 g.fillStyle=sky;g.fillRect(0,0,1800,1000);
 const rand=seeded('Half Fare / Friday');
 for(let i=0;i<7600;i++){
  const x=rand()*1900-50,y=rand()*640,r=5+rand()**4*152;
  const cloud=g.createRadialGradient(0,0,0,0,0,r);
  cloud.addColorStop(0,rand()<.46?'#c8d3e019':'#1728431a');cloud.addColorStop(1,'#8194ac00');
  g.setTransform(1,-.07,0,.21,x,y);g.fillStyle=cloud;g.fillRect(-r,-r,r*2,r*2);
 }
 return fareCloudLayer=canvas;
}
function renderFare(r,camera){
 const {shot,t}=camera.fare,desk=shot>=3,street=shot<2;
 const key=V.unit(desk?[-.64,.7,-.32]:street?[-.56,.75,-.34]:[-.73,.54,-.51]);
 const light={weight:1,ambient:desk?[.14,.118,.107]:street?[.16,.218,.31]:[.08,.09,.121],rays:[
  {axis:key,rgb:desk?[1.46,1.06,.73]:street?[.62,.78,1.12]:[1.6,.98,.52]},
  {axis:V.unit([.57,.22,-.81]),rgb:street?[.43,.31,.26]:[.24,.29,.43]}
 ]};
 if(!r.gl){
  light.ambient=light.ambient.map(Math.sqrt);
  for(const ray of light.rays)ray.rgb=ray.rgb.map(v=>Math.sqrt(v)*.77);
 }
 r.fog=null;r.spaceDust=null;r.projectorContacts=null;r.projectorContact=null;r.canvasBody=null;r.riftDetail=null;
 const loc=(x,y,z)=>mountToWorld([x,y,z],camera.eye,camera.basis,1);
 const sun=shot===2?{pos:loc(-940,455,2870),lightPos:V.mul(key,4600),radius:45,color:'#ffb669',haze:.65}:null;
 r.begin(camera,street?'paper/greyhaven-sky':'art/sky-liberty.webp','#9abacf',prefs.quality,null,sun,street?1:.32,{sample:pos=>shot===2&&V.len(pos)>1800?{
  weight:1,ambient:[.062,.09,.13],rays:[{axis:V.unit(loc(-810,320,-358)),rgb:[.36,.51,.59]}]
 }:light});
 if(desk){drawNightShift(r,t,shot-3);r.finish(true);return}
 if(street){
  drawGreyhavenBlock(r,t,shot);
  if(shot===0)drawInfirmaryLaunch(r,loc(82-t*5.5,39,224),V.basis(-1.04,.019,-.045),t);
  const rand=seeded('Block 14 / snow');
  for(let i=0;i<640;i++){
   const z=(4+rand()**2*31)*(shot===1?.53:1);
   const y=.36-((rand()+1.4*t/z)%.72),x=(rand()-.5)*1.24+.32*y;
   r.glow(loc(x*z,y*z,z),'#58758c',(.009+rand()*.016)*(shot===1?.52:1));
  }
 }else{
  r.mesh('large-planet',()=>sphereMesh(144,96),loc(325,-2240,2410),2770,V.basis(2.64+.0009*t,.29),1,'#c1c8dc','art/planet-greyhaven.webp');
  r.glow(sun.pos,'#ffad57',366);
  drawFareRecorder(r,[0,0,0],V.basis(),t,-1);
  const debris=seeded('Relief passage / coal');
  for(let i=0;i<42;i++){
   const z=88+debris()*147;
   const pos=loc((debris()-.57)*z*1.33,(debris()-.51)*z*.8,z);
   const id=i%6;
   r.mesh('r'+id,()=>asteroidTemplate({model:id}),pos,.41+3.7*debris()**3,V.basis(i+t*.013,i*.34),3,'#535866');
  }
  drawReliefFreighter(r,loc(-11.8-.58*t,-1.77,53-.99*t),V.basis(-2.49,.022,-.018),t,true);
 }
 r.finish();
}
