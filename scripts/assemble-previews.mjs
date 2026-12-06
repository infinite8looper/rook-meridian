// Publish only captures from the checked-out revision and its production bundle.
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {readFile,copyFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {captureParts} from './previews/parts.mjs';

async function digest(file){
 const hash=createHash('sha256');
 for await(const chunk of createReadStream(file))hash.update(chunk);
 return hash.digest('hex');
}
export async function assemblePreviews(root,dest,revision){
 const bundleSha256=await digest(path.join(dest,'src/rook-meridian.js'));
 const files={},sources=[];
 for(const [part,expected] of Object.entries(captureParts)){
  const dir=path.join(root,'capture-'+part);
  const receipt=JSON.parse(await readFile(path.join(dir,'part.json'),'utf8'));
  if(receipt.part!==part||receipt.revision!==revision||receipt.bundleSha256!==bundleSha256)
   throw Error('Capture has the wrong part, revision or bundle: '+part);
  if(Object.keys(receipt.files).length!==expected.files.length)throw Error('Wrong file count in '+part);
  for(const file of expected.files){
   if(!Object.hasOwn(receipt.files,file)||Object.hasOwn(files,file))throw Error('Missing or duplicate capture: '+file);
   const source=path.join(dir,file),actual=await digest(source);
   if(actual!==receipt.files[file])throw Error('Capture hash mismatch: '+file);
   files[file]=actual;sources.push({file,source});
  }
 }
 // Validate all artifacts before writing any of the published media.
 for(const {file,source} of sources){
  const to=path.join(dest,file);await mkdir(path.dirname(to),{recursive:true});await copyFile(source,to);
 }
 await writeFile(path.join(dest,'previews/captures.json'),JSON.stringify({revision,bundleSha256,files},null,2)+'\n');
 console.log('Verified and assembled '+sources.length+' fresh captures for '+revision+' from bundle '+bundleSha256.slice(0,16));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const revision=process.env.GITHUB_SHA||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 await assemblePreviews(process.argv[2]||'capture-parts',process.argv[3]||'dist',revision);
}
