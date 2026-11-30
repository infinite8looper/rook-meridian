import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['scripts/check.mjs'],{stdio:'inherit'});
fs.rmSync('dist',{recursive:true,force:true});
fs.mkdirSync('dist',{recursive:true});
for(const file of ['index.html','src','assets','LICENSE'])fs.cpSync(file,'dist/'+file,{recursive:true});
fs.writeFileSync('dist/.nojekyll','');
console.log('Static build ready in dist/. All runtime URLs are relative to the GitHub Pages project path.');
