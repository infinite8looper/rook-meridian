import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {basename} from 'node:path';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the Beckford and Wayfarer actors, subtitles and recording scripts agree on both witness routes',()=>{
 const {run}=game();
 const takes=JSON.parse(readFileSync('assets/voice-takes.json','utf8'));
 const catalog=new Map(JSON.parse(readFileSync('assets/voice-catalog.json','utf8')).map(row=>[row.key,row]));
 const rows=run(`[...Object.values(beckfordTalk).flatMap(row=>Array.isArray(row[0])?row:[row]),
  ...Object.values(wardCalls),...Object.values(wayfarerTalk)].map(([speaker,line])=>{
   const key=VoiceBank.key(line,speaker);
   return {key,actor:VoiceBank.canonical(speaker),file:VoiceBank.clips[key],line,subtitle:DisplayNames.text(line)};
  })`);
 for(const {key,actor,file,line,subtitle} of rows){
  assert.ok(file&&existsSync(file),key);
  const take=takes[basename(file)],entry=catalog.get(key);
  assert.equal(take?.speaker,actor,key);
  assert.equal(entry?.text,subtitle,key);
  assert.equal(take.text,subtitle,key);
  // The historic bare "Bell" alias must never rename the Lantern captain to Vale.
  assert.doesNotMatch(subtitle,/\bVale\b/,line);
  for(const edit of take.edit_segments||[]){
   const source=takes[edit.source];
   assert.equal(source?.speaker,actor,key);
   assert.equal(source.reference_sha256,take.reference_sha256,key);
  }
 }
});
