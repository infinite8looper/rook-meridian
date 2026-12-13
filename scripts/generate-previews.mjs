// Public capture entry point. A previous build, movie or screenshot is never an input.
import {execFileSync} from 'node:child_process';
import {mkdtemp,mkdir,rm,readFile,copyFile,writeFile,cp,lstat,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {scenes,previewFilename} from './previews/scenes.mjs';
import {audioPreviews,captureParts} from './previews/parts.mjs';
import {builtGameFingerprint,captureRecipeFingerprint,captureRevision} from './previews/build-fingerprint.mjs';
import {publishFullPreviewSite} from './previews/publish-full-site.mjs';

const {values}=parseArgs({options:{part:{type:'string'},parts:{type:'boolean'},only:{type:'string'},playable:{type:'boolean'},canvas:{type:'boolean'},video:{type:'boolean'},audio:{type:'boolean'},stills:{type:'string'},output:{type:'string'},list:{type:'boolean'}}});
if(values.parts){console.log(JSON.stringify(Object.keys(captureParts)));process.exit(0)}
if(values.list){console.log(Object.keys(scenes).join('\n'));process.exit(0)}
const part=Object.hasOwn(captureParts,values.part)?captureParts[values.part]:null;
if(values.part&&(!part||!values.output))throw Error('A capture part requires a registered name and --output.');
const modes=[values.only,values.video,values.audio,values.part].filter(Boolean);
if(modes.length>1||values.stills&&!values.video)throw Error('Choose one capture mode. --stills is used with --video.');
const full=!modes.length,playable=values.playable,layout=full||Boolean(part)||playable;
if(playable){
 if(!values.only||!values.output)throw Error('Use --playable with --only and a new --output directory.');
 const exists=await lstat(values.output).catch(e=>{if(e.code!=='ENOENT')throw e});
 if(exists)throw Error('Choose a new directory for the playable capture. Existing reviews are preserved.');
}
const revision=layout?captureRevision():undefined;
const tmp=await mkdtemp(path.join(tmpdir(),'rook-current-game-'));
const renderer=path.join(tmp,'render-previews.mjs');
const build=path.join(tmp,'game'),media=path.join(tmp,'media'),gallery=path.join(media,'previews');
const movie=path.join(media,'assets/previews'),audio=path.join(media,'assets/audio/previews');
const run=(script,args=[])=>execFileSync(process.execPath,[script,...(script===renderer&&values.canvas?['--canvas']:[]),...args],{stdio:'inherit',env:{...process.env,ROOK_CAPTURE_BUILD:build}});
const hash=data=>createHash('sha256').update(data).digest('hex');
try{
 // Long captures may run across edits or a commit. Use the same recipes and
 // source revision for the opening screenshot and the final audio take.
 await copyFile('scripts/render-previews.mjs',renderer);
 await copyFile('scripts/generate-previews.mjs',path.join(tmp,'generate-previews.mjs'));
 await cp('scripts/previews',path.join(tmp,'previews'),{recursive:true});
 run('scripts/build.mjs',['--output',build]);
 const galleryNames=part?part.scenes:values.only?.split(',')??(full?Object.keys(scenes):null);
 const video=full||values.video||part?.video,audioTake=full||values.audio||part?.audio;
 const grabStills=video&&(layout||values.stills);
 if(galleryNames)run(renderer,['--only',galleryNames.join(','),'--output',gallery]);
 if(video)run(renderer,['--video','--output',movie,...(grabStills?['--stills',gallery]:[])]);
 if(audioTake)run(renderer,['--audio','--output',audio]);
 const files=[],outputs=[];
 function include(dir,name,destination){
  files.push(path.relative(media,path.join(dir,name)).split(path.sep).join('/'));outputs.push(path.join(destination,name));
 }
 const base=layout?(values.output||'dist'):'dist';
 const publishSite=full&&base==='dist';
 if(galleryNames)for(const name of galleryNames)include(gallery,previewFilename(name),layout?path.join(base,'previews'):values.output||'dist/previews');
 if(video){
  include(movie,'frostline-crossing.mp4',layout?path.join(base,'assets/previews'):values.output||'dist/assets/previews');
  if(grabStills)for(const name of ['frostline-gate.webp','jump-tunnel.webp'])include(gallery,name,layout?path.join(base,'previews'):values.stills);
 }
 if(audioTake)for(const name of audioPreviews)include(audio,name+'.mp3',layout?path.join(base,'assets/audio/previews'):values.output||'dist/assets/audio/previews');
 const captures={};
 for(const file of files)captures[file]=hash(await readFile(path.join(media,file)));
 const bundle=hash(await readFile(path.join(build,'src/rook-meridian.js')));
 for(const [i,file] of files.entries()){
  const output=publishSite||playable?path.join(build,file):outputs[i];
  await mkdir(path.dirname(output),{recursive:true});await copyFile(path.join(media,file),output);
 }
 if(layout){
  const [gameSha256,recipeSha256]=await Promise.all([builtGameFingerprint(build),captureRecipeFingerprint(tmp)]);
  const receipt={revision,bundleSha256:bundle,gameSha256,recipeSha256,files:captures};
  const file=part?path.join(base,'part.json'):path.join(publishSite||playable?build:base,'previews/captures.json');
  await writeFile(file,JSON.stringify(part?{part:values.part,...receipt}:receipt,null,2)+'\n');
 }
 if(playable){
  // Preserve the exact game loaded by Chrome, including textures and audio.
  // Rebuilding after capture could silently mix two versions of the game.
  await mkdir(path.dirname(base),{recursive:true});await mkdir(base);
  // mkdir reserves the review name exclusively. Newer Node 22 also applies
  // errorOnExist to the top-level directory, so copy only its children.
  for(const entry of await readdir(build)){
   await cp(path.join(build,entry),path.join(base,entry),{recursive:true,force:false,errorOnExist:true});
  }
 }
 if(publishSite)await publishFullPreviewSite(build,base);
 console.log('Captured '+files.length+' files from browser build '+bundle.slice(0,16));
}finally{await rm(tmp,{recursive:true,force:true})}
