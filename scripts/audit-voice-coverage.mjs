#!/usr/bin/env node
// Audit playback keys, not just filenames. Optional arguments are JSON
// traces from scripts/play/seed-chapter.mjs (walkthrough-spoken-lines.json).
// radioCalls reads every say() and failContract() call and radio: field in
// src. radio-tables.mjs says which table a computed line comes from. The
// audit fails on a line with no recording and on a call that nobody has
// described there. open lists the calls whose words carry names or numbers.
import fs from 'node:fs';
import vm from 'node:vm';
import {game} from './play/seed-chapter.mjs';
import {tables,helpers} from './radio-tables.mjs';

const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const catalog=read('assets/voice-catalog.json');
const bank=vm.createContext({});
for(const script of ['voice-bank','voice-clips'])vm.runInContext(fs.readFileSync('src/'+script+'.js','utf8'),bank);
const {key,clips}=bank.VoiceBank;
const known=new Map(catalog.map(row=>[row.key,row]));
const missing={},broken=[],unlisted=new Map(),pending=new Map();
for(const {key:id,scene='other'} of catalog){
 if(!clips[id])missing[scene]=(missing[scene]||0)+1;
}
for(const [id,path] of Object.entries(clips)){
 if(!fs.existsSync(path)||!fs.statSync(path).size)broken.push({id,path});
}
function trace(rows){
 const seen=new Set(),silent=new Set(),outside=new Set();
 for(const row of rows){
  if(!row.line)continue;
  const id=key(row.line,row.speaker);
  seen.add(id);
  if(!clips[id]){
   silent.add(id);
   const entry=known.get(id);
   if(entry&&!pending.has(id))pending.set(id,{chapter:row.chapter,scene:entry.scene,speaker:entry.speaker,line:entry.text});
  }
  if(!known.has(id)){
   outside.add(id);
   if(!unlisted.has(id))unlisted.set(id,{chapter:row.chapter,speaker:row.speaker,line:row.line});
  }
 }
 return {unique:seen.size,silent:silent.size,uncatalogued:outside.size};
}
function opening(){
 const spoken=[];
 for(const choice of ['ship','lonner']){
  const {run}=game({startFree:false,spoken});
  run(`mountViewer=()=>{};renderPortVista=()=>{};
   AudioDeck.playConversation=(speaker,lines)=>{
    for(const take of lines)AudioDeck.speak(take.line,take.speaker||speaker);
   };
   showHome();doAction('campaigns');doAction('slot:classic');
   while(cinema?.chapter.haven)updateHavenOpening(.05,false);
   while(cinema?.chapter.hearthArrival)updateHearthArrival(.05,false);
   doAction('dock:outfit');doAction('dock:bar');
   while(p.recruitment.bar<hearthMeetings.bar.length)doAction('hearth:next');
   doAction('hearth:${choice}');doAction('dock:outfit');
   while(p.recruitment.outfit<=hearthMeetings.outfit.length)doAction('hearth:next');
   doAction('hearth:accept');`);
  if(!run("step()?.kind==='meet'"))throw Error('Opening did not reach Ward');
 }
 return trace(spoken);
}
// Run the receiver at flight cadence. The accelerated campaign driver can
// reach the next step before every transmission has had time to play.
function firstFlight(){
 const spoken=[];
 const {run}=game({startFree:false,spoken});
 run(`mountViewer=()=>{};renderPortVista=()=>{};showHome();
   doAction('campaigns');doAction('slot:classic');doAction('skip');if(mode==='cine')doAction('skip');
   doAction('hearth:skip');doAction('hearth:lonner');doAction('dock:outfit');
   doAction('hearth:skip');doAction('hearth:next');doAction('hearth:accept');`);
 spoken.length=0;
 run(`doAction('launch');finishApproach();missionTarget();pilotCommand('goto');
   for(let i=0;i<800&&!p.mission.meeting?.met;i++)updateFlight(.05);
   pilotCommand('wing');
   for(let i=0;i<700&&step()?.kind==='meet';i++)updateFlight(.05);
   if(step()?.kind!=='incident')throw Error('First flight did not reach the cruiser');
   if(p.mission.isar.phase==='approach'){
    missionTarget();pilotCommand('goto');
    for(let i=0;i<1500&&p.mission.isar.phase==='approach';i++)updateFlight(.05);
   }
   // Isolate the recovery handoff from combat difficulty and exercise
   // the race between the patrol and corridor calls on a quick clear.
   for(let i=0;i<2400&&p.mission.isar.phase!=='lane';i++){
    if(p.mission.isar.phase==='combat')for(const ship of world.filter(e=>e.isarFoe&&!e.dead))hurt(ship,1e6);
    updateRadio(.05);updateIsarIncident(.05);
   }
   if(p.mission.isar.phase!=='lane')throw Error('First flight did not reach the depot lane');
   for(let i=0;i<300&&p.mission.isar.channel?.calls.length;i++){updateRadio(.05);updateIsarIncident(.05)}
   if(p.mission.isar.channel?.calls.length)throw Error('First flight radio stalled');`);
 const expected=JSON.parse(run(`JSON.stringify([
   ...['greeting','reception','escort'].map(k=>isarControlCalls[k]),
   ...isarTrafficCalls.map(([,speaker,line])=>[speaker,line]),
   ...['bridge','relief','corridor','sweep','debris','depot'].map(k=>isarControlCalls[k])
 ])`));
 const calls=new Set(spoken.map(row=>key(row.line,row.speaker)));
 const skipped=expected.filter(([speaker,line])=>!calls.has(key(line,speaker)));
 return {...trace(spoken.map(row=>({...row,chapter:1}))),skipped};
}
// Split at top-level commas, or at the operators given, outside strings.
function split(text,start=0,marks=','){
 const parts=[];let depth=0,from=start,i=start;
 for(;i<text.length;i++){
  const c=text[i];
  if(c==="'"||c==='"'||c==='`'){
   for(i++;i<text.length&&text[i]!==c;i++)if(text[i]==='\\')i++;
  }else if('([{'.includes(c))depth++;
  else if(')]}'.includes(c)){if(!depth)break;depth--}
  else if(!depth&&text.startsWith('?.',i))i++;
  else if(!depth){
   const mark=marks===','?(c===','&&c):marks==='+'?(c==='+'&&c):c==='?'||c===':'?c:text.startsWith('||',i)||text.startsWith('??',i)?text.slice(i,i+2):'';
   if(mark){parts.push([text.slice(from,i).trim(),mark]);i+=mark.length-1;from=i+1}
  }
 }
 parts.push([text.slice(from,i).trim(),'']);
 return parts;
}
// The strings an expression can turn out to be. undefined marks a branch
// whose words are only known at run time. A written sentence with more added
// after it counts by that sentence, since its opening can be recorded.
function outcomes(source,file=''){
 if(!source)return [undefined];
 const parts=split(source,0,'?');
 return parts.filter(([,mark])=>mark!=='?').map(([part])=>{
  if(/^\w+$/.test(part))part=file.match(new RegExp('\\b'+part+"=('[^'\\n]*')[;,]"))?.[1]||part;
  const [first,...rest]=split(part,0,'+').map(([piece])=>piece);
  if(!/^['"`]/.test(first))return undefined;
  try{return vm.runInNewContext('('+part+')')}catch{
   try{const opening=vm.runInNewContext('('+first+')');return rest.length&&/[.!?]\s*$/.test(opening)?opening.trim():undefined}catch{return undefined}
  }
 });
}
// Captions that nobody speaks.
const notices=[
 {speaker:'Scanner',why:'the scanner is an instrument and its readings are shown as text'},
 {line:'Another flight just came out of the debris field!',why:'a fallback; the only rescue with a second wave has its own call'}
];
function radioCalls(){
 const {run}=game();run('globalThis.radioTable=(()=>{'+helpers+'\nreturn code=>eval(code)})()');
 const silent=[],text=[],open={},unclassified=[],seen=new Set();let calls=0,voiced=0;
 const check=(at,speaker,line)=>{
  const note=notices.find(rule=>rule.speaker===speaker||rule.line===line);
  if(note){text.push({at,speaker,line,why:note.why});return true}
  seen.add(speaker+'\n'+line);
  if(line&&clips[key(line,speaker)])return true;
  silent.push({at,speaker,line,catalogued:known.has(key(line||'',speaker))});return false;
 };
 for(const file of fs.readdirSync('src').filter(name=>name.endsWith('.js')&&name!=='voice-clips.js')){
  const source=fs.readFileSync('src/'+file,'utf8');
  const find=pattern=>[...source.matchAll(pattern)].map(match=>[match.index,split(source,match.index+match[0].length).map(([part])=>part)]);
  // These files use the name for a helper of their own.
  const local=file!=='simulation.js'&&/(?:\b(?:const|let|function)\s+|,)say\s*[=(](?![=])/.test(source);
  const spoken=local?[]:find(/(?<![\w$.]|function )say\(/g);
  // A failed contract is read out by Dispatch.
  const failures=find(/(?<![\w$.]|function )(?:settleFailedContract|failContract)\(/g).map(([index,[reason,who]])=>[index,[reason,who||"'Dispatch'"]]);
  const fields=find(/[{,\s]radio:(?=['"`])/g).map(([index,[words]])=>[index,[words,'?']]);
  for(const [index,[words,speaker,,,performer]] of [...spoken,...failures,...fields]){
   const at=file+':'+source.slice(0,index).split('\n').length,actor=performer||speaker;calls++;
   const lines=outcomes(words,source),names=!actor||actor==='undefined'?['Flight control']:outcomes(actor);
   const fixed=lines.every(line=>typeof line==='string')&&(actor==='?'||names.every(name=>typeof name==='string'));
   if(!fixed){
    const rows=tables[file]||{},entry=rows[words]||rows[Object.keys(rows).find(start=>start.length>7&&words.startsWith(start))]||rows['*'];
    if(!entry){unclassified.push({at,words:words.slice(0,80),speaker:actor});continue}
    if(entry.startsWith('open:')){(open[entry.slice(5)]??=[]).push(at);
     // The other branch of a choice can still be a written line.
     for(const line of lines)if(typeof line==='string'&&line&&typeof names[0]==='string')check(at,names[0],line);
     continue}
    let pairs;
    try{pairs=Array.from(run('radioTable('+JSON.stringify('['+entry+'].flat()')+')'))}catch(error){unclassified.push({at,words:entry,error:error.message});continue}
    if(!pairs.length)unclassified.push({at,words:entry,error:'the table is empty'});
    if(pairs.map(([who,line])=>check(at,who,line)).every(Boolean))voiced++;
    continue;
   }
   let good=true;
   for(let [index,line] of lines.entries()){
    if(!line)continue;
    // Two choices of the same length are made on the same condition.
    let who=names.length===lines.length?[names[index]]:names;const cut=line.indexOf(' — ');
    if(cut>=0){who=[line.slice(0,cut)];line=line.slice(cut+3)}
    // A radio: field may leave its speaker to the code that plays it.
    if(actor==='?'&&cut<0){if(!Object.keys(clips).some(id=>id.endsWith('\n'+line)))silent.push({at,speaker:'?',line}),good=false}
    else good=check(at,who.find(name=>clips[key(line,name)])||who[0],line)&&good;
   }
   if(good)voiced++;
  }
 }
 const once=new Map(silent.map(row=>[row.speaker+'\n'+row.line,row]));
 return {calls,complete:voiced,lines:seen.size,silent:[...once.values()],notices:text,open,unclassified};
}
const radio=radioCalls();
const intro=opening(),flight=firstFlight();
const traces=process.argv.slice(2).map(file=>({file,...trace(read(file).lines)}));
console.log(JSON.stringify({catalog:catalog.length,mapped:Object.keys(clips).length,missing,broken,
 openingThroughLoan:intro,firstFlightThroughRecovery:flight,traces,radioCalls:radio,unlisted:[...unlisted.values()],pending:[...pending.values()]},null,2));
if(broken.length||intro.silent||intro.uncatalogued||flight.skipped.length||radio.silent.length||radio.unclassified.length)process.exitCode=1;
