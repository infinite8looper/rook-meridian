'use strict';

const wickLines=['photo','shipper','theft','why','map','window','reason','still','siren','run'];
const wickActions={photo:['Put the field print on the light table','print'],map:['Join Senet at the observation window','window'],still:['Listen to the perimeter receiver','receive'],run:['Carry the print back to the deck','deck']};

function beginWickVisit(){
 const m=p.mission;
 if(m.wickVisit)return true;
 if(!m.escapeCollar||m.quillLine>0)return false;
 m.wickVisit={age:0,lineTime:0};m.quillLine=0;
 for(const name of ['wick-darkroom','wick-observation-gallery'])Art.cache('art/'+name+'.webp');
 return true;
}
function wickGalleryPoint(port,point){
 return mountToWorld(point,port.pos,V.basis(port.yaw,port.pitch,port.roll),48);
}
function wickDeckPose(port){
 const rotation=V.basis(port.yaw,port.pitch,port.roll),hull=shipMesh(ship().model);
 const clearance=Math.max(1.8,.72-contactTree(hull).lo[1]*pilotHullScale);
 const floor=wickGalleryPoint(port,[1.04,-.0325,1.07]);
 return {floor,clearance,pos:V.add(floor,V.mul(rotation[1],clearance)),basis:V.basis(-.18).map(axis=>worldWeaponAxis(axis,rotation))};
}
function wickHullRadius(e){return contactTree(Landmarks.wickSurvey(e.wickPart??null)).radius*48}
function wickHullContact(e,against){
 return against(Landmarks.wickSurvey(e.wickPart??null),e.pos,V.basis(e.yaw,e.pitch,e.roll),48);
}
function drawWickSurvey(e,r,rot,t){
 const part=e.wickPart??null;
 r.mesh('wick-survey-'+(part??'whole'),()=>Landmarks.wickSurvey(part),e.pos,48,rot);
 if(part!==null)return;
 const sealed=p.mission?.wickVisit?.alarm||p.mission?.wickPrint;
 for(const side of [-1,1]){
  const lamp=mountToWorld([1.08+.068*side,.04,.347],e.pos,rot,48);
  r.glow(lamp,sealed?'#ff572b':'#66ffb5',1.25);
 }
 if(!sealed)return;
 const pulse=Math.max(0,Math.cos(t*5))**4;
 if(pulse<.04)return;
 for(const x of [-20,-10]){
  const lamp=[1.09+x/48,-.0325+5.66/48,.92+17/48];
  r.glow(mountToWorld(lamp,e.pos,rot,48),'#ff7149',.33+pulse*.53);
 }
}
function wickVisitors(port,s){
 for(const [role,name,model,slot] of [['senet','Dapple Mare',10,[4.32,.30,.37]],['kade','Nami Kade',6,[6.20,.63,-1.05]]]){
  const pos=wickGalleryPoint(port,slot);
  let hull=world.find(e=>!e.dead&&(e.wickVisitor===role||e.pastExpeditionRole===role));
  if(!hull)hull=add('traffic',name,pos,{model,scale:role==='senet'?4.8:3,r:role==='senet'?15:8,faction:'Bretonia Police'});
  hull.mission=true;hull.wickVisitor=role;hull.docked=false;hull.pos=V.add(pos,[0,0,Math.max(0,11-s.age)*1.3]);
  hull.thrust=Math.max(0,1-s.age/11);hull.yaw=role==='senet'?-1.05:2.40;hull.pitch=0;hull.roll=0;hull.vel=[0,0,0];
 }
}
function renderWickGlass(dt){
 const s=p.mission.wickVisit,port=laneRoutePort('Wick Sound Survey Station');if(!port)return;
 worldClock+=dt;s.age+=dt;wickVisitors(port,s);
 for(const e of world)if(e.kind==='traffic'&&!e.dead&&!e.docked&&!e.mission&&!updateNpcLane(e,dt))updateNpcRoute(e,dt);
 ageNpcCruiseDisruptions(dt);
 if(s.alarm)approachWickWindows(s);
 const bench=p.mission.quillLine<5;
 const eye=wickGalleryPoint(port,bench?[1.08,.26,.316]:[1.359,.26,0]),aim=wickGalleryPoint(port,bench?[1.28,.38,4.2]:[5.62,.36,-.18]);
 renderWorld(lookAt(eye,aim,1.04),true);
}
function showWickScene(){
 const m=p.mission,s=m.wickVisit,key=wickLines[m.quillLine||0],gallery=m.quillLine>=5,actor=quillTalk[key][0];
 mode='station';page='station';lastPortTab='expedition';clearTimeout(notify.timer);$('#toast').classList.remove('show');
 const path=Art.url('art/'+(gallery?'wick-observation-gallery':'wick-darkroom')+'.webp');
 if(backdrop.querySelector('.wick-frame')?.getAttribute?.('src')!==path){
  setBackdrop('wick-room');overlay.style.display='none';
  const plate=document.createElement('img');plate.className='wick-frame'+(gallery?'':' wick-bench');plate.alt='';plate.src=path;backdrop.appendChild(plate);
 }
 const alarm=s.alarm?' wick-alarm':'';
 ui.className='hearth-meeting wick-visit'+alarm;backdrop.className='wick-room'+alarm;
 const action=wickActions[key]||['Continue','next'];
 const instrument=key==='photo'||key==='still'?'<div class="wick-instruments">'+button('◎','expedition:'+action[1],'wick-control wick-'+action[1],action[0])+'</div>':'';
 ui.innerHTML=instrument+'<header class="hearth-top"><div><span class="eyebrow">Wick Sound Survey Station</span><h1>'+(gallery?'Observation gallery':'Survey darkroom')+'</h1></div>'+button('Flight menu','pause','smallBtn')+'</header>'+
  '<section class="hearth-dialogue"><span class="eyebrow">'+esc(actor)+'</span><p>'+esc(quillTalk[key][1])+'</p><div class="actions">'+button(action[0],'expedition:'+action[1],'act primary')+'</div></section>';
 ensurePadFocus();renderWickGlass(0);AudioDeck.speak(quillTalk[key][1],actor);save();
}
function wickSceneAction(action){
 const m=p.mission,s=m.wickVisit,key=wickLines[m.quillLine||0];
 if(action!==(wickActions[key]?.[1]||'next'))return;
 if(key==='still'){s.alarm=true;s.alertAt=s.age;sound('alert')}
 if(key==='run'){
  const ships={};
  for(const e of world){
   if(e.dead||(!e.wickVisitor&&e.wickPicket==null))continue;
   const role=e.wickVisitor||wickPicket(e.wickPicket).role;
   ships[role]={pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll};
  }
  delete m.wickVisit;delete m.quillLine;AudioDeck.stopVoice();
  log('Wick Sound · Senet kept the dated field print. The perimeter receiver picked up more drives.');m.wickPrint=true;
  progressStage();Object.assign(expeditionState().ships,ships);showWickDeck();return;
 }
 m.quillLine++;s.lineTime=0;showWickScene();
}
function updateWickScene(dt){
 const s=p.mission.wickVisit,key=wickLines[p.mission.quillLine||0];
 renderWickGlass(dt);s.lineTime+=dt;
 if(!wickActions[key]&&s.lineTime>=Math.max(3.5,quillTalk[key][1].length*.065)&&!AudioDeck.isSpeaking())wickSceneAction('next');
}

const wickAttackFixes=[
 [-31219,-5,5607],[-31279,-9,5640],[-32287,9,5390],[-32327,9,5390],[-32367,9,5390],[-31996,-16,5027],[-31340,12,5690]
];
function wickPicket(index){
 const pos=wickAttackFixes[index],gunboat=index===6,role=gunboat?'gunboat':'fighter'+index;
 const q=index===5?[.157715,.017456,.987074,-.0225]:index>=2&&!gunboat?[-.274667,.025335,.961118,-.013003]:[.774825,.039408,.629915,-.036053];
 const {yaw,pitch}=surveyFormation(pos,q,(x,y,z)=>[x,y,z]);
 return {role,name:gunboat?'Directorate survey gunboat':'Directorate survey wing '+(index+1),model:gunboat?35:15,pos,hull:gunboat?590:145,
  fit:{wickPicket:index,yaw,pitch,gunboat,capital:gunboat,r:gunboat?29:8,scale:gunboat?13:3,gunIndex:gunboat?reliefGunIndex():5}};
}
function approachWickWindows(s){
 for(let i=0;i<wickAttackFixes.length;i++){
  const a=wickPicket(i);let hull=world.find(e=>!e.dead&&e.wickPicket===i);
  if(!hull)hull=add('enemy',a.name,a.pos.slice(),{mission:true,model:a.model,faction:'Rheinland Military',...a.fit});
  // Two groups cross the station on different headings. They arrive at their orbital fixes.
  const remain=clamp(1-(s.age-s.alertAt)/9,0,1);
  hull.pos=V.add(a.pos,V.mul(V.basis(a.fit.yaw,a.fit.pitch)[2],-remain*(120+i*18)));
  hull.vel=V.mul(V.basis(a.fit.yaw,a.fit.pitch)[2],remain*20);
 }
}
function buildWickPickets(){
 for(let i=0;i<wickAttackFixes.length;i++){
  const a=wickPicket(i);expeditionActor(a.role,a.name,a.model,a.pos.slice(),a.hull,true,a.fit);
 }
}
function atWickDeck(){return p.port==='Wick Sound Survey Station'&&expeditionLeg()==='breakout'&&p.mission.wickPrint}
function showWickDeck(){
 mode='station';page='station';lastPortTab='wickDeck';buildExpedition();setBackdrop('');overlay.style.display='none';
 ui.className='hearth-meeting';ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Wick Sound Survey Station</span><h1>Launch deck</h1></div>'+button('Flight menu','pause','smallBtn')+'</header>'+
  '<section class="hearth-dialogue"><span class="eyebrow">Pressure alarm</span><p>The crew are sealed in the Dapple Mare. The gunboat has crossed the perimeter. Kade is waiting at the outer hatch.</p><div class="actions">'+button('Launch with the survey crew','launch','act primary')+'</div></section>';
 ensurePadFocus();renderWickDeck(0);save();
}
function renderWickDeck(dt){
 const port=laneRoutePort('Wick Sound Survey Station');if(!port)return;
 worldClock+=dt;
 const eye=wickGalleryPoint(port,[1.22,.13,.84]),aim=wickGalleryPoint(port,[1.04,.055,1.07]);
 const {basis,pos,floor,clearance}=wickDeckPose(port);
 const camera=lookAt(eye,aim,1.07);camera.interiorPort=port;camera.opaqueDeck=true;
 camera.workLamps=[[-12,4.64,16.77],[4.4,3.445,24.19]].map(([x,y,z])=>wickGalleryPoint(port,[1.09+x/48,-.0325+y/48,.92+z/48]));
 renderWorld(camera,true,r=>{
  drawWickSurvey(port,r,V.basis(port.yaw,port.pitch,port.roll),worldClock);
  const sockets=parkedGearSockets(shipMesh(ship().model));
  r.mesh('wick gear '+ship().model+' '+clearance.toFixed(3),()=>Landmarks.parkedUndercarriage(sockets,clearance),floor,1,basis);
  drawShip(ship().model,pos,pilotHullScale,basis,ship().livery||null,0,r);
  renderPlayerEquipment({pos,direction:basis});
 });
}
