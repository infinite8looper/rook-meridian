#!/usr/bin/env node
// What a player sees and hears, in play order, as plain text.
//
//   node scripts/play/story-transcript.mjs --slot classic|register --out <dir>
//
// Runs the campaign walkthrough from tests/game-campaign-walkthrough.test.mjs
// in the game VM (see seed-chapter.mjs) and records speech, orders, screens in
// port, log entries and notices as the game produces them. Names and keys are
// shown as the player reads them. Writes chapter-NN.txt and all.txt.
//
// --flow leaves out what a player has to open a menu to read: Pause, the log
// and the Mission desk. It keeps the plate at the top of a port screen, the
// dispatch card that starts a chapter and captions shown in flight.
//
// The walkthrough takes the required path only. Optional residents, jobs and
// side stories never appear. It moves faster than the radio, so a call that
// could not get the channel is kept and marked [may be talked over].
import fs from 'node:fs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {game,walkthroughSource,repoRoot} from './seed-chapter.mjs';

const {values}=parseArgs({options:{slot:{type:'string',default:'classic'},out:{type:'string'},flow:{type:'boolean',default:false}}});
if(!values.out)throw Error('Usage: node scripts/play/story-transcript.mjs --slot classic|register --out <dir>');
const slot=values.slot,out=path.resolve(values.out);
if(out===repoRoot||out.startsWith(repoRoot+path.sep))throw Error('Write transcripts outside the repository');

const {run,context,updateFlightHud}=game({startFree:false});
context.__rows=[];context.__hud=updateFlightHud;
// Record before the game filters a line, so a queued call is never lost.
run(`var __said=null,__order='',__desk='',__tick=0;
 var __put=(type,row)=>__rows.push({type,chapter:__chapter,step:p?.mission?.source==='story'?p.mission.step:null,order:p?.mission?.source==='story'?step()?.text:null,system:p?.system,port:p?.port||null,mode,...row});
 var __name=text=>DisplayNames.text(String(text));
 AudioDeck.speak=(line,speaker='')=>{if(line)__put('line',{via:__said?'radio':mode==='cine'?'film':'scene',speaker:__name(speaker),text:__name(line)});if(__said)__said.heard=true};
 AudioDeck.playConversation=(speaker,lines)=>{for(const take of lines){const row=typeof take==='string'?{speaker,line:take}:take;AudioDeck.speak(row.line,row.speaker||speaker)}};
 {const shipped=say;say=function(line,speaker='Flight control',...rest){if(!line)return;const before=__said;__said={};
   try{shipped(line,speaker,...rest);if(!__said.heard){const cut=line.indexOf(' — ');__put('line',{via:'radio',late:true,speaker:__name(cut>=0?line.slice(0,cut):speaker),text:__name(cut>=0?line.slice(cut+3):line)})}}finally{__said=before}}}
 {const shipped=log;log=function(t){__put('log',{text:__name(t)});return shipped.apply(this,arguments)}}
 notify=(text)=>__put('notice',{text:flightHint(__name(text))});
 {const shipped=playScene;playScene=function(frames,chapter,...rest){const cut=frames===ClassicStory[0].scenes;if(cut){const speak=AudioDeck.speak;AudioDeck.speak=()=>{};try{return shipped.call(this,frames,chapter,...rest)}finally{AudioDeck.speak=speak}}
   if(chapter?.title&&!chapter.haven&&!chapter.hearthArrival)__put('card',{text:'Chapter '+chapter.number+' / '+__name(chapter.location||p.system)+' — '+__name(chapter.title)});const result=shipped.call(this,frames,chapter,...rest);
   // The walkthrough skips films. A player hears every frame.
   if(!chapter?.haven&&!chapter?.hearthArrival)for(const f of (frames||[]).slice(1))if(f.line)__put('line',{via:'film',speaker:__name(f.speaker),text:__name(f.line)});
   return result}}
 // The heads-up order and the screens in port, once per wording.
 var __look=()=>{if(!p||p.recruitment)return;
  if(mode==='flight'&&!transit){try{__hud()}catch(e){return}const o=flight.order;if(!o?.text)return;
   const text=flightHint(__name(o.text)),hint=flightHint(__name(o.hint||'')),key=(text+'|'+hint).replace(/[\\d.,]+/g,'#');
   if(key!==__order&&!flight.sequence){__order=key;__put('order',{text,hint})}}
  else if(mode==='station'){const room=ui.innerHTML||'';
   const brief=__name((p.mission?assignmentText():controlText(independentBrief()||''))||''),key=p.port+'|'+brief.replace(/[\\d.,]+/g,'#');
   if(brief&&key!==__desk){__desk=key;__put('desk',{text:brief})}
   const plate=portTask?.();if(plate?.goal){const text=flightHint(__name(plate.goal+(plate.label?' / '+plate.label:'')));if(text!==__plate){__plate=text;__put('plate',{text})}}
  }
  // The Second Register shows its brief here with the order, at a desk. The
  // Hollow Choir keeps the reason on the pause screen and in the log.
  if(mode==='station'||p?.slot==='classic'&&mode==='flight'){
   const why=globalThis.storyReason?.();if(why&&why.lines.length&&why.lines[0]!==__why){__why=why.lines[0];__put('why',{text:__name(why.lines.join(' '))})}}
 };var __why='',__plate='',__told='';
 {const shipped=updateRadio;updateRadio=function(dt){const result=shipped.apply(this,arguments);const told=globalThis.reasonCaption?.()?.line;if(told&&told!==__told){__told=told;__put('caption',{text:told})}if(++__tick%3===0||__rows.at(-1)?.type==='line')__look();return result}}
 {const shipped=buildStage;buildStage=function(){const result=shipped.apply(this,arguments);__look();return result}}
`);
if(slot==='classic'){
 run(`__chapter=0;mountViewer=()=>{};renderPortVista=()=>{};
  showHome();doAction('campaigns');doAction('slot:classic');
  while(cinema?.chapter.haven)updateHavenOpening(.05,false);
  while(cinema?.chapter.hearthArrival)updateHearthArrival(.05,false);
  __put('screen',{text:'Arrivals bar · '+ui.innerHTML.replace(/<button[\\s\\S]*?<\\/button>/g,'').replace(/<[^>]*>/g,' ').replace(/\\s+/g,' ').trim()});
  doAction('dock:outfit');doAction('dock:bar');
  while(p.recruitment.bar<hearthMeetings.bar.length)doAction('hearth:next');
  doAction('hearth:lonner');doAction('dock:outfit');
  while(p.recruitment.outfit<=hearthMeetings.outfit.length)doAction('hearth:next');
  doAction('hearth:accept');`);
}
let body=walkthroughSource(slot).body;
const once=(from,to)=>{if(body.split(from).length!==2)throw Error('Walkthrough no longer contains exactly one: '+from);body=body.replace(from,()=>to)};
once("stationPage=tab=>{mode='station';lastPortTab=tab;","stationPage=tab=>{mode='station';lastPortTab=tab;__look();");
once('for(let chapter=0;chapter<allStory().length;chapter++){',`for(let chapter=0;chapter<allStory().length;chapter++){
 if(chapter){mode='station';__look();
  if(currentStoryWork()?.target!=null)__put('gate',{text:'Before the next chapter the player must earn '+(currentStoryWork().target-pilotWorth()).toLocaleString('en-US')+' cr from jobs, trade or salvage. This can take a long time.'});}
 __chapter=chapter;{const c=allStory()[chapter];__put('chapter',{text:'Chapter '+c.number+': '+__name(c.title),brief:__name(c.brief)})}
 if(chapter){const was=p.credits;if(currentStoryWork()?.target!=null){p.credits+=Math.max(0,p.storyWork.target-pilotWorth());pilotRank()}
  // The call or dispatch card that invites the pilot to the chapter.
  mode='station';const port=p.port;const card=globalThis.__invite();
  // The order that stands on the port screen and in flight before the meeting.
  const wait=[typeof kadeIntervalOrders==='function'&&kadeIntervalOrders(),departureIntervalOrders(),quillIntervalOrders(),wagerIntervalOrders(),krellIntervalOrders(),hasumiIntervalOrders(),ondaIntervalOrders(),kesselIntervalOrders()].find(Boolean);if(wait)__put('plate',{text:flightHint(__name(wait.filter(Boolean).join(' / ')))});
  if(typeof storyReason==='function'&&storyReason())__put('caption',{text:__name(storyReason().lines.join(' ').split(/(?<=[.?!]) +/).slice(-3).join(' '))});if(card)__put('dispatch',{text:card});p.port=port;p.credits=was}
 `);
run(`var __invite=()=>{try{const html=dispatchBody(),card=html.match(/<article[\\s\\S]*?<\\/article>/)?.[0]||'';
  return __name(card.replace(/<button[^>]*>([\\s\\S]*?)<\\/button>/g,' [$1] ').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/\\s+/g,' ').trim())}catch(e){return ''}}`);
// Leave the channel time for the calls of the cruiser incident, and show the
// landing-pad conversation that is only written.
once(`hostile=world.find(e=>e.isarFoe&&!e.dead);if(hostile)hurt(hostile,1e6);`,`hostile=world.find(e=>e.isarFoe&&!e.dead);if(hostile&&i%40===0)hurt(hostile,1e6);updateRadio(.3);`);
once(`if(p.mission.isar.phase==='lane'){`,`if(p.mission.isar.phase==='lane'&&p.mission.isar.channel?.calls.length){updateRadio(.3);updateIsarIncident(.05);continue}if(p.mission.isar.phase==='lane'){`);
once(`if(wardOnPad()&&!p.wardReply)answerWard('crew');`,`if(wardOnPad()&&!p.wardReply){__put('screen',{text:__name(wardBriefingBody().replace(/<button[^>]*>([\\s\\S]*?)<\\/button>/g,' [$1] ').replace(/<[^>]*>/g,' ').replace(/\\s+/g,' ').trim())});answerWard('crew')}`);
run(body,3600000);

const rows=context.__rows.map(row=>({...row}));
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'rows.json'),JSON.stringify(rows,null,1));
const chapters=new Map();let previous='',lastOrder=null,lastPlace='';
for(const row of rows){
 if(values.flow&&['desk','why','log'].includes(row.type))continue;
 const list=chapters.get(row.chapter)||chapters.set(row.chapter,[]).get(row.chapter);
 const lines=[];
 if(row.type==='chapter'){lines.push('','=== '+row.text+' ===');lastOrder=null}
 const order=row.step!=null?row.chapter+1+'.'+(row.step+1):null;
 if(order&&order!==lastOrder&&row.order){lastOrder=order;lines.push('','--- ORDER '+order+': '+run('__name')(row.order)+' ---')}
 const place=run('__name')([row.port&&row.mode!=='flight'?row.port:null,row.system].filter(Boolean).join(', '));
 if(place!==lastPlace){lastPlace=place;lines.push('('+place+')')}
 const text={
  line:()=>row.via.toUpperCase()+' '+row.speaker+': '+row.text+(row.late?' [may be talked over]':''),
  order:()=>'ON SCREEN ORDER: '+row.text+(row.hint?' / '+row.hint:''),
  desk:()=>'ORDERS PAGE: '+row.text,plate:()=>'PORT SCREEN, TOP: '+row.text,dispatch:()=>'DISPATCH CARD: '+row.text,
  caption:()=>'CAPTION, ROOK’S THOUGHTS: '+row.text,
  why:()=>'PAUSE SCREEN AND LOG, WHY: '+row.text,
  log:()=>'LOG: '+row.text,notice:()=>'NOTICE: '+row.text,
  card:()=>'TITLE CARD: '+row.text,gate:()=>'[EARNING GATE] '+row.text,
  screen:()=>'SCREEN: '+row.text,chapter:()=>''}[row.type]();
 if(text&&text!==previous){lines.push(text);previous=text}
 list.push(...lines);
}
let all='';
for(const [index,lines] of chapters){
 const text=lines.join('\n').trim()+'\n';all+=text+'\n';
 fs.writeFileSync(path.join(out,'chapter-'+String(index+1).padStart(2,'0')+'.txt'),text);
}
fs.writeFileSync(path.join(out,'all.txt'),all);
console.log(JSON.stringify({slot,rows:rows.length,chapters:chapters.size,words:all.split(/\s+/).length}));
