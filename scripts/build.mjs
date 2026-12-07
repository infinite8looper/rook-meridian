import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import path from 'node:path';
import {parseArgs} from 'node:util';
const {values}=parseArgs({options:{output:{type:'string'}}});
const output=values.output||'dist';

execFileSync(process.execPath,['scripts/check.mjs'],{stdio:'inherit'});

const entry=fs.readFileSync('index.html','utf8');
const scriptTag=/<script src="(src\/[^"]+\.js)" defer><\/script>/g;
const scripts=[...entry.matchAll(scriptTag)];
if(!scripts.length)throw Error('No gameplay scripts in index.html');
const code="'use strict';\n"+scripts.map(([,file])=>'// '+file+'\n'+fs.readFileSync(file,'utf8')).join('\n;\n');
const digest=createHash('sha256').update(code).digest('hex').slice(0,16);
const bundle='src/rook-meridian.js';
new vm.Script(code,{filename:bundle});

// Keep the development files available to browsers with a cached older entry page.
if(!values.output)fs.rmSync(output,{recursive:true,force:true});
else if(fs.existsSync(output)&&fs.readdirSync(output).length)throw Error('Capture build directory must be empty');
fs.mkdirSync(output,{recursive:true});
for(const file of ['src','assets','LICENSE'])fs.cpSync(file,path.join(output,file),{recursive:true,filter:source=>!['assets/previews','assets/audio/previews'].includes(source)});
const html=entry.replace(scriptTag,
 (tag,file)=>file===scripts[0][1]?'<script src="'+bundle+'?v='+digest+'" defer></script>':'');
fs.writeFileSync(path.join(output,bundle),code);
fs.writeFileSync(path.join(output,'index.html'),html);
execFileSync(process.execPath,['scripts/voice-review.cjs','--output',path.join(output,'docs/voice-review.html')]);
fs.writeFileSync(path.join(output,'.nojekyll'),'');
console.log('Static build ready in '+output+'. '+scripts.length+' gameplay scripts share '+bundle+'.');
