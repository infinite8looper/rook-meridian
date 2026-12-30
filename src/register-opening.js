'use strict';
// Set against the ship planned for each chapter. Plain regional hulls made the
// two and three ships of the early chapters outlast the five of the finale.
const registerWingArmor=[1,.85,1,.75,1,1,2.3,1,2.4,1.9,2,1.9,2.4];
function armorRegisterWing(e){
 const m=p.mission;
 if(p.slot!=='register'||m?.source!=='story'||step()?.kind!=='kill')return;
 const gain=registerWingArmor[m.index]||1;
 e.maxHealth=e.health=Math.round(e.health*gain);e.shield=Math.round(e.shield*gain);
}
// A recording and an interception belong to the approach they happened
// on. Reconstructing the traffic around a saved pilot must not reset them.
function claimsFight(m){
 return p?.slot==='register'&&m?.source==='story'&&(m.index===0||m.index===1||auctionLeg(m)||carbonLeg(m))&&m.system===p.system&&step()?.kind==='kill';
}
function rememberClaimsFight(){
 const m=p?.mission;
 if(!claimsFight(m))return;
 const survivors=world.filter(e=>e.claimsInterceptor&&!e.dead);
 if(carbonLeg(m)&&survivors.length){
  m.arraySite.objective=obj()?.arraySlot;
  m.arraySite.focus=target()?.arraySlot;
  m.claimsWing=survivors.map(e=>({...combatShipSnapshot(e),arraySlot:e.arraySlot,maxShield:e.maxShield}));
  return;
 }
 if(auctionLeg(m)&&survivors.length){
  m.exchange.objective=obj()?.cutterSlot;
  m.exchange.focus=target()?.cutterSlot;
 }
 if(survivors.length)m.claimsWing=survivors.map(e=>e.cutterSlot==null?combatShipSnapshot(e):{...combatShipSnapshot(e),cutterSlot:e.cutterSlot,maxShield:e.maxShield});
}
function restoreClaimsFighter(e,i,m){
 e.claimsInterceptor=true;
 const saved=m.claimsWing?.[i];
 if(saved)Object.assign(e,saved);
}

// Keep the two recordings in the same frame of reference. Vale's captain
// recognises the trace before the camera pulls out to reveal the flotilla.
function openingRegisterCamera(c,t){
 const end=c.chapter.outro.includes(c.frames[c.index]);
 const shot=(c.number===1?
  (end?['silence','echo','procession']:['approach','pilot','recorder']):
  (end?['claims','signature','cartridge']:['shift','wing','engines','bridge']))[c.index];
 if(!shot)return null;
 const f=1-Math.exp(-.23*t);
 let eye,at,angle,desk=false;
 switch(shot){
  case 'approach':
   eye=[2.4+f*1.3,1.8,-22+2*f];at=[5.8,-.29,0];angle=.79;break;
  case 'pilot':
   eye=[10-2.4*f,3.4,13+2*f];at=[0,-1.16,0];angle=.7;break;
  case 'recorder':
   eye=[2.96-f,-.63,-12.35+.58*f];at=[2.9,-1.48,0];angle=.89;break;
  case 'silence':
   eye=[-1.35+f*.61,-1.08,-6.95+.47*f];at=[0,-3.21,-1.79];angle=.59;break;
  case 'echo':
   eye=[31+2.21*f,6.7,28-4*f];at=[0,-.94,0];angle=.56;break;
  case 'procession':
   eye=[35+6*f,10+3*f,48+8*f];at=[13,-1.5,-4];angle=.66;break;
  case 'shift':
   eye=[31+4*f,7.3,26-5*f];at=[0,-1,0];angle=.57;break;
  case 'wing':
   eye=[41-3*f,10,42+3*f];at=[10,-3,-1];angle=.62;break;
  case 'engines':
   eye=[15+5*f,6,-33+4*f];at=[0,-2,-8];angle=.74;break;
  case 'bridge':
   eye=[15-2*f,5.4,17+f];at=[0,3.4,6.6];angle=.55;break;
  case 'claims':
   desk=true;eye=[-2.4+.7*f,8.2,-9+.7*f];at=[.36,.91,.02];angle=.568;break;
  case 'signature':
   desk=true;eye=[-.75+.4*f,6.81,-4.58+.36*f];at=[0,1.17,.19];angle=.53;break;
  case 'cartridge':
   desk=true;eye=[6.07-.36*f,3.97,-4.32-.5*f];at=[4.2,.29,.18];angle=.64;break;
 }
 if(typeof innerHeight==='number'&&innerHeight<530){
  at[1]-=dist(eye,at)*.059;angle*=1.09;
 }
 // Expand the short axis on square screens so the props remain readable.
 if(typeof innerWidth==='number'&&typeof innerHeight==='number'&&innerWidth/innerHeight<1.5)
  angle=2*Math.atan(Math.tan(angle/2)*1.5*innerHeight/innerWidth);
 const camera=lookAt(eye,at,angle);
 camera.openingRegister={shot,t,desk,redMesa:c.number===2};
 camera.closeupDetail=true;
 return camera;
}

function drawOpeningFlotilla(r,camera,t){
 // Twenty-seven engines behind Vale. Keep every hull on its own track.
 // Range detail is shared with the final crossing.
 for(let i=1;i<28;i++){
  const berth=registerBerths[i],u=(i-1)%2,k=Math.floor((i-1)/2);
  const pos=[(u-.5)*45+6*k,1+u*2-.55*k,-54-47*k-u*11];
  drawRegisterHauler(r,berth,pos,V.basis(-.12),5.2,t,dist(camera.eye,pos));
 }
}

function renderOpeningRegister(r,camera){
 const {shot,t,desk,redMesa}=camera.openingRegister;
 const clock=['approach','recorder','silence'].includes(shot);
 const key=desk?[-.7,.45,-.83]:clock?[.86,.54,-.51]:[.42,.73,.65];
 const light={weight:1,ambient:desk?[.091,.096,.109]:[.053,.073,.11],rays:[
  {axis:V.unit(key),rgb:desk?[1.48,1.03,.64]:[1.38,1.02,.69]},
  {axis:V.unit(clock?[-.6,-.22,-.8]:[-.43,.25,-.9]),rgb:[.12,.235,.43]}
 ]};
 if(!r.gl){
  light.ambient=light.ambient.map(Math.sqrt);
  for(const ray of light.rays)ray.rgb=ray.rgb.map(v=>Math.sqrt(v)*.77);
 }
 r.fog=null;r.spaceDust=null;r.projectorContacts=null;r.projectorContact=null;r.canvasBody=null;r.riftDetail=null;
 const loc=(x,y,z)=>mountToWorld([x,y,z],camera.eye,camera.basis,1);
 const sun={pos:loc(1940,1010,2890),lightPos:V.mul(V.unit(key),4000),radius:29,color:'#ffe2ad'};
 const tint=redMesa?'#eabf95':'#9acfff';
 const planetLight={weight:1,ambient:[.096,.132,.187],rays:[
  {axis:V.unit(mountToWorld([.09,1,-.3],[0,0,0],camera.basis,1)),rgb:redMesa?[.68,.53,.35]:[.48,.57,.71]}
 ]};
 r.begin(camera,'art/sky-liberty.webp',tint,prefs.quality,null,desk?null:sun,.22,{
  sample:pos=>V.len(pos)>1500?planetLight:light
 });
 if(desk){drawClaimsDesk(r,t,shot!=='claims');r.finish(true);return}
 const globe=planetSurfacePath(redMesa?{name:'Denver',texture:'gas'}:{name:'Manhattan',texture:'terran'},redMesa?'Colorado':'New York');
 const planet=clock?[1240,-2200,1770]:[0,-2530,2000];
 r.mesh('large-planet',()=>sphereMesh(144,96),loc(...planet),2200,V.basis(4.15+.0008*t,.21),1,tint,globe);
 const pilot=pos=>drawShip(ship().model,pos,pilotHullScale,V.basis(shot==='wing'?0:-.23,.045,-.08),ship().livery||null,.58,r,false,false,t,null,pilotHullFinish());
 if(clock){
  drawApproachClock(r,[0,0,0],V.basis(),t,shot==='silence');
  if(shot!=='silence'){
   r.mesh('s0',()=>Models.station(0),[90,7,178],10,V.basis(.65));
   drawValeTug(r,[68-2*Math.sin(t*.1),-6.2,85-3*Math.sin(t*.12)],V.basis(-2.25),t);
  }
 }else if(shot==='pilot'){
  pilot([0,.1*Math.sin(t*.7),0]);
  drawApproachClock(r,[-26,1,-12],V.basis(2.3),t,false);
 }else{
  drawValeTug(r,[0,0,0],V.basis(),t);
  if(shot==='echo'||shot==='procession')drawOpeningFlotilla(r,camera,t);
  if(shot==='wing')pilot([24,-2,-4+.52*Math.sin(t*.45)]);
 }
 r.finish();
}
