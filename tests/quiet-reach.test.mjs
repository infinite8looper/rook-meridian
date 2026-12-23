import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

function platform(slot='free'){
 const {run}=game();
 run(`mountViewer=renderPortVista=()=>{};
 const takes=[];
 const originalSound=sound;
 sound=(name,detail)=>{if(name==='platform-reeds')takes.push(detail);else originalSound(name,detail)};
 p=newPilot('${slot}');
 Object.assign(p,{system:'Colorado',port:'Denver',redMesaSurvey:1,hullRegistry:7301,rank:7,credits:50000});
 spawnLocal();
 const act=doAction,bar=()=>act('dock:bar'),talk=id=>act('talkresident:'+id),box=k=>act('bellows:'+k);
 const reload=()=>{save();startPilot('${slot}');bar()};
 const turn=()=>{act('dock:market');bar()};
 const crew=()=>residentVisit().regulars;
 const arriveAt=name=>{delete p.regionalBar;dockAt(laneRoutePort(name));bar()};
 stationPage('concourse');bar()`);
 return run;
}

test('the recording script gives every platform and returning kitchen line to its own speaker',()=>{
 const {run}=game();
 const lines=run(`bellowsRoom.people.flatMap(person=>[person.intro,person.returning,
   ...person.rumors.map(([key])=>bellowsRoom.lines[key]),
   ...Object.values(person.missionReplies||{}),...Object.values(person.bribeLines||{}),
   ...Object.values(person.receipts||{}),...Object.values(person.reportLines||{}),
   ...Object.values(person.reportReceipts||{})].map(line=>VoiceBank.key(line,person.name)))
  .concat(Object.entries(bellowsLines).flatMap(([id,takes])=>Object.values(takes).map(line=>
   VoiceBank.key(line,(bellowsRoom.byId.get(id)||verdantRoom.byId.get(id)).name))))`);
 const catalog=JSON.parse(readFileSync('assets/voice-catalog.json','utf8')).filter(q=>q.scene==='second-part');
 assert.deepEqual(catalog.map(q=>q.key).sort(),Array.from(lines).sort());
 assert.equal(new Set(catalog.map(q=>q.profile.id)).size,9);
});

test('the platform holds its shift across terminals, rotates five guests and keeps both public and personal services',()=>{
 const run=platform();
 run(`const seen=new Set(),offers=new Set(),issuers=new Set();
 for(const q of bellowsRoom.people)p.rep[q.faction]=0;
 let intact=true;
 for(let i=0;i<65;i++){
  intact&&=quietOccupants()[0].id==='nessa'&&new Set(crew().map(q=>q.id)).size===3;
  const before=JSON.stringify(quietOccupants());
  act('dock:dispatch');act('dock:news');bar();
  intact&&=JSON.stringify(quietOccupants())===before;
  for(const r of crew()){
   seen.add(r.id);offers.add(r.offer?.kind);
   if(r.offer?.job)issuers.add(r.offer.job.barPatron.id);
  }
  turn();
 }`,30000);
 assert.ok(run('intact&&seen.size===5&&bellowsRoom.publicBroker&&bellowsRoom.publicRound'));
 assert.ok(run("offers.has('bribe')&&offers.has('knowledge')&&offers.has('rumor')"));
 assert.ok(run("issuers.has('pell')&&issuers.has('dora')"));
});

test('Nessa points to the supper booking without revealing a tune or accepting stray key presses',()=>{
 const run=platform();
 run("talk('nessa');box('learn');box('key0');box('play')");
 assert.ok(run("!p.secondPart&&ui.innerHTML.includes('bellows:lead')"));
 run("box('lead');reload();talk('nessa');box('lift')");
 assert.ok(run("!p.secondPart.cut&&!p.secondPart.notes&&bellowsLog().includes('supper')"));
});

for(const [table,cut] of [['music','car'],['private','lift']]){
 test(table+' supper · a partial lesson, a choice of takes and one performance per new arrival',()=>{
  const run=platform(table==='music'?'free':'classic');
  run(`p.verdantSupper={time:20,table:'${table}',arrival:0,eben:true,talla:true};
  talk('nessa');box('learn');box('listen');
  const song=reedScore().lead,play=i=>box('key'+i),cost=p.credits;
  const unchanged=JSON.stringify(crew());
  play(song[0]);play(song[1]);play(song[2]);play(4);
  const message=bellowsAside(bellowsRoom.people[0]);
  reload();talk('nessa');box('key99');box('car');
  `);
  assert.ok(run("message.includes('Heard G')&&p.secondPart.notes.length===3&&p.secondPart.miss===4&&!p.secondPart.cut"));
  assert.ok(run('unchanged===JSON.stringify(crew())'));
  run(`box('undo');box('clear');act('residentleave');play(song[0]);`);
  assert.equal(run('p.secondPart.notes.length'),0);
  run(`talk('nessa');song.forEach(play);box('undo');box('play');reload()`);
  assert.ok(run('p.secondPart.tuned&&p.secondPart.notes.length===8&&!p.secondPart.played'));
  run(`arriveAt('Pueblo Station');talk('kit');box('try-lift');box('try-car')`);
  assert.ok(run('!p.secondPart.cut&&takes.at(-2).beat<takes.at(-1).beat'));
  run(`box('${cut}');box('${cut==='lift'?'car':'lift'}');box('play');reload()`);
  assert.ok(run(`p.secondPart.cut==='${cut}'&&!p.secondPart.played`));
  run(`arriveAt('Denver');talk('nessa');box('play');box('play');
   const count=takes.length;
   turn();reload();`);
  assert.ok(run('p.secondPart.played&&takes.at(-1).bass.length===4&&takes.length===count&&p.credits===cost'));
  assert.ok(run('JSON.stringify(takes[0].keys)===JSON.stringify(takes.at(-1).keys)'));
  run("arriveAt('Pueblo Station');talk('kit');turn();reload()");
  assert.equal(run('takes.length-count'),cut==='lift'?1:0);
  run("arriveAt('Denver');turn();reload()");
  assert.equal(run('takes.length-count'),1);
 });
}

test('Nessa plays both arrangements on request, including after a partial lesson',()=>{
 for(const table of ['music','private']){
  const run=platform();
  run(`talk('nessa');box('nessa');
   const locked=!p.secondPart;
   p.verdantSupper={time:20,table:'${table}',arrival:0,eben:true,talla:true};reload();talk('nessa');
   if('${table}'==='music'){box('learn');box('key5');reload();talk('nessa')}`);
  assert.ok(run("locked&&ui.innerHTML.includes('bellows:nessa')"));
  run("box('nessa');box('nessa');reload();talk('nessa')");
  assert.ok(run('p.secondPart.tuned&&p.secondPart.miss==null&&takes.at(-1).keys.length===8'));
  assert.ok(run('JSON.stringify(p.secondPart.notes)===JSON.stringify(reedScore().lead)'));
  run("arriveAt('Pueblo Station');talk('kit');box('lift')");
  assert.equal(run("p.secondPart.cut"),'lift');
 }
});

test('Nessa has a take for each visit and lets the final note ring before her directions',()=>{
 const run=platform();
 const catalog=JSON.parse(readFileSync('assets/voice-catalog.json','utf8')).filter(r=>r.speaker==='Nessa Brel');
 const takes=JSON.parse(readFileSync('assets/voice-takes.json','utf8'));
 assert.ok(catalog.length>=17);
 for(const {key,text} of catalog){
  const path=run('VoiceBank.clips['+JSON.stringify(key)+']');
  assert.ok(path,key);
  const recipe=takes[path.split('/').pop()];
  assert.equal(recipe.speaker,'Nessa Brel');
  assert.equal(recipe.text,text);
 }
 run(`p.verdantSupper={time:20,table:'music',arrival:0,eben:true,talla:true};talk('nessa');
 let reply;AudioDeck.playConversation=(...args)=>reply=args;box('nessa');`);
 assert.ok(run("reply[0]==='Nessa Brel'&&reply[1][0]===bellowsLines.nessa.tuned"));
 const gap=run("reply[2]-1000*((takes.at(-1).keys.length-1)*takes.at(-1).beat+.85)");
 assert.ok(gap>=90&&gap<250);
});
