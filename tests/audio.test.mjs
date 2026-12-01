import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
function audio(){
 const noop=()=>{},spoken=[],recorded=[];
 const param=()=>({value:0,setTargetAtTime:noop,setValueAtTime:noop,exponentialRampToValueAtTime:noop,linearRampToValueAtTime:noop});
 const node=()=>({gain:param(),frequency:param(),Q:param(),pan:param(),delayTime:param(),connect:noop,disconnect:noop,start:noop,stop:noop});
 class Context{sampleRate=24000;currentTime=0;state='running';destination=node();createGain=node;createOscillator=node;createBiquadFilter=node;createStereoPanner=node;createDelay=node;createBufferSource=node;createDynamicsCompressor=()=>({...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()});createBuffer=()=>({getChannelData:()=>new Float32Array(36000)});}
 class Audio{constructor(path){this.path=path;recorded.push(this)}play(){this.paused=false;this.plays=(this.plays||0)+1;this.onplaying?.();return Promise.resolve()}pause(){this.paused=true}}
 const speechSynthesis={speaking:false,pending:false,cancel:noop,getVoices:()=>[{name:'Daniel',lang:'en-GB'},{name:'Samantha',lang:'en-US'}],speak(u){spoken.push(u);u.onstart?.()}};
 const c=vm.createContext({console,Audio,AudioContext:Context,SpeechSynthesisUtterance:class{constructor(text){this.text=text}},speechSynthesis,document:{hidden:false,addEventListener(event,handler){this[event]=handler}},setTimeout:noop});
 for(const name of ['voice-bank','audio'])vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),c);
 const run=s=>vm.runInContext(s,c);run('AudioDeck.unlock();AudioDeck.setVoice(true)');return {run,spoken,recorded};
}
test('characters select distinct stable voices and release speaking state',()=>{const {run,spoken}=audio();run('AudioDeck.setVoiceFallback(true);AudioDeck.speak("Launch ready.","Kade")');assert.equal(spoken[0].voice.name,'Samantha');assert.equal(run('AudioDeck.isSpeaking()'),true);spoken[0].onend();assert.equal(run('AudioDeck.isSpeaking()'),false);run('AudioDeck.speak("Hold formation.","Ward")');assert.equal(spoken[1].voice.name,'Daniel');});
test('recordings take priority and cancel cleanly',()=>{const {run,spoken,recorded}=audio();run('VoiceBank.clips[VoiceBank.key("Clearance granted.","Ward")]="assets/voices/test.mp3";AudioDeck.speak("Clearance granted.","Ward")');assert.equal(recorded.length,1);assert.equal(spoken.length,0);run('AudioDeck.stopVoice()');assert.equal(recorded[0].paused,true);assert.equal(run('AudioDeck.isSpeaking()'),false);});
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
