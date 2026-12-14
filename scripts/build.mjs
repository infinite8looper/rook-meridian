import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {publishFullPreviewSite} from './previews/publish-full-site.mjs';
const {values}=parseArgs({options:{output:{type:'string'},verify:{type:'boolean'}}});
if(values.verify&&values.output!==undefined)throw Error('Choose either --verify or --output');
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

function writeGame(directory){
 fs.mkdirSync(directory,{recursive:true});
 // Keep the development files available to browsers with a cached older entry page.
 const media=[path.join('assets','previews'),path.join('assets','audio','previews')];
 // A private capture needs independent files, but immutable art and voice
 // recordings can share disk blocks on copy-on-write filesystems.
 for(const file of ['src','assets','LICENSE'])fs.cpSync(file,path.join(directory,file),{
  recursive:true,mode:fs.constants.COPYFILE_FICLONE,filter:source=>!media.includes(source)
 });
 const html=entry.replace(scriptTag,
  (tag,file)=>file===scripts[0][1]?'<script src="'+bundle+'?v='+digest+'" defer></script>':'');
 fs.writeFileSync(path.join(directory,bundle),code);
 fs.writeFileSync(path.join(directory,'index.html'),html);
 execFileSync(process.execPath,['scripts/voice-review.cjs','--output',path.join(directory,'docs/voice-review.html')]);
 fs.writeFileSync(path.join(directory,'.nojekyll'),'');
}
if(values.output){
 if(fs.existsSync(output)&&fs.readdirSync(output).length)throw Error('Capture build directory must be empty');
 writeGame(output);
}else{
 const staging=fs.mkdtempSync(path.join(tmpdir(),'rook-game-build-'));
 try{
  writeGame(staging);
  if(!values.verify)await publishFullPreviewSite(staging,output,{includePreviews:false});
 }finally{fs.rmSync(staging,{recursive:true,force:true})}
}
console.log((values.verify?'Temporary build verified and removed.':'Static build ready in '+output+'.')+' '+scripts.length+' gameplay scripts share '+bundle+'.');
