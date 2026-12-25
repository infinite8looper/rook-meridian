'use strict';

const wickLines=['photo','shipper','theft','why','map','window','reason','still','siren','run'];
const wickActions={photo:['Put the field print on the light table','print'],map:['Join Senet at the observation window','window'],still:['Listen to the perimeter receiver','receive'],run:['Carry the print back to the deck','deck']};

function wickBrief(){
 const m=p.mission;
 if(!p.port){
  const station=laneRoutePort('Wick Sound Survey Station');
  const docking=flight.sequence?.kind==='dock'||flight.autoMode==='dock'&&flight.auto===station?.id;
  return 'Compare Kez’s stone with Senet’s field print. '+(docking?'Docking autopilot engaged.':'Objective (N) → Dock (F3) at Wick Sound.');
 }
 if(!expeditionRoom())return 'Launch to reach Wick Sound with Senet.';
 if(lastPortTab!=='expedition')return 'Choose Visit Survey darkroom on the Concourse.';
 if(!m.wickVisit)return 'Continue with Senet in the survey darkroom.';
 const key=wickLines[m.quillLine||0];
 if(key==='photo')return 'Check the stone against Senet’s original photograph. Put the field print on the light table.';
 if(key==='map'){
  if(m.ticketSide&&carriesKezTicket())return 'Put the ticket away to return to Senet.';
  return 'Quill’s notes may explain the bearings. '+(m.wickVisit.compare?'Check the nick against the stripe. Put the stone away or join Senet at the observation window.':'Compare Kez’s stone if you like, then join Senet at the observation window.');
 }
 if(key==='still')return 'Listen to the perimeter receiver by the window.';
 if(key==='siren')return 'Pressure alarm. Listen to Senet before leaving the gallery.';
 if(key==='run')return 'Carry the print back to the deck. Senet will meet you outside.';
 if(key==='window'||key==='reason')return 'Stay with Senet at the observation window.';
 return 'The print is dated 14 March at Pryce. Listen to Senet’s account of the shipment.';
}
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
function drawWickSurvey(e,r,rot,t,light=null){
 const part=e.wickPart??null;
 r.mesh('wick-survey-'+(part??'whole'),()=>Landmarks.wickSurvey(part),e.pos,48,rot,light?34:0,'#ffffff',null,light);
 drawWickBreaches(r,e,rot,part);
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
// Brake to the surveyed fix. The saved velocity is the derivative of
// the approach curve, including when the player leaves the window early.
function wickCoast(hull,fix,axis,travel,duration,time){
 const left=clamp(1-time/duration,0,1);
 hull.pos=V.add(fix,V.mul(axis,-travel*left*left));
 hull.vel=V.mul(axis,2*travel*left/duration);
 hull.thrust=left;
}
function wickVisitors(port,s){
 for(const [role,name,model,slot] of [['senet','Senet · Dapple Mare',10,[4.32,.30,.37]],['kade','Nami Kade',6,[6.20,.63,-1.05]]]){
  const pos=wickGalleryPoint(port,slot);
  let hull=world.find(e=>!e.dead&&(e.wickVisitor===role||e.pastExpeditionRole===role));
  // Continue rebuilds the visitors without their expedition record.
  // Use the same name and primary mount as the returning freighter.
  if(!hull)hull=add('traffic',name,pos,{model,scale:role==='senet'?4.8:3,r:role==='senet'?15:8,faction:'Bretonia Police',gunIndex:role==='senet'?6:undefined});
  hull.mission=true;hull.wickVisitor=role;hull.docked=false;
  hull.yaw=role==='senet'?-1.05:2.40;hull.pitch=0;hull.roll=0;
  wickCoast(hull,pos,V.basis(hull.yaw)[2],14.3,11,s.age);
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
// Coordinates on the 900 × 506 light table plate. Leave the retaining clip,
// the lower ledge and Senet's pointing hand in front of the glass.
function wickLightTable(empty){
 const film='<path d="M513 178 L557 175 L556 184 L579 183 L580 174 L639 170 L599 365 L468 359Z" fill="url(#wick-frost)"/>'+
   '<path d="M520 191 L521 189 L627 183 M485 335 L485 348 L589 353" stroke="#effaf9" stroke-opacity=".55" fill="none"/>';
 const print=empty?'':'<g transform="matrix(1 -.022 -.23 1 513 190)" style="mix-blend-mode:multiply" opacity=".76">'+
   wickNegative(121,151)+'</g>'+
   '<g transform="translate(478 354) rotate(2.2) skewX(-14)"><rect y="-10" width="115" height="13" fill="#dfd5b9"/>'+
   '<text y="0" x="4" fill="#252725" font-size="10" font-family="Georgia,serif" font-style="italic">14 Mar · Pryce · M. Senet</text></g>';
 return '<svg class="wick-plate" aria-hidden="true" viewBox="0 0 900 506" preserveAspectRatio="none">'+
  '<defs><linearGradient id="wick-frost" x2=".6" y2="1"><stop stop-color="#a6bacb"/><stop offset=".42" stop-color="#e2edf5"/><stop offset="1" stop-color="#c4d4df"/></linearGradient></defs>'+
  film+print+'</svg>';
}
// The optical print is the left exposure. The independently turnable
// specimen uses only the right exposure as a material on its cut face.
function wickNegative(w,h){
 return '<svg width="'+w+'" height="'+h+'" viewBox="0 0 887 887" overflow="hidden">'+
  '<image width="1774" height="887" href="'+Art.url(kezAtlas)+'"/></svg>';
}
function wickComparisonDesk(){
 return '<section class="wick-pair" aria-label="Compare the gold stripe at the chipped edge">'+
  '<div class="wick-proof"><strong>Senet’s print</strong><strong>Kez’s stone</strong></div>'+
  '<div class="wick-samples"><div class="wick-negative" role="img" aria-label="The stripe in the field print ends in the chip">'+
   wickNegative('100%','100%')+'</div>'+modelViewerControls('Kez’s stone')+'</div>'+
  '<span class="wick-date">14 Mar · Pryce · M. Senet</span></section>';
}
function wickPrintNote(){
 const border=p.docketCustody==='tally'?'I laid Nell’s count beside it. Eight people made it here. I’d have signed for the weight of that box and never known what I’d left behind.':
  p.docketCustody==='rook'?'I turned my blue copy over. Two signatures under a corner burnt clean away. I know who signed for the finds. I still don’t know who opened the box.':
  'A carrier could weigh the box at both ends and never see the switch.';
 const witness=p.havenStone?.evidence==='ticket'?'Kez’s half-ticket is still folded in my coat.':
  p.havenStone?.evidence==='ladder'?'I kept thinking of the bent rung on my ladder. A little girl remembered it, and that was how Kez found me.':'';
 return 'Pryce, 14 March. The nick runs through a stripe in Mara’s print. On my stone the stripe misses it. '+border+(witness?' '+witness:'');
}
function showWickScene(reframe=false){
 const m=p.mission,s=m.wickVisit,key=wickLines[m.quillLine||0],gallery=m.quillLine>=5,actor=quillTalk[key][0];
 mode='station';page='station';lastPortTab='expedition';clearTimeout(notify.timer);$('#toast').classList.remove('show');
 const path=Art.url('art/'+(gallery?'wick-observation-gallery':'wick-darkroom')+'.webp');
 if(backdrop.querySelector('.wick-frame')?.getAttribute?.('src')!==path){
  setBackdrop('wick-room');overlay.style.display='none';
  const plate=document.createElement('img');plate.className='wick-frame'+(gallery?'':' wick-bench');plate.alt='';plate.src=path;backdrop.appendChild(plate);
 }
 const compare=key==='map'&&s.compare,ticket=key==='map'&&carriesKezTicket()&&m.ticketSide;
 if(!compare&&!ticket)releaseDocket();
 const alarm=s.alarm?' wick-alarm':'';
 ui.className='hearth-meeting wick-visit'+alarm+(compare||ticket?' golden-inspection':'')+(compare&&!ticket?' wick-compare':'');backdrop.className='wick-room'+alarm;
 const action=wickActions[key]||['Continue','next'];
 const control=key==='photo'||key==='still'?button('◎','expedition:'+action[1],'wick-control wick-'+action[1],action[0]):'';
 const instrument='<div class="wick-instruments">'+(gallery?'':wickLightTable(key==='photo'))+control+'</div>';
 const note=compare?wickComparisonDesk():'';
 const inspect=key==='map'?button(compare?'Put the stone away':'Compare Kez’s stone','expedition:compare','act')+
   (carriesKezTicket()?button('Examine the half-ticket','ticket:open','act'):''):'';
 ui.innerHTML=instrument+'<header class="hearth-top"><div><span class="eyebrow">Wick Sound Survey Station</span><h1>'+(gallery?'Observation gallery':'Survey darkroom')+'</h1></div>'+button('Flight menu','pause','smallBtn')+'</header>'+
  (ticket?ticketViewer():note+'<section class="hearth-dialogue"><span class="eyebrow">'+esc(compare?'Rook’s notebook · Kez’s stone':actor)+'</span><p>'+esc(compare?wickPrintNote():quillTalk[key][1])+'</p><div class="actions">'+inspect+button(action[0],'expedition:'+action[1],'act primary')+'</div></section>');
 if(ticket)mountKezTicket();
 else if(compare){
  frameFieldObject({type:'artifact',id:'kez-stone',name:'Kez Marr’s stone'},0,1.02);
  if(counter.view){counter.tilt=0;counter.view.desk=true;viewerFrame(0)}
 }
 ensurePadFocus();renderWickGlass(0);
 if(!reframe&&!compare&&!ticket)AudioDeck.speak(quillTalk[key][1],actor);
 save();
}
function wickSceneAction(action){
 const m=p.mission,s=m.wickVisit,key=wickLines[m.quillLine||0];
 if(key==='map'&&m.ticketSide&&carriesKezTicket())return;
 if(key==='map'&&action==='compare'){
  s.compare=!s.compare;
  if(s.compare){
   AudioDeck.stopVoice();
   p.wickComparison=true;
   recordObservation('artifact','kez-stone','Kez Marr’s stone','Compared with Senet’s field print at Wick Sound');
  }
  showWickScene(true);return;
 }
 if(action!==(wickActions[key]?.[1]||'next'))return;
 if(key==='map')delete s.compare;
 if(key==='still'){s.alarm=true;s.alertAt=s.age;sound('alert')}
 if(key==='run'){
  const ships={};
  for(const e of world){
   if(e.dead||(!e.wickVisitor&&e.wickPicket==null))continue;
   const role=e.wickVisitor||wickPicket(e.wickPicket).role;
   ships[role]={pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll};
  }
  delete m.wickVisit;delete m.quillLine;AudioDeck.stopVoice();
  log('Wick Sound · I took Senet’s field print back to the deck. The perimeter receiver picked up more drives.');m.wickPrint=true;
  progressStage();Object.assign(expeditionState().ships,ships);showWickDeck();return;
 }
 m.quillLine++;s.lineTime=0;showWickScene();
}
function updateWickScene(dt){
 const s=p.mission.wickVisit,key=wickLines[p.mission.quillLine||0];
 renderWickGlass(dt);s.lineTime+=dt;
 if(key==='map'&&(s.compare||p.mission.ticketSide))viewerFrame(dt);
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
  wickCoast(hull,a.pos,V.basis(a.fit.yaw,a.fit.pitch)[2],120+i*18,9,s.age-s.alertAt);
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
 ui.className='hearth-meeting wick-deck';ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Wick Sound Survey Station</span><h1>Launch deck</h1></div>'+button('Flight menu','pause','smallBtn')+'</header>'+
  '<section class="hearth-dialogue"><div><span class="eyebrow">Pressure alarm</span><p>Gunboat inside the perimeter. The crew are aboard the Dapple Mare. Join Kade at the outer hatch.</p></div>'+button('Launch','launch','act primary')+'</section>';
 ensurePadFocus();renderWickDeck(0);save();
}
// The parked hull sits 2.4 metres to port and 7.2 metres forward of the
// apron centre. Cast in the deck frame so a tilted station keeps the shadows.
let wickApronLight;
function wickContactLight(){
 const hull=shipMesh(ship().model);
 if(wickApronLight?.hull===hull)return wickApronLight;
 const w=512,h=576,density=8,x0=-32,z0=-36,pixels=new Uint8Array(w*h).fill(255);
 const map={w,h,x0,z0,density};
 const shade=(x,z,rx,rz,opacity)=>shadeDeckFootprint(map,pixels,x,z,rx,rz,opacity);
 for(const x of [-20,-10])for(const z of [17,21])shade(x,z,1.5,1.6,.88);
 for(const z of [5.8,9.4,13])shade(-13.5,z,1.94,3.6,.91);
 for(const [x,z,rx,rz] of [[-24,12,3.2,6],[-20.5,5.35,3.1,2.4],[-14.1,1.65,1.9,2.4],
  [6.6,14.8,2,2.8],[8.8,18.5,2.5,2.2],[8.8,23.5,1.9,2.1]])shade(x,z,rx,rz,.9);
 shade(4.4,26,5.4,3.6,.95);
 for(const x of [-23.9,16.8])shade(x,33,x<0?7:17,5.5,.84);
 for(const x of [-28,28])shade(x,0,4,56,.87);
 for(const x of [-15.8,-11.9,-19])shade(x,x===-11.9?22.2:18.75,1.7,1.7,.93);
 const axes=V.basis(-.18);
 const foot=(x,z)=>[-2.4+axes[0][0]*x+axes[2][0]*z,7.2+axes[0][2]*x+axes[2][2]*z];
 for(const section of hullWireSections(hull)){
  let lo=Infinity,hi=-Infinity,sum=0;
  for(const p of section){lo=Math.min(lo,p[0]);hi=Math.max(hi,p[0]);sum+=p[2]}
  const centre=foot((lo+hi)*pilotHullScale*.5,sum/section.length*pilotHullScale);
  shade(...centre,(hi-lo)*pilotHullScale*.58+1.25,1.8,.54);
 }
 for(const [x,,z] of parkedGearSockets(hull))shade(...foot(x*1.08,z*1.035),.71,.85,.92);
 // Convert metres to Wick's 48 m hull units before uploading.
 wickApronLight={hull,w,h,x0:1.09+x0/48,z0:.92+z0/48,density:density*48,pixels,revision:1};
 return wickApronLight;
}
function renderWickDeck(dt){
 const port=laneRoutePort('Wick Sound Survey Station');if(!port)return;
 worldClock+=dt;
 const sweep=.017*Math.sin(worldClock*.16);
 const eye=wickGalleryPoint(port,[1.205+sweep,.052,.773+sweep*.6]),aim=wickGalleryPoint(port,[1.04,.022,1.07]);
 const {basis,pos,floor,clearance}=wickDeckPose(port);
 const camera=lookAt(eye,aim,1.07);camera.interiorPort=port;camera.opaqueDeck=true;
 camera.wickAlarm=Math.max(0,Math.cos(worldClock*5))**4;
 camera.workLamps=[[-12,4.64,16.77],[7.1,4.25,13.05],[-6,11.54,8.6]].map(([x,y,z])=>wickGalleryPoint(port,[1.09+x/48,-.0325+y/48,.92+z/48]));
 renderWorld(camera,true,r=>{
  drawWickSurvey(port,r,V.basis(port.yaw,port.pitch,port.roll),worldClock,wickContactLight());
  const sockets=parkedGearSockets(shipMesh(ship().model));
  r.mesh('wick gear '+ship().model+' '+clearance.toFixed(3),()=>Landmarks.parkedUndercarriage(sockets,clearance),floor,1,basis);
  drawShip(ship().model,pos,pilotHullScale,basis,ship().livery||null,0,r,false,false,worldClock,null,pilotHullFinish());
  renderPlayerEquipment({pos,direction:basis});
 });
}
