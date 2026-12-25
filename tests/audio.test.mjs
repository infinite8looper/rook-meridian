import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
test('two groups of three valve taps cannot overlap on repeated contact requests',()=>{
 const {run,tones,advance}=audio(),before=tones.length;
 const cue="AudioDeck.cue('suit-valve',0,{taps:[0,.22,.43,1.28,1.48,1.72]})";
 run(cue);advance(1.7);run(cue);
 assert.deepEqual(tones.slice(before).map(t=>Math.round(t.begin*1000)),
  [8,80,228,300,438,510,1288,1360,1488,1560,1728,1800]);
 advance(2);run(cue);
 assert.equal(tones.length-before,24);
});
test('the platform duet adds the answering knock and bass part at the chosen pace',()=>{
 const {run,tones,advance}=audio(),before=tones.length;
 run("AudioDeck.cue('platform-reeds',0,{keys:[62,66],beat:.34,bass:[],knock:true})");
 assert.deepEqual(tones.slice(before).map(t=>Math.round(t.begin*1000)),[5,325,337,665,677]);
 advance(2);
 const offset=tones.length;
 run("AudioDeck.cue('platform-reeds',0,{keys:[62,66],beat:.46,bass:[50],knock:true})");
 assert.deepEqual(tones.slice(offset).map(t=>Math.round((t.begin-tones[offset].begin)*1000)),[0,140,320,332,320,780,780,792]);
});

test('the Silver Harbor cylinder plays the recorded sequence at its mechanical cadence, including before samples load',()=>{
 const cue="AudioDeck.cue('yard-bell',0,{notes:[60,55,64]})";
 const {run,notes}=audio(true);run(cue);
 assert.deepEqual(notes.map(row=>[row[0],row[3],Math.round(row[2]*1000)]),
  [['glock',72,5],['glock',67,555],['glock',76,1105]]);
 const fallback=audio(),before=fallback.tones.length;
 fallback.run(cue);
 assert.deepEqual(fallback.tones.slice(before).map(t=>Math.round(t.begin*1000)),
  [5,5,385,555,555,935,1105,1105,1485]);
});
test('the mounted Folio rings through the hull and the two catches have distinct impacts',()=>{
 const {run,notes,effects,advance}=audio(true);
 run("AudioDeck.cue('folio-hull',.31,{answer:false})");advance(.85);
 run("AudioDeck.cue('folio-hull',.31,{answer:true})");
 assert.deepEqual(notes.map(n=>[n[0],n[3]]),[['marimba',62],['marimba',69]]);
 run("AudioDeck.cue('folio-latch',.31,{travel:.74,lock:1.08})");
 assert.deepEqual(effects.map(row=>[row[0],Math.round((row[2]-effects[0][2])*1000)]),[['chain',0],['rack',740],['rack',1080]]);
});
test('the Folio answers the reader on its last pitch and the tape only repeats the two strikes',()=>{
 for(const pairOnly of [false,true]){
  const cue="AudioDeck.cue('folio-reader',0,{interval:.85,delay:.56,pairOnly:"+pairOnly+"})";
  const {run,notes}=audio(true);run(cue);
  assert.deepEqual(notes.map(row=>[row[0],row[3],Math.round(row[2]*1000)]),
   [['marimba',62,565],['marimba',69,1415],['glass',69,2265],['glock',81,2265]].slice(0,pairOnly?2:4));
  assert.ok(notes[0][6]<0&&notes[1][6]>0);
  const fallback=audio(),before=fallback.tones.length;fallback.run(cue);
  assert.deepEqual(fallback.tones.slice(before).map(t=>t.begin),notes.flatMap(row=>[row[2],row[2]]));
 }
});
test('the training reel pays out rapidly, winds back under load and locks on a single catch',()=>{
 const reel=(kind,bank=true)=>{
  const {run,effects,tones}=audio(bank);
  run("AudioDeck.cue('float-reel',.08,{kind:'"+kind+"'})");
  return {effects,tones};
 };
 const out=reel('free').effects,wind=reel('wind').effects;
 assert.equal(out.length,6);assert.equal(wind.length,3);
 assert.ok(out.every(([file],i)=>file==='chain'&&(!i||out[i][3]>out[i-1][3])));
 assert.ok(wind[1][2]-wind[0][2]>out[1][2]-out[0][2]&&wind[0][3]>wind[2][3]);
 for(const kind of ['hold','brake'])assert.deepEqual(reel(kind).effects.map(e=>e[0]),['rack']);
 for(const kind of ['hold','brake','wind','free'])assert.ok(reel(kind,false).tones.length>0);
});
function audio(sampled=false){
 const noop=()=>{},spoken=[],recorded=[],notes=[],effects=[],drives=[],clouds=[],tones=[];let clock;
 const param=()=>({value:0,ramps:[],cancelScheduledValues:noop,setTargetAtTime:noop,setValueAtTime:noop,exponentialRampToValueAtTime:noop,linearRampToValueAtTime(value,at){this.ramps.push([value,at])}});
 const node=()=>({gain:param(),frequency:param(),Q:param(),pan:param(),delayTime:param(),connect(out){this.out=out},disconnect(){delete this.out},start:noop,stop:noop});
 class Context{constructor(){clock=this}sampleRate=24000;currentTime=0;state='running';destination=node();createGain=node;createOscillator(){
  const o=node();o.start=t=>{o.begin=t;tones.push(o)};o.stop=t=>o.end=t;return o;
 }createBiquadFilter=node;createStereoPanner=node;createDelay=node;createBufferSource=node;createDynamicsCompressor=()=>({...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()});createBuffer=()=>({getChannelData:()=>new Float32Array(36000)});}
 class Audio{constructor(path){this.path=path;recorded.push(this)}play(){this.paused=false;this.plays=(this.plays||0)+1;this.onplaying?.();return Promise.resolve()}pause(){this.paused=true}}
 const speechSynthesis={speaking:false,pending:false,cancel:noop,getVoices:()=>[{name:'Daniel',lang:'en-GB'},{name:'Samantha',lang:'en-US'}],speak(u){spoken.push(u);u.onstart?.()}};
 class Bank{
  ready=Promise.resolve();instruments=new Map();load(){}
  note(...args){notes.push(args);return true}
  play(...args){effects.push(args);return true}
  drive(...args){drives.push(args);return true}
  flyby(){}
  cloudAmbience(to,strength){clouds.push(strength)}
 }
 const c=vm.createContext({console,Audio,AudioContext:Context,...(sampled?{SampleAudio:Bank,fetch:noop}:{}),SpeechSynthesisUtterance:class{constructor(text){this.text=text}},speechSynthesis,document:{hidden:false,addEventListener(event,handler){this[event]=handler}},setTimeout:noop});
 for(const name of ['voice-bank','audio'])vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),c);
 const run=s=>vm.runInContext(s,c);run('AudioDeck.unlock();AudioDeck.setVoice(true)');return {run,spoken,recorded,notes,effects,drives,clouds,tones,advance:t=>clock.currentTime=t};
}
test('characters select distinct stable voices and release speaking state',()=>{const {run,spoken}=audio();run('AudioDeck.setVoiceFallback(true);AudioDeck.speak("Launch ready.","Kade")');assert.equal(spoken[0].voice.name,'Samantha');assert.equal(run('AudioDeck.isSpeaking()'),true);spoken[0].onend();assert.equal(run('AudioDeck.isSpeaking()'),false);run('AudioDeck.speak("Hold formation.","Ward")');assert.equal(spoken[1].voice.name,'Daniel');});
test('recordings take priority and cancel cleanly',()=>{const {run,spoken,recorded}=audio();run('VoiceBank.clips[VoiceBank.key("Clearance granted.","Ward")]="assets/voices/test.mp3";AudioDeck.speak("Clearance granted.","Ward")');assert.equal(recorded.length,1);assert.equal(spoken.length,0);run('AudioDeck.stopVoice()');assert.equal(recorded[0].paused,true);assert.equal(run('AudioDeck.isSpeaking()'),false);});
test('Rook plays the complete pipe rhythm and leaving before the answer cancels the voice',()=>{
 const {run,tones,recorded}=audio(),offset=tones.length;
 run(`VoiceBank.clips[VoiceBank.key("Answer","Uli Sorn")]="assets/voices/answer.mp3";
   const pending=[];setTimeout=(fn,delay)=>{if(delay===1530)pending.push(fn)};
   const answer=()=>AudioDeck.playConversation("Uli Sorn",["Answer"],1530);
   AudioDeck.cue('pipe-knock',.16,{pattern:'lsl'});answer()`);
 assert.deepEqual(tones.slice(offset).map(t=>Math.round(t.begin*1000)),[5,5,5,605,605,605,925,925,925]);
 assert.equal(recorded.length,0);
 run('AudioDeck.stopConversation();pending.shift()()');
 assert.equal(recorded.length,0);
 run('answer();pending.shift()()');
 assert.equal(recorded.length,1);
});

test('a resident greets then gives the rumor, and moving on cancels only that conversation',()=>{
 const {run,recorded,spoken}=audio();
 run("for(const line of ['Hello','News','Radio'])VoiceBank.clips[VoiceBank.key(line,'Oren Pell')]=line+'.mp3'");
 const start=()=>run("AudioDeck.playConversation('Oren Pell',['Hello','Missing','News'])");
 start();assert.deepEqual(recorded.map(clip=>clip.path),['Hello.mp3']);
 recorded[0].onended();assert.equal(recorded[1].path,'News.mp3');
 recorded[0].onended();assert.equal(recorded.length,2);
 run('AudioDeck.stopConversation()');assert.equal(recorded[1].paused,true);
 start();run("AudioDeck.speak('Radio','Oren Pell');AudioDeck.stopConversation()");
 recorded[2].onended();assert.equal(recorded.length,4);assert.equal(recorded[3].paused,false);
 run('AudioDeck.setVoiceFallback(true)');start();recorded[4].onerror();
 assert.equal(recorded[5].path,'News.mp3');assert.equal(spoken.length,0);
 recorded[5].onended();assert.equal(run('AudioDeck.isSpeaking()'),false);
});
test('a resumed recorded call starts at the saved audio position',()=>{
 const {run,recorded}=audio();run('VoiceBank.clips[VoiceBank.key("Opening call","Lane control")]="take.mp3";AudioDeck.speak("Opening call","Lane control",2.18)');
 assert.equal(recorded[0].currentTime,2.18);assert.equal(recorded[0].plays,1);
});
test('failed recordings fall back to speech, muted voice does not play',()=>{const {run,spoken,recorded}=audio();run('AudioDeck.setVoiceFallback(true);VoiceBank.clips[VoiceBank.key("Hello","Kade")]="missing.mp3";AudioDeck.speak("Hello","Kade")');recorded[0].onerror();assert.equal(spoken.length,1);run('AudioDeck.setVoice(false);AudioDeck.speak("Another","Ward")');assert.equal(spoken.length,1);assert.equal(run('AudioDeck.isSpeaking()'),false);});
test('short and full character names share a voice profile',()=>{const {run}=audio();for(const [short,full] of [['Vale','Kojo Vale'],['Rook','Elias Rook'],['Ward','Ellis Ward'],['Kade','Nami Kade'],['Quill','Rowan Quill'],['Hollis','Denny Hollis'],['Senet','Mara Senet'],['Ada','Ada Linn']])assert.equal(run(`JSON.stringify(VoiceBank.profile(${JSON.stringify(short)}))`),run(`JSON.stringify(VoiceBank.profile(${JSON.stringify(full)}))`));});
test('missing preferred voices use stable distinct character fallback slots',()=>{const {run}=audio();run(`let voices=[{name:'English B',lang:'en-US'},{name:'English A',lang:'en-GB'},{name:'French',lang:'fr-FR'}]`);assert.notEqual(run(`VoiceBank.selectVoice('Rook',voices).name`),run(`VoiceBank.selectVoice('Kade',voices).name`));assert.equal(run(`VoiceBank.selectVoice('Rook',voices).name`),run(`VoiceBank.selectVoice('Elias Rook',voices.slice().reverse()).name`));assert.equal(run(`VoiceBank.selectVoice('Rook',[])`),null);});
test('production voice directions distinguish the principal cast and aliases share identity',()=>{const {run}=audio();assert.equal(run(`VoiceBank.profile('Rook').id`),'Elias Rook');assert.notEqual(run(`VoiceBank.profile('Rook').direction`),run(`VoiceBank.profile('Vale').direction`));assert.notEqual(run(`VoiceBank.profile('Ada').direction`),run(`VoiceBank.profile('Ena').direction`));});

test('recorded-only default leaves missing or failed lines silent without stuck playback',()=>{const {run,spoken,recorded}=audio();run('AudioDeck.speak("Unrecorded dialogue","Ward")');assert.equal(spoken.length,0);assert.equal(run('AudioDeck.isSpeaking()'),false);run('VoiceBank.clips[VoiceBank.key("Broken take","Ward")]="missing.mp3";AudioDeck.speak("Broken take","Ward")');assert.equal(recorded.length,1);recorded[0].onerror();assert.equal(spoken.length,0);assert.equal(run('AudioDeck.isSpeaking()'),false);});
test('disabling device fallback cancels an active synthetic voice',()=>{const {run,spoken}=audio();run('AudioDeck.setVoiceFallback(true);AudioDeck.speak("Unrecorded","Ward")');assert.equal(spoken.length,1);assert.equal(run('AudioDeck.isSpeaking()'),true);run('AudioDeck.setVoiceFallback(false)');assert.equal(run('AudioDeck.isSpeaking()'),false);run('AudioDeck.speak("Another unrecorded line","Ward")');assert.equal(spoken.length,1);});

test('returning to a conversation resumes its current take and leaves ended and muted takes silent',()=>{
 const {run,recorded}=audio();
 run(`VoiceBank.clips[VoiceBank.key("The key","Onda")]="key.mp3";
 const visible=on=>{document.hidden=!on;document.visibilitychange()};
 AudioDeck.speak("The key","Onda");visible(false)`);
 assert.equal(recorded[0].paused,true);assert.equal(run('AudioDeck.isSpeaking()'),true);
 recorded[0].currentTime=2.5;run('visible(true)');
 assert.equal(recorded[0].plays,2);assert.equal(recorded[0].currentTime,2.5);
 recorded[0].onended();run('visible(false);visible(true)');assert.equal(recorded[0].plays,2);
 run('visible(false);AudioDeck.speak("The key","Onda");AudioDeck.setVoice(false);visible(true)');
 assert.equal(recorded[1].plays,undefined);assert.equal(run('AudioDeck.isSpeaking()'),false);
});

test('a rejected play request from before the tab switch cannot cancel the resumed recording',async()=>{
 const {run,recorded,spoken}=audio();
 run(`let rejectFirst;const play=Audio.prototype.play;
 Audio.prototype.play=function(){Audio.prototype.play=play;return new Promise((_,reject)=>{rejectFirst=reject})};
 AudioDeck.setVoiceFallback(true);VoiceBank.clips[VoiceBank.key("Gate open","Ward")]="gate.mp3";
 AudioDeck.speak("Gate open","Ward");document.hidden=true;document.visibilitychange();
 document.hidden=false;document.visibilitychange();rejectFirst(new Error("play interrupted"))`);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(spoken.length,0);assert.equal(recorded[0].paused,false);
 assert.equal(run('AudioDeck.isSpeaking()'),true);
});

test('room ensembles, combat entrance, and music mute follow the mixer clock',()=>{
 const {run,notes,drives,advance}=audio(true);
 run("AudioDeck.setMusic(true);AudioDeck.setSystem('New York','Liberty')");
 const tick=(time,state)=>{advance(time);run('AudioDeck.tick(.05,'+JSON.stringify(state)+')')};
 tick(1,{mode:'dock',port:'Manhattan',room:'bar'});
 assert.ok(notes.some(([voice])=>voice==='pizz'));
 assert.equal(drives.at(-1)[1],false);
 notes.length=0;tick(2,{mode:'flight',combat:true});
 const stingers=()=>notes.filter(([voice,,at,,length])=>voice==='horn'&&length===.72).length;
 assert.equal(stingers(),1);
 tick(3,{mode:'flight',combat:false});tick(4,{mode:'flight',combat:true});
 assert.equal(stingers(),1);
 tick(12,{mode:'flight'});tick(13,{mode:'flight',combat:true});
 assert.equal(stingers(),2);
 notes.length=0;run('AudioDeck.setMusic(false)');tick(14,{mode:'flight',speed:80,maxSpeed:100});
 assert.equal(notes.length,0);assert.equal(drives.at(-1)[1],true);
});
test('launchers, hull sizes and transit types choose their own spatial recordings',()=>{
 const {run,effects,advance}=audio(true);
 let now=0;const cue=(name,detail)=>{advance(now++);run('AudioDeck.cue('+JSON.stringify(name)+',-.45,'+JSON.stringify(detail)+')');return effects.at(-1)};
 assert.deepEqual([1,2,3,4].map(()=>cue('explosion',{size:100})[0]),['effects/capital-1','effects/capital-2','effects/capital-3','effects/capital-1']);
 assert.equal(cue('explosion',{size:49})[0],'effects/freighter-1');
 assert.equal(cue('explosion',{size:32})[0],'effects/fighter-1');
 for(const transit of ['lane','gate','hole'])assert.equal(cue('jump',{transit})[0],'effects/'+transit);
 const cloak=cue('carrier-cloak',{external:true,distance:880});
 assert.equal(cloak[0],'effects/carrier-cloak');assert.equal(cloak[3],1);
 for(const kind of ['missile','torpedo','disruptor'])assert.equal(cue('missile',{kind})[0],'effects/'+kind);
 const near=cue('laser',{kind:'pulse'}),far=cue('laser',{kind:'pulse',external:true,distance:880});
 assert.equal(far[0],'effects/pulse');assert.equal(far[6],-.45);assert.ok(far[4]<near[4]&&far[8]<near[8]);
});

test('Pale Reach victory releases the combat score and leaves space after the horn cadence',()=>{
 const {run,notes,advance}=audio(true);
 run("AudioDeck.setMusic(true);AudioDeck.setSystem('California','Liberty')");
 const tick=(time,state)=>{advance(time);run('AudioDeck.tick(.05,'+JSON.stringify(state)+')')};
 tick(1,{mode:'flight',combat:true});notes.length=0;
 for(let i=0;i<160;i++)tick(2+i*.05,{mode:'flight',victory:true,combat:true});
 for(const name of ['cello','viola','horn','harp'])assert.ok(notes.some(([voice])=>voice===name),name);
 assert.equal(notes.some(([voice])=>voice==='spiccato'||voice==='snare'||voice==='drum'),false);
 for(let i=0;i<620;i++)tick(10+i*.05,{mode:'flight',victory:true});
 notes.length=0;
 for(let i=0;i<160;i++)tick(41+i*.05,{mode:'flight',victory:true});
 assert.ok(notes.some(([voice])=>voice==='cello'));assert.equal(notes.some(([voice])=>voice==='horn'),false);
 notes.length=0;tick(50,{mode:'flight',combat:true});
 assert.ok(notes.some(([voice,,,,length])=>voice==='horn'&&length===.72));
});

test('the mine approach uses quiet strings before the combat entrance',()=>{
 const {run,notes,advance}=audio(true);
 run("AudioDeck.setMusic(true);AudioDeck.setSystem('Dublin','Bretonia')");
 for(let i=0;i<340;i++){advance(1+i*.05);run("AudioDeck.tick(.05,{mode:'flight',anticipation:true})")}
 for(const name of ['cello','pizz','clarinet','viola'])assert.ok(notes.some(([voice])=>voice===name),name);
 assert.equal(notes.some(([voice])=>voice==='drum'||voice==='snare'),false);
 notes.length=0;advance(18.5);run("AudioDeck.tick(.05,{mode:'flight',combat:true})");
 assert.ok(notes.some(([voice,,,,length])=>voice==='horn'&&length===.72));
});

test('the colony wreck plays its sampled quartet until a hostile engages',()=>{
 const {run,notes,advance}=audio(true);
 run("AudioDeck.setMusic(true);AudioDeck.setSystem('Omicron Alpha','Border')");
 for(let i=0;i<760;i++){advance(i*.05);run("AudioDeck.tick(.05,{mode:'flight',colonyWreck:true})")}
 const voices=new Set(notes.map(([name])=>name));
 for(const part of ['cello','harp','viola','flute'])assert.ok(voices.has(part),part);
 assert.ok(!voices.has('horn'));notes.length=0;
 advance(38.2);run("AudioDeck.tick(.05,{mode:'flight',colonyWreck:true,combat:true})");
 assert.ok(notes.some(([voice,,,,length])=>voice==='horn'&&length===.72));
});

test('the shale field has a sampled walking bass and mallet rhythm before the combat call',()=>{
 const {run,notes,advance}=audio(true);
 run("AudioDeck.setMusic(true);AudioDeck.setSystem('Omicron Alpha','Border')");
 for(let i=0;i<760;i++){advance(i*.05);run("AudioDeck.tick(.05,{mode:'flight',siltField:true})")}
 const parts=new Set(notes.map(([voice])=>voice));
 for(const voice of ['upright','marimba','clarinet','viola'])assert.ok(parts.has(voice),voice);
 notes.length=0;advance(38.2);run("AudioDeck.tick(.05,{mode:'flight',siltField:true,combat:true})");
 assert.ok(notes.some(([voice,,,,length])=>voice==='horn'&&length===.72));
});

test('Glass Hollow shares its three-note call between the shelf ensemble and the bar quartet',()=>{
 for(const [mode,room,voices] of [['flight','',['cello','viola','clarinet','harp']],['station','bar',['upright','pizz','clarinet','brush']]]){
  const {run,notes,advance}=audio(true);run("AudioDeck.setMusic(true);AudioDeck.setSystem('Omicron Beta','Edge')");
  for(let i=0;i<760;i++){advance(i*.05);run(`AudioDeck.tick(.05,{mode:'${mode}',room:'${room}',gloaming:true})`)}
  const parts=new Set(notes.map(([voice])=>voice));for(const part of voices)assert.ok(parts.has(part),part);
 }
});


test('Aster field ambience follows the cloud boundary under music, combat and mute',()=>{
 const {run,clouds,advance}=audio(true);
 for(const [i,state] of [{mode:'flight',darkMatter:.3},{mode:'flight',darkMatter:1,combat:true},
  {mode:'dock',darkMatter:1},{mode:'flight'}].entries()){
  advance(1+i);run('AudioDeck.tick(.1,'+JSON.stringify(state)+')');
 }
 assert.deepEqual(clouds,[.3,1,0,0]);
 run('AudioDeck.setMusic(false)');advance(6);run("AudioDeck.tick(.1,{mode:'flight',darkMatter:.7})");
 assert.equal(clouds.at(-1),.7);
});

test('the Frostline challenge plays low strings and brass before the battle entrance',()=>{
 const {run,notes,advance}=audio(true);
 run("AudioDeck.setSystem('New York','Liberty');AudioDeck.setMusic(true)");
 for(let i=0;i<240;i++){
  advance(1+i*.05);run("AudioDeck.tick(.05,{mode:'flight',gateChallenge:true,combatCleared:true})");
 }
 assert.deepEqual(new Set(notes.map(([voice])=>voice)),new Set(['cello','viola','horn','upright']));
 notes.length=0;advance(13.1);run("AudioDeck.tick(.05,{mode:'flight',combat:true})");
 assert.ok(notes.some(([voice,,,,duration])=>voice==='horn'&&duration===.72));
 assert.ok(notes.some(([voice])=>voice==='drum'));
});

test('Veil-19 liner deck leaves room ambience exposed and its bar, cloud and warning have distinct sampled parts',()=>{
 const {run,notes,drives,advance}=audio(true);
 run("AudioDeck.unlock();AudioDeck.setSystem('Sigma-19','Independent')");
 const play=(time,state,duration=4)=>{notes.length=0;for(let i=0;i<=duration*10;i++){
  advance(time+i/10);run('AudioDeck.tick(.1,'+JSON.stringify(state)+')')
 }return new Set(notes.map(([voice])=>voice))};
 assert.equal(play(1,{mode:'dock',room:'concourse',veil19Music:'linerDeck'}).size,0);
 assert.deepEqual(play(6,{mode:'dock',room:'bar',veil19Music:'linerLounge'}),new Set(['upright','harp','clarinet','brush']));
 assert.equal(play(11,{mode:'dock',room:'hangar',veil19Music:'linerDeck'}).size,0);
 assert.ok(drives.length);
 assert.deepEqual(play(16,{mode:'flight',veil19Music:'hiryuCloud'},12),new Set(['cello','glock','flute','viola']));
 const threat=play(29,{mode:'flight',veil19Music:'sigmaDanger'},8);assert.ok(threat.has('pizz')&&threat.has('horn'));
 play(38,{mode:'flight',veil19Music:'sigmaDanger',combat:true});assert.equal(notes.filter(n=>n[0]==='horn'&&n[4]===.72).length,1);
 assert.ok(play(50,{mode:'flight',veil19Music:'hiryuCloud'}).has('glock'));
});

test('Donryu and Gikka have separate sampled arrangements that yield to a mission cue and combat',()=>{
 const {run,notes,advance}=audio(true);
 run("AudioDeck.unlock();AudioDeck.setSystem('Sigma-19','Independent')");
 let clock=1;
 function play(cue,state={},seconds=13){
  notes.length=0;
  for(let i=0;i<seconds*10;i++){
   advance(clock);clock+=.1;
   run('AudioDeck.tick(.1,'+JSON.stringify({mode:'flight',veil19Music:cue,...state})+')');
  }
  return new Set(notes.map(([voice])=>voice));
 }
 assert.deepEqual(play('donryuCloud'),new Set(['viola','harp','clarinet','horn']));
 assert.deepEqual(play('gikkaDust'),new Set(['pizz','marimba','upright','frame']));
 assert.deepEqual(play('donryuCloud',{gateChallenge:true}),new Set(['cello','viola','horn','upright']));
 assert.ok(play('gikkaDust',{combat:true}).has('drum'));
 assert.deepEqual(play('donryuCloud',{combatCleared:true}),new Set(['viola','harp','clarinet','horn']));
});

test('the lair score holds through nearby threats and both ensembles play the three-second rescue handover',()=>{
 const {run,notes,advance}=audio(true);
 run("AudioDeck.setSystem('Omicron Beta','Edge')");
 const tick=(t,cue)=>{advance(t);run("AudioDeck.tick(.05,{mode:'flight',combat:true,missionScore:"+JSON.stringify(cue)+"})")};
 for(const [index,[cue,expected]] of [
  ['plasmaDanger',['cello','viola','clarinet','harp']],['lairChallenge',['pizz','spiccato','horn','clarinet']],
  ['lairBattle',['spiccato','cello','horn','drum','snare']]
 ].entries()){
  notes.length=0;
  for(let i=0;i<600;i++)tick(index*30+i*.05,cue);
  assert.deepEqual([...new Set(notes.map(([v])=>v))].sort(),expected.sort());
 }
 const battleBus=notes.at(-1)[1];notes.length=0;tick(90,'lairRelief');
 const reliefBus=notes.find(([,bus])=>bus!==battleBus)[1];
 assert.deepEqual(battleBus.gain.ramps.at(-1),[0,93]);assert.deepEqual(reliefBus.gain.ramps.at(-1),[1,93]);
 assert.ok(notes.some(([,bus,at])=>bus===battleBus&&at>92&&at<93));
 notes.length=0;for(let i=1;i<600;i++)tick(90+i*.05,'lairRelief');
 assert.deepEqual([...new Set(notes.map(([v])=>v))].sort(),['cello','clarinet','harp','horn']);
});

test('Golden Harbor field uses its sampled quartet and releases it for battle, landing and the public room',()=>{
 const {run,notes,advance}=audio(true);run("AudioDeck.setSystem('Manchester','Bretonia')");
 let time=1;
 function hear(state){
  notes.length=0;
  for(let i=0;i<210;i++){advance(time);time+=.1;run('AudioDeck.tick(.1,'+JSON.stringify(state)+')')}
  return new Set(notes.map(n=>n[0]));
 }
 const quartet=new Set(['cello','pizz','clarinet','frame']);
 assert.deepEqual(hear({mode:'flight',newgateMusic:true}),quartet);
 assert.ok(hear({mode:'flight',newgateMusic:true,combat:true}).has('drum'));
 assert.deepEqual(hear({mode:'flight',newgateMusic:true,combatCleared:true}),quartet);
 assert.notDeepEqual(hear({mode:'cinematic'}),quartet);
 assert.notDeepEqual(hear({mode:'dock',room:'concourse'}),quartet);
});

test('moving the recorder head silences queued taps and preserves each key hold',()=>{
 const {run,tones}=audio();
 const play=(kind,beats)=>{
  tones.length=0;
  run("AudioDeck.cue('key-check',0,"+JSON.stringify({kind,beats})+")");
  return tones.map(o=>[Math.round(o.begin*1000),Math.round((o.end-o.begin)*1000)]);
 };
 // Include the 5 ms scheduling lead, 100 ms of leader and the 10 ms
 // silent tail before each oscillator is physically disconnected.
 assert.deepEqual(play('play0',[[0,1],[2,1],[7,1]]),[[105,110],[305,110],[805,110]]);
 const head=tones[0].out.out;
 assert.ok(head.out&&tones.every(o=>o.out.out===head));
 assert.deepEqual(play('play1',[[0,4],[6,1]]),[[105,410],[705,110]]);
 assert.equal(head.out,undefined);
 assert.ok(tones[0].out.out.out);
});

test('the pump line has distinct mechanical and water cues with a finite tail and no music dependency',()=>{
 const {run,tones,advance}=audio();
 run('AudioDeck.setMusic(false)');
 const before=tones.length;
 for(const [i,cue] of ['crank','shaft','bleed','water'].entries()){
  advance(i*3);run("AudioDeck.cue('pump-"+cue+"',0)");
 }
 const sounds=tones.slice(before);
 assert.equal(sounds.length,8);
 assert.ok(sounds.every(o=>o.begin<o.end&&o.end<13.1));
});

test('Low Water runs up in step with the flywheel and loads the shaft before the crank hits the hook',()=>{
 const {run,effects,tones,advance}=audio(true);
 const before=tones.length,ms=t=>Math.round(t*1000)-5; // AudioDeck schedules 5 ms ahead.
 run('AudioDeck.setMusic(false)');
 for(const [start,cue] of [[0,'crank'],[2.1,'shaft'],[4.4,'bleed'],[6,'water']]){
  advance(start);run("AudioDeck.cue('pump-"+cue+"',0)");
 }
 const rack=effects.filter(e=>e[0]==='rack');
 assert.deepEqual(rack.map(e=>ms(e[2])),[0,860,1580,2100,8560]);
 assert.ok(rack[0][6]<0&&rack[3][6]>0&&rack.at(-1)[6]===rack[0][6]);
 const drive=tones.slice(before).filter(o=>ms(o.begin)===2180);
 assert.deepEqual(drive.map(o=>o.frequency.ramps.map(([hz,t])=>[hz,ms(t)])),
  [[[96,4400]],[[192,4400]],[[288,4400]]]);
 const loaded=tones.slice(before).find(o=>ms(o.begin)===6000);
 assert.deepEqual(loaded.frequency.ramps.map(([hz,t])=>[Math.round(hz*10),ms(t)]),[[912,6600]]);
 assert.ok(tones.slice(before).every(o=>o.end<=10));
});

test('leaving Low Water fades only the pump, and replay immediately gets a fresh channel',()=>{
 const {run,effects,tones,advance}=audio(true),before=tones.length;
 run("AudioDeck.stopPump();AudioDeck.cue('laser',0)");
 const mix=effects[0][1];
 for(const [start,cue] of [[0,'crank'],[2.1,'shaft'],[4.4,'bleed'],[6,'water']]){
  advance(start);run("AudioDeck.cue('pump-"+cue+"',0)");
 }
 const first=effects[1][1];
 assert.equal(first.out,mix);
 assert.ok(effects.slice(1).every(row=>row[1]===first));
 assert.ok(tones.slice(before).every(node=>{
  while(node&&node!==first)node=node.out;
  return node===first;
 }));
 advance(6.03);run('AudioDeck.stopPump();AudioDeck.stopPump()');
 assert.deepEqual(first.gain.ramps,[[0,6.03+.012]]);
 assert.deepEqual(mix.gain.ramps,[]);
 run("AudioDeck.cue('pump-crank',0)");
 const second=effects.at(-1)[1];
 assert.notEqual(second,first);
 assert.equal(second.out,mix);
 advance(6.04);run("AudioDeck.stopPump();AudioDeck.cue('pump-crank',0)");
 assert.notEqual(effects.at(-1)[1],second);
 assert.equal(effects.at(-1)[1].out,mix);
});

test('an answer from a second person uses their own take and stops when Rook leaves the table',()=>{
 const {run,recorded,spoken}=audio();
 run(`VoiceBank.clips[VoiceBank.key('Your turn','Min Rell')]='purser.mp3';
 VoiceBank.clips[VoiceBank.key('Hot','Min Rell')]='wrong.mp3';
 VoiceBank.clips[VoiceBank.key('Hot','Paz Orren')]='porter.mp3';
 const conversation=()=>AudioDeck.playConversation('Min Rell',['Your turn',{line:'Hot',speaker:'Paz Orren'}]);
 conversation()`);
 recorded[0].onended();
 assert.deepEqual(recorded.map(clip=>clip.path),['purser.mp3','porter.mp3']);
 run('AudioDeck.stopConversation();conversation();AudioDeck.stopConversation()');
 recorded[2].onended();
 assert.equal(recorded.length,3);assert.ok(recorded[1].paused);
 assert.equal(spoken.length,0);
});

test('Grebe’s short and long watch strokes use one bell with different damping',()=>{
 const {run,notes,advance}=audio(true);
 run("AudioDeck.cue('watch-key',-.25,{long:false})");advance(.67);
 run("AudioDeck.cue('watch-key',.25,{long:true})");
 assert.deepEqual(notes.map(n=>[n[0],n[3],n[4]]),[['glock',74,.175],['glock',74,.51]]);
 assert.ok(notes[0][6]<0&&notes[1][6]>0);
});

test('Oren’s glasses play two synchronized chimes and a three-mode rim at the recorded time',()=>{
 const {run,tones}=audio(),before=tones.length;
 run(`AudioDeck.cue('glass-song',0,{events:[{at:.2,pan:-.43,signal:true},{at:.2,pan:.43,signal:true},{at:1,pan:-.43,note:76}]})`);
 const burst=tones.slice(before);
 assert.deepEqual(burst.map(t=>Math.round(t.begin*1000)),[205,205,205,205,1005,1038,1005]);
 const bus=burst[0].out.out.out;
 assert.ok(bus.out&&burst.every(t=>t.out.out.out===bus));
 run("AudioDeck.stopConversation()");
});

test('a missile call plays over a recorded line, which drops behind it and carries on',()=>{
 const {run,recorded}=audio();
 run(`VoiceBank.clips[VoiceBank.key("Half of them","Kade")]="kade.mp3";VoiceBank.clips[VoiceBank.key("Incoming missile.","Ship computer")]="missile.mp3";
 AudioDeck.setVolume(.8);AudioDeck.speak("Half of them","Kade");AudioDeck.warn("Incoming missile.","Ship computer");AudioDeck.warn("Incoming missile.","Ship computer")`);
 assert.deepEqual(recorded.map(a=>[a.path,a.paused]),[['kade.mp3',false],['missile.mp3',false]]);
 assert.equal(recorded[1].volume,.8);assert.ok(recorded[0].volume<recorded[1].volume/2+1e-9);
 recorded[1].onended();
 assert.equal(recorded[0].volume,.8);assert.equal(run('AudioDeck.isSpeaking()'),true);
 run('AudioDeck.warn("Incoming missile.","Ship computer");document.hidden=true;document.visibilitychange()');
 assert.equal(recorded[2].paused,true);
 run('document.hidden=false;document.visibilitychange();AudioDeck.setVoice(false);AudioDeck.warn("Incoming missile.","Ship computer")');
 assert.equal(recorded.length,3);
});
test('phone rotation pauses a recorded line in place until the game is both visible and landscape',()=>{
 const {run,recorded}=audio();
 run(`VoiceBank.clips[VoiceBank.key("The key","Onda")]="key.mp3";
 AudioDeck.speak("The key","Onda");AudioDeck.holdForTurn(true)`);
 recorded[0].currentTime=1.7;
 run('document.hidden=true;document.visibilitychange();document.hidden=false;document.visibilitychange()');
 assert.equal(recorded[0].paused,true);
 assert.equal(recorded[0].plays,1);
 run('AudioDeck.holdForTurn(false);AudioDeck.holdForTurn(false)');
 assert.equal(recorded[0].plays,2);
 assert.equal(recorded[0].currentTime,1.7);
});

test('the bicycle bells start with their two distinct hammer strikes',()=>{
 const {run,tones}=audio(),before=tones.length;
 run(`AudioDeck.cue('bicycle-bell',-.29,{kind:'brass',delay:.14});
 AudioDeck.cue('bicycle-bell',.29,{kind:'teal',delay:.194})`);
 assert.deepEqual(tones.slice(before).map(row=>Math.round(row.begin*1000)),
  [145,145,145,145,199,199,199,199]);
});
