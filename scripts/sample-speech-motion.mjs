// Rebuild Hearth's jaw timing directly from the installed spoken performances.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const labLines=vm.runInNewContext(fs.readFileSync('src/beckford.js','utf8')+
 '\nObject.values(beckfordTalk).flatMap(group=>typeof group[0]==="string"?[group]:group).map(([s,line])=>s+"\\n"+line)');
const wayfarer=fs.readFileSync('src/wayfarer.js','utf8').match(/const wayfarerTalk=([\s\S]+?\n});/)[1];
const wayfarerLines=vm.runInNewContext('('+wayfarer+')');
const lab=new Set([...labLines,...['door','bolt','child','lamp','lost','daughter','daughterFour','price','routes',
 'knock','hinge','welcome','case','tell','quiet','answer','kettle','ledger','name','box','loan','gift'].map(key=>wayfarerLines[key].join('\n'))]);
const expedition=fs.readFileSync('src/quill-expedition.js','utf8').match(/const quillTalk=([\s\S]+?\n});/)[1];
const quillLines=vm.runInNewContext('('+expedition+')');
const shopLines=vm.runInNewContext(fs.readFileSync('src/greyhaven.js','utf8').match(/const tobinHomeLines=(\[[^;]+\]);/)[1]);
for(const key of shopLines)lab.add(quillLines[key].join('\n'));
// The Ashby meetings include either pilot's earlier answers to Kade and Ward.
const ashbyLines=vm.runInNewContext(['hearth-recruitment','foundry-patrol','ashby-briefing'].map(name=>fs.readFileSync('src/'+name+'.js','utf8')).join('\n')+
 `;[...Object.values(ashbyRooms).flat(),...Object.values(ashbyQuestions).flatMap(q=>[['Elias Rook',q.ask],['Silas Lonner',q.reply]]),
  ...Object.values(hearthConcerns).map(c=>['Kade',c.callback]),...Object.values(wardReplies).map(w=>['Ward',w.callback])]`);
for(const line of ashbyLines)lab.add(line.join('\n'));
// Rook, Kade and Ward share the same booth again after the last flight.
// Orrel's talk at the last booth follows it.
const reunion=vm.runInNewContext(fs.readFileSync('src/sphere-assault.js','utf8').match(/const sphereTalk=\{[^]*?\n\};/)[0]+
 `;['change','window','neither','wardBar','medal','glance',
  'coat','recovery','terms','keep','later','replyKeep','replyLater','envoy','introduction','free'].map(key=>sphereTalk[key])`);
for(const line of reunion)lab.add(line.join('\n'));
// Rook asks Marr where Kade has gone.
for(const line of vm.runInNewContext('('+fs.readFileSync('src/lonner-warning.js','utf8').match(/const warningRooms=(\{[^]*?\n\});/)[1]+')').bar)lab.add(line.join('\n'));
// Kez, Rook, Kade and the patrol officer on the landing apron.
const apron=vm.runInNewContext(fs.readFileSync('src/hearth-departure.js','utf8').match(/const departureTalk=\{[^]*?\n\};/)[0]+';[...departureTalk.officer,...departureTalk.witness,...["ledgerQuestion","ledgerAnswer","buyerQuestion","buyerAnswer","milo"].map(key=>departureTalk[key])]');
for(const line of apron)lab.add(line.join('\n'));
// Senet's trench and the loading cut. The evidence cue has two versions.
const goldenRooms=vm.runInNewContext('('+fs.readFileSync('src/golden-anchor.js','utf8').match(/const goldenRooms=([\s\S]+?\n});/)[1]+')');
for(const key of [...goldenRooms.trench.lines,...goldenRooms.pad.lines,'ticket','ladder'])if(quillLines[key])lab.add(quillLines[key].join('\n'));
// The receiving deck at Slate, with either answer Rook gave about Ashby.
const slate=vm.runInNewContext(['juniper-escort','ashby-briefing'].map(name=>fs.readFileSync('src/'+name+'.js','utf8')).join('\n')+';[...Object.values(slateHandoffTalk),...Object.values(ashbyHandoff)]');
for(const line of slate)lab.add(line.join('\n'));
const campaign={};vm.runInNewContext(fs.readFileSync('src/classic-campaign.js','utf8')+';globalThis.story=ClassicStory',campaign);
for(const {speaker,line} of campaign.story[1].outro)lab.add(speaker+'\n'+line);
// Both meetings in the Copper Reach canteen, as listed for their mouth shapes.
const aligned=['copper','pub'].map(name=>fs.readFileSync('src/'+name+'-phones.js','utf8')).join('\n'),clipName=key=>createHash('sha256').update(key).digest('hex').slice(0,20)+'.mp3';
const records=JSON.parse(fs.readFileSync('assets/voice-catalog.json','utf8')).filter(r=>r.scene==='hearth-arrival'||r.scene==='hearth'||r.scene==='night-launch'||lab.has(r.key)||aligned.includes(clipName(r.key)));
const voices={};
for(const {key} of records){
 const name=clipName(key);
 const file=path.join('assets/voices',name);
 const pcm=execFileSync('ffmpeg',['-v','error','-i',file,'-af','highpass=f=100,lowpass=f=1300','-ac','1','-ar','8000','-f','s16le','pipe:1']);
 const power=[];
 for(let i=0;i<pcm.length;i+=800){
  let energy=0,count=0;
  for(let j=i;j+1<Math.min(pcm.length,i+800);j+=2){energy+=pcm.readInt16LE(j)**2;count++}
  power.push(Math.sqrt(energy/count));
 }
 const sorted=power.slice().sort((a,b)=>a-b),peak=sorted[Math.floor(sorted.length*.95)]||1;
 const envelope=power.map(n=>String.fromCharCode(35+Math.round(63*Math.min(1,Math.max(0,(n/peak-.055)/.945))**.66))).join('');
 voices[key]={seconds:pcm.length/16000,envelope};
}
fs.writeFileSync('src/hearth-speech.js','// Generated from installed lines by scripts/sample-speech-motion.mjs. One amplitude per 50 ms.\nconst hearthSpeech='+JSON.stringify(voices,null,1)+';\n');
