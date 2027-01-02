const fs=require('node:fs');
const vm=require('node:vm');
for(const name of ['registry','universe','retail-turrets','expansion','campaign','classic-campaign','display-names','voice-bank'])vm.runInThisContext(fs.readFileSync('src/'+name+'.js','utf8'),{filename:name+'.js'});
const lines=[];
function add(line,speaker='Flight control'){if(!line)return;const split=line.indexOf(' — ');if(split>=0){speaker=line.slice(0,split);line=line.slice(split+3)}const key=VoiceBank.key(line,speaker);if(lines.some(x=>x.key===key))return;lines.push({key,line,speaker,text:DisplayNames.text(line),profile:VoiceBank.profile(speaker)});}
for(const campaign of [ClassicStory,Story])for(const chapter of campaign){for(const f of [...(chapter.scenes||[]),...(chapter.outro||[])])add(f.line,f.speaker);for(const st of chapter.steps)if(st.radio||!st.wayfarer&&!st.refugeRoom&&!st.expedition&&!st.quillRoom&&!st.wagerRoom&&!st.bellRoom&&!st.krellRoom&&!st.archRoom&&!st.kesselRoom&&!st.evacRoom&&!st.lairRoom&&!st.rescueRoom&&!st.yardRoom&&!st.bellFlight&&st.kind!=='wagerRace')add(st.radio||st.text);}
for(const relic of Universe.artifacts)add(relic.lore,'Ship computer');
add('You are clear to jump. Line up on the blue lights.','Lane control');
add('Gravitational shear stable. Hold this heading.','Ship computer');
add('Shield failure.','Ship computer');add('Incoming missile.','Ship computer');add('Incoming missile. Deploy countermeasures.','Ship computer');add('Lane coupling confirmed. Maintain formation.','Lane control');add('Lane release confirmed. You have the controls.','Lane control');add('Lane disengaged. Manual flight.','Ship computer');
const miningCrews=vm.runInNewContext(fs.readFileSync('src/walker-mining.js','utf8')+'\nwalkerShiftRadio');
for(const {speaker,...calls} of miningCrews)for(const line of Object.values(calls)){
 add(line,speaker);lines.find(entry=>entry.key===VoiceBank.key(line,speaker)).scene='saffron-shift';
}
const furnaceCrew=vm.runInNewContext(fs.readFileSync('src/walker-mining.js','utf8')+'\nfurnaceShiftRadio');
for(const [key,line] of Object.entries(furnaceCrew))if(key!=='speaker'){
 add(line,furnaceCrew.speaker);lines.find(entry=>entry.key===VoiceBank.key(line,furnaceCrew.speaker)).scene='furnace-shift';
}
for(const line of ['Radiation detected.','High radiation. Find cover.','Stellar heat. Turn back.']){
 add(line,'Ship computer');lines.find(entry=>entry.key===VoiceBank.key(line,'Ship computer')).scene='dosimeter';
}
add('Sensor range reduced.','Ship computer');
for(const line of Object.values(VoiceBank.environmentWarnings)){
 add(line,'Ship computer');lines.find(entry=>entry.key===VoiceBank.key(line,'Ship computer')).scene='environment-warning';
}
for(const line of [...Universe.systems.map(system=>VoiceBank.arrivalLine(system.name)),VoiceBank.frostlineFog]){
 add(line,'Ship computer');
 lines.find(entry=>entry.key===VoiceBank.key(line,'Ship computer')).scene='system-arrival';
}
const furnaceWatch=vm.runInNewContext(fs.readFileSync('src/gloaming-station.js','utf8')+'\n({speaker:furnaceWatchCaptain,lines:[...furnaceWatchPosts.map(e=>e.call),furnaceWatchHostile]})');
for(const line of furnaceWatch.lines){
 add(line,furnaceWatch.speaker);lines.find(entry=>entry.key===VoiceBank.key(line,furnaceWatch.speaker)).scene='furnace-watch';
}
const freightCrews=vm.runInNewContext(fs.readFileSync('src/freight-radio.js','utf8')+'\nObject.values(freightCrews)');
for(const {speaker,...calls} of freightCrews)for(const line of Object.values(calls)){
 add(line,speaker);lines.find(entry=>entry.key===VoiceBank.key(line,speaker)).scene='five-bells-cross-fix';
}
const homeward=vm.runInNewContext(fs.readFileSync('src/meridian-return.js','utf8')+'\nObject.values(homewardRadio)');
for(const [speaker,line] of homeward){add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='meridian-homebound'}
const junction=vm.runInNewContext(fs.readFileSync('src/juniper-escort.js','utf8')+'\nObject.values(juniperRadio)');
for(const [speaker,line] of junction){add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='juniper-escort'}
const receiving=vm.runInNewContext(fs.readFileSync('src/juniper-escort.js','utf8')+'\nObject.values(slateHandoffTalk)');
for(const [speaker,line] of receiving){add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='slate-handoff'}
const pod=vm.runInNewContext(fs.readFileSync('src/ashby-recovery.js','utf8')+'\nObject.values(ashbyPodRadio)');
for(const [speaker,line] of pod){add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='ashby-recovery'}
const transfer=vm.runInNewContext(fs.readFileSync('src/brasswater-transfer.js','utf8')+'\nObject.values(brasswaterRadio)');
for(const [speaker,line] of transfer){add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='brasswater-transfer'}
const relief=vm.runInNewContext(fs.readFileSync('src/verdant-relief.js','utf8')+'\nObject.values(reliefRadio)');
for(const [speaker,line] of relief){add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='verdant-relief'}
const watch=vm.runInNewContext(fs.readFileSync('src/ashby-customs.js','utf8')+'\nObject.values(watchBriefing)');
for(const [speaker,line] of watch){add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='red-mesa-watch'}
const outbound=vm.runInNewContext(fs.readFileSync('src/ashby-departure.js','utf8')+'\nObject.values(ashbyDepartureCalls)');
for(const [speaker,line] of outbound){add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='ashby-departure'}
const convoy=vm.runInNewContext(fs.readFileSync('src/foundry-convoy.js','utf8')+'\nObject.values(foundryDialogue)');
const depot=vm.runInNewContext(fs.readFileSync('src/depot-assault.js','utf8')+'\nObject.values(depotCalls)');
for(const [speaker,line] of depot){add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='depot-rendezvous'}
const patrol=vm.runInNewContext(fs.readFileSync('src/patrol-sweep.js','utf8')+'\nObject.values(patrolRadio)');
const returning=vm.runInNewContext(fs.readFileSync('src/patrol-sweep.js','utf8')+'\nhomewardCalls.map(([,speaker,line])=>[speaker,line])');
for(const st of ClassicStory[0].steps){add(st.distress);add(st.reinforcement)}
const replies=vm.runInNewContext(fs.readFileSync('src/foundry-patrol.js','utf8')+
  "\nObject.values(wardReplies).flatMap(r=>[[r.speaker||'Ward',r.answer],['Ward',r.callback]])");
for(const [speaker,line] of [...convoy,...replies,...patrol,...returning])add(line,speaker);
const custody=vm.runInNewContext(fs.readFileSync('src/ashby-custody.js','utf8')+'\nObject.values(custodyRadio)');
for(const [speaker,line] of custody)add(line,speaker);
const customs=vm.runInNewContext(fs.readFileSync('src/ashby-customs.js','utf8')+'\nObject.values(customsRadio)');
for(const [speaker,line] of customs)add(line,speaker);
const hunting=vm.runInNewContext(fs.readFileSync('src/ashby-pursuit.js','utf8')+'\nObject.values(huntRadio)');
for(const [speaker,line] of hunting)add(line,speaker);
const escape=vm.runInNewContext(fs.readFileSync('src/hearth-blockade.js','utf8')+'\nObject.values(escapeRadio)');
const beckford=vm.runInNewContext(fs.readFileSync('src/beckford.js','utf8')+'\nObject.values(beckfordTalk).flatMap(value=>Array.isArray(value[0])?value:[value])');
const flightMath=fs.readFileSync('src/flight-math.js','utf8');
const sphere=vm.runInNewContext(flightMath+'\n'+fs.readFileSync('src/sphere-assault.js','utf8')+'\nObject.values(sphereTalk)');
for(const [speaker,line] of sphere)add(line,speaker);
const evacuation=vm.runInNewContext(fs.readFileSync('src/juniper-evacuation.js','utf8')+'\nObject.entries(evacuationTalk)');
for(const [key,[speaker,line]] of evacuation){
 add(line,speaker);
 if(key.startsWith('school'))lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='school-line';
}
const lair=vm.runInNewContext(fs.readFileSync('src/choir-lair.js','utf8')+'\nObject.entries(lairTalk)');
for(const [key,[speaker,line]] of lair){
 add(line,speaker);
 if(key.startsWith('cup'))lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='last-cup';
}
const rescue=vm.runInNewContext(fs.readFileSync('src/presidential-rescue.js','utf8')+'\nrescueTalk');
for(const [key,[speaker,line]] of Object.entries(rescue)){
 add(line,speaker);
 if(key.startsWith('linnet'))lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='linnet';
 if(key.startsWith('may'))lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='little-may';
}
const kessel=vm.runInNewContext(fs.readFileSync('src/directorate-extraction.js','utf8')+'\n[...Object.values(kesselTalk),...Object.values(kesselFlightTalk),...Object.values(kesselDeckTalk)]');
for(const [speaker,line] of kessel)add(line,speaker);
const arch=vm.runInNewContext(fs.readFileSync('src/arch-sortie.js','utf8')+'\nObject.values(archTalk)');
for(const [speaker,line] of arch)add(line,speaker);
const yard=vm.runInNewContext(fs.readFileSync('src/shipyard-raid.js','utf8')+'\nObject.values(yardTalk)');
const krell=vm.runInNewContext(fs.readFileSync('src/krell-refuge.js','utf8')+'\nObject.values(krellTalk)');
const bell=vm.runInNewContext(fs.readFileSync('src/bellwether.js','utf8')+'\nObject.values(bellTalk)');
const wager=vm.runInNewContext(fs.readFileSync('src/wager-race.js','utf8')+'\nObject.values(wagerTalk)');
const quill=vm.runInNewContext(fs.readFileSync('src/quill-expedition.js','utf8')+'\nObject.values(quillTalk)');
const wayfarer=vm.runInNewContext(fs.readFileSync('src/wayfarer.js','utf8')+'\nObject.values(wayfarerTalk)');
for(const [speaker,line] of [...escape,...beckford,...wayfarer,...quill,...wager,...bell,...krell,...yard])add(line,speaker);
const departure=vm.runInNewContext(fs.readFileSync('src/hearth-departure.js','utf8')+
  '\nObject.values(departureTalk).flatMap(value=>Array.isArray(value[0])?value:[value])');
for(const [speaker,line] of departure)add(line,speaker);
const rescueFlight=vm.runInNewContext(fs.readFileSync('src/pale-reach-defense.js','utf8')+'\nObject.values(defenseCalls)');
for(const [speaker,line] of rescueFlight)add(line,speaker);
const returningFlight=vm.runInNewContext(fs.readFileSync('src/sunward-return.js','utf8')+'\n[...Object.values(returnCalls),...Object.values(captainLines)]');
for(const [speaker,line] of returningFlight)add(line,speaker);
const ward=vm.runInNewContext(fs.readFileSync('src/beckford.js','utf8')+'\nObject.values(wardCalls)');
for(const [speaker,line] of ward){
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='night-launch';
}
const nightClass=vm.runInNewContext(fs.readFileSync('src/night-class.js','utf8')+'\nObject.values(nightClassLines)');
for(const line of nightClass){
 add(line,'Ruth Denby');
 lines.find(r=>r.key===VoiceBank.key(line,'Ruth Denby')).scene='night-class';
}
const quay=vm.runInNewContext(fs.readFileSync('src/quay-residents.js','utf8')+`
 quayRoom.people.map(q=>[q.name,q.intro,q.returning,...(q.refusal||[]),
  ...q.rumors.map(([key])=>quayRoom.lines[key]),
  ...[q.missionReplies,q.bribeLines,q.receipts,q.reportLines].flatMap(rows=>Object.values(rows||{})),
  ...(q.id==='wynn'?[...Object.values(quayTinReplies),...Object.values(quayLines)]:[])])
`,{anchorBarBody:null});
for(const [speaker,...dialogue] of quay)for(const line of dialogue){
 add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='quay-bakery';
}
const scholars=vm.runInNewContext(fs.readFileSync('src/scholar-residents.js','utf8')+`
 scholarRoom.people.map(q=>[q.name,...(q.id==='denby'?[]:[q.intro,q.returning,...q.refusal]),
  ...(q.id==='denby'?Object.values(cycleTutor):[cycleWitness[q.id]]),
  ...q.rumors.map(([key])=>scholarRoom.lines[key]),
  ...[q.missionReplies,q.bribeLines,q.receipts,q.reportReceipts,q.reportLines].flatMap(rows=>Object.values(rows||{}))])
`,{nightClassLines:{},anchorBarBody:null});
for(const [speaker,...dialogue] of scholars)for(const line of dialogue){
 add(line,speaker);
 lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='university-bar';
}
const seventh=vm.runInNewContext(fs.readFileSync('src/scholar-residents.js','utf8')+`
 scholarRoom.people.map(q=>[q.name,...(q.id==='denby'?Object.values(seventhLines):[paperWitnesses[q.id][1]])])
`,{nightClassLines:{},anchorBarBody:null});
for(const [speaker,...dialogue] of seventh)for(const line of dialogue){
 add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='seventh-paper';
}
const eyelets=vm.runInNewContext(fs.readFileSync('src/sunward-return.js','utf8')+'\nObject.values(eyeletLines)');
for(const [speaker,line] of eyelets){
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='third-eyelet';
}
const barrera=vm.runInNewContext(fs.readFileSync('src/barrera-convoy.js','utf8')+'\n[...Object.values(barreraRadio),...Object.values(passageDeskLines)]');
for(const [speaker,line] of barrera){add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='sable-passage'}
// The lighter's escort track is computed when the module loads.
const vectors=vm.runInNewContext(flightMath+'\nV');
const sunward=vm.runInNewContext(fs.readFileSync('src/sunward-witness.js','utf8')+'\nObject.values(witnessRadio)',{V:vectors});
for(const [speaker,line] of sunward){add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='sunward-interception'}
const copper=vm.runInNewContext(fs.readFileSync('src/lonner-warning.js','utf8')+'\nObject.values(copperRoadRadio)');
for(const [speaker,line] of copper){add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='copper-road'}
const canteen=vm.runInNewContext(fs.readFileSync('src/lonner-warning.js','utf8')+'\nObject.values(canteenTalk)');
for(const [speaker,line] of canteen){add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='canteen-offer'}
const warning=vm.runInNewContext(fs.readFileSync('src/lonner-warning.js','utf8')+'\n[...Object.values(warningRooms).flat(),...Object.values(warningMemory),...Object.values(witnessReport)]');
for(const [speaker,line] of warning)add(line,speaker);
const ashby=vm.runInNewContext(fs.readFileSync('src/ashby-briefing.js','utf8')+
  "\n[...Object.values(ashbyRooms).flat(),...Object.values(ashbyGateRadio),...Object.values(ashbyQuestions).flatMap(q=>[['Elias Rook',q.ask],['Silas Lonner',q.reply]]),...Object.values(ashbyHandoff)]");
for(const [speaker,line] of ashby)add(line,speaker);
// The flight director can speak between stages. Include its scheduled
// arrivals as well as the direct calls triggered by distance and events.
const isarScript=fs.readFileSync('src/isar-incident.js','utf8');
const isarCalls=vm.runInNewContext(isarScript.split('const isarVolleyStart')[0]+
  '\n[...isarTrafficCalls.map(([,speaker,line])=>[speaker,line]),...Object.values(isarControlCalls)]');
function flightLine(speaker,line,scene){
 add(line,speaker);
 lines.find(entry=>entry.key===VoiceBank.key(line,speaker)).scene=scene;
}
for(const [speaker,line] of isarCalls)flightLine(speaker,line,'isar-flight');
for(const line of [...Object.values(VoiceBank.clearance),'Trade lane disrupted. Emergency release. You have the controls.'])
 flightLine('Lane control',line,'traffic-control');
const opening=vm.runInNewContext(fs.readFileSync('src/hearth-recruitment.js','utf8')+
  '\n[...hearthMeetings.bar,...hearthMeetings.outfit,...Object.values(hearthCounterLines),'+
  '...Object.values(hearthConcerns).flatMap(c=>[[\'Elias Rook\',c.ask],[\'Kade\',c.answer],[\'Kade\',c.returnLine],[\'Kade\',c.callback]])]');
for(const [speaker,line] of opening){
  add(line,speaker);
  lines.find(entry=>entry.key===VoiceBank.key(line,speaker)).scene='hearth';
}
const haven=vm.runInNewContext(fs.readFileSync('src/haven-opening.js','utf8').split('const havenDomes')[0]+'\nhavenRadio');
for(const {line,speaker} of haven){
 add(line,speaker);lines.find(entry=>entry.key===VoiceBank.key(line,speaker)).scene='haven-opening';
}
const arrival=vm.runInNewContext(fs.readFileSync('src/hearth-arrival.js','utf8').split('const hearthArrivalEnd')[0]+'\nhearthArrivalLines');
for(const [,speaker,line] of arrival){
 add(line,speaker);lines.find(entry=>entry.key===VoiceBank.key(line,speaker)).scene='hearth-arrival';
}
for(const record of lines)if(/\b(Silverton|Pueblo)\b/.test(record.line))record.scene='brasswater';
const surveyLines=vm.runInNewContext(fs.readFileSync('src/field-survey.js','utf8')+'\nObject.values(surveyRadio)');
for(const line of surveyLines){
 add(line,'Lane control');
 lines.find(entry=>entry.key===VoiceBank.key(line,'Lane control')).scene='field-survey';
}
const strikeLines=vm.runInNewContext(fs.readFileSync('src/board-strike.js','utf8')+'\nObject.values(strikeTalk)');
for(const [speaker,line] of strikeLines){
 add(line,speaker);
 lines.find(entry=>entry.key===VoiceBank.key(line,speaker)).scene='board-strike';
}
const courierLines=vm.runInNewContext(fs.readFileSync('src/board-courier.js','utf8')+'\nObject.values(courierTalk)');
for(const [speaker,line] of courierLines){
 add(line,speaker);
 lines.find(entry=>entry.key===VoiceBank.key(line,speaker)).scene='board-courier';
}
const escortLines=vm.runInNewContext(fs.readFileSync('src/board-escort.js','utf8')+'\nObject.entries(escortCalls).map(([key,line])=>[escortSpeaker(key),line])');
for(const [speaker,line] of escortLines){
 add(line,speaker);
 lines.find(entry=>entry.key===VoiceBank.key(line,speaker)).scene='board-escort';
}
const bountyLines=vm.runInNewContext(fs.readFileSync('src/bounty.js','utf8')+'\nObject.values(bountyRadio)');
for(const line of bountyLines){
 add(line,'Lane control');
 lines.find(entry=>entry.key===VoiceBank.key(line,'Lane control')).scene='bounty';
}
const warrantLines=vm.runInNewContext(fs.readFileSync('src/board-warrant.js','utf8')+'\nObject.values(warrantTalk)');
for(const [speaker,line] of warrantLines){
 add(line,speaker);
 lines.find(entry=>entry.key===VoiceBank.key(line,speaker)).scene='board-warrant';
}
const borderLines=vm.runInNewContext(fs.readFileSync('src/board-border.js','utf8')+'\nObject.values(borderTalk)');
for(const [speaker,line] of borderLines){
 add(line,speaker);
 lines.find(entry=>entry.key===VoiceBank.key(line,speaker)).scene='board-border';
}
const arrestLines=vm.runInNewContext(fs.readFileSync('src/board-prisoner.js','utf8')+'\nObject.values(arrestTalk)');
for(const [speaker,line] of arrestLines){
 add(line,speaker);
 lines.find(entry=>entry.key===VoiceBank.key(line,speaker)).scene='board-prisoner';
}
const disposalLines=vm.runInNewContext(fs.readFileSync('src/board-disposal.js','utf8')+'\nObject.values(disposalTalk)');
for(const line of disposalLines){
 add(line,'Lane control');
 lines.find(entry=>entry.key===VoiceBank.key(line,'Lane control')).scene='board-disposal';
}
const recoveryLines=vm.runInNewContext(fs.readFileSync('src/freight-recovery.js','utf8')+'\nObject.values(recoveryRadio)');
for(const line of recoveryLines){
 add(line,'Lane control');
 lines.find(entry=>entry.key===VoiceBank.key(line,'Lane control')).scene='freight-recovery';
}
const freightLogs=vm.runInNewContext(fs.readFileSync('src/freight-recovery.js','utf8')+'\nrecoveryLogs.flatMap(([speaker,line],i)=>[[speaker,line],[speaker,recoveryReplies[i]]])');
for(const [speaker,line] of freightLogs){
 add(line,speaker);
 lines.find(entry=>entry.key===VoiceBank.key(line,speaker)).scene='freight-recovery';
}
const residentData=vm.createContext({DisplayNames});
for(const name of ['hearth-resident-rumors','hearth-residents','quiet-hollow-residents']){
 vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),residentData,{filename:name+'.js'});
}
const quietBar=vm.runInContext('quietResidentRoom',residentData);
const residentReplies=vm.runInContext('residentReplies',residentData);
for(const person of quietBar.people){
 const dialogue=[person.intro,...person.rumors.map(([id])=>quietBar.lines[id]),residentReplies.returning];
 if(person!==quietBar.people[0])dialogue.push(residentReplies.coldFirst,residentReplies.coldReturn);
 if(person.misn)dialogue.push(...Object.values(residentReplies.mission));
 if(person.tip)dialogue.push(residentReplies.alreadyKnown,residentReplies.coordinates);
 if(person.bribes?.length)dialogue.push(...person.bribes.map(residentReplies.introduction));
 if(person.tip||person.bribes?.length)dialogue.push(residentReplies.shortPayment);
 for(const line of dialogue){
  add(line,person.name);
  lines.find(record=>record.key===VoiceBank.key(line,person.name)).scene='quiet-hollow-bar';
 }
}
for(const name of ['foundry-resident-rumors','slate-resident-rumors','cobalt-resident-rumors','waystation-residents','meridian-bar-survey','meridian-residents']){
 vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),residentData,{filename:name+'.js'});
}
const waystation=vm.runInContext(`(()=>{
 const room=meridianResidentRoomFor('Newark Station');
 return room.people.map(person=>{
  const quotes=(person.knowledge||[]).map(([id])=>room.fixes[id]?.quote).filter(Boolean);
  const dialogue=[person.intro,...quotes];
  if(quotes.length)dialogue.push(residentReplies.coordinates,residentReplies.returning);
  if(person===room.people[0]){
   dialogue.push(...person.rumors.map(([id])=>room.lines[id]),residentReplies.returning,residentReplies.shortPayment);
   for(const faction of person.bribes)dialogue.push(person.bribeLines[faction],residentReplies.introduction(faction));
  }
  return {speaker:person.name,dialogue};
 });
})()`,residentData);
for(const {speaker,dialogue} of waystation)for(const line of dialogue){
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='waystation-nine-bar';
}
const schoolLines=vm.runInNewContext(fs.readFileSync('src/first-water.js','utf8')+'\nswimLines');
for(const [id,line] of Object.entries(schoolLines)){
 const speaker=['notice','offer','waiting','home'].includes(id)?'Ora Pell':'Tavi Sess';
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='first-water';
}
const siblings=vm.runInNewContext(fs.readFileSync('src/tank-residents.js','utf8')+`
 [tankRoom,spindleRoom].map((room,i)=>{
  const {name,intro,returning}=room.people[0],l=knockLines;
  return [name,intro,returning,...(i?[l.pipe,l.wait,l.climb,knockCalls.awake.answer,knockCalls.home.answer]:[l.child,l.ask,l.heard])];
 })`,{anchorBarBody:null});
for(const [speaker,...dialogue] of siblings)for(const line of dialogue){
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='through-the-floor';
}
const anchorCast=vm.runInNewContext(fs.readFileSync('src/tank-residents.js','utf8')+'\n'+fs.readFileSync('src/borrowed-coat.js','utf8')+`
 [tankRoom,spindleRoom].flatMap(room=>room.people.slice(1).map(person=>{
  const {id,name,intro,returning,rumors,bribeLines,missionReplies}=person;
  const scene=id==='fen'||id==='pad'?'third-case':id==='san'||id==='jen'?'borrowed-coat':'anchor-guests';
  const speech=scene==='third-case'?blackoutLines[id]:coatLines[id];
  return {name,scene,lines:[intro,returning,...rumors.map(([key])=>room.lines[key]),...Object.values(bribeLines||{}),
   ...Object.values(missionReplies||{}),...Object.values(speech||{}),...Object.values(person.receipts||{}),
   ...Object.values(person.reportLines||{}),...Object.values(person.reportReceipts||{}),...person.refusal]};
 }))`,{anchorBarBody:null});
for(const {name,scene,lines:dialogue} of anchorCast)for(const line of dialogue){
 add(line,name);
 lines.find(record=>record.key===VoiceBank.key(line,name)).scene=scene;
}
const winterCast=vm.runInNewContext(fs.readFileSync('src/tank-residents.js','utf8')+'\n'+fs.readFileSync('src/cedar-winter.js','utf8')+`
 Object.entries(winterLines).map(([id,lines])=>[spindleRoom.byId.get(id).name,...Object.values(lines)])`,{anchorBarBody:null});
for(const [speaker,...dialogue] of winterCast)for(const line of dialogue){
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='cedar-winter';
}
const cylinder=vm.runInNewContext(fs.readFileSync('src/night-cylinder.js','utf8')+'\ncylinderLines');
for(const [id,speaker] of [['uli','Uli Sorn'],['edda','Edda Sorn']])for(const line of Object.values(cylinder[id])){
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='night-cylinder';
}
const nightShift=vm.runInNewContext(fs.readFileSync('src/anchor-residents.js','utf8')+`
 anchorRoom.people.map(person=>{
  const {id,name,intro,returning,rumors,cover,bribeLines,receipts}=person;
  const {thanks,...porter}=anchorBellLines;
  return [name,intro,returning,...rumors.map(([key])=>anchorRoom.lines[key]),...Object.values(person.missionReplies||{}),
   ...Object.values(anchorWatchLines[id]||{}),
   ...Object.values(bribeLines||{}),...Object.values(receipts||{}),
   ...(id==='paz'?Object.values(porter):[cover,thanks])];
 })`);
for(const [speaker,...dialogue] of nightShift)for(const line of dialogue){
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='silver-anchor';
}
const willowTakes=vm.runInNewContext(fs.readFileSync('src/willow-weigh-house.js','utf8')+'\nObject.values(willowVoices)');
for(const [speaker,line] of willowTakes){
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='willow-scales';
}
const fennTakes=vm.runInNewContext(fs.readFileSync('src/fenn-flight.js','utf8')+'\nfennVoices');
for(const [speaker,dialogue] of Object.entries(fennTakes))for(const line of Object.values(dialogue)){
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='fenn-flight';
}
const supper=vm.runInNewContext(fs.readFileSync('src/verdant-counter.js','utf8')+`
 verdantRoom.people.map(person=>[person.name,person.intro,person.returning,
  ...person.rumors.map(([key])=>verdantRoom.lines[key]),
  ...['missionReplies','bribeLines','receipts','reportLines','reportReceipts'].flatMap(k=>Object.values(person[k]||{})),
  ...Object.values(supperLines[person.id]||{})])`);
for(const [speaker,...dialogue] of supper)for(const line of dialogue){
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='verdant-counter';
}
const bread=vm.runInNewContext(fs.readFileSync('src/night-bread.js','utf8')+'\nbreadLines');
for(const [id,script] of Object.entries(bread)){
 const speaker=id==='kit'?'Kit Avra':'Eli Verret';
 for(const line of Object.values(script)){
  add(line,speaker);
  lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='night-bread';
 }
}
const lift=vm.runInNewContext(fs.readFileSync('src/lift-test.js','utf8')+`
 [...[...liftRoom.people,liftOperator].map(person=>[person.name,person.intro,person.returning,
  ...person.rumors.map(([key])=>liftRoom.lines[key]),
  ...['missionReplies','bribeLines','receipts','reportLines','reportReceipts'].flatMap(k=>Object.values(person[k]||{}))]),
  ...Object.entries(liftLines).map(([id,script])=>[id==='uli'?'Uli Sorn':liftRoom.byId.get(id).name,...Object.values(script)])]`,
 {spindleRoom:{byId:new Map()}});
for(const [speaker,...dialogue] of lift)for(const line of dialogue){
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='lift-test';
}
const platform=vm.runInNewContext(['verdant-counter','quiet-reach'].map(name=>
 fs.readFileSync('src/'+name+'.js','utf8')).join('\n')+`
 [...bellowsRoom.people.map(person=>[person.name,person.intro,person.returning,
  ...person.rumors.map(([key])=>bellowsRoom.lines[key]),
  ...['missionReplies','bribeLines','receipts','reportLines','reportReceipts'].flatMap(k=>Object.values(person[k]||{}))]),
  ...Object.entries(bellowsLines).map(([id,script])=>[(bellowsRoom.byId.get(id)||verdantRoom.byId.get(id)).name,...Object.values(script)])]`);
for(const [speaker,...dialogue] of platform)for(const line of dialogue){
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='second-part';
}
const receipts=vm.runInNewContext(fs.readFileSync('src/quiet-reach.js','utf8')+
 '\nObject.entries(platformLines).map(([id,takes])=>[bellowsRoom.byId.get(id).name,...Object.values(takes)])');
for(const [speaker,...dialogue] of receipts)for(const line of dialogue){
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='return-half';
}
const seat=vm.runInNewContext(['verdant-counter','quiet-reach','second-seat'].map(name=>
 fs.readFileSync('src/'+name+'.js','utf8')).join('\n')+`
 [...Object.entries(reliefLines).map(([id,takes])=>[(bellowsRoom.byId.get(id)||verdantRoom.byId.get(id)).name,...Object.values(takes)]),
  ['Elias Rook',...Object.values(seatQuestions)],...seatVoices.map(actor=>[actor,...Object.values(seatScript)])]`);
for(const [speaker,...dialogue] of seat)for(const line of dialogue){
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='second-seat';
}
const post=vm.runInNewContext(fs.readFileSync('src/hearth-post.js','utf8')+'\n({postRadio,windowLines,haroLines})');
for(const [cast,linesById] of [['Ira Noll · Night Sort',post.postRadio],['Bess Lask',post.windowLines],['Haro Lask',post.haroLines]]){
 for(const [id,line] of Object.entries(linesById)){
  const speaker=id==='slot'?'Lane control':cast;
  add(line,speaker);
  lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='night-sort';
 }
}
const {wardLines,letters}=vm.runInNewContext(fs.readFileSync('src/folio-evidence.js','utf8')+
 '\n({wardLines:wardTransfers.map(([name],i)=>({name,...wardTrack(i)})),letters:Object.values(wardLetters)})',{wardSpool});
for(const [i,{name,line,call,response}] of wardLines.entries()){
 add(line,'Frostline infirmary');
 const record=lines.at(-1);
 record.scene='ward-transfer';
 record.parts=[['Infirmary nurse',call],[i===5?'Infirmary nurse':name,response]];
}
for(const [speaker,line] of letters){
 add(line,speaker);
 lines.find(record=>record.key===VoiceBank.key(line,speaker)).scene='ward-post';
}
const laundry=vm.runInNewContext(fs.readFileSync('src/frostline-laundry.js','utf8')+'\n({laundryLines,laundryCrew})',{anchorBarBody:null});
for(const [speaker,words] of [['Hettie March',Object.values(laundry.laundryLines)],
 ...laundry.laundryCrew.map(q=>[q.name,[q.intro,q.returning,q.rumor,...(q.refusal||[]),
  ...[q.bribeLines,q.receipts,q.reportLines,q.reportReceipts].flatMap(group=>Object.values(group||{}))]])]){
 for(const line of words){
  add(line,speaker);
  lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='laundry';
 }
}
const bells=vm.runInNewContext(fs.readFileSync('src/yard-bells.js','utf8')+'\n({yardBellLines,yardBellRoom})',{anchorBarBody:null});
for(const q of bells.yardBellRoom.people){
 const words=[q.intro,q.returning,...(q.refusal||[]),...q.rumors.map(([id])=>bells.yardBellRoom.lines[id]),
  ...[q.bribeLines,q.receipts,q.reportLines,q.reportReceipts].flatMap(group=>Object.values(group||{}))];
 if(q.id==='arlen')words.push(...Object.values(bells.yardBellLines));
 for(const line of words){
  add(line,q.name);
  lines.find(r=>r.key===VoiceBank.key(line,q.name)).scene='yard-bells';
 }
}
const nightList=vm.runInNewContext(fs.readFileSync('src/downriver-desk.js','utf8')+'\nnightListLines');
const ropeRoom=vm.runInNewContext(fs.readFileSync('src/downriver-desk.js','utf8')+'\nropeRoomLines');
for(const line of Object.values(ropeRoom)){
 add(line,'Ellis Ward');
 lines.find(r=>r.key===VoiceBank.key(line,'Ellis Ward')).scene='rope-room';
}
for(const line of Object.values(nightList)){
 add(line,'Ellis Ward');
 lines.find(r=>r.key===VoiceBank.key(line,'Ellis Ward')).scene='night-list';
}
const lastOrders=vm.runInNewContext(fs.readFileSync('src/last-orders.js','utf8')+'\nlastOrdersLines');
for(const line of Object.values(lastOrders)){
 add(line,'Oren Pell');
 lines.find(r=>r.key===VoiceBank.key(line,'Oren Pell')).scene='last-orders';
}
const family=vm.runInNewContext(fs.readFileSync('src/field-survey.js','utf8')+'\noltLines');
for(const [speaker,script] of Object.entries(family))for(const line of Object.values(script)){
 add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='borrowed-suit';
}
const refit=vm.runInNewContext(fs.readFileSync('src/register-refit.js','utf8')+'\nregisterRefitLine');
add(refit,'Kade');lines.find(r=>r.key===VoiceBank.key(refit,'Kade')).scene='register-refit';
const passing=vm.runInNewContext(fs.readFileSync('src/register-talk.js','utf8')+'\nregisterTalk');
for(const [speaker,line] of Object.values(passing).flatMap(legs=>Object.values(legs).flat())){
 add(line,speaker);lines.find(r=>r.key===VoiceBank.key(line,speaker)).scene='register-talk';
}
const seatLead=vm.runInNewContext(fs.readFileSync('src/second-seat.js','utf8').match(/const seatChart=('[^']+');/)[1]);
for(const line of [VoiceBank.restored,seatLead]){
 add(line);lines.find(r=>r.key===VoiceBank.key(line,'Flight control')).scene='flight-log';
}
// Radio lines written at the call itself, and the crews at the ice and ore works.
const source=name=>fs.readFileSync('src/'+name+'.js','utf8'),radioLines=[
 ['Ship computer','Target ejected. Recover the escape pod with your tractor beam before life support expires.'],
 ['Ward','Two batteries flank the depot. Kiln wing needs a clear approach.'],
 ['Ward','Kestrel’s fix checks out. Clear those batteries so Kiln can make the run.'],
 ['Kiln Lead','Found your smoke, Ward. Coming in low with two loaded racks.'],
 ['Kiln Lead','Fish away. Crossing above your nose.'],['Kiln Two','Fish away. Crossing above your nose.'],
 ['Slate Lead','Two contacts running cold into the field. Rook, take the lead. I’ll cover your turn.'],
 ['Slate Lead','That’s the depot. Two live batteries. I’ll draw the fighters. You take the emplacements.'],
 ['Flight control','Strike wing lost. Torpedo approach checkpoint restored.'],
 ['Flight control','Manhattan traffic welcomes you. Dock at a station for contracts, or plot your own course.'],
 ['Lane control','Docking denied. Your transponder is flagged as hostile. Seek a broker at a neutral port.'],
 ['Lane control','Trade lane disrupted. Emergency release.'],
 ['Fleeing pilot','Breaking off. Emergency cruise sequence.'],
 ['Rift watch pilot','I see your tail. Break away, we’ve got them.']];
const rift=vm.runInNewContext(source('rift-traffic').match(/const riftRuns=\[[^]*?\n\];/)[0]+source('rift-traffic').match(/const riftWatchCalls=\{[^]*?\n\};/)[0]+source('rift-traffic').match(/const riftWatches=\[[^]*?\n\];/)[0]+'({riftRuns,riftWatches,riftWatchCalls})');
for(const watch of rift.riftWatches)for(const line of Object.values(rift.riftWatchCalls))radioLines.push([DisplayNames.text(watch.port),line]);
for(const {calls=[],speaker,stops} of rift.riftRuns)calls.forEach((call,leg)=>radioLines.push([speaker,call+' Next stop, '+DisplayNames.text(stops[1-leg])+'.']));
const works=['ashenwald-extractors','highfell-excavator','ironmere-extractors','greyhaven-extractors','drift31-extractors','drift29-extractors','beryl-extractors'].map(source).join('\n');
const tables=works.match(/const \w+Shift=\{[^]*?\};/g);
for(const crew of vm.runInNewContext(tables.join('')+'['+tables.map(table=>table.match(/const (\w+)=/)[1])+']'))
 for(const [key,line] of Object.entries(crew))if(key!=='speaker')radioLines.push([crew.speaker,line]);
// Dispatch reads out why a contract failed. A reason with a name added has no recording.
for(const name of fs.readdirSync('src').filter(name=>name.endsWith('.js')).map(name=>name.slice(0,-3)))
 for(const [,words] of source(name).matchAll(/(?:failContract|leaveWithPickup)\(([^;]*?)\)[;}]/g))
  for(const [,before,line] of words.matchAll(/([^']?)'([^']{12,})'(?!\s*\+)/g))if(before!=='+')radioLines.push(['Dispatch',line]);
for(const [speaker,line] of radioLines){
 add(line,speaker);const record=lines.find(r=>r.key===VoiceBank.key(line,speaker));record.scene??='radio-calls';
}
fs.writeFileSync('assets/voice-catalog.json',JSON.stringify(lines,null,2)+'\n');
console.log(lines.length+' unique dialogue lines exported.');
