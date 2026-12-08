import './documentation-media.mjs';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=fs.readFileSync('index.html','utf8');
const css=fs.readFileSync('src/styles.css','utf8');
assert.ok(css.includes('@font-face')&&css.includes(':root')&&css.includes('#game'),'Game stylesheet is missing core layout rules');
assert.ok(!/^\s*(?:function |const |let |['\"]use strict)/m.test(css),'JavaScript was written into the stylesheet');
for(const [,file] of html.matchAll(/<script src="([^"]+)"/g)){
 assert.ok(fs.existsSync(file),'Missing script '+file);new vm.Script(fs.readFileSync(file,'utf8'),{filename:file});
}
const context=vm.createContext({URL,document:{baseURI:'http://localhost/',documentElement:{style:{setProperty(){}}}}});
vm.runInContext(fs.readFileSync('src/assets.js','utf8'),context);
for(const file of Object.values(context.SIRIUS_ART))assert.ok(fs.statSync(file).size>0,'Missing asset '+file);
for(const [,file] of fs.readFileSync('src/styles.css','utf8').matchAll(/url\(([^)]+)\)/g)){
 if(!file.startsWith('data:'))assert.ok(fs.existsSync(path.join('src',file.replace(/["']/g,''))),'Missing CSS asset '+file);
}
vm.runInContext(fs.readFileSync('src/voice-bank.js','utf8'),context);vm.runInContext(fs.readFileSync('src/voice-clips.js','utf8'),context);
for(const file of Object.values(context.VoiceBank.clips))assert.ok(fs.statSync(file).size>1000,'Empty voice clip '+file);
const instruments=JSON.parse(fs.readFileSync('assets/audio/instruments.json','utf8'));
assert.equal(new Set(instruments.map(row=>row.file)).size,instruments.length,'Duplicate instrument recording');
for(const {file,note,source} of instruments){
 assert.ok(source.endsWith('.wav')&&Number.isInteger(note),'Invalid instrument metadata for '+file);
 assert.ok(fs.statSync('assets/audio/'+file+'.mp3').size>1000,'Missing recording '+file);
}
const effects=['idle','thrust','boost','cruise','missile','torpedo','disruptor','laser','pulse','beam','plasma','particle','gate','lane','hole','dark-matter','carrier-cloak','landing-ring-open','landing-ring-close'];
for(const hull of ['fighter','freighter','capital'])for(let take=1;take<=3;take++)effects.push(hull+'-'+take);
for(const file of effects)assert.ok(fs.statSync('assets/audio/effects/'+file+'.mp3').size>1000,'Missing effect '+file);
console.log('JavaScript syntax, entry point, fonts, '+Object.keys(context.SIRIUS_ART).length+' assets and '+Object.keys(context.VoiceBank.clips).length+' voice clips, '+instruments.length+' instrument and foley recordings and '+effects.length+' effects verified.');
