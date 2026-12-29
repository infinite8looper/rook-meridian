// What each say() call or radio: field can be asked to speak when its words
// come from a table. audit-voice-coverage.mjs evaluates these in the game
// itself, so a new entry in a table is checked without a change here.
//
// Keys are the file and the first argument exactly as written in src. A value
// is a list of tables for that call. T(table) reads [speaker,line] pairs and
// by(speaker,...lines) reads plain lines. open marks words that carry a name,
// a number or live traffic, and says why there is no recording.
export const helpers=`
const by=(speaker,...lines)=>lines.flat(3).map(line=>typeof line==='string'&&line.includes(' — ')?line.split(' — '):[speaker,line]);
const T=table=>Array.isArray(table)&&typeof table[0]==='string'?[table]:Object.values(table).flatMap(row=>Array.isArray(row)&&typeof row[0]==='string'?[row]:row&&typeof row==='object'?T(row):[]);
const flightControl='Flight control',laneControl='Lane control',computer='Ship computer';
const crewLines=(crew,...keys)=>by(crew.speaker,keys.map(key=>crew[key]).filter(Boolean));
const shifts=()=>[ashenwaldShift,highfellShift,ironmereShift,greyhavenMineShift,drift31ReclamationShift,drift31Shift,juniperShift,drift29Shift,berylShift,furnaceShiftRadio,...Object.values(walkerShiftRadio)];
const storySteps=()=>[...ClassicStory,...Story].flatMap(chapter=>chapter.steps||[]);
`;
const orders='T(escapeRadio),T(archTalk),T(ashbyDepartureCalls),T(ashbyGateRadio),T(defenseCalls),T(evacuationTalk),T(isarChannelLines),T(kesselFlightTalk),T(krellTalk),T(lairTalk),T(outerDockCalls),T(quillTalk),T(rescueTalk),T(sphereTalk),T(wagerTalk),T(wayfarerTalk),T(yardTalk)';
const scan='open:a scanner readout with live values, shown as text';
const chatter='open:generic traffic, about 400 lines shared by ships of any name';
export const tables={
 'academy-flight.js':{line:orders},
 'ashby-briefing.js':{'ClassicStory[1].steps[0].radio':'by(flightControl,ClassicStory[1].steps[0].radio)','ashbyGateRadio.request[1]':'T(ashbyGateRadio)','ashbyGateRadio.granted[1]':'T(ashbyGateRadio)'},
 'ashby-custody.js':{line:'T(custodyRadio),T(ashbyPodRadio)'},
 'ashby-customs.js':{line:'T(customsRadio),T(watchBriefing),T(reliefRadio)'},
 'ashby-pursuit.js':{line:'T(huntRadio)'},
 'ashby-recovery.js':{'ashbyPodRadio.lost[1]':'T(ashbyPodRadio)','ashbyPodRadio.half[1]':'T(ashbyPodRadio)'},
 'barrera-convoy.js':{line:'T(barreraRadio)',"barreraRadio[meeting?'missed':'expired'][1]":'T(barreraRadio)'},
 'bellwether.js':{line:'T(bellTalk)'},
 'board-border.js':{line:'T(borderTalk)',"'Lane control — '+borderTalk.post[1]":'T(borderTalk)'},
 'board-courier.js':{'courierTalk.exposed[1]':'T(courierTalk)','courierTalk.missed[1]':'T(courierTalk)',line:'T(courierTalk)'},
 'board-disposal.js':{'disposalTalk[key]':'by(laneControl,Object.values(disposalTalk))'},
 'board-escort.js':{'escortCalls[key]':'Object.entries(escortCalls).map(([key,line])=>[escortSpeaker(key),line])',"'Lane control — '+escortCalls.muster":'by(laneControl,escortCalls.muster)'},
 'board-prisoner.js':{"'The payroll courier escaped through '":'open:names the exit',line:'T(arrestTalk)'},
 'board-strike.js':{line:'T(strikeTalk)'},
 'board-warrant.js':{reason:"by('Dispatch','The command ship reached its extraction pickup.','The beacon tender received the stolen dispatch drum.')",line:'T(warrantTalk)'},
 'bounty.js':{'*':'by(laneControl,Object.values(bountyRadio))'},
 'brasswater-transfer.js':{line:'T(brasswaterRadio),T(huntRadio),T(ashbyPodRadio)','take[1]':'T(brasswaterRadio),T(huntRadio),T(ashbyPodRadio)'},
 'choir-lair.js':{'lairTalk.failed[1]':'T(lairTalk)'},
 'contracts.js':{reason:'open:the reasons are read where failContract is called'},
 'depot-assault.js':{"'Fish away. Crossing above your nose.'":"['Kiln Lead','Kiln Two'].flatMap(name=>by(name,'Fish away. Crossing above your nose.'))",'depotCalls[key][1]':'T(depotCalls)',line:'T(depotCalls)'},
 'depot-rendezvous.js':{"contact?'Patrol still on station. Rejoin at '+contact.name+'.':step().text":'open:names the contact, or reads the written objective'},
 'environment.js':{'flight.environmentCall':"by(computer,Object.values(VoiceBank.environmentWarnings),VoiceBank.frostlineFog,'Sensor range reduced.')"},
 'exploration.js':{'a.lore':'by(computer,U.artifacts.map(a=>a.lore))'},
 'fenn-flight.js':{line:'Object.entries(fennVoices).flatMap(([speaker,lines])=>by(speaker,Object.values(lines)))'},
 'field-survey.js':{"e.name+' destroyed":'open:names the ship that was lost','*':'by(laneControl,Object.values(surveyRadio))'},
 'foundry-convoy.js':{line:'T(foundryDialogue)'},
 'foundry-patrol.js':{'step().distress':'by(flightControl,storySteps().map(step=>step.distress).filter(Boolean))'},
 'freight-radio.js':{'*':"Object.values(freightCrews).flatMap(crew=>crewLines(crew,'hostile','first','answer','bearing','working','waiting'))"},
 'escorts.js':{"e.name+'":'open:names the ship that was lost'},
 'freight-recovery.js':{line:'T(recoveryLogs)','recoveryReplies[v]':'Object.keys(recoveryReplies).map(v=>[recoveryLogs[v][0],recoveryReplies[v]])','*':'by(laneControl,Object.values(recoveryRadio))'},
 'gloaming-station.js':{"count+(count===1":scan,"isHostile(e)?furnaceWatchHostile:furnaceWatchPosts[e.furnaceWatch-1].call":'by(furnaceWatchCaptain,furnaceWatchHostile,furnaceWatchPosts.map(post=>post.call))'},
 'hearth-blockade.js':{line:'T(escapeRadio)'},
 'hearth-departure.js':{'ClassicStory[3].steps[0].radio':'by(flightControl,ClassicStory[3].steps[0].radio)'},
 'hearth-post.js':{'postRadio.slot':'by(laneControl,postRadio.slot)'},
 'interface.js':{"'Lane control — '+recoveryRadio.return":'by(laneControl,recoveryRadio.return)'},
 'isar-incident.js':{line:'T(isarControlCalls)'},
 'juniper-escort.js':{line:'T(slateHandoffTalk),T(juniperRadio),T(homewardRadio),T(ashbyPodRadio),T(custodyRadio)'},
 'juniper-evacuation.js':{'evacuationTalk.lost[1]':'T(evacuationTalk)'},
 'lonner-warning.js':{line:'T(copperRoadRadio)','ClassicStory[2].steps[0].radio':'by(flightControl,ClassicStory[2].steps[0].radio)'},
 'meridian-return.js':{line:'T(homewardRadio),T(ashbyPodRadio),T(custodyRadio)'},
 'missiles.js':{warning:"by(computer,'Incoming missile. Deploy countermeasures.','Incoming missile.')"},
 'navigation.js':{'VoiceBank.arrivalLine(p.system)':'by(computer,U.systems.map(s=>VoiceBank.arrivalLine(s.name)))',"port.kind==='planet'?VoiceBank.clearance.planet:VoiceBank.clearance.station":'by(laneControl,Object.values(VoiceBank.clearance))','Voices.line(':chatter},
 'npc-cargo.js':{"'Cargo: '+":scan},
 'pale-reach-defense.js':{line:'T(defenseCalls)'},
 'patrol-intercept.js':{'stage.distress':"T(storySteps().filter(step=>step.distress?.includes(' — ')).map(step=>step.distress.split(' — ')))",'stage.reinforcement':"by('Ward',storySteps().map(step=>step.reinforcement).filter(Boolean))"},
 'patrol-sweep.js':{'call[2]':'homewardCalls.map(call=>[call[1],call[2]])',line:'T(patrolRadio)'},
 'pirate-demands.js':{"systemRadio(":chatter,"'Drop '+count":'open:names the cargo and the amount'},
 'police-inspections.js':{'Voices.line(':chatter,"'Jettison the '+":'open:names the cargo'},
 'quill-expedition.js':{line:'T(quillTalk),T(krellTalk)'},
 'register-talk.js':{'line[1]':'Object.values(registerTalk).flatMap(legs=>T(legs))'},
 'register-ward.js':{'queue.shift()':'by(flightControl,storySteps().map(step=>step.radio).filter(Boolean))'},
 'rift-traffic.js':{"line.calls[leg]+' Next stop, '":"riftRuns.filter(run=>run.calls).flatMap(run=>by(run.speaker,run.calls.map((call,leg)=>call+' Next stop, '+DisplayNames.text(run.stops[1-leg])+'.')))",line:"riftWatches.flatMap(watch=>by(DisplayNames.text(watch.port),Object.values(riftWatchCalls)))"},
 'second-seat.js':{'seatScript[key]':'seatVoices.flatMap(voice=>by(voice,Object.values(seatScript)))'},
 'shipyard-raid.js':{line:'T(yardTalk)'},
 'simulation.js':{'barreraRadio.launch[1]':'T(barreraRadio)','ClassicStory[2].steps[1].radio':'by(flightControl,ClassicStory[2].steps[1].radio)','VoiceBank.arrivalLine(dest)':'by(computer,U.systems.map(s=>VoiceBank.arrivalLine(s.name)))','next.radio':'by(flightControl,storySteps().map(step=>step.radio).filter(Boolean))','step().radio':'by(flightControl,storySteps().map(step=>step.radio).filter(Boolean))',line:'T(copperRoadRadio)','Voices.line(':chatter,"'Assignment route set. Travel to '":'open:names the system','st.radio||st.text':'open:a step with no call shows its written objective; steps with one are read as next.radio',"VoiceBank.restored+' '+":'by(flightControl,VoiceBank.restored)',"st.reinforcement||":"by('Ward',storySteps().map(step=>step.reinforcement).filter(Boolean))","t.kind==='enemy'?'Hostile transponder.":scan,"(e.routeWait?'Holding near '":'open:names two ports'},
 'sunward-return.js':{line:'T(returnCalls),T(passageDeskLines),T(defenseCalls)'},
 'sunward-witness.js':{'*':'T(witnessRadio)'},
 'terminal-missions.js':{'s.reason':'open:the reasons are read where failContract is called',line:"['installation','leader','return','recover','destroy'].map(terminalClosingLine)"},
 'wager-race.js':{line:'T(wagerTalk)'},
 'walker-mining.js':{'*':"shifts().flatMap(crew=>by(crew.speaker,Object.entries(crew).filter(([key,line])=>key!=='speaker'&&typeof line==='string').map(([,line])=>line)))"},
 'wayfarer.js':{line:'T(wayfarerTalk),T(quillTalk)'},
 'windfall.js':{line:"by('Iven Kett',verdantRoom.lines.copper,verdantRoom.lines.letters,Object.values(verdantRoom.byId.get('iven').missionReplies))"}
};
