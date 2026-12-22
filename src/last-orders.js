'use strict';

// The two recorder clocks disagree. Both ships received the same hourly
// signal, so the pilot can align the tracks without perfect pitch.
const lastOrdersLines={
 offer:'See the two rings on the brass? My parents used to play a tune on the rims of their glasses. They even played it over the radio on my birthday.',
 take:'Mum flew on the survey ship. Dad was aboard the Red Ledger. If you can read the cabin recorders, bring me the bits just after the hour.',
 first:'That’s her. She dipped a finger in my drink once and told me it was bad luck to wipe the rim.',
 second:'He always filled his glass too high. He had to take a sip to get the first note right.',
 mix:'They kept different time out in the dust. Find the hour signal on both tracks. See if you can get the two of them playing together.',
 ready:'There. I kept trying to hum both parts. Will you pick a time for us to play it here?',
 dawn:'First light, then. I’ll leave the doors open so the greenhouse crew can hear it on their way in.',
 close:'Last orders. I’ll get the pilots to turn their sets down for a minute.',
 harvest:'One of the girls from the greenhouse came in with two little jars of water. She got the first four notes before I’d even poured her tea.',
 night:'We had a whole table of hunters here last night. When the tune finished, every one of them slid a glass back to me.'
};

const orderTracks=[
 {key:'east',name:'Gannet Survey',field:'Sedge Sound',signal:5,score:[[2,76],[4,79],[5,81],[6,83],[9,81],[10,79],[12,76],[14,74]]},
 {key:'south',name:'Red Ledger',field:'Reedmarsh',signal:8,score:[[2,60],[5,64],[6,67],[8,62],[10,64],[12,60],[13,64],[14,55]]}
];
const orderStep=.4,orderColumns=27;
function orderPilot(){
 return p.system==='Omicron Theta'&&(p.slot==='free'||p.slot==='classic'&&p.chapter>=13);
}
function orderHull(track){
 return world.find(e=>e.kind==='wreck'&&e.outerWreck&&!e.dead&&e.name===track.name);
}
function ordersAtBar(){
 return orderPilot()&&atQuietHollow()&&residentVisit()?.selected===quietResidents[0].id&&
  (p.lastOrders||orderTracks.every(orderHull));
}
function orderMissing(){return orderTracks.filter(t=>!p.lastOrders?.[t.key])}
function orderRoute(){
 if(!orderPilot()||!p.lastOrders||p.lastOrders.ending)return [];
 const missing=orderMissing();
 return [...missing.map(t=>t.key),...(missing.length<2?['bar']:[])];
}
function orderNav(){
 const route=orderRoute();
 const back=route.length===1?'Quiet Hollow · Oren':'Quiet Hollow · Repairs';
 return route.map(key=>button(key==='bar'?back:orderTracks.find(t=>t.key===key).name+' · Recorder',
  'glass:'+key,'receiver-open',key==='bar'&&route.length>1?'Quiet Hollow · Repairs and playback with Oren':'')).join('');
}
function orderScanTrack(e){
 if(!p.lastOrders||p.lastOrders.ending||!orderPilot()||!e?.outerWreck)return;
 return orderMissing().find(t=>orderHull(t)===e);
}
function orderScanRange(e){return Math.min(650,discoveryRange(e))}
function scanOrderTrack(e){
 const track=orderScanTrack(e);if(!track)return false;
 const range=orderScanRange(e);
 if(dist(flight.pos,e.pos)>range){
  notify('Cabin recorder · close to '+Math.floor(range)+' m and scan again');return true;
 }
 p.lastOrders[track.key]=true;
 rememberLocation(e);observeContact(e,'Cabin recorder');
 const next=orderMissing()[0];
 log('Last orders · '+e.name+' · '+orderNotes());
 sound('scan');save();
 notify('Cabin track saved · Controls → Nav → '+(next?next.name:'Quiet Hollow · Oren'),6000);
 return true;
}
function orderNotes(){
 const s=p.lastOrders;
 if(!s)return '';
 if(s.taught)return s.ending==='dawn'?'The apprentices played the low part on jam jars. Oren tried to put the jam back in one. A girl took it off him halfway through the second verse.':'I taught the watch four clicks from the high part. The next ship in answered with the low part on its running lights.';
 if(encoreOpen(s))return s.ending==='dawn'?'The greenhouse crew has the jars. Oren wants me to show them the low part at the Quiet Hollow bar.':'The night watch wants a cue for Oren’s duet. I can mark the beats at the Quiet Hollow bar.';
 if(s.encore)return s.ending==='dawn'?'The greenhouse apprentices are learning both parts on jam jars.':'A tableful of hunters bought Oren a drink. He kept the glasses.';
 if(s.ending)return 'Oren plays his parents’ duet at '+(s.ending==='dawn'?'first light.':'closing time.')+' He let me keep a spare player. It’s in my notebook under Artifacts. I’ll ask how it went next time I land at Quiet Hollow.';
 const missing=orderMissing();
 if(!missing.length)return 'I have both halves of Oren’s birthday song. '+(s.mixed?'We need to pick a time to play it.':'We can line up the hour signals.')+' Find Oren Pell at the Quiet Hollow bar.';
 const intro=missing.length===1?'I can play the '+(s.east?'Gannet Survey':'Red Ledger')+' track for Oren at the Quiet Hollow bar and repair the ship before I go back for the other glass.':'Oren Pell wants the song his parents played on two glasses. I can dock for repairs between scans.';
 return intro+' In Hollow Lantern open Controls → Nav and plot '+missing.map(t=>t.name+' in '+t.field).join(' and ')+'. Scan within 650 m. Both clouds eat through the hull. Pack nanobots and use them before the return leg.';
}
function orderLog(){
 return p.lastOrders?'<section class="section"><h2>Last orders</h2><p>'+esc(orderNotes())+'</p></section>':'';
}
function orderStage(){
 const s=p.lastOrders;
 if(!s)return 'offer';
 if(s.ending)return !s.encore?s.ending:s.ending==='dawn'?'harvest':'night';
 if(s.mixed)return 'ready';
 return s.east&&s.south?'mix':s.east?'first':s.south?'second':'take';
}
function orderSignal(t,s){return t.signal+(t.key==='south'?s.trim:0)}
function orderAligned(s){return orderTracks.every(t=>orderSignal(t,s)===orderTracks[0].signal)}
function orderLead(s){
 // Start the listener a beat before the first sound. The play head uses
 // the same cut, including when a single late track is auditioned.
 return Math.min(...orderTracks.filter(t=>s[t.key]).map(t=>orderSignal(t,s)+(s.mixed?t.score[0][0]:0)))-1;
}
function orderScore(s){
 const events=[],lead=orderLead(s);
 for(const t of orderTracks){
  if(!s[t.key])continue;
  const zero=orderSignal(t,s)-lead,pan=t.key==='east'?-.43:.43;
  if(!s.mixed)events.push({at:(zero+.5)*orderStep,pan,signal:true});
  for(const [beat,note] of t.score)events.push({at:(zero+beat+.5)*orderStep,pan,note});
 }
 return events;
}
function orderButton(text,key,disabled=false){
 return button(text,'glass:'+key,'act','',disabled);
}
function orderMixer(s){
 const adjusting=s.east&&s.south&&!s.mixed;
 const tracks=orderTracks.filter(t=>s[t.key]).map(t=>{
  const signal=orderSignal(t,s);
  const notes=t.score.map(([i,n])=>'<i style="--x:'+(signal+i)+';--y:'+(n-55)+'"></i>').join('');
  return '<span data-track="'+t.key+'">'+t.name+' · signal '+(signal+1)+'</span><div class="glass-roll" aria-hidden="true">'+
   '<b style="--x:'+signal+'"></b>'+notes+'</div>';
 }).join('');
 const lead=orderLead(s);
 return '<section class="glass-player" style="--slots:'+orderColumns+';--start:'+lead+';--travel:'+((orderColumns-lead)*orderStep)+'s">'+tracks+
  '<div class="glass-controls">'+(adjusting?'<p role="status">'+(s.miss?'Two chimes. Try '+(orderSignal(orderTracks[1],s)<orderTracks[0].signal?'Later.':'Earlier.'):
   orderAligned(s)?'One chime. Set timing to keep it.':'Move Red Ledger to line up the amber marks.')+'</p>'+
   '<div class="actions">'+orderButton('Earlier','early',s.trim<=-4)+orderButton('Later','late',s.trim>=4)+orderButton('Set timing','set')+'</div>':'')+
  '<div class="actions">'+orderButton(s.mixed?'Play duet':s.east&&s.south?'Listen together':'Play track','play')+orderButton('Stop','stop')+'</div></div></section>';
}
// A return to the same counter, with the notes taken directly from the
// two recovered recordings. Both requests work by ear or by the marks
// on the strip. There is no wall-clock reaction test.
function orderLesson(s){
 const dawn=s.ending==='dawn',score=orderTracks[dawn?1:0].score.slice(0,4);
 const pitches=[...new Set(score.map(([,note])=>note))].sort((a,b)=>a-b);
 const answers=score.map(([beat,note],i)=>dawn?pitches.indexOf(note)+1:beat-(score[i-1]?.[0]||0));
 const count=s.lesson||0;
 return {dawn,score,pitches,answers,count};
}
function encoreOpen(s){
 return !!(s?.ending&&s.encore&&s.mixed&&s.east&&s.south&&!s.taught);
}
function orderRehearsal(s){
 if(!encoreOpen(s))return '';
 const {dawn,answers,count}=orderLesson(s);
 const title=dawn?'The greenhouse band':'Four clicks on the hour';
 const aim=dawn?'Match the low part on the four jars. The higher the note on the strip, the higher the jar number. Jar 1 is lowest.':
  'The night watch can only key the transmitter. Read the four flashes after the hour. Count beats from the chime to the first flash, then from flash to flash. Each dot adds one beat.';
 const cues=answers.map((v,i)=>'<li class="'+(i<count?'done':i===count?'next':'')+'"'+(i===count?' aria-current="step"':'')+'>'+
  (dawn?'<span class="jar-pitch" role="img" aria-label="Pitch '+v+' of 4" style="--pitch:'+v+'"></span>':
   '<span role="img" aria-label="'+v+(v===1?' beat':' beats')+'">'+'•'.repeat(v)+'</span>')+'</li>').join('');
 const feedback=s.missed?(dawn?'Listen for a '+(s.missed>answers[count]?'lower':'higher')+' note.':'That click came too '+(s.missed>answers[count]?'late':'early')+'.')+' Try the highlighted mark again.':
  count?'Keep going. '+count+' of 4 matched.':'Start with the first mark.';
 return '<section class="glass-lesson"><h3>'+title+'</h3><p>'+aim+'</p><ol aria-label="Reference phrase">'+cues+'</ol>'+
  '<p role="status">'+feedback+'</p><div class="actions">'+[1,2,3,4].map(v=>orderButton(dawn?'Jar '+v:v+(v===1?' beat':' beats'),'tap/'+v)).join('')+
  orderButton(dawn?'Hear low part':'Hear the clicks','phrase')+'</div></section>';
}
function playOrderLesson(s,k){
 const {dawn,score,pitches,answers,count}=orderLesson(s);
 const note=(at,n)=>dawn?{at,note:n,pan:.43}:{at,signal:true,pan:-.43};
 orderTransport('stop');
 if(k==='phrase'){
  sound('glass-song',{events:[{at:0,signal:true,pan:0},...score.map(([beat,n])=>note(beat*orderStep,n))]});
  return;
 }
 const v=Number(k.slice(4));
 if(v!==answers[count])s.missed=v;
 else{
  delete s.missed;
  s.lesson=count+1;
  if(s.lesson===answers.length){
   s.taught=true;
   log('Last orders · '+orderNotes());
  }
 }
 save();
 const card=$('.glass-lesson');
 if(s.taught||!card)stationPage('bar');
 else card.outerHTML=orderRehearsal(s);
 if(s.taught){
  orderTransport('play');
  $('.glass-result')?.scrollIntoView?.({block:'start'});
 }else{
  setFocusAction('glass:'+k);
  sound('glass-song',{events:dawn?[note(0,pitches[v-1])]:[note(0),note(v*orderStep)]});
 }
}
function orderPanel(){
 const s=p.lastOrders;
 const controls=!s?'<p>Scan two wrecks in radioactive dust and bring the song back here. Stock up on nanobots first. You can repair between flights. No deadline or cargo space needed.</p>'+orderButton('Take both bearings','take'):
  !s.mixed?(orderMissing().length?'<p>'+esc(orderNotes())+'</p>':''):s.ending?'<p class="glass-result">'+esc(orderNotes())+'</p>':
  '<p>When should the bar play the duet?</p><div class="actions">'+orderButton('First light','dawn')+orderButton('Last orders','close')+'</div>';
 return '<article class="leftcard glass-desk"><span class="eyebrow">Oren Pell · Quiet Hollow</span><h2>Last orders</h2>'+
  '<div class="glass-layout"><div class="glass-machine">'+modelViewerControls('Pell · Two channels')+'</div><div><p>“'+lastOrdersLines[orderStage()]+'”</p>'+controls+(s?orderRehearsal(s):'')+orderLaunchChoices()+(s&&(s.east||s.south)?orderMixer(s):'')+
  '<div class="actions">'+(prefs.voice?orderButton('Replay Oren','voice'):'')+orderButton('Back to the bar','back')+'</div></div></div></article>';
}
function orderTransport(key){
 AudioDeck.stopConversation();
 const rig=counter.view?.key===glassDeckId&&counter.view.rig;
 const player=$('.glass-player');
 if(rig)delete rig.started;
 player?.classList?.remove('playing');
 if(key!=='play')return;
 const events=orderScore(p.lastOrders);
 sound('glass-song',{events});
 if(rig&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  rig.from=rig.phase;rig.events=events;rig.duration=(orderColumns-orderLead(p.lastOrders))*orderStep;rig.started=instrumentTime();
 }
 if(player?.classList){
  player.scrollIntoView?.({block:'nearest'});
  void player.offsetWidth;player.classList.add('playing');
 }
}
// The bartender's bearings are optional. Use the normal chart target and
// flight controls so selecting another contact immediately returns the helm.
function orderLaunchChoices(){
 if(p.mission||!orderPilot()||!atQuietHollow()||!p.lastOrders||p.lastOrders.ending)return '';
 const missing=orderMissing();
 if(!missing.length)return '';
 return '<div class="actions">'+missing.map(t=>{
  const selected=p.launchTarget===t.name;
  return orderButton((selected?'Launch target · ':'Select for launch · ')+t.name,'launch/'+t.key,selected);
 }).join('')+'</div>';
}
function orderLanding(){
 if(!atQuietHollow()||!orderPilot()||!p.lastOrders||p.mission)return '';
 if(encoreOpen(p.lastOrders))return '<article class="leftcard section"><h2>Last orders · An encore</h2><p>'+esc(orderNotes())+'</p>'+orderButton('Visit Oren at the bar','visit')+'</article>';
 if(p.lastOrders.ending)return '';
 const missing=orderMissing();
 const line=!missing.length?(p.lastOrders.mixed?'Choose when to play the duet.':'Both tracks saved. Line up the hour signals at the bar.'):
  (missing.length===1?'One track saved. Play it at the bar. ':'')+'Check repairs and nanobots before flying into the dust.';
 return '<article class="leftcard section"><h2>Last orders · Oren Pell</h2><p>'+esc(line)+'</p>'+
  orderButton('Visit Oren at the bar','visit')+orderLaunchChoices()+'</article>';
}
function orderFlightGuide(){
 const s=p.lastOrders;
 if(!s||s.ending||!orderPilot()||p.mission||p.port||routeEnd||mode!=='flight'||warp||transit||
    flight.sequence||flight.dockingWait||flight.berthQueued||flight.gateQueued||heldDockOrder()||flight.autoMode==='formation')return;
 const e=target();
 if(!e?.outerWreck||flight.localCourse&&flight.localCourse.destination!==e.id||flight.auto&&flight.auto!==e.id)return;
 const track=orderTracks.find(t=>orderHull(t)===e);
 if(!track)return;
 const action=(label,key)=>({label,action:'glass:helm/'+e.id+'/'+key});
 const hazard=radiationReading(),warning=hazard.loss?radiationRate(hazard.loss)+' hull/min':'Radioactive dust';
 if(!s[track.key]){
  const range=orderScanRange(e),d=dist(flight.pos,e.pos),near=d<=range;
  return {title:track.name+' · '+displayDistance(d),hint:(near?'O · Copy cabin track':'Scan within '+Math.floor(range)+' m')+' · '+warning,
   control:near?action('Copy cabin track','scan'):flight.auto===e.id?null:action('Approach recorder',track.key)};
 }
 const other=orderMissing()[0],home=laneRoutePort('Freeport 9');
 const repairs=other&&p.hull<maxHull()*.6&&home&&canRouteToBerth(home);
 const title=other?track.name+' · track saved':'Both tracks saved';
 if(other&&!repairs)return {title,hint:warning+' · Nav → Quiet Hollow for repairs',control:action('Plot '+other.name,other.key)};
 return {title,hint:repairs?'Hull low · Repair before '+other.name:'Quiet Hollow · Play the duet with Oren',
  control:home&&canRouteToBerth(home)?action('Return to Quiet Hollow','bar'):null};
}
function orderAction(k){
 if(mode==='flight'){
  if(k.startsWith('helm/')){
   if(orderFlightGuide()?.control?.action!=='glass:'+k)return;
   k=k.split('/')[2];
   if(k==='scan'){scanTarget();return}
  }else if(flight.consolePage!=='Nav')return;
  if(warp||transit||!orderRoute().includes(k))return;
  const berth=k==='bar',e=berth?laneRoutePort('Freeport 9'):orderHull(orderTracks.find(t=>t.key===k));
  if(!e||!chartContactVisible(e)||berth&&!canRouteToBerth(e)){notify('Check the chart and local clearance.');return}
  setConsolePage('close');focusId=e.id;plotLocalCourse(e,berth);return;
 }
 if(mode==='menu'&&page==='notebook'&&counter.view?.key===glassDeckId&&p.lastOrders?.ending){
  if(k==='play'||k==='stop')orderTransport(k);
  return;
 }
 if(mode==='station'&&atQuietHollow()&&orderPilot()&&p.lastOrders&&(!p.lastOrders.ending||encoreOpen(p.lastOrders))&&!p.mission){
  if(k==='visit'&&lastPortTab==='concourse'){
   stationPage('bar');quietBarAction('talkresident',quietResidents[0].id);orderAction('ask');return;
  }
  if(k.startsWith('launch/')&&(lastPortTab==='concourse'||lastPortTab==='bar'&&ordersAtBar()&&residentVisit().glasses)){
   const track=orderMissing().find(t=>k==='launch/'+t.key);
   if(!track||!orderHull(track))return;
   cancelMailCourses();routeEnd=null;p.launchTarget=track.name;save();stationPage(lastPortTab);
   notify('Launch target · '+track.name);return;
  }
 }
 if(mode!=='station'||lastPortTab!=='bar'||!ordersAtBar())return;
 const visit=residentVisit(),s=p.lastOrders;
 if(visit.glasses&&['stop','voice','early','late','set'].includes(k))orderTransport('stop');
 if(k==='ask')visit.glasses=true;
 else if(!visit.glasses)return;
 else if(encoreOpen(s)&&(k==='phrase'||/^tap\/[1-4]$/.test(k))){playOrderLesson(s,k);return}
 else if(k==='back'){quietBarAction('residentleave');return}
 else if(k==='voice'){AudioDeck.playConversation('Oren Pell',[lastOrdersLines[orderStage()]]);return}
 else if(k==='stop')return;
 else if(!s){
  if(k!=='take')return;
  for(const t of orderTracks)rememberLocation(orderHull(t),'Oren Pell',true);
  if(!p.mission&&!routeEnd&&!p.launchTarget)p.launchTarget=orderTracks[0].name;
  p.lastOrders={trim:0};log('Last orders · '+orderNotes());
 }else if(k==='play'&&(s.east||s.south)){
  orderTransport(k);return;
 }else if(s.mixed&&!s.ending&&(k==='dawn'||k==='close')){
  recordObservation('artifact',glassDeckId,'Pell’s two-channel player','Quiet Hollow · Bar');
  s.ending=k;s.arrival=p.quietBarArrivals;log('Last orders · '+orderNotes());
 }else if(!s.mixed&&s.east&&s.south&&['early','late','set'].includes(k)){
  if(k==='set'){
   s.mixed=orderAligned(s);s.miss=!s.mixed;
   if(s.mixed)log('Last orders · '+orderNotes());
  }else{
   s.trim=clamp(s.trim+(k==='early'?-1:1),-4,4);s.miss=false;
  }
  save();
  if(!s.mixed){
   const player=$('.glass-player');
   if(player){
    player.outerHTML=orderMixer(s);
    $('.glass-player')?.scrollIntoView?.({block:'nearest'});
   }
   setFocusAction('glass:'+k);return;
  }
 }else return;
 save();stationPage('bar');
 $(encoreOpen(p.lastOrders)?'.glass-lesson':'.glass-desk')?.scrollIntoView?.({block:'start'});
 AudioDeck.playConversation('Oren Pell',[lastOrdersLines[orderStage()]]);
}

// A pair of independent optical discs set into Oren's brass drip tray.
// The black heads stay on the frame. The engraved scales turn below.
const glassDeckId='pell-counter-player',glassDeckAngle={heading:.28,tilt:.84,spin:false,zoom:1.13};
function buildGlassDeck({mesh,box,tube,shade,grow},disc){
 const m=mesh(),tau=2*Math.PI,rand=grow(7132);
 const brass='#ce9953',edge='#ffdb8a',walnut='#582d1c',ebony='#17191b',steel='#a1b1ac',jade='#2a5855';
 const plate=(x,z,y,h,r,c,n=48,e=0)=>tube(m,[x,y,z],[x,y+h,z],r,r,c,n,e);
 if(disc===3||disc===4){
  box(m,[0,0,0],[.026,.004,.092],disc===3?'#81fbdc':'#ffb764',.92);
  return m;
 }
 function stud(x,y,z,r){
  plate(x,z,y,.016,r,steel,12);
  box(m,[x,y+.017,z],[r*1.45,.003,r*.26],ebony,0,rand()*tau);
 }
 if(disc){
  plate(0,0,0,.036,.389,brass,80);
  plate(0,0,.036,.012,.378,ebony,80);
  for(let i=0;i<13;i++)plate(0,0,.048+i*.001,.0012,.338-i*.014,shade(i%2?'#657874':'#344442',.9+rand()*.16),64);
  for(let i=0;i<60;i++){
   const a=i*tau/60,l=i%5?.012:.026;
   box(m,[.359*Math.sin(a),.049,.359*Math.cos(a)],[.007,.002,l],i%5?steel:edge,0,a);
  }
  plate(0,0,.062,.007,.163,edge);
  plate(0,0,.069,.008,.151,disc===1?jade:'#7d3523');
  plate(0,0,.077,.008,.086,ebony,28);
  for(let i=0;i<3;i++){
   const a=tau*i/3;
   plate(.119*Math.sin(a),.119*Math.cos(a),.077,.006,.019,brass,12);
  }
  box(m,[0,.069,.246],[.012,.004,.157],disc===1?'#97ffe5':'#ffce7b',.62);
  return m;
 }
 box(m,[0,-.093,0],[2.28,.244,1.24],walnut);
 box(m,[0,-.188,0],[2.31,.045,1.27],ebony);
 box(m,[0,-.156,0],[2.315,.018,1.276],brass);
 box(m,[0,.032,0],[2.31,.048,1.27],brass);
 box(m,[0,.058,0],[2.268,.02,1.221],jade);
 for(let i=0;i<42;i++){
  const x=(rand()-.5)*2.08;
  box(m,[x,-.123+.133*rand(),.6205],[.04+rand()*.17,.0015,.002],shade(walnut,.68+rand()*.8));
 }
 for(const side of [-1,1]){
  const x=.51*side,z=-.056;
  for(const end of [-1,1]){
   plate(1.01*side,.51*end,-.264,.052,.081,ebony,16);
   stud(1.068*side,.068,.55*end,.026);
  }
  // Three worn concentric rings, with a witness mark scratched in the lip.
  plate(x,z,.069,.026,.452,'#684732',80);
  plate(x,z,.095,.008,.444,edge,80);
  plate(x,z,.103,.009,.435,brass,80);
  plate(x,z,.112,.004,.411,ebony,80);
  plate(x,z,.116,.094,.052,brass,24);
  stud(x,.21,z,.041);
  // Pick-up stanchion, arm and ceramic reader above the outer cut.
  const post=side*.986;
  plate(post,z-.22,.069,.164,.061,ebony,24);
  plate(post,z-.22,.233,.014,.068,brass,24);
  tube(m,[post,.217,z-.22],[x+side*.274,.217,z+.049],.019,.019,steel,12);
  box(m,[x+side*.274,.213,z+.049],[.076,.056,.092],ebony);
  box(m,[x+side*.274,.243,z+.049],[.053,.007,.068],brass);
  for(let i=0;i<7;i++)box(m,[side*(.28+i*.069),.075,.485],[.036,.012,.109],ebony);
  plate(.85*side,.461,.068,.056,.087,ebony,28);
  plate(.85*side,.461,.124,.013,.079,brass,28);
  stud(.85*side,.137,.461,.049);
  box(m,[side*1.14,-.065,0],[.034,.17,.93],shade(walnut,1.33));
 }
 for(let i=-2;i<=2;i++)box(m,[i*.081,.089,.485],[.067,.044,.082],i===0?'#c75b37':edge);
 return m;
}
function glassDeckModel(r){
 const rig={phase:0},discs=[Landmarks.glassDeck(1),Landmarks.glassDeck(2)];
 function place(emit){
  discs.forEach((disc,i)=>{
   const spin=p.lastOrders?.[orderTracks[i].key]?rig.phase:0;
   emit(glassDeckId+'-'+i,disc,[i?-.51:.51,.118,-.056],1,V.basis(spin+(i?(p.lastOrders?.trim||0)*Math.PI/30:0)),35);
  });
 }
 return {key:glassDeckId,mesh:Landmarks.glassDeck(0),mode:35,desk:true,depthTest:true,fitOrbit:true,fov:.42,rig,
  inspectionParts:place,extra(){
   if(rig.started!=null){
    const elapsed=Math.min(rig.duration,(instrumentTime()-rig.started)*.001);
    rig.phase=rig.from+elapsed*Math.PI*.95;
    for(const side of [-1,1]){
     let level=0;
     for(const event of rig.events){
      if(event.pan*side>0||event.at>elapsed)continue;
      level=Math.max(level,(event.signal?4:7)*Math.exp((event.at-elapsed)*4));
     }
     const id=side>0?3:4;
     for(let i=0;i<Math.round(level);i++)r.mesh(glassDeckId+'-'+id,Landmarks.glassDeck(id),[side*(.28+i*.069),.083,.485],1,null,35);
    }
    if(elapsed>=rig.duration)delete rig.started;
   }
   place((...args)=>r.mesh(...args));
  }};
}
