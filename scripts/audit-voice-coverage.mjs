#!/usr/bin/env node
// Audit playback keys, not just filenames. Optional arguments are JSON
// traces from scripts/play/seed-chapter.mjs (walkthrough-spoken-lines.json).
import fs from 'node:fs';
import vm from 'node:vm';
import {game} from './play/seed-chapter.mjs';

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
const intro=opening();
const traces=process.argv.slice(2).map(file=>({file,...trace(read(file).lines)}));
console.log(JSON.stringify({catalog:catalog.length,mapped:Object.keys(clips).length,missing,broken,
 openingThroughLoan:intro,traces,unlisted:[...unlisted.values()],pending:[...pending.values()]},null,2));
if(broken.length||intro.silent||intro.uncatalogued)process.exitCode=1;
