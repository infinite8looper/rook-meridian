import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readdir,readFile} from 'node:fs/promises';
import path from 'node:path';

export function captureRevision(){
 if(process.env.GITHUB_SHA)return process.env.GITHUB_SHA;
 const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const inputs=['index.html','src','assets','scripts/build.mjs','scripts/render-previews.mjs','scripts/generate-previews.mjs','scripts/previews'];
 const changed=execFileSync('git',['status','--porcelain','--',...inputs],{encoding:'utf8'});
 return changed?revision+'-worktree':revision;
}

// The bundle can stay byte-identical while a planet texture, voice or stylesheet changes.
// Hash the served game with stable relative paths. Documentation output is never an input.
export function builtGameFingerprint(root){
 return fingerprint(root,['index.html'],['assets','src'],new Set(['assets/previews','assets/audio/previews']));
}

export function captureRecipeFingerprint(root){
 return fingerprint(root,['generate-previews.mjs','render-previews.mjs'],['previews'],new Set());
}

async function fingerprint(root,files,directories,exclude){
 async function collect(directory){
  for(const entry of await readdir(path.join(root,directory),{withFileTypes:true})){
   const name=directory+'/'+entry.name;
   if(entry.name.startsWith('.')||exclude.has(name))continue;
   if(entry.isDirectory())await collect(name);
   else if(entry.isFile())files.push(name);
  }
 }
 await Promise.all(directories.map(collect));
 const result=createHash('sha256');
 for(const file of files.sort()){
  const digest=createHash('sha256').update(await readFile(path.join(root,file))).digest('hex');
  result.update(JSON.stringify([file,digest])+'\n');
 }
 return result.digest('hex');
}
