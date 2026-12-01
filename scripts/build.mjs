import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import vm from 'node:vm';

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
fs.rmSync('dist',{recursive:true,force:true});
fs.mkdirSync('dist',{recursive:true});
for(const file of ['src','assets','LICENSE'])fs.cpSync(file,'dist/'+file,{recursive:true});
const html=entry.replace(scriptTag,
 (tag,file)=>file===scripts[0][1]?'<script src="'+bundle+'?v='+digest+'" defer></script>':'');
fs.writeFileSync('dist/'+bundle,code);
fs.writeFileSync('dist/index.html',html);
fs.writeFileSync('dist/.nojekyll','');
console.log('Static build ready in dist/. '+scripts.length+' gameplay scripts share '+bundle+'.');
