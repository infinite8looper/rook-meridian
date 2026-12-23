'use strict';

// Bookmarks in the recorder Ward brought out of Frostline. Each envelope
// contains 88 peak levels from the actual mono clip, normalized to 0..15.
// Keep only the selection on the pilot. Playback cannot survive a page load.
const wardCuts=[
 ['wardWatch',7.84,'0000bfcfdbbbfdb9a6bd97a9b678541111a6ffccdb5ee4afe986a85eaaa2108affbdeafedfea88888bcb6520'],
 ['dutybook',6.72,'000000de5fe1ee442000000effc5eb5fcc6acccdca59abbed8aaa8510111119edbbcccdccbcdc384ab944200'],
 ['files',9.2,'0000127d7dfd9deefacbaa99b9dcaa88db82111ddeeddeaa5cec88bb88cb4ad953100000004d5cc4dd994640']
];
function wardPlayback(i){
 const [key,duration]=wardCuts[i],[speaker,line]=rescueTalk[key];
 const head=ui.querySelector('.ward-playhead');
 AudioDeck.speak(line,speaker);
 if(!head||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const id=VoiceBank.key(line,speaker);
 function advance(){
  if(!head.isConnected)return;
  const at=AudioDeck.recordedTime?.(id);
  if(at==null)return;
  head.style.left=100*clamp(at/duration,0,1)+'%';
  requestAnimationFrame(advance);
 }
 advance();
}
function folioWardSpool(i){
 const picked=!!wardCuts[i],cut=wardCuts[picked?i:0],line=picked?rescueTalk[cut[0]]:null;
 const levels=picked?cut[2]:wardCuts.map(c=>c[2].slice(0,28)).join('00');
 const bars=[...levels].map((v,j)=>{
  const h=1+parseInt(v,16)*1.65;
  return 'M'+(2+j*4)+' '+(28-h)+'v'+(2*h);
 }).join('');
 const selector=wardCuts.map((_,j)=>'<button aria-pressed="'+(j===i)+'" data-action="lair:cue'+j+'">Cue 0'+(j+1)+'</button>').join('');
 return '<article class="lab-evidence ward-spool"><header>Frostline · Infirmary <b>Medical archive</b></header>'+
  '<div class="ward-scope"><svg viewBox="0 0 352 56" aria-hidden="true"><path d="'+bars+'" stroke="currentColor" stroke-width="2.6"/></svg>'+
  (picked?'<i class="ward-playhead"></i>':'')+'</div><nav>'+selector+'</nav>'+
  '<div class="ward-transcript" aria-live="polite">'+(line?'<b>'+esc(line[0])+'</b> · '+esc(line[1]):'Choose a cue to play it and read the transcript. Press the same key again to rewind.')+'</div></article>';
}
const printEdges=['top','right','bottom','left'];
function fieldNegative(turn,turning){
 const image=Art.url('art/golden-anchor-lintel.webp');
 const angle=(turning&&turn===0?4:turn)*90;
 return '<article class="lab-evidence field-negative" style="--angle:'+angle+'deg"><header>Golden Anchor <b>Field print · 17</b></header>'+
  '<div class="print-cradle" role="img" aria-label="Square with a break at the '+printEdges[turn]+'. The lamp is at the bottom.">'+
  '<div class="print-frame'+(turning?' turning':'')+'"><img alt="" src="'+image+'">'+
  '<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M83 41H42V158H158V41H117 M42 58H60V41 M140 158V140H158 M100 58V115L132 131"/>'+
  '<circle cx="100" cy="58" r="4"/><circle cx="132" cy="131" r="4"/></svg></div><i></i></div>'+
  '<footer aria-live="polite">Break at the '+printEdges[turn]+' · '+(turn===2?'Lamp aligned':'Lamp below')+'</footer></article>';
}
function showFolioEvidence(key,action){
 const tape=key==='recorder',m=p.mission,i=m.readerCue,turn=m.readerTurn??0;
 if(tape)AudioDeck.prepareFolio?.();
 const ready=tape?i===1:turn===2;
 const act=(label,id,primary=false)=>button(label,'lair:'+id,primary?'act primary':'act');
 const paper=tape?folioWardSpool(i):fieldNegative(turn,action==='turn');
 const task=tape?'Ivers knows where she counted the occupied beds. She can mark the recording while I listen for the two notes.':
  'Rowan can set the print in the reader. The gap in the square goes against the brass lamp.';
 const tip=tape?'That’s Ellis on the service channel. Listen for the president’s voice.':'The lamp is still behind solid stone. Find the open side of the square.';
 let hint=task;
 if(tape&&ready){
  // The original cut only contains Ivers. The missing half of the
  // roll call stays on the courier's spool until the pilot recovers it.
  hint=(m.readerGuided?'Ivers found the cut. ':'')+'A note in the margin says “Nurse reading names”. Mark Ivers’s voice to hear the two notes.';
 }else if(ready&&m.readerGuided){
  hint='Rowan turned the photograph half a turn. The gap now faces the lamp. Set the print in the reader.';
 }
 // The crew can handle the instrument in one action. Keep a partially
 // inspected print or recording available to pilots returning to the lab.
 const buttons=(ready?'':act(tape?'Let Ivers mark her voice':'Let Rowan file the print','crew',true))+
  (!tape?act('Turn 90°','turn'): '')+
  (tape&&i==null?'':act(tape?'Mark this voice':'Set the print','file',ready));
 AudioDeck.stopVoice();
 showPortDialogue('lair',{...juniperScene('lab',key),layout:'address-reading',title:tape?'The duty book':'The return mark',paper},
  ['Rook',action==='file'?tip:hint],buttons,null,'Rook’s notes');
 if(tape&&action==='cue')wardPlayback(i);
}
function handleFolioEvidence(key,action){
 const m=p.mission,tape=key==='recorder';
 if(tape&&/^cue[012]$/.test(action)){
  m.readerCue=Number(action.slice(-1));showFolioEvidence(key,'cue');return false;
 }
 if(!tape&&action==='turn'){
  m.readerTurn=((m.readerTurn??0)+1)%4;showFolioEvidence(key,'turn');return false;
 }
 if(action==='crew'){
  if(tape)m.readerCue=1;else m.readerTurn=2;
  m.readerGuided=true;action='file';
 }
 if(action!=='file'&&action!=='next')return false;
 const matched=tape?m.readerCue===1:m.readerTurn===2;
 if(action==='file'&&!matched){
  if(!tape||m.readerCue!=null)showFolioEvidence(key,'file');
  return false;
 }
 if(!matched){
  // Show the answer on the actual instrument. Leave it there so the
  // pilot can replay the clip or inspect the aligned lamp before filing.
  m.readerGuided=true;
  if(tape)m.readerCue=1;else m.readerTurn=2;
  showFolioEvidence(key,tape?'cue':'help');
  return false;
 }
 p.folioStudy={source:tape?'tape':'print',guided:!!m.readerGuided};
 delete m.readerTurn;delete m.readerCue;delete m.readerGuided;
 return true;
}
function folioStudyLog(){
 const study=p.folioStudy;if(!study)return '';
 const note=study.source==='tape'?
  (study.guided?'Ivers found her voice on the second cut.':'I knew her voice on the second cut.')+
   ' Six beds occupied. She wanted the book so she could find out where the others went. Under her voice, two notes. The second light answers the first.':
  (study.guided?'Rowan turned the print for me.':'Half a turn and the lamp came through.')+
   ' Mara had been reading the mark upside down. The gap belongs at the bottom of the square. It’s the way home.';
 let lead='';
 if(study.source==='tape'){
  if(p.artifacts?.[wardSpool.id]){
   lead='<p>On the courier’s transfer spool, a nurse reads six names. Then she leaves a gap after each one, long enough for an answer. Ivers was right about the book. The page they tore out was a roll call.</p>'+wardRollLink()+
    (laundryOpen()?'<p>The borrowed shirt · '+esc(laundryNote())+'</p>':'');
  }else{
   const here=p.system===wardSpool.system;
   const search=canTraceWardTransfer()?button(here?'Mark the last transmission':'Find Frostline on the chart','wardTransfer','smallBtn'):'';
   const instruction=!search?'When the fleet stands down I want to follow that signal.':here?
    'The call came from the bend in the freight cut. I can cruise there from the gate. At the marker, follow the launch on the target display, then tractor the spool. I need one free cargo space.':
    'I’ll plot the passage to Frostline. Once I’m through, I can use this sheet to mark the last transmission.';
   lead='<p>On the back of the duty sheet I found the last position of a medical courier in Frostline. The launch never reported in. '+instruction+'</p>'+search;
  }
 }
 return '<p>Juniper Beacon · '+note+'</p>'+lead;
}

// These are the patients on the pre-admission sheet. The pilots named in
// the battle report were on a different watch and have their own record.
const wardTransfers=[
 ['Mina Sol','Laundry launch','Here. Put my stick where I can get at it.','A stick clatters on the floor. Somebody ties it to the rail with a sleeve.'],
 ['Tom Arlen','Laundry launch','Tom. That’s my sister you just called.','The clerk crosses out his surname and writes Sol above it. Arlen was the name on his borrowed shirt.'],
 ['Sefi Nall','Dock infirmary','Can you tell my watch I’ll miss the tide?','A second hand has drawn a little boat beside her name. The duty stamp puts her back in the harbour two days later.'],
 ['Dov Sayer','Dock infirmary','Present. Could we leave that light on?','On the other channel a porter says he’ll sit with Dov until morning.'],
 ['Kit Linn','Laundry launch','I can walk. Let her have my place.','The pilot signs Kit in beside him. Two fares on the cab sheet, both in the same hand.'],
 ['Lio March','No receiving stamp','Two knocks. A pause. Two more.','The nurse waits. A pipe ticks as it cools.']
];
const wardPromise='All right, Lio. I’ll tell her myself.';
const wardLetters={
 laundry:['Hettie March','I mend the steam pipes. When my brother lost his voice he used to knock twice for me. He came to the laundry door this morning with the other three. I told him who sent the message.'],
 ivers:['President Ivers','I had a porter check the cab sheet. Lio rode on the bench under the pilot’s coat. His fare was on the same sheet as Kit’s. I’ve sent all six corrections to the families. This time I signed my own name. Ada.'],
 ask:['Rook','Madam President, you found the right cut for me at Juniper. I’ve got the other end of the recording now. Can you find out who took Lio March off the launch?'],
 found:['Rook','I knew your voice as soon as I heard it on the tape. There’s one man here I can’t hear at all. Bed six, Lio March. Could you check his fare against the pilot’s copy?'],
 steam:['Rook','Orrel promised you six names. I’ve got all six. The last man knocks on something, twice, then twice again. Does that mean anything to you?']
};
const wardRollKey=JSON.stringify(['artifact',wardSpool.id]);
const wardRecorder='Frostline infirmary';
function wardTrack(bed){
 const [name,,answer]=wardTransfers[bed];
 const number=['one','two','three','four','five','six'][bed];
 const call='Bed '+number+'. '+name+'?';
 const response=bed===5?wardPromise:answer;
 return {call,response,line:call+' '+(bed===5?'['+answer+'] ':'')+response};
}
// Offsets in the installed mixes. Tests compare these with the sound edit.
const wardTimes=[[7.15,2.58],[6.351,3.251],[5.437,2.772],[7.261,2.721],[7.533,2.38],[8.127,5.667]];
const wardKnocks=[2.827,3.097,4.057,4.377];
let wardPlaying=null;
function stopWardRoll(){
 const play=wardPlaying;
 if(!play)return;
 wardPlaying=null;
 if(play.tracks.some(t=>AudioDeck.recordedTime(t.key)!=null))AudioDeck.stopConversation();
 if(play.letter){
  play.letter.textContent=play.label;
  play.letter.setAttribute('aria-pressed','false');
  return;
 }
 play.sheet.removeAttribute('data-playing');
 play.sheet.removeAttribute('data-knocks');
 play.sheet.querySelector('progress').value=0;
 play.sheet.querySelector('.ward-reader output').textContent='Ready';
 play.sheet.querySelector('[data-action="wardroll:stop"]').disabled=true;
}
function playWardRoll(all){
 const sheet=ui.querySelector('#ward-roll');
 if(!sheet||!prefs.voice)return;
 stopWardRoll();
 const tracks=wardTransfers.map((_,i)=>{
  const {line}=wardTrack(i);
  return {line,speaker:wardRecorder,key:VoiceBank.key(line,wardRecorder),bed:i};
 }).filter(t=>all||t.bed===wardBed());
 const play=wardPlaying={sheet,tracks,offset:0};
 sheet.querySelector('[data-action="wardroll:stop"]').disabled=false;
 AudioDeck.playConversation(wardRecorder,tracks);
 function tick(){
  if(wardPlaying!==play)return;
  if(!sheet.isConnected||page!=='notebook'||notebookChoice!==wardRollKey)return stopWardRoll();
  const track=tracks.find(t=>AudioDeck.recordedTime(t.key)!=null);
  if(!track)return stopWardRoll();
  const bed=track.bed,time=AudioDeck.recordedTime(track.key),[length,response]=wardTimes[bed];
  if(wardBed()!==bed){
   p.artifacts[wardSpool.id].bed=bed;
   sheet.querySelector('header b').textContent='0'+(bed+1)+' / 06';
   sheet.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===bed)));
   sheet.querySelector('article').innerHTML=wardExcerpt(bed);
   save();
  }
  play.offset=clamp(time/length,0,1);
  const knocks=bed===5?wardKnocks.filter(t=>t<=time).length:0;
  const phase=knocks&&time<response?'knocks':time<response||bed===5?'nurse':'patient';
  if(sheet.dataset.playing!==phase||Number(sheet.dataset.knocks)!==knocks){
   sheet.dataset.playing=phase;sheet.dataset.knocks=knocks;
   sheet.querySelector('.ward-reader output').textContent=phase==='knocks'?'Knocks · '+knocks:phase==='nurse'?'Nurse':wardTransfers[bed][0];
  }
  sheet.querySelector('progress').value=play.offset;
  requestAnimationFrame(tick);
 }
 tick();
}
function wardBed(){
 const bed=p.artifacts?.[wardSpool.id]?.bed;
 return Number.isInteger(bed)&&wardTransfers[bed]?bed:0;
}
function wardMagazine(renderer){
 const {body,reels,lights,lamp,off}=Items.transferParts();
 let head=wardBed(),from=head,to=head,start=gameClock,winding=false;
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const view={key:wardSpool.id,mesh:body,desk:true,depthTest:true,fitOrbit:true,fov:.49};
 view.extra=()=>{
  const bed=wardBed();
  const moving=!!wardPlaying&&!wardPlaying.letter&&!reduced;
  if(bed!==to||moving!==winding){from=head;to=bed;start=gameClock;winding=moving}
  const progress=reduced?1:clamp((gameClock-start)/(.33+.14*Math.abs(to-from)),0,1);
  head=from+(to+(moving?wardPlaying.offset:0)-from)*smoothStep(progress);
  // A common length of tape passes both hubs. The smaller reel turns faster.
  for(const [i,reel] of reels.entries()){
   renderer.mesh('ward-reel-'+i,reel.mesh,reel.pivot,1,V.basis(0,0,head*.67/reel.radius));
  }
  for(const [i,light] of lights.entries()){
   const on=i===(moving?bed:Math.min(5,Math.round(head)));
   renderer.mesh(on?'ward-lit':'ward-dark',on?lamp:off,light.pivot,1);
  }
 };
 return view;
}
function wardRollLink(){
 const w=p.wardPost;
 return button(w?.reply?'Read the reply from '+w.reply:w?'Check the outgoing copy':'Read the six names','wardroll:open','smallBtn');
}
function wardInbox(){
 const w=p.wardPost;
 if(!w?.reply||w.read||!p.artifacts?.[wardSpool.id])return '';
 const sender=w.to==='laundry'?'Infirmary laundry':'Ada Ivers';
 return '<article class="leftcard section"><span class="eyebrow">New post · '+sender+'</span><h2>The missing stamp</h2>'+
  button('Read the reply about Lio March','wardroll:inbox','act primary')+'</article>';
}
function wardExcerpt(i){
 const [name,transfer,answer,detail]=wardTransfers[i];
 return '<small>'+transfer+'</small><h3>'+name+'</h3><p class="ward-call">Nurse · “'+wardTrack(i).call+'”</p>'+
  '<p class="ward-answer">'+(i===5?answer:'“'+answer+'”')+'</p><p>'+detail+'</p>'+
  (i===5?'<p class="ward-end">Nurse · “'+wardPromise+'”</p>':'');
}
function wardLetter(side){
 const w=p.wardPost;
 if(!w||!['laundry','ivers'].includes(w.to))return;
 if(side==='outgoing')return wardLetters[w.to==='laundry'?'steam':p.folioStudy?.guided?'ask':'found'];
 if(side==='reply'&&w.reply)return wardLetters[w.to];
}
function playWardLetter(side){
 const note=wardLetter(side),letter=ui.querySelector('[data-action="wardroll:'+side+'"]');
 if(!note||!letter||!prefs.voice)return;
 const active=wardPlaying?.letter===letter;
 stopWardRoll();
 if(active)return;
 const [speaker,line]=note,key=VoiceBank.key(line,speaker);
 const play=wardPlaying={letter,label:letter.textContent,tracks:[{key}]};
 letter.setAttribute('aria-pressed','true');
 letter.textContent='Stop';
 AudioDeck.playConversation(speaker,[line]);
 function tick(){
  if(wardPlaying!==play)return;
  if(!letter.isConnected||AudioDeck.recordedTime(key)==null)return stopWardRoll();
  requestAnimationFrame(tick);
 }
 tick();
}
function wardPostscript(side,label){
 const note=wardLetter(side);
 if(!note)return '';
 return '<p>“'+esc(note[1])+'”</p>'+(prefs.voice?
  '<button class="smallBtn" aria-pressed="false" data-action="wardroll:'+side+'">'+label+'</button>':'');
}
function wardTranscript(){
 const record=p.artifacts?.[wardSpool.id];
 if(!record)return '';
 const at=wardBed();
 const w=p.wardPost;
 const campaign=p.slot==='classic'&&p.chapter>=13&&p.folioStudy?.source==='tape';
 let post='';
 if(w){
  const laundry=w.to==='laundry';
  post='<aside><b>Sealed copy · '+(laundry?'Infirmary laundry':'Ada Ivers')+'</b>'+
   wardPostscript('outgoing','Play my message')+
   (w.reply?'<h3>'+(laundry?'Hettie March':'Ada Ivers')+'</h3><small>Collected at '+esc(w.reply)+'</small>'+
    wardPostscript('reply','Play reply')+(laundryOpen()?'<p>'+esc(laundryNote())+'</p>'+
     (['ears','receipt'].includes(laundryStage())?laundrySample(laundryStage()):''):''):'<p>In transit. Check the notebook when you next land.</p>')+'</aside>';
 }else if(campaign){
  post='<aside><p>'+(p.plateQuestion==='ticket'?'Strider told me how the nurse got the laundry ticket out. Her father still takes in the washing.':'Orrel gave his word to the woman who mends the steam pipes. She wanted all six names.')+
   ' The last line has no stamp. Who should follow it up?</p>'+
   button('Send via the laundry','wardroll:laundry','smallBtn')+button('Send to Ivers','wardroll:ivers','smallBtn')+'</aside>';
 }
 return '<header>Frostline · Transfer transcript <b>0'+(at+1)+' / 06</b></header><nav aria-label="Ward bed">'+
  wardTransfers.map(([n],i)=>'<button aria-pressed="'+(i===at)+'" data-action="wardroll:'+i+'">'+(i+1)+' · '+esc(n)+'</button>').join('')+
  '</nav><div class="ward-reader">'+(prefs.voice?
   button('Play bed','wardroll:play','smallBtn')+button('Play all','wardroll:all','smallBtn')+button('Stop','wardroll:stop','smallBtn','',true)+
   '<output>Ready</output><progress aria-label="Position in recording" max="1" value="0"></progress>':
   '<small>Enable voices in Options to hear the recording.</small>')+
  '</div><article aria-live="polite">'+wardExcerpt(at)+'</article>'+post;
}
function wardRollAction(key){
 const record=p.artifacts?.[wardSpool.id];
 if(!record)return;
 const opening=key==='open'&&page==='log'||key==='inbox'&&mode==='station'&&!!wardInbox();
 if(opening){
  if(p.wardPost?.reply&&!p.wardPost.read){
   record.bed=wardTransfers.length-1;
   p.wardPost.read=true;
   save();
  }
  notebookGroup='artifact';notebookChoice=wardRollKey;openPage('notebook');
 }else if(page==='notebook'&&notebookChoice===wardRollKey){
  if(key==='play'||key==='all')return playWardRoll(key==='all');
  if(key==='outgoing'||key==='reply')return playWardLetter(key);
  if(key==='stop')return stopWardRoll();
  stopWardRoll();
  if(/^[0-5]$/.test(key))record.bed=Number(key);
  else if(['laundry','ivers'].includes(key)&&!p.wardPost&&p.slot==='classic'&&p.chapter>=13&&p.folioStudy?.source==='tape'){
   p.wardPost={to:key};
   log('Six names · I sent the transfer sheet '+(key==='laundry'?'back through the laundry.':'to President Ivers.'));
  }else return;
  save();
 }else return;
 const sheet=ui.querySelector('#ward-roll');
 if(!sheet)return;
 sheet.innerHTML=wardTranscript();
 const focus=sheet.querySelector('button[aria-pressed=true]');
 focus?.focus({preventScroll:true});
 const reply=opening&&p.wardPost?.reply;
 const aim=reply?sheet.querySelector('aside'):opening?ui.querySelector('.prodhead'):sheet.querySelector('article');
 (aim||sheet).scrollIntoView({block:reply?'end':opening?'start':'nearest'});
}
function receiveWardPost(port){
 if(p.system==='Alaska'&&port===laundryRoom.port&&laundryStage()==='tender'){
  p.wardPost.shirt='receipt';
  log('The borrowed shirt · '+laundryNote());
 }
 if(!p.wardPost||p.wardPost.reply)return;
 p.wardPost.reply=port;
 log('Frostline · A reply about Lio March arrived at '+port+'. Read it on the Ward Transfer Spool.');
}
function canTraceWardTransfer(){
 return p.slot==='classic'&&p.chapter>=13&&!p.mission&&p.folioStudy?.source==='tape'&&
  !p.artifacts?.[wardSpool.id]&&knownSystems().has(wardSpool.system);
}
function wardSearchFix(){return V.add(wardSpool.pos,[0,0,320])}
function wardSearchMarker(e){
 // A pilot may already have plotted this position by hand or in an older
 // save. It can receive the transmission without becoming ours to remove.
 return !!e?.waypointKey&&p.system===wardSpool.system&&dist(e.pos,wardSearchFix())<1&&canTraceWardTransfer();
}
function wardSignalContact(){
 const loose=world.find(e=>!e.dead&&e.artifactCase===wardSpool.id);
 const signal=loose||world.find(e=>!e.dead&&e.artifact===wardSpool.id);
 return signal&&sensorVisible(signal)?signal:null;
}
function followWardSignal(){
 if(mode!=='flight'||!wardSearchMarker(target())||warp||transit||flight.sequence)return;
 const contact=wardSignalContact();
 if(!contact)return;
 focusId=contact.id;
 if(!contact.artifactCase)maneuver('goto',contact);
 updateHUD();
}
function traceWardTransfer(){
 if(page!=='log'||!canTraceWardTransfer())return;
 const local=p.system===wardSpool.system;
 if(local){
  // Keep the search fix a short distance from the actual wreck. Do not
  // record the artifact, identify its contents or fly the pilot into it.
  const mark=world.find(e=>!e.dead&&wardSearchMarker(e))||createWaypoint(wardSearchFix(),'ward');
  if(!mark)return;
  chart.selected=mark.id;
 }
 mapChoice=wardSpool.system;
 chart.level=local?'local':'sector';chart.offset=[0,0];chart.placingWaypoint=false;
 chart.zoom=local?chartOverviewZoom():1;
 openPage('map');
}
