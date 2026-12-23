'use strict';

// The combat fuse starts on the second generator loss. The director's clock
// starts only after Kade's completed transmission. Its age is part of the save.
const sphereFilmDuration=86.5;
let sphereFilmAudioOwner=null,sphereFilmLastAudio=0;
function activeSphereFilm(){
 const s=p?.mission?.expeditionState;
 return s?.phase==='portalFilm'&&s.innerFlight&&innerSphereActive()?s:null;
}
function beginSphereFilm(s){
 releaseInputs();radio=null;AudioDeck.stopVoice();
 Object.assign(flight,{auto:null,sequence:null,cruise:false,charge:0,throttle:0,vel:[0,0,0],speed:0});
 s.manualCamera=false;s.innerFlight.directorVersion=1;
 beginCityTransfer(s,37.631);
 expeditionPhase('portalFilm',true);
}
function silenceSphereFilm(pause=false){
 if(!sphereFilmAudioOwner)return;
 stopSphereFilmSound(pause);if(!pause)sphereFilmAudioOwner=null;
}
function playSphereFilmSound(s){
 const resume=s!==sphereFilmAudioOwner;
 updateSphereFilmSound(s.age,resume?s.age:sphereFilmLastAudio,resume);
 sphereFilmAudioOwner=s;sphereFilmLastAudio=s.age;
}
function deliverSphereFilmCell(){
 p.folioMounted=false;p.cellCustody='Hypergate';
}
function finishSphereFilm(s){
 if(s!==activeSphereFilm())return;
 s.age=sphereFilmDuration;deliverSphereFilmCell();
 // A legacy save can contain more surviving raids than the staged fly-through.
 // Clear even the last overflow track on an explicit skip or the final frame.
 for(const track of s.innerFlight.transferShips||[])track.start=Math.min(track.start,s.age-8);
 advanceCityTransfer(s);silenceSphereFilm();releaseInputs();
 finishExpeditionLeg();save();
}
function advanceSphereFilm(s,dt){
 const previous=s.age-dt;
 if(s.age>=sphereFilmDuration){finishSphereFilm(s);return}
 advanceCityTransfer(s);
 const impact=previous<30.716&&s.age>=30.716;
 if(impact)deliverSphereFilmCell();
 if(impact||Math.floor(s.age/5)!==Math.floor(previous/5))save();
}
function sphereFilmVisible(camera,pos,radius){
 const depth=V.dot(V.sub(pos,camera.eye),camera.basis[2]);
 return depth+radius>=camera.near&&depth-radius<=camera.far;
}
function drawSphereFilmCity(r,s){
 const t=s.age;
 const crystals=expeditionShips().filter(e=>e.innerCrystal!=null).sort((a,b)=>a.innerCrystal-b.innerCrystal);
 const fizzle=[2.349,2.875,3.171],off=[2.842,3.312,3.655],on=[32.375,33.402,33.777],burn=[9.093,8.562,8.593];
 for(const [slot,crystal] of crystals.entries()){
  const a=V.add(innerCity,cityBeamSockets[crystal.innerCrystal]),b=V.add(crystal.pos,cityGeneratorLamp);
  const end=off[slot],restart=on[slot];
  let strength=0;
  if(t<end)strength=clamp((end-t)/(end-fizzle[slot]),0,1);
  else if(t>=restart&&t<restart+burn[slot])strength=Math.min(1,(t-restart)*6,(restart+burn[slot]-t)*3);
  const spark=t-fizzle[slot];
  if(spark>=0&&spark<3){
   const distance=(1-spark/3)*(.08+.06*Math.sin(spark*24+slot));
   cityEffectBeam(r,a,V.mix(a,b,distance),'#cf9fff',3.5*(1-spark/3));
   r.glow(a,'#dcc4f8',85*(1-spark/3));
  }
  const reactorTime=t-33.75,reactorDuration=[3.003,3.470,7.125][slot];
  if(reactorTime>=0&&reactorTime<reactorDuration){
   const power=Math.sin(Math.PI*reactorTime/reactorDuration);
   r.glow(b,'#e2b0ff',240*power);r.glow(b,'#fbf2ff',55*power);
  }
  if(strength>0){
   cityEffectBeam(r,a,V.mix(a,b,strength),'#af74ec',8*strength);
   r.glow(a,'#d5a2ff',55*strength);r.glow(b,'#c692ff',70*strength);
  }
 }
 if(t<4.010){
  const centre=V.add(innerCity,[0,500,0]);
  const envelope=t<2.858?.45:t<3.358?.23:.3*(4.010-t)/.652;
  r.field({pos:centre,basis:lookAt(centre,r.cam.eye).basis,radius:4650,kind:'folioCorona',phase:t*2,charge:envelope});
 }
 if(t<2.655){
  const edges=[0,1,1.562,1.906,2.343,2.655];
  const i=edges.findIndex(edge=>edge>t);
  const pulse=1-.7*(t-edges[i-1])/(edges[i]-edges[i-1]);
  cityEffectBeam(r,cityCreationEmitter,cityWormhole,'#bc80e8',15*pulse);
  r.glow(cityCreationEmitter,'#f0a5ff',230*pulse);
 }
 for(const start of [32.061,32.904,34.125,35.312]){
  const elapsed=t-start;if(elapsed<0||elapsed>=15)continue;
  const centre=[-17686.08,-570.5828,17788.56];
  const tail=1-elapsed/15;
  r.glow(centre,'#e6c9ff',tail*(260+740*Math.exp(-elapsed*2.2)));
  for(let i=0;i<10;i++){
   const angle=i*2.39996+start,spread=elapsed*(20+5*i);
   const piece=V.add(centre,[Math.cos(angle)*spread,elapsed*(72+34*Math.sin(angle))-.92*elapsed*elapsed,Math.sin(angle)*spread]);
   r.glow(piece,i%3?'#ac87ca':'#dcf3cb',22*tail);
  }
 }
 drawCityLiftedDebris(r,t-31.437);
 drawCityAperture(r,t-34.597,.562,3.034);
 if(t>=35.159){
  const opened=smoothStep(clamp((t-35.159)/2.472,0,1));
  r.field({pos:cityWormhole,basis:lookAt(cityWormhole,r.cam.eye).basis,radius:600+3550*opened,kind:'cityDischarge',phase:t-35.159,charge:opened});
 }
}
function sphereCoronaCharge(t){
 return clamp((t-5.5)/4,0,1)*clamp((38.125-t)/3,0,1);
}
function drawSphereFilmArtifact(r,t,pose,scale){
 if(t<5.5||t>=38.125)return;
 const {pos,basis}=pose;
 const intensity=sphereCoronaCharge(t);
 const hull=contactTree(shipMesh(ship().model)),extent=hull.hi.map((v,i)=>Math.max(Math.abs(v),Math.abs(hull.lo[i]))*scale+.32);
 const radius=Math.max(...extent)*1.23;
 r.field({pos,basis:lookAt(pos,r.cam.eye).basis,radius,kind:'folioCorona',phase:t-5.5,charge:intensity});
 // Wisps travel across the hull as the drawn field swells around it.
 for(let i=0;i<11;i++){
  const a=i*2.39996+t*.37,b=.72*Math.sin(i*1.41+t*.48);
  const offset=[Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)];
  const point=mountToWorld(offset,pos,basis,radius*.85);
  r.glow(point,'#9066cf',intensity*radius*(.115+.056*Math.sin(i+t*.84)));
 }
 if(t>=29.093&&t<36.153){
  const muzzle=mountToWorld([0,0,extent[2]],pos,basis,1);
  const end=V.mix(muzzle,cityCreationEmitter,clamp((t-29.093)/1.623,0,1));
  const fade=clamp((36.153-t)/.85,0,1);
  cityEffectBeam(r,muzzle,end,'#b67cf1',5.1*fade);
  cityEffectBeam(r,muzzle,end,'#f7e7ff',1.55*fade);
  r.glow(muzzle,'#f6d1ff',4.4*fade);
  if(t>=30.716)r.glow(end,'#ffe5ff',420*fade);
 }
}
function renderSphereFilm(s){
 const r=renderer,aspect=(r.canvas.clientWidth||r.canvas.width)/(r.canvas.clientHeight||r.canvas.height);
 const camera=sphereFilmCamera(s.age,aspect);camera.closeupDetail=true;
 camera.choirTime=s.age;
 camera.cellLight={pos:sphereFilmShipPose('rook',s.age).pos,charge:sphereCoronaCharge(s.age)};
 r.fog=null;r.spaceDust=null;r.projectorContacts=null;r.projectorContact=null;r.canvasBody=null;r.riftDetail=null;
 r.begin(camera,'art/sky-dyson.webp',sys().color||'#375e46',prefs.quality,null,innerSun);
 for(const e of world){
  if(e.dead||!e.spherePart)continue;
  if(e.cityGun!=null&&!expeditionShip('crystal'+Math.floor(e.cityGun/3)))continue;
  if(e.spherePart!=='sphereCity'&&e.innerCrystal==null&&e.cityGun==null)continue;
  if(sphereFilmVisible(camera,e.pos,e.r))drawSpherePart(e,r,s.age);
 }
 drawSphereFilmCity(r,s);drawSphereFilmAllies(r,s,camera);drawSphereFilmTraffic(r,s.age,s);
 r.finish();
 // The first native camera carries a two-second fade from black.
 const [w,h]=resizeOverlay();
 if(s.age<2){pen.save();pen.fillStyle='rgba(0,0,0,'+(1-smoothStep(s.age/2))+')';pen.fillRect(0,0,w,h);pen.restore()}
}
