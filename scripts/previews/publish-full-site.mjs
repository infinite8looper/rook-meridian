import {constants} from 'node:fs';
import {cp,lstat,mkdir,rename,rm,rmdir} from 'node:fs/promises';
import path from 'node:path';

// Only voice-review.html belongs to the build inside docs. Everything inside
// the three game/media directories belongs to this generation, even on removal.
const managed=['src','assets','previews','.nojekyll','LICENSE','docs/voice-review.html','index.html'];

export async function publishFullPreviewSite(build,dest,{includePreviews=true}={}){
 await mkdir(dest,{recursive:true});
 const transaction=path.join(dest,'.rook-publish');
 // This directory also prevents concurrent full publishers from sharing backups.
 try{await mkdir(transaction)}
 catch(error){
  if(error.code!=='EEXIST')throw error;
  throw new Error('An active or interrupted full publication owns '+transaction+'. Its old directory holds displaced files.',{cause:error});
 }
 const staged=path.join(transaction,'new'),backup=path.join(transaction,'old');
 const changes=[];
 let createdDocs=false;
 try{
  // The build may live on another volume. Finish the copy before replacing
  // anything, so the subsequent renames are on the destination filesystem.
  await cp(build,staged,{recursive:true,mode:constants.COPYFILE_FICLONE});
  await mkdir(path.join(backup,'docs'),{recursive:true});
  for(const name of managed){
   const live=path.join(dest,name),prior=path.join(backup,name);
   if(name==='docs/voice-review.html'){
    const docs=path.dirname(live);
    try{await mkdir(docs);createdDocs=true}
    catch(error){
     if(error.code!=='EEXIST'||!(await lstat(docs)).isDirectory())throw error;
    }
   }
   const change={name,backedUp:false,installed:false};changes.push(change);
   try{await rename(live,prior);change.backedUp=true}
   catch(error){if(error.code!=='ENOENT')throw error}
   // A game-only build retires the old gallery and its receipt before assembly.
   if(name==='previews'&&!includePreviews)continue;
   await rename(path.join(staged,name),live);change.installed=true;
  }
 }catch(error){
  const errors=[];
  for(const {name,backedUp,installed} of changes.reverse()){
   const live=path.join(dest,name);
   try{
    if(installed)await rename(live,path.join(staged,name));
    if(backedUp)await rename(path.join(backup,name),live);
   }catch(restoreError){errors.push(restoreError)}
  }
  if(createdDocs)try{await rmdir(path.join(dest,'docs'))}
  catch(restoreError){if(restoreError.code!=='ENOTEMPTY')errors.push(restoreError)}
  if(errors.length)throw new AggregateError([error,...errors],'Could not restore the complete site. Backups remain in '+backup);
  await rm(transaction,{recursive:true,force:true});
  throw error;
 }
 await rm(transaction,{recursive:true,force:true});
}
