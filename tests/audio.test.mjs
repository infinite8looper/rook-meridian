import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
function audio(){
 const noop=()=>{},spoken=[],recorded=[];
 const param=()=>({value:0,setTargetAtTime:noop,setValueAtTime:noop,exponentialRampToValueAtTime:noop,linearRampToValueAtTime:noop});
 const node=()=>({gain:param(),frequency:param(),Q:param(),pan:param(),delayTime:param(),connect:noop,disconnect:noop,start:noop,stop:noop});
 class Context{sampleRate=24000;currentTime=0;state='running';destination=node();createGain=node;createOscillator=node;createBiquadFilter=node;createStereoPanner=node;createDelay=node;createBufferSource=node;createDynamicsCompressor=()=>({...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()});createBuffer=()=>({getChannelData:()=>new Float32Array(36000)});}
 class Audio{constructor(path){this.path=path;recorded.push(this)}play(){this.onplaying?.();return Promise.resolve()}pause(){this.paused=true}}
 const speechSynthesis={speaking:false,pending:false,cancel:noop,getVoices:()=>[{name:'Daniel',lang:'en-GB'},{name:'Samantha',lang:'en-US'}],speak(u){spoken.push(u);u.onstart?.()}};
 const c=vm.createContext({console,Audio,AudioContext:Context,SpeechSynthesisUtterance:class{constructor(text){this.text=text}},speechSynthesis,document:{addEventListener:noop},setTimeout:noop});
 for(const name of ['voice-bank','audio'])vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),c);
 const run=s=>vm.runInContext(s,c);run('AudioDeck.unlock();AudioDeck.setVoice(true)');return {run,spoken,recorded};
}
test('characters select distinct stable voices and release speaking state',()=>{const {run,spoken}=audio();run('AudioDeck.speak("Launch ready.","Kade")');assert.equal(spoken[0].voice.name,'Samantha');assert.equal(run('AudioDeck.isSpeaking()'),true);spoken[0].onend();assert.equal(run('AudioDeck.isSpeaking()'),false);run('AudioDeck.speak("Hold formation.","Ward")');assert.equal(spoken[1].voice.name,'Daniel');});
test('recordings take priority and cancel cleanly',()=>{const {run,spoken,recorded}=audio();run('VoiceBank.clips[VoiceBank.key("Clearance granted.","Ward")]="assets/voices/test.mp3";AudioDeck.speak("Clearance granted.","Ward")');assert.equal(recorded.length,1);assert.equal(spoken.length,0);run('AudioDeck.stopVoice()');assert.equal(recorded[0].paused,true);assert.equal(run('AudioDeck.isSpeaking()'),false);});
test('failed recordings fall back to speech, muted voice does not play',()=>{const {run,spoken,recorded}=audio();run('VoiceBank.clips[VoiceBank.key("Hello","Kade")]="missing.mp3";AudioDeck.speak("Hello","Kade")');recorded[0].onerror();assert.equal(spoken.length,1);run('AudioDeck.setVoice(false);AudioDeck.speak("Another","Ward")');assert.equal(spoken.length,1);assert.equal(run('AudioDeck.isSpeaking()'),false);});
test('short and full character names share a voice profile',()=>{const {run}=audio();for(const [short,full] of [['Vale','Kojo Vale'],['Rook','Elias Rook'],['Ward','Ellis Ward'],['Kade','Nami Kade'],['Quill','Rowan Quill'],['Hollis','Denny Hollis'],['Senet','Mara Senet'],['Ada','Ada Linn']])assert.equal(run(`JSON.stringify(VoiceBank.profile(${JSON.stringify(short)}))`),run(`JSON.stringify(VoiceBank.profile(${JSON.stringify(full)}))`));});
test('missing preferred voices use stable distinct character fallback slots',()=>{const {run}=audio();run(`let voices=[{name:'English B',lang:'en-US'},{name:'English A',lang:'en-GB'},{name:'French',lang:'fr-FR'}]`);assert.notEqual(run(`VoiceBank.selectVoice('Rook',voices).name`),run(`VoiceBank.selectVoice('Kade',voices).name`));assert.equal(run(`VoiceBank.selectVoice('Rook',voices).name`),run(`VoiceBank.selectVoice('Elias Rook',voices.slice().reverse()).name`));assert.equal(run(`VoiceBank.selectVoice('Rook',[])`),null);});
test('production voice directions distinguish the principal cast and aliases share identity',()=>{const {run}=audio();assert.equal(run(`VoiceBank.profile('Rook').id`),'Elias Rook');assert.notEqual(run(`VoiceBank.profile('Rook').direction`),run(`VoiceBank.profile('Vale').direction`));assert.notEqual(run(`VoiceBank.profile('Ada').direction`),run(`VoiceBank.profile('Ena').direction`));});
