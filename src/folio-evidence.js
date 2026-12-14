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
 const task=tape?'Find Ivers counting the occupied beds. Mark her voice to hear the two notes underneath.':
  'Turn the print until the gap in the square faces the brass lamp below. Then set it in the reader.';
 const tip=tape?'That’s Ellis on the service channel. Listen for the president’s voice.':'The lamp is still behind solid stone. Find the open side of the square.';
 const buttons=(!tape?act('Turn 90°','turn',!ready):'')+
  (tape&&i==null?'':act(tape?'Mark this voice':'Set the print','file',ready))+
  (ready?'':act(tape?'Ask Ivers to find it':'Ask Rowan to turn it','next'));
 AudioDeck.stopVoice();
 showPortDialogue('lair',{...lairRooms.lab,title:tape?'The duty book':'The return mark',paper},
  ['Rook',action==='file'?tip:task],buttons,null,'Rook’s notes');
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
 if(action!=='file'&&action!=='next')return false;
 const matched=tape?m.readerCue===1:m.readerTurn===2;
 if(action==='file'&&!matched){
  if(!tape||m.readerCue!=null)showFolioEvidence(key,'file');
  return false;
 }
 p.folioStudy={source:tape?'tape':'print',guided:!matched};
 delete m.readerTurn;delete m.readerCue;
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
   lead='<p>On the courier’s transfer spool, a nurse reads six names. Then she leaves a gap after each one, long enough for an answer. Ivers was right about the book. The page they tore out was a roll call.</p>';
  }else{
   const here=p.system===wardSpool.system;
   const search=canTraceWardTransfer()?button(here?'Mark the last transmission':'Find Frostline on the chart','wardTransfer','smallBtn'):'';
   lead='<p>On the back of the duty sheet I found the last position of a medical courier in Frostline. The launch never reported in. When the fleet stands down I want to follow that signal.</p>'+search;
  }
 }
 return '<p>Juniper Beacon · '+note+'</p>'+lead;
}
function canTraceWardTransfer(){
 return p.slot==='classic'&&p.chapter>=13&&!p.mission&&p.folioStudy?.source==='tape'&&
  !p.artifacts?.[wardSpool.id]&&knownSystems().has(wardSpool.system);
}
function traceWardTransfer(){
 if(page!=='log'||!canTraceWardTransfer())return;
 const local=p.system===wardSpool.system;
 if(local){
  // Keep the search fix a short distance from the actual wreck. Do not
  // record the artifact, identify its contents or fly the pilot into it.
  const fix=V.add(wardSpool.pos,[0,0,320]);
  const mark=world.find(e=>!e.dead&&e.waypointKey&&dist(e.pos,fix)<1)||createWaypoint(fix);
  if(!mark)return;
  chart.selected=mark.id;
 }
 mapChoice=wardSpool.system;
 chart.level=local?'local':'sector';chart.offset=[0,0];chart.placingWaypoint=false;
 chart.zoom=local?chartOverviewZoom():1;
 openPage('map');
}
