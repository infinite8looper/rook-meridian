// Public capture entry point. A previous build, movie or screenshot is never an input.
import {execFileSync} from 'node:child_process';
import {mkdtemp,mkdir,rm,readFile,copyFile,writeFile,cp} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {scenes,previewFilename} from './previews/scenes.mjs';
import {captureParts} from './previews/parts.mjs';

const {values}=parseArgs({options:{part:{type:'string'},parts:{type:'boolean'},only:{type:'string'},canvas:{type:'boolean'},video:{type:'boolean'},audio:{type:'boolean'},stills:{type:'string'},output:{type:'string'},list:{type:'boolean'}}});
if(values.parts){console.log(JSON.stringify(Object.keys(captureParts)));process.exit(0)}
if(values.list){console.log(Object.keys(scenes).join('\n'));process.exit(0)}
const part=Object.hasOwn(captureParts,values.part)?captureParts[values.part]:null;
if(values.part&&(!part||!values.output))throw Error('A capture part requires a registered name and --output.');
const modes=[values.only,values.video,values.audio,values.part].filter(Boolean);
if(modes.length>1||values.stills&&!values.video)throw Error('Choose one capture mode. --stills is used with --video.');
const full=!modes.length,layout=full||Boolean(part);
const tmp=await mkdtemp(path.join(tmpdir(),'rook-current-game-'));
const revision=layout?(process.env.GITHUB_SHA||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()):undefined;
const renderer=path.join(tmp,'render-previews.mjs');
const build=path.join(tmp,'game'),media=path.join(tmp,'media'),gallery=path.join(media,'previews');
const movie=path.join(media,'assets/previews'),audio=path.join(media,'assets/audio/previews');
const run=(script,args=[])=>execFileSync(process.execPath,[script,...(script===renderer&&values.canvas?['--canvas']:[]),...args],{stdio:'inherit',env:{...process.env,ROOK_CAPTURE_BUILD:build}});
const hash=data=>createHash('sha256').update(data).digest('hex');
try{
 // Long captures may run across edits or a commit. Use the same recipes and
 // source revision for the opening screenshot and the final audio take.
 await copyFile('scripts/render-previews.mjs',renderer);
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
 if(galleryNames)for(const name of galleryNames)include(gallery,previewFilename(name),layout?path.join(base,'previews'):values.output||'dist/previews');
 if(video){
  include(movie,'frostline-crossing.mp4',layout?path.join(base,'assets/previews'):values.output||'dist/assets/previews');
  if(grabStills)for(const name of ['frostline-gate.webp','jump-tunnel.webp'])include(gallery,name,layout?path.join(base,'previews'):values.stills);
 }
 if(audioTake)for(const name of ['score.mp3','engines-and-effects.mp3'])include(audio,name,layout?path.join(base,'assets/audio/previews'):values.output||'dist/assets/audio/previews');
 const captures={};
 for(const file of files)captures[file]=hash(await readFile(path.join(media,file)));
 const bundle=hash(await readFile(path.join(build,'src/rook-meridian.js')));
 if(full&&base==='dist')await cp(build,base,{recursive:true});
 for(const [i,file] of files.entries()){await mkdir(path.dirname(outputs[i]),{recursive:true});await copyFile(path.join(media,file),outputs[i])}
 if(part)await writeFile(path.join(base,'part.json'),JSON.stringify({part:values.part,revision,bundleSha256:bundle,files:captures},null,2)+'\n');
 if(full)await writeFile(path.join(base,'previews/captures.json'),JSON.stringify({revision,bundleSha256:bundle,files:captures},null,2)+'\n');
 console.log('Captured '+files.length+' files from browser build '+bundle.slice(0,16));
}finally{await rm(tmp,{recursive:true,force:true})}
