const fs=require('node:fs');
for(const name of ['registry','universe','campaign','classic-campaign','display-names','voice-bank'])require('../src/'+name+'.js');
const lines=[];
function add(line,speaker='Flight control'){if(!line)return;const split=line.indexOf(' — ');if(split>=0){speaker=line.slice(0,split);line=line.slice(split+3)}const key=VoiceBank.key(line,speaker);if(lines.some(x=>x.key===key))return;lines.push({key,line,speaker,text:DisplayNames.text(line),profile:VoiceBank.profile(speaker)});}
for(const campaign of [ClassicStory,Story])for(const chapter of campaign){for(const f of [...(chapter.scenes||[]),...(chapter.outro||[])])add(f.line,f.speaker);for(const st of chapter.steps)add(st.radio||st.text);}
add('Shield failure.','Ship computer');add('Incoming missile. Deploy countermeasures.','Ship computer');add('Lane coupling confirmed. Maintain formation.','Lane control');add('Lane release confirmed. You have the controls.','Lane control');add('Lane disengaged. Manual flight.','Ship computer');
fs.writeFileSync('assets/voice-catalog.json',JSON.stringify(lines,null,2)+'\n');
console.log(lines.length+' unique dialogue lines exported.');
