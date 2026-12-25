'use strict';

const goldenRooms={
 canyon:{title:'The western cut',lines:['cloakWake','cloakService','descent','beacon','shelf','canyonGear','canyonPad','fieldLatch','fieldFootsteps']},
 trench:{title:'The western trench',lines:['dig','voss','alone','stone','identify','evidence','plate','ink','alphabet','panelCut','panelReading','letters','prior','doubtCloak','insist','panelTrust','panelWitness','trenchReport','trenchOrder','trenchReply','trenchLeave']},
 pad:{title:'The loading cut',lines:['shock','away','rackCall','rackSeat','rackCount','rackRelease']}
};
const goldenStops={
 beacon:['Track the light below the shelf','shelf'],fieldFootsteps:['Follow Kade to the work light','walk'],
 stone:['Show Senet the Haven stone','show'],panelCut:['Trace the shallow correction','trace'],
 trenchLeave:['Return to the ships','ramp'],rackCall:['Open the hatch for the panel rack','stow'],rackRelease:['Launch with Senet','board']
};
const senetPanelEntry={type:'artifact',id:'golden-anchor-panels',name:'Golden Anchor research panels'};
// Each narrow group on the lamp circuit is a separate muster point.
// Keep the trace readable without animation or colour discrimination.
const goldenMuster={trench:6,lamps:2};
function goldenReceiver(s){
 const tested=s.ridge,answered=p.goldenLampReply;
 const train=(start,count,pitch)=>Array.from({length:count},(_,j)=>start+j*pitch);
 const ship=train(4,3,6).concat(train(54,3,6));
 const lamp=train(5,goldenMuster.trench,7).concat(train(75,goldenMuster.lamps,7));
 const channel=(name,peaks,summary)=>'<div class="cut-channel"><span>'+name+'</span>'+
  '<svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">'+
  '<path d="M0 8 '+peaks.map(x=>'H'+x+'l1 -6h2l1 6').join(' ')+' H100"/></svg><span>'+summary+'</span></div>';
 const readout=answered?'NELL IVES · Two of us on the lamp run, confirmed. I’ll keep the lower light on for you.':
  tested?'Six in the trench, two on the lamp run. Lower light confirmed.':
  'Follow the low shelf to reach the dig. Kade can check the ridge signal on the way in.';
 return '<section class="cut-scope" aria-label="Survey receiver"><header>GA 4716 · Survey receiver<b>'+
  (answered?'Reply received':tested?'Beacon cut':'Live sweep')+'</b></header>'+
  (tested?'':channel('Ship beacon',ship,'3 + 3')+channel('Upper ridge',ship.map(x=>x+2),'3 + 3'))+
  channel('Low shelf',lamp,goldenMuster.trench+' + '+goldenMuster.lamps)+
  '<p role="status">'+readout+'</p>'+
  (tested&&!answered?'<div class="actions">'+button('Hail Nell Ives','expedition:hail','act')+'</div>':'')+'</section>';
}
function goldenBrief(){
 if(!p.port){
  const docking=flight.sequence?.kind==='dock'||flight.autoMode==='dock'&&flight.auto===laneRoutePort('Sprague')?.id;
  return 'The landing ring is clear. Find Mara Senet at field GA 4716. '+(docking?'Docking autopilot engaged.':'Objective (N) → Dock (F3) at Golden Anchor.');
 }
 if(!expeditionRoom())return 'Launch to reach Golden Anchor with Kade.';
 const s=p.mission.goldenVisit;
 if(lastPortTab!=='expedition')return 'Choose Visit The western trench on the Concourse to find Senet.';
 if(s?.briefing)return 'Eight workers are aboard Senet’s freighter. Your ship carries the panels. Choose Continue to launch.';
 const key=s?goldenCue():expeditionLines('dig')[p.mission.quillLine||0];
 if(key==='beacon'&&s?.ridge&&!p.goldenLampReply)return 'The ridge is a reflection. Track the light below the shelf to descend. Optional · Hail Nell Ives.';
 if(key==='beacon')return (s?.ridge||p.mission.ridgeEcho?'The ridge light is a reflection. ':'The entrance is under the shelf. ')+'Track the light below the shelf to descend.';
 if(!s)return key==='away'?'Evacuate the excavation with Senet.':'Continue with Kade and Senet at the dig.';
 if(key==='dig'&&broughtBlueCopy())return 'Senet wants the field number. Hand Senet the blue copy or let Kade answer to keep it.';
 if(key==='panelCut')return s.rakingLight?'The light catches a second cut. Choose Trace the shallow correction.':'Ask Senet to read the cut. To inspect it yourself, choose Lower the work light.';
 if(key==='rackCall')return 'Open the hatch for the panel rack. It fits on the service rails even with a full hold.';
 if(key==='rackRelease')return 'The panels are secure. Choose Launch with Senet to review the evacuation plan.';
 if(goldenStops[key])return goldenStops[key][0]+'.';
 if(s.room==='canyon')return 'Stay with Kade on the descent. Watch for a light below the shelf.';
 if(s.room==='pad')return p.senetPanels==='aboard'?'Nell is counting the crew. The panels are aboard your ship.':'Follow Senet to the loading cut. Watch for Nell’s signal.';
 return 'Compare the stone with Senet’s field records. Listen or choose Continue.';
}
function beginGoldenVisit(){
 roomShader.prepare(renderer,'canyon');
 const m=p.mission;
 if(m.goldenVisit)return true;
 // A pilot already reading the earlier version keeps the same line in that interview.
 if(!p.riftSurvey||!m.universityOffer||m.quillLine>0)return false;
 m.goldenVisit={room:'canyon',time:0,shotTime:0};m.quillLine=0;
 for(const art of ['sky-golden-canyon','material-canyon','golden-field-materials','deck-bay-materials','senet-field','golden-anchor-lintel','golden-anchor-loading-cut'])Art.cache('art/'+art+'.webp');
 goldenGroundPreload();
 return true;
}
function goldenLines(){
 return goldenRooms[p.mission.goldenVisit.room].lines.map(key=>key==='evidence'?(p.havenStone?.evidence==='ticket'?'ticket':'ladder'):key);
}
function goldenCue(){return goldenLines()[p.mission.quillLine||0]}
// The painted study for each setup. It holds the frame only until the live
// people and materials have loaded.
function goldenBackdrop(room,key){
 if(room==='pad')return 'golden-anchor-loading-cut';
 if(room==='canyon')return null;
 return goldenRooms.trench.lines.indexOf(key)<goldenRooms.trench.lines.indexOf('ink')||key==='ticket'||key==='ladder'?'senet-field':'golden-anchor-lintel';
}
function broughtBlueCopy(){return !!p.notebook?.[JSON.stringify([blueDocket.type,blueDocket.id])]}
function showGoldenScene(reframe=false){
 const m=p.mission,s=m.goldenVisit;
 if(s.briefing){mode='station';page='station';lastPortTab='expedition';goldenEscapeBrief();return}
 const key=goldenCue(),inspection=key==='panelCut';
 const present=key==='dig'&&broughtBlueCopy(),tally=key==='rackRelease'&&p.docketCustody==='tally';
 if(!present&&!tally)releaseDocket();
 const [actor,line]=quillTalk[key==='beacon'&&s.ridge?'ridge':key],action=goldenStops[key]||['Continue','next'];
 mode='station';page='station';lastPortTab='expedition';clearTimeout(notify.timer);$('#toast').classList.remove('show');
 setBackdrop('');overlay.style.display='none';
 const shortcut=(label,id)=>button(label,'expedition:'+id,'act');
 ui.className='hearth-meeting golden-visit'+(s.room==='canyon'?'':' golden-ground')+(key==='beacon'?' golden-receiver':s.room==='canyon'?' golden-approach':'')+(inspection||present||tally?' golden-inspection':'')+(present||tally?' golden-ticket':'');
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Golden Anchor</span><h1>'+goldenRooms[s.room].title+'</h1></div>'+button('Flight menu','pause','smallBtn')+'</header>'+
  (key==='beacon'?goldenReceiver(s):'')+
  (present?modelViewerControls(docketFace(false)[0]):tally?modelViewerControls('Nell’s count · six from the trench, two from the lamps'):inspection?modelViewerControls('Western trench · the third crescent'):'')+'<section class="hearth-dialogue"><span class="eyebrow">'+esc(actor)+'</span><p>'+esc(line)+'</p><div class="actions">'+
  (key==='beacon'&&!s.ridge?shortcut('Ask Kade to check the ridge','ridge'):'')+
  (inspection?button('Ask Senet to read the cut','expedition:read-cut','act primary')+shortcut(s.rakingLight?'Raise the work light':'Lower the work light','light'):'')+
  (present?shortcut('Hand Senet the blue copy','give-docket'):'')+
  button(present?'Let Kade answer':key==='canyonGear'&&(s.travel||0)<895?'Skip landing':action[0],'expedition:'+action[1],inspection?'act':'act primary','',inspection&&!s.rakingLight)+'</div></section>';
 if(present||tally)frameDocket(tally);
 if(inspection){
  frameFieldObject(senetPanelEntry,.06,1.24);
  if(counter.view){counter.view.raking=!!s.rakingLight;viewerFrame(0)}
 }
 if(s.room==='canyon')renderGoldenCanyon(s);
 else{goldenGroundPreload();goldenGroundCurtain(s.room,key)} // The station loop draws the live room before the next paint.
 ensurePadFocus();if(!reframe)AudioDeck.speak(line,actor);save();
}
function goldenAction(action){
 const m=p.mission,s=m.goldenVisit,key=goldenCue(),stop=goldenStops[key];
 if(s.briefing){
  if(action!=='depart')return;
  m.escapeCollar=true;p.senetPrint=true;delete m.goldenVisit;delete m.quillLine;
  progressStage();launch();return;
 }
 if(key==='beacon'&&action==='ridge'&&!s.ridge){s.ridge=true;s.time=0;showGoldenScene();return}
 if(key==='beacon'&&s.ridge&&!p.goldenLampReply&&action==='hail'){
  p.goldenLampReply='answered';delete s.lampMiss;
  log('Golden Anchor · Six in the trench, two on the lamp run. Nell Ives answered from below the shelf.');
  showGoldenScene(true);return;
 }
 if(key==='panelCut'&&action==='read-cut'){
  s.rakingLight=true;action='trace';
 }
 if(key==='panelCut'&&action==='light'){
  s.rakingLight=!s.rakingLight;if(counter.view)counter.view.raking=s.rakingLight;
  ui.querySelector('[data-action="expedition:light"]').textContent=s.rakingLight?'Raise the work light':'Lower the work light';
  ui.querySelector('[data-action="expedition:trace"]').disabled=!s.rakingLight;
  viewerFrame(0);save();return;
 }
 if(key==='dig'&&broughtBlueCopy()&&(action==='give-docket'||action==='next')){
  p.docketCustody=action==='give-docket'?'senet':'rook';
  action='next';
 }
 if(action!==(stop?.[1]||'next')||key==='panelCut'&&!s.rakingLight)return;
 if(key==='panelCut')recordObservation('artifact',senetPanelEntry.id,senetPanelEntry.name,'Read the lintel with Mara Senet');
 if(key==='rackCall'&&p.senetPanels!=='aboard'){p.senetPanels='aboard';log('Golden Anchor · two research panels secured to the service rails.');sound('dock')}
 if(key==='trenchReply'||key==='shock')sound('explosion',{size:65});
 if(key==='rackCount'&&p.goldenLampReply)p.goldenLampReply='aboard';
 if(key==='rackCount'&&p.docketCustody==='senet'){
  p.docketCustody='tally';p.vossStamps=true;
  log('Golden Anchor · Nell returned the blue copy with the roll call pencilled below the two visitor stamps.');
 }
 if(key==='rackRelease'){
  releaseDocket();
  s.briefing=true;AudioDeck.stopVoice();
  log('Golden Anchor · Nell counted all eight workers aboard. Senet is carrying her field print.');goldenEscapeBrief();return;
 }
 // Answering the receiver early leaves the inbound arc intact.
 // Only the explicit Skip landing control cuts straight to the workbench.
 if(key==='canyonGear'&&(s.travel||0)<895){s.travel=895;s.settled=2.2;s.parkCut=true}
 if(m.quillLine+1===goldenLines().length){s.room=s.room==='canyon'?'trench':'pad';m.quillLine=0}
 else m.quillLine++;
 s.time=0;showGoldenScene();
}
// Integrate by shot time rather than dialogue length. Brake into the
// receiver fix and accelerate out of the hover. Travel is also saved,
// so old pilots can recover the clock by inverting the same curve.
function goldenFlightPath(inbound,t){
 if(inbound){
  const brake=3,cruise=14,v=525/(cruise+brake/2);
  if(t<=cruise)return v*t;
  return 525-.5*v*Math.max(0,cruise+brake-t)**2/brake;
 }
 return 525+370*smoothStep(clamp(t/12.8,0,1));
}
function advanceGoldenFlight(s,inbound,dt){
 if(s.inbound!==inbound||!Number.isFinite(s.pathTime)){
  s.inbound=inbound;
  let lo=0,hi=inbound?17:12.8;
  const distance=s.travel||0;
  if(distance>(inbound?0:525)){
   for(let i=0;i<24;i++){
    const mid=(lo+hi)*.5;
    if(goldenFlightPath(inbound,mid)<distance)lo=mid;else hi=mid;
   }
  }
  s.pathTime=lo;
 }
 s.pathTime+=dt;s.shotTime=(s.shotTime||0)+dt;
 s.travel=Math.max(s.travel||0,goldenFlightPath(inbound,s.pathTime));
 if(s.travel>=895)s.settled=(s.settled||0)+dt;
}
function updateGoldenScene(dt){
 const s=p.mission.goldenVisit,key=goldenCue();
 s.time+=dt;
 if(s.room!=='canyon'){
  s.groundTime=(s.groundTime||0)+dt;renderGoldenGround(s,key);
 }
 if(s.briefing)return;
 if(s.room==='canyon'){
  const landed=s.travel>=895;
  advanceGoldenFlight(s,p.mission.quillLine<4||(s.travel||0)<525,dt);
  if(!landed&&s.travel>=895&&key==='canyonGear'){
   const next=ui.querySelector('[data-action="expedition:next"]');
   if(next)next.textContent='Continue';
  }
  worldClock+=dt;renderGoldenCanyon(s);
 }
 if(key==='panelCut'||key==='dig'||key==='rackRelease')viewerFrame(dt);
 // The spoken question can end before the pilot finishes examining the copy.
 if(key==='dig'&&broughtBlueCopy())return;
 if(key==='descent'&&s.travel<525||key==='canyonGear'&&(s.travel||0)<895)return;
 const line=quillTalk[key][1];
 if(!goldenStops[key]&&s.time>=Math.max(3.5,line.length*.065)&&!AudioDeck.isSpeaking())goldenAction('next');
}
let goldenGroundLight;
function goldenShelfLight(z,cx,hulls,eye){
 const w=320,h=304,density=4,x0=-40,z0=-44;
 const map=goldenGroundLight??={w,h,density,x0,z0,base:new Uint8Array(w*h),pixels:new Uint8Array(w*h),revision:0};
 if(!map.revision){
  map.base.fill(255);
  for(const x of [-26,-20,-14,-8,-2,4])shadeDeckFootprint(map,map.base,x,23.5,5.2,5.1,.65);
  for(const x of [10,14.3])shadeDeckFootprint(map,map.base,x,24,2.55,3.05,.80);
  for(const x of [22.8,27.5])for(const cz of [6.3,11.8])shadeDeckFootprint(map,map.base,x,cz,2.23,1.48,.69);
  for(const x of [-19,-12])shadeDeckFootprint(map,map.base,x,11,2.05,1.35,.63);
 }
 reflectDeckLamps(map,eye,[[-18,7.315,18,.57],[21,7.315,18,.57],[-9.3,1.695,6.74,.16]]);
 if(map.z===z&&map.pilot===ship().model)return map;
 map.z=z;map.pilot=ship().model;map.pixels.set(map.base);
 for(const {model,pos} of hulls){
  const dz=pos[2]-895;if(dz<z0-15)continue;
  const m=shipMesh(model),height=pos[1],spread=Math.min(5,.13*height);
  const opacity=.52*Math.max(.12,1-height/32);
  for(const section of hullWireSections(m)){
   let lo=Infinity,hi=-Infinity,sum=0;
   for(const pt of section){lo=Math.min(lo,pt[0]);hi=Math.max(hi,pt[0]);sum+=pt[2]}
   shadeDeckFootprint(map,map.pixels,pos[0]-cx+(lo+hi)*pilotHullScale*.5+.13*height,dz+sum/section.length*pilotHullScale+.19*height,
    (hi-lo)*pilotHullScale*.5+.62+spread,1.02+spread,opacity);
  }
  if(dz===0)for(const [x,,sz] of parkedGearSockets(m))shadeDeckFootprint(map,map.pixels,pos[0]-cx+x*1.08,sz*1.035,.62,.74,.72);
 }
 map.revision++;return map;
}
// Dust blows across the wash in the prevailing wind. Keep the seeds fixed in
// the terrain as the camera goes by, with finer sheets stripping off the rim.
function goldenDust(r,camera,t,hulls){
 const axes=[camera.basis[0],V.mul(camera.basis[1],.23)];
 for(let i=0;i<88;i++){
  const z=9+(i*157)%1170;
  if(z<camera.eye[2]+12)continue;
  const rim=i%3===0,phase=(t/(11+i%7)+i*.618)%1;
  const x=26*Math.sin(z/180)+(i%2?1:-1)*(rim?128:38)-95*(phase-.5);
  const y=(rim?44+18*Math.sin(i*.74):-9)+8*phase;
  const fade=clamp((z-camera.eye[2]-12)/75,0,1)*Math.sin(Math.PI*phase);
  r.card('golden-dust/'+(i%3),[x,y,z],90+i%6*13,.05*Math.sin(i+t*.15),i%2?1:-1,fade*(rim?.17:.26),false,axes);
 }
 // The two landing jets lift grit in separate expanding arcs. The last
 // suspended particles outlive the plume and disperse after touchdown.
 for(const hull of hulls){
  const [x,y,z]=hull.pos,lift=clamp(1-(y-hull.clearance)/13,0,1)*hull.wash;
  if(lift<=0)continue;
  for(let i=0;i<14;i++){
   const a=i*2.4,phase=(t*.63+i*.31)%1,radius=2+9*phase;
   const point=[x+Math.cos(a)*radius+phase*2,.36+phase*.9,z+Math.sin(a)*radius];
   r.card('golden-dust/'+(i%3),point,5+phase*8,.14*Math.sin(a),i%2?1:-1,.37*lift*Math.sin(Math.PI*phase),false,axes);
  }
 }
}
// The only heat still on at the abandoned station is the kettle.
// Start at the actual end of the spout, then rise and drift under the fly.
function goldenFieldSteam(r,camera,cx,time){
 const axes=[camera.basis[0],V.mul(camera.basis[1],1.36)];
 for(let i=0;i<9;i++){
  const age=(time*.72+i/9)%1;
  const drift=age*(.13+.046*Math.sin(time*3.3-age*6));
  const pos=[cx-9.833-drift,1.376+age*.34,901.10-.065*age];
  r.card('vent-smoke/'+i%3,pos,.043+.155*age,age+i,i%2?1:-1,.35*Math.sin(Math.PI*age),true,axes);
 }
 r.glow([cx-9.30,1.694,901.63],'#c98142',.084);
 r.glow([cx-10.71,2.775,904.33],'#ffc268',.29);
}
function renderGoldenCanyon(s){
 const last=895,z=s.travel||0;
 // Hold at the search and landing fixes while the pilot works the receiver or disembarks.
 const course=d=>26*Math.sin(d/180),alt=d=>1.91+Math.max(0,last-d)*.095;
 const pose=(d,slot,model)=>{
  const park=smoothStep(clamp((d-725)/170,0,1)),x=course(d)+slot;
  const clearance=Math.max(1.45,.58-contactTree(shipMesh(model)).lo[1]*pilotHullScale);
  const wash=1-smoothStep(clamp((s.settled||0)/2.2,0,1));
  return {model,clearance,wash,pos:[x,alt(d)+(clearance-1.91)*park+(slot>0?3*(1-park):0),d],basis:V.basis(Math.atan2(26/180*Math.cos(d/180),1)*(1-park),-.085*(1-park),.09*Math.sin(d/170)*(1-park))};
 };
 const pilot=pose(z,-5,ship().model),wing=pose(z+20*smoothStep(clamp((last-z)/80,0,1)),13,6),at=V.mix(pilot.pos,wing.pos,.32);
 const sweep=Math.sin(s.shotTime*.07),park=z>=last;
 const eye=V.add(at,V.mix([-26+sweep*5,8,-44],[34+sweep*5,11,-33],smoothStep(clamp((z-455)/175,0,1))));
 const r=renderer;r.fog=null;r.spaceDust=null;
 const settle=smoothStep(clamp((z-775)/120,0,1)),cx=course(last);
 const onFoot=park&&(s.parkCut||goldenCue()==='fieldFootsteps');
 // Cut on Kade opening the hatch. The next camera is at standing eye height
 // beside the worktable, facing the rig and the path to Senet's trench.
 const compact=r.canvas?.clientHeight<=520;
 // Make room for the receiver at the bottom of a shallow viewport.
 // Use travelled distance so choosing a response never jolts the camera.
 const aimY=compact?-7+6*smoothStep(clamp((z-555)/185,0,1)):1;
 const camera=onFoot?lookAt([cx-8.0,1.79,899.4+Math.min(1,s.time*.15)*.16],[cx-9.09,compact?.995:1.20,901.70],.95):
  lookAt(V.mix(eye,V.add(at,[15.6+sweep*.6,5.05,-17.8]),settle),V.add(at,[0,aimY,6]),.91);
 camera.closeupDetail=onFoot;camera.canyonHaze=!onFoot;
 const lamps=onFoot?[[-9.3,1.695,6.74,.77],[-8.1,2.8,5.3,.22],[-10.71,2.78,9.33,.55]]:
   [[-18,7.315,18,1],[21,7.315,18,1],[-9.3,1.695,6.74,.40]];
 camera.workLamps=lamps.map(([x,y,d,power])=>[cx+x,y,last+d,power]);
 r.begin(camera,'art/sky-golden-canyon.webp','#e4b58f',prefs.quality);
 // The close camera is inside the enclosed cut. The two ships and
 // their landing gear are behind it. Draw the near surfaces first on
 // the GPU so the covered part of the yard can fail the depth test.
 roomShader.around(r,'canyon',()=>{
 const table=()=>r.mesh('golden-survey-bench',Landmarks.goldenSurveyBench,[cx-9,0,last+6.5],1,null,27);
 if(r.gl)table();
 r.mesh('golden-cut-face',Landmarks.goldenCutFace,[cx,0,last],1,null,12,'#ffffff','art/material-canyon.webp');
 r.mesh('golden-canyon-pad',Landmarks.goldenPad,[cx,0,last],1,null,{mode:5,canyonPad:true},'#ffffff',null,goldenShelfLight(z,cx,[pilot,wing],V.sub(camera.eye,[cx,0,last])));
 if(!r.gl)table();
 for(const [x,cz,type,finish] of [[-9,9,'cases',2],[21,4,'bottles',1],[-20,8,'power',0]]){
  r.mesh('apron service '+type+finish,()=>Landmarks.apronServiceCart(type,finish),[cx+x,0,last+cz],1,V.basis(.24*x),27);
 }
 if(onFoot){
  goldenFieldSteam(r,camera,cx,s.shotTime||0);
  return;
 }
 for(let i=0;i<18;i++)for(const side of [-1,1]){
  const pt=[cx+side*32,1.044,last+24-i*8];r.glow(pt,'#ffd99a',1+.55*Math.max(0,Math.cos(i*.7-s.shotTime*2)));
 }
 // Distant approach lamps on the front corners of the apron.
 const blink=.3+.7*Math.max(0,Math.cos(s.shotTime*3.75))**6;
 for(const sign of [-1,1]){
  const foot=[cx+sign*38,1.02,last-109];
  r.glow(foot,'#ffae5b',blink*clamp(dist(camera.eye,foot)*.009,.34,8));
 }
 goldenDust(r,camera,s.shotTime,[pilot,wing]);
 drawShip(6,wing.pos,pilotHullScale,wing.basis,null,.8*wing.wash,r);
 drawShip(ship().model,pilot.pos,pilotHullScale,pilot.basis,ship().livery||null,.9*pilot.wash,r,false,false,worldClock,null,pilotHullFinish());
 const gear=smoothStep(clamp((z-768)/95,0,1));
 for(const hull of [wing,pilot]){
  if(gear<=0)continue;
  const height=.18+.82*gear,floor=V.sub(hull.pos,V.mul(hull.basis[1],hull.clearance*height));
  r.mesh('golden-gear '+hull.model,()=>Landmarks.parkedUndercarriage(parkedGearSockets(shipMesh(hull.model)),hull.clearance),
   floor,[1,height,1],hull.basis);
 }
 renderPlayerEquipment({pos:pilot.pos,direction:pilot.basis});
 // The valley fills the view behind everything else, so it goes last. It shares
 // one depth buffer with the deck. A separate pass showed piers through the mesa.
 r.mesh('golden-canyon-bluff',Landmarks.goldenBluff,[course(last),0,last],20,null,12,'#ffffff','art/material-canyon.webp');
 r.mesh('golden-canyon-strata',()=>Landmarks.goldenCanyon(!!r.gl),[0,0,0],20,null,12,'#ffffff','art/material-canyon.webp');
 });
 r.finish(true);
}

// Departure orders are available while docked and remain readable until the pilot launches.
function goldenEscapeBrief(){
 const pos=(x,z)=>[250+x*.0047,138+z*.0047],lanes=riftLanes.map(lane=>
  '<polyline points="'+lane.rings.map(([x,z])=>pos(x,z).join(',')).join(' ')+'" fill="none" stroke="#7da6ab" stroke-width="2"/>').join('');
 const ports=riftPorts.filter(([id])=>!id.startsWith('hole:')).map(([id,x,z])=>{
  const [cx,cy]=pos(x,z),here=id==='Sprague',label=here?'Golden Anchor':id==='Freeport 1'?'Glass Anchor':'';
  return (here?'<circle cx="'+cx+'" cy="'+cy+'" r="13" fill="none" stroke="#ffc57c" stroke-width="2"/>':'')+
   '<circle cx="'+cx+'" cy="'+cy+'" r="'+(here?6:3)+'" fill="'+(here?'#ffc57c':'#a8cfd0')+'"/>'+
   (label?'<text x="'+(cx+19)+'" y="'+(cy+6)+'" fill="#f4e5cb" stroke="#091c26" stroke-width="5" paint-order="stroke" font-size="21">'+label+'</text>':'');
 }).join('');
 setBackdrop('');overlay.style.display='none';goldenGroundPreload();goldenGroundCurtain('pad',goldenCue());
 ui.className='hearth-meeting golden-visit golden-briefing';
 ui.innerHTML='<article class="leftcard section border-brief"><span class="eyebrow">Rift-3 · Mission briefing</span><h2>Escape from Golden Anchor</h2>'+
  '<svg viewBox="30 25 440 265" role="img" aria-label="Golden Anchor and Glass Anchor on the Rift-3 trade-lane chart">'+lanes+ports+'</svg>'+
  '<p>Stay near Senet’s freighter and evade the Directorate patrol. When Senet calls the route, use Orders to reach the Quiet pocket.</p>'+
  '<p><b>Dapple Mare</b> · Eight workers aboard'+(p.goldenLampReply==='aboard'?' · Nell’s count matches your signal. Six from the trench, two from the lamps.':'')+'<br>'+
  '<b>'+esc(ship().name)+'</b> · Two panels on the service rails · Hold '+load()+' / '+holdSize()+'</p>'+
  '<p><b>Expected contact</b> · Armed ships above the landing ring<br><b>Reward</b> · Survival</p>'+
  button('Continue to launch','expedition:depart','act primary')+'</article>';
 ensurePadFocus();save();
}
