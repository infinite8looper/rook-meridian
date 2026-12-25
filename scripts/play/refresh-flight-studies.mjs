// Rebuild every local flight view from the checkout, with no movie input.
// Use the same temporary pilot and the same camera samples in both backends.
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
import {existsSync,lstatSync,mkdirSync,mkdtempSync,readdirSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';

const root=process.argv[2],check=process.argv.includes('--check');
if(!root||root.startsWith('-'))throw Error('Supply a private review directory');
const out=resolve(root);
if(out===process.cwd()||out.startsWith(process.cwd()+'/'))throw Error('Choose a directory outside the checkout');
const shots=['strafe','dart','impact','tractor'];
const run=(script,...params)=>execFileSync(process.execPath,['scripts/play/'+script+'.mjs',...params],{stdio:'inherit'});
const files=path=>lstatSync(path).isDirectory()?readdirSync(path).sort()
 .filter(f=>!f.startsWith('.')).flatMap(name=>files(join(path,name))):[path];
function digest(paths){
 const hash=createHash('sha256');
 for(const path of paths.flatMap(files)){
  hash.update(path+'\0');hash.update(readFileSync(path));
 }
 return hash.digest('hex');
}
function sources(){
 return digest(['index.html','src','assets/art','assets/cast','scripts/build.mjs',
  ...['refresh-flight-studies.mjs','flight-lab.mjs','maneuver-study.mjs','maneuver-study.html.in',
    'seed-chapter.mjs','hearth-study-assets.mjs','impact-projection.mjs','tractor-projection.mjs'].map(f=>'scripts/play/'+f),
  ...['waylark-strafe','flight-dart','dart-impact','tractor-contact'].map(d=>'docs/reference/'+d)]);
}
function inspect(directory){
 const proof={'practice/practice.html':null,'practice/src/rook-meridian.js':null};
 for(const shot of shots)for(const name of [shot,shot+'/rear']){
  const data=JSON.parse(readFileSync(join(directory,name,'flight.json')));
  const n={strafe:72,dart:183,impact:77,tractor:75}[shot];
  if(data.length!==n||data.some((r,i)=>r.frame!==i))throw Error('Incomplete take '+name);
  if(name!==shot&&JSON.stringify(data.map(({side,round,cargo,impactAge})=>[side,round,cargo,impactAge]))!==
   JSON.stringify(JSON.parse(readFileSync(join(directory,shot,'flight.json'))).map(({side,round,cargo,impactAge})=>[side,round,cargo,impactAge])))
    throw Error('Camera changed simulation '+shot);
  const movie=join(directory,name,'motion.mp4');
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries',
   'stream=nb_frames,r_frame_rate','-of','json',movie])).streams[0];
  if(+info.nb_frames!==n||info.r_frame_rate!=='60/1')throw Error('Wrong timing '+movie);
  for(const file of readdirSync(join(directory,name)).sort()){
   if(/^(\d+\.png|flight\.json|index\.html|motion\.mp4|(?:thrust|brake|burn|flash|ripple|hook|drift)\.png)$/.test(file))proof[join(name,file)]=null;
  }
 }
 for(const name of Object.keys(proof))proof[name]=createHash('sha256').update(readFileSync(join(directory,name))).digest('hex');
 return proof;
}
const source=sources(),record='flight-review.json';
if(check){
 const previous=JSON.parse(readFileSync(join(out,record)));
 if(source!==previous.source||JSON.stringify(inspect(out))!==JSON.stringify(previous.files))
  throw Error('Stale flight review. Run again without --check.');
 console.log('All four studies, both angles and the local pilot match this checkout.');
}else{
 mkdirSync(out,{recursive:true});
 const stage=mkdtempSync(join(out,'.flight-'));
 try{
  run('flight-lab',join(stage,'practice'));
  for(const shot of shots){
   const angles=await Promise.allSettled([false,true].map(async reverse=>{
    const child=spawn(process.execPath,['scripts/play/maneuver-study.mjs',
     join(stage,shot,reverse?'rear':''),'--movie',...(shot==='strafe'?[]:['--'+shot]),
     ...(reverse?['--oblique']:[])],{stdio:'inherit'});
    const [code]=await once(child,'close');
    if(code!==0)throw Error('Render failed for '+shot);
   }));
   for(const result of angles)if(result.status==='rejected')throw result.reason;
  }
  const proof=inspect(stage);
  if(source!==sources())throw Error('Flight inputs changed during the render. Existing review left intact.');
  writeFileSync(join(stage,record),JSON.stringify({source,files:proof},null,2));
  // Never remove other studies or backups. Put the stamp in place last.
  for(const folder of ['practice',...shots]){
   const dest=join(out,folder);
   if(existsSync(dest)&&lstatSync(dest).isSymbolicLink())throw Error('Unexpected symlink '+dest);
   if(existsSync(dest)&&!existsSync(join(dest,folder==='practice'?'practice.html':'flight.json')))
    throw Error('Unrecognized review folder '+dest);
  }
  for(const folder of ['practice',...shots])for(const file of files(join(stage,folder))){
   const dest=join(out,file.slice(stage.length+1));
   for(let parent=dirname(dest);parent!==out;parent=dirname(parent)){
    if(existsSync(parent)&&lstatSync(parent).isSymbolicLink())throw Error('Unexpected symlink '+parent);
   }
   mkdirSync(dirname(dest),{recursive:true});
   renameSync(file,dest);
  }
  renameSync(join(stage,'practice','.nojekyll'),join(out,'practice','.nojekyll'));
  renameSync(join(stage,record),join(out,record));
  if(existsSync(join(out,'motion.html')))run('motion-review',out);
 }finally{rmSync(stage,{recursive:true,force:true})}
}
