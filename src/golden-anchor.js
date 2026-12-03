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
function beginGoldenVisit(){
 const m=p.mission;
 if(m.goldenVisit)return true;
 // A pilot already reading the earlier version keeps the same line in that interview.
 if(!p.riftSurvey||!m.universityOffer||m.quillLine>0)return false;
 m.goldenVisit={room:'canyon',time:0,shotTime:0};m.quillLine=0;
 for(const art of ['sky-golden-canyon','material-canyon','senet-field','golden-anchor-lintel','golden-anchor-loading-cut'])Art.cache('art/'+art+'.webp');
 return true;
}
function goldenLines(){
 return goldenRooms[p.mission.goldenVisit.room].lines.map(key=>key==='evidence'?(p.havenStone?.evidence==='ticket'?'ticket':'ladder'):key);
}
function goldenCue(){return goldenLines()[p.mission.quillLine||0]}
function goldenBackdrop(room,key){
 if(room==='pad')return 'golden-anchor-loading-cut';
 if(room==='canyon')return key==='beacon'?'golden-anchor-descent':null;
 return goldenRooms.trench.lines.indexOf(key)<goldenRooms.trench.lines.indexOf('ink')||key==='ticket'||key==='ladder'?'senet-field':'golden-anchor-lintel';
}
function showGoldenScene(){
 const m=p.mission,s=m.goldenVisit;
 if(s.briefing){mode='station';page='station';lastPortTab='expedition';goldenEscapeBrief();return}
 const key=goldenCue(),art=goldenBackdrop(s.room,key),inspection=key==='panelCut';
 const [actor,line]=quillTalk[key==='beacon'&&s.ridge?'ridge':key],action=goldenStops[key]||['Continue','next'];
 mode='station';page='station';lastPortTab='expedition';clearTimeout(notify.timer);$('#toast').classList.remove('show');
 if(art){
  setStoryBackdrop(art);backdrop.classList.add('golden-ground-art');
  const camera=backdrop.querySelector('.story-camera'),subjects=art==='senet-field'?{'Elias Rook':22,Kade:37,'Mara Senet':60}:art==='golden-anchor-lintel'?{'Elias Rook':15,Kade:27,'Mara Senet':45}:{'Nell Ives':33,'Mara Senet':61};
  camera?.style.setProperty('--subject',(subjects[actor]||50)+'%');camera?.style.setProperty('--framing',1.065);
 }else{setBackdrop('');overlay.style.display='none'}
 const shortcut=(label,id)=>button(label,'expedition:'+id,'act');
 ui.className='hearth-meeting golden-visit'+(inspection?' golden-inspection':'');
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Golden Anchor</span><h1>'+goldenRooms[s.room].title+'</h1></div>'+button('Flight menu','pause','smallBtn')+'</header>'+
  (inspection?modelViewerControls():'')+'<section class="hearth-dialogue"><span class="eyebrow">'+esc(actor)+'</span><p>'+esc(line)+'</p><div class="actions">'+
  (key==='beacon'&&!s.ridge?shortcut('Check the ridge reflection','ridge'):'')+
  (inspection?shortcut(s.rakingLight?'Raise the work light':'Lower the work light','light'):'')+
  button(action[0],'expedition:'+action[1],'act primary','',inspection&&!s.rakingLight)+'</div></section>';
 if(inspection){counter.heading=.25;counter.tilt=.12;counter.zoom=1;mountViewer(senetPanelEntry);if(counter.view)counter.view.raking=!!s.rakingLight}
 if(!art)renderGoldenCanyon(s);
 ensurePadFocus();AudioDeck.speak(line,actor);save();
}
function goldenAction(action){
 const m=p.mission,s=m.goldenVisit,key=goldenCue(),stop=goldenStops[key];
 if(s.briefing){
  if(action!=='depart')return;
  m.escapeCollar=true;p.senetPrint=true;delete m.goldenVisit;delete m.quillLine;
  progressStage();launch();return;
 }
 if(key==='beacon'&&action==='ridge'&&!s.ridge){s.ridge=true;s.time=0;showGoldenScene();return}
 if(key==='panelCut'&&action==='light'){
  s.rakingLight=!s.rakingLight;if(counter.view)counter.view.raking=s.rakingLight;
  ui.querySelector('[data-action="expedition:light"]').textContent=s.rakingLight?'Raise the work light':'Lower the work light';
  ui.querySelector('[data-action="expedition:trace"]').disabled=!s.rakingLight;
  viewerFrame(0);save();return;
 }
 if(action!==(stop?.[1]||'next')||key==='panelCut'&&!s.rakingLight)return;
 if(key==='panelCut')recordObservation('artifact',senetPanelEntry.id,senetPanelEntry.name,'Read the lintel with Mara Senet');
 if(key==='rackCall'&&p.senetPanels!=='aboard'){p.senetPanels='aboard';log('Golden Anchor · two research panels secured to the service rails.');sound('dock')}
 if(key==='trenchReply'||key==='shock')sound('explosion',{size:65});
 if(key==='rackRelease'){
  s.briefing=true;AudioDeck.stopVoice();
  log('Golden Anchor · Nell counted all eight workers aboard. Senet is carrying her field print.');goldenEscapeBrief();return;
 }
 if(key==='beacon')s.travel=Math.max(s.travel||0,525);
 if(key==='canyonGear')s.travel=895;
 if(m.quillLine+1===goldenLines().length){s.room=s.room==='canyon'?'trench':'pad';m.quillLine=0}
 else m.quillLine++;
 s.time=0;showGoldenScene();
}
function updateGoldenScene(dt){
 const s=p.mission.goldenVisit,key=goldenCue();
 if(s.briefing)return;
 s.time+=dt;
 if(s.room==='canyon'&&key!=='beacon'){
  const inbound=p.mission.quillLine<4,remaining=895-(s.travel||0);
  const speed=inbound?Math.max(2,Math.min(32,(555-(s.travel||0))*.15)):Math.min(47,Math.max(2,remaining*.41));
  s.travel=Math.min(895,(s.travel||0)+dt*speed);s.shotTime+=dt;worldClock+=dt;renderGoldenCanyon(s);
 }
 if(key==='panelCut')viewerFrame(dt);
 const line=quillTalk[key][1];
 if(!goldenStops[key]&&s.time>=Math.max(3.5,line.length*.065)&&!AudioDeck.isSpeaking())goldenAction('next');
}
function renderGoldenCanyon(s){
 const last=895,z=s.travel||0;
 // Hold at the search and landing fixes while the pilot works the receiver or disembarks.
 const course=d=>26*Math.sin(d/180),alt=d=>1.91+Math.max(0,last-d)*.095;
 const pose=(d,slot)=>{
  const park=smoothStep(clamp((d-725)/170,0,1)),x=course(d)+slot;
  return {pos:[x,alt(d)+(slot?3*(1-park):0),d],basis:V.basis(Math.atan2(26/180*Math.cos(d/180),1)*(1-park),-.085*(1-park),.09*Math.sin(d/170)*(1-park))};
 };
 const pilot=pose(z,-5),wing=pose(Math.min(last,z+20),17),at=V.mix(pilot.pos,wing.pos,.32);
 const sweep=Math.sin(s.shotTime*.07),park=z>=last;
 const eye=V.add(at,V.mix([-26+sweep*5,8,-44],[34+sweep*5,11,-33],smoothStep(clamp((z-455)/175,0,1))));
 const r=renderer;r.fog=null;r.spaceDust=null;
 r.begin(lookAt(eye,V.add(at,[0,1,6]),.91),'art/sky-golden-canyon.webp','#e4b58f',prefs.quality);
 r.mesh('golden-canyon-strata',()=>Landmarks.goldenCanyon(!!r.gl),[0,0,0],20,null,12,'#ffffff','art/material-canyon.webp');
 r.mesh('golden-canyon-bluff',Landmarks.goldenBluff,[course(last),0,last],20,null,12,'#ffffff','art/material-canyon.webp');
 r.mesh('golden-canyon-pad',Landmarks.goldenPad,[course(last),0,last],1,null,9);
 for(let i=0;i<8;i++)for(const side of [-1,1]){
  const pt=[course(last)+side*30,1.05,last-84+i*17];r.glow(pt,'#ffd99a',1+.55*Math.max(0,Math.cos(i*.7-s.shotTime*2)));
 }
 drawShip(6,wing.pos,pilotHullScale,wing.basis,null,park?0:.8,r);
 drawShip(ship().model,pilot.pos,pilotHullScale,pilot.basis,ship().livery||null,park?0:.9,r);
 const gear=smoothStep(clamp((z-768)/95,0,1));
 for(const hull of [wing,pilot])drawCustodyGear(hull.pos,hull.basis,gear);
 renderPlayerEquipment({pos:pilot.pos,direction:pilot.basis});
 r.finish();
}

// Departure orders are available while docked and remain readable until the pilot launches.
function goldenEscapeBrief(){
 const pos=(x,z)=>[250+x*.0047,138+z*.0047],lanes=riftLanes.map(lane=>
  '<polyline points="'+lane.rings.map(([x,z])=>pos(x,z).join(',')).join(' ')+'" fill="none" stroke="#7da6ab" stroke-width="2"/>').join('');
 const ports=riftPorts.filter(([id])=>!id.startsWith('hole:')).map(([id,x,z])=>{
  const [cx,cy]=pos(x,z),here=id==='Sprague',label=here?'Golden Anchor':id==='Freeport 1'?'Glass Anchor':'';
  return '<circle cx="'+cx+'" cy="'+cy+'" r="'+(here?6:3)+'" fill="'+(here?'#ffc57c':'#a8cfd0')+'"/>'+
   (label?'<text x="'+(cx+10)+'" y="'+(cy+4)+'" fill="#f4e5cb" font-size="14">'+label+'</text>':'');
 }).join('');
 setStoryBackdrop('golden-anchor-loading-cut');ui.className='hearth-meeting golden-visit golden-briefing';
 ui.innerHTML='<article class="leftcard section border-brief"><span class="eyebrow">Rift-3 · Mission briefing</span><h2>Escape from Golden Anchor</h2>'+
  '<svg viewBox="0 0 500 300" role="img" aria-label="Golden Anchor and Glass Anchor on the Rift-3 trade-lane chart">'+lanes+ports+'</svg>'+
  '<p>The Directorate has found the excavation. Get Doctor Senet and her crew clear of the planet. Their freighter has eight passengers. The two research panels are aboard your ship.</p>'+
  '<p><b>Expected contact</b> · Armed ships above the landing ring<br><b>Reward</b> · Survival</p>'+
  button('Continue to launch','expedition:depart','act primary')+'</article>';
 ensurePadFocus();save();
}
