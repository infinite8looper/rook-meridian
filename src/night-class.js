'use strict';

// The university lends the night school its old sky plates. This class
// takes place after the public house interview, or on an independent pilot.
const nightClassLines={
 hello:'Mind that box under your stool. The university put a price on the glass. I had to sit down when I saw it.',
 again:'I put your stool back. Someone had it up on the table trying to reach a moon.',
 work:'I used to clean the observatory. One night the lecturer called in sick. I still had the key.',
 wick:'You’ve seen that chair at Wick Sound? I made the cushion. Mara wrote to say the buttons hurt.',
 lesson:'Two pictures of the same sky, one winter apart. A star went out between them. Can you find it for my night class?',
 careless:'Somebody put the second plate in loose. Move the blue stars over the gold ones. Use the three bright pairs at the edges.',
 early:'See the two points by your thumb? Both stars are still there. Try the other windows.',
 scratch:'That mark comes and goes when I turn the lamp. It’s a scratch in the glass.',
 right:'There it is. Every year somebody tells me the telescope must have broken. Then they ask where the light went.',
 end:'The last class left a blank line under the picture. What should I have the next lot look for?',
 before:'I’ll dig out the oldest box. There might be a picture from before it lit up.',
 after:'All right. We’ll leave the camera on that patch of sky till morning.',
 dawn:'You were right to send us back to the stacks. A little girl found the first glimmer in a photograph of somebody else’s comet.',
 echo:'We kept the shutter open for six nights. There’s a ring of dust round the place. Light’s still getting out to it.',
 pencil:'One of the cleaners has asked for a key. I told her to bring a pencil.'
};

function nightClassState(){
 const s=p.nightClass;
 if(s&&['fit','read','choose','before','after','dawn','echo'].includes(s.phase)&&
    [s.x,s.y].every(n=>Number.isInteger(n)&&Math.abs(n)<=3)&&
    [0,1,2].includes(s.window))return s;
}
function nightClassAvailable(){
 return p.wickDestroyed||breakfastPilot();
}
function nightClassSpeech(){
 const s=nightClassState(),l=nightClassLines;
 if(!s)return nightClassAvailable()?[p.wickDestroyed?l.wick:l.work,l.lesson]:[l.work];
 if(s.phase==='fit')return [l.careless];
 if(s.phase==='read')return s.miss?[l[s.miss]]:[];
 if(s.phase==='choose')return [l.right,l.end];
 if(s.phase==='before'||s.phase==='after')return [l[s.phase]];
 return [l[s.phase],l.pencil];
}
function nightClassReturn(arrival){
 const s=nightClassState();
 if(s?.proof&&['before','after'].includes(s.phase)&&arrival>s.arrival){
  s.phase=s.phase==='before'?'dawn':'echo';
  log('One light less · Ruth has news from the observatory at Scholar’s Reach.');
 }
}
function nightPlateNote(){
 const s=nightClassState();if(!s)return '';
 if(['dawn','echo'].includes(s.phase)&&!s.told)return 'Ruth left a note on my landing slip. She has news from the observatory. Meet her at the university bar.';
 const memory=p.wickDestroyed?' The chair survived ten years by that window. The cushion was Ruth’s.':' Ruth taught her first class because she was the one with the key.';
 const notes={
  fit:'The second plate slipped in its frame. I need to move the blue image onto the gold one.',
  read:'The guide stars line up. Which window lost a star between winters?',
  choose:'Window '+('ABC'[s.window])+' went dark. Ruth wants a question for the next class.',
  before:s.proof?'I have the comet plate. Back to Ruth at the university bar.':classSources.before.request,
  after:s.proof?'Six nights in the lid of a box. Back to Ruth at the university bar.':classSources.after.request,
  dawn:'A girl found the star coming to life in a photograph of a comet. I’d have cropped it out.',
  echo:'They found the last of the light on a ring of dust. Six nights for one more look.'
 };
 return notes[s.phase]+memory;
}
function nightClassLog(){
 if(!nightClassState())return '';
 const next=nightClassDestination();
 return '<article class="section"><h3>One light less</h3><p>Ruth Denby · University public house · Scholar’s Reach</p><p>'+esc(nightPlateNote())+'</p>'+
  button('Inspect the plates','classplate:inspect','smallBtn')+
  (next?button('Show '+DisplayNames.text(next.name)+' on chart','classplate:locate','smallBtn'):'')+'</article>';
}
function nightPlateStars(){
 const roll=seeded('Denby / winter sky'),stars=[];
 for(let i=0;i<222;i++){
  const x=8+roll()*404,y=7+roll()*202,r=.28+roll()**4*1.24;
  if(y>51&&y<160&&Math.abs((x-15)%130-65)<52)continue;
  stars.push([x,y,r]);
 }
 for(const xy of [[49,34],[362,30],[207,184]])stars.push([...xy,3.6]);
 return stars;
}
function nightPlateField(s){
 const fit=s.phase==='fit',read=s.phase==='read',mode=read?s.light:'both';
 const points=nightPlateStars().map(([x,y,r])=>{
  const a=x.toFixed(1),b=y.toFixed(1);
  return '<circle cx="'+a+'" cy="'+b+'" r="'+r.toFixed(2)+'"/>'+
   (r<3?'':'<path d="M'+a+' '+b+'m-12 0h24m-12 -12v24" stroke="currentColor"/><circle cx="'+a+'" cy="'+b+'" r="8" opacity=".28"/>');
 }).join('');
 const layer=late=>{
  const color=late?'#70d8ff':'#ffbf69';
  let svg='<g fill="'+color+'" color="'+color+'" transform="translate('+(late?6*s.x:0)+' '+(late?6*s.y:0)+')"><use href="#class-sky"/>';
  for(let i=0;i<3;i++){
   const x=80+130*i;
   svg+='<circle cx="'+(x-17)+'" cy="117" r="2.3"/><circle cx="'+(x+12)+'" cy="83" r="1.7"/>';
   if(!late||i!==s.window)svg+='<circle cx="'+(x+10)+'" cy="111" r="4"/>';
   if(late&&i===(s.window+1)%3)svg+='<path d="M'+(x-18)+' 102l27 -11" stroke="currentColor" stroke-width="1.6"/>';
  }
  return svg+'</g>';
 };
 let marks='';
 if(!fit)for(let i=0;i<3;i++){
  const x=80+130*i;
  marks+='<rect x="'+(x-42)+'" y="62" width="84" height="79" rx="5"/><text x="'+x+'" y="160" stroke="none" fill="#fff7d6" font-size="15" text-anchor="middle">'+'ABC'[i]+'</text>';
 }
 return '<svg class="night-sky" viewBox="0 0 420 216" role="img" aria-label="Night school plate comparator. Gold is the first winter, blue the next.">'+
  '<defs><g id="class-sky">'+points+'</g></defs>'+(mode==='late'?'':layer(false))+(mode==='early'?'':layer(true))+
  '<g stroke="#a3b9ba" fill="none">'+marks+'</g></svg>';
}
function nightClassBody(){
 const s=nightClassState(),say=nightClassSpeech().map(line=>'<p>“'+esc(line)+'”</p>').join('');
 if(!nightClassAvailable()&&!s)return say;
 const act=(key,label,disabled=false)=>button(label,'classplate:'+key,'smallBtn','',disabled);
 let panel='',controls='';
 if(!s)controls=act('begin','Take the two plates');
 else if(s.phase==='fit'){
  panel=nightPlateField(s)+'<p class="small" role="status">Guide pairs apart · '+Math.abs(s.x)+' horizontal · '+Math.abs(s.y)+' vertical</p>';
  controls=act('left','← Left',s.x<=-3)+act('right','Right →',s.x>=3)+act('up','↑ Up',s.y<=-3)+act('down','↓ Down',s.y>=3);
 }else if(s.phase==='read'){
  panel='<p>Switch winters. Which window loses a round point of light? Ignore the scratch.</p>'+nightPlateField(s);
  controls=act('early','First winter',s.light==='early')+act('late','Next winter',s.light==='late')+act('both','Both',s.light==='both')+
   '</div><div class="actions">'+[0,1,2].map(i=>act('mark'+i,'Window '+'ABC'[i])).join('');
 }else if(s.phase==='choose')controls=act('before','When did it first shine? · Slate Crossing')+act('after','Where did the light go? · Lantern Crossing');
 else if(['before','after'].includes(s.phase))panel='<p>'+esc(classSources[s.phase].request)+'</p><p class="small">After launch, open Pilot log → One light less to find the station on your chart.</p>';
 return '<section class="night-class"><h3>One light less</h3>'+say+panel+(controls?'<div class="actions">'+controls+'</div>':'')+'</section>';
}
function showClassDestination(dest){
 mapChoice=p.system;
 Object.assign(chart,{level:'local',selected:dest.id,filter:'all',query:'',offset:[0,0],placingWaypoint:false});
 chart.zoom=chartOverviewZoom();openPage('map');
}
function nightClassAction(key){
 const s=nightClassState();
 if(key==='locate'&&mode==='menu'&&page==='log'){
  const dest=nightClassDestination();if(dest)showClassDestination(dest);
  return;
 }
 if(key==='inspect'&&s&&mode==='menu'&&page==='log'){
  notebookGroup='artifact';notebookChoice=JSON.stringify(['artifact','night-plates']);openPage('notebook');
  $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});return;
 }
 if(mode==='station'&&lastPortTab==='concourse'&&classSourceAt(s)&&!s.proof&&/^sample[012]$/.test(key)){
  if(Number(key.at(-1))===(s.window+1)%3){
   delete s.retry;s.proof=true;
   log('One light less · '+nightPlateNote());
  }else s.retry=true;
  save();stationPage('concourse');return;
 }
 if(mode!=='station'||lastPortTab!=='bar'||residentRoom()!==scholarRoom||residentVisit()?.selected!=='denby')return;
 const l=nightClassLines;
 let lines=[];
 if(!s){
  if(!nightClassAvailable()||key!=='begin')return;
  const roll=seeded('class '+p.hullRegistry);
  p.nightClass={phase:'fit',window:Math.floor(roll()*3),x:roll()<.5?-2:2,y:roll()<.5?-1:1};
  recordObservation('artifact','night-plates','Winter sky plates','Ruth Denby',{},'Cambridge');
  lines=[l.careless];
 }else if(s.phase==='fit'){
  const movement={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
  if(!Object.hasOwn(movement,key))return;
  const [dx,dy]=movement[key];
  s.x=clamp(s.x+dx,-3,3);s.y=clamp(s.y+dy,-3,3);
  if(!s.x&&!s.y){s.phase='read';s.light='both'}
 }else if(s.phase==='read'){
  if(['early','late','both'].includes(key))s.light=key;
  else if(/^mark[012]$/.test(key)){
   const picked=Number(key.at(-1));
   if(picked===s.window){s.phase='choose';delete s.miss;lines=[l.right,l.end]}
   else{s.miss=picked===(s.window+1)%3?'scratch':'early';lines=[l[s.miss]]}
  }else return;
 }else if(s.phase==='choose'&&['before','after'].includes(key)){
  s.phase=key;s.arrival=p.regionalBarArrivals[p.port];lines=[l[key]];
  const port=world.find(e=>e.name===classSources[key].port);
  if(port)rememberLocation(port,'Night class');
 }else return;
 if(key==='begin'||lines.length&&!s?.miss)log('One light less · '+nightPlateNote());
 save();stationPage('bar');
 ui.querySelector('.night-class')?.scrollIntoView?.({block:'center',behavior:'instant'});
 if(lines.length)AudioDeck.playConversation('Ruth Denby',lines);
}

// The pupils can use old emulsions or a long exposure. Either request
// travels outside the contract slot and back in the same glass case.
const classSources={
 before:{port:'Cambridge Research Station',title:'Slate Crossing · Plate archive',
  request:'Collect the oldest glass for field 17 at Slate Crossing Station. Look for the forked tail of the comet. The archive desk is on the concourse.',
  prompt:'The index lists three plates of field 17. Ruth needs the earliest exposure with the forked comet. The dates are years from the opening of the observatory.',
  success:'The archivist lifts the plate by its edges. On the back a child has drawn the comet with two tails and four legs. The old glass fits the empty groove in Ruth’s case.',
  miss:'The sleeve fits. The image doesn’t. Check the tail as well as the date.'},
 after:{port:'Cardiff Mining Facility',title:'Lantern Crossing · Dust survey',
  request:'Pick up six nights of observations at Lantern Crossing Station. The survey desk on the concourse can subtract the camera’s own signal.',
  prompt:'The survey camera took three pairs of exposures each night. Use a pair taken at the same heading, with one shutter closed to measure the sensor’s dark current.',
  success:'The surveyor folds a six-night strip into the lid. A faint arc survives on the last two frames. She makes you promise to tell her what the class sees.',
  miss:'That pair would take part of the sky away. Match the headings and check the shutter marks.'}
};
function classSourceAt(s){
 return s&&Object.hasOwn(classSources,s.phase)&&p.system==='Cambridge'&&p.port===classSources[s.phase].port;
}
function classExposure(s,index){
 const rank=(index+2-s.window)%3;
 // The oldest plate has a single tail. The second matched pair was
 // exposed twice. The order varies with the window in Ruth's case.
 return s.phase==='before'?
  [{label:'Year 12',fork:true},{label:'Year 09',fork:false},{label:'Year 16',fork:true}][rank]:
  [{label:'114° open · 114° shut'},{label:'113° open · 114° shut'},{label:'114° open · 114° open'}][rank];
}
function nightClassDesk(){
 const s=nightClassState();if(!classSourceAt(s))return '';
 const desk=classSources[s.phase];
 const samples=[0,1,2].map(i=>{
  const spec=classExposure(s,i);
  const comet=s.phase==='after'?'':'<svg viewBox="0 0 110 60" width="108" role="img" aria-label="'+(spec.fork?'Forked':'Single')+' tail">'+
   '<path d="M9 14h1m5 34h1m25 -28h1m20 26h1m25 6h1m7 -31h1" stroke="#ffd89b" stroke-width="2"/>'+
   '<path d="M26 37Q56 17 101 5Q48 24 26 40Z'+(spec.fork?'M26 37Q54 30 89 31Q52 34 26 40Z':'')+'" fill="#87cbe8"/><circle cx="26" cy="38" r="3.7" fill="#fff4c4"/></svg>';
  return '<button type="button" class="smallBtn" data-action="classplate:sample'+i+'">'+comet+spec.label+'</button>';
 }).join('');
 return '<article class="leftcard night-source"><span class="eyebrow">'+desk.title+'</span><h2>One light less</h2>'+
  (s.proof?'<p>'+desk.success+'</p><p>Return the case to Ruth in the university bar on Scholar’s Reach.</p>':
   '<p>'+desk.prompt+'</p><div class="actions">'+samples+'</div>'+(s.retry?'<p role="status">'+desk.miss+'</p>':''))+'</article>';
}

function scholarLanding(){
 if(p.system!=='Cambridge')return;
 const s=nightClassState();
 if(p.port==='Cambridge'){
  if((s?.phase==='dawn'||s?.phase==='echo')&&!s.told)return 'There’s a note tucked under the docking slip. “Come straight to the public house. We found something. Ruth.”';
  if(p.chapter>4&&bicycleNote()&&!p.bicycle.ending)return 'A bicycle drawn on the arrivals board. Two arrows point at the handlebars. “Come by the bar when you get a minute. Ruth.”';
  if(s?.told)return 'Fresh chalk marks run all the way up to the observatory. The last one is a little drawing of a key.';
  if(s&&!s.proof)return 'A box under your arm, the observatory stairs ahead. Ruth keeps a lamp on in the university bar.';
  if(nightClassAvailable())return 'A scrap of paper on the arrivals board reads “Lost a star. Borrow a pair of eyes? Ask Ruth at the university bar.”';
 }else if(p.port==='Cambridge Research Station'){
  return 'You have to wait for the red lamp to go out before opening the inner door. They still develop film on this deck.';
 }else if(p.port==='Cardiff Mining Facility'){
  return 'A curtain of air strips the grit off your boots. The survey shift have left theirs in a neat row by the door.';
 }else if(p.port==='Battleship Broadland'){
  return 'A launch crew in yellow oilskins is hauling a patrol boat up onto its cradle. The youngest of them signals you across the deck.';
 }
}
function nightClassDestination(){
 const s=nightClassState();
 if(!s||!Object.hasOwn(classSources,s.phase)||p.system!=='Cambridge')return;
 const name=s.proof?'Cambridge':classSources[s.phase].port;
 if(p.port!==name)return world.find(e=>e.name===name&&isChartPort(e)&&chartContactVisible(e));
}
