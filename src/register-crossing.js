'use strict';
// The same signal is visible from the approach, through the scan, and
// while departing. Rebuilding the flight must not move it with the pilot.
function crossingMarkerLeg(m){
 return p?.slot==='register'&&m?.source==='story'&&(m.index===0||m.index===11||m.index===12);
}
function placeCrossingMarker(m,st){
 const approach=m.index===0,clock=m.index===12;
 if(approach&&st.kind==='dock')delete m.claimsWing;
 if(st.kind!=='scan'&&!m.crossingMarker)return;
 if(!m.crossingMarker){
  // Face the arriving ship. Only pick this site once, even after a
  // partial approach, an interruption by a passing patrol or a reload.
  // The lane relay is straight ahead of a new pilot. Keep the clock
  // clear of its silhouette without moving it out of the windshield.
  const pitch=flight.pitch+(approach?.078:0);
  let pos,yaw;
  for(let i=0;i<12;i++){
   yaw=flight.yaw+i*2.4+(approach?.208:0);
   pos=mountToWorld(approach?[0,0,410]:[10,6,410],flight.pos,V.basis(yaw,pitch),1);
   if(!world.some(e=>!e.dead&&dist(pos,e.pos)<(e.r||0)+65)&&
      !hazardZones.some(z=>z.star&&dist(z.pos,pos)<z.r+65))break;
  }
  m.crossingMarker={pos,yaw,pitch};
 }
 const {pos,yaw,pitch}=m.crossingMarker;
 const name=Story[m.index].steps.find(s=>s.kind==='scan').targetName;
 const marker=add('beacon',name,pos.slice(),{mission:true,yaw,pitch,scale:approach?3:1,r:approach?16:clock?7:4.4,
  crossingMarker:approach?'approach':clock?'clock':'assembly',certified:st.kind!=='scan'});
 if(!marker.certified)return marker;
}
function crossingMarkerMesh(e){
 if(e.crossingMarker==='approach')return Landmarks.harbourClock('recorder');
 return e.crossingMarker==='clock'?Landmarks.harbourClock('body'):Landmarks.assemblyBeacon('body');
}
function readCrossingMarker(e){
 if(e.certified){
  notify(e.crossingMarker==='approach'?'Clock copied · One minute missing':e.crossingMarker==='clock'?'Arrival certified · 28 ships':'Launch identified · Beacon logged');
  return;
 }
 if(e.id!==objectiveId||!crossingMarkerLeg(p.mission)||step()?.kind!=='scan')return;
 sound(e.crossingMarker==='approach'?'missingMinute':e.crossingMarker==='clock'?'arrivalStamp':'infirmaryPlate');
 progressStage();
}

// A broadcast can reach the pilot several systems before the location
// shown. These sets use the named worlds and the player's fitted hull.
function crossingCamera(c,t){
 if(c.chapter!==Story[c.number-1]||![12,13].includes(c.number))return null;
 const closing=c.chapter.outro.includes(c.frames[c.index]);
 const subject=(c.number===12?
  (closing?[null,null,'wing']:['claims','receiver','assembly','lead']):
  (closing?['certified','entry','books','home']:[null,null,'clock']))[c.index];
 if(!subject)return null;
 const travel=1-Math.exp(-t*.17),short=typeof innerHeight==='number'&&innerHeight<530;
 let eye,at,fov;
 switch(subject){
  case 'claims':
   // Revisit the specific guarantee, now through Yarrow's eyes.
   eye=[1.29-.55*travel,-1.25,-3.77-.41*travel];at=[1.72,-.06,0];fov=.78;
   break;
  case 'receiver':
   eye=[-11+3*travel,3.7,12];at=[0,-.58,0];fov=.74;
   break;
  case 'assembly':
   eye=[-.46+.62*travel,-.4,-8.27+.72*travel];at=[0,-.69,0];fov=.81;
   break;
  case 'lead':
   eye=[20.5+2.1*travel,4.45,10.4-1.8*travel];at=[14,-3.4,34];fov=.74;
   break;
  case 'clock':
   eye=[-.57+.6*travel,-1.41,-15.45+.92*travel];at=[-.24,-1.52,0];fov=.82;
   break;
  case 'certified':
   eye=[-4.67+.84*travel,-2.11,-13.41+.61*travel];at=[-1.82,-1.99,0];fov=.79;
   break;
  case 'entry':
   eye=[2.32+.44*travel,5.82+.73*travel,-4.8];at=[2.66,.42,-2.81];fov=.64;
   break;
  case 'books':
   eye=[.21-.38*travel,15.36+.94*travel,-4.73];at=[.06,.4,-.99];fov=.649;
   break;
  case 'wing':
   eye=[-16+2*travel,4.6,-24];at=[-1,-1,1.3];fov=.74;
   break;
  case 'home':
   eye=[-9-3*travel,3.9,-16-4*travel];at=[-.45,-.56,3];fov=.76;
   break;
 }
 if(short){
  const book=subject==='books'||subject==='entry';
  at[book?2:1]-=dist(eye,at)*(book?.047:.058);
  fov*=book?1.16:1.08;
 }
 const camera=lookAt(eye,at,fov);
 camera.closeupDetail=true;
 if(subject==='claims')camera.ward={age:t,registry:true,files:true,end:true};
 else if(subject==='receiver')camera.feed={subject:'receiver',closing:false,age:t};
 else camera.crossing={subject,t};
 return camera;
}

function drawAssemblySet(r,age){
 // Signal source on a small crag. The columns approach along the same
 // axis at separate lateral offsets with one berth ahead of the rest.
 const buoy=[-2.57,-.52,0];
 drawAssemblyBeacon(r,buoy,V.basis(-.04,0,.04),age,false);
 const basis=V.basis(-2.11,.013,.025);
 for(const berth of registerBerths){
  const z=34+34*berth.row+(berth.id?41:0),x=14+.42*(z-34)+24*(berth.id%2);
  const pos=[x-age*.22,-2.4+Math.sin(berth.phase+age*.13)*.27+.092*(z-34),z-age*.35];
  r.canvasBody=r.gl?null:berth;
  drawRegisterHauler(r,berth,pos,basis,5.2,age,dist(r.cam.eye,pos));
 }
 r.canvasBody=null;
 const rocks=[[-5,1.5,6,.67],[-7,-2,9,.5],[-9,-4.9,11,2.4],
  [-5.2,-7.4,4,2.2],[8,-4.9,5,1.21],[5.5,-6,8,1.17],[17,6,21,1.16],
  [-6,2,17,.46],[-11,5,23,.97],[-.88,-3.54,1,.77]];
 rocks.forEach(([x,y,z,size],i)=>{
  r.mesh('r'+i,()=>Models.rock(i+11),[x,y,z],size,V.basis(i+age*.002,.07*i),3);
 });
}
function renderCrossing(r,camera){
 const {subject,t}=camera.crossing;
 const hidden=subject==='assembly'||subject==='lead';
 const desk=subject==='books'||subject==='entry';
 const dial=subject==='clock'||subject==='certified';
 const key=desk?[-.9,.76,.68]:hidden?[-.8,.5,-.34]:[.8,.56,-.31];
 const lights={weight:1,ambient:desk?[.135,.128,.12]:[.073,.101,.15],rays:[
  {axis:V.unit(key),rgb:desk?[1.45,1.03,.71]:[1.62,1.02,.59]},
  {axis:V.unit(desk?[.85,.7,.31]:hidden?[.24,.3,-.95]:[-.83,.32,-.6]),rgb:[.18,.29,.47]}
 ]};
 if(!r.gl){
  lights.ambient=lights.ambient.map(Math.sqrt);
  for(const ray of lights.rays)ray.rgb=ray.rgb.map(v=>Math.sqrt(v)*.77);
 }
 r.fog=null;r.spaceDust=null;r.projectorContacts=null;r.projectorContact=null;r.canvasBody=null;r.riftDetail=null;
 const sky=hidden?'omicron':'frostline',tint=hidden?'#dfb780':'#93aacc';
 const sun={pos:[hidden?-1770:1890,1090,2910],radius:37,color:'#ffe1ad'};
 r.begin(camera,'art/sky-'+sky+'.webp',tint,prefs.quality,null,desk?null:sun,.69,{sample:()=>lights});
 if(desk){
  drawArrivalRegister(r,t);r.finish(true);return;
 }
 const globe=hidden?planetSurfacePath({name:'Crete',texture:'volcanic'},'Omicron Gamma'):
  planetSurfacePath({name:'Alaska I',texture:'desert'},'Alaska');
 const loc=(x,y,z)=>mountToWorld([x,y,z],camera.eye,camera.basis,1);
 const planet=hidden?[1290,-1960,1730]:[1690,-2240,2080];
 r.mesh('sphere',r.sphere,loc(...planet),hidden?2190:2200,V.basis(4.3+.001*t),1,tint,globe);
 if(hidden)drawAssemblySet(r,t);
 else if(dial){
  drawHarbourClock(r,[-3.65,-.17,0],V.basis(-.17,.02,-.037),t,subject==='certified');
  r.mesh('s0',()=>Models.station(0),[206,69,396],21,V.basis(.44));
  for(const [i,pos] of [[0,[26,-6,36]],[1,[56,1,79]]]){
   const point=V.add(pos,[-.34*t,0,-.55*t]);
   drawRegisterHauler(r,registerBerths[i],point,V.basis(-1.94),5.2,t,dist(camera.eye,point));
  }
 }else{
  const home=subject==='home',v=1-Math.exp(-.21*t);
  if(home)r.mesh('s0',()=>Models.station(0),loc(93,27,301),21,V.basis(-.54));
  const lead=home?[24,-3,69]:[8,1,4],axes=V.basis(home?.85:-2.79,.015);
  drawRegisterHauler(r,registerBerths[0],lead,axes,5.2,t,dist(camera.eye,lead));
  drawShip(ship().model,home?[-4+v*2,0,1+v*4]:[-9-.78*v,-1.43,-4.25-v],
   pilotHullScale,axes,ship().livery||null,.63,r,false,false,t,null,pilotHullFinish());
 }
 r.finish();
}
