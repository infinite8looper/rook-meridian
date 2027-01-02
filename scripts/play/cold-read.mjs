#!/usr/bin/env node
// Ask readers who know nothing about the game why each order is being done.
//
//   node scripts/play/cold-read.mjs --transcript <dir> --out <dir> --reader codex|agy
//     [--chapters 1,2] [--jobs 3]
//
// --transcript is a directory from story-transcript.mjs. For chapter N the
// reader gets an empty folder holding chapters 1 to N as one text file, and
// nothing else. Each answer is stated, implied or not_stated, with a quote. A
// quote that is not in the text is counted in "invented".
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
import {parseArgs} from 'node:util';

const {values}=parseArgs({options:{transcript:{type:'string'},out:{type:'string'},reader:{type:'string',default:'codex'},chapters:{type:'string'},jobs:{type:'string',default:'3'}}});
if(!values.transcript||!values.out||!['codex','agy'].includes(values.reader))throw Error('Usage: node scripts/play/cold-read.mjs --transcript <dir> --out <dir> --reader codex|agy');
const from=path.resolve(values.transcript),out=path.resolve(values.out);fs.mkdirSync(out,{recursive:true});
const files=fs.readdirSync(from).filter(name=>/^chapter-\d+\.txt$/.test(name)).sort();
const wanted=values.chapters?values.chapters.split(',').map(Number):files.map((_,i)=>i+1);
const questions={
 who:'Who asked for this, or whose idea is it?',
 why_now:'Why does it have to be done now?',
 stake:'What does Rook, the player’s character, personally want from it?',
 failure:'What happens if he refuses or fails?',
 cause:'How did the event before it lead here?',
 purpose:'What will doing it achieve in the larger story?'
};
const answer={type:'object',additionalProperties:false,required:['answer','status','quote'],properties:{answer:{type:'string'},status:{type:'string',enum:['stated','implied','not_stated']},quote:{type:'string'}}};
const schema={type:'object',additionalProperties:false,required:['orders','hook','open_questions','confusing'],properties:{
 orders:{type:'array',items:{type:'object',additionalProperties:false,required:['order',...Object.keys(questions)],properties:{order:{type:'string'},...Object.fromEntries(Object.keys(questions).map(k=>[k,answer]))}}},
 hook:answer,
 open_questions:{type:'array',items:{type:'object',additionalProperties:false,required:['question','signalled','quote'],properties:{question:{type:'string'},signalled:{type:'boolean'},quote:{type:'string'}}}},
 confusing:{type:'array',items:{type:'object',additionalProperties:false,required:['order','problem','quote'],properties:{order:{type:'string'},problem:{type:'string'},quote:{type:'string'}}}}}};
const prompt=(n,orders)=>`Read transcript.txt in this folder from start to end. It is everything a player sees and hears in a video game, in order, up to the end of chapter ${n}. You have never heard of this game. Use only this text. Do not look anywhere else and do not use outside knowledge.

The player flies as Elias Rook. "--- ORDER 3.2: ... ---" marks the moment an order begins; the lines under it come while it is active. When a player starts an order he knows only what came before it and the first few lines under it.

For each of these orders of chapter ${n}, in sequence: ${orders.join(', ')}, answer:
${Object.entries(questions).map(([k,q])=>'- '+k+': '+q).join('\n')}

status is "stated" when the text says it outright before or during the order, "implied" when a normal attentive player would work it out from specific lines, and "not_stated" when you would be guessing. Be strict: if you have to invent the link, it is not_stated. quote is the exact words that support the answer, copied from the text, or "" for not_stated. Keep each answer under 25 words.

hook: at the end of the chapter, what makes the player go to the next chapter?
open_questions: what the player does not know at the end of the chapter and would wonder about. signalled is true when a character or the text openly treats it as a question, false when the text seems to assume the player already knows.
confusing: every place in chapter ${n} where a name, object, motive or jump between events would lose a first-time player. Say what is missing.`;

function ask(n){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cold-read-')),text=files.slice(0,n).map(name=>fs.readFileSync(path.join(from,name),'utf8')).join('\n');
 fs.writeFileSync(path.join(dir,'transcript.txt'),text);
 const orders=[...fs.readFileSync(path.join(from,files[n-1]),'utf8').matchAll(/^--- ORDER (\S+):/gm)].map(m=>m[1]);
 // The schema and the answer stay outside the folder the reader can see.
 const side=fs.mkdtempSync(path.join(os.tmpdir(),'cold-read-schema-')),shape=path.join(side,'schema.json'),reply=path.join(side,'reply.json');
 fs.writeFileSync(shape,JSON.stringify(schema));
 const words=prompt(n,orders);
 const [command,args]=values.reader==='codex'?
  ['codex',['exec','--skip-git-repo-check','--ephemeral','--sandbox','read-only','--output-schema',shape,'-o',reply,words]]:
  ['agy',['--print-timeout','15m','--output-format','json','--json-schema',shape,'-p',words]];
 return new Promise(resolve=>{
  const child=spawn(command,args,{cwd:dir,stdio:['ignore','pipe','pipe']});let stdout='',stderr='';
  child.stdout.on('data',d=>stdout+=d);child.stderr.on('data',d=>stderr+=d);
  child.on('close',code=>{
   const raw=fs.existsSync(reply)?fs.readFileSync(reply,'utf8'):stdout;
   fs.rmSync(dir,{recursive:true,force:true});fs.rmSync(side,{recursive:true,force:true});
   let result;try{result=JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1));if(result.structured_output)result=result.structured_output}catch{}
   const name='chapter-'+String(n).padStart(2,'0')+'.'+values.reader;
   if(!result?.orders){fs.writeFileSync(path.join(out,name+'.error.txt'),'exit '+code+'\n'+raw.slice(0,4000)+'\n'+stderr.slice(-4000));resolve({n,error:true});return}
   const plain=s=>s.toLowerCase().replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[^a-z0-9']+/g,' ').trim(),body=plain(text);
   const count={stated:0,implied:0,not_stated:0,invented:0};
   for(const order of result.orders)for(const k of Object.keys(questions)){
    const a=order[k];count[a.status]++;
    if(a.status!=='not_stated'&&!a.quote.split(/\.{3}|…|\n| \/ /).every(part=>body.includes(plain(part)))){count.invented++;a.invented=true}
   }
   Object.assign(result,{chapter:n,reader:values.reader,asked:orders,count});
   fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(result,null,1));resolve({n,...count,missing:orders.length-result.orders.length,confusing:result.confusing.length});
  });
 });
}
const queue=wanted.slice(),rows=[];
await Promise.all(Array.from({length:Number(values.jobs)},async()=>{while(queue.length){const row=await ask(queue.shift());rows.push(row);console.log(JSON.stringify(row))}}));
if(rows.some(row=>row.error))process.exitCode=1;
